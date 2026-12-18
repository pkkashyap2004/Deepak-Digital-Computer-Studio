const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { db } = require("../services/database");
const { User, EmailOtp } = require("../models");
const { token, auth } = require("../middleware/auth");
const { sendEmail, escapeHtml } = require("../services/emailService");

function registerAuthController(router) {
router.post("/api/auth/otp/request",async(req,res)=>{
  try{
    if(!process.env.JWT_SECRET)return res.status(503).json({message:"Email OTP sign-in is not configured: JWT_SECRET is missing."});
    if(!process.env.RESEND_API_KEY)return res.status(503).json({message:"Email OTP is not configured yet. Add RESEND_API_KEY in the deployment environment."});
    const email=String(req.body?.email||"").trim().toLowerCase();
    const suppliedName=String(req.body?.name||"").trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return res.status(400).json({message:"Enter a valid email address."});
    if(suppliedName.length>100)return res.status(400).json({message:"Name must be 100 characters or fewer."});
    await db();
    const user=await User.findOne({email});
    if(!user&&suppliedName.length<2)return res.status(400).json({message:"Enter your name to create a new account with email OTP."});
    const now=new Date();
    const prior=await EmailOtp.findOne({email});
    if(prior&&now.getTime()-new Date(prior.lastSentAt).getTime()<60000)return res.status(429).json({message:"Please wait 60 seconds before requesting another code."});
    const sameWindow=prior&&now.getTime()-new Date(prior.windowStartedAt).getTime()<3600000;
    if(sameWindow&&Number(prior.requestsInWindow||0)>=5)return res.status(429).json({message:"Too many codes requested. Please try again in about an hour."});
    const windowStartedAt=sameWindow?prior.windowStartedAt:now;
    const requestsInWindow=sameWindow?Number(prior.requestsInWindow||0)+1:1;
    const code=String(crypto.randomInt(0,1000000)).padStart(6,"0");
    const secret=process.env.OTP_SECRET||process.env.JWT_SECRET;
    const codeHash=crypto.createHash("sha256").update(email+":"+code+":"+secret).digest("hex");
    await EmailOtp.findOneAndUpdate({email},{$set:{email,name:user?.name||suppliedName,codeHash,codeExpiresAt:new Date(now.getTime()+10*60*1000),expiresAt:new Date(now.getTime()+2*60*60*1000),lastSentAt:now,windowStartedAt,requestsInWindow,attempts:0}}, {upsert:true,new:true,setDefaultsOnInsert:true});
    try{
      const safeName=escapeHtml(user?.name||suppliedName||"there");
      const html = `<div style="margin:0;padding:32px 12px;background:#f4f6f9;font-family:Arial,Helvetica,sans-serif;color:#172033"><div style="max-width:520px;margin:auto;background:#fff;border:1px solid #e5e9f0;border-radius:16px;overflow:hidden"><div style="padding:24px;background:#111827;color:#fff"><p style="margin:0;color:#ff8a5b;font-size:12px;font-weight:bold;letter-spacing:2px">DEEPAK DIGITAL</p><h2 style="margin:5px 0 0;font-size:24px">Computer Studio</h2></div><div style="padding:28px"><p style="color:#ff6b35;font-size:12px;font-weight:bold;letter-spacing:1px">EMAIL VERIFICATION</p><h1 style="font-size:25px;margin:8px 0 12px">Your one-time code</h1><p>Hello ${safeName}, use this code to securely sign in to your DDCS account.</p><div style="margin:24px 0;padding:18px;text-align:center;background:#fff1e9;border:1px solid #ffd4c2;border-radius:12px"><span style="font-size:34px;font-weight:bold;letter-spacing:8px;color:#111827">${code}</span></div><p>This code expires in <b>10 minutes</b>. Never share it with anyone, including DDCS staff.</p><p>If you did not request this code, you can safely ignore this email.</p><hr style="border:0;border-top:1px solid #e8ebf0;margin:24px 0"><small style="color:#64748b">Deepak Digital Computer Studio · Secure access · Digital services · Customer support</small></div></div></div>`;
      const text="Deepak Digital Computer Studio — Email verification\\n\\nHello "+(user?.name||suppliedName||"there")+",\\n\\nYour one-time sign-in code is: "+code+"\\n\\nThis code expires in 10 minutes. Never share it with anyone. If you did not request it, ignore this email.";
      await sendEmail(email,"Your DDCS verification code",html,text);
    }catch(mailError){
      await EmailOtp.deleteOne({email,codeHash}).catch(()=>{});
      console.error("OTP email delivery failed:",mailError.code||mailError.name,mailError.message);
      const senderHint=/domain|from|sender|verified|testing/i.test(mailError.message||"");
      return res.status(502).json({message:senderHint?"Resend rejected the sender. Verify your sending domain in Resend and set FROM_EMAIL to an address on that domain.":"Resend could not send the verification email. Check the API key, sender configuration and Resend logs."});
    }
    return res.json({success:true,message:"If the address can receive DDCS sign-in mail, a code has been sent. Check your inbox and spam folder."});
  }catch(e){console.error("OTP request failed:",e.name,e.message);return res.status(500).json({message:"Could not request an email code right now. Please try again later."})}
});
router.post("/api/auth/otp/verify",async(req,res)=>{
  try{
    if(!process.env.JWT_SECRET)return res.status(503).json({message:"Email OTP sign-in is not configured: JWT_SECRET is missing."});
    const email=String(req.body?.email||"").trim().toLowerCase();
    const code=String(req.body?.code||"").trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!/^[0-9]{6}$/.test(code))return res.status(400).json({message:"Enter the email address and six-digit code."});
    await db();
    const record=await EmailOtp.findOne({email});
    if(!record||new Date(record.codeExpiresAt).getTime()<=Date.now())return res.status(400).json({message:"That code has expired or is no longer valid. Request a new code."});
    if(Number(record.attempts||0)>=5){record.codeHash="";record.codeExpiresAt=new Date(0);await record.save();return res.status(429).json({message:"Too many incorrect attempts. Request a new code."});}
    const secret=process.env.OTP_SECRET||process.env.JWT_SECRET;
    const expected=crypto.createHash("sha256").update(email+":"+code+":"+secret).digest("hex");
    const actualBuffer=Buffer.from(String(record.codeHash||""),"hex");
    const expectedBuffer=Buffer.from(expected,"hex");
    const matches=actualBuffer.length===expectedBuffer.length&&crypto.timingSafeEqual(actualBuffer,expectedBuffer);
    if(!matches){
      record.attempts=Number(record.attempts||0)+1;
      if(record.attempts>=5){record.codeHash="";record.codeExpiresAt=new Date(0);}await record.save();
      return res.status(400).json({message:record.attempts>=5?"Too many incorrect attempts. Request a new code.":"Incorrect code. Please check the email and try again."});
    }
    let user=await User.findOne({email});
    if(!user)user=await User.create({name:String(record.name||"").trim()||"DDCS Customer",email,passwordHash:null,role:"customer"});
    record.codeHash="";
    record.codeExpiresAt=new Date(0);
    record.attempts=0;
    await record.save();
    return res.json({token:token(user),user:{name:user.name,email:user.email,role:user.role}});
  }catch(e){console.error("OTP verification failed:",e.name,e.message);return res.status(500).json({message:"Could not verify this code right now. Please try again."})}
});
router.post("/api/auth/register",async(req,res)=>{try{if(!process.env.JWT_SECRET)return res.status(503).json({message:"Account service is not configured: JWT_SECRET is missing. Please contact the site administrator."});const name=String(req.body?.name||"").trim(),email=String(req.body?.email||"").trim().toLowerCase(),password=typeof req.body?.password==="string"?req.body.password:"";if(name.length<2||name.length>100)return res.status(400).json({message:"Enter your name (2–100 characters)."});if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return res.status(400).json({message:"Enter a valid email address."});if(password.length<8||password.length>128)return res.status(400).json({message:"Password must be 8–128 characters long."});await db();if(await User.findOne({email}))return res.status(409).json({message:"This email is already registered. Please sign in instead."});const u=await User.create({name,email,passwordHash:await bcrypt.hash(password,12)});return res.status(201).json({token:token(u),user:{name:u.name,email:u.email,role:u.role}})}catch(e){console.error("Registration failed:",e.name,e.message);if(e.code===11000)return res.status(409).json({message:"This email is already registered. Please sign in instead."});if(e.name==="MongooseServerSelectionError"||e.name==="MongoServerSelectionError")return res.status(503).json({message:"Database is temporarily unavailable. Check the database connection and try again."});return res.status(500).json({message:"Registration failed because of a server configuration or database error. Please try again later."})}});
router.post("/api/auth/login",async(req,res)=>{try{if(!process.env.JWT_SECRET)return res.status(503).json({message:"Account service is not configured: JWT_SECRET is missing. Please contact the site administrator."});const email=String(req.body?.email||"").trim().toLowerCase(),password=typeof req.body?.password==="string"?req.body.password:"";if(!email||!password)return res.status(400).json({message:"Enter your email address and password."});await db();const u=await User.findOne({email});if(!u||!u.passwordHash||!(await bcrypt.compare(password,u.passwordHash)))return res.status(401).json({message:"Email or password is incorrect."});return res.json({token:token(u),user:{name:u.name,email:u.email,role:u.role}})}catch(e){console.error("Login failed:",e.name,e.message);if(e.name==="MongooseServerSelectionError"||e.name==="MongoServerSelectionError")return res.status(503).json({message:"Database is temporarily unavailable. Please try again later."});return res.status(500).json({message:"Sign-in failed because of a server configuration error. Please try again later."})}});
router.get("/api/auth/me",auth,async(req,res)=>{await db();const u=await User.findById(req.user.id).select("-passwordHash");res.json(u)});
}

module.exports = { registerAuthController };
