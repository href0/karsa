const o=document.getElementById("o"),f=document.getElementById("f"),out=[],log=(...a)=>{out.push(a.map(x=>typeof x==="string"?x:JSON.stringify(x)).join(" "));o.textContent=out.join("\n")};
const wait=(ms)=>new Promise(r=>setTimeout(r,ms)),q=new URLSearchParams(location.search);
const PAGES={new:"new/blueprint/index.html",lereng:"../examples/lereng/studio/index.html",raka:"../examples/raka-pos/blueprint/index.html",rantang:"../examples/rantang/blueprint/index.html"};
async function open(name,w,h,extra=""){const i=document.createElement("iframe");i.style=`border:1px solid;width:${w}px;height:${h}px;display:block`;const ok=new Promise(r=>i.onload=r);i.src=PAGES[name]+extra;f.replaceChildren(i);await ok;await i.contentDocument.fonts.ready;await wait(150);return i}
const T={async widths(){for(const n of ["new","lereng"])for(const w of [320,360,390,430,721,800,1024]){const i=await open(n,w,800),W=i.contentWindow,d=i.contentDocument,b=d.body,h=d.documentElement;
 const outside=[...d.querySelectorAll("#bar *, #dock, #dock *, #imp, #imp *, #insp, #grab")].filter(e=>{const r=e.getBoundingClientRect();return r.width&&W.getComputedStyle(e).visibility!=="hidden"&&(r.right>W.innerWidth+.5||r.left<-.5)}).map(e=>(e.id||e.className||e.tagName)+":"+Math.round(e.getBoundingClientRect().right)).slice(0,6);
 const m=d.querySelector("main");for(const e of[b,h,m])e.scrollLeft=500;W.scrollTo(500,0);const s=Math.max(b.scrollLeft,h.scrollLeft,m.scrollLeft,W.scrollX);log(n,w,"shift",s,"outside",outside)}}};

const still=async(n)=>{let a="",k=0;for(let i=0;i<60&&k<3;i++){await wait(80);const b=n.style.transform;k=a===b?k+1:0;a=b}};
const near=(a,b)=>{const n=(t)=>t.match(/-?\d[\d.e-]*/g).map(Number);const x=n(a),y=n(b);return x.every((v,k)=>Math.abs(v-y[k])<.01)};
T.filter=async()=>{for(const [name,scr,id] of q.has("p")?[[q.get("p"),q.get("s"),q.get("id")]]:[["lereng","scr-04","BR-03"],["raka","scr-01","BR-03"],["rantang","scr-01","BR-03"]])for(const w of [1280,390]){
 const i=await open(name,w,800),W=i.contentWindow,d=i.contentDocument,$=(x)=>d.getElementById(x),world=$("world"),act=()=>{const a=d.activeElement;return a.id||a.dataset.k||a.tagName};
 const key=(k)=>d.activeElement.dispatchEvent(new W.KeyboardEvent("keydown",{key:k,bubbles:true,cancelable:true}));
 const tap=(sel)=>{const n=d.querySelector(sel);n.focus();n.click()};
 for(const how of ["find+Escape","find+button","inspector+Escape","inspector+button"]){
  if(w<=1040)$("tbtn").click();await wait(300);
  tap(`#list [data-k="open:${scr}"]`);await still(world);tap('#dock [data-k="in"], #dock [data-k="full"]');await wait(50);
  if(w<=1040&&!d.body.classList.contains("sheet"))d.querySelector("#grab").click();
  const before=world.style.transform,title=d.querySelector("#insp h2").textContent;
  if(how.startsWith("find")){if(w<=1040)$("tbtn").click();await wait(300);$("find").focus();$("find").value=id;$("find").dispatchEvent(new W.Event("input",{bubbles:true}));key("Enter")}
  else tap(`#insp [data-k="trace:${scr.toUpperCase()}"]`);
  await still(world);
  const bar=$("imp").textContent,lit=[...d.querySelectorAll(".k-bw.hit")].map(n=>n.dataset.b),r=$("imp").getBoundingClientRect(),fits=r.left>=0&&r.right<=W.innerWidth,moved=!near(world.style.transform,before);
  $("imp").querySelector('[data-k="fithit"]').click();await still(world);const far=!near(world.style.transform,before);
  if(how.endsWith("button")){const b=$("imp").querySelector('[data-k="untrace"]');b.focus();b.click()}
  else{let n=0;while(!$("imp").hidden&&n<3){key("Escape");n++;await wait(20)}if(n!==1)log("  Escape presses",n)}
  await still(world);
  log(name,w,how,"| bar:",bar,"fits",fits,"| lit",lit.length<16?lit:lit.length,"| moved",moved,far,"| back:",near(world.style.transform,before),"same title",d.querySelector("#insp h2").textContent===title,"cleared",$("imp").hidden&&!world.classList.contains("tr"),"focus",act());
  $("find").value="";$("find").dispatchEvent(new W.Event("input",{bubbles:true}));
  if(d.body.classList.contains("sheet"))d.querySelector("#grab").click();
 }}};

