const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export async function notifyOwner(db,order){
 const key=process.env.RESEND_API_KEY,from=process.env.RESEND_FROM_EMAIL,to=process.env.ORDER_NOTIFICATION_EMAIL||"rdmbr424@gmail.com";
 if(!key||!from){console.error("[EVOITECH email] Missing RESEND_API_KEY or RESEND_FROM_EMAIL");return false}
 const {data:items,error:itemsError}=await db.from("order_items").select("product_name,quantity,line_total").eq("order_id",order.id);
 if(itemsError){console.error("[EVOITECH email] Could not load order items:",itemsError.message);return false}
 const address=order.address||{};
 const addressText=typeof address==="string"?address:JSON.stringify(address);
 const textBody=`Customer says payment was sent for EVOITECH order: ${order.order_no}
IMPORTANT: Check the bank account manually before approving payment.
Transfer code: ${order.transfer_reference}
Customer: ${order.customer_name}
Email: ${order.customer_email}
Phone: ${order.phone}
Address: ${addressText}

Items:
${(items||[]).map(i=>`${i.product_name} × ${i.quantity} = ${Number(i.line_total).toLocaleString()}₮`).join("\n")}

Subtotal: ${Number(order.subtotal).toLocaleString()}₮
Delivery: ${Number(order.delivery_fee).toLocaleString()}₮
TOTAL: ${Number(order.total).toLocaleString()}₮`;
 const htmlBody=`<h2>Customer says payment was sent — EVOITECH ${esc(order.order_no)}</h2><p><b>Check your bank account manually before approving payment.</b></p><p><b>Transfer code:</b> ${esc(order.transfer_reference)}</p><p><b>Customer:</b> ${esc(order.customer_name)}<br><b>Email:</b> ${esc(order.customer_email)}<br><b>Phone:</b> ${esc(order.phone)}</p><p><b>Address:</b> ${esc(addressText)}</p><ul>${(items||[]).map(i=>`<li>${esc(i.product_name)} × ${i.quantity} — ${Number(i.line_total).toLocaleString()}₮</li>`).join("")}</ul><p>Subtotal: ${Number(order.subtotal).toLocaleString()}₮<br>Delivery: ${Number(order.delivery_fee).toLocaleString()}₮<br><b>Total: ${Number(order.total).toLocaleString()}₮</b></p>`;
 try{
  const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({from,to,subject:"Customer says payment sent — EVOITECH "+order.order_no,text:textBody,html:htmlBody})});
  const responseText=await r.text();
  if(!r.ok){console.error("[EVOITECH email] Resend rejected notification:",r.status,responseText);return false}
  console.log("[EVOITECH email] Payment-submitted notification sent:",responseText);return true;
 }catch(error){console.error("[EVOITECH email] Request failed:",error);return false}
}
