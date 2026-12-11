var fs=null,auth=null,U=null,G=null,gid=null,canW=false,adminFor="",armed=null,q="",meId=null,Y=null,tabN=1,qrFor="",unsubs=[],adminUnsubs=[],mine=[];
var S={members:[],payments:[],contacts:{},requests:[]};
var $=function(i){return document.getElementById(i)};
var today=function(){return new Date().toISOString().slice(0,10)};
function fmt(n){return n.toLocaleString("fr-FR")+" FCFA"}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function label(p){return new Date(p+"-01T12:00:00").toLocaleDateString("fr-FR",{month:"long",year:"numeric"})}
function dfr(d){return new Date(d+"T12:00:00").toLocaleDateString("fr-FR")}
function rows(qs){return qs.docs.map(function(d){return Object.assign({id:d.id},d.data())})}
function pays(m,per){return S.payments.filter(function(p){return p.mid===m.id&&(!per||p.period===per)})}
function paidOf(m){return pays(m,G.period).reduce(function(a,p){return a+p.amount},0)}
function isOk(m){return G.amount>0&&paidOf(m)>=G.amount}
function dateOf(m){var l=pays(m,G.period).map(function(p){return p.date}).sort().pop();return l?dfr(l):""}
function chipTxt(m,ok,p){var r=fmt(Math.max(G.amount-p,0));return ok?"Payé le "+dateOf(m):(p>0?"Versé "+fmt(p)+" · reste "+r:"Reste "+r)}
function yearTotal(m){return S.payments.filter(function(p){return p.mid===m.id&&p.period.slice(0,4)===Y}).reduce(function(a,p){return a+p.amount},0)}
function wa(m){
  var d=((S.contacts[m.id]||{}).phone||"").replace(/\D/g,"");if(!d)return"";
  if(d.length===8)d="223"+d;
  var t="Bonjour "+m.name+", petit rappel : la cotisation de "+label(G.period)+" ("+fmt(G.amount)+") n’est pas encore réglée. Merci !";
  return "https://wa.me/"+d+"?text="+encodeURIComponent(t);
}
function saved(){try{return JSON.parse(localStorage.getItem("cot-groups"))||[]}catch(e){return[]}}
function remember(g){var l=saved().filter(function(x){return x.id!==g.id});l.unshift({id:g.id,name:g.name});try{localStorage.setItem("cot-groups",JSON.stringify(l.slice(0,30)))}catch(e){}}
function glink(){return location.href.split("#")[0]+"#g="+gid}
function bad(){$("off").hidden=false}
function gc(n){return fs.collection("groups").doc(gid).collection(n)}

