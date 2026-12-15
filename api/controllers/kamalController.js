const crypto = require("crypto");
const { db } = require("../services/database");
const { KamalApplication } = require("../models");
const { auth, admin } = require("../middleware/auth");
const { sendKamalConfirmation } = require("../services/whatsappService");

function registerKamalController(router) {
router.post("/api/kamal/applications",async(req,res)=>{
  try{
    const b=req.body||{};
    const name=String(b.applicantName||"").trim(),phone=String(b.phone||"").trim(),age=Number(b.age);
    const required=["district","tehsil","village","voterStatus","familyApplicant","incomeTax","governmentServiceFamily","applicantContractualGovt","electedRepresentative","aadhaarSeededBank","businessPlan","trainingInterest"];
    if(name.length<2||name.length>100||! /^[6-9][0-9]{9}$/.test(phone)||!Number.isInteger(age)||age<18||age>60||required.some(k=>!String(b[k]??"").trim())||b.consent!==true)return res.status(400).json({message:"कृपया सभी आवश्यक जानकारी भरें और सहमति दें।"});
    const allowed={voterStatus:["registered","form6","not_registered"],familyApplicant:["no","yes","unsure"],incomeTax:["no","yes","unsure"],governmentServiceFamily:["no","yes","unsure"],applicantContractualGovt:["no","yes","unsure"],electedRepresentative:["no","yes","unsure"],aadhaarSeededBank:["yes","no","unknown"],trainingInterest:["yes","no","discuss"]};
    for(const [key,values] of Object.entries(allowed))if(!values.includes(String(b[key])))return res.status(400).json({message:"फॉर्म में अमान्य विकल्प मिला है।"});
    await db();
    const reference="DDCS-KAMAL-"+Date.now().toString(36).toUpperCase()+"-"+crypto.randomBytes(2).toString("hex").toUpperCase();
    await KamalApplication.create({reference,applicantName:name,phone,age,district:String(b.district).trim().slice(0,80),tehsil:String(b.tehsil).trim().slice(0,80),village:String(b.village).trim().slice(0,100),voterStatus:b.voterStatus,familyApplicant:b.familyApplicant,incomeTax:b.incomeTax,governmentServiceFamily:b.governmentServiceFamily,applicantContractualGovt:b.applicantContractualGovt,electedRepresentative:b.electedRepresentative,aadhaarSeededBank:b.aadhaarSeededBank,businessPlan:String(b.businessPlan).trim().slice(0,800),trainingInterest:b.trainingInterest,whatsappOptIn:b.whatsappOptIn===true});
    let whatsapp={sent:false,skipped:true,reason:"Applicant did not opt in to WhatsApp notifications."};
    if(b.whatsappOptIn===true){try{whatsapp=await sendKamalConfirmation({phone,name,reference});}catch(notificationError){console.error("Kamal WhatsApp notification failed:",notificationError.message);whatsapp={sent:false,skipped:false,reason:"Application saved; WhatsApp notification could not be sent."};}}
    return res.status(201).json({success:true,reference,whatsapp,message:"आपकी प्रारम्भिक जानकारी दर्ज हो गई है। यह सरकारी आवेदन नहीं है।"});
  }catch(e){console.error("CM KAMAL intake failed:",e.message);return res.status(500).json({message:"जानकारी सुरक्षित नहीं हो पाई। कृपया बाद में प्रयास करें।"});}
});
router.get("/api/admin/kamal-applications.csv",auth,admin,async(req,res)=>{
  try{
    await db();const rows=await KamalApplication.find({}).sort({createdAt:-1}).lean();
    const columns=["reference","createdAt","applicantName","phone","age","district","tehsil","village","voterStatus","familyApplicant","incomeTax","governmentServiceFamily","applicantContractualGovt","electedRepresentative","aadhaarSeededBank","businessPlan","trainingInterest","status"];
    const cell=v=>{let value=String(v??"").replace(/"/g,'""').replace(/\r|\n/g," ");if(/^[=+@-]/.test(value)||value.startsWith("\t"))value="'"+value;return '"'+value+'"';};
    const csv="\uFEFF"+[columns.join(","),...rows.map(row=>columns.map(k=>cell(row[k])).join(","))].join("\r\n");
    res.setHeader("Content-Type","text/csv; charset=utf-8");res.setHeader("Content-Disposition",'attachment; filename="ddcs-cm-kamal-applications.csv"');return res.send(csv);
  }catch(e){console.error("CM KAMAL CSV export failed:",e.message);return res.status(500).json({message:"उम्मीदवार सूची डाउनलोड नहीं हो पाई।"});}
});
}

module.exports = { registerKamalController };
