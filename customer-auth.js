(function(){
 const SUPABASE_URL="https://wwaltaiijmjdtrobiily.supabase.co";
 const SUPABASE_ANON_KEY="sb_publishable_cRP6YftYxeHOcNOcatUnEw_9FvstxGJ";
 const client=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
 window.evoCustomerAuth={
  client,
  async getAccessToken(){const {data}=await client.auth.getSession();return data.session?.access_token||null}
 };
 const actions=document.querySelector(".nav .actions");
 if(actions&&!document.getElementById("accountNav")){
  const link=document.createElement("a");
  link.id="accountNav";link.href="/account.html";link.className="btn";
  link.textContent="Миний бүртгэл";
  link.style.textDecoration="none";link.style.display="inline-flex";link.style.alignItems="center";
  actions.insertBefore(link,actions.firstChild);
 }
 const css=document.createElement("style");
 css.textContent=`
 #registerGate{position:fixed;inset:0;z-index:120;background:#000d;display:none;align-items:center;justify-content:center;padding:16px}
 #registerGate.open{display:flex}
 #registerGate .gate-box{width:min(430px,100%);background:#120f10;border:1px solid #65404c;border-radius:13px;padding:24px;box-shadow:0 24px 80px #000b}
 #registerGate h2{margin:0 0 8px;font-size:21px}
 #registerGate p{color:#b9aab0;font-size:12px;line-height:1.7}
 #registerGate label{display:block;color:#c8b9be;font-size:11px;margin:13px 0 6px}
 #registerGate input{width:100%;box-sizing:border-box;background:#1b1618;border:1px solid #423238;border-radius:7px;padding:12px;color:white;font:inherit}
 #registerGate .gate-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:15px}
 #registerGate button{border:1px solid #713047;background:#812b43;color:#fff;border-radius:7px;padding:12px;font-weight:700;cursor:pointer}
 #registerGate button.secondary{background:#21181c;border-color:#49343b}
 #registerGate .gate-close{float:right;background:transparent;border:0;font-size:24px;padding:0 5px}
 #gateMessage{min-height:18px;color:#e6cdd5;font-size:12px;line-height:1.6;margin-top:12px}
 `;
 document.head.appendChild(css);
 document.body.insertAdjacentHTML("beforeend",'<div id="registerGate"><div class="gate-box"><button class="gate-close" id="gateClose" aria-label="Close">×</button><div style="color:#c16b81;font-size:10px;letter-spacing:.2em;font-weight:800">EVOITECH ACCOUNT</div><h2>Бүртгэл үүсгээд сагсанд нэмээрэй</h2><p>Захиалгаа хянахын тулд эхлээд бүртгэл үүсгэх эсвэл өөрийн бүртгэлээр нэвтэрнэ үү. Бараа сагсанд нэмэгдэхийн өмнө бүртгэл шаардлагатай.</p><label for="gateEmail">Имэйл хаяг</label><input id="gateEmail" type="email" autocomplete="email" placeholder="example@gmail.com"><label for="gatePassword">Нууц үг</label><input id="gatePassword" type="password" autocomplete="new-password" placeholder="Дор хаяж 6 тэмдэгт"><div class="gate-actions"><button id="gateSignUp">Бүртгэл үүсгэх</button><button class="secondary" id="gateSignIn">Нэвтрэх</button></div><div id="gateMessage" role="status"></div><p style="margin-bottom:0">Бүртгэлтэй юу? Нэвтрэх товчийг дарна уу.</p></div></div>');
 const $=id=>document.getElementById(id);
 let pendingProductId=null,addingAfterAuth=false;
 const originalAdd=window.add;
 function message(s){$("gateMessage").textContent=s}
 function closeGate(){$("registerGate").classList.remove("open")}
 function addPending(){if(pendingProductId===null||addingAfterAuth)return;addingAfterAuth=true;const id=pendingProductId;pendingProductId=null;closeGate();if(typeof originalAdd==="function")originalAdd(id);addingAfterAuth=false}
 window.add=async function(id){
  const {data}=await client.auth.getSession();
  if(data.session){if(typeof originalAdd==="function")originalAdd(id);return}
  pendingProductId=id;
  $("registerGate").classList.add("open");
 };
 $("gateClose").addEventListener("click",closeGate);
 $("registerGate").addEventListener("click",e=>{if(e.target===$("registerGate"))closeGate()});
 $("gateSignUp").addEventListener("click",async()=>{
  const email=$("gateEmail").value.trim(),password=$("gatePassword").value;
  if(!email||!password){message("Имэйл болон нууц үгээ оруулна уу.");return}
  if(password.length<6){message("Нууц үг дор хаяж 6 тэмдэгт байх ёстой.");return}
  message("Бүртгэл үүсгэж байна...");
  const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:location.origin+"/account.html"}});
  if(error){message(error.message);return}
  if(data.session){message("Бүртгэл амжилттай!");addPending()}
  else message("Бүртгэл үүслээ. Имэйлээ шалгаж баталгаажуулаад энэ цонхноос нэвтэрнэ үү.");
 });
 $("gateSignIn").addEventListener("click",async()=>{
  const email=$("gateEmail").value.trim(),password=$("gatePassword").value;
  if(!email||!password){message("Имэйл болон нууц үгээ оруулна уу.");return}
  message("Нэвтэрч байна...");
  const {data,error}=await client.auth.signInWithPassword({email,password});
  if(error){message(error.message);return}
  message("Амжилттай нэвтэрлээ.");
  addPending();
 });
 client.auth.onAuthStateChange((event,session)=>{
  if(event==="SIGNED_IN"&&session&&pendingProductId!==null)addPending();
 });
})();