T.look=async()=>{const i=await open(q.get("p"),+q.get("w"),+q.get("h"),q.get("hash")||""),W=i.contentWindow,d=i.contentDocument;if(q.has("dark"))d.documentElement.dataset.theme="dark";for(const k of (q.get("k")||"").split(",").filter(Boolean)){const b=d.createElement("button");b.dataset.k=k;d.body.append(b);b.click();b.remove();await wait(700)}o.textContent=""};

T.canvas=async()=>{for(const [name,scr,id] of [["lereng","rules","BR-03"],["rantang","prd-business-rules","BR-02"]])for(const w of [1280,390]){
 const i=await open(name,w,800),W=i.contentWindow,d=i.contentDocument,$=(x)=>d.getElementById(x),world=$("world"),V=$("cv");V.setPointerCapture=()=>{};
 const tapAt=(x,y)=>{const t=d.elementFromPoint(x,y);for(const k of["pointerdown","pointerup"])t.dispatchEvent(new W.PointerEvent(k,{bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:1,pointerType:"mouse",button:0,buttons:k==="pointerdown"?1:0}))};
 d.querySelector("#tbtn").focus();const b=d.createElement("button");b.dataset.k="open:"+scr;d.body.append(b);b.click();b.remove();await still(world);
 for(let n=0;n<6;n++){d.querySelector('#dock [data-k="in"]').click()}await still(world);
 const chip=()=>[...d.querySelectorAll(`.k-bw[data-b="${scr}"] .k-id[data-id="${id}"]`)][0],vr=V.getBoundingClientRect();
 let r=chip().getBoundingClientRect();V.dispatchEvent(new W.WheelEvent("wheel",{bubbles:true,cancelable:true,deltaX:r.left-vr.left-90,deltaY:r.top-vr.top-300}));await still(world);
 r=chip().getBoundingClientRect();const before=world.style.transform;tapAt(r.left+r.width/2,r.top+r.height/2);await still(world);const opened=$("imp").textContent,stayed=near(world.style.transform,before);
 d.querySelector('#dock [data-k="all"]').click();await still(world);
 let spot=null;for(let y=vr.top+140;y<vr.bottom-160&&!spot;y+=6)for(let x=vr.left+4;x<vr.right-4&&!spot;x+=6){const t=d.elementFromPoint(x,y);if(t&&V.contains(t)&&!t.closest(".k-bw,.k-lab,#dock,#imp"))spot=[x,y]}
 tapAt(...spot);await wait(30);const cleared=$("imp").hidden;await still(world);
 log(name,w,"canvas chip | bar:",opened,"stayed",stayed,"| empty spot",spot,"cleared",cleared,"back",near(world.style.transform,before),"focus",d.activeElement.id||d.activeElement.tagName)}
 };
