function showCfg(){$("name").value=G.name;$("period").value=G.period;$("amount").value=G.amount}
function saveCfg(){if(canW&&G)fs.collection("groups").doc(gid).update({name:G.name,amount:G.amount,period:G.period}).catch(function(){alert("Action refusée.")})}
$("name").onchange=function(){if(G){G.name=this.value;saveCfg()}};
$("period").onchange=function(){if(G&&this.value){G.period=this.value;saveCfg();render()}};
$("amount").onchange=function(){if(G){G.amount=Math.max(0,parseInt(this.value,10)||0);saveCfg();render()}};
$("q").oninput=function(){q=this.value.toLowerCase();render()};
$("who").onchange=function(){meId=this.value||null;try{localStorage.setItem("cot-me-"+gid,meId||"")}catch(e){}render()};
function tab(n){tabN=n;[1,2,3,4].forEach(function(i){$("v"+i).hidden=n!==i;$("t"+i).className=n===i?"on":""})}
$("t1").onclick=function(){tab(1)};$("t2").onclick=function(){tab(2)};$("t3").onclick=function(){tab(3)};$("t4").onclick=function(){tab(4)};
$("yr").onchange=function(){Y=this.value;render()};

async function add(){
  var n=$("mn").value.trim(),ph=$("mp").value.trim();if(!n||!fs||!canW)return;
  $("mn").value="";$("mp").value="";
  try{var r=await gc("members").add({name:n,at:Date.now()});if(ph)await gc("contacts").doc(r.id).set({phone:ph})}catch(e){alert("Action refusée.")}
  $("mn").focus();
}
$("addb").onclick=add;
$("mp").onkeydown=$("mn").onkeydown=function(e){if(e.key==="Enter")add()};
$("list").onclick=async function(e){
  var b=e.target.closest("button");if(!b||!canW||!fs)return;
  var id=b.dataset.id,a=b.dataset.a,m=S.members.filter(function(x){return x.id===id})[0];if(!m)return;
  try{
    if(a==="pay"){var rest=G.amount-paidOf(m);if(rest>0){
      var v=prompt("Montant versé par "+m.name+" (reste "+fmt(rest)+")",rest);if(v===null)return;
      var amt=parseInt(String(v).replace(/\s/g,""),10);
      if(!(amt>0)){alert("Montant invalide.");return}
      if(amt>rest){alert("Le montant dépasse le reste à payer ("+fmt(rest)+").");return}
      await gc("payments").add({mid:id,period:G.period,amount:amt,date:$("pd").value||today(),at:Date.now()})}}
    if(a==="undo"){var ps=pays(m,G.period).sort(function(x,y){return (x.date+(1e13+(x.at||0))).localeCompare(y.date+(1e13+(y.at||0)))});var last=ps.pop();if(last)await gc("payments").doc(last.id).delete()}
    if(a==="del"){if(armed===id){armed=null;await gc("members").doc(id).delete();await gc("contacts").doc(id).delete()}else{armed=id;render();return}}
  }catch(err){alert("Action refusée.")}
  armed=null;
};
$("rq").onclick=async function(e){
  var b=e.target.closest("button");if(!b||!canW)return;
  var id=b.dataset.id,r=S.requests.filter(function(x){return x.id===id})[0];if(!r)return;
  try{
    if(b.dataset.a==="acc"){var m=await gc("members").add({name:r.name,at:Date.now()});if(r.phone)await gc("contacts").doc(m.id).set({phone:r.phone})}
    await gc("requests").doc(id).delete();
  }catch(err){alert("Action refusée.")}
};
$("jrb").onclick=async function(){
  var n=$("jrn").value.trim(),p=$("jrp").value.trim();if(!n||!G)return;
  try{await gc("requests").add({name:n.slice(0,60),phone:p.slice(0,30),at:Date.now()});$("jrn").value="";$("jrp").value="";$("jrm").textContent="Demande envoyée. L’administrateur doit la valider."}
  catch(e){$("jrm").textContent="Envoi impossible. Réessayez."}
};
function copied(){$("cpm").textContent="Lien copié."}
function copyFallback(){var i=$("lk");i.select();try{document.execCommand("copy");copied()}catch(e){$("cpm").textContent="Appuyez longuement sur le lien pour le copier."}}
$("cp").onclick=function(){if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(glink()).then(copied,copyFallback);else copyFallback()};
$("sho").onclick=function(){if(navigator.share)navigator.share({text:inviteText()}).catch(function(){});else $("cp").onclick()};

