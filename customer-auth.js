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
})();