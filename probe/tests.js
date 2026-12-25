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
(async()=>{await wait(2500);try{await T[q.get("t")||"widths"]()}catch(e){log("ERR",e.stack)}if(q.has("keep"))return;f.replaceChildren();log("DONE")})();
