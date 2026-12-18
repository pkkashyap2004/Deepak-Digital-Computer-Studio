const Razorpay = require("razorpay");
const { Resend } = require("resend");
const { db } = require("../services/database");
const { sendEmail } = require("../services/emailService");
const { Product, User, Order, Coupon, SiteMetric } = require("../models");
const { auth, admin } = require("../middleware/auth");

function registerApiController(app) {
app.get("/api/health",async(_,res)=>{try{await db();res.json({status:"ok",service:"Deepak Digital Commerce API",database:"connected"})}catch(e){res.status(500).json({status:"error",message:e.message})}});
app.post("/api/coupons/validate",async(req,res)=>{try{await db();const c=await Coupon.findOne({code:String(req.body.code||"").toUpperCase(),active:true});if(!c||c.expiresAt&&c.expiresAt<new Date()||Number(req.body.total||0)<c.minOrder)return res.status(400).json({message:"Invalid or unavailable coupon"});const total=Number(req.body.total);const discount=c.type==="percent"?Math.min(total,total*c.value/100):Math.min(total,c.value);res.json({code:c.code,discount,total:Math.max(0,total-discount)})}catch(e){res.status(500).json({message:e.message})}});
app.post("/api/orders",async(req,res)=>{try{await db();const{items,total,paymentMethod="cod",shipping}=req.body;if(!Array.isArray(items)||!items.length)return res.status(400).json({message:"Cart is empty"});const ids=items.map(i=>i.productId);const products=await Product.find({_id:{$in:ids},active:true});if(products.length!==items.length)return res.status(400).json({message:"One or more products are unavailable"});for(const i of items){const p=products.find(x=>x._id.toString()===i.productId);if(!p||i.qty<1||p.stock<i.qty)return res.status(400).json({message:"Insufficient stock for "+(p?.name||"product")})}const order=await Order.create({userId:req.user?.id,items,total,paymentMethod,shipping,paymentStatus:paymentMethod==="cod"?"pending":"created"});for(const i of items)await Product.updateOne({_id:i.productId},{$inc:{stock:-i.qty}});if(shipping?.email)await sendEmail(shipping.email,"Order received — DDCS","<h2>Order received</h2><p>Your order <b>"+order._id+"</b> has been received.</p>");res.status(201).json(order)}catch(e){res.status(500).json({message:e.message})}});
app.get("/api/orders",auth,async(req,res)=>{await db();const filter=req.user.role==="admin"?{}:{userId:req.user.id};res.json(await Order.find(filter).sort({createdAt:-1}))});
app.patch("/api/orders/:id/status",auth,admin,async(req,res)=>{await db();const allowed=["pending","confirmed","processing","shipped","delivered","cancelled"];if(!allowed.includes(req.body.status))return res.status(400).json({message:"Invalid status"});const o=await Order.findByIdAndUpdate(req.params.id,{status:req.body.status},{new:true});if(!o)return res.status(404).json({message:"Order not found"});res.json(o)});
app.post("/api/admin/products",auth,admin,async(req,res)=>{await db();res.status(201).json(await Product.create(req.body))});
app.patch("/api/admin/products/:id",auth,admin,async(req,res)=>{await db();res.json(await Product.findByIdAndUpdate(req.params.id,req.body,{new:true}))});
app.delete("/api/admin/products/:id",auth,admin,async(req,res)=>{await db();await Product.findByIdAndUpdate(req.params.id,{active:false});res.json({success:true})});
app.post("/api/payments/create-order",async(req,res)=>{try{if(!process.env.RAZORPAY_KEY_ID||!process.env.RAZORPAY_KEY_SECRET)return res.json({demo:true,orderId:"demo_"+Date.now()});const rzp=new Razorpay({key_id:process.env.RAZORPAY_KEY_ID,key_secret:process.env.RAZORPAY_KEY_SECRET});const order=await rzp.orders.create({amount:Math.round(Number(req.body.amount)*100),currency:"INR",receipt:"ddcs_"+Date.now()});res.json({demo:false,keyId:process.env.RAZORPAY_KEY_ID,...order})}catch(e){res.status(500).json({message:e.message})}});
app.post("/api/payments/verify",async(req,res)=>{try{const{razorpay_order_id,razorpay_payment_id,razorpay_signature}=req.body;const expected=crypto.createHmac("sha256",process.env.RAZORPAY_KEY_SECRET||"").update(razorpay_order_id+"|"+razorpay_payment_id).digest("hex");if(!razorpay_signature||expected!==razorpay_signature)return res.status(400).json({verified:false});await db();await Order.findOneAndUpdate({paymentOrderId:razorpay_order_id},{paymentStatus:"paid",paymentId:razorpay_payment_id,status:"confirmed"});res.json({verified:true})}catch(e){res.status(500).json({message:e.message})}});
app.post("/api/automation/order-confirmation",async(req,res)=>{try{res.json({channel:"email",...(await sendEmail(req.body.to,"Order confirmation",req.body.html||"Thanks for your order!"))})}catch(e){res.status(500).json({message:e.message})}});
app.post("/api/metrics/visit",async(_,res)=>{
  try{await db();const metric=await SiteMetric.findOneAndUpdate({key:"site"},{$inc:{totalVisits:1}}, {upsert:true,new:true,setDefaultsOnInsert:true});return res.json({totalVisits:Number(metric.totalVisits||0)});}
  catch(e){console.error("Visit metric update failed:",e.message);return res.status(503).json({message:"Visit count is temporarily unavailable."});}
});
app.get("/api/public/stats",async(_,res)=>{
  try{
    await db();
    const [metric,products,totalProducts]=await Promise.all([SiteMetric.findOne({key:"site"}),Product.find({active:true}).select("rating reviewCount"),Product.countDocuments({active:true})]);
    const totalReviews=products.reduce((sum,p)=>sum+Math.max(0,Number(p.reviewCount)||0),0);
    const ratingPoints=products.reduce((sum,p)=>sum+(Math.max(0,Number(p.reviewCount)||0)*Math.max(0,Number(p.rating)||0)),0);
    return res.json({totalVisits:Number(metric?.totalVisits||0),products:totalProducts,totalReviews,averageRating:totalReviews?Math.round((ratingPoints/totalReviews)*10)/10:0});
  }catch(e){console.error("Public stats unavailable:",e.message);return res.status(503).json({message:"Public statistics are temporarily unavailable."});}
});

app.get("/api/admin/stats",auth,admin,async(_,res)=>{await db();const[products,orders,customers,agg]=await Promise.all([Product.countDocuments({active:true}),Order.countDocuments(),User.countDocuments({role:"customer"}),Order.aggregate([{$match:{paymentStatus:"paid"}},{$group:{_id:null,revenue:{$sum:"$total"}}}])]);res.json({products,orders,customers,revenue:agg[0]?.revenue||0})});
}

module.exports = { registerApiController };
