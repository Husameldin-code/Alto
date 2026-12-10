import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://infgtdsdjfxuigptlysz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_exAznldYhzQ66Nkif2Ukyg_aoBusFN7";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

const $ = (id) => document.getElementById(id);
const sections = [
  ["hero","Homepage hero"],["stats","Homepage statistics"],["about","About ALTO"],
  ["services","Services"],["products","Products"],["process","How we work"],
  ["origins","Sourcing network"],["quality","Quality & standards"],
  ["contact","Contact details"],["footer","Footer"],["seo","SEO metadata"]
];
let current = null;
let records = new Map();

function message(id, text, error=false) {
  const el=$(id); el.textContent=text; el.classList.remove("hidden");
  el.style.background=error?"#f8e9e5":"#f3f0e6";
  el.style.color=error?"#873b2a":"#425348";
}
function clearMessage(id){$(id).classList.add("hidden")}
function parseEditor(){try{return JSON.parse($("jsonEditor").value)}catch(e){throw new Error("Invalid JSON: "+e.message)}}
function showRecord(key){
  current=key;
  const record=records.get(key);
  $("jsonEditor").value=JSON.stringify(record?.draft_content ?? record?.content ?? {},null,2);
  $("publishState").textContent=record?.is_published?"Published":"Draft";
  $("publishState").style.background=record?.is_published?"#e8efe9":"#f7eddb";
  clearMessage("editorStatus");
}
async function loadSections(){
  const {data,error}=await supabase.from("alto_site_content").select("section_key,content,draft_content,is_published,updated_at").order("section_key");
  if(error) throw error;
  records=new Map((data||[]).map(x=>[x.section_key,x]));
  $("sectionSelect").innerHTML=sections.map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join("");
  const first=sections.find(x=>records.has(x[0]))?.[0]||sections[0][0];
  $("sectionSelect").value=first; showRecord(first);
}
async function verifyAdmin(user){
  const {data,error}=await supabase.from("alto_admins").select("user_id").eq("user_id",user.id).maybeSingle();
  if(error) throw error;
  if(!data) throw new Error("This account is not authorized for ALTO administration.");
}
function showRecovery(){
  $("loginPanel").classList.add("hidden");
  $("dashboard").classList.add("hidden");
  $("recoveryPanel").classList.remove("hidden");
  $("logout").classList.add("hidden");
}
$("recoveryForm").addEventListener("submit",async e=>{
  e.preventDefault(); clearMessage("recoveryStatus");
  const password=$("newPassword").value;
  if(password.length<8){message("recoveryStatus","Use at least 8 characters.",true);return}
  $("recoveryButton").disabled=true;
  try{
    const {error}=await supabase.auth.updateUser({password});
    if(error) throw error;
    $("recoveryForm").classList.add("hidden");
    message("recoveryStatus","Password updated successfully. You can now sign in.");
    history.replaceState(null,"",location.pathname);
    setTimeout(()=>location.reload(),1800);
  }catch(err){message("recoveryStatus",err.message,true)}
  finally{$("recoveryButton").disabled=false}
});
supabase.auth.onAuthStateChange((event)=>{
  if(event==="PASSWORD_RECOVERY") showRecovery();
  if(event==="SIGNED_OUT"){ $("dashboard").classList.add("hidden");$("loginPanel").classList.remove("hidden");$("recoveryPanel").classList.add("hidden");$("logout").classList.add("hidden");$("userLabel").textContent="" }
});
function enter(user){
  $("loginPanel").classList.add("hidden"); $("dashboard").classList.remove("hidden");
  $("logout").classList.remove("hidden"); $("userLabel").textContent=user.email||"";
}
async function startSession(session){
  if(!session?.user) return;
  try{await verifyAdmin(session.user);enter(session.user);await loadSections()}
  catch(e){await supabase.auth.signOut();$("loginPanel").classList.remove("hidden");$("dashboard").classList.add("hidden");message("loginStatus",e.message,true)}
}
$("forgotPassword").addEventListener("click",async e=>{
  e.preventDefault(); clearMessage("loginStatus");
  const email=$("email").value.trim();
  if(!email){message("loginStatus","Enter your email address first.",true);$("email").focus();return}
  $("forgotPassword").textContent="Sending recovery email...";
  $("forgotPassword").style.pointerEvents="none";
  try{
    const {error}=await supabase.auth.resetPasswordForEmail(email,{
      redirectTo:location.origin+"/admin.html?recovery=1"
    });
    if(error) throw error;
    message("loginStatus","If this email belongs to an ALTO administrator, a password recovery link has been sent. Check your inbox and spam folder.");
  }catch(err){message("loginStatus",err.message,true)}
  finally{$("forgotPassword").textContent="Forgot password?";$("forgotPassword").style.pointerEvents=""}
});
$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault(); clearMessage("loginStatus"); $("loginButton").disabled=true;
  try{
    const {data,error}=await supabase.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
    if(error) throw error; await startSession(data.session);
  }catch(err){message("loginStatus",err.message,true)}
  finally{$("loginButton").disabled=false}
});
$("logout").addEventListener("click",async()=>{await supabase.auth.signOut();location.reload()});
$("sectionSelect").addEventListener("change",e=>showRecord(e.target.value));
$("reload").addEventListener("click",async()=>{try{await loadSections();message("editorStatus","Section reloaded.")}catch(e){message("editorStatus",e.message,true)}});
async function save(publish){
  try{
    const content=parseEditor();
    const existing=records.get(current);
    let result;
    if(publish){
      const payload={content,draft_content:null,is_published:true,updated_at:new Date().toISOString()};
      result=existing
        ? await supabase.from("alto_site_content").update(payload).eq("section_key",current)
        : await supabase.from("alto_site_content").insert({section_key:current,...payload});
    }else{
      const payload={draft_content:content,updated_at:new Date().toISOString()};
      result=existing
        ? await supabase.from("alto_site_content").update(payload).eq("section_key",current)
        : await supabase.from("alto_site_content").insert({section_key:current,content:{},is_published:false,...payload});
    }
    if(result.error) throw result.error;
    const savedKey=current;
    await loadSections();
    $("sectionSelect").value=savedKey;
    showRecord(savedKey);
    message("editorStatus",publish?"Changes saved and published.":"Draft saved privately. The public website remains unchanged.");
  }catch(e){message("editorStatus",e.message,true)}
}
$("saveDraft").addEventListener("click",()=>save(false));
$("publish").addEventListener("click",()=>save(true));
$("uploadImage").addEventListener("click",async()=>{
  const file=$("imageFile").files?.[0]; if(!file){message("imageStatus","Choose an image first.",true);return}
  if(file.size>8*1024*1024){message("imageStatus","Please choose an image smaller than 8 MB.",true);return}
  if(!["image/jpeg","image/png","image/webp","image/avif"].includes(file.type)){message("imageStatus","Use JPG, PNG, WebP or AVIF.",true);return}
  $("uploadImage").disabled=true;
  try{
    const safe=file.name.toLowerCase().replace(/[^a-z0-9._-]+/g,"-");
    const path=Date.now()+"-"+crypto.randomUUID()+"-"+safe;
    const {error}=await supabase.storage.from("alto-assets").upload(path,file,{upsert:false,contentType:file.type});
    if(error) throw error;
    const {data}=supabase.storage.from("alto-assets").getPublicUrl(path);
    message("imageStatus","Upload complete. Public image URL:\n"+data.publicUrl);
  }catch(e){message("imageStatus",e.message,true)}
  finally{$("uploadImage").disabled=false}
});
supabase.auth.getSession().then(({data,error})=>{if(error){message("loginStatus",error.message,true);return}if(new URLSearchParams(location.search).get("recovery")==="1"){showRecovery();return}if(data.session)startSession(data.session)});

