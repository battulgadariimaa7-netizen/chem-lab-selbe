// A guide added to every exam paper page, so a student always sees what to do next in a simulation, and does
// each experiment in three parts: the simulation, the same experiment for real in the lab, and a comparison.
//
// - In each list of simulation steps the next step is highlighted and the later ones are dimmed, and a line
//   above the list says which step to do now. When the page refuses a step, its message stays on that line.
// - After each simulation's results table comes a card to write the real readings in, a copy of the same
//   table, and a comparison of the two with the student's explanation. They are kept in this site's storage.
//
// The page runs in a frame of the same site, so this is plain script and style written into the page; it
// loads nothing from elsewhere. Report capture reads the cards back (see examCapture.ts).
import type { Language } from '../types/chemistry';

/** Where the real readings and explanations are kept: { paperId: { cardKey: { vals, reason } } }. */
export const realStorageKey = 'chem_lab_exam_real';

const style = `<style id="g-style">
ol.steps li.g-now{background:rgba(245,158,11,.13);outline:2px solid #f59e0b;outline-offset:2px;border-radius:8px;padding:4px 6px}
ol.steps li.g-now .btn:not(.ghost){background:var(--accent);border-color:var(--accent);color:#fff;animation:g-pulse 1.6s ease-in-out infinite}
ol.steps li:not(.g-now) .btn.primary{background:var(--paper);border-color:var(--line);color:var(--ink)}
ol.steps li.g-later{opacity:.5}
ol.steps li.g-done{color:var(--ok)}
ol.steps li.g-done::marker{content:"✓  "}
ol.steps li.g-flash{animation:g-flash .5s ease-in-out 3}
@keyframes g-pulse{0%,100%{box-shadow:0 0 0 0 rgba(245,158,11,.55)}50%{box-shadow:0 0 0 5px rgba(245,158,11,0)}}
@keyframes g-flash{50%{background:rgba(245,158,11,.4)}}
.g-ban{margin:.4em 0 .6em;padding:8px 10px;border-radius:8px;border:1px solid rgba(245,158,11,.55);background:rgba(245,158,11,.08);font-size:.92rem;line-height:1.4}
.g-ban .g-strip{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;font-size:.78rem;margin-bottom:4px}
.g-ban .g-strip span,.g-ban .g-strip button{border:1px solid var(--line);border-radius:999px;padding:1px 8px;background:var(--paper);color:var(--ink);font:inherit;cursor:default}
.g-ban .g-strip button{cursor:pointer}
.g-ban .g-strip .on{background:var(--accent);border-color:var(--accent);color:#fff}
.g-ban .g-ok{color:var(--ok)}
.g-ban .g-warn{margin-top:4px;color:var(--warn);font-weight:600}
.realx h3 .g-num{display:inline-block;min-width:1.5em;text-align:center;border-radius:999px;background:var(--accent);color:#fff;margin-right:6px;font-size:.85em}
.realx details>summary{cursor:pointer;font-weight:600;color:var(--accent);margin:.3em 0}
.realx .g-cmp table{width:100%;border-collapse:collapse;font-size:.9rem}
.realx .g-cmp th,.realx .g-cmp td{border-bottom:1px solid var(--line);padding:4px 6px;text-align:left;vertical-align:top}
.realx .g-cmp .same{color:var(--ok);font-weight:600}
.realx .g-cmp .diff{color:var(--warn);font-weight:600}
.realx textarea.g-reason{width:100%;min-height:5em;margin-top:4px}
@media print{.g-ban{display:none}}
</style>`;

