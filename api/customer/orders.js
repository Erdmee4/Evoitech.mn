import {adminDb,json,method} from "../_lib/supabase.js";

export default async function handler(req,res){
 if(!method(req,res,["GET"]))return;
 try{
  const header=req.headers.authorization||"";
  const token=header.startsWith("Bearer ")?header.slice(7):"";
  if(!token)return json(res,401,{error:"Нэвтэрнэ үү."});
  const db=adminDb();
  const {data:userData,error:userError}=await db.auth.getUser(token);
  if(userError||!userData.user)return json(res,401,{error:"Нэвтрэх эрх хүчингүй байна. Дахин нэвтэрнэ үү."});
  const user=userData.user;
  const {data:orders,error}=await db.from("orders")
   .select("id,order_no,customer_name,customer_email,phone,address,subtotal,delivery_fee,total,payment_status,order_status,transfer_reference,created_at")
   .eq("customer_user_id",user.id)
   .order("created_at",{ascending:false})
   .limit(100);
  if(error)throw error;
  const ids=(orders||[]).map(o=>o.id);
  let items=[];
  if(ids.length){
   const {data,error:itemError}=await db.from("order_items")
    .select("order_id,product_name,unit_price,quantity,line_total,original_unit_price,sale_percent")
    .in("order_id",ids);
   if(itemError)throw itemError;
   items=items||[];
   items=data||[];
  }
  const grouped=(orders||[]).map(order=>({...order,items:items.filter(item=>item.order_id===order.id)}));
  return json(res,200,{orders:grouped});
 }catch(e){return json(res,e.status||500,{error:e.message||"Захиалгуудыг ачаалж чадсангүй."})}
}