T.labels=async()=>{for(const name of ["raka","lereng","rantang","new"])for(const [w,h] of [[1280,800],[1920,960],[390,800]]){const i=await open(name,w,h),d=i.contentDocument;d.querySelector('#dock [data-k="all"]').click();await still(d.getElementById("world"));
 const secs=[...d.querySelectorAll(".k-sec")],bad=[];for(const s of secs){const l=s.querySelector(".k-lab"),r=l.getBoundingClientRect();if(!r.width)continue;for(const o of secs)if(o!==s){const b=o.getBoundingClientRect();if(b.left<r.right&&b.right>r.left&&b.top<r.bottom-1&&b.bottom>r.top+1)bad.push(s.dataset.s+" on "+o.dataset.s)}}
 log(name,w,h,d.getElementById("zval").textContent,"names",secs.length,"overlaps",bad)}};

PAGES.old="old/blueprint/index.html";
const MAIN="https://raw.githack.com/href0/karsa/8ea2d061eeaf6521d502dab3b9db4e522bc52002/examples/";
T.styles=async()=>{for(const [n,path] of [["lereng","lereng/studio/index.html"],["rantang","rantang/blueprint/index.html"],["raka","raka-pos/blueprint/index.html"]]){const pages=[];for(const src of [MAIN+path,"../examples/"+path]){const i=document.createElement("iframe");i.style="width:1280px;height:800px";const ok=new Promise(r=>i.onload=r);i.src=src;f.append(i);await ok;await i.contentDocument.fonts.ready;await wait(300);pages.push(i)}
 for(const dark of [0,1]){if(dark)for(const i of pages)i.contentDocument.getElementById("theme").click();await wait(100);
 const P=["fontSize","lineHeight","fontWeight","letterSpacing","marginTop","marginBottom","paddingLeft","paddingTop","color","backgroundColor","fontFamily","fontStyle","display"],[a,b]=pages;let boards=0,els=0;const diff={};
 for(const x of a.contentDocument.querySelectorAll(".k-bw")){const y=b.contentDocument.querySelector(`.k-bw[data-b="${x.dataset.b}"]`);if(!y){log(n,"missing",x.dataset.b);continue}const A=[...x.querySelectorAll(".k-brd *")],B=[...y.querySelectorAll(".k-brd *")];if(A.length!==B.length){(diff["other markup"]||=new Set).add(x.dataset.b);continue}boards++;A.forEach((e,k)=>{els++;const s=a.contentWindow.getComputedStyle(e),u=b.contentWindow.getComputedStyle(B[k]);for(const p of P)if(s[p]!==u[p])(diff[`${p} ${e.tagName}.${e.className.baseVal??e.className} ${s[p]}>${u[p]}`]||=new Set).add(x.dataset.b)})}
 log(n,dark?"dark":"light","boards",boards,"elements",els,"differences",Object.keys(diff).length);for(const [k,v] of Object.entries(diff).slice(0,14))log("  ",k,[...v].join(","))}f.replaceChildren()}};
T.tryall=async()=>{const names=(q.get("p")||"lereng,rantang,new,old,raka").split(",");for(const n of names)for(const w of (q.get("w")||"1280,390").split(",").map(Number))for(const dark of [0,1]){const i=await open(n,w,800),W=i.contentWindow,d=i.contentDocument,$=(x)=>d.getElementById(x);if(dark)$("theme").click();
 const press=(k)=>{const b=d.createElement("button");b.dataset.k=k;d.body.append(b);b.click();b.remove()};const cs=[...d.querySelectorAll('.k-bw[data-b^="cmp-"]')].map(x=>x.dataset.b.toUpperCase()),bad=[];let tried=0;
 for(const id of cs){press("open:"+id.toLowerCase());const b=d.querySelector(`#insp [data-k="try:${id}"]`);if(!b)continue;b.focus();b.click();const D=$("try"),r=D.getBoundingClientRect();tried++;
  if(!D.open)bad.push(id+" not open");if(d.activeElement!==$("tryBox"))bad.push(id+" focus "+(d.activeElement.id||d.activeElement.dataset.k));if(r.left<0||r.right>W.innerWidth+.5||r.top<0||r.bottom>W.innerHeight+.5)bad.push(id+" outside "+[r.left,r.top,r.right,r.bottom].map(Math.round));
  for(const x of ["",...[...d.querySelectorAll("#tryUi [data-k]")].map(e=>e.dataset.k)]){if(x)d.querySelector(`#try [data-k="${x}"]`).click();for(const e of [D,$("tryBox")])if(e.scrollWidth>e.clientWidth+1)bad.push(id+" "+x+" "+(e.id)+" wide "+e.scrollWidth+">"+e.clientWidth)}
  d.querySelector('#try [data-k="try-close"]').click();await wait(10);const a=d.activeElement;if(D.open||a?.dataset.k!=="try:"+id)bad.push(id+" back to "+(a.id||a.dataset.k||a.tagName))}
 const over=[];const fams=[...d.querySelectorAll(".k-fam")];for(const x of fams){const r=x.getBoundingClientRect();for(const y of d.querySelectorAll(".k-bw")){const s=y.getBoundingClientRect();if(s.left<r.right&&s.right>r.left&&s.top<r.bottom&&s.bottom>r.top)over.push(x.textContent+" on "+y.dataset.b)}}
 log(n,w,dark?"dark":"light","components",cs.length,"tried",tried,"problems",[...new Set(bad)],"families",fams.map(x=>x.textContent),"overlap",over)}};

