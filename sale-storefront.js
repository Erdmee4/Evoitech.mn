(function(){
  const money=n=>Number(n||0).toLocaleString("en-US")+"₮";
  const salePercent=p=>Math.max(0,Math.min(90,Number(p.sale_percent)||0));
  const salePrice=p=>Math.round(Number(p.price||0)*(100-salePercent(p))/100);
  const priceMarkup=p=>{
    const pct=salePercent(p);
    return pct ? '<span class="sale-price">'+money(salePrice(p))+'</span><span class="old-price">'+money(p.price)+'</span>' : '<span class="sale-price">'+money(p.price)+'</span>';
  };
  const css=document.createElement("style");
  css.textContent='.sale-ribbon{position:absolute;top:12px;right:12px;background:#a83250;color:#fff;padding:6px 8px;border-radius:4px;font-size:10px;font-weight:800;letter-spacing:.04em}.price-stack{display:flex;flex-direction:column;gap:4px;align-items:flex-start}.sale-price{font-size:14px;font-weight:800;color:#fff}.old-price{font-size:11px;color:#95878c;text-decoration:line-through;font-weight:500}.cart-prices{display:flex;flex-direction:column;gap:3px}.cart-prices .old-price{font-size:10px}.pd-price-stack{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.pd-price-stack .sale-price{font-size:22px;color:#fff}.pd-price-stack .old-price{font-size:14px}.pd-sale-label{background:#a83250;color:white;padding:5px 8px;border-radius:4px;font-size:11px;font-weight:800}';
  document.head.appendChild(css);

  const oldRender=window.render;
  window.render=function(){
    const q=document.getElementById("search")?document.getElementById("search").value.toLowerCase():"";
    const list=(window.products||[]).filter(p=>(window.active==="Бүгд"||p.cat===window.active)&&p.name.toLowerCase().includes(q));
    const grid=document.getElementById("grid");
    grid.innerHTML=list.length?list.map((p,i)=>{
      const pct=salePercent(p);
      return '<article class="product" onclick="openProductDetail(\''+p.id+'\')" style="animation-delay:'+(i*.04)+'s"><div class="photo">'+(p.image_url?'<img src="'+p.image_url+'" alt="'+p.name+'">':'<div style="font-size:72px">🎮</div>')+(pct?'<span class="sale-ribbon">-'+pct+'%</span>':'')+'</div><div class="info"><div class="cat">'+(p.cat||"")+'</div><h3>'+p.name+'</h3><div class="bottom"><div class="price-stack">'+priceMarkup(p)+'</div><button class="add" onclick="event.stopPropagation();add(\''+p.id+'\')">+ Сагсанд</button></div></div></article>';
    }).join(""):'<div class="empty">Бүтээгдэхүүн олдсонгүй.</div>';
  };

  const oldUpdateCart=window.updateCart;
  window.updateCart=function(){
    const count=Object.values((typeof cart!=='undefined'?cart:{})).reduce((a,b)=>a+b,0);
    const countEl=document.getElementById("count");if(countEl)countEl.textContent=count;
    const items=Object.entries((typeof cart!=='undefined'?cart:{}));
    const container=document.getElementById("cartItems");
    if(container)container.innerHTML=items.length?items.map(([id,n])=>{
      const p=(window.products||[]).find(x=>String(x.id)===String(id));if(!p)return "";
      return '<div class="cart-row"><div><b>'+p.name+'</b><div class="cart-prices">'+priceMarkup(p)+'</div></div><div class="qty"><button onclick="changeQty(\''+id+'\',-1)">−</button>'+n+'<button onclick="changeQty(\''+id+'\',1)">+</button></div></div>';
    }).join(""):'<p class="hint">Таны сагс хоосон байна.</p>';
    const total=items.reduce((sum,[id,n])=>{const p=(window.products||[]).find(x=>String(x.id)===String(id));return sum+(p?salePrice(p)*n:0)},0);
    const totalEl=document.getElementById("cartTotal");if(totalEl)totalEl.textContent=money(total);
  };

  const oldOpen=window.openProductDetail;
  if(oldOpen)window.openProductDetail=async function(id){
    await oldOpen(id);
    const p=(window.products||[]).find(x=>String(x.id)===String(id));if(!p)return;
    const pct=salePercent(p),el=document.getElementById("pdPrice");
    el.innerHTML='<div class="pd-price-stack">'+priceMarkup(p)+(pct?'<span class="pd-sale-label">-'+pct+'% ХЯМДРАЛ</span>':'')+'</div>';
  };
  if(window.render)window.render();
  if(window.updateCart)window.updateCart();
})();