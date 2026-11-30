import {adminDb,json,method} from "../_lib/supabase.js";

const BANK={
 name:"Хаан Банк",
 holder:"ENKHTOR ERDEMBAYAR",
 account:"5401055164",
 iban:"MN700005005401055164"
};

export default async function handler(req,res){
 if(!method(req,res,["POST"]))return;
 try{
  const {customer_name,phone,address,coordinates,items}=req.body||{};
  if(!customer_name?.trim()||!phone?.trim()||!address||!coordinates||!Array.isArray(items)||!items.length)
   return json(res,400,{error:"Захиалгын мэдээлэл дутуу байна."});
  if(items.length>30)return json(res,400,{error:"Барааны тоо хэтэрсэн байна."});
  const clean=items.map(x=>({product_id:String(x.product_id||""),quantity:Number(x.quantity)}));
  if(clean.some(x=>!x.product_id||!Number.isInteger(x.quantity)||x.quantity<1||x.quantity>20))
   return json(res,400,{error:"Барааны мэдээлэл буруу байна."});
  const db=adminDb();
  const {data:order,error}=await db.rpc("create_store_order",{
   p_customer_name:customer_name.trim().slice(0,120),
   p_phone:phone.trim().slice(0,40),
   p_address:address,p_lat:Number(coordinates.lat),p_lng:Number(coordinates.lng),
   p_delivery_zone:"STANDARD",p_items:clean
  });
  if(error)throw error;
  return json(res,201,{
   order,bank:BANK,
   message:"Захиалга үүслээ. Гүйлгээний утгад доорх тусгай кодыг яг хэвээр нь бичнэ үү."
  });
 }catch(e){
  return json(res,e.status||500,{error:e.message||"Захиалга үүсгэхэд алдаа гарлаа."});
 }
}