T.data=async()=>{for(const n of ["lereng","rantang"]){const i=await open(n,1280,800),W=i.contentWindow,d=i.contentDocument,$=(x)=>d.getElementById(x);
 const show=()=>{const v=[...$("stage").querySelectorAll("input,select")].map(e=>e.value+e.checked);return $("stage").innerHTML+"|"+$("side").innerHTML+"|"+v};
 $("mPlay").click();await wait(300);let did=[];
 for(let k=0;k<6;k++){const b=[...$("stage").querySelectorAll("[data-act]:not(:disabled)")];if(!b.length)break;const e=b[(k*7+3)%b.length];did.push(e.dataset.act);e.click();await wait(900)}
 $("mPlay").click();await wait(200);const before=show(),logs=d.querySelectorAll(".k-log details, #side details").length;
 $("mCanvas").click();await wait(200);const boards=[...d.querySelectorAll(".k-brd")].map(x=>x.innerHTML).join("");let acts=0,typed=0,asked=new Set,stuck=[];
 for(const x of d.querySelectorAll('.k-bw[data-b^="cmp-"]')){const id=x.dataset.b.toUpperCase();const b=d.createElement("button");b.dataset.k="open:"+x.dataset.b;d.body.append(b);b.click();b.remove();d.querySelector(`#insp [data-k="try:${id}"]`).click();
  const states=[...d.querySelectorAll('#tryUi [data-k^="try-state"]')].map(e=>e.dataset.k);for(const s of states.length?states:[""]){if(s)d.querySelector(`#try [data-k="${s}"]`).click();const start=$("tryBox").innerHTML;
   const count=$("tryBox").querySelectorAll("button,input,a").length;for(let k=0;k<count;k++){const e=$("tryBox").querySelectorAll("button,input,a")[k];if(!e||e.disabled)continue;if(e.dataset.in){for(const v of ["1","","999999999","<b>x"]){const y=$("tryBox").querySelector("[data-in]");y.value=v;y.dispatchEvent(new W.Event("input",{bubbles:true}));typed++}}else{e.focus();e.click();acts++;if($("tryAct").textContent)asked.add($("tryAct").textContent)}
    d.querySelector('[data-k="try-reset"]').click();if($("tryBox").innerHTML!==start)stuck.push(id+s)}}
  d.querySelector('[data-k="try-close"]').click()}
 await wait(1500);const same=[...d.querySelectorAll(".k-brd")].map(x=>x.innerHTML).join("")===boards;$("mPlay").click();await wait(300);
 log(n,"prototype steps",did,"log entries",logs,"| pressed",acts,"typed",typed,"not reset",stuck,"| boards same",same,"| prototype same",show()===before,"| messages",[...asked].slice(0,6))}};

