/* =====================================================================
   Tourism Office Records Management System - single app file
   1) CONFIG  2) MAIN APP (startApp)  3) SIGN-IN + ROLES (starts the app)
   ===================================================================== */

/* ---------- 1) CONFIG (edit settings here only) ---------- */
/* Settings shared by all scripts. Edit this file only. */
window.FIREBASE_CONFIG = {apiKey:"AIzaSyCAYTd5DVQsq2IWU-avueWdk39u1oTH9RU",authDomain:"tourism-office-records.firebaseapp.com",projectId:"tourism-office-records",storageBucket:"tourism-office-records.firebasestorage.app",messagingSenderId:"984337082871",appId:"1:984337082871:web:4af190490e3b2e6db526f2",measurementId:"G-QJ5SCPMYQ0"};

/* Admin accounts (full control). Any other signed-in account is a VIEWER (read-only).
   Use lowercase emails. Keep this list identical to the one in firestore.rules.example */
window.ADMIN_EMAILS = ["rhyant13th@gmail.com"];

/* ---------- 2) MAIN APP: runs only after a successful sign-in ---------- */
function startApp(){
window.APP_VER="r22 • Programs (code + name) above AIP code/Activity; Program filters; AIP auto-shows with Activity";(function(){var v=document.createElement("div");v.id="appVer";v.className="noprint";v.textContent="App version: "+window.APP_VER;v.style.cssText="position:fixed;left:8px;bottom:6px;font:11px system-ui,sans-serif;color:#6b6a5e;z-index:5;background:rgba(255,255,255,.85);padding:1px 6px;border-radius:6px";document.body.appendChild(v)})();

(function(){
var $=function(id){return document.getElementById(id)};
var KEY="procurement_plan_v1",META="procurement_plan_meta_v1",TXK="procurement_tx_v1",YK="procurement_years_v1",CY="procurement_year_cur_v1",OBJKEY="procurement_objs_v1",ALK="procurement_alloc_v1",ANK="procurement_annual_v1",CATK="procurement_catalog_v1",NTK="procurement_notes_v1";
function load(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
/* ---------- Firebase (cloud backup + sync) ---------- */
var firebaseConfig=window.FIREBASE_CONFIG;
var CLOUD_KEYS=["procurement_plan_v1","procurement_plan_meta_v1","procurement_tx_v1","procurement_years_v1","procurement_objs_v1","procurement_alloc_v1","procurement_annual_v1","procurement_catalog_v1","procurement_notes_v1"],DIRTY="procurement_dirty_v1",MERGED="procurement_merged_v1";
var db=null,docRef=null,cloudReady=false,booted=false,pushTimer=null,badge=document.getElementById("cloud");
function setBadge(t,c){if(badge){badge.textContent=t;badge.className=c||""}}
try{
 if(typeof firebase!=="undefined"){firebase.initializeApp(firebaseConfig);db=firebase.firestore();docRef=db.collection("apps").doc("wfp_monitoring")}
 else setBadge("☁ Offline (saved on this device only)","bad");
}catch(e){setBadge("☁ Cloud unavailable","bad")}
function pushCloud(){if(window.APP_ROLE!=="admin")return;
 if(!docRef||!cloudReady)return;
 clearTimeout(pushTimer);setBadge("☁ Saving…");
 pushTimer=setTimeout(function(){
  var d={updated:firebase.firestore.FieldValue.serverTimestamp()};
  CLOUD_KEYS.forEach(function(k){d[k]=localStorage.getItem(k)||"null"});
  docRef.set(d).then(function(){try{localStorage.removeItem(DIRTY)}catch(e){}setBadge("☁ Synced","ok")})
   .catch(function(){setBadge("☁ Not synced – will retry on next change","bad")});
 },800);
}
function save(k,v){
 if(window.APP_ROLE!=="admin")return; /* viewers are read-only */
 try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}
 if(booted&&CLOUD_KEYS.indexOf(k)>=0){try{localStorage.setItem(DIRTY,"1")}catch(e){}pushCloud()}
}
var uid=function(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)};
var money=function(n){return Number(n||0).toLocaleString("en-PH",{minimumFractionDigits:2,maximumFractionDigits:2})};
var qty=function(n){return Number(n||0).toLocaleString("en-PH",{maximumFractionDigits:2})};
var esc=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
var Q=["1st","2nd","3rd","4th"];
/* ---------- Excel-like hover tooltip for Budget Monitoring ---------- */
var bmTip=(function(){
  var d=document.createElement("div");d.id="bmTip";document.body.appendChild(d);
  var cur=null,timer=null,inside=false,scrollLock=false,pinned=false;
  var st=document.createElement("style");st.textContent="#bmTip{overscroll-behavior:contain}#bmTip .bmx{position:sticky;top:0;float:right;margin:-4px -4px 0 6px;border:0;background:#fff;color:#6b6a5e;font-size:20px;line-height:1;cursor:pointer;padding:0 4px;border-radius:4px}#bmTip .bmx:hover{background:#efe7d3;color:#9b3b2b}#bmTip .bmh{position:sticky;bottom:-8px;margin:6px -10px -8px;padding:3px 10px;background:#f6f0e3;border-top:1px solid #e2d9c4;color:#6b6a5e;font-size:11px}tr.ovr,.ovk,[data-bmtip]{cursor:pointer}";document.head.appendChild(st);
  function cancel(){if(timer){clearTimeout(timer);timer=null}}
  function hide(){if(inside||scrollLock||pinned)return;cancel();cur=null;d.style.display="none"}
  function arm(){if(pinned)return;cancel();timer=setTimeout(hide,900)}
  d.addEventListener("mouseenter",function(){inside=true;cancel()});
  d.addEventListener("mouseleave",function(){inside=false;arm()});
  /* keep it open while the inner scrollbar is engaged */
  d.addEventListener("scroll",function(){
    scrollLock=true;cancel();
    clearTimeout(d._sl);d._sl=setTimeout(function(){scrollLock=false;if(!inside)arm()},400);
  },{passive:true});
  /* hide on page scroll, but never when the scroll originates inside the tooltip or it is pinned */
  document.addEventListener("scroll",function(e){
    if(d.contains(e.target))return;
    if(inside||scrollLock||pinned)return;
    hide();
  },true);
  function close(){inside=false;scrollLock=false;pinned=false;cancel();cur=null;d.style.display="none"}
  /* click outside / Esc closes a pinned popup */
  document.addEventListener("click",function(e){
    if(!pinned||e._tipPin)return;
    if(e.target.closest&&e.target.closest("#bmTip")&&!(e.target.classList&&e.target.classList.contains("bmx")))return;
    close();
  });
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&pinned)close()});
  function place(target){
    var r=target.getBoundingClientRect(),w=d.offsetWidth,h=d.offsetHeight;
    var x=r.left,y=r.bottom+2;
    if(x+w>innerWidth-8)x=innerWidth-w-8;
    if(x<8)x=8;
    if(y+h>innerHeight-8){y=r.top-h-2;if(y<8)y=8}
    d.style.left=x+"px";d.style.top=y+"px";
  }
  return{
    show:function(target,html){
      if(pinned)return;
      cancel();cur=target;d.innerHTML=html+'<div class="bmh">Click to keep this open and scroll \u00b7 Esc to close</div>';d.style.display="block";
      place(target);
    },
    pin:function(target,html){
      cancel();inside=false;scrollLock=false;cur=target;
      d.innerHTML='<button type="button" class="bmx" title="Close">\u00d7</button>'+html;d.style.display="block";d.scrollTop=0;
      pinned=true;place(target);
    },
    arm:arm,
    hide:function(force){if(pinned&&!force)return;close()}
  };
})();
function bmTipHide(){bmTip.hide()}
function bmTipHTML(it,k,kind){
  var list=[];
  txs.forEach(function(x){
    if(kind==="r"&&x.type!=="aug"&&x.from===it.id&&x.fq===k)list.push({x:x,dir:"out"});
    else if(kind==="t"&&x.type==="aug"&&x.from===it.id&&x.fq===k)list.push({x:x,dir:"out"});
    else if(kind==="f"&&x.type==="aug"&&x.to===it.id&&x.tq===k)list.push({x:x,dir:"in"});
  });
  var title={r:"Release — "+Q[k]+" Quarter",t:"Augmented From (−) — "+Q[k]+" Quarter",f:"Augmented To (+) — "+Q[k]+" Quarter"}[kind];
  var h="<h5>"+esc(title)+"</h5>";
  if(!list.length)return h+'<div class="empty">No transactions.</div>';
  list.sort(function(a,b){return(a.x.date||"").localeCompare(b.x.date||"")});
  list.forEach(function(o){
    var x=o.x,can=isCan(x),other=byId(o.dir==="out"?x.to:x.from);
    var t=can?"<span class='can'>Cancelled</span>":(x.type==="rel"?"Release":"Augmentation");
    var line=esc(it.act)+" – "+esc(it.obj),otherTxt="";
    if(x.type==="aug"){
      var ot=other?esc(other.act)+" – "+esc(other.obj)+" ("+Q[o.dir==="out"?x.tq:x.fq]+" Qtr)":"(deleted item)";
      otherTxt="<div class='to'>→ "+ot+"</div>";
    }
    h+="<div class='tx'><div><b>"+t+"</b> <span class='d'>"+(esc(x.date||"")||"—")+"</span></div>"+
       "<div>"+line+" · <span class='a'>₱ "+money(x.amt)+"</span>"+(x.qty?" · "+qty(x.qty)+" "+(it.unit||""):"")+"</div>"+
       otherTxt+(x.note?"<div class='r'>"+esc(x.note)+"</div>":"")+"</div>";
  });
  return h;
}
var items=load(KEY,[]),txs=load(TXK,[]),meta=load(META,{}),years=load(YK,[]),custom=load(OBJKEY,[]),alloc=load(ALK,[]),catalog=load(CATK,[]);
var thisYear=new Date().getFullYear(),year=+load(CY,0)||+meta.year||thisYear,editing=null,prevObj="";
items.forEach(function(it){if(!it.id)it.id=uid();if(!it.year)it.year=+meta.year||thisYear;if(years.indexOf(+it.year)<0)years.push(+it.year)});
if(years.indexOf(year)<0)years.push(year);
save(KEY,items);save(YK,years);
var yi=function(){return items.filter(function(i){return +i.year===year}).sort(function(a,b){return(a.acct||"~").localeCompare(b.acct||"~",undefined,{numeric:true})})};
/* ---------- Quarter highlight: which quarters still need itemizing (WFP minus itemized) ---------- */
(function(){var s=document.createElement("style");s.textContent=".xqc{display:inline-block;margin:2px 6px 2px 0;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:600;border:1px solid transparent}.xqc0{background:#efe7d3;color:#6b6a5e}.xqc1{background:#f6e6bd;color:#8a5a00;border-color:#d6a93f}.xqc2{background:#dcebd9;color:#2c6a42}.xqc3{background:#f3d6d0;color:#9b3b2b}div.xq-need{background:#f6e6bd;border-radius:6px;box-shadow:0 0 0 2px #d6a93f}div.xq-need>label{color:#8a5a00;font-weight:700}input.xq-need{background:#f6e6bd;box-shadow:0 0 0 2px #d6a93f}";document.head.appendChild(s)})();
/* ---------- Programs (above AIP Code / Activities) ---------- */
var _pm=null;
function progLbl(code,name){return code&&name?code+" \u2013 "+name:(name||code||"")}
function progMap(){if(_pm)return _pm;_pm={};alloc.forEach(function(r){if(+r.year!==year||!(r.prog||r.pcode))return;var l=progLbl(r.pcode,r.prog);if(!_pm["a|"+r.act])_pm["a|"+r.act]=l;_pm["p|"+(r.aip||"")+"|"+r.act]=l});return _pm}
function progOf(x){if(x.price===undefined)return progLbl(x.pcode,x.prog);var m=progMap();return m["p|"+(x.aip||"")+"|"+x.act]||m["a|"+x.act]||""}
function actOpts(list){var m={},o=[];list.forEach(function(r){var a=r.act;if(!a)return;if(!m[a]){m[a]=[];o.push(a)}if(r.aip&&m[a].indexOf(r.aip)<0)m[a].push(r.aip)});o.sort();return o.map(function(a){return{v:a,t:m[a].length?a+" ("+m[a].join(", ")+")":a}})}
function autoFromActs(F,recs){if(!F.act.length)return;var rs=recs.filter(function(r){return F.act.indexOf(r.act)>=0}),ai=uniq(rs.map(function(r){return r.aip})),pr=uniq(rs.map(function(r){return progOf(r)}));if(ai.length)F.aip=ai;if(pr.length)F.prog=pr}
/* ---------- Edit history: date encoded, date edited, required reason per edit ---------- */
function nowIso(){return new Date().toISOString()}
function histAdd(r,why){var t=nowIso();(r.hist=r.hist||[]).push({d:t,why:why});r.edited=t}
function askWhy(what){var w;while(true){w=prompt("Reason for editing this "+what+" (required).\nType why it is being edited:");if(w===null)return null;w=w.trim();if(w)return w;alert("The reason for the edit is required.")}}
function fmtDt(s){var d=new Date(s);return isNaN(d)?"":d.toLocaleString("en-PH",{year:"numeric",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}
function showHist(r,label){
 var d=document.getElementById("histDlg");
 if(!d){d=document.createElement("dialog");d.id="histDlg";d.style.cssText="max-width:560px;width:92%;border:1px solid #d9cfb8;border-radius:12px;padding:16px";document.body.appendChild(d)}
 var H=(r.hist||[]).slice().reverse();
 d.innerHTML='<h3 style="margin-top:0">History</h3><div class="fsum" style="margin-top:0">'+esc(label)+'</div>'
  +'<p><b>Date encoded:</b> '+(r.created?esc(fmtDt(r.created)):'<i>not recorded (encoded before history was added)</i>')+'</p>'
  +'<p style="margin-bottom:4px"><b>Edits ('+H.length+')</b>'+(r.edited?' \u00b7 last edited '+esc(fmtDt(r.edited)):'')+'</p>'
  +(H.length?'<ol style="margin:6px 0 0;padding-left:20px;max-height:50vh;overflow:auto">'+H.map(function(h){return'<li style="margin-bottom:6px"><b>'+esc(fmtDt(h.d))+'</b><br>'+esc(h.why)+'</li>'}).join("")+'</ol>':'<p style="margin-top:4px">No edits recorded.</p>')
  +'<div class="btns" style="justify-content:flex-end;margin-top:12px"><button type="button" id="histX">Close</button></div>';
 d.showModal();document.getElementById("histX").onclick=function(){d.close()};
}
/* ---------- searchable text: remarks + edit reasons ---------- */
function histTxt(r){return(r.hist||[]).map(function(x){return x.why}).join(" ")}
function lineTxt(it){return[it.desc,it.objRem,it.remarks,histTxt(it)].join(" \u0001 ").toLowerCase()}
function txTxt(x){return[x.note,histTxt(x)].join(" \u0001 ").toLowerCase()}
/* ---------- Remarks per Object of Expenditure (intended use) ---------- */
function objRemOf(act,obj,exceptId){var l=yi().filter(function(i){return i.act===act&&i.obj===obj&&(i.objRem||"").trim()&&i.id!==exceptId});return l.length?l[0].objRem.trim():""}
function remText(it){var a=(it.objRem||"").trim(),b=(it.remarks||"").trim();return a&&b?a+" | "+b:(a||b)}
function remHtml(it){var a=(it.objRem||"").trim(),b=(it.remarks||"").trim();return esc(a)+(a&&b?"<br>":"")+(b?"<span style='color:#6b6a5e'>"+esc(b)+"</span>":"")}
var byId=function(id){for(var i=0;i<items.length;i++)if(items[i].id===id)return items[i]};
var tot=function(it){return it.q.reduce(function(a,b){return a+b},0)};

/* ---------- Items (Description): one list per year; Office Budget reads Unit, Stock No. and Unit Price from it ---------- */
var itEdit=null,itQ="";
var ci=function(){return catalog.filter(function(c){return+c.year===year}).sort(function(a,b){return String(a.desc).localeCompare(String(b.desc),undefined,{numeric:true,sensitivity:"base"})})};
function catByDesc(d,yr){d=String(d||"").trim().toLowerCase();if(!d)return null;yr=yr||year;for(var i=0;i<catalog.length;i++){var c=catalog[i];if(+c.year===+yr&&String(c.desc).trim().toLowerCase()===d)return c}return null}
function catById(id){for(var i=0;i<catalog.length;i++)if(catalog[i].id===id)return catalog[i];return null}
function catUse(c){return items.filter(function(it){return it.cid===c.id}).length}
function catSync(c,od){var n=0,o=String(od||c.desc).trim().toLowerCase();items.forEach(function(it){if(it.cid===c.id||(!it.cid&&+it.year===+c.year&&String(it.desc||"").trim().toLowerCase()===o)){it.cid=c.id;it.desc=c.desc;it.stock=c.stock||"";it.unit=c.unit||"";it.price=c.price;if(c.mode)it.mode=c.mode;n++}});if(n)save(KEY,items);return n}
function catMigrate(){
 if(catalog.length||!items.length)return;
 var map={};
 items.forEach(function(it){if(!it.desc||!String(it.desc).trim())return;var k=it.year+"\u0001"+String(it.desc).trim().toLowerCase(),c=map[k];
  if(!c){c=map[k]={id:uid(),year:+it.year,desc:String(it.desc).trim(),stock:"",unit:"",price:0};catalog.push(c)}
  c.stock=it.stock||"";c.unit=it.unit||"";c.price=it.price||0});
 items.forEach(function(it){if(!it.desc||it.cid)return;var c=map[it.year+"\u0001"+String(it.desc).trim().toLowerCase()];if(c&&it.price===c.price)it.cid=c.id});
 save(CATK,catalog);save(KEY,items);
}
catMigrate();
/* The Items (Description) list is the single source of truth: every budget line follows it for description, stock no., unit, unit price and mode.
   Runs at start and before every redraw, so a changed price reaches all encoded lines (even older or unlinked ones) automatically. */
function catResync(){var ch=0;items.forEach(function(it){if(!it.desc&&!it.cid)return;var c=(it.cid&&catById(it.cid))||catByDesc(it.desc,it.year);if(!c)return;
 var st=c.stock||"",un=c.unit||"",md=c.mode||it.mode;
 if(it.cid!==c.id||it.desc!==c.desc||(it.stock||"")!==st||(it.unit||"")!==un||it.price!==c.price||it.mode!==md){it.cid=c.id;it.desc=c.desc;it.stock=st;it.unit=un;it.price=c.price;it.mode=md;ch++}});
 if(ch)save(KEY,items);return ch}
catResync();
(function(){var ch=0;catalog.forEach(function(c){if(c.mode)return;var it=items.filter(function(i){return i.cid===c.id&&i.mode})[0];if(it){c.mode=it.mode;ch=1}});if(ch)save(CATK,catalog)})();
var normMode=function(v){v=String(v||"").trim().toLowerCase();if(!v)return"";return["Procurement","Non-Procurement"].filter(function(m){return m.toLowerCase()===v})[0]||null};
/* ---------- searchable Description picker (type any part of the name, unit or stock no., in any order) ---------- */
(function(){
 var dd=document.createElement("div");dd.id="csDrop";document.body.appendChild(dd);
 var cur=null,list=[],act=-1;
 var isDesc=function(t){return t&&t.tagName==="INPUT"&&(t.id==="desc"||(t.dataset&&t.dataset.f==="desc"&&t.closest("#objBlocks")))};
 function hide(){dd.style.display="none";cur=null;act=-1}
 function paint(){
  var toks=cur.value.toLowerCase().split(/\s+/).filter(Boolean);
  list=ci().filter(function(c){var t=(c.desc+" "+(c.stock||"")+" "+(c.unit||"")).toLowerCase();return toks.every(function(w){return t.indexOf(w)>=0})}).slice(0,60);
  act=list.length&&toks.length?0:-1;
  dd.innerHTML=list.length?list.map(function(c,i){return'<div class="cso'+(i===act?" on":"")+'" data-i="'+i+'"><span>'+esc(c.desc)+'</span><small>'+esc((c.unit||"")+" \u00b7 \u20b1"+money(c.price))+'</small></div>'}).join(""):'<div class="csn">'+(ci().length?"No match in the "+year+" Items list. Add it in Items (Description).":"The "+year+" Items list is empty. Add items in Items (Description) first.")+'</div>';
  var r=cur.getBoundingClientRect();dd.style.minWidth=Math.max(r.width,320)+"px";dd.style.display="block";
  var h=dd.offsetHeight,y=r.bottom+2;if(y+h>innerHeight-8&&r.top-h-2>8)y=r.top-h-2;
  dd.style.left=Math.min(r.left,Math.max(8,innerWidth-dd.offsetWidth-8))+"px";dd.style.top=y+"px";
 }
 function pick(i){var c=list[i];if(!c||!cur)return;var t=cur;t.value=c.desc;hide();t.dispatchEvent(new Event("input",{bubbles:true}));t.dispatchEvent(new Event("change",{bubbles:true}));
  var row=t.closest(".xrow"),q=row?row.querySelector('[data-f="q0"]'):$("q1");if(q)q.focus()}
 function mark(){[].forEach.call(dd.querySelectorAll(".cso"),function(e,i){e.classList.toggle("on",i===act);if(i===act)e.scrollIntoView({block:"nearest"})})}
 document.addEventListener("focusin",function(e){if(isDesc(e.target)){cur=e.target;paint()}});
 document.addEventListener("input",function(e){if(isDesc(e.target)){cur=e.target;paint()}});
 document.addEventListener("focusout",function(e){if(e.target===cur)setTimeout(function(){if(document.activeElement!==cur)hide()},120)});
 document.addEventListener("keydown",function(e){
  if(!cur||dd.style.display==="none"||e.target!==cur)return;
  if(e.key==="ArrowDown"){e.preventDefault();if(list.length){act=(act+1)%list.length;mark()}}
  else if(e.key==="ArrowUp"){e.preventDefault();if(list.length){act=(act<=0?list.length:act)-1;mark()}}
  else if(e.key==="Enter"){if(act>=0){e.preventDefault();pick(act)}}
  else if(e.key==="Escape"||e.key==="Tab")hide();
 });
 dd.addEventListener("mousedown",function(e){e.preventDefault();var o=e.target.closest(".cso");if(o)pick(+o.dataset.i)});
 window.addEventListener("resize",hide);
 document.addEventListener("scroll",function(e){if(!dd.contains(e.target))hide()},true);
})();
function fillDescList(){var h="";ci().forEach(function(c){h+='<option value="'+esc(c.desc)+'" label="'+esc((c.unit?c.unit+" \u00b7 ":"")+"\u20b1"+money(c.price))+'"></option>'});$("descList").innerHTML=h}
function renderIT(){
 fillDescList();
 var all=ci(),q=itQ.trim().toLowerCase(),rows=q?all.filter(function(c){return(c.desc+" "+(c.stock||"")+" "+(c.unit||"")+" "+histTxt(c)).toLowerCase().indexOf(q)>=0}):all;
 $("itSum").textContent="Year "+year+" \u2014 showing "+rows.length+" of "+all.length+" description"+(all.length===1?"":"s")+". Each year has its own list.";
 $("itBody").innerHTML=rows.length?rows.map(function(c){return"<tr><td>"+esc(c.desc)+"</td><td>"+esc(c.stock||"")+"</td><td>"+esc(c.unit||"")+"</td><td class='n'>"+money(c.price)+"</td><td>"+esc(c.mode||"")+"</td><td class='n'>"+catUse(c)+"</td><td class='act'><button data-k='e' data-id='"+c.id+"'>Edit</button><button data-k='h' data-id='"+c.id+"'>History</button><button class='d' data-k='d' data-id='"+c.id+"'>Delete</button></td></tr>"}).join(""):"<tr><td colspan='7' class='empty'>"+(all.length?"No descriptions match your search.":"No items for "+year+" yet. Add them above, paste them from Excel, or copy them from another year.")+"</td></tr>";
}
function itClear(){itEdit=null;["itDesc","itStock","itUnit","itPrice","itMode"].forEach(function(i){$(i).value=""});$("itTitle").textContent="Add item description";$("itSave").textContent="Add item";$("itCancel").classList.add("hidden");$("itErr").textContent=""}
$("itCancel").onclick=function(){$("itInfo").textContent="";itClear()};
$("itSave").onclick=function(){
 var d=$("itDesc").value.trim(),st=$("itStock").value.trim(),u=$("itUnit").value.trim(),p=parseFloat($("itPrice").value),md=normMode($("itMode").value),e=$("itErr"),inf=$("itInfo");inf.textContent="";
 if(!d){e.textContent="Enter the Description.";return}
 if(!u){e.textContent="Enter the Unit (pc, box, ream\u2026).";return}
 if(!(p>0)){e.textContent="Enter a Unit Price greater than zero.";return}
 if(!md){e.textContent="Select the Mode of Procurement: Procurement or Non-Procurement.";return}
 var dup=catByDesc(d);if(dup&&dup.id!==itEdit){e.textContent="\""+dup.desc+"\" is already in the Items list for "+year+". Edit that one instead.";return}
 var msg="";
 if(itEdit){var c=catById(itEdit);if(!c){itClear();return}var od=c.desc,chg=(c.desc!==d||(c.stock||"")!==(st||"N/A")||(c.unit||"")!==u||+c.price!==p||(c.mode||"")!==md);
  if(chg){var _w=askWhy("Items list entry \""+od+"\"");if(_w===null)return;histAdd(c,_w);items.forEach(function(it){if(it.cid===c.id)histAdd(it,"Items list entry \""+od+"\" updated: "+_w)})}
  c.desc=d;c.stock=st||"N/A";c.unit=u;c.price=p;c.mode=md;var n=catSync(c,od);if(n)msg=n+" budget line"+(n>1?"s":"")+" in Office Budget recomputed with the new details."}
 else catalog.push({id:uid(),year:year,desc:d,stock:st||"N/A",unit:u,price:p,mode:md,created:nowIso()});
 save(CATK,catalog);itClear();renderAll();inf.textContent=msg;$("itDesc").focus();
};
$("itBody").addEventListener("click",function(e){
 var b=e.target.closest("button");if(!b||!b.dataset.k)return;var c=catById(b.dataset.id);if(!c)return;$("itInfo").textContent="";
 if(b.dataset.k==="h"){showHist(c,c.desc);return}
 if(b.dataset.k==="e"){itEdit=c.id;$("itDesc").value=c.desc;$("itStock").value=c.stock||"";$("itUnit").value=c.unit||"";$("itPrice").value=c.price;$("itMode").value=c.mode||"";$("itTitle").textContent="Edit item description";$("itSave").textContent="Update item";$("itCancel").classList.remove("hidden");$("itErr").textContent="";window.scrollTo({top:0,behavior:"smooth"});$("itDesc").focus();return}
 var n=catUse(c);
 if(n){alert("\""+c.desc+"\" is used by "+n+" budget line"+(n>1?"s":"")+" in Office Budget, so it can't be deleted. Delete those lines first, or edit this item instead.");return}
 if(confirm("Delete \""+c.desc+"\" from the Items list?")){catalog=catalog.filter(function(x){return x!==c});save(CATK,catalog);if(itEdit===c.id)itClear();renderAll()}
});
$("itSearch").addEventListener("input",function(){itQ=this.value;renderIT()});
$("itCopy").onclick=function(){
 var ys=years.map(Number).filter(function(y){return y!==year&&catalog.some(function(c){return+c.year===y})}).sort(function(a,b){return b-a});
 if(!ys.length){alert("No other year has an Items list to copy from.");return}
 var s=parseInt(prompt("Copy the Items list from which year?\nAvailable: "+ys.join(", ")),10);if(ys.indexOf(s)<0)return;
 var add=catalog.filter(function(c){return+c.year===s&&!catByDesc(c.desc)});
 if(!add.length){alert("Everything from "+s+" is already in the "+year+" list.");return}
 if(!confirm("Copy "+add.length+" description(s) from "+s+" to "+year+"?\nThey become separate entries: changing a price in "+year+" will not change "+s+"."))return;
 add.forEach(function(c){catalog.push({id:uid(),year:year,desc:c.desc,stock:c.stock||"",unit:c.unit||"",price:c.price,mode:c.mode||"",created:nowIso()})});
 save(CATK,catalog);renderAll();
};
$("itBulk").onclick=function(){
 var d=$("itBulkDlg");
 d.innerHTML='<h3 style="margin-top:0">Paste many descriptions ('+year+')</h3><p class="fsum" style="margin-top:0">In Excel, select 5 columns in this order: <b>Description, Stock No., Unit, Unit Price, Mode of Procurement</b> (Procurement or Non-Procurement; the 5th column may be left empty). Copy them and paste below, one item per row. Descriptions already in the '+year+' list get the new Stock No., Unit and Unit Price (and their budget lines are recomputed).</p><textarea id="itBulkTx" rows="10"></textarea><div class="err" id="itBulkErr"></div><div class="btns" style="justify-content:flex-end"><button type="button" id="itBulkX">Cancel</button><button type="button" class="p" id="itBulkGo">Add / update</button></div>';
 d.showModal();
 $("itBulkX").onclick=function(){d.close()};
 $("itBulkGo").onclick=function(){
  var lines=$("itBulkTx").value.split(/\r?\n/),add=0,upd=0,bad=[],touched=0,_bw="";
  if(lines.some(function(ln){var p=ln.split("\t"),de=(p[0]||"").trim();return de&&de.toLowerCase()!=="description"&&catByDesc(de)})){_bw=askWhy("Items list entries (bulk update)");if(_bw===null)return}
  lines.forEach(function(ln,i){
   if(!ln.trim())return;var p=ln.split("\t"),de=(p[0]||"").trim(),pr=nm(p[3]===undefined?"":p[3]);
   if(i===0&&de.toLowerCase()==="description"&&isNaN(pr))return;
   if(!de||!(p[2]||"").trim()||!(pr>0)){bad.push("Row "+(i+1)+": needs Description, Unit and a Unit Price above 0 (tab-separated)");return}
   var mdv=normMode(p[4]);if(mdv===null){bad.push("Row "+(i+1)+": Mode of Procurement must be Procurement or Non-Procurement");return}
   var c=catByDesc(de),stk=(p[1]||"").trim()||"N/A";
   if(c){histAdd(c,_bw);items.forEach(function(it){if(it.cid===c.id)histAdd(it,"Items list entry \""+c.desc+"\" updated (bulk): "+_bw)});c.stock=stk;c.unit=p[2].trim();c.price=pr;if(mdv)c.mode=mdv;touched+=catSync(c);upd++}
   else{catalog.push({id:uid(),year:year,desc:de,stock:stk,unit:p[2].trim(),price:pr,mode:mdv,created:nowIso()});add++}
  });
  if(!add&&!upd){$("itBulkErr").textContent=bad.length?bad.slice(0,5).join("\n"):"Nothing to add. Paste the rows first.";return}
  save(CATK,catalog);d.close();renderAll();
  $("itInfo").textContent="Added "+add+", updated "+upd+(touched?" ("+touched+" budget line"+(touched>1?"s":"")+" recomputed)":"")+(bad.length?". Skipped "+bad.length+" row(s) with problems: "+bad.slice(0,3).join("; "):"")+".";
 };
};


/* ---------- year ---------- */
function fillYear(){
 years.sort(function(a,b){return b-a});
 var h="";years.forEach(function(y){h+='<option value="'+y+'">'+y+'</option>'});
 $("year").innerHTML=h+'<option value="__add__">+ Add year…</option>';$("year").value=year;
}
$("year").onchange=function(){
 var v=$("year").value;
 if(v==="__add__"){
  var y=parseInt(prompt("Enter the year to add (for example 2028):"),10);
  if(!(y>=2000&&y<=2100)){$("year").value=year;return}
  if(years.indexOf(y)<0){years.push(y);save(YK,years)}
  v=y;
 }
 year=+v;save(CY,year);fillYear();clearForm();if(typeof alClear==="function")alClear();itClear();renderAll();
};

/* ---------- tabs ---------- */
function tab(w){
 $("tabNT").classList.toggle("hidden",w!=="NT");$("tabBtnNT").setAttribute("aria-selected",w==="NT");
 $("tabAN").classList.toggle("hidden",w!=="AN");$("tabBtnAN").setAttribute("aria-selected",w==="AN");
 $("tabWF").classList.toggle("hidden",w!=="WF");$("tabBtnWF").setAttribute("aria-selected",w==="WF");
 $("tabOB").classList.toggle("hidden",w!=="OB");$("tabBM").classList.toggle("hidden",w!=="BM");
 $("tabAL").classList.toggle("hidden",w!=="AL");$("tabBtnAL").setAttribute("aria-selected",w==="AL");
 $("tabIT").classList.toggle("hidden",w!=="IT");$("tabBtnIT").setAttribute("aria-selected",w==="IT");
 $("tabBtnOB").setAttribute("aria-selected",w==="OB");$("tabBtnBM").setAttribute("aria-selected",w==="BM");
}
$("tabBtnWF").onclick=function(){tab("WF")};
$("tabBtnOB").onclick=function(){tab("OB")};
$("tabBtnBM").onclick=function(){tab("BM")};
$("tabBtnAL").onclick=function(){tab("AL")};
$("tabBtnAN").onclick=function(){tab("AN")};
$("tabBtnNT").onclick=function(){tab("NT")};
$("tabBtnIT").onclick=function(){tab("IT")};
$("saveCloud").onclick=function(){if(!cloudReady){alert("Cloud is not connected yet.");return}pushCloud()};

/* ---------- Object of Expenditure ---------- */
var OBJ=[
["5 01 01 010 00","Salaries and Wages – Regular"],["5 01 01 020 00","Salaries and Wages – Casual/Contractual"],
["5 01 02 010 00","Personal Economic Relief Allowance (PERA)"],["5 01 02 020 00","Representation Allowance (RA)"],["5 01 02 030 00","Transportation Allowance (TA)"],
["5 01 02 040 00","Clothing/Uniform Allowance"],["5 01 02 050 00","Subsistence Allowance"],["5 01 02 060 00","Laundry Allowance"],["5 01 02 070 00","Quarters Allowance"],
["5 01 02 080 00","Productivity Incentive Allowance"],["5 01 02 100 00","Honoraria"],["5 01 02 110 00","Hazard Pay"],["5 01 02 120 00","Longevity Pay"],
["5 01 02 130 00","Overtime and Night Pay"],["5 01 02 140 00","Year-End Bonus"],["5 01 02 150 00","Cash Gift"],["5 01 02 990 00","Other Bonuses and Allowances"],
["5 01 03 010 00","Retirement and Life Insurance Premiums (GSIS)"],["5 01 03 020 00","PAG-IBIG Contributions"],["5 01 03 030 00","PhilHealth Contributions"],
["5 01 03 040 00","Employees Compensation Insurance Premiums (ECIP)"],["5 01 04 020 00","Terminal Leave Benefits"],["5 01 04 030 00","Pension Benefits"],["5 01 04 990 00","Other Personnel Benefits"],
["5 02 01 010 00","Traveling Expenses – Local"],["5 02 01 020 00","Traveling Expenses – Foreign"],["5 02 02 010 00","Training Expenses"],["5 02 02 020 00","Scholarship Grants/Expenses"],
["5 02 03 010 00","Office Supplies Expenses"],["5 02 03 020 00","Accountable Forms Expenses"],["5 02 03 070 00","Drugs and Medicines Expenses"],
["5 02 03 080 00","Medical, Dental, and Laboratory Supplies Expenses"],["5 02 03 090 00","Fuel, Oil, and Lubricants Expenses"],
["5 02 03 210 00","Semi-Expendable Machinery and Equipment Expenses"],["5 02 03 220 00","Semi-Expendable Furniture, Fixtures, and Books Expenses"],["5 02 03 990 00","Other Supplies and Materials Expenses"],
["5 02 04 010 00","Water Expenses"],["5 02 04 020 00","Electricity Expenses"],["5 02 05 010 00","Postage and Courier Services"],["5 02 05 020 00","Telephone Expenses"],
["5 02 05 030 00","Internet Subscription Expenses"],["5 02 05 040 00","Cable, Satellite, Telegraph, and Radio Expenses"],
["5 02 11 010 00","Legal Services"],["5 02 11 020 00","Auditing Services"],["5 02 11 030 00","Consultancy Services"],["5 02 11 990 00","Other Professional Services"],
["5 02 12 010 00","Environment/Sanitary Services"],["5 02 12 020 00","Janitorial Services"],["5 02 12 030 00","Security Services"],["5 02 12 990 00","Other General Services"],
["5 02 13 040 00","Repairs and Maintenance – Buildings and Other Structures"],["5 02 13 050 00","Repairs and Maintenance – Machinery and Equipment"],
["5 02 13 060 00","Repairs and Maintenance – Transportation Equipment"],["5 02 13 070 00","Repairs and Maintenance – Furniture and Fixtures"],
["5 02 15 010 00","Taxes, Duties, and Licenses"],["5 02 15 020 00","Fidelity Bond Premiums"],["5 02 15 030 00","Insurance Expenses"],
["5 02 99 010 00","Advertising Expenses"],["5 02 99 020 00","Printing and Publication Expenses"],["5 02 99 030 00","Representation Expenses"],["5 02 99 050 00","Rent/Lease Expenses"],
["5 02 99 060 00","Membership Dues and Contributions to Organizations"],["5 02 99 070 00","Subscription Expenses"],["5 02 99 990 00","Other Maintenance and Operating Expenses"],
["5 03 01 010 00","Management Supervision/Contingency Fees"],["5 03 01 020 00","Bank Charges"],["5 03 01 040 00","Interest Expenses"],["5 03 01 990 00","Other Financial Charges"],
["1 06 04 010 00","Buildings"],["1 06 05 020 00","Office Equipment"],["1 06 05 030 00","Information and Communication Technology Equipment"],
["1 06 05 070 00","Communication Equipment"],["1 06 06 010 00","Motor Vehicles"],["1 06 07 010 00","Furniture and Fixtures"]];
function objInit(){if(custom.some(function(o){return o[0]==="#full"}))return;var m={};custom.forEach(function(o){m[o[0]]=o});OBJ.forEach(function(o){if(!m[o[0]])m[o[0]]=o});custom=Object.keys(m).map(function(k){return m[k]});custom.push(["#full","1"]);save(OBJKEY,custom)}
var allObj=function(){return custom.filter(function(o){return o[0]!=="#full"}).sort(function(a,b){return a[0].localeCompare(b[0],undefined,{numeric:true})})};
objInit();
function codeOf(n){var a=allObj();for(var i=0;i<a.length;i++)if(a[i][1]===n)return a[i][0];return""}
function fillObj(sel){
 var h="";allObj().forEach(function(o){h+='<option value="'+esc(o[1])+'"></option>'});
 $("objList").innerHTML=h;$("obj").value=sel||"";
}
$("obj").addEventListener("change",function(){
 var v=$("obj").value.trim(),hit=allObj().filter(function(o){return o[1].toLowerCase()===v.toLowerCase()})[0];
 if(!v){prevObj="";$("acct").value="";return}
 if(hit){v=hit[1];$("obj").value=v;prevObj=v;$("acct").value=hit[0];return}
 if(confirm("\""+v+"\" is not in the list. Add it as a new Object of Expenditure?")){
  var code=(prompt("Account Code for \""+v+"\":")||"").trim();
  if(code){custom.push([code,v]);save(OBJKEY,custom);fillObj(v);prevObj=v;$("acct").value=code;return}
 }
 $("obj").value=prevObj;$("acct").value=codeOf(prevObj);
});
$("mode").addEventListener("change",function(){
 var v=$("mode").value.trim().toLowerCase();if(!v){return}
 var ok=uniq(MODES.concat(items.map(function(i){return i.mode}))).filter(function(m){return m.toLowerCase()===v})[0];
 if(ok)$("mode").value=ok;else{alert("Mode of Procurement must be Procurement or Non-Procurement.");$("mode").value=""}
});
[].forEach.call(document.querySelectorAll("input[list]"),function(i){i.addEventListener("focus",function(){try{this.select()}catch(e){}})});

/* ---------- Office Budget form ---------- */
function entryShow(on,np){$("entryBody").classList.toggle("hidden",!on);$("entryToggle").textContent=on?"Hide form":"Show form";if(!np)try{localStorage.setItem("wfp_entry_hidden",on?"0":"1")}catch(e){}}
$("entryToggle").onclick=function(){entryShow($("entryBody").classList.contains("hidden"))};
try{if(localStorage.getItem("wfp_entry_hidden")==="1")entryShow(false)}catch(e){}
function calcForm(){
 var p=parseFloat($("price").value)||0,t=0;
 for(var i=1;i<=4;i++){var q=parseFloat($("q"+i).value)||0;t+=q;$("a"+i).value=money(q*p)}
 $("tq").value=qty(t);$("eb").value=money(t*p);
 if(typeof wfpForm==="function")wfpForm();
}
["price","q1","q2","q3","q4"].forEach(function(id){$(id).addEventListener("input",calcForm)});
function itemTotals(ex){var m={};yi().forEach(function(it){if(ex&&it.id===ex)return;for(var k=0;k<4;k++){var key=it.act+"|"+it.obj+"|"+k;m[key]=(m[key]||0)+it.q[k]*it.price}});return m}
function wfpOf(act,obj,k){var w=0;alloc.forEach(function(r){if(+r.year===year&&r.act===act&&r.obj===obj)w+=r.q[k]});return w}
function overWfp(list,qs){var T=itemTotals(),seen={},amt=0,n=0;list.forEach(function(it){qs.forEach(function(k){var key=it.act+"|"+it.obj+"|"+k;if(seen[key])return;seen[key]=1;var d=(T[key]||0)-wfpOf(it.act,it.obj,k);if(d>0.005){amt+=d;n++}})});return{amt:amt,n:n}}

/* ---------- which items are over the WFP (hover details) ---------- */
var obTips={};
function overDetail(list,qs){var T=itemTotals(),seen={},out=[];
 list.forEach(function(it){qs.forEach(function(k){var key=it.act+"|"+it.obj+"|"+k;if(seen[key])return;seen[key]=1;var w=wfpOf(it.act,it.obj,k),d=(T[key]||0)-w;
  if(d>0.005)out.push({act:it.act,obj:it.obj,k:k,w:w,t:T[key]||0,over:d,items:yi().filter(function(x){return x.act===it.act&&x.obj===it.obj&&x.q[k]>0})})})});
 return out}
function overTipHTML(od,title){
 var h="<h5>"+esc(title||"Over the Work Financial Plan")+"</h5>";
 od.forEach(function(c){h+="<div class='tx'><div><b>"+Q[c.k]+" Quarter</b> \u2014 "+esc(c.act)+" \u2013 "+esc(c.obj)+"</div><div>WFP: \u20b1 "+money(c.w)+(c.w?"":" (none entered)")+" \u00b7 Items total: \u20b1 "+money(c.t)+" \u00b7 <span class='can'>Over by \u20b1 "+money(c.over)+"</span></div>";
  c.items.forEach(function(x){h+="<div class='r'>\u2022 "+esc(x.desc)+" \u2014 \u20b1 "+money(x.q[c.k]*x.price)+"</div>"});h+="</div>"});
 return h}
function objTotTxt(act,obj,pre){
 if(!obj)return"";var all=0,n=0,inA=0,nA=0;
 yi().forEach(function(it){if(it.obj===obj){var v=tot(it)*it.price;all+=v;n++;if(act&&it.act===act){inA+=v;nA++}}});
 return pre+obj+" ("+year+"): \u20b1 "+money(all)+" in "+n+" item"+(n===1?"":"s")+(act?" \u00b7 in this activity: \u20b1 "+money(inA)+" ("+nA+" item"+(nA===1?"":"s")+")":"");
}
function objTotOB(){var on=$("obj").value.trim().toLowerCase(),h=allObj().filter(function(o){return o[1].toLowerCase()===on})[0];$("objTot").textContent=h?objTotTxt($("act").value.trim(),h[1],"Total estimated budget \u2013 "):""}
function wfpForm(){objTotOB();
 var el=$("wfpMsg");el.innerHTML="";[1,2,3,4].forEach(function(i){$("q"+i).classList.remove("xq-need")});var act=$("act").value.trim(),on=$("obj").value.trim().toLowerCase(),hit=allObj().filter(function(o){return o[1].toLowerCase()===on})[0];
 if(!act||!hit)return;
 var T=itemTotals(typeof editing!=="undefined"?editing:null),pr=parseFloat($("price").value)||0,h="",nd=[],anyW=0;
 for(var k2=0;k2<4;k2++){var w2=wfpOf(act,hit[1],k2),r2=w2-(T[act+"|"+hit[1]+"|"+k2]||0);if(w2>0)anyW=1;if(w2>0&&r2>0.005){nd.push(Q[k2]+" Quarter \u2014 \u20b1 "+money(r2));$("q"+(k2+1)).classList.add("xq-need")}}
 h='<div style="color:#8a5a00;margin-top:4px"><b>'+(nd.length?'Quarters with WFP budget still to itemize:</b> '+esc(nd.join("; ")):(anyW?'All WFP budget of this object is already itemized.</b>':'No WFP entered for this activity and object.</b>'))+'</div>';
 for(var k=0;k<4;k++){var add=(parseFloat($("q"+(k+1)).value)||0)*pr;if(!(add>0))continue;
  var w=wfpOf(act,hit[1],k),sofar=T[act+"|"+hit[1]+"|"+k]||0,after=sofar+add,over=after-w;
  var c=over>0.005?"#9b3b2b":"inherit";
  h+="<div style='color:"+c+";margin-top:4px'><b>"+Q[k]+" Quarter</b> \u2014 "+(w?"WFP budget for this activity and object: \u20b1 "+money(w)+". ":"<b>No WFP entered</b> for this activity and object. ")+"Other items already use \u20b1 "+money(sofar)+"; this item adds \u20b1 "+money(add)+", so the total becomes \u20b1 "+money(after)+". "+(over>0.005?"<b>That is \u20b1 "+money(over)+" MORE than the WFP.</b>":"This is within the WFP (\u20b1 "+money(-over)+" left).")+"</div>"}
 el.innerHTML=h;
}
$("act").addEventListener("input",wfpForm);$("obj").addEventListener("input",wfpForm);$("obj").addEventListener("change",wfpForm);
function refreshLists(){
 var sa={},st={},a="",t="";
 items.forEach(function(it){
  if(it.aip&&!sa[it.aip]){sa[it.aip]=1;a+='<option value="'+esc(it.aip)+'" label="'+esc(it.act||"")+'"></option>'}
  if(it.act&&!st[it.act]){st[it.act]=1;t+='<option value="'+esc(it.act)+'"></option>'}
 });
 fillWfpSel();
 var sd={},d="",U=["pc","box","ream","set","pack","bottle","roll","unit","lot"],su={};
 items.forEach(function(it){if(it.desc&&!sd[it.desc.toLowerCase()]){sd[it.desc.toLowerCase()]=1;d+='<option value="'+esc(it.desc)+'"></option>'}if(it.unit&&U.indexOf(it.unit)<0)U.push(it.unit)});
 fillDescList();$("units").innerHTML=U.map(function(u){return'<option value="'+esc(u)+'"></option>'}).join("");
 fillPrices();
}
function fillPrices(){
 var v=$("desc").value.trim().toLowerCase(),seen={},h="",mine=items.filter(function(i){return i.desc&&i.desc.toLowerCase()===v&&i.price});
 (mine.length?mine:items).slice().reverse().forEach(function(i){if(i.price&&!seen[i.price]){seen[i.price]=1;h+='<option value="'+i.price+'"></option>'}});
 $("priceList").innerHTML=h;
}
function pickDesc(){
 var c=catByDesc($("desc").value),o=editing!==null?byId(editing):null,free=!!(o&&!o.cid&&!c);
 if(c){$("desc").value=c.desc;$("stock").value=c.stock||"";$("unit").value=c.unit||"";$("price").value=c.price;if(c.mode)modeSet(c.mode)}
 else if(!free){$("stock").value="";$("unit").value="";$("price").value=""}
 ["stock","unit","price"].forEach(function(id){$(id).readOnly=!free});
 var h=$("descHint");if(h){var v=$("desc").value.trim();h.textContent=(v&&!c&&!free)?"Not in the Items list for "+year+" \u2013 add it first in Items (Description).":""}
 calcForm();
}
$("desc").addEventListener("input",pickDesc);$("desc").addEventListener("change",pickDesc);
/* ---------- AIP Code + Activity come from the Work Financial Plan ---------- */
function wfpPairs(incItems){
 var seen={},o=[],add=function(a,c){a=a||"";c=c||"";if(!a&&!c)return;var k=a+"\u0001"+c;if(seen[k])return;seen[k]=1;o.push({aip:a,act:c})};
 alloc.forEach(function(r){if(+r.year===year)add(r.aip,r.act)});
 if(incItems)yi().forEach(function(i){add(i.aip,i.act)});
 return o;
}
function wsel(vals,sel,ph,legacy){
 var h='<option value="">'+esc(ph)+'</option>';
 vals.forEach(function(v){h+='<option value="'+esc(v)+'"'+(v===sel?" selected":"")+'>'+esc(v)+(legacy&&legacy.indexOf(v)>=0?"  (not in WFP)":"")+'</option>'});
 return h;
}
function fillWfpSel(sa,sc){
 var A=$("aip"),C=$("act");if(!A||!C)return;
 var aip=sa!==undefined?sa:A.value,act=sc!==undefined?sc:C.value,P=wfpPairs(false),lg=[],ed=editing!==null;
 var aips=uniq(P.map(function(x){return x.aip}));
 if(aip&&aips.indexOf(aip)<0){if(ed){aips.push(aip);lg.push(aip)}else aip=""}
 var acts=uniq(P.filter(function(x){return!aip||x.aip===aip}).map(function(x){return x.act}));
 if(act&&acts.indexOf(act)<0){if(ed){acts.push(act);lg.push(act)}else act=""}
 if(!aip&&act){var m=uniq(P.filter(function(x){return x.act===act}).map(function(x){return x.aip}));if(m.length===1){aip=m[0];acts=uniq(P.filter(function(x){return x.aip===aip}).map(function(x){return x.act}))}}
 if(aip&&!act&&acts.length===1)act=acts[0];
 var none="No WFP for "+year+" \u2013 add it in Work Financial Plan first";
 A.innerHTML=wsel(aips,aip,P.length?"Select AIP Code\u2026":none,lg);
 C.innerHTML=wsel(acts,act,P.length?"Select activity\u2026":none,lg);
 var _ps=$("progShow");if(_ps)_ps.value=progOf({aip:aip,act:act,price:0});
}
$("aip").addEventListener("change",function(){$("act").value="";fillWfpSel();wfpForm()});
$("act").addEventListener("change",function(){fillWfpSel();wfpForm()});
function clearForm(){
 ["aip","act","desc","stock","unit","price","mode","objrem","q1","q2","q3","q4"].forEach(function(id){$(id).value=""});
 $("obj").value="";$("acct").value="";prevObj="";editing=null;fillWfpSel("","");
 $("formTitle").textContent="Add item";$("btnSave").textContent="Add item";$("btnCancel").classList.add("hidden");$("err").textContent="";calcForm();
 bxRows={};bxRem={};bxKey="";if(bxReady)bxRender();pickDesc();
}
$("btnSave").onclick=function(){
 if(bxActive()){bxSave();return}
 var it={aip:$("aip").value.trim(),act:$("act").value.trim(),desc:$("desc").value.trim(),obj:$("obj").value,acct:$("acct").value,stock:$("stock").value.trim(),
  unit:$("unit").value.trim(),price:parseFloat($("price").value)||0,mode:$("mode").value.trim(),remarks:(editing!==null&&byId(editing)?byId(editing).remarks||"":""),objRem:$("objrem").value.trim(),
  q:[1,2,3,4].map(function(i){return parseFloat($("q"+i).value)||0})},e=$("err");
 if(!it.aip||!it.act||!it.desc){e.textContent="Select the AIP Code and Activities (from the Work Financial Plan) and enter a Description.";return}
 var cc=catByDesc(it.desc),old0=editing!==null?byId(editing):null;
 if(cc){it.cid=cc.id;it.desc=cc.desc;it.stock=cc.stock||"";it.unit=cc.unit||"";it.price=cc.price;if(cc.mode)it.mode=cc.mode}
 else if(!(old0&&!old0.cid)){e.textContent="Select a Description from the Items list for "+year+". If it is not there yet, add it first in Items (Description).";return}
 if(!it.obj||it.obj==="__add__"){e.textContent="Select an Object of Expenditure.";return}
 if(!(it.price>0)){e.textContent="Enter a Unit Price greater than zero.";return}
 if(tot(it)<=0){e.textContent="Enter a quantity for at least one quarter.";return}
 var _sib=[],_why="";
 if(it.objRem){_sib=yi().filter(function(i){return i.id!==editing&&i.act===it.act&&i.obj===it.obj&&(i.objRem||"")!==it.objRem})}else{var _ex=objRemOf(it.act,it.obj,editing||"");if(_ex)it.objRem=_ex}
 if(editing!==null||_sib.length){_why=askWhy(editing!==null?"budget line":"Object of Expenditure remarks");if(_why===null)return}
 if(editing===null){it.id=uid();it.year=year;it.created=nowIso();items.push(it)}
 else{var o=byId(editing);it.id=o.id;it.year=o.year;it.created=o.created;it.hist=(o.hist||[]).slice();it.edited=o.edited;histAdd(it,_why);items[items.indexOf(o)]=it}
 _sib.forEach(function(i){i.objRem=it.objRem;histAdd(i,"Object remarks changed: "+_why)});
 save(KEY,items);clearForm();renderAll();refreshLists();$("aip").focus();
};
$("btnCancel").onclick=clearForm;$("btnClear").onclick=clearForm;

/* ---------- Add items by Object of Expenditure (objects come from the WFP of the chosen Activity) ---------- */
var bxSingle=false,bxRows={},bxRem={},bxKey="",bxObjs=[],bxReady=false;
function bxEmpty(){return{desc:"",stock:"",unit:"",price:"",mode:"",remarks:"",q:["","","",""]}}
function bxActive(){return editing===null&&!bxSingle}
function bxList(){var act=$("act").value.trim();if(!act)return[];var s={};alloc.forEach(function(r){if(+r.year===year&&r.act===act&&r.obj)s[r.obj]=1});return Object.keys(s).sort(byObj)}
function bxGet(oi){var k=year+"|"+$("act").value.trim()+"|"+bxObjs[oi];return bxRows[k]||(bxRows[k]=[bxEmpty()])}
function bxUsed(r){return!!(r.desc.trim()||r.price!==""||r.q.some(function(v){return v!==""}))}
function bxRowHtml(oi,ri,r,many){
 var f=function(n,l,cl,ex){return'<div class="'+cl+'"><label>'+l+'</label><input data-f="'+n+'" '+ex+' value="'+esc(r[n])+'"></div>'};
 var h='<div class="xrow" data-oi="'+oi+'" data-ri="'+ri+'"><div class="xh">Description '+(ri+1)+'</div>'
  +'<div class="x4"><label>Description</label><input data-f="desc" autocomplete="off" placeholder="Type to search the Items list…" value="'+esc(r.desc)+'"><small class="xa xdh"></small></div>'
  +f("stock","Stock No.","x2",'readonly tabindex="-1" placeholder="auto"')
  +f("unit","Unit","x2",'readonly tabindex="-1" placeholder="auto"')
  +f("price","Unit Price","x2",'type="number" readonly tabindex="-1" placeholder="auto"')
  +f("mode","Mode of Procurement","x2",'list="modeList" autocomplete="off"');
 for(var k=0;k<4;k++)h+='<div class="x2"><label>'+Q[k]+' Quarter qty</label><input data-f="q'+k+'" type="number" min="0" step="any" value="'+esc(r.q[k])+'"><small class="xa"></small></div>';
 h+='<div class="x2"><label>Total quantity</label><input class="xtq" readonly></div><div class="x2"><label>Estimated budget</label><input class="xeb" readonly></div>'
  +'<div class="x2 xdel">'+(many?'<button type="button" class="d" data-xdel="1">Remove</button>':'')+'</div></div>';
 return h;
}
function bxRemVal(oi){var act=$("act").value.trim(),o=bxObjs[oi],k=year+"|"+act+"|"+o;return bxRem[k]!==undefined?bxRem[k]:objRemOf(act,o)}
function bxBlockHtml(oi){
 var o=bxObjs[oi],rows=bxGet(oi);
 return'<fieldset class="xblk" data-oi="'+oi+'"><legend>'+esc(o)+' <span style="font-weight:400">\u00b7 '+esc(codeOf(o))+'</span></legend>'
  +'<div style="margin:0 0 8px"><label>Remarks for this Object of Expenditure <span style="font-weight:400">(what this budget is intended for \u2013 shown in Office Budget and Budget Monitoring)</span></label><input data-orem="1" autocomplete="off" style="width:100%" placeholder="e.g. Fuel for official travel during the Arawatan Festival" value="'+esc(bxRemVal(oi))+'"></div>'
  +'<div class="xst"></div>'
  +rows.map(function(r,ri){return bxRowHtml(oi,ri,r,rows.length>1)}).join("")
  +'<button type="button" data-xadd="1">+ Add description</button></fieldset>';
}
function bxStatus(){
 var box=$("objBlocks"),act=$("act").value.trim(),T=itemTotals(null),nItems=0,grand=0;
 [].forEach.call(box.querySelectorAll(".xblk"),function(bl){
  var oi=+bl.dataset.oi,o=bxObjs[oi],rows=bxGet(oi),st="";
  [].forEach.call(bl.querySelectorAll(".xrow"),function(re){
   var r=rows[+re.dataset.ri],p=parseFloat(r.price)||0,tq=0;
   for(var k=0;k<4;k++){var q=parseFloat(r.q[k])||0;tq+=q;re.querySelectorAll(".xa")[k].textContent=q&&p?"= "+money(q*p):""}
   re.querySelector(".xtq").value=tq?qty(tq):"";re.querySelector(".xeb").value=tq&&p?money(tq*p):"";
   var hh=re.querySelector(".xdh");if(hh){var dd=r.desc.trim();hh.textContent=dd&&!catByDesc(dd)?"Not in the Items list for "+year+" \u2013 add it in Items (Description).":""}
  });
  var chips="",need=[];
  for(var k=0;k<4;k++){
   var w0=wfpOf(act,o,k),ex0=T[act+"|"+o+"|"+k]||0,th0=0;
   rows.forEach(function(r){th0+=(parseFloat(r.q[k])||0)*(parseFloat(r.price)||0)});
   var rem0=w0-ex0-th0,cl,tx;
   if(!w0&&!ex0&&!th0){cl="xqc0";tx=Q[k]+" Quarter: no WFP budget"}
   else if(!w0){cl="xqc3";tx=Q[k]+" Quarter: no WFP entered"}
   else if(rem0>0.005){cl="xqc1";tx=Q[k]+" Quarter: \u20b1 "+money(rem0)+" WFP budget still to itemize";need[k]=1}
   else if(rem0<-0.005){cl="xqc3";tx=Q[k]+" Quarter: over the WFP by \u20b1 "+money(-rem0)}
   else{cl="xqc2";tx="\u2714 "+Q[k]+" Quarter: fully itemized"}
   chips+='<span class="xqc '+cl+'">'+tx+'</span>';
  }
  [].forEach.call(bl.querySelectorAll(".xrow"),function(re){for(var q=0;q<4;q++){var inp=re.querySelector('[data-f="q'+q+'"]');if(inp&&inp.parentNode)inp.parentNode.classList.toggle("xq-need",!!need[q])}});
  for(var k=0;k<4;k++){
   var w=wfpOf(act,o,k),ex=T[act+"|"+o+"|"+k]||0,th=0;
   rows.forEach(function(r){th+=(parseFloat(r.q[k])||0)*(parseFloat(r.price)||0)});
   if(!w&&!ex&&!th)continue;
   var bal=w-ex-th,over=bal<-0.005;
   st+="<div style='color:"+(over?"#9b3b2b":"inherit")+";margin-top:3px'><b>"+Q[k]+" Quarter</b> \u2014 "+(w?"WFP budget: \u20b1 "+money(w)+". ":"<b>No WFP entered</b> for this object. ")+"Already itemized: \u20b1 "+money(ex)+". This entry adds \u20b1 "+money(th)+", so the total becomes \u20b1 "+money(ex+th)+". "+(over?"<b>That is \u20b1 "+money(-bal)+" MORE than the WFP.</b>":"Still within the WFP (\u20b1 "+money(bal)+" left).")+"</div>";
  }
  bl.querySelector(".xst").innerHTML="<div style='margin-bottom:4px'>"+chips+"</div>"+st;
  rows.forEach(function(r){if(!bxUsed(r))return;nItems++;grand+=r.q.reduce(function(s,v){return s+(parseFloat(v)||0)},0)*(parseFloat(r.price)||0)});
 });
 var s=$("bxSum");if(s)s.textContent=nItems?"Ready to add: "+nItems+" item"+(nItems>1?"s":"")+" \u00b7 total estimated budget "+money(grand):"";
}
function bxRender(){
 var box=$("objBlocks"),one=$("oneItem"),sw=$("bxSw"),act=$("act").value.trim();
 $("bxSwWrap").classList.toggle("hidden",editing!==null);
 if(!bxActive()){box.classList.add("hidden");one.classList.remove("hidden");sw.textContent="\u2190 Enter by Object of Expenditure from the WFP";return}
 sw.textContent="Enter a single item instead (any Object of Expenditure)";
 $("formTitle").textContent="Add item";$("btnSave").textContent="Add items";
 one.classList.add("hidden");box.classList.remove("hidden");
 var objs=bxList(),key=year+"|"+act+"|"+objs.join("\u0001");
 if(!act){box.innerHTML='<div class="fsum" style="margin:0">Select the AIP Code and Activities above. Every Object of Expenditure of that activity in the Work Financial Plan will appear here, ready for your descriptions and quarterly quantities.</div>';bxKey="";bxObjs=[];return}
 if(!objs.length){box.innerHTML='<div class="fsum" style="margin:0">No Work Financial Plan entries for this activity in '+year+' yet. Add them in the WFP tab, or enter a single item instead.</div>';bxKey="";bxObjs=[];return}
 if(key===bxKey&&box.querySelector(".xblk")){bxStatus();return}
 bxKey=key;bxObjs=objs;
 box.innerHTML=objs.map(function(o,oi){return bxBlockHtml(oi)}).join("")+'<div class="info" id="bxSum"></div>';
 bxStatus();
}
function bxRowOf(t){var re=t.closest(".xrow");if(!re)return null;var oi=+re.dataset.oi,ri=+re.dataset.ri;return{re:re,oi:oi,ri:ri,r:bxGet(oi)[ri]}}
$("objBlocks").addEventListener("input",function(e){
 var f=e.target.dataset.f,x=bxRowOf(e.target);if(!f||!x)return;
 if(f.length===2&&f.charAt(0)==="q")x.r.q[+f.charAt(1)]=e.target.value;else x.r[f]=e.target.value;
 if(f==="desc"){var c=catByDesc(e.target.value),set=function(n,v){x.r[n]=(v===undefined||v===null)?"":String(v);var el=x.re.querySelector('[data-f="'+n+'"]');if(el)el.value=x.r[n]};
  if(c){set("unit",c.unit);set("stock",c.stock);set("price",c.price);if(c.mode)set("mode",c.mode)}else{set("unit","");set("stock","");set("price","")}}
 bxStatus();
});
$("objBlocks").addEventListener("input",function(e){var t=e.target;if(!t.dataset||!t.dataset.orem)return;var bl=t.closest(".xblk");if(!bl)return;bxRem[year+"|"+$("act").value.trim()+"|"+bxObjs[+bl.dataset.oi]]=t.value});
$("objBlocks").addEventListener("change",function(e){
 var f=e.target.dataset.f,x=bxRowOf(e.target);if(!f||!x)return;
 if(f==="mode"){var v=e.target.value.trim().toLowerCase();if(v){var ok=MODES.filter(function(m){return m.toLowerCase()===v})[0];if(ok){e.target.value=ok;x.r.mode=ok}else{alert("Mode of Procurement must be Procurement or Non-Procurement.");e.target.value="";x.r.mode=""}}}
 if(f==="desc"){var c=catByDesc(x.r.desc);if(c){x.r.desc=c.desc;e.target.value=c.desc}bxStatus()}
});
$("objBlocks").addEventListener("click",function(e){
 var b=e.target.closest("button");if(!b)return;
 var bl=b.closest(".xblk");if(!bl)return;var oi=+bl.dataset.oi,rows=bxGet(oi);
 if(b.dataset.xadd){rows.push(bxEmpty());bxKey="";bxRender();var rs=$("objBlocks").querySelectorAll('.xblk[data-oi="'+oi+'"] .xrow');var l=rs[rs.length-1];if(l)l.querySelector('[data-f="desc"]').focus()}
 else if(b.dataset.xdel){var x=bxRowOf(b);if(x){rows.splice(x.ri,1);if(!rows.length)rows.push(bxEmpty());bxKey="";bxRender()}}
});
$("bxSw").addEventListener("click",function(e){e.preventDefault();if(editing!==null)return;bxSingle=!bxSingle;$("err").textContent="";if(!bxSingle)bxKey="";bxRender();if(bxSingle){$("btnSave").textContent="Add item"}});
$("aip").addEventListener("change",function(){bxRender()});
$("act").addEventListener("change",function(){bxRender()});
function bxSave(){
 var e=$("err"),aip=$("aip").value.trim(),act=$("act").value.trim(),out=[],bad="";
 if(!aip||!act){e.textContent="Select the AIP Code and Activities (from the Work Financial Plan).";return}
 bxObjs.forEach(function(o,oi){bxGet(oi).forEach(function(r,ri){
  if(bad||!bxUsed(r))return;
  var p=parseFloat(r.price)||0,q=r.q.map(function(v){return parseFloat(v)||0}),lb=o+" \u2013 description "+(ri+1)+": ",m=r.mode.trim();
  if(!r.desc.trim()){bad=lb+"enter a Description.";return}
  var cc=catByDesc(r.desc);if(!cc){bad=lb+"the Description is not in the Items list for "+year+". Add it first in Items (Description).";return}
  p=cc.price;if(cc.mode)m=cc.mode;
  if(!(p>0)){bad=lb+"enter a Unit Price greater than zero.";return}
  if(q.reduce(function(s,v){return s+v},0)<=0){bad=lb+"enter a quantity for at least one quarter.";return}
  if(m){var ok=MODES.filter(function(x){return x.toLowerCase()===m.toLowerCase()})[0];if(!ok){bad=lb+"Mode of Procurement must be Procurement or Non-Procurement.";return}m=ok}
  out.push({aip:aip,act:act,cid:cc.id,desc:cc.desc,obj:o,acct:codeOf(o),stock:cc.stock||"",unit:cc.unit||"",price:p,mode:m,remarks:r.remarks.trim(),q:q,id:uid(),year:year,created:nowIso()});
 })});
 if(bad){e.textContent=bad;return}
 var ups=[];
 bxObjs.forEach(function(o,oi){
  var k=year+"|"+act+"|"+o,ex=objRemOf(act,o),touched=bxRem[k]!==undefined,v=touched?String(bxRem[k]).trim():ex;
  out.forEach(function(it){if(it.obj===o)it.objRem=v});
  if(touched&&v!==ex){yi().forEach(function(i){if(i.act===act&&i.obj===o&&(i.objRem||"").trim()!==v)ups.push([i,v])})}
 });
 if(!out.length&&!ups.length){e.textContent="Enter at least one description with a unit price and a quantity.";return}
 if(ups.length){var _w=askWhy("Object of Expenditure remarks");if(_w===null)return;ups.forEach(function(u){u[0].objRem=u[1];histAdd(u[0],"Object remarks changed: "+_w)})}
 out.forEach(function(it){items.push(it)});save(KEY,items);
 clearForm();renderAll();refreshLists();$("aip").focus();
}
bxReady=true;bxRender();
function edit(id){
 var it=byId(id);if(!it)return;editing=id;
 fillWfpSel(it.aip,it.act||"");$("desc").value=it.desc;$("stock").value=it.stock;$("unit").value=it.unit;
 $("price").value=it.price;modeSet(it.mode);$("objrem").value=it.objRem||"";$("obj").value=it.obj||"";$("acct").value=it.acct||"";prevObj=$("obj").value;
 for(var k=0;k<4;k++)$("q"+(k+1)).value=it.q[k]||"";
 pickDesc();calcForm();entryShow(true,1);$("formTitle").textContent="Edit item";$("btnSave").textContent="Update item";$("btnCancel").classList.remove("hidden");
 if(bxReady)bxRender();window.scrollTo({top:0,behavior:"smooth"});$("aip").focus();
}


/* ---------- Remaining WFP to itemize (WFP minus itemized) ---------- */
function wfpRemain(f){
 var qs=qsOf(f.q),m={},L=[];
 var ok=function(r){return(!f.prog||!f.prog.length||f.prog.indexOf(progOf(r))>=0)&&(!f.aip.length||f.aip.indexOf(r.aip)>=0)&&(!f.act.length||f.act.indexOf(r.act)>=0)&&(!f.obj.length||f.obj.indexOf(r.obj)>=0)};
 var get=function(r){var key=r.act+"\u0001"+r.obj,x=m[key];if(!x){x=m[key]={aip:r.aip||"",act:r.act,obj:r.obj,w:[0,0,0,0],i:[0,0,0,0]};L.push(x)}return x};
 alloc.forEach(function(r){if(+r.year!==year||!ok(r))return;var x=get(r);for(var k=0;k<4;k++)x.w[k]+=r.q[k]||0});
 yi().forEach(function(it){if(!ok(it))return;var x=get(it);for(var k=0;k<4;k++)x.i[k]+=(it.q[k]||0)*(it.price||0)});
 var W=[0,0,0,0],I=[0,0,0,0];
 L.forEach(function(x){for(var k=0;k<4;k++){W[k]+=x.w[k];I[k]+=x.i[k]}});
 return{L:L,W:W,I:I,qs:qs};
}
function obRemFoot(){
 var R=wfpRemain(FS.ob),qs=R.qs;if(!R.L.length)return"";
 var sm=function(a){return qs.reduce(function(t,k){return t+a[k]},0)};
 var rem=R.W.map(function(w,k){return w-R.I[k]}),RT=sm(R.W)-sm(R.I);
 var cell=function(v,bold){return"<td class='n"+(v<-0.005?" neg":"")+"'"+(bold?" style='font-weight:700"+(v>0.005?";background:#f6e6bd":"")+"'":"")+">"+money(v)+"</td>"};
 var qc=function(arr,isRem){return qs.map(function(k){return"<td></td>"+(isRem?cell(arr[k],1):"<td class='n'>"+money(arr[k])+"</td>")}).join("")};
 var lbl=function(t){return"<td colspan='9' style='text-align:right'>"+t+"</td><td></td>"};
 return"<tr style='background:var(--soft)'>"+lbl("WFP BUDGET (lump-sum)")+"<td class='n'>"+money(sm(R.W))+"</td><td></td>"+qc(R.W,0)+"<td></td><td class='act'></td></tr>"
  +"<tr style='background:var(--soft)'>"+lbl("ITEMIZED SO FAR (all items)")+"<td class='n'>"+money(sm(R.I))+"</td><td></td>"+qc(R.I,0)+"<td></td><td class='act'></td></tr>"
  +"<tr style='background:var(--soft);font-weight:700'>"+lbl("REMAINING TO ITEMIZE (WFP \u2212 itemized; red = over the WFP)")+cell(RT,1)+"<td></td>"+qc(rem,1)+"<td></td><td class='act'></td></tr>";
}
function obRemTable(f){
 var R=wfpRemain(f),qs=R.qs,p=function(v){return"<td class='n"+(v<-0.005?" neg":"")+"'>"+money(v)+"</td>"};
 var sm=function(a){return qs.reduce(function(t,k){return t+a[k]},0)};
 var L=R.L.filter(function(x){return sm(x.w)>0.005||sm(x.i)>0.005}).sort(function(a,b){return(a.aip||"~").localeCompare(b.aip||"~",undefined,{numeric:true})||a.act.localeCompare(b.act)||byObj(a.obj,b.obj)});
 var body=L.map(function(x){var w=sm(x.w),i=sm(x.i),d=w-i;
  return"<tr><td>"+esc(x.aip)+"</td><td>"+esc(x.act)+"</td><td>"+esc(x.obj)+"</td><td class='n'>"+money(w)+"</td><td class='n'>"+money(i)+"</td>"+p(d)+qs.map(function(k){return p(x.w[k]-x.i[k])}).join("")+"<td>"+(Math.abs(d)<0.005?"\u2714 equal":d>0?"Add \u20b1 "+money(d):"Over by \u20b1 "+money(-d))+"</td></tr>"}).join("");
 var W=sm(R.W),I=sm(R.I);
 var foot="<tr style='font-weight:700;background:var(--soft)'><td colspan='3'>TOTAL</td><td class='n'>"+money(W)+"</td><td class='n'>"+money(I)+"</td>"+p(W-I)+qs.map(function(k){return p(R.W[k]-R.I[k])}).join("")+"<td>"+(Math.abs(W-I)<0.005?"\u2714 equal":W>I?"Add \u20b1 "+money(W-I):"Over by \u20b1 "+money(I-W))+"</td></tr>";
 return"<div style='grid-column:1/-1'><h3>Remaining WFP to itemize \u2014 amount needed to make the WFP and the itemized budget equal</h3><div class='wrap'><table class='dt'><thead><tr><th>AIP Code</th><th>Activity</th><th>Object of Expenditure</th><th>WFP</th><th>Itemized</th><th>Remaining</th>"+qs.map(function(k){return"<th>"+Q[k]+" Qtr remaining</th>"}).join("")+"<th>What to do</th></tr></thead><tbody>"+(body||"<tr><td colspan='"+(7+qs.length)+"' class='empty'>No WFP or itemized data for the selected filters.</td></tr>")+"</tbody><tfoot>"+foot+"</tfoot></table></div></div>";
}

/* ---------- Office Budget report ---------- */
function obQHead(qs){var t=document.querySelector("table.ob thead");if(!t||t.rows.length<2)return;var r=t.rows;for(var k=0;k<4;k++){var d=qs.indexOf(k)>=0?"":"none";r[0].cells[12+k].style.display=d;r[1].cells[2*k].style.display=d;r[1].cells[2*k+1].style.display=d}}
function renderOB(){
 var list=fi("ob"),h="",gq=0,gb=0,gqq=[0,0,0,0],ga=[0,0,0,0],qs=qsOf(FS.ob.q);obQHead(qs);
 if(!list.length){$("obBody").innerHTML='<tr><td class="empty" colspan="'+(14+2*qs.length)+'">'+(yi().length?"No items match the selected filters.":"No items for "+year+" yet. Fill in the form above and select Add item.")+'</td></tr>';$("obFoot").innerHTML=obRemFoot();return}
 obTips={};overDetail(list,[0,1,2,3]).forEach(function(c){c.items.forEach(function(x){(obTips[x.id]=obTips[x.id]||[]).push(c)})});
 Object.keys(obTips).forEach(function(id){obTips[id]=overTipHTML(obTips[id],"This item is part of a budget that is over the WFP")});
 list.forEach(function(it){
  var t=qs.reduce(function(a,k){return a+it.q[k]},0),b=t*it.price;gq+=t;gb+=b;
  h+="<tr"+(obTips[it.id]?" class='ovr' data-ovid='"+it.id+"'":"")+"><td>"+esc(progOf(it))+"</td><td>"+esc(it.aip)+"</td><td>"+esc(it.act)+"</td><td>"+esc(it.desc)+"</td><td>"+esc(it.obj)+"</td><td style='white-space:nowrap'>"+esc(it.acct)+"</td><td>"+esc(it.stock)+"</td><td class='c'>"+esc(it.unit)+"</td><td class='n'>"+money(it.price)+"</td><td class='n'>"+qty(t)+"</td><td class='n'>"+money(b)+"</td><td>"+esc(it.mode)+"</td>";
  qs.forEach(function(k){var a=it.q[k]*it.price;gqq[k]+=it.q[k];ga[k]+=a;h+="<td class='n'>"+(it.q[k]?qty(it.q[k]):"")+"</td><td class='n'>"+(a?money(a):"")+"</td>"});
  h+="<td>"+remHtml(it)+"</td><td class='act'><button data-e='"+it.id+"'>Edit</button><button data-h='"+it.id+"'>History</button><button class='d' data-d='"+it.id+"'>Delete</button></td></tr>";
 });
 $("obBody").innerHTML=h;
 $("obFoot").innerHTML="<tr><td colspan='9' style='text-align:right'>TOTAL</td><td class='n'>"+qty(gq)+"</td><td class='n'>"+money(gb)+"</td><td></td>"+
  qs.map(function(k){return"<td class='n'>"+qty(gqq[k])+"</td><td class='n'>"+money(ga[k])+"</td>"}).join("")+"<td></td><td class='act'></td></tr>"+obRemFoot();
}
function delItem(id){
 var it=byId(id),n=txs.filter(function(x){return x.from===id||x.to===id}).length;
 if(!confirm("Delete \""+it.desc+"\" from the report?"+(n?"\n\nIts "+n+" release/augmentation record(s) will also be deleted.":"")))return;
 items.splice(items.indexOf(it),1);txs=txs.filter(function(x){return x.from!==id&&x.to!==id});
 if(editing===id)clearForm();save(KEY,items);save(TXK,txs);renderAll();refreshLists();
}
$("obBody").addEventListener("click",function(e){
 var b=e.target.closest("button");if(!b)return;
 if(b.dataset.e)edit(b.dataset.e);else if(b.dataset.h){var _i=byId(b.dataset.h);if(_i)showHist(_i,_i.desc+" \u2013 "+_i.obj)}else if(b.dataset.d)delItem(b.dataset.d);
});
$("btnAll").onclick=function(){
 var l=yi();
 if(l.length&&confirm("Delete all "+l.length+" items for "+year+" (and their releases/augmentations)? This cannot be undone.")){
  var ids=l.map(function(i){return i.id});
  items=items.filter(function(i){return +i.year!==year});
  txs=txs.filter(function(x){return ids.indexOf(x.from)<0&&ids.indexOf(x.to)<0});
  save(KEY,items);save(TXK,txs);clearForm();renderAll();refreshLists();
 }
};

/* ---------- Budget Monitoring ---------- */
var BASE=["Program","AIP Code","Activities","Description","Object of Expenditure","Account Code","Stock No.","Unit","Unit Price","Total Qty","Estimated Budget","Mode of Procurement","Remarks"];
var SUB=["Qty","Amount","Release","Augmented From (−)","Augmented To (+)","Balance"];
/* ----- Budget Monitoring: show / hide fields ----- */
var BMC={c:[],t:0,s:[]};try{var _r=function(a){a=a||[];return[a[0],a[6],a[1],a[2],a[3],a[4],a[5]].map(function(v){return v?1:0})},_n6=function(a){a=a||[];return[a[0],a[2],a[3],a[4],a[5],a[6]].map(function(v){return v?1:0})},_bc=JSON.parse(localStorage.getItem("wfp_bm_cols6")||"null");if(_bc&&typeof _bc==="object")BMC={c:_bc.c||[],t:_bc.t?1:0,s:_bc.s||[]};else{_bc=JSON.parse(localStorage.getItem("wfp_bm_cols3")||"null");if(_bc&&typeof _bc==="object")BMC={c:_bc.c||[],t:_bc.t?1:0,s:_n6(_bc.s)};else{_bc=JSON.parse(localStorage.getItem("wfp_bm_cols2")||"null");if(_bc&&typeof _bc==="object")BMC={c:_bc.c||[],t:_bc.t?1:0,s:_n6(_r(_bc.s))};else{_bc=JSON.parse(localStorage.getItem("wfp_bm_cols")||"null");if(_bc&&typeof _bc==="object")BMC={c:_bc.c||[],t:_bc.t?1:0,s:_n6(_r([0].concat(_bc.s||[])))}}}}}catch(e){}
try{if(localStorage.getItem("wfp_bm_cols7")){var _z=JSON.parse(localStorage.getItem("wfp_bm_cols7"));BMC={c:_z.c||[],t:_z.t?1:0,s:_z.s||[]}}else{BMC.c=[0].concat(BMC.c||[])}}catch(e){}
function bmColSave(){try{localStorage.setItem("wfp_bm_cols7",JSON.stringify(BMC))}catch(e){}}
function bmVisSub(){var n=0;SUB.forEach(function(s,j){if(!BMC.s[j])n++});return n}
function bmVisBase(){var n=0;BASE.forEach(function(b,i){if(!BMC.c[i])n++});return n}
function buildBMHead(){
 var h="<tr>",ns=bmVisSub()||1;
 BASE.forEach(function(b,i){h+='<th rowspan="2" class="bc'+i+'">'+b+'</th>'});
 Q.forEach(function(q,i){h+='<th colspan="'+ns+'" class="bq'+i+'">'+q+' Quarter <button type="button" class="qh" data-qh="'+i+'" title="Hide this quarter">Hide</button></th><th rowspan="2" class="bqs bqs'+i+'"><button type="button" class="qh" data-qh="'+i+'" title="Show this quarter again">'+q+' Quarter &#9656;</button></th>'});
 h+='<th rowspan="2" class="bct">Total Balance</th></tr><tr>';
 for(var k=0;k<4;k++)SUB.forEach(function(s,j){h+="<th class='bq"+k+" bs"+j+"'>"+s+"</th>"});
 $("bmHead").innerHTML=h+"</tr>";
}
function bmColApply(){
 var css="table.bm .bc12{min-width:220px;max-width:340px;white-space:normal}",hid=0;
 BASE.forEach(function(b,i){if(BMC.c[i]){css+="table.bm .bc"+i+"{display:none}";hid++}});
 if(BMC.t){css+="table.bm .bct{display:none}";hid++}
 SUB.forEach(function(s,j){if(BMC.s[j]){css+="table.bm .bs"+j+"{display:none}";hid+=4}});
 css+="table.bm{min-width:"+Math.max(900,Math.round(4320*(1-hid/40)))+"px}";
 var st=$("bmColStyle");if(!st){st=document.createElement("style");st.id="bmColStyle";document.head.appendChild(st)}
 st.textContent=css;
}
function bmColSum(){
 var n=0;BASE.forEach(function(b,i){if(BMC.c[i])n++});if(BMC.t)n++;SUB.forEach(function(s,j){if(BMC.s[j])n++});
 var qh=0;for(var k=0;k<4;k++)if(!BMQ[k])qh++;
 var el=$("bmCols"),sm=el&&el.querySelector("summary");if(sm)sm.textContent=(n+qh)?"Fields: "+n+" hidden"+(qh?" \u00b7 "+qh+" quarter"+(qh>1?"s":"")+" hidden":""):"Fields: all shown";
}
function bmColUi(){
 var el=$("bmCols");if(!el)return;
 var d=el.querySelector("details"),op=d&&d.open,b0=el.querySelector(".msb"),sc=b0?b0.scrollTop:0;
 var h='<details'+(op?" open":"")+'><summary></summary><div class="msb"><div class="mh">Columns</div>';
 BASE.forEach(function(b,i){h+='<label><input type="checkbox" data-bc="c'+i+'"'+(BMC.c[i]?"":" checked")+'> '+esc(b)+'</label>'});
 h+='<label><input type="checkbox" data-bc="t"'+(BMC.t?"":" checked")+'> Total Balance</label><div class="mh">Sub-columns (every quarter)</div>';
 SUB.forEach(function(s,j){h+='<label><input type="checkbox" data-bc="s'+j+'"'+(BMC.s[j]?"":" checked")+'> '+esc(s)+'</label>'});
 h+='<div class="mh">Quarters</div>';
 Q.forEach(function(q,k){h+='<label><input type="checkbox" data-bq="'+k+'"'+(BMQ[k]?" checked":"")+'> '+q+' Quarter</label>'});
 el.innerHTML=h+'</div></details>';
 var nb=el.querySelector(".msb");if(nb)nb.scrollTop=sc;
 bmColSum();
}
buildBMHead();
var LCm=null,LCt=null,LCn=-1;
function lineCalc(it){
 if(LCt!==txs||LCn!==txs.length){LCm={};var Z=function(id){return LCm[id]||(LCm[id]={r:[0,0,0,0],t:[0,0,0,0],f:[0,0,0,0],cr:[0,0,0,0],ct:[0,0,0,0],cf:[0,0,0,0]})};txs.forEach(function(x){var c=isCan(x);if(x.type!=="aug"){(c?Z(x.from).cr:Z(x.from).r)[x.fq]+=x.amt}else{(c?Z(x.from).ct:Z(x.from).t)[x.fq]+=x.amt;(c?Z(x.to).cf:Z(x.to).f)[x.tq]+=x.amt}});LCt=txs;LCn=txs.length}
 var a=LCm[it.id]||{r:[0,0,0,0],t:[0,0,0,0],f:[0,0,0,0],cr:[0,0,0,0],ct:[0,0,0,0],cf:[0,0,0,0]},b=[],bal=[],k;
 for(k=0;k<4;k++){b[k]=it.q[k]*it.price;bal[k]=b[k]-a.r[k]-a.t[k]+a.f[k]}
 return{b:b,r:a.r,t:a.t,f:a.f,bal:bal,cr:a.cr,ct:a.ct,cf:a.cf};
}
var lineLabel=function(it){return it?it.act+" – "+it.obj+" ("+it.acct+") – "+it.aip+" – "+it.desc:"(deleted item)"};
var BMQ=[1,1,1,1];try{var _bq=JSON.parse(localStorage.getItem("wfp_bm_q")||"null");if(_bq&&_bq.length===4)BMQ=_bq}catch(e){}
function bmQApply(){var t=document.querySelector("table.bm"),fq=(typeof FS!=="undefined"&&FS&&FS.bm&&FS.bm.q)||[];for(var k=0;k<4;k++){t.classList.toggle("hq"+k,!BMQ[k]);t.classList.toggle("fq"+k,fq.length>0&&fq.indexOf(String(k))<0)}}
$("bmHead").addEventListener("click",function(e){var b=e.target.closest("[data-qh]");if(!b)return;var k=+b.dataset.qh;BMQ[k]=BMQ[k]?0:1;try{localStorage.setItem("wfp_bm_q",JSON.stringify(BMQ))}catch(x){}bmQApply();bmColUi()});
bmQApply();bmColApply();bmColUi();
$("bmCols").addEventListener("change",function(e){
 var i=e.target;
 if(i.dataset.bq!==undefined){var k=+i.dataset.bq;BMQ[k]=i.checked?1:0;try{localStorage.setItem("wfp_bm_q",JSON.stringify(BMQ))}catch(x){}bmQApply();bmColSum();return}
 var key=i.dataset.bc;if(!key)return;var v=i.checked?0:1;
 if(key==="t")BMC.t=v;
 else if(key.charAt(0)==="c")BMC.c[+key.slice(1)]=v;
 else{var j=+key.slice(1);if(v&&bmVisSub()<=1){i.checked=true;alert("Keep at least one of the quarter sub-columns visible.");return}BMC.s[j]=v}
 bmColSave();buildBMHead();bmColApply();renderBM();bmColSum();
});
$("bmColsAll").onclick=function(){BMC={c:[],t:0,s:[]};BMQ=[1,1,1,1];bmColSave();try{localStorage.setItem("wfp_bm_q",JSON.stringify(BMQ))}catch(x){}buildBMHead();bmColApply();bmQApply();renderBM();bmColUi()};
var cellx=function(v,cls,red){return"<td class='n"+(cls?" "+cls:"")+"'"+(red?" style='color:var(--warn);font-weight:700' title='This item has a cancelled transaction in this quarter (not deducted from the balance)'":"")+">"+(v?money(v):"")+"</td>"};
var cell=function(v,cls){return"<td class='n"+(cls?" "+cls:"")+"'>"+(v?money(v):"")+"</td>"};
function bmQOk(x){var q=FS.bm.q;return!q.length||q.some(function(k){k=+k;return x.fq===k||(x.type==="aug"&&x.tq===k)})}
function renderBM(){
 bmQApply();
 var list=fi("bm"),h="",T=[],i,qsel=qsOf(FS.bm.q);var TC=[];for(i=0;i<24;i++){T[i]=0;TC[i]=0}var tb=0;
 if(!list.length){$("bmBody").innerHTML='<tr><td class="empty" colspan="40">'+(yi().length?"No budget lines match the selected filters.":"No budget lines for "+year+". Add items in Office Budget first.")+'</td></tr>';$("bmFoot").innerHTML=""}
 else{
  list.forEach(function(it){
   var c=lineCalc(it),t=tot(it),sum=0;
   h+="<tr><td class='bc0'>"+esc(progOf(it))+"</td><td class='bc1'>"+esc(it.aip)+"</td><td class='bc2'>"+esc(it.act)+"</td><td class='bc3'>"+esc(it.desc)+"</td><td class='bc4'>"+esc(it.obj)+"</td><td class='bc5' style='white-space:nowrap'>"+esc(it.acct)+"</td><td class='bc6'>"+esc(it.stock)+"</td><td class='c bc7'>"+esc(it.unit)+"</td><td class='n bc8'>"+money(it.price)+"</td><td class='n bc9'>"+qty(t)+"</td><td class='n bc10'>"+money(t*it.price)+"</td><td class='bc11'>"+esc(it.mode)+"</td><td class='bc12'>"+remHtml(it)+"</td>";
      for(var k=0;k<4;k++){
    var rCell=cellx(c.r[k],"bq"+k+" bs2",c.cr[k]),tCell=cellx(c.t[k],"bq"+k+" bs3",c.ct[k]),fCell=cellx(c.f[k],"bq"+k+" bs4",c.cf[k]);
    if(c.r[k]||c.cr[k])rCell=rCell.replace("<td","<td data-bmtip='r|"+it.id+"|"+k+"'");
    if(c.t[k]||c.ct[k])tCell=tCell.replace("<td","<td data-bmtip='t|"+it.id+"|"+k+"'");
    if(c.f[k]||c.cf[k])fCell=fCell.replace("<td","<td data-bmtip='f|"+it.id+"|"+k+"'");
    h+="<td class='n bq"+k+" bs0 qtyc'>"+(it.q[k]?qty(it.q[k]):"")+"</td>"+cellx(c.b[k],"bq"+k+" bs1",c.cr[k]||c.ct[k]||c.cf[k])+rCell+tCell+fCell+"<td class='n bal bs5 bq"+k+(c.bal[k]<-0.005?" neg":"")+"'>"+((c.b[k]||c.bal[k])?money(c.bal[k]):"")+"</td><td class='bqs bqs"+k+"'></td>";
    T[k*6]+=it.q[k];T[k*6+1]+=c.b[k];T[k*6+2]+=c.r[k];T[k*6+3]+=c.t[k];T[k*6+4]+=c.f[k];T[k*6+5]+=c.bal[k];TC[k*6+2]+=c.cr[k];TC[k*6+3]+=c.ct[k];TC[k*6+4]+=c.cf[k];if(qsel.indexOf(k)>=0)sum+=c.bal[k];
   }
   tb+=sum;h+="<td class='n bal bct"+(sum<-0.005?" neg":"")+"'>"+money(sum)+"</td></tr>";
  });
  $("bmBody").innerHTML=h;
        if(!$("bmBody")._tipBound){
   $("bmBody")._tipBound=1;
   $("bmBody").addEventListener("mouseover",function(e){
    var td=e.target.closest("[data-bmtip]");if(!td)return;
    var p=td.dataset.bmtip.split("|"),it=byId(p[1]),k=+p[2];if(!it)return;
    bmTip.show(td,bmTipHTML(it,k,p[0]));
   });
   $("bmBody").addEventListener("click",function(e){
    var td=e.target.closest("[data-bmtip]");if(!td||e.target.closest("button,a,input,select,textarea"))return;
    var p=td.dataset.bmtip.split("|"),it=byId(p[1]),k=+p[2];if(!it)return;
    e._tipPin=1;bmTip.pin(td,bmTipHTML(it,k,p[0]));
   });
   $("bmBody").addEventListener("mouseout",function(e){
    var td=e.target.closest("[data-bmtip]");if(!td)return;
    if(e.relatedTarget&&td.contains(e.relatedTarget))return;
    bmTip.arm();
   });
   var _bmWrap=document.querySelector("table.bm");if(_bmWrap&&_bmWrap.closest(".wrap"))_bmWrap.closest(".wrap").addEventListener("scroll",bmTipHide,{passive:true});
  }
  var _nb=bmVisBase();$("bmFoot").innerHTML="<tr>"+(_nb?"<td colspan='"+_nb+"' style='text-align:right'>TOTAL</td>":"")+T.slice(0,24).map(function(v,i){var j=i%6;return"<td class='n bq"+Math.floor(i/6)+" bs"+j+"'>"+(j<1?qty(v):money(v))+"</td>"+(j===5?"<td class='bqs bqs"+Math.floor(i/6)+"'></td>":"")}).join("")+"<td class='n bct'>"+money(tb)+"</td></tr>";
 }
 // transaction log
 var lg="";
 txs.forEach(function(x){
  var s=byId(x.from);if(!s||+s.year!==year)return;if(list.indexOf(s)<0&&list.indexOf(byId(x.to))<0)return;if(!bmQOk(x))return;if(!lgOk(x,s))return;var _t=(FS.bm.text||"").toLowerCase();if(_t&&txTxt(x).indexOf(_t)<0&&lineTxt(s).indexOf(_t)<0&&(!x.to||!byId(x.to)||lineTxt(byId(x.to)).indexOf(_t)<0))return;
  lg+="<tr><td>"+esc(x.date||"")+"</td><td>"+(isCan(x)?"<b style='color:var(--warn)'>Cancelled</b>":(x.type==="rel"?"Release":"Augmentation"))+"</td><td>"+esc(lineLabel(s))+" ("+Q[x.fq]+" Quarter)</td><td>"+
   (x.to?esc(lineLabel(byId(x.to)))+" ("+Q[x.tq]+" Quarter)":"")+"</td><td class='n'"+(isCan(x)?" style='color:var(--warn);font-weight:700'":"")+">"+(x.qty?x.qty:"")+"</td><td class='n'"+(isCan(x)?" style='color:var(--warn);font-weight:700'":"")+">"+money(x.amt)+"</td><td>"+esc(x.note||"")+"</td><td class='act'><button data-e='"+x.id+"'>Edit</button> <button data-h='"+x.id+"'>History</button> <button class='d' data-t='"+x.id+"'>Delete</button></td></tr>";
 });
 (function(){var n=$("lgDashNote"),f=FS.bm,on=[].concat(f.aip,f.act,f.obj,f.mode,qtxt(f.q),f.text?["search: "+f.text]:[]);if(!n){n=document.createElement("div");n.id="lgDashNote";n.className="fsum noprint";n.style.margin="0 0 8px";var w=$("lgBody").closest(".wrap");w.parentNode.insertBefore(n,w)}n.textContent=on.length?"Also filtered by the Budget Monitoring dashboard: "+on.join(" › "):""})();
 $("lgBody").innerHTML=lg||'<tr><td class="empty" colspan="8">No releases or augmentations recorded for '+year+'.</td></tr>';
}
var TF={aip:[],act:[],type:[],q:[],rem:[],stat:[]},txEdit=null;
function isCan(x){if(x.type==="can")return true;if(x.v===2)return false;return x.status?x.status==="Cancelled":/cancel/i.test(x.note||"")}
function lgOn(){return TF.act.length||TF.type.length||TF.q.length||TF.rem.length||TF.stat.length}
function lgOk(x,s){var d=byId(x.to);
 if(TF.type.length&&TF.type.indexOf(isCan(x)?"can":x.type)<0)return false;

 if(TF.aip.length&&!(TF.aip.indexOf(s.aip)>=0||(d&&TF.aip.indexOf(d.aip)>=0)))return false;
 if(TF.act.length&&!(TF.act.indexOf(s.act)>=0||(x.type==="aug"&&d&&TF.act.indexOf(d.act)>=0)))return false;
 if(TF.rem.length){var n=(x.note||"").trim().toLowerCase();if(!TF.rem.some(function(r){return r==="__none__"?n==="":n===r.toLowerCase()}))return false}
 if(TF.q.length&&!TF.q.some(function(k){k=+k;return x.fq===k||(x.type==="aug"&&x.tq===k)}))return false;
 return true}
function fillLgFilt(){
 var ap=uniq(yi().map(function(i){return i.aip})),a=uniq(yi().map(function(i){return i.act})),f=$("lgFilt"),g=function(k){return f.querySelector('[data-lf="'+k+'"]')};
 TF.act=[];TF.aip=[];TF.q=[];
 var seen={},rm=[];txs.forEach(function(x){var n=(x.note||"").trim(),k=n.toLowerCase();if(n&&!seen[k]){seen[k]=1;rm.push(n)}});rm.sort(function(x,y){return x.localeCompare(y)});
 TF.rem=TF.rem.filter(function(r){return r==="__none__"||seen[r.toLowerCase()]});
 msFill(g("type"),[{v:"rel",t:"Release"},{v:"aug",t:"Augmentation"},{v:"can",t:"Cancelled"}],TF.type,"All transactions");
 msFill(g("rem"),[{v:"__none__",t:"(No remarks)"}].concat(L1(rm)),TF.rem,"All remarks");
}
$("lgFilt").addEventListener("change",function(e){var b=e.target.closest(".ms");if(!b||!b.dataset.lf)return;TF[b.dataset.lf]=msVal(b);msNow(b);later(function(){fillLgFilt();renderBM()})});
$("lgFilt").addEventListener("click",function(e){var mc=msClear(e);if(mc){TF[mc.dataset.lf]=[];fillLgFilt();renderBM();return}if(e.target.dataset.lclr){TF={aip:[],act:[],type:[],q:[],rem:[],stat:[]};fillLgFilt();renderBM()}});
function txShow(on,np){$("txBody").classList.toggle("hidden",!on);$("txToggle").textContent=on?"Hide form":"Show form";if(!np)try{localStorage.setItem("wfp_tx_hidden",on?"0":"1")}catch(e){}}
$("txToggle").onclick=function(){txShow($("txBody").classList.contains("hidden"))};
try{if(localStorage.getItem("wfp_tx_hidden")==="1")txShow(false,1)}catch(e){}
function txReset(){txEdit=null;$("btnTx").textContent="Add transaction";$("btnTxCancel").classList.add("hidden");$("tQty").value="";$("tAmt").value="";$("tNote").value="";$("terr").textContent="";renderMulti()}
function txLoad(x){txShow(true,1);
 var s=byId(x.from),d=byId(x.to);if(!s)return;
 $("tType").value=isCan(x)?"can":x.type;typeUi();
 setSide("f",s);if(d)setSide("t",d);
 $("tFq").value=x.fq;$("tTq").value=x.tq||0;$("tQty").value=x.qty||Math.round(x.amt/s.price*10000)/10000;$("tDate").value=x.date||"";$("tNote").value=x.note||"";
 txEdit=x.id;$("btnTx").textContent="Save changes";$("btnTxCancel").classList.remove("hidden");$("terr").textContent="";renderMulti();info();
 $("btnTx").scrollIntoView({behavior:"smooth",block:"center"});
}
$("lgBody").addEventListener("click",function(e){var b=e.target.closest("button");if(b&&b.dataset.e){var x=txs.filter(function(t){return t.id===b.dataset.e})[0];if(x)txLoad(x)}if(b&&b.dataset.h){var y=txs.filter(function(t){return t.id===b.dataset.h})[0];if(y)showHist(y,(isCan(y)?"Cancelled":(y.type==="rel"?"Release":"Augmentation"))+" \u2013 "+(y.date||"")+" \u2013 "+lineLabel(byId(y.from)))}});
$("btnTxCancel").onclick=txReset;
$("lgBody").addEventListener("click",function(e){
 var b=e.target.closest("button");if(!b||!b.dataset.t)return;
 if(confirm("Delete this transaction? The balances will be restored.")){if(txEdit===b.dataset.t)txReset();txs=txs.filter(function(x){return x.id!==b.dataset.t});save(TXK,txs);renderAll();info()}
});

/* transaction form */
function fillTx(){
 fillLgFilt();
 var P=wfpPairs(true);
 ["f","t"].forEach(function(p){
  var L=$(p==="f"?"tFrom":"tTo"),AP=$(p+"Aip"),A=$(p+"Act"),O=$(p+"Obj"),it=byId(L.value),aip=AP.value,act=A.value,obj=O.value;
  if(it&&!act){aip=it.aip;act=it.act;obj=it.obj}
  var aips=uniq(P.map(function(x){return x.aip}));if(aips.indexOf(aip)<0)aip="";
  var acts=uniq(P.filter(function(x){return!aip||x.aip===aip}).map(function(x){return x.act}));if(acts.indexOf(act)<0){act="";obj=""}
  if(!aip&&act){var m=uniq(P.filter(function(x){return x.act===act}).map(function(x){return x.aip}));if(m.length===1)aip=m[0]}
  if(aip&&!act&&acts.length===1)act=acts[0];
  AP.innerHTML=opts(aips,aip,"Select AIP code\u2026");
  A.innerHTML=actSel(P,acts,act,aip);
  var inL=function(i){return i.act===act&&(!aip||i.aip===aip)};
  var objs=uniq(yi().filter(inL).map(function(i){return i.obj})).sort(byObj);if(objs.indexOf(obj)<0)obj="";
  O.innerHTML=opts(objs,obj,"Select object of expenditure\u2026");$(p+"Acct").value=obj?codeOf(obj):"";
  var lines=yi().filter(function(i){return inL(i)&&i.obj===obj}),prev=L.value;
  L.innerHTML=lines.length?lines.map(function(i){return'<option value="'+i.id+'">'+esc(i.aip+" \u2013 "+i.desc+" (\u20b1"+money(i.price)+")")+'</option>'}).join(""):'<option value="">'+((act&&obj)?"No itemized budget line yet \u2013 add it in Office Budget first":"Select the AIP code, activity and object first")+'</option>';
  if(prev&&lines.some(function(i){return i.id===prev}))L.value=prev;
 });
 renderMulti();info();
}
function actSel(P,acts,sel,aip){
 var h='<option value="">Select activity\u2026</option>';
 acts.forEach(function(a){var t=a;if(!aip){var m=uniq(P.filter(function(x){return x.act===a}).map(function(x){return x.aip}));if(m.length)t=a+" ("+m.join(", ")+")"}h+='<option value="'+esc(a)+'"'+(a===sel?" selected":"")+'>'+esc(t)+'</option>'});
 return h;
}
function setSide(p,it){
 var L=$(p==="f"?"tFrom":"tTo");
 $(p+"Aip").value="";$(p+"Act").value="";$(p+"Obj").value="";L.value="";fillTx();
 $(p+"Aip").value=it.aip;fillTx();$(p+"Act").value=it.act;fillTx();$(p+"Obj").value=it.obj;fillTx();L.value=it.id;
}
["f","t"].forEach(function(p){
 var L=function(){return $(p==="f"?"tFrom":"tTo")};
 $(p+"Aip").onchange=function(){$(p+"Act").value="";$(p+"Obj").value="";L().value="";fillTx()};
 $(p+"Act").onchange=function(){$(p+"Obj").value="";if(!$(p+"Act").value)L().value="";fillTx()};
 $(p+"Obj").onchange=fillTx;
});
function info(){
 var it=byId($("tFrom").value),q=+$("tFq").value,bal=it?lineCalc(it).bal[q]:0;
 $("tInfo").textContent=it?"Unit price: "+money(it.price)+" — available in "+Q[q]+" Quarter: "+money(bal)+" (about "+(Math.floor(bal/it.price*100)/100)+" "+(it.unit||"units")+")":"";
 txAmt();
 var aug=$("tType").value==="aug",l1=objTotTxt($("fAct").value,$("fObj").value,(aug?"Augmented from \u2013 ":"")+"Total estimated budget \u2013 "),l2=aug?objTotTxt($("tAct").value,$("tObj").value,"Augmented to \u2013 Total estimated budget \u2013 "):"";
 $("tObjTot").innerHTML=(l1?"<div>"+esc(l1)+"</div>":"")+(l2?"<div>"+esc(l2)+"</div>":"");
}

function txAmt(){if(multiOn()){$("tInfo").textContent="";return}var it=byId($("tFrom").value),q=parseFloat($("tQty").value)||0;$("tAmt").value=(it&&q>0)?money(Math.round(q*it.price*100)/100):""}
$("tQty").addEventListener("input",info);
var TXQ={};
function multiOn(){return !txEdit&&$("tType").value!=="aug"}
function txOk(m){var o=$("tOk");o.textContent="\u2714 "+m;clearTimeout(txOk._t);txOk._t=setTimeout(function(){o.textContent=""},9000)}
function multiLines(){var aip=$("fAip").value,act=$("fAct").value,obj=$("fObj").value;if(!act||!obj)return[];return yi().filter(function(i){return i.act===act&&(!aip||i.aip===aip)&&i.obj===obj})}
function multiTot(){var t=0,n=0;[].forEach.call($("txMulti").querySelectorAll("input[data-id]"),function(i){var it=byId(i.dataset.id),q=parseFloat(i.value)||0;var c=i.closest("tr").querySelector(".am");var a=(it&&q>0)?Math.round(q*it.price*100)/100:0;c.textContent=a?money(a):"";if(a>0){t+=a;n++}});var f=$("txMulti").querySelector("tfoot td.tt");if(f)f.textContent=n?n+" item"+(n>1?"s":"")+" \u2013 \u20b1"+money(t):""}
function renderMulti(){
 var box=$("txMulti"),on=multiOn();
 [$("tFrom"),$("tQty"),$("tAmt")].forEach(function(el){el.parentNode.classList.toggle("hidden",on)});
 if(!on){box.classList.add("hidden");box.innerHTML="";return}
 box.classList.remove("hidden");
 var lines=multiLines(),fq=+$("tFq").value;
 if(!$("fAct").value||!$("fObj").value){box.innerHTML='<div class="fsum">Select the activity and the object of expenditure \u2013 every item under it will be listed here so you can enter all quantities at once.</div>';return}
 if(!lines.length){box.innerHTML='<div class="fsum">No itemized budget line yet \u2013 add it in Office Budget first.</div>';return}
 box.innerHTML='<div class="fsum" style="margin-bottom:6px">All items under <b>'+esc($("fObj").value)+'</b> \u2013 enter the quantity for each item you are releasing in the '+Q[fq]+' Quarter (leave blank to skip).</div><div class="wrap" style="overflow-x:auto"><table><thead><tr><th>AIP Code</th><th>Item (budget line)</th><th>Unit</th><th class="n">Unit price</th><th class="n">Available ('+Q[fq]+' Qtr)</th><th class="n">Quantity</th><th class="n">Amount</th></tr></thead><tbody>'+
 lines.map(function(i){var b=lineCalc(i).bal[fq],dis=b<=0.005;return'<tr><td>'+esc(i.aip)+'</td><td>'+esc(i.desc)+'</td><td>'+esc(i.unit||"")+'</td><td class="n">'+money(i.price)+'</td><td class="n">'+money(b)+' ('+(Math.floor(b/i.price*100)/100)+')</td><td class="n"><input type="number" min="0" step="any" data-id="'+i.id+'" value="'+(TXQ[i.id]||"")+'"'+(dis?' disabled title="No balance in this quarter"':'')+'></td><td class="n am"></td></tr>'}).join("")+
 '</tbody><tfoot><tr><td colspan="6">Total of this release</td><td class="n tt"></td></tr></tfoot></table></div>';
 multiTot();
}
$("txMulti").addEventListener("input",function(e){var i=e.target.closest("input[data-id]");if(!i)return;TXQ[i.dataset.id]=i.value;multiTot()});
$("txBody").addEventListener("input",function(){$("tOk").textContent=""});
$("txBody").addEventListener("change",function(){$("tOk").textContent=""});
function saveMulti(){
 var e=$("terr"),type=$("tType").value,fq=+$("tFq").value,tq=+$("tTq").value,rows=[],bad=[];
 [].forEach.call($("txMulti").querySelectorAll("input[data-id]"),function(i){var q=parseFloat(i.value)||0;if(q<=0)return;var it=byId(i.dataset.id);if(!it)return;var amt=Math.round(q*it.price*100)/100,av=lineCalc(it).bal[fq];if(type!=="can"&&amt>av+0.005)bad.push(it.desc+" (\u20b1"+money(amt)+" is more than \u20b1"+money(av)+")");rows.push({it:it,q:q,amt:amt})});
 if(!rows.length){e.textContent=$("fObj").value?"Enter a quantity for at least one item.":"Select the Activity and Object of Expenditure, then enter the quantities.";return}
 if(bad.length){e.textContent="More than the "+Q[fq]+" Quarter balance: "+bad.join("; ");return}
 var d=$("tDate").value,note=$("tNote").value.trim(),tot=0;
 rows.forEach(function(r){tot+=r.amt;txs.push({id:uid(),type:type,from:r.it.id,fq:fq,to:"",tq:tq,qty:r.q,amt:r.amt,date:d,note:note,v:2,created:nowIso()})});
 save(TXK,txs);TXQ={};txReset();renderAll();info();
 txOk((type==="can"?"Cancelled transaction":"Release")+" recorded: "+rows.length+" item"+(rows.length>1?"s":"")+", total \u20b1"+money(tot)+".");
}
function typeUi(){
 var aug=$("tType").value==="aug";
 [].forEach.call(document.querySelectorAll(".augonly"),function(el){el.classList.toggle("hidden",!aug)});
 var pre=aug?"Augmented from – ":"";$("lFaip").textContent=pre+"AIP Code";$("lFa").textContent=pre+"Activities";$("lFo").textContent=pre+"Object of Expenditure";$("lFc").textContent=pre+"Account Code";$("lFrom").textContent=pre+"Item (budget line)";$("lFq").textContent=aug?"Augmented from quarter":($("tType").value==="can"?"Quarter":"Quarter of release");
}
$("tType").onchange=function(){typeUi();renderMulti();info()};$("tFrom").onchange=info;$("tFq").onchange=function(){renderMulti();info()};
$("tDate").value=new Date().toISOString().slice(0,10);
$("btnTx").onclick=function(){
 if(multiOn()){saveMulti();return}
 var type=$("tType").value,from=$("tFrom").value,fq=+$("tFq").value,to=$("tTo").value,tq=+$("tTq").value,qty=parseFloat($("tQty").value)||0,e=$("terr"),src=byId(from),amt=src?Math.round(qty*src.price*100)/100:0;
 if(!src){e.textContent="Select the Activity, Object of Expenditure and the item.";return}
 if(!(amt>0)){e.textContent="Enter a quantity greater than zero.";return}
 var keep=txs;if(txEdit)txs=txs.filter(function(t){return t.id!==txEdit});var av=lineCalc(src).bal[fq];txs=keep;
 if(type!=="can"&&amt>av+0.005){e.textContent="The amount of "+money(amt)+" ("+qty+" × "+money(src.price)+") is more than the "+Q[fq]+" Quarter balance of "+money(av)+".";return}
 if(type==="aug"){
  if(!byId(to)){e.textContent="Select the Activity, Object of Expenditure and item it is augmented to.";return}
  if(to===from&&tq===fq){e.textContent="Choose a different budget line or quarter to augment to.";return}
 }
 var rec={id:txEdit||uid(),type:type,from:from,fq:fq,to:type==="aug"?to:"",tq:tq,qty:qty,amt:amt,date:$("tDate").value,note:$("tNote").value.trim(),v:2};
 if(txEdit){var _o=txs.filter(function(t){return t.id===txEdit})[0]||{},_w=askWhy("transaction");if(_w===null)return;rec.created=_o.created;rec.hist=(_o.hist||[]).slice();rec.edited=_o.edited;histAdd(rec,_w);txs=txs.map(function(t){return t.id===txEdit?rec:t})}else{rec.created=nowIso();txs.push(rec)}
 var _ed=!!txEdit;save(TXK,txs);txReset();renderAll();info();txOk(_ed?"Transaction updated.":"Transaction recorded.");
};

/* ---------- report details ---------- */
var mm={mOffice:"office",mBy:"by",mApp:"app"};
function paintMeta(){
 ["ob","bm","wf"].forEach(function(p){
  $(p+"Title").textContent=({ob:"OFFICE BUDGET ",bm:"BUDGET MONITORING ",wf:"WORK FINANCIAL PLAN "})[p]+year;
  $(p+"Office").textContent=meta.office||"";$(p+"Year").textContent="Fiscal Year "+year;
 });
 [].forEach.call(document.querySelectorAll(".sBy"),function(e){e.textContent="Prepared by: "+(meta.by||"")});
 [].forEach.call(document.querySelectorAll(".sApp"),function(e){e.textContent="Approved by: "+(meta.app||"")});
}
Object.keys(mm).forEach(function(id){
 $(id).value=meta[mm[id]]||"";
 $(id).addEventListener("input",function(){meta[mm[id]]=$(id).value;save(META,meta);paintMeta()});
});

/* ---------- Excel import / template / export of items ---------- */
var IH=["Year","AIP Code","Activities","Description","Object of Expenditure","Stock No.","Unit","Unit Price","Mode of Procurement","1st Quarter Qty","2nd Quarter Qty","3rd Quarter Qty","4th Quarter Qty","Remarks","Object Remarks"];
function needX(){if(typeof XLSX==="undefined"){alert("The Excel library could not load. Check your internet connection and refresh the page.");return false}return true}
function nk(h){return String(h).toLowerCase().replace(/[^a-z0-9]/g,"")}
function nm(v){return parseFloat(String(v).replace(/[₱,\s]/g,""))}
$("obTpl").onclick=function(){
 if(!needX())return;
 var wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet([IH]);ws["!cols"]=IH.map(function(h){return{wch:Math.max(14,h.length+2)}});ws["!cols"][2]={wch:40};ws["!cols"][3]={wch:40};ws["!cols"][4]={wch:36};
 XLSX.utils.book_append_sheet(wb,ws,"Items");
 var ins=[["HOW TO USE THIS TEMPLATE"],[""],["1. Type your items in the 'Items' sheet, one item per row, under the headings. Do not rename or delete the headings."],["2. Required: AIP Code, Activities, Description, Object of Expenditure, Unit Price (greater than 0) and a quantity in at least one quarter."],["3. Object of Expenditure must be spelled exactly as in the 'Lists' sheet (capital letters do not matter)."],["4. Mode of Procurement: Procurement or Non-Procurement (or leave blank). Stock No.: type N/A if none."],["5. Year is optional. If blank, the year currently selected in the app is used."],["6. Save the file, then in the app click 'Import from Excel'. Rows with problems are listed and skipped; rows you already imported are not duplicated."],[""],["EXAMPLE ROWS (do not copy the Account Code; it is filled in automatically)"],IH,
  [2026,"1000-001-1-001","Conduct of tourism awareness seminar","Diesel fuel",allObj()[0]?allObj()[0][1]:"","N/A","liter",65.5,"Non-Procurement",100,100,50,50,"Needed for the seminar"],
  [2026,"1000-001-1-001","Conduct of tourism awareness seminar","Bond paper, A4",allObj()[0]?allObj()[0][1]:"","N/A","ream",250,"Procurement",10,0,5,0,""]];
 var wi=XLSX.utils.aoa_to_sheet(ins);wi["!cols"]=[{wch:110}];XLSX.utils.book_append_sheet(wb,wi,"Instructions");
 var L=[["Object of Expenditure","Account Code","","Mode of Procurement"]];allObj().forEach(function(o,i){L.push([o[1],o[0],"",i<2?MODES[i]:""])});
 var wl=XLSX.utils.aoa_to_sheet(L);wl["!cols"]=[{wch:50},{wch:18},{wch:4},{wch:24}];XLSX.utils.book_append_sheet(wb,wl,"Lists");
 XLSX.writeFile(wb,"office-budget-import-template.xlsx");
};
$("obExp").onclick=function(){
 if(!needX())return;if(!items.length){alert("There are no items to export yet.");return}
 var rows=[IH].concat(items.slice().sort(function(a,b){return a.year-b.year}).map(function(i){return[i.year,i.aip,i.act,i.desc,i.obj,i.stock,i.unit,i.price,i.mode,i.q[0],i.q[1],i.q[2],i.q[3],i.remarks||"",i.objRem||""]}));
 var ws=XLSX.utils.aoa_to_sheet(rows);ws["!cols"]=IH.map(function(h){return{wch:Math.max(14,h.length+2)}});ws["!cols"][2]={wch:40};ws["!cols"][3]={wch:40};ws["!cols"][4]={wch:36};
 var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Items");XLSX.writeFile(wb,"office-budget-items-"+new Date().toISOString().slice(0,10)+".xlsx");
};
$("obImp").onclick=function(){$("obFile").value="";$("obFile").click()};
$("obFile").onchange=function(){
 var f=this.files[0];if(!f||!needX())return;var r=new FileReader();
 r.onload=function(){
  var wb;try{wb=XLSX.read(r.result,{type:"array"})}catch(e){alert("That file could not be read as an Excel file.");return}
  var ws=wb.Sheets["Items"]||wb.Sheets[wb.SheetNames[0]],rows=XLSX.utils.sheet_to_json(ws,{defval:""}),good=[],bad=[],dup=0,seen={};
  items.forEach(function(i){seen[[i.year,i.aip,i.desc,i.obj,i.price,i.q.join("|")].join("~").toLowerCase()]=1});
  rows.forEach(function(row,n){
   var g={};Object.keys(row).forEach(function(k){g[nk(k)]=row[k]});
   var pick=function(){for(var i=0;i<arguments.length;i++)if(g[arguments[i]]!==undefined)return g[arguments[i]];return""};
   var aip=String(pick("aipcode","aip")).trim(),act=String(pick("activities","activity")).trim(),desc=String(pick("description")).trim(),on=String(pick("objectofexpenditure","object")).trim();
   var pr=nm(pick("unitprice","price")),md=String(pick("modeofprocurement","mode")).trim(),yr=parseInt(pick("year"),10);
   var q=[1,2,3,4].map(function(k){var v=pick(["1st","2nd","3rd","4th"][k-1]+"quarterqty",["1st","2nd","3rd","4th"][k-1]+"quarter","q"+k);return v===""?0:nm(v)});
   if(!aip&&!act&&!desc&&!on&&!(pr>0)&&!q.some(function(x){return x>0}))return;
   var er=[],hit=allObj().filter(function(o){return o[1].toLowerCase()===on.toLowerCase()})[0];
   if(!aip)er.push("AIP Code missing");if(!act)er.push("Activities missing");if(!desc)er.push("Description missing");
   if(!on)er.push("Object of Expenditure missing");else if(!hit)er.push("Object of Expenditure not in the list: "+on);
   if(!(pr>0))er.push("Unit Price must be greater than 0");
   if(q.some(function(x){return isNaN(x)||x<0}))er.push("Quarter quantity is not a number");else if(!q.some(function(x){return x>0}))er.push("No quantity in any quarter");
   var mo="";if(md){mo=MODES.filter(function(m){return m.toLowerCase()===md.toLowerCase()})[0]||"";if(!mo)er.push("Mode must be Procurement or Non-Procurement")}
   if(er.length){bad.push("Row "+(n+2)+": "+er.join("; "));return}
   var it={id:uid(),year:(yr>=2000&&yr<=2100)?yr:year,aip:aip,act:act,desc:desc,obj:hit[1],acct:hit[0],stock:String(pick("stockno","stock")).trim(),unit:String(pick("unit")).trim(),price:pr,mode:mo,remarks:String(pick("remarks","remark")).trim(),objRem:String(pick("objectremarks","objremarks")).trim(),q:q,created:nowIso()};
   var key=[it.year,it.aip,it.desc,it.obj,it.price,it.q.join("|")].join("~").toLowerCase();
   if(seen[key]){dup++;return}seen[key]=1;good.push(it);
  });
  if(!good.length&&!bad.length){alert(dup?"All "+dup+" rows are already in the app.":"No rows found. Use the template and type your items under the headings.");return}
  var nw=good.filter(function(it){return!alloc.some(function(r){return+r.year===it.year&&r.act===it.act})}).length;
  var msg=good.length+" item(s) ready to import."+(nw?"\n"+nw+" of them use an Activity that is not in the Work Financial Plan for that year (add it there so it shows in the dropdowns).":"")+(dup?"\n"+dup+" duplicate row(s) will be skipped.":"")+(bad.length?"\n\n"+bad.length+" row(s) have problems and will be SKIPPED:\n"+bad.slice(0,12).join("\n")+(bad.length>12?"\n…and "+(bad.length-12)+" more":""):"");
  if(!good.length){alert(msg);return}
  if(!confirm(msg+"\n\nImport now?"))return;
  var cmis=0;
  good.forEach(function(it){var c=catByDesc(it.desc,it.year);if(!c){c={id:uid(),year:it.year,desc:it.desc,stock:it.stock,unit:it.unit,price:it.price,created:nowIso()};catalog.push(c)}else if(c.price!==it.price)cmis++;
   it.cid=c.id;it.desc=c.desc;it.stock=c.stock||"";it.unit=c.unit||"";it.price=c.price;items.push(it);if(years.indexOf(it.year)<0)years.push(it.year)});
  save(CATK,catalog);save(YK,years);save(KEY,items);fillYear();renderAll();refreshLists();
  alert("Imported "+good.length+" item(s)."+(cmis?"\n"+cmis+" row(s) use the Unit Price already in your Items list instead of the price in the file.":"")+(good.some(function(i){return i.year!==year})?"\nSome items belong to other years. Switch the Year selector to see them.":""));
 };
 r.readAsArrayBuffer(f);
};

/* ---------- Excel ---------- */
function toXlsx(name,sheets){
 if(typeof XLSX==="undefined"){
  var csv=sheets[0].rows.map(function(r){return r.map(function(c){return'"'+String(c==null?"":c).replace(/"/g,'""')+'"'}).join(",")}).join("\r\n");
  var a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv"}));a.download=name.replace(".xlsx",".csv");a.click();
  alert("The Excel library could not load (no internet), so a CSV file was saved instead. It opens in Excel.");return;
 }
 var wb=XLSX.utils.book_new();
 sheets.forEach(function(s){
  var ws=XLSX.utils.aoa_to_sheet(s.rows);ws["!merges"]=s.merges||[];ws["!cols"]=(s.cols||[]).map(function(w){return{wch:w}});
  for(var r=s.from;r<=s.to;r++){
   (s.money||[]).forEach(function(c){var x=ws[XLSX.utils.encode_cell({r:r,c:c})];if(x)x.z="#,##0.00"});
   (s.qty||[]).forEach(function(c){var x=ws[XLSX.utils.encode_cell({r:r,c:c})];if(x)x.z="#,##0.##"});
  }
  XLSX.utils.book_append_sheet(wb,ws,s.n);
 });
 XLSX.writeFile(wb,name);
}
function headMerges(nBase,lastCol,groups,groupSpan,firstGroupCol,extraCol){
 var m=[],c;
 for(c=0;c<nBase;c++)m.push({s:{r:3,c:c},e:{r:4,c:c}});
 if(extraCol!=null)m.push({s:{r:3,c:extraCol},e:{r:4,c:extraCol}});
 for(var g=0;g<groups;g++)m.push({s:{r:3,c:firstGroupCol+g*groupSpan},e:{r:3,c:firstGroupCol+g*groupSpan+groupSpan-1}});
 m.push({s:{r:0,c:0},e:{r:0,c:lastCol}},{s:{r:1,c:0},e:{r:1,c:lastCol}});
 return m;
}
function baseCells(it,qs){var t=qs?qs.reduce(function(a,k){return a+it.q[k]},0):tot(it);return[progOf(it),it.aip,it.act||"",it.desc,it.obj||"",it.acct||"",it.stock,it.unit,it.price,t,t*it.price,it.mode]}

function obRemXlsx(){
 var R=wfpRemain(FS.ob),qs=R.qs;if(!R.L.length)return[];
 var sm=function(a){return qs.reduce(function(t,k){return t+a[k]},0)};
 var mk=function(label,tot,arr){var r=[label,"","","","","","","","","",tot,""];qs.forEach(function(k){r.push("",arr[k])});r.push("");return r};
 var rem=R.W.map(function(w,k){return w-R.I[k]});
 return[mk("WFP BUDGET (lump-sum)",sm(R.W),R.W),mk("ITEMIZED SO FAR (all items)",sm(R.I),R.I),mk("REMAINING TO ITEMIZE (WFP - itemized; negative = over the WFP)",sm(R.W)-sm(R.I),rem)];
}
$("obXlsx").onclick=function(){
 var list=fi("ob");if(!list.length){alert("There are no items for "+year+" to save yet.");return}
 var qs=qsOf(FS.ob.q),n=qs.length,h1=BASE.slice(0,12),h2=BASE.slice(0,12).map(function(){return""}),k,i;
 qs.forEach(function(j){h1.push(Q[j]+" Quarter","");h2.push("Quantity","Amount")});h1.push("Remarks");h2.push("");
 var rows=[["OFFICE BUDGET "+year+(n<4?" - "+qs.map(function(j){return Q[j]}).join(", ")+" Quarter":"")],[meta.office||""],[],h1,h2],gq=0,gb=0,gqq=[0,0,0,0],ga=[0,0,0,0];
 list.forEach(function(it){
  var r=baseCells(it,qs);gq+=r[9];gb+=r[10];
  qs.forEach(function(j){var a=it.q[j]*it.price;gqq[j]+=it.q[j];ga[j]+=a;r.push(it.q[j],a)});
  r.push(remText(it));rows.push(r);
 });
 var tr=["TOTAL","","","","","","","","",gq,gb,""];qs.forEach(function(j){tr.push(gqq[j],ga[j])});tr.push("");
 var rm=obRemXlsx();rows.push(tr);rm.forEach(function(r){rows.push(r)});rows.push([]);
 rows.push(["Prepared by: "+(meta.by||""),"","","","","","","","","","","","Approved by: "+(meta.app||"")]);
 var cols=[26,14,30,38,34,16,12,8,12,12,16,26],mon=[8,10],qt=[9];
 for(i=0;i<n;i++){cols.push(10,14);qt.push(12+2*i);mon.push(13+2*i)}cols.push(34);
 toXlsx("Office_Budget_"+year+(n<4?"_"+qs.map(function(j){return Q[j]}).join("-"):"")+".xlsx",[{n:"Office Budget",rows:rows,merges:headMerges(12,12+2*n,n,2,12,12+2*n),cols:cols,
  money:mon,qty:qt,from:5,to:5+list.length+rm.length}]);
};
$("bmXlsx").onclick=function(){
 var list=fi("bm");if(!list.length){alert("There are no budget lines for "+year+" to save yet.");return}
 var qs=qsOf(FS.bm.q),n=qs.length,h1=BASE.slice(),h2=BASE.map(function(){return""}),k,T=[];
 qs.forEach(function(j){h1.push(Q[j]+" Quarter","","","","","");SUB.forEach(function(s){h2.push(s)})});
 h1.push("Total Balance");h2.push("");
 var rows=[["BUDGET MONITORING "+year+(n<4?" - "+qs.map(function(j){return Q[j]}).join(", ")+" Quarter":"")],[meta.office||""],[],h1,h2],tb=0;for(k=0;k<6*n;k++)T[k]=0;
 list.forEach(function(it){
  var c=lineCalc(it),r=baseCells(it).concat([remText(it)]),s=0;
  qs.forEach(function(j,g){r.push(it.q[j]||"",c.b[j],c.r[j],c.t[j],c.f[j],c.bal[j]);T[g*6]+=it.q[j];T[g*6+1]+=c.b[j];T[g*6+2]+=c.r[j];T[g*6+3]+=c.t[j];T[g*6+4]+=c.f[j];T[g*6+5]+=c.bal[j];s+=c.bal[j]});
  tb+=s;r.push(s);rows.push(r);
 });
 rows.push(["TOTAL","","","","","","","","","","","",""].concat(T,[tb]),[]);
 rows.push(["Prepared by: "+(meta.by||""),"","","","","","","","","","","","","Approved by: "+(meta.app||"")]);
 var cols=[26,14,30,38,34,16,12,8,12,12,16,26,36];for(k=0;k<6*n+1;k++)cols.push(14);
 var qc=[9],mc=[8,10];for(k=0;k<n;k++){qc.push(13+6*k);for(var z=1;z<6;z++)mc.push(13+6*k+z)}mc.push(13+6*n);
 var lg=[["Date","Type","From (budget line)","From quarter","Augmented to (budget line)","To quarter","Quantity","Amount","Remarks"]];
 txs.forEach(function(x){
  var s=byId(x.from);if(!s||+s.year!==year)return;
  if(list.indexOf(s)<0&&list.indexOf(byId(x.to))<0)return;if(!bmQOk(x))return;
  lg.push([x.date||"",isCan(x)?"Cancelled":(x.type==="rel"?"Release":"Augmentation"),lineLabel(s),Q[x.fq]+" Quarter",x.to?lineLabel(byId(x.to)):"",x.to?Q[x.tq]+" Quarter":"",x.qty||"",x.amt,x.note||""]);
 });
 toXlsx("Budget_Monitoring_"+year+".xlsx",[
  {n:"Budget Monitoring",rows:rows,merges:headMerges(13,13+6*n,n,6,13,13+6*n),cols:cols,money:mc,qty:qc,from:5,to:5+list.length},
  {n:"Transactions",rows:lg,cols:[12,14,70,14,70,14,14,30],money:[6],from:1,to:lg.length}
 ]);
};

$("obPrint").onclick=function(){if(!yi().length){alert("There are no items for "+year+" to print yet.");return}paintMeta();window.print()};
$("bmPrint").onclick=function(){if(!yi().length){alert("There are no budget lines for "+year+" to print yet.");return}paintMeta();window.print()};

/* ---------- filters + dashboards ---------- */
function msFill(el,o,sel,all){
 var sig=o.map(function(x){return x.v+"\u0001"+x.t}).join("\u0002"),d=el.querySelector("details");el.dataset.all=all;
 var txt=!sel.length?all:(sel.length===1?(o.filter(function(x){return x.v===sel[0]})[0]||{t:sel[0]}).t:sel.length+" selected");
 if(d&&el._sig===sig){[].forEach.call(el.querySelectorAll("input"),function(i){i.checked=sel.indexOf(i.value)>=0});el.querySelector("summary").textContent=txt;return}
 var op=d&&d.open,b0=el.querySelector(".msb"),sc=b0?b0.scrollTop:0;el._sig=sig;
 el.innerHTML='<details'+(op?" open":"")+'><summary>'+esc(txt)+'</summary><div class="msb"><a href="#" data-msclr="1">Clear selection</a>'+o.map(function(x){return'<label><input type="checkbox" value="'+esc(x.v)+'"'+(sel.indexOf(x.v)>=0?" checked":"")+'> '+esc(x.t)+'</label>'}).join("")+'</div></details>';
 el.querySelector(".msb").scrollTop=sc;
}
function msNow(el){var c=[].filter.call(el.querySelectorAll("input"),function(i){return i.checked});el.querySelector("summary").textContent=!c.length?(el.dataset.all||"All"):(c.length===1?c[0].parentNode.textContent.trim():c.length+" selected")}
var _lt;function later(fn){clearTimeout(_lt);_lt=setTimeout(fn,160)}
function msVal(el){return[].map.call(el.querySelectorAll("input:checked"),function(i){return i.value})}
function msClear(e){var c=e.target.closest("[data-msclr]");if(!c)return null;e.preventDefault();return c.closest(".ms")}
document.addEventListener("click",function(e){[].forEach.call(document.querySelectorAll(".ms details[open]"),function(d){if(!d.parentNode.contains(e.target))d.open=false})});
function L1(a){return a.map(function(v){return{v:v,t:v}})}
function QO(){return Q.map(function(n,i){return{v:String(i),t:n+" Quarter"}})}
function qsOf(a){return a.length?a.map(Number).sort():[0,1,2,3]}
function qtxt(a){return a.map(function(k){return Q[+k]+" Quarter"})}
var FS={ob:{prog:[],aip:[],act:[],obj:[],mode:[],q:[],text:""},bm:{prog:[],aip:[],act:[],obj:[],mode:[],q:[],text:""}},MODES=["Procurement","Non-Procurement"];
function modeSet(v){$("mode").value=v||"";return;var s=$("mode");if(v&&![].some.call(s.options,function(o){return o.value===v})){var o=document.createElement("option");o.value=o.textContent=v;s.appendChild(o)}s.value=v||""}
function fi(w){var f=FS[w],tx=(f.text||"").toLowerCase(),tmap=null;if(tx&&w==="bm"){tmap={};txs.forEach(function(x){if(txTxt(x).indexOf(tx)<0)return;[x.from,x.to].forEach(function(id){if(id)tmap[id]=1})})}return yi().filter(function(it){return(!tx||lineTxt(it).indexOf(tx)>=0||(tmap&&tmap[it.id]))&&(!f.prog.length||f.prog.indexOf(progOf(it))>=0)&&(!f.aip.length||f.aip.indexOf(it.aip)>=0)&&(!f.act.length||f.act.indexOf(it.act)>=0)&&(!f.obj.length||f.obj.indexOf(it.obj)>=0)&&(!f.mode.length||f.mode.indexOf(it.mode||"")>=0)&&(!f.q.length||f.q.some(function(k){return it.q[+k]>0}))})}
function uniq(a){return a.filter(function(v,i){return v&&a.indexOf(v)===i}).sort()}
function opts(vals,sel,all){var h='<option value="">'+all+'</option>';vals.forEach(function(v){h+='<option value="'+esc(v)+'"'+(v===sel?" selected":"")+'>'+esc(v)+'</option>'});return h}
function fillStock(){var u=uniq(items.map(function(i){return i.stock}).filter(function(s){return s!=="N/A"}));$("stockList").innerHTML='<option value="N/A">'+u.map(function(s){return'<option value="'+esc(s)+'">'}).join("")}
function buildBar(w){
 var el=$(w+"Dash");
 el.innerHTML='<h2 style="margin:0 0 10px">'+(w==="ob"?"Office Budget":"Budget Monitoring")+' dashboard</h2><div class="fbar"><div><label>Program</label><div class="ms" data-f="prog"></div></div><div><label>AIP Code</label><div class="ms" data-f="aip"></div></div><div><label>Activities</label><div class="ms" data-f="act"></div></div><div><label>Object of Expenditure</label><div class="ms" data-f="obj"></div></div><div><label>Mode of Procurement</label><div class="ms" data-f="mode"></div></div><div><label>Quarter</label><div class="ms" data-f="q"></div></div><div style="flex:2 1 240px"><label>Search description</label><input data-s="1" placeholder="Search item description or any remarks…" autocomplete="off"></div><button data-clr="1">Clear filters</button></div><div class="fsum"></div><div class="kpis"></div><div class="dtw"></div>';
 el.addEventListener("change",function(e){var b=e.target.closest(".ms");if(!b||!b.dataset.f)return;var k=b.dataset.f;FS[w][k]=msVal(b);msNow(b);later(function(){if(k==="act"){FS[w].obj=[];FS[w].mode=[];autoFromActs(FS[w],yi())}fillFilters(w);if(w==="ob")renderOB();else renderBM();renderDash(w)})});
 el.addEventListener("click",function(e){var mc=msClear(e);if(mc){var k=mc.dataset.f;FS[w][k]=[];if(k==="act"){FS[w].obj=[];FS[w].mode=[]}fillFilters(w);if(w==="ob")renderOB();else renderBM();renderDash(w);return}if(e.target.dataset.clr){FS[w]={prog:[],aip:[],act:[],obj:[],mode:[],q:[],text:""};fillFilters(w);if(w==="ob")renderOB();else renderBM();renderDash(w)}});
}
function fillFilters(w){
 var f=FS[w],a00=yi(),progs=uniq(a00.map(progOf));f.prog=f.prog.filter(function(p){return progs.indexOf(p)>=0});var all0=a00.filter(function(i){return!f.prog.length||f.prog.indexOf(progOf(i))>=0}),aips=uniq(all0.map(function(i){return i.aip}));f.aip=f.aip.filter(function(a){return aips.indexOf(a)>=0});var all=all0.filter(function(i){return!f.aip.length||f.aip.indexOf(i.aip)>=0}),acts=uniq(all.map(function(i){return i.act}));
 f.act=f.act.filter(function(a){return acts.indexOf(a)>=0});
 var inA=all.filter(function(i){return!f.act.length||f.act.indexOf(i.act)>=0}),objs=uniq(inA.map(function(i){return i.obj})).sort(byObj),ms=uniq(MODES.concat(inA.map(function(i){return i.mode})));
 f.obj=f.obj.filter(function(o){return objs.indexOf(o)>=0});f.mode=f.mode.filter(function(m){return ms.indexOf(m)>=0});
 var si=$(w+"Dash").querySelector("[data-s]");if(si&&si.value.trim()!==(f.text||""))si.value=f.text||"";
 var s=function(k){return $(w+"Dash").querySelector('[data-f="'+k+'"]')};
 msFill(s("prog"),L1(progs),f.prog,"All programs");msFill(s("aip"),L1(aips),f.aip,"All AIP codes");msFill(s("act"),actOpts(all),f.act,"All activities");msFill(s("obj"),L1(objs),f.obj,"All objects of expenditure");msFill(s("mode"),L1(ms),f.mode,"All modes");msFill(s("q"),QO(),f.q,"All quarters");
}
function sumL(list,qs){
 var o={n:0,qty:0,b:0,r:0,t:0,f:0,bal:0};
 list.forEach(function(it){var c=lineCalc(it),q=0;qs.forEach(function(k){q+=it.q[k];o.b+=c.b[k];o.r+=c.r[k];o.t+=c.t[k];o.f+=c.f[k];o.bal+=c.bal[k]});o.qty+=q;if(q>0)o.n++});
 return o;
}
function renderDash(w){
 var f=FS[w],list=fi(w),qs=qsOf(f.q),bm=w==="bm",el=$(w+"Dash"),T=sumL(list,qs),h="";
 var card=function(l,v,c){return'<div class="kpi"><span>'+l+'</span><b'+(c?' class="'+c+'"':"")+'>'+v+'</b></div>'},p=function(v){return"₱ "+money(v)};
 if(!bm){
  var pr=sumL(list.filter(function(i){return i.mode==="Procurement"}),qs),np=sumL(list.filter(function(i){return i.mode==="Non-Procurement"}),qs);
  h=card("Items",T.n)+card("Total quantity",qty(T.qty))+card("Estimated budget",p(T.b))+card("Procurement",p(pr.b))+card("Non-Procurement",p(np.b))+(function(){var o=overWfp(list,qs);return card("Items over WFP",p(o.amt)+" \u00b7 "+o.n+(o.n===1?" case":" cases"),o.n?"neg":"")})()+(function(){var R=wfpRemain(f),sm=function(a){return R.qs.reduce(function(t,k){return t+a[k]},0)},d=sm(R.W)-sm(R.I);return card("WFP budget",p(sm(R.W)))+card("Remaining WFP to itemize",p(d),d<-0.005?"neg":"")})();
 }else h=card("Budget",p(T.b))+card("Released",p(T.r))+card("Augmented from (taken out)",p(T.t))+card("Augmented to (added)",p(T.f))+card("Balance",p(T.bal),T.bal<-0.005?"neg":"")+card("% released",T.b?(T.r/T.b*100).toFixed(1)+"%":"–")+(function(){var cn=txs.filter(function(x){var s0=byId(x.from);return s0&&list.indexOf(s0)>=0&&qs.indexOf(x.fq)>=0&&isCan(x)});return card("Cancelled transactions",p(cn.reduce(function(a,x){return a+x.amt},0))+" · "+cn.length,cn.length?"neg":"")})()+(function(){var o=overWfp(list,qs);return card("Items over WFP",p(o.amt)+" \u00b7 "+o.n+(o.n===1?" case":" cases"),o.n?"neg":"")})();

 var cols=bm?["Budget","Released","Balance"]:["Items","Quantity","Amount"];
 var row=function(l,s){return"<tr><td>"+esc(l)+"</td>"+(bm?"<td class='n'>"+money(s.b)+"</td><td class='n'>"+money(s.r)+"</td><td class='n'>"+money(s.bal)+"</td>":"<td class='n'>"+s.n+"</td><td class='n'>"+qty(s.qty)+"</td><td class='n'>"+money(s.b)+"</td>")+"</tr>"};
 var tbl=function(t,first,rows){return"<div><h3>"+t+"</h3><table class='dt'><thead><tr><th>"+first+"</th>"+cols.map(function(c){return"<th>"+c+"</th>"}).join("")+"</tr></thead><tbody>"+rows+"</tbody><tfoot>"+row("TOTAL",T)+"</tfoot></table></div>"};
 var qr=qs.map(function(k){return row(Q[k]+" Quarter",sumL(list,[k]))}).join("");
 var or=uniq(list.map(function(i){return i.obj})).sort(byObj).map(function(o){return row(o,sumL(list.filter(function(i){return i.obj===o}),qs))}).join("");
 el.querySelector(".kpis").innerHTML=h;
 el.querySelector(".dtw").innerHTML=tbl("Per quarter","Quarter",qr||"<tr><td colspan='4' class='empty'>No data</td></tr>")+tbl("Per Object of Expenditure","Object of Expenditure",or||"<tr><td colspan='4' class='empty'>No data</td></tr>");
 if(!bm)el.querySelector(".dtw").insertAdjacentHTML("beforeend",obRemTable(f));
 var ovEl=[].filter.call(el.querySelectorAll(".kpi"),function(k){return k.firstChild.textContent==="Items over WFP"})[0];
 if(ovEl){var od=overDetail(list,qs);if(od.length){ovEl.classList.add("ovk");ovEl._tip=overTipHTML(od)}}
 var on=[].concat(f.prog,f.aip,f.act,f.obj,f.mode,qtxt(f.q),f.text?["search: "+f.text]:[]);
 el.querySelector(".fsum").textContent="Showing "+list.length+" of "+yi().length+" items"+(on.length?" — filtered by: "+on.join(" › "):"");
}
function renderAll(){_pm=null;bmTip.hide(true);if(typeof renderNT==="function")renderNT();catResync();renderWF();if($("wfDash")&&$("wfDash").firstChild)renderWD();renderAN();renderIT();if(typeof renderAL==="function"&&$("alDash").firstChild)renderAL();fillStock();fillWfpSel();["ob","bm"].forEach(fillFilters);renderOB();fillTx();renderBM();paintMeta();renderDash("ob");renderDash("bm");if(bxReady)bxRender()}
buildBar("ob");buildBar("bm");
["ob","bm"].forEach(function(w){var d=$(w+"Dash");
 d.addEventListener("mouseover",function(e){var k=e.target.closest(".ovk");if(k&&k._tip)bmTip.show(k,k._tip)});
 d.addEventListener("click",function(e){var k=e.target.closest(".ovk");if(k&&k._tip){e._tipPin=1;bmTip.pin(k,k._tip)}});
 d.addEventListener("mouseout",function(e){var k=e.target.closest(".ovk");if(!k)return;if(e.relatedTarget&&k.contains(e.relatedTarget))return;bmTip.arm()});
 d.addEventListener("input",function(e){var i=e.target.closest("[data-s]");if(!i)return;FS[w].text=i.value.trim();if(w==="ob")renderOB();else renderBM();renderDash(w)});
});
$("obBody").addEventListener("mouseover",function(e){var tr=e.target.closest("tr[data-ovid]");if(!tr)return;var h=obTips[tr.dataset.ovid];if(h)bmTip.show(tr,h)});
$("obBody").addEventListener("click",function(e){var tr=e.target.closest("tr[data-ovid]");if(!tr||e.target.closest("button,a,input,select,textarea"))return;var h=obTips[tr.dataset.ovid];if(h){e._tipPin=1;bmTip.pin(tr,h)}});
$("obBody").addEventListener("mouseout",function(e){var tr=e.target.closest("tr[data-ovid]");if(!tr)return;if(e.relatedTarget&&tr.contains(e.relatedTarget))return;bmTip.arm()});
/* ---------- Objects of Expenditure: editable + sorted by account code ---------- */
function oc(n){return codeOf(n)||"~"}
function byObj(a,b){return oc(a).localeCompare(oc(b),undefined,{numeric:true})||(a<b?-1:1)}
function afterObjChange(){fillObj($("obj").value);renderAll()}
function objMgr(){
 var h='<h3 style="margin-top:0">Objects of Expenditure</h3><p class="fsum">Change the account code or name, then press Save on that row. Renaming also updates your existing items and WFP entries. The list is sorted by account code.</p><div style="max-height:60vh;overflow:auto"><table class="dt"><thead><tr><th>Account Code</th><th>Object of Expenditure</th><th></th></tr></thead><tbody><tr><td><input data-n="c" placeholder="New code"></td><td><input data-n="n" placeholder="New object name"></td><td><button data-a="add">Add</button></td></tr>';
 allObj().forEach(function(o){h+='<tr data-o="'+esc(o[0])+'"><td><input data-f="c" value="'+esc(o[0])+'"></td><td><input data-f="n" value="'+esc(o[1])+'"></td><td style="white-space:nowrap"><button data-a="save">Save</button> <button class="d" data-a="del">Delete</button></td></tr>'});
 $("objDlg").innerHTML=h+'</tbody></table></div><div style="margin-top:10px;text-align:right"><button data-a="close">Close</button></div>';
}
$("objDlg").addEventListener("close",afterObjChange);
$("objEdit").onclick=function(e){e.preventDefault();objMgr();$("objDlg").showModal()};
$("objDlg").addEventListener("click",function(e){
 var a=e.target.dataset.a;if(!a)return;
 if(a==="close"){$("objDlg").close();return}
 var tr=e.target.closest("tr"),val=function(k){return tr.querySelector('[data-'+(tr.dataset.o?"f":"n")+'="'+k+'"]').value.trim()};
 var used=function(n){return items.some(function(i){return i.obj===n})||alloc.some(function(r){return r.obj===n})};
 if(a==="add"){
  var c=val("c"),n=val("n");if(!c||!n){alert("Enter both the account code and the name.");return}
  if(allObj().some(function(o){return o[0]===c||o[1].toLowerCase()===n.toLowerCase()})){alert("That account code or name already exists.");return}
  custom.push([c,n]);save(OBJKEY,custom);objMgr();return;
 }
 var oldC=tr.dataset.o,ent=custom.filter(function(o){return o[0]===oldC})[0];if(!ent)return;
 if(a==="del"){
  if(used(ent[1])){alert("\""+ent[1]+"\" is used by existing items or WFP entries, so it can't be deleted. Rename it instead.");return}
  if(!confirm("Delete \""+ent[1]+"\" from the list?"))return;
  custom.splice(custom.indexOf(ent),1);save(OBJKEY,custom);tr.remove();return;
 }
 var nc=val("c"),nn=val("n");if(!nc||!nn){alert("The account code and name can't be empty.");return}
 if(allObj().some(function(o){return o!==ent&&(o[0]===nc||o[1].toLowerCase()===nn.toLowerCase())})){alert("Another object already uses that account code or name.");return}
 var oldN=ent[1];ent[0]=nc;ent[1]=nn;save(OBJKEY,custom);
 items.forEach(function(i){if(i.obj===oldN){i.obj=nn;i.acct=nc}});alloc.forEach(function(r){if(r.obj===oldN)r.obj=nn});
 save(KEY,items);save(ALK,alloc);tr.dataset.o=nc;e.target.textContent="Saved ✓";setTimeout(function(){e.target.textContent="Save"},1200);
});

/* ---------- Allocation vs Budget ---------- */
var AF={aip:[],act:[],obj:[],q:[]},alEdit=null,ALR=[];
var wx={rows:[],eg:null};
function wxRender(){
 var box=$("wxBlocks");
 if(!wx.rows.length){box.innerHTML='<div class="fsum" style="margin:8px 0 0">Enter the AIP Code and Activity once, then pick each Object of Expenditure above. Every object gets its own block for the 1st to 4th quarter budget.</div>';wxTotals();return}
 box.innerHTML=wx.rows.map(function(r,ri){
  return'<fieldset class="xblk" data-ri="'+ri+'"><legend>'+esc(r.obj)+' <span style="font-weight:400">\u00b7 '+esc(codeOf(r.obj))+'</span></legend><div class="xst"></div><div class="xrow">'
   +[0,1,2,3].map(function(k){return'<div class="x2"><label>'+Q[k]+' Quarter</label><input data-q="'+k+'" type="number" min="0" step="0.01" value="'+esc(r.q[k])+'"></div>'}).join("")
   +'<div class="x2"><label>Total</label><input class="xt" readonly></div><div class="x2 xdel"><button type="button" class="d" data-xrm="1">Remove</button></div></div></fieldset>';
 }).join("");
 wxTotals();
}
function wxTotals(){
 var act=$("alAct").value.trim(),T=itemTotals(null),G=[0,0,0,0];
 [].forEach.call($("wxBlocks").querySelectorAll(".xblk"),function(bl){
  var r=wx.rows[+bl.dataset.ri],t=0,st="";
  for(var k=0;k<4;k++){var v=parseFloat(r.q[k])||0;t+=v;G[k]+=v;var ex=T[act+"|"+r.obj+"|"+k]||0;
   if(ex>0.005)st+="<div style='color:"+(ex-v>0.005?"#9b3b2b":"inherit")+"'>"+Q[k]+" Quarter \u2014 already itemized in Office Budget: "+money(ex)+(ex-v>0.005?" \u00b7 more than this WFP amount by "+money(ex-v):"")+"</div>"}
  bl.querySelector(".xt").value=t?money(t):"";bl.querySelector(".xst").innerHTML=st;
 });
 $("wxSum").textContent=wx.rows.length?(wx.rows.length+" object"+(wx.rows.length>1?"s":"")+" \u00b7 "+Q.map(function(q,k){return q+" "+money(G[k])}).join(" \u00b7 ")+" \u00b7 Total WFP: "+money(G[0]+G[1]+G[2]+G[3])):"";
}
function alClear(){["alAip","alAct","alObj","alProg","alPcode"].forEach(function(i){$(i).value=""});wx.rows=[];wx.eg=null;$("alTitle").textContent="Add WFP entry";$("alSave").textContent="Add WFP entries";$("alCancel").classList.add("hidden");$("alErr").textContent="";wxRender()}
$("alCancel").onclick=alClear;
function wxObjPick(){
 var v=$("alObj").value.trim();if(!v)return;$("alErr").textContent="";
 var hit=allObj().filter(function(o){return o[1].toLowerCase()===v.toLowerCase()})[0];
 if(!hit){
  if(confirm("\""+v+"\" is not in the list. Add it as a new Object of Expenditure?")){var code=(prompt("Account Code for \""+v+"\":")||"").trim();
   if(code){if(allObj().some(function(o){return o[0]===code})){alert("That account code is already used by another object.");$("alObj").value="";return}custom.push([code,v]);save(OBJKEY,custom);fillObj($("obj").value);hit=[code,v]}}
  if(!hit){$("alObj").value="";return}
 }
 $("alObj").value="";
 if(wx.rows.some(function(r){return r.obj===hit[1]})){$("alErr").textContent="\""+hit[1]+"\" is already added below.";return}
 wx.rows.push({obj:hit[1],q:["","","",""]});wxRender();
 var bs=$("wxBlocks").querySelectorAll(".xblk"),l=bs[bs.length-1];if(l){var i=l.querySelector("[data-q]");if(i)i.focus()}
}
$("alObj").addEventListener("change",wxObjPick);
$("alObj").addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();wxObjPick()}});
$("alObjAdd").onclick=function(){if(!$("alObj").value.trim()){$("alObj").focus();return}wxObjPick()};
$("wxBlocks").addEventListener("input",function(e){var q=e.target.dataset.q,bl=e.target.closest(".xblk");if(q===undefined||!bl)return;wx.rows[+bl.dataset.ri].q[+q]=e.target.value;wxTotals()});
$("wxBlocks").addEventListener("click",function(e){var b=e.target.closest("button");if(!b||!b.dataset.xrm)return;var bl=b.closest(".xblk");wx.rows.splice(+bl.dataset.ri,1);wxRender()});
$("alAct").addEventListener("input",wxTotals);
$("alSave").onclick=function(){
 var aip=$("alAip").value.trim(),act=$("alAct").value.trim(),e=$("alErr"),bad="";e.textContent="";
 if(!aip){e.textContent="Enter the AIP Code.";return}
 if(!act){e.textContent="Enter the Activity.";return}
 var pg=$("alProg").value.trim(),pc=$("alPcode").value.trim();
 if((pg&&!pc)||(pc&&!pg)){e.textContent="Enter both the Program Code and the Program, or leave both empty.";return}
 if(!wx.rows.length){e.textContent="Add at least one Object of Expenditure.";return}
 var recs=wx.rows.map(function(r){var q=r.q.map(function(v){return parseFloat(v)||0});if(!bad&&(q.some(function(x){return x<0})||!q.some(function(x){return x>0})))bad="Enter a WFP amount for at least one quarter of \""+r.obj+"\", or remove it.";return{obj:r.obj,q:q}});
 if(bad){e.textContent=bad;return}
 var eg=wx.eg,inYr=function(r){return+r.year===year};
 var orig=eg?alloc.filter(function(r){return inYr(r)&&r.act===eg.act&&(r.aip||"")===(eg.aip||"")}):[];
 var objs=recs.map(function(r){return r.obj}),gone=orig.filter(function(r){return objs.indexOf(r.obj)<0}),clash=[];
 recs.forEach(function(r){var x=alloc.filter(function(a){return inYr(a)&&a.act===act&&a.obj===r.obj&&orig.indexOf(a)<0})[0];if(x)clash.push(x)});
 var msg=[],nm2=function(a){return a.map(function(x){return x.obj}).join("; ")};
 if(clash.length)msg.push(clash.length+" object(s) already have a WFP entry under this activity ("+nm2(clash)+"). They will be replaced with the amounts you entered.");
 if(gone.length)msg.push(gone.length+" object(s) were removed from this activity ("+nm2(gone)+"). Their WFP entries will be deleted.");
 if(msg.length&&!confirm(msg.join("\n\n")+"\n\nContinue?"))return;
 var _aw="",_anyChg=gone.length||clash.length||recs.some(function(r){var o=orig.filter(function(x){return x.obj===r.obj})[0];return!o||(o.aip||"")!==aip||o.act!==act||(o.prog||"")!==pg||(o.pcode||"")!==pc||o.q.some(function(v,k){return v!==r.q[k]})});
 if(eg&&_anyChg){_aw=askWhy("WFP entry");if(_aw===null)return}
 alloc=alloc.filter(function(r){return clash.indexOf(r)<0&&gone.indexOf(r)<0});
 recs.forEach(function(r){var o=orig.filter(function(x){return x.obj===r.obj})[0];if(o){var _c=(o.aip||"")!==aip||o.act!==act||(o.prog||"")!==pg||(o.pcode||"")!==pc||o.q.some(function(v,k){return v!==r.q[k]});o.aip=aip;o.act=act;o.prog=pg;o.pcode=pc;o.q=r.q;if(_c&&_aw)histAdd(o,_aw)}else{var _n={id:uid(),year:year,aip:aip,act:act,prog:pg,pcode:pc,obj:r.obj,q:r.q,created:nowIso()};alloc.push(_n)}});
 if(eg&&((eg.aip||"")!==aip||eg.act!==act)){var ch=items.filter(function(i){return+i.year===year&&i.act===eg.act});
  if(ch.length&&confirm(ch.length+" itemized budget line(s) in Office Budget still use the old AIP Code / Activity. Update them to match this WFP entry?")){ch.forEach(function(i){i.aip=aip;i.act=act;if(_aw)histAdd(i,"AIP Code / Activity updated from WFP edit: "+_aw)});save(KEY,items)}}
 var H=sugGet();H.aip=H.aip.filter(function(v){return v!==aip});H.act=H.act.filter(function(v){return v!==act});sugSet(H);if(pc&&pg){alloc.forEach(function(x){if(+x.year===year&&x.pcode===pc&&x.prog!==pg)x.prog=pg})}save(ALK,alloc);alClear();renderAll();
};
$("alObjEdit").onclick=function(e){e.preventDefault();objMgr();$("objDlg").showModal()};
$("alAip").addEventListener("change",function(){var v=$("alAip").value.trim();if(!v||$("alAct").value.trim())return;var m=alloc.filter(function(r){return r.aip===v})[0]||items.filter(function(i){return i.aip===v})[0];if(m)$("alAct").value=m.act});
function alProgFill(){if($("alProg").value.trim()||$("alPcode").value.trim())return;var a=$("alAip").value.trim(),c=$("alAct").value.trim();if(!a&&!c)return;var r=alloc.filter(function(x){return(x.prog||x.pcode)&&((a&&x.aip===a)||(c&&x.act===c))})[0];if(r){$("alProg").value=r.prog||"";$("alPcode").value=r.pcode||""}}
$("alAip").addEventListener("change",alProgFill);$("alAct").addEventListener("change",alProgFill);
$("alProg").addEventListener("change",function(){var v=$("alProg").value.trim().toLowerCase();if(!v||$("alPcode").value.trim())return;var m=alloc.filter(function(r){return r.prog&&r.prog.toLowerCase()===v&&r.pcode})[0];if(m)$("alPcode").value=m.pcode});
$("alPcode").addEventListener("change",function(){var v=$("alPcode").value.trim();if(!v||$("alProg").value.trim())return;var m=alloc.filter(function(r){return r.pcode===v&&r.prog})[0];if(m)$("alProg").value=m.prog});
function wxLoadGroup(aip,act){
 showBody("al");
 var rs=alloc.filter(function(r){return+r.year===year&&r.act===act&&(r.aip||"")===(aip||"")}).sort(function(a,b){return byObj(a.obj,b.obj)});
 wx.eg={aip:aip||"",act:act};wx.rows=rs.map(function(r){return{obj:r.obj,q:r.q.map(function(v){return v?String(v):""})}});
 $("alAip").value=aip||"";$("alAct").value=act;$("alProg").value=(rs[0]&&rs[0].prog)||"";$("alPcode").value=(rs[0]&&rs[0].pcode)||"";$("alObj").value="";$("alErr").textContent="";
 $("alTitle").textContent="Edit WFP \u2013 "+act;$("alSave").textContent="Save changes";$("alCancel").classList.remove("hidden");wxRender();window.scrollTo(0,0);
}
function wfLoad(r){wxLoadGroup(r.aip,r.act)}
wxRender();
var WFF={prog:[],aip:[],act:[],obj:[],q:[]},WFN=0;
function wfFill(all){
 var lbl=function(r){return progLbl(r.pcode,r.prog)};
 var progs=uniq(all.map(lbl));WFF.prog=WFF.prog.filter(function(p){return progs.indexOf(p)>=0});
 var b0=all.filter(function(r){return!WFF.prog.length||WFF.prog.indexOf(lbl(r))>=0}),aips=uniq(b0.map(function(r){return r.aip}));WFF.aip=WFF.aip.filter(function(a){return aips.indexOf(a)>=0});
 var base=b0.filter(function(r){return!WFF.aip.length||WFF.aip.indexOf(r.aip)>=0}),acts=uniq(base.map(function(r){return r.act}));WFF.act=WFF.act.filter(function(a){return acts.indexOf(a)>=0});
 var objs=uniq(base.filter(function(r){return!WFF.act.length||WFF.act.indexOf(r.act)>=0}).map(function(r){return r.obj})).sort(byObj);WFF.obj=WFF.obj.filter(function(o){return objs.indexOf(o)>=0});
 var f=$("wfFilt"),g=function(k){return f.querySelector('[data-wf="'+k+'"]')};
 msFill(g("prog"),L1(progs),WFF.prog,"All programs");msFill(g("aip"),L1(aips),WFF.aip,"All AIP codes");msFill(g("act"),actOpts(base),WFF.act,"All activities");msFill(g("obj"),L1(objs),WFF.obj,"All objects of expenditure");msFill(g("q"),QO(),WFF.q,"All quarters");
}
$("wfFilt").addEventListener("change",function(e){var b=e.target.closest(".ms");if(!b||!b.dataset.wf)return;var k=b.dataset.wf;WFF[k]=msVal(b);msNow(b);later(function(){if(k==="act"){WFF.obj=[];autoFromActs(WFF,alloc.filter(function(r){return+r.year===year}))}renderWF()})});
$("wfPrint").onclick=function(){if(!WFN){alert("There are no WFP entries to print. Check your filters.");return}paintMeta();window.print()};
$("wfFilt").addEventListener("click",function(e){var mc=msClear(e);if(mc){var k=mc.dataset.wf;WFF[k]=[];if(k==="act")WFF.obj=[];renderWF();return}if(e.target.dataset.wclr){WFF={prog:[],aip:[],act:[],obj:[],q:[]};renderWF()}});
function renderWF(){
 var all=alloc.filter(function(r){return+r.year===year});wfFill(all);
 var rows=all.filter(function(r){return(!WFF.prog.length||WFF.prog.indexOf(progLbl(r.pcode,r.prog))>=0)&&(!WFF.aip.length||WFF.aip.indexOf(r.aip)>=0)&&(!WFF.act.length||WFF.act.indexOf(r.act)>=0)&&(!WFF.obj.length||WFF.obj.indexOf(r.obj)>=0)&&(!WFF.q.length||WFF.q.some(function(k){return r.q[+k]>0}))}).sort(function(a,b){return progLbl(a.pcode,a.prog).localeCompare(progLbl(b.pcode,b.prog))||a.act.localeCompare(b.act)||byObj(a.obj,b.obj)}),T=[0,0,0,0],sm=function(v){return v.reduce(function(a,b){return a+b},0)};
 var h="<thead><tr><th>Program</th><th>AIP Code</th><th>Activity</th><th>Object of Expenditure</th><th>Account Code</th><th>1st Quarter</th><th>2nd Quarter</th><th>3rd Quarter</th><th>4th Quarter</th><th>Total</th><th class='act'></th></tr></thead><tbody>";
 rows.forEach(function(r){r.q.forEach(function(v,k){T[k]+=v});h+="<tr><td>"+esc(progLbl(r.pcode,r.prog))+"</td><td>"+esc(r.aip||"")+"</td><td>"+esc(r.act)+"</td><td>"+esc(r.obj)+"</td><td>"+esc(codeOf(r.obj))+"</td>"+r.q.map(function(v){return"<td class='n'>"+(v?money(v):"")+"</td>"}).join("")+"<td class='n'><b>"+money(sm(r.q))+"</b></td><td class='act' style='white-space:nowrap'><button data-w='e' data-id='"+r.id+"'>Edit</button><button data-w='h' data-id='"+r.id+"'>History</button><button class='d' data-w='d' data-id='"+r.id+"'>Delete</button></td></tr>"});
 h+=rows.length?"</tbody><tfoot><tr style='font-weight:700;background:var(--soft)'><td colspan='5'>TOTAL</td>"+T.map(function(v){return"<td class='n'>"+money(v)+"</td>"}).join("")+"<td class='n'>"+money(sm(T))+"</td><td class='act'></td></tr></tfoot>":"<tr><td colspan='11' class='empty'>"+(all.length?"No WFP entries match the filters.":"No WFP entries for "+year+" yet.")+"</td></tr></tbody>";
 $("wfTbl").innerHTML=h;WFN=rows.length;var on=[].concat(WFF.prog,WFF.aip,WFF.act,WFF.obj,qtxt(WFF.q));$("wfSum").textContent="Showing "+rows.length+" of "+all.length+" entries for "+year+(on.length?" — filtered by: "+on.join(" › "):"");
}
$("wfTbl").addEventListener("click",function(e){var b=e.target.closest("button");if(!b||!b.dataset.w)return;var r=alloc.filter(function(x){return x.id===b.dataset.id})[0];if(!r)return;
 if(b.dataset.w==="h"){showHist(r,r.act+" \u2013 "+r.obj);return}
 if(b.dataset.w==="e")wfLoad(r);else if(confirm("Delete this WFP entry?")){alloc=alloc.filter(function(x){return x.id!==r.id});save(ALK,alloc);if(wx.eg)alClear();renderAll()}});
function wfpChk(act,obj,q,ex){
 var keep=txs;if(ex)txs=txs.filter(function(t){return t.id!==ex});
 var w=0,sp=0;alloc.forEach(function(r){if(+r.year===year&&r.act===act&&r.obj===obj)w+=r.q[q]});
 yi().forEach(function(it){if(it.act===act&&it.obj===obj)sp+=lineCalc(it).r[q]});
 txs=keep;return{w:w,sp:sp}}
function alRows(){
 var m={},f=AF;
 var g=function(a,o){var k=a+"\u0001"+o;return m[k]||(m[k]={act:a,obj:o,a:[0,0,0,0],b:[0,0,0,0],s:[0,0,0,0],id:"",aips:[]})};
 alloc.filter(function(r){return +r.year===year}).forEach(function(r){var x=g(r.act,r.obj);x.id=r.id;if(r.aip&&x.aips.indexOf(r.aip)<0)x.aips.push(r.aip);for(var k=0;k<4;k++)x.a[k]+=r.q[k]});
 yi().forEach(function(it){var x=g(it.act,it.obj),c=lineCalc(it);if(it.aip&&x.aips.indexOf(it.aip)<0)x.aips.push(it.aip);for(var k=0;k<4;k++){x.b[k]+=c.b[k];x.s[k]+=c.r[k]}});
 return Object.keys(m).map(function(k){return m[k]}).filter(function(r){return(!f.aip.length||f.aip.some(function(a){return r.aips.indexOf(a)>=0}))&&(!f.act.length||f.act.indexOf(r.act)>=0)&&(!f.obj.length||f.obj.indexOf(r.obj)>=0)}).sort(function(x,y){return x.act.localeCompare(y.act)||byObj(x.obj,y.obj)});
}
var GR=[["Allocated","a"],["Budgeted","b"],["Actual spent","s"],["Allocation − Budgeted","d1"],["Budgeted − Spent","d2"],["Allocation − Spent","d3"]];
function dv(r){return{a:r.a,b:r.b,s:r.s,d1:r.a.map(function(x,k){return x-r.b[k]}),d2:r.b.map(function(x,k){return x-r.s[k]}),d3:r.a.map(function(x,k){return x-r.s[k]})}}
function buildAL(){
 $("alDash").innerHTML='<div class="bar"><h2 style="margin:0">Work Financial Plan (WFP) vs Actual Budget</h2><button class="p" id="alXls">Save to Excel</button></div><div class="fbar" style="margin-top:10px"><div><label>AIP Code</label><div class="ms" data-f="aip"></div></div><div><label>Activities</label><div class="ms" data-f="act"></div></div><div><label>Object of Expenditure</label><div class="ms" data-f="obj"></div></div><div><label>Quarter</label><div class="ms" data-f="q"></div></div><button data-clr="1">Clear filters</button></div><div class="fsum"></div><div id="alC1"></div><div id="alC2"></div>';
 var el=$("alDash");
 el.addEventListener("change",function(e){var b=e.target.closest(".ms");if(!b||!b.dataset.f)return;var k=b.dataset.f;AF[k]=msVal(b);msNow(b);later(function(){if(k==="act")AF.obj=[];renderAL()})});
 el.addEventListener("click",function(e){
  var t=e.target;
  var mc=msClear(e);if(mc){AF[mc.dataset.f]=[];if(mc.dataset.f==="act")AF.obj=[];renderAL();return}if(t.dataset.clr){AF={aip:[],act:[],obj:[],q:[]};renderAL();return}
  if(t.id==="alXls"){alXls();return}
  var r=ALR[t.dataset.i];if(!r)return;
  if(t.dataset.k==="d"){if(confirm("Delete this WFP entry?")){alloc=alloc.filter(function(x){return x.id!==r.id});save(ALK,alloc);renderAll()}return}
  var aip0=((alloc.filter(function(x){return x.id===r.id})[0]||{}).aip)||((yi().filter(function(i){return i.act===r.act&&i.obj===r.obj})[0]||{}).aip)||"";
  if(t.dataset.k==="e"&&r.id){wxLoadGroup(aip0,r.act)}
  else{alClear();showBody("al");$("alAip").value=aip0;$("alAct").value=r.act;wx.rows=[{obj:r.obj,q:["","","",""]}];wxRender()}
  tab("WF");window.scrollTo(0,0);
 });
}
function cmp(host,title,la,ka,lb,kb,pct,rows,qs,withAct){
 var sum=function(arr){return qs.reduce(function(s,i){return s+arr[i]},0)},A=0,B=0;
 rows.forEach(function(r){A+=sum(r[ka]);B+=sum(r[kb])});
 var p=function(v){return"₱ "+money(v)},card=function(l,v,c){return'<div class="kpi"><span>'+l+'</span><b class="'+(c||"")+'">'+v+'</b></div>'},ng=function(v){return v<-0.005?"neg":""};
 var kp='<div class="kpis">'+card(la,p(A))+card(lb,p(B))+card(la+" − "+lb,p(A-B),ng(A-B))+card(pct,A?(B/A*100).toFixed(1)+"%":"–")+'</div>';
 var row=function(l,a,b,bold){var d=a-b;return"<tr"+(bold?" style='font-weight:700;background:var(--soft)'":"")+"><td>"+esc(l)+"</td><td class='n'>"+money(a)+"</td><td class='n'>"+money(b)+"</td><td class='n "+ng(d)+"'>"+money(d)+"</td></tr>"};
 var tb=function(t,first,body){return"<div><h4>"+t+"</h4><table class='dt'><thead><tr><th>"+first+"</th><th>"+la+"</th><th>"+lb+"</th><th>"+la+" − "+lb+"</th></tr></thead><tbody>"+body+"</tbody><tfoot>"+row("TOTAL",A,B,1)+"</tfoot></table></div>"};
 var qr=qs.map(function(k){var a=0,b=0;rows.forEach(function(r){a+=r[ka][k];b+=r[kb][k]});return row(Q[k]+" Quarter",a,b)}).join("");
 var grp=function(key,keys){return keys.map(function(v){var a=0,b=0;rows.forEach(function(r){if(r[key]===v){a+=sum(r[ka]);b+=sum(r[kb])}});return row(v,a,b)}).join("")};
 var tabs='<div class="dtw">'+tb("Per quarter","Quarter",qr)+tb("Per Object of Expenditure","Object of Expenditure",grp("obj",uniq(rows.map(function(r){return r.obj})).sort(byObj)))+tb("Per activity","Activity",grp("act",uniq(rows.map(function(r){return r.act}))))+'</div>';
 var G=[[la,ka],[lb,kb],[la+" − "+lb,"d"]],H="<thead><tr><th rowspan='2'>Activity</th><th rowspan='2'>Object of Expenditure</th>"+G.map(function(x){return"<th colspan='5' style='text-align:center'>"+x[0]+"</th>"}).join("")+(withAct?"<th rowspan='2'></th>":"")+"</tr><tr>"+G.map(function(){return"<th>1st</th><th>2nd</th><th>3rd</th><th>4th</th><th>Total</th>"}).join("")+"</tr></thead>";
 var cells=function(v,neg){return v.concat([v.reduce(function(x,y){return x+y},0)]).map(function(n){return"<td class='n"+(neg&&n<-0.005?" neg":"")+"'>"+((n||neg)?money(n):"")+"</td>"}).join("")},TA=[0,0,0,0],TB=[0,0,0,0],bd="";
 var diff=function(a,b){return a.map(function(x,k){return x-b[k]})};
 rows.forEach(function(r,i){for(var k=0;k<4;k++){TA[k]+=r[ka][k];TB[k]+=r[kb][k]}
  bd+="<tr><td>"+esc(r.act)+"</td><td>"+esc(r.obj)+"</td>"+cells(r[ka])+cells(r[kb])+cells(diff(r[ka],r[kb]),1)+(withAct?"<td style='white-space:nowrap'>"+(r.id?"<button data-k='e' data-i='"+i+"'>Edit</button><button class='d' data-k='d' data-i='"+i+"'>Delete</button>":"<button data-k='n' data-i='"+i+"'>Set WFP</button>")+"</td>":"")+"</tr>"});
 var det="<h4>Per activity and object of expenditure</h4><div style='overflow-x:auto'><table class='dt'>"+H+"<tbody>"+(bd||"<tr><td colspan='18' class='empty'>No data for "+year+" yet.</td></tr>")+"</tbody>"+(bd?"<tfoot><tr style='font-weight:700;background:var(--soft)'><td colspan='2'>TOTAL</td>"+cells(TA)+cells(TB)+cells(diff(TA,TB),1)+(withAct?"<td></td>":"")+"</tr></tfoot>":"")+"</table></div>";
 host.innerHTML="<h3 style='margin:22px 0 4px;color:var(--brand2);border-top:2px solid var(--line);padding-top:12px'>"+title+"</h3>"+kp+tabs+det;
}
function renderAL(){
 var el=$("alDash"),f=AF,rows,qs;
 var allA=(function(){var s=AF;AF={aip:[],act:[],obj:[],q:[]};var r=alRows();AF=s;return r})();
 var hasA=function(r,v){return!v.length||v.some(function(a){return r.aips.indexOf(a)>=0})};
 var aips=uniq([].concat.apply([],allA.map(function(r){return r.aips})));f.aip=f.aip.filter(function(a){return aips.indexOf(a)>=0});
 var acts=uniq(allA.filter(function(r){return hasA(r,f.aip)}).map(function(r){return r.act}));f.act=f.act.filter(function(a){return acts.indexOf(a)>=0});
 var objs=uniq(allA.filter(function(r){return hasA(r,f.aip)&&(!f.act.length||f.act.indexOf(r.act)>=0)}).map(function(r){return r.obj})).sort(byObj);f.obj=f.obj.filter(function(o){return objs.indexOf(o)>=0});
 rows=alRows();qs=qsOf(f.q);ALR=rows;
 var s=function(k){return el.querySelector('[data-f="'+k+'"]')};
 msFill(s("aip"),L1(aips),f.aip,"All AIP codes");msFill(s("act"),L1(acts),f.act,"All activities");msFill(s("obj"),L1(objs),f.obj,"All objects of expenditure");msFill(s("q"),QO(),f.q,"All quarters");
 cmp($("alC1"),"Comparison 1: Work Financial Plan (WFP) vs Actual Budget Allocated","WFP","a","Actual Budget Allocated","b","% of WFP allocated",rows,qs,true);
 cmp($("alC2"),"Comparison 2: Actual Budget Allocated vs Actual Budget Spent","Actual Budget Allocated","b","Actual Budget Spent","s","% of allocated budget spent",rows,qs,false);
 var on=[].concat(f.prog||[],f.aip,f.act,f.obj,qtxt(f.q));
 el.querySelector(".fsum").textContent="Year "+year+" — WFP = the lump-sum Work Financial Plan; Actual Budget Allocated = your encoded items (quantity × unit price); Actual Budget Spent = Release recorded in Budget Monitoring. A red balance means the second amount is more than the first"+(on.length?". Filtered by: "+on.join(" › "):"");
 fillSug();
}
function alXls(){
 if(!needX())return;var r=alRows();if(!r.length){alert("Nothing to export.");return}
 var G=[["WFP","a"],["Actual Budget Allocated","b"],["Actual Budget Spent","s"],["WFP − Allocated","d1"],["Allocated − Spent","d2"]],t=function(v){return v.concat([v.reduce(function(p,c){return p+c},0)])};
 var a=[["Activity","Object of Expenditure"].concat(G.reduce(function(x,g){return x.concat(["1st","2nd","3rd","4th","Total"].map(function(q){return g[0]+" "+q}))},[]))];
 r.forEach(function(x){var d={a:x.a,b:x.b,s:x.s,d1:x.a.map(function(v,k){return v-x.b[k]}),d2:x.b.map(function(v,k){return v-x.s[k]})};a.push([x.act,x.obj].concat.apply([],G.map(function(g){return t(d[g[1]])})))});
 var ws=XLSX.utils.aoa_to_sheet(a);ws["!cols"]=[{wch:40},{wch:36}].concat(a[0].slice(2).map(function(){return{wch:14}}));
 var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"WFP vs Actual "+year);XLSX.writeFile(wb,"wfp-vs-actual-"+year+".xlsx");
}
buildAL();

/* ---------- Work Financial Plan dashboard ---------- */
var WD={prog:[],aip:[],act:[],obj:[],q:[]};
function buildWD(){
 var el=$("wfDash");
 el.innerHTML='<h2 style="margin:0 0 10px">Work Financial Plan dashboard</h2><div class="fbar"><div><label>Program</label><div class="ms" data-f="prog"></div></div><div><label>AIP Code</label><div class="ms" data-f="aip"></div></div><div><label>Activities</label><div class="ms" data-f="act"></div></div><div><label>Object of Expenditure</label><div class="ms" data-f="obj"></div></div><div><label>Quarter</label><div class="ms" data-f="q"></div></div><button data-clr="1">Clear filters</button></div><div class="fsum"></div><div class="kpis"></div><div class="wdw"></div>';
 el.addEventListener("change",function(e){var b=e.target.closest(".ms");if(!b||!b.dataset.f)return;var k=b.dataset.f;WD[k]=msVal(b);msNow(b);later(function(){if(k==="act"){WD.obj=[];autoFromActs(WD,alloc.filter(function(r){return+r.year===year}))}renderWD()})});
 el.addEventListener("click",function(e){var mc=msClear(e);if(mc){var k=mc.dataset.f;WD[k]=[];if(k==="act")WD.obj=[];renderWD();return}if(e.target.dataset.clr){WD={prog:[],aip:[],act:[],obj:[],q:[]};renderWD()}});
}
function renderWD(){
 var el=$("wfDash"),f=WD,all=alloc.filter(function(r){return+r.year===year});
 var lb=function(r){return progLbl(r.pcode,r.prog)},progs=uniq(all.map(lb));f.prog=f.prog.filter(function(p){return progs.indexOf(p)>=0});
 var b0=all.filter(function(r){return!f.prog.length||f.prog.indexOf(lb(r))>=0}),aips=uniq(b0.map(function(r){return r.aip}));f.aip=f.aip.filter(function(a){return aips.indexOf(a)>=0});
 var b1=b0.filter(function(r){return!f.aip.length||f.aip.indexOf(r.aip)>=0}),acts=uniq(b1.map(function(r){return r.act}));f.act=f.act.filter(function(a){return acts.indexOf(a)>=0});
 var b2=b1.filter(function(r){return!f.act.length||f.act.indexOf(r.act)>=0}),objs=uniq(b2.map(function(r){return r.obj})).sort(byObj);f.obj=f.obj.filter(function(o){return objs.indexOf(o)>=0});
 var rows=b2.filter(function(r){return!f.obj.length||f.obj.indexOf(r.obj)>=0}),s=function(k){return el.querySelector('[data-f="'+k+'"]')};
 msFill(s("prog"),L1(progs),f.prog,"All programs");msFill(s("aip"),L1(aips),f.aip,"All AIP codes");msFill(s("act"),actOpts(b1),f.act,"All activities");msFill(s("obj"),L1(objs),f.obj,"All objects of expenditure");msFill(s("q"),QO(),f.q,"All quarters");
 var qs=qsOf(f.q),m={},L=[],k;
 rows.forEach(function(r){var key=r.act+"\u0001"+r.obj,x=m[key];if(!x){x=m[key]={aip:r.aip||"",prog:lb(r),act:r.act,obj:r.obj,a:[0,0,0,0],b:[0,0,0,0],s:[0,0,0,0]};L.push(x)}for(var k=0;k<4;k++)x.a[k]+=r.q[k]||0});
 yi().forEach(function(it){var x=m[it.act+"\u0001"+it.obj];if(!x)return;var c=lineCalc(it);for(var k=0;k<4;k++){x.b[k]+=c.b[k];x.s[k]+=c.r[k]}});
 var sm=function(a){return qs.reduce(function(t,q){return t+a[q]},0)};
 var A=0,B=0,S=0,none=0,ac={};
 L.forEach(function(x){var a=sm(x.a),b=sm(x.b);A+=a;B+=b;S+=sm(x.s);ac[x.act]=1;if(a>0&&b<=0.005)none++});
 var p=function(v){return"\u20b1 "+money(v)},card=function(l,v,c){return'<div class="kpi"><span>'+l+'</span><b'+(c?' class="'+c+'"':"")+'>'+v+'</b></div>'};
 el.querySelector(".kpis").innerHTML=card("Total WFP (lump-sum)",p(A))+card("WFP entries",L.length)+card("Activities",Object.keys(ac).length)+card("Itemized in Office Budget",p(B))+card("WFP not yet itemized",p(A-B),A-B<-0.005?"neg":"")+card("Released",p(S))+card("% itemized",A?(B/A*100).toFixed(1)+"%":"\u2013")+card("Entries with no items yet",none);
 var on=[].concat(f.prog||[],f.aip,f.act,f.obj,qtxt(f.q));
 el.querySelector(".fsum").textContent="Year "+year+" \u2014 WFP = lump-sum plan; Itemized = items encoded in Office Budget (quantity \u00d7 unit price); Released = releases recorded in Budget Monitoring. Showing "+L.length+" of "+all.length+" WFP entries"+(on.length?" \u2014 filtered by: "+on.join(" \u203a "):"")+". A red remaining amount means the items are more than the WFP.";
 var host=el.querySelector(".wdw");
 if(!L.length){host.innerHTML='<div class="empty">'+(all.length?"No WFP entries match the filters.":"No WFP entries for "+year+" yet. Add them in the form above.")+'</div>';return}
 var pct=function(a,b){var v=a?b/a*100:0;return"<div class='pct'><span class='tr'><i"+(v>100.005?" class='o'":"")+" style='width:"+Math.min(100,v).toFixed(1)+"%'></i></span><span>"+(a?v.toFixed(1)+"%":"\u2013")+"</span></div>"};
 var tr=function(l,a,b,r,bold,l0){var d=a-b;return"<tr"+(bold?" style='font-weight:700;background:var(--soft)'":"")+">"+(l0!==undefined?"<td>"+l0+"</td>":"")+"<td>"+l+"</td><td class='n'>"+money(a)+"</td><td class='n'>"+money(b)+"</td><td class='n'>"+money(r)+"</td><td class='n"+(d<-0.005?" neg":"")+"'>"+money(d)+"</td><td>"+pct(a,b)+"</td></tr>"};
 var th=function(first,extra){return"<thead><tr>"+(extra?"<th>"+extra+"</th>":"")+"<th>"+first+"</th><th>WFP</th><th>Itemized</th><th>Released</th><th>Remaining</th><th>% itemized</th></tr></thead>"};
 var tbl=function(t,first,body,foot,extra){return"<div><h3>"+t+"</h3><div class='wrap'><table class='dt'>"+th(first,extra)+"<tbody>"+body+"</tbody><tfoot>"+foot+"</tfoot></table></div></div>"};
 /* per quarter: bars + table */
 var qr="";
 qs.forEach(function(q){var a=0,b=0,r=0;L.forEach(function(x){a+=x.a[q];b+=x.b[q];r+=x.s[q]});qr+=tr(Q[q]+" Quarter",a,b,r)});
 var qt=tbl("WFP per quarter","Quarter",qr,tr("TOTAL",A,B,S,1));
 /* per activity */
 var G={},GL=[];L.forEach(function(x){var g=G[x.act];if(!g){g=G[x.act]={act:x.act,aips:[],a:0,b:0,s:0};GL.push(g)}if(x.aip&&g.aips.indexOf(x.aip)<0)g.aips.push(x.aip);g.a+=sm(x.a);g.b+=sm(x.b);g.s+=sm(x.s)});
 GL.sort(function(x,y){return(x.aips[0]||"~").localeCompare(y.aips[0]||"~",undefined,{numeric:true})||x.act.localeCompare(y.act)});
 var ar=GL.map(function(g){return tr(esc(g.act),g.a,g.b,g.s,0,esc(g.aips.join(", ")))}).join("");
 var at=tbl("WFP per activity","Activity",ar,"<tr style='font-weight:700;background:var(--soft)'><td colspan='2'>TOTAL</td><td class='n'>"+money(A)+"</td><td class='n'>"+money(B)+"</td><td class='n'>"+money(S)+"</td><td class='n"+(A-B<-0.005?" neg":"")+"'>"+money(A-B)+"</td><td>"+pct(A,B)+"</td></tr>","AIP Code");
 /* per program */
 var PG={},PL=[];L.forEach(function(x){var g=PG[x.prog||""];if(!g){g=PG[x.prog||""]={p:x.prog||"(No program yet)",a:0,b:0,s:0};PL.push(g)}g.a+=sm(x.a);g.b+=sm(x.b);g.s+=sm(x.s)});
 PL.sort(function(x,y){return x.p.localeCompare(y.p)});
 var pt=tbl("WFP per Program","Program",PL.map(function(g){return tr(esc(g.p),g.a,g.b,g.s)}).join(""),tr("TOTAL",A,B,S,1));
 /* per object */
 var or=uniq(L.map(function(x){return x.obj})).sort(byObj).map(function(o){var a=0,b=0,r=0;L.forEach(function(x){if(x.obj===o){a+=sm(x.a);b+=sm(x.b);r+=sm(x.s)}});return tr(esc(o),a,b,r)}).join("");
 var ot=tbl("WFP per Object of Expenditure","Object of Expenditure",or,tr("TOTAL",A,B,S,1));
 host.innerHTML='<div>'+qt+'</div><div style="margin-top:18px">'+pt+'</div><div style="margin-top:18px">'+at+'</div><div style="margin-top:18px">'+ot+'</div>';
}
buildWD();


/* ---------- Hide / Show forms + Office Annual Budget (CRUD) ---------- */
var annual=load(ANK,[]),anEdit=null;
function setHide(p,h){$(p+"Body").classList.toggle("hidden",h);$(p+"Hide").textContent=h?"Show":"Hide"}
function showBody(p){setHide(p,false)}
function toggleBody(p){setHide(p,!$(p+"Body").classList.contains("hidden"))}
$("alHide").onclick=function(){toggleBody("al")};$("anHide").onclick=function(){toggleBody("an")};
function anCalc(){$("anTot").value=money((+$("anTour").value||0)+(+$("anArw").value||0))}
function anClear(){anEdit=null;$("anYear").value=year;$("anTour").value=$("anArw").value=$("anTheme").value="";anCalc();$("anTitle").textContent="Add Office Annual Budget";$("anSave").textContent="Add record";$("anCancel").classList.add("hidden");$("anErr").textContent=""}
$("anTour").oninput=$("anArw").oninput=anCalc;$("anCancel").onclick=anClear;
$("anSave").onclick=function(){
 var y=parseInt($("anYear").value,10),t=+$("anTour").value||0,a=+$("anArw").value||0,th=$("anTheme").value.trim(),e=$("anErr");
 if(!(y>=2000&&y<=2100)){e.textContent="Enter a valid year (2000 to 2100).";return}
 if(t<0||a<0){e.textContent="Budget amounts cannot be negative.";return}
 if(annual.some(function(r){return r.year===y&&r.id!==anEdit})){e.textContent="A record for "+y+" already exists. Edit that record instead.";return}
 if(anEdit)annual=annual.map(function(r){return r.id===anEdit?{id:r.id,year:y,tourism:t,arawatan:a,theme:th}:r});
 else annual.push({id:uid(),year:y,tourism:t,arawatan:a,theme:th});
 save(ANK,annual);anClear();renderAN()};
function renderAN(){
 var rows=(annual||[]).slice().sort(function(a,b){return b.year-a.year});
 $("anTbl").innerHTML='<thead><tr><th>Year</th><th>Tourism Budget</th><th>Arawatan Budget</th><th>Total</th><th>Arawatan Festival Theme</th><th class="act">Actions</th></tr></thead><tbody>'+
 (rows.map(function(r){return'<tr><td class="c">'+r.year+'</td><td class="n">'+money(r.tourism)+'</td><td class="n">'+money(r.arawatan)+'</td><td class="n"><b>'+money(r.tourism+r.arawatan)+'</b></td><td>'+esc(r.theme)+'</td><td class="act"><button data-k="e" data-id="'+r.id+'">Edit</button> <button class="d" data-k="d" data-id="'+r.id+'">Delete</button></td></tr>'}).join("")||'<tr><td colspan="6" class="empty">No records yet. Add one above.</td></tr>')+'</tbody>'}
$("anTbl").onclick=function(e){var b=e.target.closest("button");if(!b)return;var r=annual.filter(function(x){return x.id===b.dataset.id})[0];if(!r)return;
 if(b.dataset.k==="d"){if(confirm("Delete the Office Annual Budget record for "+r.year+"?")){annual=annual.filter(function(x){return x.id!==r.id});save(ANK,annual);if(anEdit===r.id)anClear();renderAN()}return}
 showBody("an");anEdit=r.id;$("anYear").value=r.year;$("anTour").value=r.tourism;$("anArw").value=r.arawatan;$("anTheme").value=r.theme;anCalc();
 $("anTitle").textContent="Edit Office Annual Budget";$("anSave").textContent="Update record";$("anCancel").classList.remove("hidden");$("anErr").textContent="";$("anYear").scrollIntoView({block:"center"})};
$("anPrint").onclick=function(){if(!annual.length){alert("There are no records to print.");return}window.print()};
/* ---------- Notes: reminders of what must be done in the budget of a year ---------- */
var notes=load(NTK,[]),ntEdit=null;
function ntYears(){var s={};notes.forEach(function(n){s[n.year]=1});s[year]=1;return Object.keys(s).map(Number).sort(function(a,b){return b-a})}
function ntClear(){ntEdit=null;$("ntYear").value=year;$("ntHead").value=$("ntAmt").value=$("ntText").value="";$("ntStat").value="Pending";$("ntTitle").textContent="Add note";$("ntSave").textContent="Add note";$("ntCancel").classList.add("hidden");$("ntErr").textContent=""}
function ntLabel(n){return(n.head||(n.text||"").slice(0,50))+" ("+n.year+")"}
function ntPending(y){return notes.filter(function(n){return+n.year===+y&&n.status==="Pending"})}
function renderNT(){
 if(!$("ntTbl")||!notes)return;
 var fy=$("ntFy"),cy=fy.value||"all",ys=ntYears();
 fy.innerHTML='<option value="all">All years</option>'+ys.map(function(y){return'<option value="'+y+'">'+y+'</option>'}).join("");
 fy.value=(cy==="all"||ys.indexOf(+cy)>=0)?cy:"all";
 var fs=$("ntFs").value||"all",nq=($("ntQ").value||"").trim().toLowerCase();
 var L=notes.filter(function(n){return(fy.value==="all"||+n.year===+fy.value)&&(fs==="all"||n.status===fs)&&(!nq||[n.head,n.text,n.amt,histTxt(n)].join(" ").toLowerCase().indexOf(nq)>=0)}).sort(function(a,b){return b.year-a.year||(a.status===b.status?0:a.status==="Pending"?-1:1)||String(b.created||"").localeCompare(String(a.created||""))});
 var pc=0,pa=0;L.forEach(function(n){if(n.status==="Pending"){pc++;pa+=+n.amt||0}});
 $("ntSum").textContent="Showing "+L.length+" of "+notes.length+" note"+(notes.length===1?"":"s")+" \u2014 Pending: "+pc+(pa?" \u00b7 Pending amount: \u20b1 "+money(pa):"");
 $("ntTbl").innerHTML='<thead><tr><th>Budget year</th><th>Title</th><th>Note</th><th>Amount</th><th>Status</th><th>Date encoded</th><th>Last edited</th><th class="act">Actions</th></tr></thead><tbody>'+
  (L.map(function(n){var done=n.status==="Done";
   return'<tr><td class="c">'+n.year+'</td><td><b>'+esc(n.head||"")+'</b></td><td style="white-space:pre-wrap">'+esc(n.text||"")+'</td><td class="n">'+(n.amt!==""&&n.amt!=null?money(n.amt):"")+'</td><td><span class="xqc '+(done?"xqc2":"xqc1")+'">'+esc(n.status)+'</span></td><td>'+(n.created?esc(fmtDt(n.created)):"\u2014")+'</td><td>'+(n.edited?esc(fmtDt(n.edited)):"\u2014")+'</td><td class="act"><button data-e="'+n.id+'">Edit</button> <button data-a="done" data-id="'+n.id+'">'+(done?"Reopen":"Mark done")+'</button> <button data-h="'+n.id+'">History</button> <button class="d" data-d="'+n.id+'">Delete</button></td></tr>'}).join("")||'<tr><td colspan="8" class="empty">No notes yet. Add one above.</td></tr>')+'</tbody>';
 /* reminder banner in Office Budget and Budget Monitoring for the selected year */
 var P=ntPending(year),amt=0;P.forEach(function(n){amt+=+n.amt||0});
 ["tabOB","tabBM"].forEach(function(t){
  var host=$(t),b=host.querySelector(":scope>.ntban");
  if(!b){b=document.createElement("div");b.className="ntban noprint";b.style.cssText="margin:0 0 12px;padding:10px 14px;border:1px solid #d6a93f;background:#f6e6bd;color:#6b4500;border-radius:8px;font-size:13px";host.insertBefore(b,host.firstChild);
   b.addEventListener("click",function(e){if(!e.target.closest("[data-nt]"))return;e.preventDefault();$("ntFy").value=String(year);$("ntFs").value="Pending";tab("NT");renderNT()})}
  if(!P.length){b.style.display="none";return}
  b.style.display="";
  b.innerHTML='\ud83d\udcdd <b>'+P.length+' pending note'+(P.length===1?"":"s")+' for the '+year+' budget</b>'+(amt?' \u00b7 \u20b1 '+money(amt)+' to be settled':'')+' \u2014 '+esc(P.slice(0,2).map(function(n){return n.head||(n.text||"").slice(0,40)}).join("; "))+(P.length>2?"; \u2026":"")+' <a href="#" data-nt="1" style="font-weight:700;margin-left:6px">View notes</a>';
 });
}
$("ntFy").onchange=$("ntFs").onchange=renderNT;$("ntQ").oninput=renderNT;
$("ntCancel").onclick=ntClear;
$("ntSave").onclick=function(){
 var y=parseInt($("ntYear").value,10),hd=$("ntHead").value.trim(),tx=$("ntText").value.trim(),am=$("ntAmt").value===""?"":(+$("ntAmt").value),st=$("ntStat").value,e=$("ntErr");
 if(!(y>=2000&&y<=2100)){e.textContent="Enter a valid year (2000 to 2100).";return}
 if(!hd&&!tx){e.textContent="Enter a title or a note.";return}
 if(am!==""&&am<0){e.textContent="The amount cannot be negative.";return}
 if(ntEdit===null){notes.push({id:uid(),year:y,head:hd,text:tx,amt:am,status:st,created:nowIso()})}
 else{
  var o=notes.filter(function(x){return x.id===ntEdit})[0];if(!o){ntClear();return}
  var chg=+o.year!==y||(o.head||"")!==hd||(o.text||"")!==tx||String(o.amt)!==String(am)||o.status!==st;
  if(chg){var w=askWhy("note");if(w===null)return;histAdd(o,w)}
  o.year=y;o.head=hd;o.text=tx;o.amt=am;o.status=st;
 }
 save(NTK,notes);ntClear();renderNT();
};
$("ntTbl").onclick=function(e){
 var b=e.target.closest("button");if(!b)return;
 var id=b.dataset.e||b.dataset.h||b.dataset.d||b.dataset.id,n=notes.filter(function(x){return x.id===id})[0];if(!n)return;
 if(b.dataset.h){showHist(n,ntLabel(n));return}
 if(b.dataset.d){if(confirm("Delete this note?")){notes=notes.filter(function(x){return x.id!==n.id});save(NTK,notes);if(ntEdit===n.id)ntClear();renderNT()}return}
 if(b.dataset.a==="done"){n.status=n.status==="Done"?"Pending":"Done";histAdd(n,n.status==="Done"?"Marked as Done":"Reopened (Pending)");save(NTK,notes);renderNT();return}
 ntEdit=n.id;$("ntYear").value=n.year;$("ntHead").value=n.head||"";$("ntText").value=n.text||"";$("ntAmt").value=(n.amt===""||n.amt==null)?"":n.amt;$("ntStat").value=n.status||"Pending";
 $("ntTitle").textContent="Edit note";$("ntSave").textContent="Update note";$("ntCancel").classList.remove("hidden");$("ntErr").textContent="";$("ntHead").scrollIntoView({block:"center"});
};
$("ntPrint").onclick=function(){if(!notes.length){alert("There are no notes to print.");return}window.print()};
ntClear();
anClear();
fillYear();fillObj("");calcForm();typeUi();refreshLists();renderAll();

/* ---------- load from cloud on open ---------- */
function applyCloud(d){
 CLOUD_KEYS.forEach(function(k){if(d[k]&&d[k]!=="null")try{localStorage.setItem(k,d[k])}catch(e){}});
 items=load(KEY,[]);txs=load(TXK,[]);meta=load(META,{});years=load(YK,[]);custom=load(OBJKEY,[]);alloc=load(ALK,[]);annual=load(ANK,[]);catalog=load(CATK,[]);notes=load(NTK,[]);catMigrate();objInit();
 items.forEach(function(it){if(!it.id)it.id=uid();if(!it.year)it.year=+meta.year||thisYear;if(years.indexOf(+it.year)<0)years.push(+it.year)});
 if(years.indexOf(year)<0)years.push(year);
 Object.keys(mm).forEach(function(id){$(id).value=meta[mm[id]]||""});
 fillYear();fillObj("");clearForm();renderAll();
}
$("bkDown").onclick=function(){var o={};CLOUD_KEYS.forEach(function(k){o[k]=localStorage.getItem(k)});var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:"application/json"}));a.download="wfp-backup-"+new Date().toISOString().slice(0,10)+".json";a.click()};
$("bkUp").onclick=function(){$("bkFile").click()};
$("bkFile").onchange=function(){var f=this.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var o=JSON.parse(r.result);if(!confirm("Replace the data on this device with this backup and upload it to the cloud?"))return;CLOUD_KEYS.forEach(function(k){if(o[k])localStorage.setItem(k,o[k])});localStorage.setItem(DIRTY,"1");localStorage.setItem(MERGED,"1");location.reload()}catch(e){alert("That file is not a valid backup.")}};r.readAsText(f)};
booted=true;
if(docRef){
 docRef.get().then(function(snap){
  var d=snap.exists?snap.data():null,first=localStorage.getItem(MERGED)!=="1",dirty=localStorage.getItem(DIRTY)==="1";
  var cloudEmpty=!d||!d[KEY]||d[KEY]==="null"||d[KEY]==="[]";
  if(d&&first&&!cloudEmpty){ /* first open of this version on this device: combine, never discard */
   var P=function(v){try{var x=JSON.parse(v);return x==null?[]:x}catch(e){return[]}},m=function(a,b,id){var seen={};a.forEach(function(x){seen[id(x)]=1});return a.concat(b.filter(function(x){return!seen[id(x)]}))};
   var L=function(k){return P(localStorage.getItem(k))},C=function(k){return P(d[k])},idf=function(x){return x.id};
   var o={};o[KEY]=JSON.stringify(m(L(KEY),C(KEY),idf));o[TXK]=JSON.stringify(m(L(TXK),C(TXK),idf));
   o[YK]=JSON.stringify(m(L(YK),C(YK),String));o[OBJKEY]=JSON.stringify(m(L(OBJKEY),C(OBJKEY),function(x){return x[0]}));o[ALK]=JSON.stringify(m(L(ALK),C(ALK),idf));o[ANK]=JSON.stringify(m(L(ANK),C(ANK),idf));o[CATK]=JSON.stringify(m(L(CATK),C(CATK),idf));o[NTK]=JSON.stringify(m(L(NTK),C(NTK),idf));
   var lm=localStorage.getItem(META);o[META]=(lm&&lm!=="{}"&&lm!=="null")?lm:(d[META]||"{}");
   applyCloud(o);localStorage.setItem(MERGED,"1");cloudReady=true;pushCloud();
  }else if(d&&!cloudEmpty&&!dirty){applyCloud(d);localStorage.setItem(MERGED,"1");cloudReady=true;setBadge("☁ Synced","ok")}
  else{localStorage.setItem(MERGED,"1");cloudReady=true;pushCloud()} /* cloud empty, or unsynced edits on this device */
 }).catch(function(){setBadge("☁ Offline (saved on this device only)","bad")});
}
/* ---------- hide / show for every report ---------- */
var RT={};try{RT=JSON.parse(localStorage.getItem("wfp_rt")||"{}")||{}}catch(e){}
function rtApply(sec,key){var h=!!RT[key],b=sec.querySelector(":scope>.rbody"),btn=sec.querySelector('[data-rt="'+key+'"]');if(b)b.classList.toggle("hidden",h);sec.classList.toggle("rcollapsed",h);if(btn)btn.textContent=h?"Show":"Hide"}
function repWrap(sec,key){
 if(!sec||sec.dataset.rw)return;sec.dataset.rw="1";
 var head=[].filter.call(sec.children,function(c){return c.classList.contains("bar")||c.tagName==="H2"})[0];if(!head)return;
 var bar=head,h2=head.tagName==="H2"?head:head.querySelector("h2");
 if(head.tagName==="H2"){bar=document.createElement("div");bar.className="bar"+(sec.classList.contains("noprint")?" noprint":"");bar.style.marginBottom="8px";sec.insertBefore(bar,head);bar.appendChild(head);head.style.margin="0"}
 var btn=document.createElement("button");btn.type="button";btn.className="noprint rtbtn";btn.dataset.rt=key;btn.title="Hide or show this section";
 h2.insertAdjacentElement("afterend",btn);
 var body=document.createElement("div");body.className="rbody";
 [].slice.call(sec.children).forEach(function(c){if(c!==bar)body.appendChild(c)});sec.appendChild(body);
 btn.onclick=function(){RT[key]=!RT[key];try{localStorage.setItem("wfp_rt",JSON.stringify(RT))}catch(e){}rtApply(sec,key)};
 rtApply(sec,key);
}
function secOf(txt){var h=[].filter.call(document.querySelectorAll("section.card h2"),function(x){return x.textContent.trim()===txt})[0];return h&&h.closest("section")}
repWrap(secOf("Report details"),"det");repWrap($("obDash"),"obd");repWrap(secOf("Office Budget report"),"obr");repWrap($("bmDash"),"bmd");repWrap(secOf("Budget Monitoring report"),"bmr");repWrap($("lgSec"),"lg");repWrap($("wfDash"),"wfd");repWrap(secOf("Work Financial Plan entries"),"wfr");repWrap($("alDash"),"alr");repWrap(secOf("Office Annual Budget records"),"anr");