const messages = {
  en: {
    sim: '① Simulation',
    real: '② Real experiment',
    compare: '③ Compare',
    now: 'Do now',
    allDone: 'All steps are done. Read your results and write them in the table.',
    free: 'Press the buttons in order, from the top down. Read the instruments and write what you see in the table yourself.',
    first: 'First do «{step}».',
    realTitle: 'Real experiment',
    realText:
      'After practising in the simulation, do the same experiment in the lab with your teacher’s permission, and write what you really measured in this copy of the table.',
    open: '✍ Write the readings of your real experiment',
    realTextObs: 'After practising in the simulation, do the same tests in the lab with your teacher’s permission, and write what you really saw.',
    obs: 'What you saw in the real experiment, test by test',
    obsCompare: 'Compare what you saw for real with the simulation: which observations were the same, which were different, and why?',
    compareTitle: 'Compare the simulation and the real experiment',
    compareEmpty: 'Fill in the simulation table and your real readings, and they are compared here.',
    quantity: 'Quantity',
    simulation: 'Simulation',
    realCol: 'Real',
    difference: 'Difference',
    same: 'same',
    different: 'different',
    reason: 'Why are they different? Think about the precision of your apparatus, heat or gas lost, reading scales, and the reagents. How would you improve the experiment?',
    reasonShort: 'Why they differ',
    from: 'from',
  },
  mn: {
    sim: '① Симуляц',
    real: '② Бодит туршилт',
    compare: '③ Харьцуулах',
    now: 'Одоо хий',
    allDone: 'Бүх алхам дууслаа. Заалтаа уншаад хүснэгтэд бич.',
    free: 'Товчнуудыг дээрээс доош дарааллаар нь дар. Багажийн заалт, ажигласан зүйлээ өөрөө уншиж хүснэгтэд бич.',
    first: 'Эхлээд «{step}» алхмыг хий.',
    realTitle: 'Бодит туршилт',
    realText:
      'Симуляцаар дадлага хийсний дараа багшийн зөвшөөрлөөр лабораторид яг ийм туршилтыг хийж, бодитоор хэмжсэн заалтаа хүснэгтийн энэ хуулбарт бич.',
    open: '✍ Бодит туршилтынхаа заалтыг бичих',
    realTextObs: 'Симуляцаар дадлага хийсний дараа багшийн зөвшөөрлөөр лабораторид яг ийм сорилуудыг хийж, бодитоор ажигласнаа бич.',
    obs: 'Бодит туршилтад юу ажигласнаа сорил тус бүрээр бич',
    obsCompare: 'Бодитоор ажигласнаа симуляцынхтай харьцуул: аль нь таарч, аль нь ялгаатай байв, яагаад?',
    compareTitle: 'Симуляц ба бодит туршилтыг харьцуулах',
    compareEmpty: 'Симуляцын хүснэгт болон бодит заалтаа бөглөхөд энд харьцуулагдана.',
    quantity: 'Хэмжигдэхүүн',
    simulation: 'Симуляц',
    realCol: 'Бодит',
    difference: 'Зөрүү',
    same: 'таарсан',
    different: 'ялгаатай',
    reason: 'Яагаад ялгаатай гарсан бэ? Багажийн нарийвчлал, дулаан эсвэл хий алдагдах, хуваарь унших, урвалжийн талаар бод. Туршилтаа хэрхэн сайжруулах вэ?',
    reasonShort: 'Зөрүүний шалтгаан',
    from: '',
  },
};