function renderHome(){
  var l=saved(),adm={};
  mine.forEach(function(g){adm[g.id]=1;if(!l.some(function(x){return x.id===g.id}))l.push({id:g.id,name:g.name})});
  $("gl").innerHTML=l.length?l.map(function(g){return '<li><a class="gl" href="#g='+g.id+'"><b>'+esc(g.name)+'</b>'+(adm[g.id]?'<span class="chip ok">Administrateur</span>':'')+'</a></li>'}).join(""):'<li class="empty">Aucun groupe pour l’instant.</li>';
  $("authOut").hidden=!!U;$("authIn").hidden=!U;
  if(U)$("who2").textContent="Connecté : "+U.email;
}
function render(){
  if(!G)return;
  var ms=S.members,c=G;if(!Y)Y=c.period.slice(0,4);
  ["name","period","amount"].forEach(function(i){$(i).disabled=!canW});
  $("adm").hidden=$("addf").hidden=!canW;$("joinB").hidden=canW;
  $("t4").hidden=!canW;$("t4").textContent="Invitations"+(S.requests.length?" ("+S.requests.length+")":"");
  var coll=S.payments.filter(function(p){return p.period===c.period}).reduce(function(a,p){return a+p.amount},0);
  var done=ms.filter(isOk).length;
  $("coll").textContent=fmt(coll)+" sur "+fmt(ms.length*c.amount);
  $("cnt").textContent=ms.length?done+" sur "+ms.length+" ont payé en "+label(c.period):"Aucun membre pour l’instant.";
  $("wall").innerHTML=ms.map(function(m){return '<i class="'+(isOk(m)?"on":"")+'" title="'+esc(m.name)+'"></i>'}).join("");
  $("who").innerHTML='<option value="">Choisir mon nom</option>'+ms.map(function(m){return '<option value="'+m.id+'"'+(m.id===meId?" selected":"")+'>'+esc(m.name)+'</option>'}).join("");
  var me=ms.filter(function(m){return m.id===meId})[0];
  if(me){
    var mine2=pays(me).sort(function(a,b){return b.date.localeCompare(a.date)});
    $("mec").innerHTML='<div class="big">'+chipTxt(me,isOk(me),paidOf(me))+'</div><div class="sub">'+label(c.period)+' · '+mine2.length+' paiement'+(mine2.length>1?"s":"")+' au total · Total versé en '+Y+' : '+fmt(yearTotal(me))+'</div><ul>'+
    mine2.map(function(p){return '<li><div class="who"><b>'+label(p.period)+'</b><span class="sub">payé le '+dfr(p.date)+'</span></div><b>'+fmt(p.amount)+'</b></li>'}).join("")+'</ul>';
  }else $("mec").innerHTML='<div class="sub">Choisissez votre nom pour voir vos paiements.</div>';
  var rs=ms.filter(function(m){return m.name.toLowerCase().indexOf(q)>-1}).map(function(m){return{m:m,ok:isOk(m),p:paidOf(m)}})
    .sort(function(a,b){return a.ok-b.ok||a.m.name.localeCompare(b.m.name)});
  $("list").innerHTML=rs.length?rs.map(function(r){
    var m=r.m,link=canW&&!r.ok?wa(m):"";
    return '<li><div class="who"><b>'+esc(m.name)+'</b><span class="chip '+(r.ok?"ok":"lt")+'">'+chipTxt(m,r.ok,r.p)+'</span></div>'+(canW?'<div class="acts">'+
    (r.ok?"":'<button class="p" data-a="pay" data-id="'+m.id+'">Payer</button>')+(r.p>0?'<button data-a="undo" data-id="'+m.id+'">Annuler</button>':"")+
    (link?'<a href="'+link+'" target="_blank" rel="noopener">Relancer</a>':"")+
    '<button data-a="del" data-id="'+m.id+'">'+(armed===m.id?"Sûr ?":"Retirer")+'</button></div>':'')+'</li>'
  }).join(""):'<li class="empty">'+(ms.length?"Aucun membre trouvé.":"Aucun membre pour l’instant.")+'</li>';
  var all=S.payments.slice().sort(function(a,b){return b.date.localeCompare(a.date)});
  $("allt").textContent="Total collecté depuis le début : "+fmt(S.payments.reduce(function(a,p){return a+p.amount},0));
  $("hist").innerHTML=all.length?all.map(function(p){
    var m=ms.filter(function(x){return x.id===p.mid})[0];
    return '<li><div class="who"><b>'+esc(m?m.name:"Ancien membre")+'</b><span class="sub">'+label(p.period)+' · payé le '+dfr(p.date)+'</span></div><b>'+fmt(p.amount)+'</b></li>'
  }).join(""):'<li class="empty">Aucun paiement enregistré.</li>';
  renderYear();
  if(canW)renderInvite();
}
function renderYear(){
  var ys={};ys[new Date().getFullYear()]=1;ys[G.period.slice(0,4)]=1;S.payments.forEach(function(p){ys[p.period.slice(0,4)]=1});
  $("yr").innerHTML=Object.keys(ys).sort().reverse().map(function(y){return '<option'+(y===Y?" selected":"")+'>'+y+'</option>'}).join("");
  var tot=S.payments.filter(function(p){return p.period.slice(0,4)===Y}).reduce(function(a,p){return a+p.amount},0);
  $("yt").textContent="Total collecté en "+Y+" : "+fmt(tot);
  $("mh").innerHTML="JFMAMJJASOND".split("").map(function(l){return "<span>"+l+"</span>"}).join("");
  $("ann").innerHTML=S.members.length?S.members.map(function(m){
    var mo="",full=0;
    for(var i=1;i<=12;i++){var per=Y+"-"+(i<10?"0":"")+i;var s=pays(m,per).reduce(function(a,p){return a+p.amount},0);
      var k=G.amount>0&&s>=G.amount?"f":(s>0?"h":"");if(k==="f")full++;
      mo+='<i class="'+k+'" title="'+label(per)+' : '+fmt(s)+'"></i>'}
    return '<li><div class="who" style="width:100%"><b>'+esc(m.name)+'</b><span class="sub">Total '+fmt(yearTotal(m))+' · '+full+' mois complet'+(full>1?"s":"")+'</span><div class="mo">'+mo+'</div></div></li>'
  }).join(""):'<li class="empty">Aucun membre pour l’instant.</li>';
}
function inviteText(){return "Rejoins « "+G.name+" » sur Grin pour suivre ta cotisation : "+glink()}
function renderInvite(){
  var l=glink(),t=inviteText();
  $("lk").value=l;
  $("shw").href="https://wa.me/?text="+encodeURIComponent(t);
  $("shs").href="sms:?&body="+encodeURIComponent(t);
  $("she").href="mailto:?subject="+encodeURIComponent("Invitation Grin - "+G.name)+"&body="+encodeURIComponent(t);
  if(qrFor!==l){qrFor=l;var el=$("qr");el.innerHTML="";
    if(typeof QRCode!=="undefined")new QRCode(el,{text:l,width:200,height:200,correctLevel:QRCode.CorrectLevel.M});
    else el.textContent="QR indisponible : utilisez le lien."}
  $("rq").innerHTML=S.requests.length?S.requests.map(function(r){return '<li><div class="who"><b>'+esc(r.name)+'</b><span class="sub">'+esc(r.phone||"")+'</span></div><div class="acts"><button class="p" data-a="acc" data-id="'+r.id+'">Accepter</button><button data-a="rej" data-id="'+r.id+'">Refuser</button></div></li>'}).join(""):'<li class="empty">Aucune demande en attente.</li>';
}