function refreshAdmin(){
  var w=!!(U&&G&&G.admins.indexOf(U.uid)>-1),key=w?gid:"";
  canW=w;
  if(key===adminFor)return;
  adminFor=key;
  adminUnsubs.forEach(function(f){f()});adminUnsubs=[];S.contacts={};S.requests=[];
  if(w){
    adminUnsubs.push(gc("contacts").onSnapshot(function(qs){S.contacts={};rows(qs).forEach(function(r){S.contacts[r.id]=r});render()},function(){}));
    adminUnsubs.push(gc("requests").onSnapshot(function(qs){S.requests=rows(qs);render()},function(){}));
  }else if(tabN===4)tab(1);
}
function leave(){
  unsubs.forEach(function(f){f()});unsubs=[];adminUnsubs.forEach(function(f){f()});adminUnsubs=[];
  adminFor="";canW=false;G=null;gid=null;qrFor="";S={members:[],payments:[],contacts:{},requests:[]};
}
function openGroup(id){
  gid=id;armed=null;q="";Y=null;tab(1);$("pd").value=today();$("jrm").textContent="";
  try{meId=localStorage.getItem("cot-me-"+id)||null}catch(e){meId=null}
  $("homeV").hidden=true;$("grpV").hidden=false;$("gbody").hidden=true;$("gload").hidden=false;$("gload").textContent="Chargement du groupe…";
  var gr=fs.collection("groups").doc(id);
  unsubs.push(gr.onSnapshot(function(d){
    if(!d.exists){G=null;$("gbody").hidden=true;$("gload").hidden=false;$("gload").textContent="Groupe introuvable. Vérifiez le lien d’invitation.";return}
    G=Object.assign({amount:0,period:today().slice(0,7),admins:[]},d.data(),{id:d.id});
    remember(G);$("gload").hidden=true;$("gbody").hidden=false;showCfg();refreshAdmin();render();
  },bad));
  unsubs.push(gr.collection("members").onSnapshot(function(qs){S.members=rows(qs).sort(function(a,b){return a.name.localeCompare(b.name)});render()},bad));
  unsubs.push(gr.collection("payments").onSnapshot(function(qs){S.payments=rows(qs);render()},bad));
}
function route(){
  var m=location.hash.match(/g=([A-Za-z0-9]+)/),id=m?m[1]:null;
  if(!fs)return;
  if(id&&id===gid)return;
  leave();
  if(id)openGroup(id);
  else{$("homeV").hidden=false;$("grpV").hidden=true;renderHome()}
}
function loadMine(){fs.collection("groups").where("admins","array-contains",U.uid).get().then(function(qs){mine=rows(qs);mine.forEach(function(g){remember(g)});renderHome()}).catch(function(){})}

$("jb").onclick=function(){
  var v=$("jc").value.trim(),m=v.match(/g=([A-Za-z0-9]+)/)||v.match(/^([A-Za-z0-9]{10,})$/);
  if(m)location.hash="g="+m[1];else alert("Lien ou code invalide.");
};
function authMsg(e){
  var c=e&&e.code||"";
  if(c.indexOf("weak-password")>-1)return"Mot de passe trop court (6 caractères minimum).";
  if(c.indexOf("email-already-in-use")>-1)return"Cet email a déjà un compte : connectez-vous.";
  if(c.indexOf("invalid-email")>-1)return"Adresse email invalide.";
  if(c.indexOf("user-not-found")>-1||c.indexOf("wrong-password")>-1||c.indexOf("invalid-credential")>-1)return"Email ou mot de passe incorrect.";
  return"Opération impossible. Réessayez.";
}
$("sin").onclick=async function(){$("aerr").textContent="";try{await auth.signInWithEmailAndPassword($("le").value.trim(),$("lp").value)}catch(e){$("aerr").textContent=authMsg(e)}};
$("sup").onclick=async function(){$("aerr").textContent="";try{await auth.createUserWithEmailAndPassword($("le").value.trim(),$("lp").value)}catch(e){$("aerr").textContent=authMsg(e)}};
$("fp").onclick=async function(){
  var em=$("le").value.trim();if(!em){$("aerr").textContent="Écrivez d’abord votre email.";return}
  try{await auth.sendPasswordResetEmail(em);$("aerr").textContent="Un email de réinitialisation vient d’être envoyé."}catch(e){$("aerr").textContent=authMsg(e)}
};
$("lo").onclick=function(){auth.signOut()};
$("gc").onclick=async function(){
  var n=$("gn").value.trim(),a=Math.max(0,parseInt($("ga").value,10)||0);if(!n||!U)return;
  try{
    var r=await fs.collection("groups").add({name:n,amount:a,period:today().slice(0,7),admins:[U.uid],createdAt:Date.now()});
    $("gn").value="";$("ga").value="";remember({id:r.id,name:n});location.hash="g="+r.id;
  }catch(e){alert("Création refusée.")}
};
function init(){
  if(typeof firebase==="undefined"||!window.FIREBASE_CONFIG||FIREBASE_CONFIG.apiKey==="A_REMPLACER"){$("off").hidden=false;$("homeV").hidden=false;renderHome();return}
  firebase.initializeApp(FIREBASE_CONFIG);fs=firebase.firestore();auth=firebase.auth();
  fs.enablePersistence({synchronizeTabs:true}).catch(function(){});
  auth.onAuthStateChanged(function(u){
    U=u;if(u)loadMine();else mine=[];
    if(G)refreshAdmin();
    renderHome();render();
  });
  window.onhashchange=route;route();
}
init();
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js");
