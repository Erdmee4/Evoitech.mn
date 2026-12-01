(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const payBank=document.querySelector('input[name="pay"][value="Банкны шилжүүлэг"]');
if(payBank)payBank.checked=true;
const qpay=document.querySelector('input[name="pay"][value="QPay"]');
if(qpay){qpay.checked=false;qpay.disabled=true}
const payHint=document.querySelector(".payopts")?.nextElementSibling;
if(payHint)payHint.textContent="Одоогоор зөвхөн Хаан Банкны дансаар шилжүүлэг хийнэ. QPay болон Apple Pay — COMING SOON.";

const style=document.createElement("style");
style.textContent=`
.copyline{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid #49343b;font-size:12px;overflow-wrap:anywhere}
.copyline strong{display:block;overflow-wrap:anywhere}
.copybtn{flex:0 0 auto;border:1px solid #65404c;background:#302027;color:#fff;border-radius:6px;padding:8px 10px;font-size:11px}
.bank-preview{margin:12px 0}.account-number-highlight{background:#2a1820;border:1px solid #8b4a5e;border-radius:8px;padding:12px;margin:10px 0}.account-number-highlight strong{display:block}
.modalbox{max-height:88vh;overflow-y:auto}
@media(max-width:600px){.modal{padding:8px;align-items:flex-end}.modalbox{padding:17px;width:100%;max-height:92dvh;border-radius:14px 14px 8px 8px}.copyline{align-items:flex-start}.copybtn{padding:9px 8px}}
.product.cart-added{animation:cartAddedPulse .55s ease}
@keyframes cartAddedPulse{0%{transform:scale(1)}35%{transform:scale(1.035);box-shadow:0 0 0 2px #b85b75,0 12px 32px #8b2f4a55}100%{transform:scale(1)}}
.cart-float{position:fixed;z-index:140;pointer-events:none;color:#fff;background:#812b43;border:1px solid #c16b81;border-radius:20px;padding:7px 12px;font-size:12px;font-weight:800;box-shadow:0 8px 25px #0008;animation:cartFloat .75s ease forwards}
@keyframes cartFloat{0%{opacity:0;transform:translateY(10px) scale(.8)}20%{opacity:1}100%{opacity:0;transform:translateY(-48px) scale(1.08)}}
#count.cart-bump{display:inline-block;animation:cartBump .35s ease}
@keyframes cartBump{50%{transform:scale(1.55);color:#f1a9bd}}
.receipt-success{display:block;margin-top:13px;padding:13px;border:1px solid #477d5a;border-radius:8px;background:#14251a;color:#c5f0d0!important;font-size:12px;line-height:1.7}
.receipt-error{display:block;margin-top:13px;padding:13px;border:1px solid #9a6042;border-radius:8px;background:#2b1d17;color:#ffd2b5!important;font-size:12px;line-height:1.7}

`;
document.head.appendChild(style);

// Animate a product card and cart counter whenever an item is added.
const originalCartAdd=window.add;
if(typeof originalCartAdd==="function"){
 window.add=function(id){
  const result=originalCartAdd.apply(this,arguments);
  const button=Array.from(document.querySelectorAll(".add")).find(el=>(el.getAttribute("onclick")||"").includes(String(id)));
  const card=button?.closest(".product");
  if(card){card.classList.remove("cart-added");void card.offsetWidth;card.classList.add("cart-added");setTimeout(()=>card.classList.remove("cart-added"),650)}
  const counter=$("count");
  if(counter){counter.classList.remove("cart-bump");void counter.offsetWidth;counter.classList.add("cart-bump");setTimeout(()=>counter.classList.remove("cart-bump"),450)}
  const float=document.createElement("span");float.className="cart-float";float.textContent="+1 САГСАНД";
  const target=button||counter;
  if(target){const rect=target.getBoundingClientRect();float.style.left=Math.max(8,Math.min(innerWidth-140,rect.left))+"px";float.style.top=Math.max(8,rect.top-8)+"px";document.body.appendChild(float);setTimeout(()=>float.remove(),800)}
  return result;
 };
}

const bankPreview=document.createElement("div");
bankPreview.className="delivery bank-preview";
bankPreview.id="bankPreview";
bankPreview.hidden=true;
bankPreview.innerHTML='<b>Хаан Банкны дансны мэдээлэл</b><div class="copyline"><span>Данс эзэмшигч<strong>ENKHTOR ERDEMBAYAR</strong></span><button class="copybtn" onclick="window.copyBankValue(\'ENKHTOR ERDEMBAYAR\')">Хуулах</button></div><div class="copyline account-number-highlight"><span style="display:block;width:100%">ДАНСНЫ ДУГААР · ШИЛЖҮҮЛЭХ<strong style="font-size:25px;letter-spacing:1.5px;margin:5px 0;color:#fff">5401055164</strong></span><button class="copybtn" onclick="window.copyBankValue(\'5401055164\')">Хуулах</button></div><div class="copyline"><span>IBAN<strong>MN700005005401055164</strong></span><button class="copybtn" onclick="window.copyBankValue(\'MN700005005401055164\')">Хуулах</button></div>';
// Bank account details are intentionally shown only after the address/order request succeeds.
bankPreview.hidden=true;
window.copyBankValue=async function(value){
 try{await navigator.clipboard.writeText(value);toast("Хуулагдлаа")}
 catch(e){const t=document.createElement("textarea");t.value=value;document.body.appendChild(t);t.select();document.execCommand("copy");t.remove();toast("Хуулагдлаа")}
};

const nameField=document.createElement("div");
nameField.className="field";
nameField.innerHTML='<label>Захиалагчийн нэр *</label><input id="customerName" autocomplete="name" placeholder="Овог нэр"><label style="margin-top:8px">Gmail / Имэйл *</label><input id="customerEmail" type="email" autocomplete="email" placeholder="example@gmail.com">';
$("district").closest(".fields2").before(nameField);
const deliveryInfo=document.createElement("div");
deliveryInfo.className="field";
deliveryInfo.innerHTML='<label>Хүргэлтийн төлбөр</label><div class="delivery"><b>10,000₮</b> — бүх захиалгад тогтмол. Төлбөр баталгаажсанаас хойш 7–14 хоногт хүргэнэ.</div>';
$("coords").parentElement.after(deliveryInfo);

document.body.insertAdjacentHTML("beforeend",'<div id="receiptSuccessPopup" style="display:none;position:fixed;inset:0;z-index:99999;background:#080608dd;align-items:center;justify-content:center;padding:20px"><div style="width:min(420px,100%);background:#1d1519;border:1px solid #477d5a;border-radius:16px;padding:26px;text-align:center;box-shadow:0 20px 70px #000b;animation:receiptPop .28s ease"><div style="font-size:42px;color:#8de0a2">✓</div><h2 style="color:#fff;margin:8px 0">Баримт амжилттай илгээгдлээ!</h2><p style="color:#e5d9dd;line-height:1.7;font-size:14px">Төлбөрийг шалгаж баталгаажуулахыг <b style="color:#a8e8b7">1–60 минут</b> хүлээнэ үү.</p><button id="receiptPopupClose" class="btn primary" style="width:100%;margin-top:12px">Ойлголоо</button></div></div>');
const popupStyle=document.createElement("style");popupStyle.textContent="@keyframes receiptPop{from{opacity:0;transform:translateY(12px) scale(.96)}to{opacity:1;transform:translateY(0) scale(1)}}";document.head.appendChild(popupStyle);
$("receiptPopupClose").addEventListener("click",()=>{$("receiptSuccessPopup").style.display="none"});
document.body.insertAdjacentHTML("beforeend",'<div class="modal" id="orderResult"><div class="modalbox"><div style="display:flex;justify-content:space-between;align-items:center"><h2>Захиалга үүслээ</h2><button class="close" onclick="document.getElementById(\'orderResult\').classList.remove(\'show\')">×</button></div><div id="orderInfo"></div><div class="field"><label>Шилжүүлгийн баримт (JPG, PNG, WebP, PDF · 3MB хүртэл)</label><input id="receiptFile" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"></div><button class="btn primary" style="width:100%" onclick="window.sendOrderReceipt()">Төлбөр төлсөн — баримт илгээх</button><p class="hint" id="receiptStatus">Баримт илгээхгүйгээр энэ цонхыг хааж болно. Захиалга төлбөр хүлээгдэж буй төлөвт үлдэнэ.</p></div></div>');
let currentOrder=null;

window.placeOrder=async function(){
 const required=["customerName","customerEmail","district","khoroo","building","entrance","door","phone","details"];
 for(const id of required){if(!$(id).value.trim()){$(id).focus();toast("Бүх талбарыг бөглөнө үү");return}}
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($("customerEmail").value.trim())){$("customerEmail").focus();toast("Зөв имэйл хаяг оруулна уу");return}
 if(!coords){toast("Газрын зураг дээр байршлаа сонгоно уу");return}
 const items=Object.entries(cart).map(([product_id,quantity])=>({product_id,quantity}));
 if(!items.length){toast("Сагс хоосон байна");return}
 const address={district:$("district").value.trim(),khoroo:$("khoroo").value.trim(),building:$("building").value.trim(),entrance:$("entrance").value.trim(),unit:$("door").value.trim(),details:$("details").value.trim()};
 const button=document.querySelector('#checkoutModal .btn.primary');
 button.disabled=true;button.textContent="Захиалга үүсгэж байна...";
 try{
  const requestHeaders={"Content-Type":"application/json"};
  const accessToken=window.evoCustomerAuth?await window.evoCustomerAuth.getAccessToken():null;
  if(accessToken)requestHeaders.Authorization="Bearer "+accessToken;
  const response=await fetch("/api/orders/create",{method:"POST",headers:requestHeaders,body:JSON.stringify({customer_name:$("customerName").value.trim(),customer_email:$("customerEmail").value.trim(),phone:$("phone").value.trim(),address,coordinates:{lat:coords.lat,lng:coords.lng},items})});
  const result=await response.json();
  if(!response.ok){const detail=[result.error||"Захиалга үүссэнгүй.",result.failed_step?("Алдаа гарсан хэсэг: "+result.failed_step):"",result.order_created?("Захиалга үүссэн байна: "+(result.order_no||"дугааргүй")):""].filter(Boolean).join(" · ");throw new Error(detail)}
  const bank=result.bank||{};
  const reference=result.order.transfer_reference||"";
  currentOrder={order_no:result.order.order_no,phone:$("phone").value.trim()};
  const line=(label,value)=>'<div class="copyline"><span>'+label+'<strong>'+esc(value)+'</strong></span><button class="copybtn" onclick="window.copyBankValue(\''+esc(value).replace(/'/g,"\\'")+'\')">Хуулах</button></div>';
  const subtotal=Number(result.order.subtotal||0),fee=Number(result.order.delivery_fee||10000),total=Number(result.order.total||subtotal+fee);
  $("orderInfo").innerHTML='<div class="delivery"><b>Захиалгын дугаар: '+esc(result.order.order_no)+'</b><br>Төлөв: Баталгаажуулалт хүлээгдэж байна</div>'+
   '<div class="delivery" style="margin:12px 0;border-color:#9a6b3d;background:#302319;color:#ffe0b3"><b>Түр хүлээнэ үү.</b><br>Таны захиалга болон төлбөрийг утсаар шалгаж баталгаажуулна. Баталгаажуулалт 1–60 минут үргэлжилж болно. Энэ хугацаанд түр хүлээнэ үү.</div>'+
   '<div style="margin:12px 0;padding:16px;background:#120e10;border:1px solid #684151;border-radius:10px"><div style="font-size:11px;color:#c6aab3">НИЙТ ТӨЛӨХ ДҮН</div><strong style="display:block;font-size:30px;color:#fff;margin:4px 0 12px">'+total.toLocaleString("mn-MN")+'₮</strong><button class="copybtn" style="width:100%" onclick="window.copyBankValue(\''+total+'\')">Нийт дүн хуулах</button><div style="border-top:1px solid #50303b;margin-top:14px;padding-top:12px;font-size:11px;color:#c6aab3">ГҮЙЛГЭЭНИЙ УТГА · 6 ОРОНТОЙ КОД</div><strong style="display:block;font-size:28px;letter-spacing:4px;color:#fff;margin:6px 0 10px">'+esc(reference)+'</strong><button class="copybtn" style="width:100%" onclick="window.copyBankValue(\''+esc(reference)+'\')">Гүйлгээний код хуулах</button></div>'+
   '<div style="margin:8px 0;padding:10px;border:1px solid #8b4a33;background:#38251c;color:#ffcf9c;border-radius:7px;font-size:11px;line-height:1.5"><b>⚠️ Анхааруулга:</b> Гүйлгээний утга дээрх кодыг зөрүүлж бичсэн тохиолдолд төлбөр баталгаажихгүй болохыг анхаарна уу.</div>'+
   '<b>Шилжүүлгийн мэдээлэл · '+esc(bank.name||"Хаан Банк")+'</b>'+
   line("Данс эзэмшигч",bank.holder||"ENKHTOR ERDEMBAYAR")+
   line("Дансны дугаар",bank.account||"5401055164")+
   line("IBAN",bank.iban||"MN700005005401055164")+
   '<p>Дээрх нийт дүнг яг шилжүүлж, гүйлгээний утгад 6 оронтой кодыг хуулж тавина уу. Төлбөр шилжүүлсний дараа баримтаа оруулна. Банкны орлогыг эзэмшигч шалгаж байж баталгаажуулна.</p>';
  cart={};updateCart();closeCheckout();$("orderResult").classList.add("show");
  $("receiptStatus").textContent="Захиалга амжилттай үүслээ. Баримтаа энд оруулна уу.";
 }catch(e){toast(e.message||"Алдаа гарлаа")}
 finally{button.disabled=false;button.textContent="Хаягаа баталгаажуулах"}
};
window.sendOrderReceipt=async function(){
 if(!currentOrder)return;
 const f=$("receiptFile").files[0];
 if(!f){$("receiptStatus").textContent="Эхлээд баримтын файл сонгоно уу.";return}
 if(f.size>3*1024*1024){$("receiptStatus").textContent="Файл 3MB-аас бага байх ёстой.";return}
 const b=$("receiptStatus");b.textContent="Илгээж байна...";
 try{
  const base64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.onerror=reject;reader.readAsDataURL(f)});
  const r=await fetch("/api/orders/receipt",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({order_no:currentOrder.order_no,phone:currentOrder.phone,file_name:f.name,mime_type:f.type,file_base64:base64})});
  const data=await r.json();
  if(!r.ok){
   b.className=data.receipt_saved?"hint receipt-error":"hint";
   throw new Error(data.error||"Илгээж чадсангүй.");
  }
  b.className="hint receipt-success";
  b.textContent="✓ Баримт илгээгдлээ. Баталгаажуулалт 1–60 минут үргэлжилж болно.";
  $("receiptFile").value="";
  $("receiptSuccessPopup").style.display="flex";
 }catch(e){b.textContent=e.message;if(!b.classList.contains("receipt-error"))b.className="hint"}
};
})();