const script = (language: Language, paperId: string) => `<script>
(function(){
"use strict";
var M=${JSON.stringify(messages[language])},PAPER=${JSON.stringify(paperId)},KEY=${JSON.stringify(realStorageKey)};
var FIELDS='input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=hidden]):not([type=file]),select,textarea';
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function txt(el){return el?String(el.textContent||"").replace(/\\s+/g," ").trim():"";}
function all(sel,root){return Array.prototype.slice.call((root||document).querySelectorAll(sel));}
function load(){try{return JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch(e){return {};}}
function saved(key){var a=load();return (a[PAPER]&&a[PAPER][key])||{};}
function keep(key,patch){var a=load();var p=a[PAPER]||{};var c=p[key]||{};for(var k in patch)c[k]=patch[k];p[key]=c;a[PAPER]=p;try{localStorage.setItem(KEY,JSON.stringify(a));}catch(e){}}

/* ---------- the steps of each simulation ---------- */
function stepLists(){return all("ol.steps").filter(function(ol){return !!ol.querySelector(":scope > li button");});}
function stepsOf(ol){return Array.prototype.filter.call(ol.children,function(li){return li.tagName==="LI"&&!!li.querySelector("button");});}
function tracked(ol){return !!ol.querySelector(":scope > li[data-s]");}
function current(ol){var st=stepsOf(ol),i;
  if(tracked(ol)){for(i=0;i<st.length;i++)if(!st[i].classList.contains("done"))return i;return -1;}
  var last=-1;st.forEach(function(li,j){if(li.classList.contains("g-done"))last=j;});return last+1<st.length?last+1:-1;}
function stepName(li){
  var main=all("button:not(.ghost)",li),s="";
  if(main.length>1){var c=li.cloneNode(true);all("button, .small, .muted",c).forEach(function(x){x.remove();});s=txt(c).replace(/[:：]\\s*$/,"");if(s.length<4)s="";}
  if(!s)s=txt(main[0]||li.querySelector("button"))||txt(li);
  return s.length>80?s.slice(0,78)+"…":s;}

var toastAt=0,toastMsg="",toastEl=document.getElementById("toast");
if(toastEl)new MutationObserver(function(){if(toastEl.classList.contains("show")){toastAt=Date.now();toastMsg=txt(toastEl);}}).observe(toastEl,{attributes:true,attributeFilter:["class"],childList:true,characterData:true,subtree:true});

document.addEventListener("click",function(e){
  // In a simulation without a list of steps, a refused button leaves its message on the card's line.
  var fb=e.target.closest&&e.target.closest("button");
  var free=fb&&!fb.closest("ol.steps, .realx, .g-ban")?fb.closest(".card"):null;
  if(free&&isSim(free)&&!free.querySelector("ol.steps > li button")){var at0=Date.now();
    setTimeout(function(){free._gWarn=toastAt>=at0?toastMsg:"";free._gWarnAt=Date.now();schedule();},160);return;}
  var b=e.target.closest&&e.target.closest("ol.steps > li button");if(!b)return;
  var li=b.closest("li"),ol=li.parentElement,at=Date.now();
  setTimeout(function(){
    var st=stepsOf(ol),cur=current(ol);
    if(toastAt>=at){
      var hint=cur>=0&&st[cur]!==li?" → "+M.first.replace("{step}",stepName(st[cur])):"";
      ol._gWarn=toastMsg+hint;ol._gWarnAt=Date.now();
      if(cur>=0&&st[cur]!==li){st[cur].classList.remove("g-flash");void st[cur].offsetWidth;st[cur].classList.add("g-flash");}
    }else{
      ol._gWarn="";
      if(!tracked(ol)){
        if(b.classList.contains("ghost")&&st.indexOf(li)===st.length-1)st.forEach(function(s){s.classList.remove("g-done");});
        else li.classList.add("g-done");
      }
    }
    schedule();
  },160);
},true);

function banner(ol){
  var st=stepsOf(ol),cur=current(ol);
  st.forEach(function(li,i){li.classList.toggle("g-now",i===cur);li.classList.toggle("g-later",cur>=0&&i>cur);});
  var ban=ol.previousElementSibling;
  if(!ban||!ban.classList.contains("g-ban")){ban=document.createElement("div");ban.className="g-ban";ol.parentNode.insertBefore(ban,ol);jump(ban,ol);}
  var now=cur>=0?"<b>👉 "+esc(M.now)+": "+(cur+1)+".</b> «"+esc(stepName(st[cur]))+"»":"<b class=\\"g-ok\\">✓ "+esc(M.allDone)+"</b>";
  var warn=ol._gWarn&&Date.now()-(ol._gWarnAt||0)<8000?"<div class=\\"g-warn\\">⚠ "+esc(ol._gWarn)+"</div>":"";
  var html=stripHtml()+"<div>"+now+"</div>"+warn;
  if(ban._k!==html){ban._k=html;ban.innerHTML=html;}
  if(warn){clearTimeout(ol._gT);ol._gT=setTimeout(schedule,8100);}
}

/* The three parts, with buttons that go to the real experiment and the comparison of this question. */
function stripHtml(){return "<div class=\\"g-strip\\"><span class=\\"on\\">"+esc(M.sim)+"</span>→<button type=\\"button\\" data-gojump=\\"real\\">"+esc(M.real)+"</button>→<button type=\\"button\\" data-gojump=\\"compare\\">"+esc(M.compare)+"</button></div>";}
function jump(ban,from){ban.addEventListener("click",function(e){var go=e.target.closest("[data-gojump]");if(!go)return;
  var sec=from.closest("section.tab"),r=sec?sec.querySelector(".realx"):null;if(!r)return;
  var d=r.querySelector("details");if(d&&go.getAttribute("data-gojump")==="real")d.open=true;
  (go.getAttribute("data-gojump")==="compare"?r.querySelector(".g-cmp")||r:r).scrollIntoView({behavior:"smooth",block:"start"});});}

/* A simulation without a list of steps gets the same line, with what to do in general. */
function freeBanner(card){
  var ban=card.querySelector(":scope > .g-ban");
  if(!ban){ban=document.createElement("div");ban.className="g-ban";var h=card.querySelector(":scope > h3, :scope > .qhead");
    if(h)h.parentNode.insertBefore(ban,h.nextSibling);else card.insertBefore(ban,card.firstChild);jump(ban,card);}
  var warn=card._gWarn&&Date.now()-(card._gWarnAt||0)<8000?"<div class=\\"g-warn\\">⚠ "+esc(card._gWarn)+"</div>":"";
  var html=stripHtml()+"<div>👉 "+esc(M.free)+"</div>"+warn;
  if(ban._k!==html){ban._k=html;ban.innerHTML=html;}
  if(warn){clearTimeout(card._gT);card._gT=setTimeout(schedule,8100);}
}

/* ---------- the real experiment and the comparison ---------- */
function valueOf(f){if(f.tagName==="SELECT")return f.value?txt(f.selectedOptions[0]):"";return String(f.value||"").trim();}
function num(s){var c=String(s).replace(/−|–/g,"-").replace(",",".").replace(/\\s+/g,"");var m=/^[+-]?(\\d+\\.?\\d*|\\.\\d+)/.exec(c);return m&&m[0].length>=c.replace(/[a-zA-Zа-яА-Я°%³\\/]+$/,"").length?parseFloat(m[0]):NaN;}
function dpOf(s){var m=/\\.(\\d+)/.exec(String(s));return m?m[1].length:0;}
/* A card is a simulation by its list of steps, its controls, or its title with buttons in it. */
function isSim(card){if(card.classList.contains("realx"))return false;if(card.querySelector("ol.steps > li button, .grid-sim"))return true;
  var h=card.querySelector("h3");return !!h&&/simulation|симуляци|test bench|туршилтын ширээ|titration|титрлэлт/i.test(txt(h))&&!!card.querySelector("button");}
function tableOf(card){return all("table",card).filter(function(t){return !!t.querySelector(FIELDS)&&!t.closest(".realx, .grid-sim, .gtools, #wb, details.teach");})[0]||null;}
function heading(cell,table){
  var tr=cell.parentElement,cells=Array.prototype.slice.call(tr.children),ci=cells.indexOf(cell);
  var row=cells[0]&&cells[0]!==cell?(cells[0].querySelector(FIELDS)?valueOf(cells[0].querySelector(FIELDS)):txt(cells[0])):"";
  var top=table.querySelector("tr"),col="";
  var data=all(FIELDS,tr).filter(function(f){return !headCell(f,table);}).length;
  if(top&&top!==tr&&data>1){var h=top.children[ci];if(h)col=h.querySelector(FIELDS)?valueOf(h.querySelector(FIELDS)):txt(h);}
  var s=[row,col].filter(Boolean).join(" · ");return s.length>70?s.slice(0,68)+"…":s;}
function headCell(f,table){var cell=f.closest("td,th");if(!cell)return false;var tr=cell.parentElement;return cell.tagName==="TH"||tr===table.querySelector("tr")||tr.firstElementChild===cell;}

/* The card goes after the results card; with no results table, the real observations are written in words. */
function buildCard(anchor,key,title,withTable){
  var card=document.createElement("div");card.className="card realx";card.setAttribute("data-nopersist","");card.setAttribute("data-gkey",key);
  card.innerHTML="<div class=\\"qhead\\"><h3><span class=\\"g-num\\">2</span>"+esc(M.realTitle)+(title?" · "+esc(title):"")+"</h3></div>"+
    (withTable
      ?"<p class=\\"small muted\\">"+esc(M.realText)+"</p><details><summary>"+esc(M.open)+"</summary><div class=\\"tablewrap g-real\\"></div></details>"
      :"<p class=\\"small muted\\">"+esc(M.realTextObs)+"</p><label class=\\"small\\"><b>"+esc(M.obs)+"</b><textarea class=\\"g-reason g-obs\\"></textarea></label>")+
    "<div class=\\"qhead\\" style=\\"margin-top:.8em\\"><h3><span class=\\"g-num\\">3</span>"+esc(M.compareTitle)+"</h3></div>"+
    (withTable?"<div class=\\"g-cmp\\"></div>":"")+
    "<label class=\\"small\\"><b>"+esc(withTable?M.reason:M.obsCompare)+"</b><textarea class=\\"g-reason g-why\\"></textarea></label>";
  ["input","change","keydown","keyup","click"].forEach(function(t){card.addEventListener(t,function(e){e.stopPropagation();});});
  var reason=card.querySelector(".g-why");reason.value=saved(key).reason||"";
  reason.addEventListener("input",function(){keep(key,{reason:reason.value});});
  var obs=card.querySelector(".g-obs");
  if(obs){obs.value=saved(key).obs||"";obs.addEventListener("input",function(){keep(key,{obs:obs.value});});}
  card.addEventListener("input",function(e){var f=e.target;if(!f.hasAttribute("data-ri"))return;var vals=saved(key).vals||{};vals[f.getAttribute("data-ri")]=f.value;keep(key,{vals:vals});compare(card);});
  card.addEventListener("change",function(e){var f=e.target;if(!f.hasAttribute("data-ri"))return;var vals=saved(key).vals||{};vals[f.getAttribute("data-ri")]=f.value;keep(key,{vals:vals});compare(card);});
  anchor.parentNode.insertBefore(card,anchor.nextSibling);
  return card;
}
function fillCopy(card){
  var table=tableOf(card._res);if(!table)return;var src=all(FIELDS,table);
  if(card._n===src.length&&card._t===table)return;
  card._n=src.length;card._t=table;
  var copy=table.cloneNode(true);copy.removeAttribute("id");
  all("[id]",copy).forEach(function(el){el.removeAttribute("id");});
  all("*",copy).forEach(function(el){Array.prototype.slice.call(el.attributes).forEach(function(a){if(/^on/i.test(a.name)||/^data-(?!ri)/.test(a.name)||a.name==="name"||a.name==="for")el.removeAttribute(a.name);});});
  var vals=saved(card.getAttribute("data-gkey")).vals||{};
  all(FIELDS,copy).forEach(function(f,i){f.setAttribute("data-ri",String(i));f.removeAttribute("readonly");f.removeAttribute("disabled");
    var v=vals[i]!=null?vals[i]:(headCell(src[i],table)?src[i].value:"");
    if(f.tagName==="SELECT"){f.value=v;}else{f.value=v;f.setAttribute("value","");}});
  var box=card.querySelector(".g-real");box.innerHTML="";box.appendChild(copy);
  if(Object.keys(vals).length)card.querySelector("details").open=true;
}
function compare(card){
  var table=tableOf(card._res),box=card.querySelector(".g-cmp");if(!table)return;
  var src=all(FIELDS,table),mine=all("[data-ri]",card),rows=[],vals=saved(card.getAttribute("data-gkey")).vals||{};
  src.forEach(function(f,i){
    var r=mine[i];if(!r)return;
    // Headings follow what the student wrote in the simulation table until they are changed here.
    if(headCell(f,table)){if(vals[i]==null&&r.value!==f.value)r.value=f.value;return;}
    var s=valueOf(f),v=r.tagName==="SELECT"?(r.value?txt(r.selectedOptions[0]):""):String(r.value||"").trim();if(!s&&!v)return;
    var a=num(s),b=num(v),d="";
    if(isFinite(a)&&isFinite(b)){var dp=Math.max(dpOf(s),dpOf(v));var diff=b-a;
      var pct=a?Math.abs(diff/a*100):0;
      d=(diff>0?"+":diff<0?"−":"±")+Math.abs(diff).toFixed(dp)+(a?" ("+(diff>0?"+":diff<0?"−":"±")+pct.toFixed(pct<1?2:1)+"%)":"");}
    else if(s&&v)d=s.toLowerCase()===v.toLowerCase()?"<span class=\\"same\\">✓ "+esc(M.same)+"</span>":"<span class=\\"diff\\">≠ "+esc(M.different)+"</span>";
    if(d&&d.charAt(0)!=="<")d=esc(d);
    rows.push("<tr><td>"+esc(heading(f.closest("td,th")||f,table)||"#"+(i+1))+"</td><td>"+esc(s||"—")+"</td><td>"+esc(v||"—")+"</td><td>"+(d||"—")+"</td></tr>");
  });
  var html=rows.length?"<table><thead><tr><th>"+esc(M.quantity)+"</th><th>"+esc(M.simulation)+"</th><th>"+esc(M.realCol)+"</th><th>"+esc(M.difference)+"</th></tr></thead><tbody>"+rows.join("")+"</tbody></table>":"<p class=\\"small muted\\">"+esc(M.compareEmpty)+"</p>";
  if(box._k!==html){box._k=html;box.innerHTML=html;}
}
function realCards(){
  all("section.tab[id^=\\"tab-q\\"]").forEach(function(sec){
    var cards=Array.prototype.filter.call(sec.children,function(c){return c.classList&&c.classList.contains("card")&&!c.classList.contains("realx");});
    var n=0;
    cards.forEach(function(card,i){
      if(!isSim(card))return;
      if(!card.querySelector("ol.steps > li button"))freeBanner(card);
      var res=null,last=card;for(var j=i;j<cards.length;j++){if(j>i&&isSim(cards[j]))break;last=cards[j];if(tableOf(cards[j])){res=cards[j];break;}}
      var title=txt(card.querySelector("h3")).replace(/\\s*(Simulation|Симуляци|Симуляц)\\s*$/i,"").replace(/^\\s*\\d+\\.\\s*/,"");
      var key,have;
      if(!res){key=sec.id+"#obs"+i;have=sec.querySelector(".realx[data-gkey=\\""+key+"\\"]");if(!have)buildCard(last,key,title,false);return;}
      n++;key=sec.id+"#"+n;have=sec.querySelector(".realx[data-gkey=\\""+key+"\\"]");
      if(!have)have=buildCard(res,key,title,true);
      have._res=res;fillCopy(have);compare(have);
    });
  });
}

var queued=false;
function schedule(){if(queued)return;queued=true;requestAnimationFrame(function(){queued=false;try{stepLists().forEach(banner);realCards();}catch(e){}});}
new MutationObserver(function(list){
  for(var i=0;i<list.length;i++){var t=list[i].target;if(t.nodeType===1&&(t.closest(".g-ban")||t.closest(".g-cmp")))continue;schedule();return;}
}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
document.addEventListener("input",function(e){if(!(e.target.closest&&e.target.closest(".realx")))schedule();});
document.addEventListener("change",function(e){if(!(e.target.closest&&e.target.closest(".realx")))schedule();});
schedule();
})();
</script>`;

/** Writes the guide into an exam paper page. */
export const addExamGuide = (page: string, language: Language, paperId: string) =>
  page.replace('</head>', () => `${style}</head>`).replace('</body>', () => `${script(language, paperId)}</body>`);
