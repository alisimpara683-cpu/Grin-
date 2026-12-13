var dBusy=false;
function dmsg(t,ok){var e=$("dm");e.textContent=t;e.style.color=ok?"var(--ok)":"var(--lt)"}
function csvCell(v){v=String(v==null?"":v);return /[";\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function tab(n){tabN=n;[1,2,3,4,5].forEach(function(i){$("v"+i).hidden=n!==i;$("t"+i).className=n===i?"on":""})}
var _render=render;
render=function(){_render();if(!G)return;$("t5").hidden=!canW;if(!canW&&tabN===5)tab(1)};
$("t5").onclick=function(){tab(5)};
$("ex").onclick=function(){
  if(!G)return;
  var nm={};S.members.forEach(function(m){nm[m.id]=m.name});
  var L=["Membre;Mois;Montant (FCFA);Date"];
  S.payments.slice().sort(function(a,b){return a.date.localeCompare(b.date)}).forEach(function(p){L.push([nm[p.mid]||"Ancien membre",p.period,p.amount,p.date].map(csvCell).join(";"))});
  var a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob(["\ufeff"+L.join("\n")],{type:"text/csv;charset=utf-8"}));
  a.download="Grin-"+String(G.name).replace(/[^A-Za-z0-9]+/g,"_")+".csv";
  document.body.appendChild(a);a.click();a.remove();
  dmsg("Fichier téléchargé.",true);
};
async function reauth(){
  var pw=$("dp").value;
  if(!pw){dmsg("Entrez votre mot de passe.");return false}
  try{await U.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(U.email,pw));return true}
  catch(e){dmsg("Mot de passe incorrect.");return false}
}
async function delIds(name,ids){
  for(var i=0;i<ids.length;i+=10)await Promise.all(ids.slice(i,i+10).map(function(id){return gc(name).doc(id).delete()}));
}
async function delAll(name){
  var qs=await gc(name).get();
  await delIds(name,qs.docs.map(function(d){return d.id}));
}
$("dh").onclick=async function(){
  if(dBusy||!G||!canW)return;
  var sc=$("hs").value,per=$("hp").value;
  if(sc!=="all"&&!per){dmsg("Choisissez un mois.");return}
  if(!$("dk").checked){dmsg("Cochez la case de confirmation.");return}
  if($("dc").value.trim().toUpperCase()!=="SUPPRIMER"){dmsg("Écrivez SUPPRIMER pour confirmer.");return}
  var ids=S.payments.filter(function(p){return sc==="all"||(sc==="year"?p.period.slice(0,4)===per.slice(0,4):p.period===per)}).map(function(p){return p.id});
  if(!ids.length){dmsg("Aucun paiement dans cette période.");return}
  dBusy=true;
  try{
    if(!(await reauth()))return;
    dmsg("Suppression en cours…",true);
    await delIds("payments",ids);
    dmsg(ids.length+" paiement"+(ids.length>1?"s":"")+" supprimé"+(ids.length>1?"s":"")+".",true);
    $("dc").value="";$("dp").value="";$("dk").checked=false;
  }catch(e){dmsg("Suppression impossible. Réessayez.")}
  finally{dBusy=false}
};
$("dd").onclick=async function(){
  if(dBusy||!G||!canW)return;
  if(!$("dk").checked){dmsg("Cochez la case de confirmation.");return}
  if($("dn").value.trim()!==G.name){dmsg("Écrivez exactement le nom du groupe : "+G.name);return}
  dBusy=true;
  try{
    if(!(await reauth()))return;
    dmsg("Suppression en cours…",true);
    var id=gid;
    for(var n of ["payments","contacts","requests","members"])await delAll(n);
    await fs.collection("groups").doc(id).delete();
    try{localStorage.setItem("cot-groups",JSON.stringify(saved().filter(function(x){return x.id!==id})));localStorage.removeItem("cot-me-"+id)}catch(e){}
    mine=mine.filter(function(g){return g.id!==id});
    $("dp").value="";$("dn").value="";$("dk").checked=false;
    location.hash="";
  }catch(e){dmsg("Dissolution interrompue. Rien d’autre n’est modifié : vous pouvez réessayer.")}
  finally{dBusy=false}
};