PAGES.lerengB="appliedL/examples/lereng/studio/index.html";PAGES.rantangB="appliedR/examples/rantang/blueprint/index.html";
const EDITS={"lereng":[[0,"accent.now","#0a7a3c"],[0,"surface.page","#fffbea"],[0,"radius.control",3],[1,"accent.now","#cc3366"],[1,"action.primary","#ffcc00"],[0,"radius.card",0],[1,"surface.page","#201010"]],"rantang":[[0,"action.primary","#8a2be2"],[0,"surface.page","#fffbea"],[0,"radius.control",3],[1,"action.primary","#ffcc00"],[1,"choice.bg","#401040"],[1,"surface.page","#201010"]]};
const looks=(d)=>{const W=d.defaultView;for(const a of d.getAnimations())try{a.finish()}catch(e){}const P=["color","backgroundColor","borderTopColor","borderTopLeftRadius","borderTopWidth","outlineColor","boxShadow","fill","stroke","paddingLeft","paddingTop","height","width","fontSize","lineHeight","marginTop"],out={};
 for(const b of d.querySelectorAll(".k-bw")){const n=[...b.querySelectorAll(".k-brd, .k-brd *")];out[b.dataset.b]={text:b.querySelector(".k-brd").textContent,css:n.map(e=>{const s=W.getComputedStyle(e);return P.map(p=>s[p]).join("|")})}}return out};
const versus=(a,b)=>{const bad=[];let n=0;for(const k of Object.keys(a)){if(!b[k]){bad.push(k+" missing");continue}if(a[k].text!==b[k].text)bad.push(k+" text");a[k].css.forEach((c,i)=>{n++;if(c!==b[k].css[i])bad.push(k+" "+i)})}return [n,[...new Set(bad.map(x=>x.split(" ").slice(0,x.endsWith("text")||x.endsWith("missing")?2:1).join(" ")))]]};
const why=(a,b,d)=>{const P=["color","backgroundColor","borderTopColor","borderTopLeftRadius","borderTopWidth","outlineColor","boxShadow","fill","stroke","paddingLeft","paddingTop","height","width","fontSize","lineHeight","marginTop"],c={};for(const k of Object.keys(a)){const n=[...d.querySelector(`.k-bw[data-b="${k}"]`).querySelectorAll(".k-brd, .k-brd *")];a[k].css.forEach((x,i)=>{if(b[k]&&x!==b[k].css[i]){const X=x.split("|"),Y=(b[k].css[i]||"").split("|");X.forEach((v,j)=>{if(v!==Y[j]){const key=P[j]+": "+v.slice(0,60)+" => "+(Y[j]||"").slice(0,60);(c[key]||=[]).push(k+" "+n[i]?.tagName+"."+String(n[i]?.className?.baseVal??n[i]?.className).slice(0,40))}})}})}return Object.entries(c).slice(0,14).map(([k,v])=>k+" x"+v.length+" "+v[0]).join(" ;; ")};
T.huruf=async()=>{for(const pg of ["lereng","https://raw.githack.com/href0/karsa/76cace9/examples/lereng/studio/index.html"]){let i,d;if(pg==="lereng"){i=await open("lereng",1280,800);d=i.contentDocument}else{PAGES.m="mainL/examples/lereng/studio/index.html";i=await open("m",1280,800);d=i.contentDocument}
 const m=()=>{const b=d.querySelector('.k-bw[data-b="huruf"]'),t=b.querySelector(".k-type"),r=[...t.children].slice(0,4).map(e=>e.tagName+"."+e.className+" "+i.contentWindow.getComputedStyle(e).display+" "+Math.round(e.offsetWidth)+"x"+Math.round(e.offsetHeight));return t.offsetWidth+"x"+t.offsetHeight+" class="+t.className+" | "+r.join(", ")+" | "+t.outerHTML.slice(0,300)};
 log(pg.slice(-30),"start",m());await wait(1500);log("later",m());d.getElementById("theme").click();await wait(300);d.getElementById("theme").click();await wait(400);log("after theme twice",m())}};
