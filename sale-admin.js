(function(){
 const $=id=>document.getElementById(id),db=window.db;
 const priceField=$("pPrice");
 if(!priceField||!db)return;
 const field=priceField.closest(".field");
 const sale=document.createElement("div");
 sale.className="field";
 sale.innerHTML='<label for="pSalePercent">Хямдрал (%)</label><input id="pSalePercent" type="number" min="0" max="90" step="1" value="0" placeholder="0"><div class="hint">0 бол хямдралгүй. 10–90% хооронд тохируулна.</div>';
 field.after(sale);
 const css=document.createElement("style");
 css.textContent='.sale-preview{font-size:12px;color:#e9b6c4;margin-top:4px}.admin-sale{color:#f0a9bc;font-weight:700}';
 document.head.appendChild(css);
 const originalNew=window.newProduct;
 window.newProduct=function(){originalNew();$("pSalePercent").value=0;window._saleEditingId=null};
 const originalEdit=window.editProduct;
 window.editProduct=async function(id){
   await originalEdit(id);
   const {data,error}=await db.from("products").select("sale_percent").eq("id",id).single();
   if(!error)$("pSalePercent").value=Number(data.sale_percent)||0;
   window._saleEditingId=id;
 };
 const originalSave=window.saveProduct;
 window.saveProduct=async function(){
   const raw=Number($("pSalePercent").value||0);
   if(!Number.isInteger(raw)||raw<0||raw>90){$("productStatus").textContent="Хямдрал 0–90% бүхэл тоо байх ёстой.";return}
   const name=$("pName").value.trim();
   const id=window._saleEditingId;
   await originalSave();
   if($("editor").classList.contains("hidden")===false)return;
   let productId=id;
   if(!productId){
     const {data}=await db.from("products").select("id").eq("name",name).order("created_at",{ascending:false}).limit(1).maybeSingle();
     productId=data&&data.id;
   }
   if(!productId)return;
   const {error}=await db.from("products").update({sale_percent:raw}).eq("id",productId);
   if(error){$("productStatus").textContent="Бараа хадгалагдсан ч хямдрал хадгалахад алдаа гарлаа: "+error.message;return}
   $("productStatus").textContent=raw?("Бараа хадгалагдлаа. "+raw+"%-ийн хямдрал идэвхтэй."):"Бараа хадгалагдлаа. Хямдралгүй.";
   window._saleEditingId=null;
   await window.loadProducts();
 };
})();