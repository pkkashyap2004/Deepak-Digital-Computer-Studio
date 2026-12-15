const mongoose = require("mongoose");
const Product=mongoose.models.Product||mongoose.model("Product",new mongoose.Schema({name:{type:String,required:true},slug:{type:String,unique:true,index:true},description:String,price:{type:Number,min:0},compareAt:{type:Number,min:0},image:String,category:{type:String,index:true},stock:{type:Number,default:0,min:0},featured:Boolean,service:{type:Boolean,default:false},active:{type:Boolean,default:true},views:{type:Number,default:0,min:0},inquiries:{type:Number,default:0,min:0},rating:{type:Number,default:4.8,min:0,max:5},reviewCount:{type:Number,default:0,min:0},discountPercent:{type:Number,default:0,min:0,max:95},offers:[String]},{timestamps:true}));
const AddressSchema=new mongoose.Schema({label:{type:String,default:"Home",trim:true,maxlength:40},fullName:{type:String,required:true,trim:true,maxlength:100},phone:{type:String,required:true,trim:true,maxlength:20},line1:{type:String,required:true,trim:true,maxlength:180},line2:{type:String,trim:true,maxlength:180},city:{type:String,required:true,trim:true,maxlength:80},state:{type:String,required:true,trim:true,maxlength:80},postalCode:{type:String,required:true,trim:true,maxlength:12},country:{type:String,default:"India",trim:true,maxlength:60},isDefault:{type:Boolean,default:false}},{timestamps:true});
const User=mongoose.models.User||mongoose.model("User",new mongoose.Schema({name:{type:String,required:true,trim:true,maxlength:100},email:{type:String,required:true,unique:true,index:true,lowercase:true,trim:true},phone:{type:String,default:undefined,trim:true,unique:true,sparse:true},phoneVerified:{type:Boolean,default:false},passwordHash:{type:String,default:null},role:{type:String,enum:["customer","admin"],default:"customer"},addresses:[AddressSchema]},{timestamps:true}));
const Order=mongoose.models.Order||mongoose.model("Order",new mongoose.Schema({userId:String,items:[{productId:String,name:String,price:Number,qty:Number}],total:Number,status:{type:String,enum:["pending","confirmed","processing","shipped","delivered","cancelled"],default:"pending"},paymentStatus:{type:String,enum:["pending","created","paid","failed","refunded"],default:"pending"},paymentMethod:String,paymentOrderId:String,paymentId:String,shipping:Object},{timestamps:true}));
const Coupon=mongoose.models.Coupon||mongoose.model("Coupon",new mongoose.Schema({code:{type:String,unique:true,index:true},type:{type:String,enum:["percent","fixed"]},value:Number,minOrder:{type:Number,default:0},active:{type:Boolean,default:true},expiresAt:Date}));
const Inquiry=mongoose.models.Inquiry||mongoose.model("Inquiry",new mongoose.Schema({productId:{type:String,index:true},productName:{type:String,required:true},name:{type:String,required:true,trim:true,maxlength:100},phone:{type:String,required:true,trim:true,maxlength:25},note:{type:String,trim:true,maxlength:1000},whatsappOptIn:{type:Boolean,default:false},status:{type:String,enum:["new","contacted","closed"],default:"new"}},{timestamps:true}));
const EmailOtp=mongoose.models.EmailOtp||mongoose.model("EmailOtp",new mongoose.Schema({
  email:{type:String,required:true,unique:true,lowercase:true,trim:true,index:true},
  name:{type:String,trim:true,maxlength:100},
  purpose:{type:String,enum:["login","link"],default:"login"},
  userId:{type:String,default:null},
  messageId:{type:String,default:null},
  messageStatus:{type:String,default:null},
  messageStatusAt:{type:Date,default:null},
  codeHash:{type:String,required:true},
  codeExpiresAt:{type:Date,required:true},
  expiresAt:{type:Date,required:true,index:{expires:0}},
  lastSentAt:{type:Date,required:true},
  windowStartedAt:{type:Date,required:true},
  requestsInWindow:{type:Number,default:1,min:0},
  attempts:{type:Number,default:0,min:0}
},{timestamps:true}));
const WhatsAppOtp=mongoose.models.WhatsAppOtp||mongoose.model("WhatsAppOtp",new mongoose.Schema({
  phone:{type:String,required:true,unique:true},
  name:{type:String,trim:true,maxlength:100},
  purpose:{type:String,enum:["login","link"],default:"login"},
  userId:{type:String,default:null},
  messageId:{type:String,default:null},
  messageStatus:{type:String,default:null},
  messageStatusAt:{type:Date,default:null},
  codeHash:{type:String,required:true},
  codeExpiresAt:{type:Date,required:true},
  expiresAt:{type:Date,required:true,index:{expires:0}},
  lastSentAt:{type:Date,required:true},
  windowStartedAt:{type:Date,required:true},
  requestsInWindow:{type:Number,default:1,min:0},
  attempts:{type:Number,default:0,min:0}
},{timestamps:true}));
const WhatsAppMessageStatus=mongoose.models.WhatsAppMessageStatus||mongoose.model("WhatsAppMessageStatus",new mongoose.Schema({
  eventKey:{type:String,required:true,unique:true,index:true},
  messageId:{type:String,required:true,index:true},
  recipientId:{type:String,default:""},
  status:{type:String,required:true,enum:["sent","delivered","read","failed","deleted"]},
  timestamp:{type:Date,required:true},
  errors:[{code:Number,title:String,message:String}]
},{timestamps:true}));
const KamalApplication=mongoose.models.KamalApplication||mongoose.model("KamalApplication",new mongoose.Schema({
  reference:{type:String,required:true,unique:true,index:true},applicantName:{type:String,required:true,trim:true,maxlength:100},phone:{type:String,required:true,trim:true,maxlength:10},age:{type:Number,required:true,min:18,max:60},district:{type:String,required:true,trim:true,maxlength:80},tehsil:{type:String,required:true,trim:true,maxlength:80},village:{type:String,required:true,trim:true,maxlength:100},voterStatus:{type:String,enum:["registered","form6","not_registered"],required:true},familyApplicant:{type:String,enum:["no","yes","unsure"],required:true},incomeTax:{type:String,enum:["no","yes","unsure"],required:true},governmentServiceFamily:{type:String,enum:["no","yes","unsure"],required:true},applicantContractualGovt:{type:String,enum:["no","yes","unsure"],required:true},electedRepresentative:{type:String,enum:["no","yes","unsure"],required:true},aadhaarSeededBank:{type:String,enum:["yes","no","unknown"],required:true},businessPlan:{type:String,required:true,trim:true,maxlength:800},trainingInterest:{type:String,enum:["yes","no","discuss"],required:true},whatsappOptIn:{type:Boolean,default:false},status:{type:String,enum:["new","contacted","closed"],default:"new"}
},{timestamps:true}));
const SiteMetric=mongoose.models.SiteMetric||mongoose.model("SiteMetric",new mongoose.Schema({
  key:{type:String,unique:true,required:true},
  totalVisits:{type:Number,default:0,min:0}
},{timestamps:true}));
module.exports = { Product, User, Order, Coupon, Inquiry, EmailOtp, WhatsAppOtp, WhatsAppMessageStatus, SiteMetric, KamalApplication };
