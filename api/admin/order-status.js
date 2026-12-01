import {adminDb,json,method,requireAdmin} from "../_lib/supabase.js";
import {notifyOwner} from "../_lib/email.js";
export default async function handler(req,res){
 if(!method(req,res,["POST"]))return;
 try{
  const db=adminDb();await requireAdmin(req,db);
  const {order_id,payment_status,order_status}=req.body||{};
  if(!order_id)return json(res,400,{error:"Захиалгын ID дутуу байна."});
  let email_sent=null;
  if(payment_status){
   if(!["paid","rejected"].includes(payment_status))return json(res,400,{error:"Төлбөрийн төлөв буруу."});
   const {data:before,error:beforeError}=await db.from("orders").select("payment_status").eq("id",order_id).maybeSingle();
   if(beforeError)throw beforeError;
   if(!before)return json(res,404,{error:"Захиалга олдсонгүй."});
   const {error}=await db.rpc("set_order_payment_status",{p_order_id:order_id,p_status:payment_status});
   if(error)throw error;
   if(payment_status==="paid"&&before.payment_status!=="paid"){
    const {data:order,error:orderError}=await db.from("orders").select("*").eq("id",order_id).single();
    if(orderError)throw orderError;
    email_sent=await notifyOwner(db,order);
   }
  }
  if(order_status){
   if(!["new","processing","shipped","delivered","cancelled"].includes(order_status))return json(res,400,{error:"Захиалгын төлөв буруу."});
   const {error}=await db.from("orders").update({order_status,updated_at:new Date().toISOString()}).eq("id",order_id);
   if(error)throw error;
  }
  json(res,200,{success:true,email_sent});
 }catch(e){json(res,e.status||500,{error:e.message||"Төлөв шинэчлэхэд алдаа гарлаа."})}
}