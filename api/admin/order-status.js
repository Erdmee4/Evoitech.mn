import {adminDb,json,method,requireAdmin} from "../_lib/supabase.js";
export default async function handler(req,res){
 if(!method(req,res,["POST"]))return;
 try{
  const db=adminDb();await requireAdmin(req,db);
  const {order_id,payment_status,order_status}=req.body||{};
  if(!order_id)return json(res,400,{error:"Захиалгын ID дутуу байна."});
  if(payment_status){
   if(!["paid","rejected"].includes(payment_status))return json(res,400,{error:"Төлбөрийн төлөв буруу."});
   const {error}=await db.rpc("set_order_payment_status",{p_order_id:order_id,p_status:payment_status});
   if(error)throw error;
  }
  if(order_status){
   if(!["new","processing","shipped","delivered","cancelled"].includes(order_status))return json(res,400,{error:"Захиалгын төлөв буруу."});
   const {error}=await db.from("orders").update({order_status,updated_at:new Date().toISOString()}).eq("id",order_id);
   if(error)throw error;
  }
  json(res,200,{success:true});
 }catch(e){json(res,e.status||500,{error:e.message||"Төлөв шинэчлэхэд алдаа гарлаа."})}
}