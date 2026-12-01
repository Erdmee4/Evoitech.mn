(function(){
const URL="https://wwaltaiijmjdtrobiily.supabase.co",KEY="sb_publishable_cRP6YftYxeHOcNOcatUnEw_9FvstxGJ";
const db=window.supabase.createClient(URL,KEY);
let detail=null,photos=[];
const $=id=>document.getElementById(id),money=n=>Number(n||0).toLocaleString("en-US")+"₮";
const style=document.createElement("style");style.textContent=".hero-decoration{width:min(36%,390px);flex:0 0 min(36%,390px);align-self:center}.hero-decoration img{display:block;width:100%;max-height:230px;object-fit:cover;border:1px solid #49303a;border-radius:12px;box-shadow:0 18px 45px #0008}@media(max-width:700px){.hero-decoration{width:100%;flex:auto;margin-top:18px}.hero-decoration img{max-height:190px}}.product{cursor:pointer}.product-detail{position:fixed;inset:0;z-index:90;background:#000d;display:none;align-items:center;justify-content:center;padding:16px}.product-detail.open{display:flex}.pd-box{width:min(1000px,100%);max-height:94vh;overflow:auto;background:#120f10;border:1px solid #392a30;border-radius:14px;padding:22px;display:grid;grid-template-columns:1fr 1fr;gap:24px}.pd-main{height:390px;background:#21191c;border-radius:10px;display:flex;align-items:center;justify-content:center}.pd-main img{max-width:92%;max-height:92%;object-fit:contain}.pd-thumbs{display:flex;gap:8px;overflow:auto;margin-top:10px}.pd-thumbs button{width:68px;height:68px;flex:none;background:#21191c;border:1px solid #392a30;border-radius:7px;padding:4px}.pd-thumbs img{width:100%;height:100%;object-fit:contain}.pd-info h2{font-size:26px}.pd-desc{white-space:pre-wrap;color:#b3a5aa;font-size:13px;line-height:1.8}@media(max-width:700px){.pd-box{grid-template-columns:1fr;padding:14px}.pd-main{height:260px}.pd-info h2{font-size:21px}}";
document.head.appendChild(style);
document.body.insertAdjacentHTML("beforeend",'<div class="product-detail" id="pdModal"><div class="pd-box"><div><div class="pd-main" id="pdMain"></div><div class="pd-thumbs" id="pdThumbs"></div></div><div class="pd-info"><div style="display:flex;justify-content:space-between"><small style="color:#c16b81;letter-spacing:.2em">EVOITECH PRODUCT</small><button class="close" onclick="window.closeProductDetail()">×</button></div><div class="cat" id="pdCat"></div><h2 id="pdName"></h2><div class="price" id="pdPrice"></div><p class="pd-desc" id="pdDesc"></p><div id="pdSpecs" class="pd-desc" style="border-top:1px solid #392a30;padding-top:12px;margin:12px 0;display:none"></div><p class="hint" id="pdStock"></p><button class="btn primary" id="pdAdd">Сагсанд нэмэх</button><h4 class="section-title">ТӨСТЭЙ БҮТЭЭГДЭХҮҮН</h4><div class="hint" id="pdRelated"></div></div></div></div>');
window.closeProductDetail=function(){$("pdModal").classList.remove("open")};
window.showProductPhoto=function(i){$("pdMain").innerHTML='<img src="'+photos[i]+'" alt="">'};
window.openProductDetail=async function(id){
 detail=(window.products||[]).find(p=>String(p.id)===String(id));if(!detail)return;
 $("pdCat").textContent=detail.cat||"";$("pdName").textContent=detail.name;$("pdPrice").textContent=money(detail.price);
 $("pdDesc").textContent=detail.description||"Бүтээгдэхүүний дэлгэрэнгүй тайлбар удахгүй нэмэгдэнэ.";const specs=$("pdSpecs");specs.textContent=detail.specifications||"";specs.style.display=detail.specifications?"block":"none";
 $("pdStock").textContent=Number(detail.stock)>0?"Бэлэн байгаа · "+detail.stock+" ширхэг":"Одоогоор үлдэгдэлгүй";
 photos=[detail.image_url].filter(Boolean);
 const {data}=await db.from("product_images").select("image_url").eq("product_id",detail.id).order("sort_order");
 if(data)photos=photos.concat(data.map(x=>x.image_url).filter(x=>photos.indexOf(x)<0));
 $("pdMain").innerHTML=photos.length?'<img src="'+photos[0]+'" alt="">':'<span style="font-size:76px">🎮</span>';
 $("pdThumbs").innerHTML=photos.map((u,i)=>'<button onclick="showProductPhoto('+i+')"><img src="'+u+'" alt="Зураг '+(i+1)+'"></button>').join("");
 $("pdRelated").textContent=(window.products||[]).filter(p=>p.category_id===detail.category_id&&p.id!==detail.id).slice(0,4).map(p=>p.name).join(" · ")||"Одоогоор алга";
 $("pdAdd").onclick=function(){if(window.add)window.add(detail.id)};
 $("pdModal").classList.add("open");
};
const oldRender=window.render;
window.render=function(){
 const q=$("search")?$("search").value.toLowerCase():"",list=(window.products||[]).filter(p=>(window.active==="Бүгд"||p.cat===window.active)&&p.name.toLowerCase().includes(q));
 $("grid").innerHTML=list.length?list.map((p,i)=>'<article class="product" onclick="openProductDetail(\''+p.id+'\')" style="animation-delay:'+(i*.04)+'s"><div class="photo">'+(p.image_url?'<img src="'+p.image_url+'" alt="'+p.name+'">':'<div style="font-size:72px">🎮</div>')+'</div><div class="info"><div class="cat">'+(p.cat||"")+'</div><h3>'+p.name+'</h3><div class="bottom"><span class="price">'+money(p.price)+'</span><button class="add" onclick="event.stopPropagation();add(\''+p.id+'\')">+ Сагсанд</button></div></div></article>').join(""):'<div class="empty">Бүтээгдэхүүн олдсонгүй.</div>';
};
window.syncStorefront=async function(){
 const [pr,cr,sr]=await Promise.all([db.from("products").select("*,categories(name)").eq("is_active",true).order("created_at",{ascending:false}),db.from("categories").select("name").eq("is_active",true).order("created_at"),db.from("store_settings").select("key,value")]);
 if(pr.error)throw pr.error;
 products=window.products=(pr.data||[]).map(p=>Object.assign({},p,{cat:p.categories?p.categories.name:"Бусад"}));
 cats=window.cats=["Бүгд"].concat((cr.data||[]).map(c=>c.name));active=window.active="Бүгд";
 if(window.renderChips)window.renderChips();window.render();
 const cfg=Object.fromEntries((sr.data||[]).map(x=>[x.key,x.value]));
 const storeName=String(cfg.store_name||"EVOITECH").trim()||"EVOITECH";
 const storeSlogan=String(cfg.store_slogan||"GEAR UP. PLAY BETTER.").trim();
 const theme=/^#[0-9a-f]{6}$/i.test(String(cfg.theme_color||""))?cfg.theme_color:"#812b43";
 const lighten=(hex,amount)=>"#"+[1,3,5].map(i=>Math.min(255,parseInt(hex.slice(i,i+2),16)+amount).toString(16).padStart(2,"0")).join("");
 const accentStyle=document.getElementById("storeThemeStyle")||document.createElement("style");accentStyle.id="storeThemeStyle";
 accentStyle.textContent=":root{--red:"+theme+";--red2:"+lighten(theme,35)+"}.brand span,.hero h1 span,.eyebrow,.cat{color:var(--red2)!important}.btn.primary{background:var(--red)!important;border-color:var(--red)!important}.btn:hover,.chip.active,.chip:hover{border-color:var(--red2)!important}.chip.active,.chip:hover,.add:hover{background:var(--red)!important}.product:hover{border-color:var(--red2)!important}.tag{background:var(--red)!important}.add{border-color:var(--red)!important}";
 if(!accentStyle.isConnected)document.head.appendChild(accentStyle);
 document.querySelectorAll(".brand").forEach(el=>{el.textContent=storeName});
 const footerBrand=document.querySelector(".footer strong");if(footerBrand)footerBrand.textContent=storeName;
 const heroTitle=document.querySelector(".hero h1");if(heroTitle)heroTitle.textContent=storeSlogan;
 const footerSlogan=document.querySelector(".footer strong")?.nextElementSibling;if(footerSlogan&&footerSlogan.parentElement.classList.contains("footer"))footerSlogan.textContent=storeSlogan;
 document.title=storeName+" — "+storeSlogan;

 if($("heroDescription")){$("heroDescription").textContent=cfg.hero_description||"";$("heroDescription").hidden=!cfg.hero_description}const heroDecoration=$("heroDecoration");if(heroDecoration){if(cfg.hero_image_url){heroDecoration.innerHTML='<img src="'+cfg.hero_image_url+'" alt="EVOITECH featured decoration">';heroDecoration.hidden=false}else{heroDecoration.innerHTML="";heroDecoration.hidden=true}}
 if(cfg.instagram)$("igLink").href=cfg.instagram;if(cfg.facebook)$("fbLink").href=cfg.facebook;if(cfg.phone)$("phoneLink").textContent=cfg.phone;
 document.querySelectorAll('input[name="pay"][value="QPay"]').forEach(x=>{x.disabled=true;x.checked=false});
 document.querySelectorAll('input[name="pay"][value="Банкны шилжүүлэг"]').forEach(x=>{x.checked=true});
};
window.syncStorefront().catch(e=>console.error("Storefront load failed",e));
})();