/* ---------- WFP form: Clear entry + reset suggestions ---------- */
var SUGK="wfp_sug_hide";
function sugGet(){try{var o=JSON.parse(localStorage.getItem(SUGK)||"null");return{aip:(o&&o.aip)||[],act:(o&&o.act)||[]}}catch(e){return{aip:[],act:[]}}}
function sugSet(o){try{localStorage.setItem(SUGK,JSON.stringify(o))}catch(e){}$("alSugBack").classList.toggle("hidden",!(o.aip.length||o.act.length))}
function sugKnown(){return{aip:uniq(alloc.map(function(r){return r.aip}).concat(items.map(function(i){return i.aip}))),act:uniq(alloc.map(function(r){return r.act}).concat(items.map(function(i){return i.act})))}}
function fillSug(){
 var H=sugGet(),K=sugKnown(),o=function(a){return a.map(function(v){return'<option value="'+esc(v)+'"></option>'}).join("")};
 $("alAipList").innerHTML=o(K.aip.filter(function(v){return H.aip.indexOf(v)<0}));$("alActList").innerHTML=o(K.act.filter(function(v){return H.act.indexOf(v)<0}));$("alProgList").innerHTML=o(uniq(alloc.map(function(r){return r.prog})));$("alPcodeList").innerHTML=o(uniq(alloc.map(function(r){return r.pcode})));
 $("alSugBack").classList.toggle("hidden",!(H.aip.length||H.act.length));
}
function newIdentity(){["alAip","alAct","alObj","alProg","alPcode"].forEach(function(id){var i=$(id);i.name="f"+Math.random().toString(36).slice(2);i.setAttribute("autocomplete","off")})}
newIdentity();
$("alReset").onclick=function(){var k=sugKnown();alClear();sugSet(k);newIdentity();fillSug();$("alAip").focus()};
$("alSugBack").onclick=function(e){e.preventDefault();sugSet({aip:[],act:[]});fillSug()};
})();

