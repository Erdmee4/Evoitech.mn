(function(){
 const $=id=>document.getElementById(id);
 const priceField=$("pPrice");
 if(!priceField||!window.db)return;
 const field=priceField.closest(".field");
 const sale=document.createElement("div");
 sale.className="field";
 sale.innerHTML='<label for="pSalePercent">Хямдрал (%)</label><input id="pSalePercent" type="number" min="0" max="90" step="1" value="0" placeholder="0"><div class="hint">0 бол хямдралгүй. 1–90% хооронд тохируулна.</div>';
 field.after(sale);
 const css=document.createElement("style");
 css.textContent='.admin-sale{color:#f0a9bc;font-weight:700}';
 document.head.appendChild(css);
 const originalNew=window.newProduct;
 window.newProduct=function(){originalNew();$("pSalePercent").value=0};
 const originalEdit=window.editProduct;
 window.editProduct=async function(id){await originalEdit(id);const {data,error}=await window.db.from("products").select("sale_percent").eq("id",id).single();if(!error)$("pSalePercent").value=Number(data.sale_percent)||0};
})();