T.loose=async()=>{const n=q.get("p")||"lereng",w=+(q.get("w")||390),i=await open(n,w,+(q.get("h")||800)),W=i.contentWindow,d=i.contentDocument,$=(x)=>d.getElementById(x);Object.defineProperty(W.navigator,"clipboard",{configurable:true,value:{writeText:async()=>{throw new Error("no")}}});if(q.has("dark"))$("theme").click();
 const b=d.createElement("button");b.dataset.k="open:tok:"+EDITS[n][0][1];d.body.append(b);b.click();b.remove();await wait(200);if(w<1000&&!d.body.classList.contains("sheet"))$("grab").click();
 for(const [t,k,v] of EDITS[n].filter(x=>!x[0])){const e=$("insp").querySelector(typeof v==="number"?`[type=range][data-t="${k}"]`:`[data-t="hex:${k}"]`);e.focus();e.value=v;e.dispatchEvent(new W.Event("input",{bubbles:true}));e.dispatchEvent(new W.Event("change",{bubbles:true}));await wait(60)}
 const c=$("insp").querySelector('[data-k="copytok"]');c.focus();c.click()};
T.tok=async()=>{for(const n of ["lereng","rantang"]){const i=await open(n,1280,800),W=i.contentWindow,d=i.contentDocument,$=(x)=>d.getElementById(x),st=W.eval("Studio");let got="",refuse=false;
 Object.defineProperty(W.navigator,"clipboard",{configurable:true,value:{writeText:async(t)=>{if(refuse)throw new Error("no");got=t}}});
 const press=(k)=>{const b=d.createElement("button");b.dataset.k=k;d.body.append(b);b.click();b.remove()},themeTo=(t)=>{if(d.body.classList.contains("dk")!==!!t)$("theme").click()};
 const both=async()=>{themeTo(0);await wait(120);const a=looks(d);themeTo(1);await wait(120);return [a,looks(d)]};
 const orig=await both();themeTo(0);press("open:tok:"+EDITS[n][0][1]);await wait(200);
 for(const [t,k,v] of EDITS[n]){themeTo(t);await wait(60);const size=typeof v==="number",e=$("insp").querySelector(size?`[type=range][data-t="${k}"]`:`[data-t="hex:${k}"]`);e.focus();e.value=v;e.dispatchEvent(new W.Event("input",{bubbles:true}));e.dispatchEvent(new W.Event("change",{bubbles:true}));await wait(60)}
 const edited=await both();$("insp").querySelector('[data-k="copytok"]').click();await wait(200);const doc=got,said=$("say").textContent,face=$("insp").querySelector('[data-k="copytok"] span').textContent;
 const j=await open(n+"B",1280,800),e=j.contentDocument,go=async()=>{const t=e.getElementById("theme");const a=looks(e);t.click();await wait(150);return [a,looks(e)]};const applied=await go();
 log(n,"copy same as in node",doc.trim()===NODE[n].trim(),"| said",said,"| button",face,"| edited differs from original",versus(orig[0],edited[0])[1].length,versus(orig[1],edited[1])[1].length,"boards | edited vs applied, light",versus(edited[0],applied[0]),"dark",versus(edited[1],applied[1])," WHY light:",why(edited[0],applied[0],d)," WHY dark:",why(edited[1],applied[1],d));
 f.replaceChildren(i);await wait(10)}};
