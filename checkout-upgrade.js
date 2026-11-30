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
.bank-preview{margin:12px 0}
.modalbox{max-height:88vh;overflow-y:auto}
@media(max-width:600px){.modal{padding:8px;align-items:flex-end}.modalbox{padding:17px;width:100%;max-height:92dvh;border-radius:14px 14px 8px 8px}.copyline{align-items:flex-start}.copybtn{padding:9px 8px}}
`;
document.head.appendChild(style);

const bankPreview=document.createElement("div");
bankPreview.className="delivery bank-preview";
bankPreview.id="bankPreview";
bankPreview.hidden=true;
bankPreview.innerHTML='<b>Хаан Банкны дансны мэдээлэл</b><div class="copyline"><span>Данс эзэмшигч<strong>ENKHTOR ERDEMBAYAR</strong></span><button class="copybtn" onclick="window.copyBankValue(\'ENKHTOR ERDEMBAYAR\')">Хуулах</button></div><div class="copyline"><span>Дансны дугаар<strong>5401055164</strong></span><button class="copybtn" onclick="window.copyBankValue(\'5401055164\')">Хуулах</button></div><div class="copyline"><span>IBAN<strong>MN700005005401055164</strong></span><button class="copybtn" onclick="window.copyBankValue(\'MN700005005401055164\')">Хуулах</button></div>';
document.querySelector(".payopts")?.after(bankPreview);
function toggleBank(){bankPreview.hidden=!document.querySelector('input[name="pay"][value="Банкны шилжүүлэг"]')?.checked}
document.querySelectorAll('input[name="pay"]').forEach(x=>x.addEventListener("change",toggleBank));
toggleBank();
window.copyBankValue=async function(value){
 try{await navigator.clipboard.writeText(value);toast("Хуулагдлаа")}
 catch(e){const t=document.createElement("textarea");t.value=value;document.body.appendChild(t);t.select();document.execCommand("copy");t.remove();toast("Хуулагдлаа")}
};

const nameField=document.createElement("div");
nameField.className="field";
nameField.innerHTML='<label>Захиалагчийн нэр *</label><input id="customerName" autocomplete="name" placeholder="Овог нэр">';
$("district").closest(".fields2").before(nameField);
const deliveryInfo=document.createElement("div");
deliveryInfo.className="field";
deliveryInfo.innerHTML='<label>Хүргэлтийн төлбөр</label><div class="delivery"><b>10,000₮</b> — бүх захиалгад тогтмол. Төлбөр баталгаажсанаас хойш 7–14 хоногт хүргэнэ.</div>';
$("coords").parentElement.after(deliveryInfo);

document.body.insertAdjacentHTML("beforeend",'<div class="modal" id="orderResult"><div class="modalbox"><div style="display:flex;justify-content:space-between;align-items:center"><h2>Захиалга үүслээ</h2><button class="close" onclick="document.getElementById(\'orderResult\').classList.remove(\'show\')">×</button></div><div id="orderInfo"></div><div class="field"><label>Шилжүүлгийн баримт (JPG, PNG, WebP, PDF · 3MB хүртэл)</label><input id="receiptFile" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"></div><button class="btn primary" style="width:100%" onclick="window.sendOrderReceipt()">Баримт илгээх</button><p class="hint" id="receiptStatus">Баримт илгээхгүйгээр энэ цонхыг хааж болно. Захиалга төлбөр хүлээгдэж буй төлөвт үлдэнэ.</p></div></div>');
let currentOrder=null;

window.placeOrder=async function(){
 const required=["customerName","district","khoroo","building","entrance","door","phone","details"];
 for(const id of required){if(!$(id).value.trim()){$(id).focus();toast("Бүх талбарыг бөглөнө үү");return}}
 if(!coords){toast("Газрын зураг дээр байршлаа сонгоно уу");return}
 const items=Object.entries(cart).map(([product_id,quantity])=>({product_id,quantity}));
 if(!items.length){toast("Сагс хоосон байна");return}
 const address={district:$("district").value.trim(),khoroo:$("khoroo").value.trim(),building:$("building").value.trim(),entrance:$("entrance").value.trim(),unit:$("door").value.trim(),details:$("details").value.trim()};
 const button=document.querySelector('#checkoutModal .btn.primary');
 button.disabled=true;button.textContent="Захиалга үүсгэж байна...";
 try{
  const response=await fetch("/api/orders/create",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({customer_name:$("customerName").value.trim(),phone:$("phone").value.trim(),address,coordinates:{lat:coords.lat,lng:coords.lng},items})});
  const result=await response.json();
  if(!response.ok)throw new Error(result.error||"Захиалга үүссэнгүй.");
  const bank=result.bank||{};
  const reference=result.order.transfer_reference||"";
  currentOrder={order_no:result.order.order_no,phone:$("phone").value.trim()};
  const line=(label,value)=>'<div class="copyline"><span>'+label+'<strong>'+esc(value)+'</strong></span><button class="copybtn" onclick="window.copyBankValue(\''+esc(value).replace(/'/g,"\\'")+'\')">Хуулах</button></div>';
  $("orderInfo").innerHTML='<div class="delivery"><b>Захиалгын дугаар: '+esc(result.order.order_no)+'</b><br>Төлөв: Төлбөр хүлээгдэж байна<br><br><b>Шилжүүлгийн мэдээлэл · '+esc(bank.name||"Хаан Банк")+'</b>'+
   line("Данс эзэмшигч",bank.holder||"ENKHTOR ERDEMBAYAR")+
   line("Дансны дугаар",bank.account||"5401055164")+
   line("IBAN",bank.iban||"MN700005005401055164")+
   line("Гүйлгээний утга",reference)+
   '<p>Дүн: <b>'+Number(result.order.total).toLocaleString("en-US")+'₮</b></p><p>Гүйлгээний утгад дээрх тусгай кодыг яг хэвээр нь бичнэ үү. Төлбөр шилжүүлсний дараа баримтаа оруулна уу. Банкны орлогыг эзэмшигч шалгаж байж баталгаажуулна.</p></div>';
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
  const data=await r.json();if(!r.ok)throw new Error(data.error||"Илгээж чадсангүй.");
  b.textContent=data.message;$("receiptFile").value="";
 }catch(e){b.textContent=e.message}
};
})();