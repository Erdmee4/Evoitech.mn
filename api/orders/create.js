import {adminDb,json,method} from "../_lib/supabase.js";

const BANK={name:"Хаан Банк",holder:"ENKHTOR ERDEMBAYAR",account:"5401055164",iban:"MN700005005401055164"};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function notifyOwner(db,order,email,phone,address){
 const key=process.env.RESEND_API_KEY,from=process.env.RESEND_FROM_EMAIL,to=process.env.ORDER_NOTIFICATION_EMAIL||"rdmbr424@gmail.com";
 if(!key||!from)return false;
 const {data:items}=await db.from("order_items").select("product_name,quantity,line_total").eq("order_id",order.id);
 const itemText=(items||[]).map(i=>`${i.product_name} × ${i.quantity} = ${Number(i.line_total).toLocaleString()}₮`).join("\\n");
 const textBody=`New EVOITECH order: ${order.order_no}\\nTransfer code: ${order.transfer_reference}\\nCustomer: ${order.customer_name}\\nEmail: ${email}\\nPhone: ${phone}\\nAddress: ${JSON.stringify(address)}\\n\\nItems:\\n${itemText}\\n\\nSubtotal: ${Number(order.subtotal).toLocaleString()}₮\\nDelivery: ${Number(order.delivery_fee).toLocaleString()}₮\\nTOTAL: ${Number(order.total).toLocaleString()}₮`;
 const htmlBody=`<h2>New EVOITECH order ${esc(order.order_no)}</h2><p><b>Transfer code:</b> ${esc(order.transfer_reference)}</p><p><b>Customer:</b> ${esc(order.customer_name)}<br><b>Email:</b> ${esc(email)}<br><b>Phone:</b> ${esc(phone)}</p><p><b>Address:</b> ${esc(JSON.stringify(address))}</p><ul>${(items||[]).map(i=>`<li>${esc(i.product_name)} × ${i.quantity} — ${Number(i.line_total).toLocaleString()}₮</li>`).join("")}</ul><p>Subtotal: ${Number(order.subtotal).toLocaleString()}₮<br>Delivery: ${Number(order.delivery_fee).toLocaleString()}₮<br><b>Total: ${Number(order.total).toLocaleString()}₮</b></p>`;
 try{
  const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({from,to,subject:"EVOITECH order "+order.order_no,text:textBody,html:htmlBody})});
  const responseText=await r.text();
  if(!r.ok){console.error("[EVOITECH email] Resend rejected notification:",r.status,responseText);return false}
  console.log("[EVOITECH email] Notification sent:",responseText);
  return true;
 }catch(error){console.error("[EVOITECH email] Request failed:",error);return false}
}
export default async function handler(req,res){
 if(!method(req,res,["POST"]))return;
 try{
  const {customer_name,customer_email,phone,address,coordinates,items}=req.body||{};
  if(!customer_name?.trim()||!customer_email?.trim()||!phone?.trim()||!address||!coordinates||!Array.isArray(items)||!items.length)return json(res,400,{error:"Захиалгын мэдээлэл дутуу байна."});
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer_email.trim()))return json(res,400,{error:"Имэйл хаяг буруу байна."});
  if(items.length>30)return json(res,400,{error:"Барааны тоо хэтэрсэн байна."});
  const clean=items.map(x=>({product_id:String(x.product_id||""),quantity:Number(x.quantity)}));
  if(clean.some(x=>!x.product_id||!Number.isInteger(x.quantity)||x.quantity<1||x.quantity>20))return json(res,400,{error:"Барааны мэдээлэл буруу байна."});
  const db=adminDb();
  const authHeader=req.headers.authorization||"";
  const accessToken=authHeader.startsWith("Bearer ")?authHeader.slice(7):"";
  let customerUser=null;
  if(accessToken){
   const {data:authData,error:authError}=await db.auth.getUser(accessToken);
   if(authError||!authData.user)return json(res,401,{error:"Нэвтрэх эрх хүчингүй байна. Дахин нэвтэрнэ үү."});
   customerUser=authData.user;
   if((customerUser.email||"").toLowerCase()!==customer_email.trim().toLowerCase())return json(res,403,{error:"Захиалгын имэйл нь нэвтэрсэн бүртгэлийн имэйлтэй таарах ёстой."});
  }
  const {data:order,error}=await db.rpc("create_store_order",{p_customer_name:customer_name.trim().slice(0,120),p_phone:phone.trim().slice(0,40),p_customer_email:customer_email.trim().slice(0,254),p_address:address,p_lat:Number(coordinates.lat),p_lng:Number(coordinates.lng),p_delivery_zone:"STANDARD",p_items:clean});
  if(error)throw error;
  if(customerUser){
   const {error:linkError}=await db.from("orders").update({customer_user_id:customerUser.id}).eq("id",order.id);
   if(linkError)throw linkError;
  }
  const notification_sent=await notifyOwner(db,order,customer_email.trim(),phone.trim(),address);
  return json(res,201,{order,bank:BANK,notification_sent,message:"Захиалга үүслээ. Гүйлгээний утгад доорх тусгай кодыг яг хэвээр нь бичнэ үү."});
 }catch(e){return json(res,e.status||500,{error:e.message||"Захиалга үүсгэхэд алдаа гарлаа."})}
}
