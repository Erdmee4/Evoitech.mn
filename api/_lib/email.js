const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export async function notifyOwner(db,order){
 const key=process.env.RESEND_API_KEY;
 const from=process.env.RESEND_FROM_EMAIL;
 const to=process.env.ORDER_NOTIFICATION_EMAIL||"rdmbr424@gmail.com";
 if(!key)throw new Error("Vercel дээр RESEND_API_KEY тохируулаагүй байна.");
 if(!from)throw new Error("Vercel дээр RESEND_FROM_EMAIL тохируулаагүй байна.");
 if(!to)throw new Error("ORDER_NOTIFICATION_EMAIL тохируулаагүй байна.");
 const {data:items,error:itemsError}=await db.from("order_items").select("product_name,quantity,line_total").eq("order_id",order.id);
 if(itemsError)throw new Error("Захиалгын барааг уншиж чадсангүй: "+itemsError.message);
 const address=order.address||{};
 const addressText=typeof address==="string"?address:JSON.stringify(address);
 const textBody=`Customer uploaded payment proof for EVOITECH order: ${order.order_no}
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
 const htmlBody=`<h2>Payment proof uploaded — EVOITECH ${esc(order.order_no)}</h2><p><b>Check your bank account manually before approving payment.</b></p><p><b>Transfer code:</b> ${esc(order.transfer_reference)}</p><p><b>Customer:</b> ${esc(order.customer_name)}<br><b>Email:</b> ${esc(order.customer_email)}<br><b>Phone:</b> ${esc(order.phone)}</p><p><b>Address:</b> ${esc(addressText)}</p><ul>${(items||[]).map(i=>`<li>${esc(i.product_name)} × ${i.quantity} — ${Number(i.line_total).toLocaleString()}₮</li>`).join("")}</ul><p>Subtotal: ${Number(order.subtotal).toLocaleString()}₮<br>Delivery: ${Number(order.delivery_fee).toLocaleString()}₮<br><b>Total: ${Number(order.total).toLocaleString()}₮</b></p>`;
 const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({from,to,subject:"Payment proof uploaded — EVOITECH "+order.order_no,text:textBody,html:htmlBody})});
 const responseText=await r.text();
 let result={};
 try{result=JSON.parse(responseText)}catch{}
 if(!r.ok){
  console.error("[EVOITECH email] Resend rejected notification:",r.status,responseText);
  throw new Error("Resend "+r.status+": "+(result.message||responseText||"Unknown provider error"));
 }
 console.log("[EVOITECH email] Payment proof notification sent:",result.id||responseText);
 return result;
}