const NODE={"lereng":"{\n  \"color\": {\n    \"accent.now\": {\n      \"light\": \"#0A7A3C\",\n      \"dark\": \"#CC3366\",\n      \"role\": \"Hari ini, tanggal terpilih, terlambat, tiket\"\n    },\n    \"surface.page\": {\n      \"light\": \"#FFFBEA\",\n      \"dark\": \"#201010\",\n      \"role\": \"Latar halaman\"\n    },\n    \"action.primary\": {\n      \"light\": \"#0F56B3\",\n      \"dark\": \"#FFCC00\",\n      \"role\": \"Aksi utama, alat sedang dibawa\"\n    }\n  },\n  \"dimension\": {\n    \"radius.control\": {\n      \"value\": 3,\n      \"unit\": \"px\",\n      \"role\": \"Sudut tombol dan isian\"\n    },\n    \"radius.card\": {\n      \"value\": 0,\n      \"unit\": \"px\",\n      \"role\": \"Sudut panel dan kartu\"\n    }\n  },\n  \"belowTarget\": [\n    {\n      \"pair\": [\n        \"accent.now\",\n        \"accent.on\"\n      ],\n      \"theme\": \"light\",\n      \"ratio\": 3.3,\n      \"target\": 4.5\n    },\n    {\n      \"pair\": [\n        \"accent.now\",\n        \"accent.on\"\n      ],\n      \"theme\": \"dark\",\n      \"ratio\": 3.62,\n      \"target\": 4.5\n    }\n  ]\n}","rantang":"{\n  \"color\": {\n    \"action.primary\": {\n      \"light\": \"#8A2BE2\",\n      \"dark\": \"#FFCC00\",\n      \"role\": \"Main action and the chosen meal\"\n    },\n    \"surface.page\": {\n      \"light\": \"#FFFBEA\",\n      \"dark\": \"#201010\",\n      \"role\": \"Page background\"\n    },\n    \"choice.bg\": {\n      \"light\": \"#DDF0E4\",\n      \"dark\": \"#401040\",\n      \"role\": \"Background of the chosen meal\"\n    }\n  },\n  \"dimension\": {\n    \"radius.control\": {\n      \"value\": 3,\n      \"unit\": \"px\",\n      \"min\": 0,\n      \"max\": 26,\n      \"role\": \"Corners of rows, buttons and messages\"\n    }\n  }\n}"};
T.back=async()=>{for(const n of ["lereng","rantang"])for(const w of [1280,390]){const i=await open(n,w,800),W=i.contentWindow,d=i.contentDocument,$=(x)=>d.getElementById(x);Object.defineProperty(W.navigator,"clipboard",{configurable:true,value:{writeText:async()=>{throw new Error("no")}}});
 const press=(k)=>{const b=d.createElement("button");b.dataset.k=k;d.body.append(b);b.click();b.remove()};const o=looks(d);press("open:tok:"+EDITS[n][0][1]);await wait(200);if(w<1000&&!d.body.classList.contains("sheet"))$("grab").click();
 for(const [t,k,v] of EDITS[n].filter(x=>!x[0])){const e=$("insp").querySelector(typeof v==="number"?`[type=range][data-t="${k}"]`:`[data-t="hex:${k}"]`);e.focus();e.value=v;e.dispatchEvent(new W.Event("input",{bubbles:true}));e.dispatchEvent(new W.Event("change",{bubbles:true}));await wait(60)}
 const c=$("insp").querySelector('[data-k="copytok"]');c.focus();c.click();await wait(250);const D=$("dlg"),pre=D.querySelector("pre"),r=D.getBoundingClientRect(),sel=W.getSelection().toString();let ok=false;try{JSON.parse(sel);ok=true}catch(e){}
 log(n,w,"refused copy: open",D.open,"focus on text",d.activeElement===pre,"selected whole JSON",ok&&sel.trim()===pre.textContent.trim(),"inside window",r.left>=0&&r.right<=W.innerWidth&&r.top>=0&&r.bottom<=W.innerHeight,"overflow",pre.scrollWidth>pre.clientWidth+1,"title",D.querySelector("h2").textContent,"|",D.querySelector("p").textContent);
 D.querySelector('[data-k="closedlg"]').click();await wait(50);log("  after close focus",d.activeElement.dataset.k||d.activeElement.id||d.activeElement.tagName,"button says",$("insp").querySelector('[data-k="copytok"] span').textContent);await wait(1500);
 let u=0;while(!$("insp").querySelector('[data-k="undo"]').disabled&&u<20){$("insp").querySelector('[data-k="undo"]').click();u++;await wait(40)}const L=looks(d),a=versus(o,L);log("  why",why(o,L,d));press("open:tok:"+EDITS[n][0][1]);await wait(100);
 log("  undone in",u,"steps, same as at the start",a[1].length===0,"| buttons off",["undo","reset","copytok"].map(k=>$("insp").querySelector(`[data-k="${k}"]`).disabled))}};
(async()=>{await wait(2500);try{await T[q.get("t")||"widths"]()}catch(e){log("ERR",e.stack)}if(q.has("keep"))return;f.replaceChildren();log("DONE")})();
