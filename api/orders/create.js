import {adminDb,json,method} from "../_lib/supabase.js";

const BANK={name:"Хаан Банк",holder:"ENKHTOR ERDEMBAYAR",account:"5401055164",iban:"MN700005005401055164"};
export default async function handler(req,res){
 if(!method(req,res,["POST"]))return;
 let stage="request validation";
 let createdOrder=null;
 try{
  const {customer_name,customer_email,phone,address,coordinates,items}=req.body||{};
  if(!customer_name?.trim()||!customer_email?.trim()||!phone?.trim()||!address||!coordinates||!Array.isArray(items)||!items.length)return json(res,400,{error:"Захиалгын мэдээлэл дутуу байна."});
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer_email.trim()))return json(res,400,{error:"Имэйл хаяг буруу байна."});
  if(items.length>30)return json(res,400,{error:"Барааны тоо хэтэрсэн байна."});
  const clean=items.map(x=>({product_id:String(x.product_id||""),quantity:Number(x.quantity)}));
  if(clean.some(x=>!x.product_id||!Number.isInteger(x.quantity)||x.quantity<1||x.quantity>20))return json(res,400,{error:"Барааны мэдээлэл буруу байна."});
  stage="Supabase admin client";
  const db=adminDb();
  const authHeader=req.headers.authorization||"";
  const accessToken=authHeader.startsWith("Bearer ")?authHeader.slice(7):"";
  let customerUser=null;
  if(accessToken){
   stage="customer authentication";
   const {data:authData,error:authError}=await db.auth.getUser(accessToken);
   if(authError||!authData.user)return json(res,401,{error:"Нэвтрэх эрх хүчингүй байна. Дахин нэвтэрнэ үү."});
   customerUser=authData.user;
   if((customerUser.email||"").toLowerCase()!==customer_email.trim().toLowerCase())return json(res,403,{error:"Захиалгын имэйл нь нэвтэрсэн бүртгэлийн имэйлтэй таарах ёстой."});
  }
  stage="create_store_order database function";
  const {data:order,error}=await db.rpc("create_store_order",{p_customer_name:customer_name.trim().slice(0,120),p_phone:phone.trim().slice(0,40),p_customer_email:customer_email.trim().slice(0,254),p_address:address,p_lat:Number(coordinates.lat),p_lng:Number(coordinates.lng),p_delivery_zone:"STANDARD",p_items:clean});
  if(error)throw error;
  createdOrder=order;
  if(customerUser){
   stage="link customer account to created order";
   const {error:linkError}=await db.from("orders").update({customer_user_id:customerUser.id}).eq("id",order.id);
   if(linkError)console.error("[EVOITECH order] Order created, but customer account link failed:",linkError.message);
  }
  return json(res,201,{order,bank:BANK,message:"Захиалга үүслээ. Гүйлгээний утгад доорх тусгай кодыг яг хэвээр нь бичнэ үү."});
 }catch(e){
  const detail=e.message||"Unknown database error";
  return json(res,e.status||500,{error:detail,failed_step:stage,order_created:!!createdOrder,order_no:createdOrder?.order_no||null});
 }
}
