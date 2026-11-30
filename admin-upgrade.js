(function(){
const $=id=>document.getElementById(id),db=window.db||null;
const css=document.createElement("style");css.textContent=".thumbrow{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.thumbrow img{width:68px;height:68px;object-fit:contain;background:#21191c;border:1px solid #392a30;border-radius:6px;padding:4px}.admin-actions{display:flex;gap:6px;flex-wrap:wrap}";
document.head.appendChild(css);
const editor=$("pDescription");if(editor){const field=editor.closest(".field");const spec=document.createElement("div");spec.className="field wide";spec.innerHTML='<label>Техникийн үзүүлэлтүүд</label><textarea id="pSpecifications" rows="4" placeholder="Жишээ: DPI: 26000&#10;Холболт: Wireless / USB-C&#10;Жин: 55g"></textarea>';field.after(spec)}
const img=$("pImage");if(img){img.multiple=false;const extra=document.createElement("div");extra.className="field wide";extra.innerHTML='<label>Нэмэлт зургууд (олон зураг сонгож болно)</label><input id="pExtraImages" type="file" accept="image/png,image/jpeg,image/webp" multiple><div class="hint">Нэг зураг 5MB хүртэл.</div><div class="thumbrow" id="extraPreview"></div>';img.closest(".field").after(extra);$("pExtraImages").addEventListener("change",function(){$("extraPreview").innerHTML=Array.from(this.files).map(f=>'<span class="hint">'+f.name+'</span>').join("")})}
const settings=$("settings");if(settings){const box=document.createElement("div");box.className="panel";box.style.marginTop="18px";box.innerHTML='<h3>Төлбөрийн тохиргоо</h3><label class="check"><input type="checkbox" id="qpayEnabled" disabled> QPay — COMING SOON (одоогоор идэвхгүй)</label><label class="check"><input type="checkbox" id="appleEnabled" disabled> Apple Pay (одоогоор идэвхгүй)</label><p class="hint">QPay API нууц мэдээллийг зөвхөн Vercel Environment Variables-д хадгална. Admin энд нууц түлхүүр хадгалахгүй.</p><div class="status" id="paymentStatus"></div>';settings.appendChild(box)}
const originalLoadCategories=window.loadCategories;
window.loadCategories=async function(){
 await originalLoadCategories();
 const {data}=await window.db.from("categories").select("*").order("created_at");
 if(!data)return;
 $("categoryList").innerHTML='<table><thead><tr><th>Нэр</th><th>Төлөв</th><th>Үйлдэл</th></tr></thead><tbody>'+data.map(c=>'<tr><td><input id="cat_'+c.id+'" value="'+String(c.name).replace(/"/g,"&quot;")+'" style="min-width:130px;background:#100d0f;color:white;border:1px solid #392a30;padding:8px"></td><td>'+(c.is_active?"Идэвхтэй":"Нууц")+'</td><td class="admin-actions"><button class="btn" onclick="renameCategory(\''+c.id+'\')">Нэр хадгалах</button><button class="btn" onclick="setCategoryActive(\''+c.id+'\','+(!c.is_active)+')">'+(c.is_active?"Нуух":"Идэвхжүүлэх")+'</button><button class="btn danger" onclick="removeCategory(\''+c.id+'\')">Устгах</button></td></tr>').join("")+'</tbody></table>';
};
window.renameCategory=async function(id){const name=$("cat_"+id).value.trim();if(!name)return;const {error}=await window.db.from("categories").update({name}).eq("id",id);$("categoryStatus").textContent=error?error.message:"Ангиллын нэр шинэчлэгдлээ.";if(!error){await window.loadCategories();await window.loadProducts()}};
window.removeCategory=async function(id){if(!confirm("Ангиллыг устгах уу? Энэ ангилалд байгаа барааг 'Ангилалгүй' болгоно."))return;const {error:e1}=await window.db.from("products").update({category_id:null}).eq("category_id",id);if(e1){$("categoryStatus").textContent=e1.message;return}const {error}=await window.db.from("categories").delete().eq("id",id);$("categoryStatus").textContent=error?error.message:"Ангилал устгагдлаа.";if(!error){await window.loadCategories();await window.loadProducts()}};
const oldSave=window.saveProduct;
window.saveProduct=async function(){
 await oldSave();
 const files=Array.from($("pExtraImages")?$("pExtraImages").files:[]);if(!files.length)return;
 const name=$("pName").value.trim(),{data:row}=await window.db.from("products").select("id").eq("name",name).order("created_at",{ascending:false}).limit(1).maybeSingle();if(!row)return;
 const rows=[];
 for(let i=0;i<files.length;i++){const f=files[i];if(f.size>5*1024*1024){$("productStatus").textContent=f.name+" 5MB-аас их байна.";continue}const ext=f.name.split(".").pop().toLowerCase(),path=crypto.randomUUID()+"."+ext;const up=await window.db.storage.from("product-images").upload(path,f);if(up.error){$("productStatus").textContent=up.error.message;continue}rows.push({product_id:row.id,image_url:window.db.storage.from("product-images").getPublicUrl(path).data.publicUrl,sort_order:i+1})}
 if(rows.length){const {error}=await window.db.from("product_images").insert(rows);$("productStatus").textContent=error?error.message:"Бүтээгдэхүүн болон нэмэлт зургууд хадгалагдлаа."}
 $("pExtraImages").value="";$("extraPreview").innerHTML="";
};
const oldSettings=window.loadSettings;
window.loadSettings=async function(){await oldSettings();const {data}=await window.db.from("store_settings").select("key,value").in("key",["qpay_enabled","apple_pay_enabled"]);const cfg=Object.fromEntries((data||[]).map(x=>[x.key,x.value]));if($("qpayEnabled")){$("qpayEnabled").checked=false;$("qpayEnabled").disabled=true;}if($("appleEnabled"))$("appleEnabled").checked=false};
const oldSaveSettings=window.saveSettings;
window.saveSettings=async function(){await oldSaveSettings();const enabled=$("qpayEnabled").checked;const {data}=await window.db.from("store_settings").select("key").eq("key","qpay_enabled").maybeSingle();const res=data?await window.db.from("store_settings").update({value:enabled}).eq("key","qpay_enabled"):await window.db.from("store_settings").insert({key:"qpay_enabled",value:enabled});$("paymentStatus").textContent=res.error?res.error.message:"Төлбөрийн тохиргоо хадгалагдлаа."};
if($("app")&&!$("app").classList.contains("hidden"))window.loadCategories();
})();