/* ===== Choose which columns to include when printing ===== */
(function(){
var $=function(id){return document.getElementById(id)};
var REP={
 obPrint:{key:"ob",title:"Office Budget report",tables:[{label:"",sel:"table.ob"}]},
 bmPrint:{key:"bm",title:"Budget Monitoring",tables:[{label:"Transactions table",sel:"table.lg"}],note:"The Budget Monitoring report columns are chosen with \u201cShow / hide fields in this report\u201d on the page. Here you choose the columns of the Transactions table."},
 wfPrint:{key:"wf",title:"Work Financial Plan",tables:[{label:"",sel:"#wfTbl"}]},
 anPrint:{key:"an",title:"Office Annual Budget",tables:[{label:"",sel:"#anTbl"}]}
};
var pending=null,restore=[],orig=window.print.bind(window);

function grid(t){
 var occ=[],cells=[],n=0;
 [].forEach.call(t.rows,function(tr,r){
  occ[r]=occ[r]||[];var c=0;
  [].forEach.call(tr.cells,function(td){
   while(occ[r][c])c++;
   var cs=td.colSpan||1,rs=td.rowSpan||1;
   for(var i=0;i<rs;i++){occ[r+i]=occ[r+i]||[];for(var j=0;j<cs;j++)occ[r+i][c+j]=1}
   cells.push({el:td,c:c,span:cs,head:!!td.closest("thead")});
   c+=cs;if(c>n)n=c;
  });
 });
 return{cells:cells,n:n};
}
function cols(t){
 var g=grid(t),out=[];
 for(var c=0;c<g.n;c++){
  var names=[],skip=false;
  g.cells.forEach(function(x){
   if(!x.head||c<x.c||c>=x.c+x.span)return;
   if(x.el.classList.contains("act")){skip=true;return}
   var s=x.el.textContent.replace(/\s+/g," ").trim();if(s&&names.indexOf(s)<0)names.push(s);
  });
  if(!skip)out.push({c:c,name:names.join(" \u2013 ")||("Column "+(c+1))});
 }
 return out;
}
function load(k){try{return JSON.parse(localStorage.getItem("wfp_print_cols_"+k))||[]}catch(e){return[]}}
function store(k,v){try{localStorage.setItem("wfp_print_cols_"+k,JSON.stringify(v))}catch(e){}}

function hide(t,hidden){
 var g=grid(t);
 g.cells.forEach(function(x){
  var h=0;for(var i=x.c;i<x.c+x.span;i++)if(hidden.indexOf(i)>=0)h++;
  if(!h)return;
  var el=x.el;
  if(h>=x.span){restore.push([el,el.style.display,null]);el.style.display="none"}
  else{restore.push([el,null,x.span]);el.colSpan=x.span-h}
 });
}
function undo(){
 restore.forEach(function(r){if(r[1]!==null)r[0].style.display=r[1];else r[0].colSpan=r[2]});
 restore=[];
}
window.addEventListener("afterprint",undo);

function dlg(){
 var d=$("prnDlg");if(d)return d;
 d=document.createElement("dialog");d.id="prnDlg";document.body.appendChild(d);return d;
}
function open(def){
 var d=dlg(),h='<h2 style="margin:0 0 4px">Print \u2013 choose columns</h2><p class="fsum" style="margin:0 0 8px">'+def.title+'. Tick the columns to include in the printed report. Your choice is remembered.</p>';
 if(def.note)h+='<p class="fsum" style="margin:0 0 8px">'+def.note+'</p>';
 var groups=[];
 def.tables.forEach(function(tb,ti){
  var t=document.querySelector(tb.sel);if(!t)return;
  var cs=cols(t);if(!cs.length)return;
  var off=load(def.key+"_"+ti);
  groups.push({t:t,cs:cs});
  if(tb.label)h+='<h3 style="margin:10px 0 6px;font-size:14px;color:var(--brand2)">'+tb.label+'</h3>';
  h+='<div class="pcgrid" data-ti="'+ti+'">'+cs.map(function(x){
   return'<label class="pcl"><input type="checkbox" data-c="'+x.c+'" data-n="'+x.name.replace(/"/g,"&quot;")+'"'+(off.indexOf(x.name)<0?" checked":"")+'> '+x.name.replace(/</g,"&lt;")+'</label>'}).join("")+'</div>';
 });
 if(!groups.length){orig();return}
 h+='<div class="pcerr err" id="pcErr"></div><div class="btns" style="justify-content:flex-end"><button type="button" id="pcAll" style="margin-right:auto">Select all</button><button type="button" id="pcNone">Clear all</button><button type="button" id="pcCancel">Cancel</button><button type="button" class="p" id="pcGo">Print</button></div>';
 d.innerHTML=h;
 var boxes=function(){return[].slice.call(d.querySelectorAll("input[type=checkbox]"))};
 $("pcAll").onclick=function(){boxes().forEach(function(b){b.checked=true})};
 $("pcNone").onclick=function(){boxes().forEach(function(b){b.checked=false})};
 $("pcCancel").onclick=function(){d.close()};
 $("pcGo").onclick=function(){
  var ok=true;
  d.querySelectorAll(".pcgrid").forEach(function(gr){if(!gr.querySelector("input:checked"))ok=false});
  if(!ok){$("pcErr").textContent="Select at least one column in each table.";return}
  d.querySelectorAll(".pcgrid").forEach(function(gr){
   var ti=+gr.dataset.ti,t=groups[ti].t,off=[],hid=[];
   gr.querySelectorAll("input").forEach(function(b){if(!b.checked){off.push(b.dataset.n);hid.push(+b.dataset.c)}});
   store(def.key+"_"+ti,off);hide(t,hid);
  });
  d.close();
  setTimeout(function(){orig();setTimeout(undo,1500)},50);
 };
 d.showModal();
}
document.addEventListener("click",function(e){
 var b=e.target.closest&&e.target.closest("button");
 pending=(b&&REP[b.id])||null;
 if(pending)setTimeout(function(){pending=null},0);
},true);
window.print=function(){
 if(pending){var d=pending;pending=null;open(d)}else orig();
};
})();
}

/* ---------- 3) SIGN-IN + ROLES ---------- */
/* Authentication + roles: admin = full control, everyone else = viewer (read-only) */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var loaded = false, auth;
  var MSG = {
    "auth/invalid-credential": "Wrong email or password.", "auth/wrong-password": "Wrong email or password.",
    "auth/user-not-found": "Wrong email or password.", "auth/invalid-email": "Enter a valid email address.",
    "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
    "auth/network-request-failed": "No internet connection.", "auth/user-disabled": "This account is disabled."
  };
  function say(e) { $("lgErr").textContent = typeof e === "string" ? e : (MSG[e.code] || e.message); }

  try { firebase.initializeApp(window.FIREBASE_CONFIG); auth = firebase.auth(); }
  catch (e) { $("login").classList.add("ready"); say("Could not start sign-in: " + e.message); return; }

  $("loginForm").onsubmit = function (ev) {
    ev.preventDefault(); say(""); $("lgBtn").disabled = true;
    auth.signInWithEmailAndPassword($("lgEmail").value.trim(), $("lgPw").value)
      .catch(say).then(function () { $("lgBtn").disabled = false; });
  };
  $("lgShow").onclick = function () {
    var p = $("lgPw"), show = p.type === "password"; p.type = show ? "text" : "password"; this.textContent = show ? "Hide" : "Show";
  };
  $("lgForgot").onclick = function (ev) {
    ev.preventDefault(); var em = $("lgEmail").value.trim();
    if (!em) { say("Type your email first, then click Forgot password."); return; }
    auth.sendPasswordResetEmail(em).then(function () { say(""); alert("Password reset email sent to " + em); }).catch(say);
  };
  $("signOut").onclick = function () { auth.signOut().then(function () { location.reload(); }); };

  auth.onAuthStateChanged(function (u) {
    $("login").classList.add("ready");
    if (!u) { document.body.classList.remove("authed"); return; }
    var admins = (window.ADMIN_EMAILS || []).map(function (x) { return x.toLowerCase(); });
    var admin = admins.indexOf((u.email || "").toLowerCase()) > -1;
    window.APP_ROLE = admin ? "admin" : "viewer"; window.APP_USER = u;
    document.body.classList.add("authed", "role-" + window.APP_ROLE);
    $("whoChip").textContent = (admin ? "Admin · " : "Viewer (view-only) · ") + u.email;
    $("whoChip").className = "chip" + (admin ? "" : " v");
    if (!admin) {   /* hide whole form cards that contain editing buttons */
      ["btnTx", "alSave", "anSave", "btnSave"].forEach(function (id) {
        var b = $(id), c = b && b.closest("section"); if (c) c.classList.add("vh");
      });
    }
    $("lgPw").value = "";
    if (!loaded) {   /* start the main app only after sign-in */
      loaded = true; startApp();
    }
  });
})();

/* ---------- 4) Sticky table headers: offset 2nd header row under the 1st ---------- */
(function () {
  var t = null;
  function fix() {
    document.querySelectorAll(".wrap thead").forEach(function (h) {
      var top = 0;
      for (var i = 0; i < h.rows.length; i++) {
        var r = h.rows[i];
        for (var j = 0; j < r.cells.length; j++) r.cells[j].style.top = top + "px";
        top += r.getBoundingClientRect().height;
      }
    });
  }
  function later() { clearTimeout(t); t = setTimeout(fix, 60); }
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("resize", later);
  later();
})();
