/* Suraiya Flash, ফাইল ৩/৩: app-admin.js
   চ্যাট, ছবি-ভিডিও যোগ ও পাঠানো, অ্যাডমিন লকার, সাইট ডিজাইন বদল ও প্রিভিউ, সাইট ডাক্তার,
   অন্য ওয়েবসাইট এডিটর, প্রক্সি, সংযোগ, অ্যাপ চালু করা। এটি app-core.js-এর পরে লোড হয়। */
/* ---------- Chat rendering ---------- */
function strip(s){return s.replace(/```[\s\S]*?(```|$)/g,"")}
function btn(label,fn){var b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=function(){fn(b)};return b}
/* Preview runtime: every preview gets localStorage/sessionStorage shims and window.suraiyaAsk() wired to the owner's AI (key or proxy) */
var PF=[];
var SDK='<script>(function(){var W=window;function st(n){try{W[n].getItem("x");return}catch(e){}var m={};Object.defineProperty(W,n,{configurable:true,value:{getItem:function(k){return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},clear:function(){m={}},key:function(i){return Object.keys(m)[i]||null},get length(){return Object.keys(m).length}}})}st("localStorage");st("sessionStorage");var q={};W.addEventListener("message",function(e){var d=e.data;if(d&&d.sfp===1&&q[d.id]){var p=q[d.id];delete q[d.id];d.error?p.j(new Error(d.error)):p.r(d.reply)}});W.suraiyaAsk=function(prompt,o){o=o||{};return new Promise(function(r,j){var id=Math.random().toString(36).slice(2);q[id]={r:r,j:j};parent.postMessage({sfp:1,id:id,prompt:prompt,image:o.image,system:o.system,history:o.history,model:o.model},"*")})};W.Suraiya={ask:W.suraiyaAsk}})()<\/script>';
function withSdk(code){var s=SDK;if(/<head[^>]*>/i.test(code))return code.replace(/<head[^>]*>/i,function(m){return m+s});if(/<html[^>]*>/i.test(code))return code.replace(/<html[^>]*>/i,function(m){return m+s});return s+code}
function frame(code){var f=document.createElement("iframe");PF.push(f);f.setAttribute("sandbox","allow-scripts allow-modals allow-forms allow-pointer-lock allow-popups allow-downloads");f.setAttribute("allow","fullscreen; autoplay; clipboard-write; camera; microphone");f.srcdoc=withSdk(code);f.title="preview";return f}
addEventListener("message",async function(e){
  var d=e.data;if(!d||typeof d!=="object"||d.sfp!==1||!e.source)return;
  if(PF.length>80)PF=PF.filter(function(x){return x.isConnected});
  var fr=null;PF.forEach(function(x){if(x.contentWindow===e.source)fr=x});if(!fr)return;
  function out(o){o.sfp=1;o.id=d.id;try{e.source.postMessage(o,"*")}catch(x){}}
  if(!hasAI())return out({error:"AI is not connected. The owner must save a Gemini key or a proxy in Settings."});
  var now=Date.now();fr._n=(fr._n||[]).filter(function(x){return now-x<60000});if(fr._n.length>=30)return out({error:"Too many AI requests. Wait a minute."});fr._n.push(now);
  try{
    var parts=[{text:String(d.prompt||"")}];
    if(d.image&&d.image.data&&/^image\//.test(d.image.mime||""))parts.push({inline_data:{mime_type:d.image.mime,data:d.image.data}});
    var cts=(Array.isArray(d.history)?d.history.slice(-20):[]).map(function(x){return{role:x.role==="model"?"model":"user",parts:[{text:String(x.text||"")}]}}).concat([{role:"user",parts:parts}]);
    var mi=(d.model===0||d.model===1||d.model===2)?d.model:curM();
    out({reply:await ask(KEY,MODELS[mi][1],cts,d.system?String(d.system).slice(0,4000):undefined)})}
  catch(x){out({error:x.message})}
});
function aiNote(){
  var px=(cfg("sf-proxy")||"").trim();
  return "\n\nAI FEATURES: inside the preview of this app a helper is already available: `const reply = await window.suraiyaAsk(promptText, {system: optionalInstruction, history: [{role:'user' or 'model', text}], image: {mime, data}})` which returns the AI's text reply, so chatbots, writing tools, quizzes, image or video understanding and other AI features work in preview without any key. Never put API keys in code."+
  (px?" For the published copy also put this fallback at the very top of your script so it works on the live site too: window.suraiyaAsk=window.suraiyaAsk||async function(p,o){o=o||{};var parts=[{text:p}];if(o.image)parts.push({inline_data:{mime_type:o.image.mime,data:o.image.data}});var c=(o.history||[]).map(function(h){return{role:h.role,parts:[{text:h.text}]}}).concat([{role:'user',parts:parts}]);var b={contents:c};if(o.system)b.systemInstruction={parts:[{text:o.system}]};var r=await fetch('"+px+"',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'"+MODELS[0][1]+"',body:b})});var d=await r.json();if(!r.ok)throw new Error((d.error&&d.error.message)||d.error||'AI error');return d.candidates[0].content.parts.map(function(x){return x.text||''}).join('')};"
  :" A published copy has no such helper unless the owner connects a proxy, so write AI features to fail gracefully with a friendly message.");
}
function codeBlock(lang,code,info){
  var isH=lang==="html"||lang==="htm"||(!lang&&/<!doctype html|<html/i.test(code));
  var w=document.createElement("div"),h=document.createElement("div");
  w.className="cb";h.className="cbh";var lb=document.createElement("span");var rs=(info||"").slice(lang.length).trim();lb.textContent=isH?("HTML"+(rs?" · "+rs:"")+(hasAI()?" · 🔌 AI":"")):(lang?lang+(rs?" · "+rs:""):"code");h.appendChild(lb);
  var pre=document.createElement("pre");pre.textContent=code;w.appendChild(h);
  var fr=null,show="pre";
  w.appendChild(pre);
  if(isH){
    h.appendChild(btn(t().pvw,function(b){
      if(show==="pre"){if(!fr){fr=frame(code);w.insertBefore(fr,pre)}fr.style.display="block";pre.style.display="none";show="fr";b.textContent=t().cod}
      else{if(fr)fr.style.display="none";pre.style.display="block";show="pre";b.textContent=t().pvw}}));
    h.appendChild(btn(t().full,function(){var o=document.createElement("div");o.id="pv";var hh=document.createElement("div");hh.className="cbh";var s=document.createElement("span");s.textContent="Preview";hh.appendChild(s);hh.appendChild(btn("✕",function(){o.remove()}));o.appendChild(hh);o.appendChild(frame(code));document.body.appendChild(o)}));
    h.appendChild(btn(t().dl,function(){var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([code],{type:"text/html"}));a.download="suraiya-app.html";document.body.appendChild(a);a.click();a.remove()}));
  }
  h.appendChild(btn(t().cpy,function(b){copy(code,b,t().cpy)}));
  return w;
}
function rich(b,text){
  var re=/```([^\n]*)\n([\s\S]*?)(?:```|$)/g,last=0,m;
  while((m=re.exec(text))){
    if(m.index>last)b.appendChild(document.createTextNode(text.slice(last,m.index)));
    var inf=m[1].trim();b.appendChild(codeBlock(inf.split(/\s+/)[0].toLowerCase(),m[2],inf));last=re.lastIndex;if(last>=text.length)break;
  }
  if(last<text.length)b.appendChild(document.createTextNode(text.slice(last)));
}
function add(role,text,im,err){
  if(!log.length)$("list").innerHTML="";
  var d=document.createElement("div");d.className="m "+(role==="user"?"u":"a")+(err?" err":"");
  var b=document.createElement("div");b.className="b";
  (Array.isArray(im)?im:(im?[{k:"i",url:im}]:[])).forEach(function(a){if(a.k==="v"){var s=document.createElement("div");s.textContent="🎥 "+a.name;s.style.color="var(--muted)";b.appendChild(s)}else{var g=document.createElement("img");g.src=a.url;g.alt="";b.appendChild(g)}});
  if(role==="user"||err)b.appendChild(document.createTextNode(text));else rich(b,text);
  if(role!=="user"){var sp=document.createElement("div");sp.className="sp";sp.appendChild(badge(ADM?2:curM()));d.appendChild(sp);
    if(!err&&strip(text).trim()){var s=document.createElement("button");s.className="say";s.textContent=t().say;s.onclick=function(){say(strip(text))};b.appendChild(document.createElement("br"));b.appendChild(s)}}
  d.appendChild(b);$("list").appendChild(d);log.push(1);$("msgs").scrollTop=1e9;return d;
}
function workRow(){
  var d=document.createElement("div"),sp=document.createElement("div"),b=document.createElement("div");
  d.className="m a";sp.className="sp";sp.appendChild(badge(ADM?0:curM(),true));b.className="b";
  b.innerHTML='<div class="pt"><b class="pc">1%</b><span class="pl"></span></div><div class="pb"><i></i></div>';
  d.appendChild(sp);d.appendChild(b);$("list").appendChild(d);$("msgs").scrollTop=1e9;return d;
}
function startProg(w){
  var p=1,cap=92,tm,pc=w.querySelector(".pc"),pb=w.querySelector(".pb i"),pl=w.querySelector(".pl"),rb=w.querySelector(".sp .mb"),hp=$("hp"),hb=$("hb"),cd=ADM?null:$("c"+curM());
  function show(){var v=Math.round(p);pc.textContent=v+"%";pb.style.width=v+"%";hp.textContent=v+"%"}
  function off(){hb.classList.remove("spin");hp.textContent="";if(cd){cd.classList.remove("work");cd.classList.add("done")}}
  if(!ADM)hb.classList.add("spin");if(cd){cd.classList.remove("done");cd.classList.add("work")}pl.textContent=t().wk;show();
  tm=setInterval(function(){p+=(cap-p)*.035+.15;if(p>cap)p=cap;show()},250);
  return{stop:function(){clearInterval(tm);off()},cap:function(c){cap=c},to:function(v){if(v>p)p=v;show()},label:function(s){pl.textContent=s},
    badge:function(i){rb.style.setProperty("--c",COLORS[i]);rb.innerHTML=ICONS[i]},
    finish:function(a){clearInterval(tm);return new Promise(function(res){var f=setInterval(function(){p=Math.min(100,p+6);show();
      if(p>=100){clearInterval(f);pl.textContent=/```html/i.test(a)?t().rdy:t().rdy2;off();setTimeout(res,600)}},40)})}};
}
function openChat(){$("chat").classList.add("open");fillModels();
  if(!cur){var id=ls(NSK("cur")),c=chats.filter(function(c){return String(c.id)===id})[0];c?loadChat(c):newChat()}$("txt").focus()}
$("openChat").onclick=openChat;$("chatCard").onkeydown=function(e){if(e.key==="Enter")openChat()};
$("close").onclick=function(){if(ADM){$("chat").classList.remove("open");closePv();dr(false);if(window.speechSynthesis)speechSynthesis.cancel();$("lockHome").classList.add("open");return}$("chat").classList.remove("open");if(window.speechSynthesis)speechSynthesis.cancel()};
$("cm").onchange=paintHead;
var MAXA=6,MAXV=10*1048576,MAXT=12*1048576;
function guessMime(f){var m=f.type;if(m)return m;var e=(f.name.split(".").pop()||"").toLowerCase();return({mp4:"video/mp4",mov:"video/quicktime",webm:"video/webm","3gp":"video/3gpp",mpeg:"video/mpeg",mpg:"video/mpeg",avi:"video/avi",wmv:"video/wmv",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",gif:"image/gif"})[e]||""}
function rawSize(){return atts.reduce(function(s,a){return s+a.size},0)}
function readDataUrl(f){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result)};r.onerror=function(){rej(new Error("read"))};r.readAsDataURL(f)})}
function shrink(url,mime){return new Promise(function(res){if(!/^image\/(jpeg|png|webp)$/.test(mime)){res(null);return}var im=new Image();im.onload=function(){var s=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext("2d").drawImage(im,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",.85))};im.onerror=function(){res(null)};im.src=url})}
async function addFiles(list){
  for(var i=0;i<list.length;i++){var f=list[i],m=guessMime(f);
    if(atts.length>=MAXA){add("model",t().atMax.replace("{n}",MAXA),null,true);break}
    var isV=/^video\//.test(m),isI=/^image\//.test(m);
    if(!isV&&!isI){add("model",t().atType+f.name,null,true);continue}
    if(isV&&f.size>MAXV){add("model",t().atBigV.replace("{n}",Math.round(MAXV/1048576)),null,true);continue}
    try{var u=await readDataUrl(f),mime=m;
      if(isI){var s=await shrink(u,m);if(s){u=s;mime="image/jpeg"}}
      var data=u.split(",")[1],size=Math.round(data.length*.75);
      if(rawSize()+size>MAXT){add("model",t().atTot,null,true);continue}
      atts.push({k:isV?"v":"i",mime:mime,data:data,url:isI?u:"",name:f.name,size:size})}
    catch(e){add("model",t().atType+f.name,null,true)}}
  paintAtts();
}
function clearAtts(){atts=[];paintAtts()}
function paintAtts(){var p=$("prev");p.innerHTML="";p.classList.toggle("show",atts.length>0);
  atts.forEach(function(a,i){var d=document.createElement("div");d.className="at";
    if(a.k==="i"){var g=document.createElement("img");g.src=a.url;g.alt="";d.appendChild(g)}
    else{var sp=document.createElement("span");sp.textContent="🎥 "+a.name.slice(0,18)+" ("+(a.size/1048576).toFixed(1)+" MB)";d.appendChild(sp)}
    var x=document.createElement("button");x.type="button";x.textContent="✕";x.setAttribute("aria-label","Remove");x.onclick=function(){atts.splice(i,1);paintAtts()};d.appendChild(x);p.appendChild(d)})}
$("plus").onclick=function(){$("pm").classList.toggle("hide")};
$("pmG").onclick=function(){$("pm").classList.add("hide");$("fG").click()};$("pmC").onclick=function(){$("pm").classList.add("hide");$("fC").click()};$("pmV").onclick=function(){$("pm").classList.add("hide");$("fV").click()};
["fG","fC","fV"].forEach(function(id){$(id).onchange=function(){var fs=Array.prototype.slice.call(this.files);this.value="";addFiles(fs)}});
$("txt").oninput=function(){this.style.height="auto";this.style.height=Math.min(this.scrollHeight,140)+"px"};
$("txt").onkeydown=function(e){if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}};
$("go").onclick=send;
function mediaLabel(n){var i=0,v=0;n.forEach(function(a){if(a.k==="v")v++;else i++});var s=[];if(i)s.push(i+" "+t().atI);if(v)s.push(v+" "+t().atV);return s.length?"[📎 "+s.join(", ")+"]":""}
function needsBuild(q){return /(বানাও|বানান|বানিয়ে|তৈরি|ডিজাইন|ফিচার|যোগ|বদল|পরিবর্তন|ঠিক কর|গেম|ওয়েবসাইট|অ্যাপ|পেজ|কোড|সাইট|build|create|make|design|add|change|fix|update|redesign|rebuild|website|game|app|page|code|feature)/i.test(q)}
function trimMedia(){
  var lu=-1,i,j,total=0;for(i=contents.length-1;i>=0;i--)if(contents[i].role==="user"){lu=i;break}
  for(i=contents.length-1;i>=0;i--){var m=contents[i];if(m.role!=="user")continue;
    for(j=0;j<m.parts.length;j++){var p=m.parts[j];if(!p.inline_data)continue;var n=p.inline_data.data.length;
      if((i<lu&&/^video\//.test(p.inline_data.mime_type))||total+n>14000000)m.parts[j]={text:"[attachment removed to save space]"};else total+=n}}
}
async function send(){
  var q=$("txt").value.trim();if(busy||(!q&&!atts.length))return;
  if(!hasAI()){add("model",t().need,null,true);return}
  var ma=atts.slice();if(!cur)newChat();
  busy=true;var lab=mediaLabel(ma),isExt=false,pushed=false,w=null,pg=null;
  $("txt").value="";$("txt").style.height="auto";clearAtts();
  add("user",q,ma.map(function(a){return a.k==="i"?{k:"i",url:a.url}:{k:"v",name:a.name}}));
  var ut=(q+(lab?" "+lab:"")).trim()||t().imgT;cur.m.push({r:"u",t:ut});if(!cur.title)cur.title=ut.slice(0,40);if(chats.indexOf(cur)<0)chats.unshift(cur);
  try{
    var um=ADM?(q.match(/https?:\/\/[^\s<>"')]+/)||[])[0]:null;
    if(ADM&&(um||ext.on)){isExt=true;await extFlow(q,um,ma);saveChats();return}
    var parts=[];if(q)parts.push({text:q});ma.forEach(function(a){parts.push({inline_data:{mime_type:a.mime,data:a.data}})});
    contents.push({role:"user",parts:parts});pushed=true;trimMedia();
    w=workRow();pg=startProg(w);
    LAST.plan="";var usedTeam=!!(ADM&&team&&(needsBuild(q)||ma.length));
    var a=usedTeam?await teamRun(pg):await ask(KEY,MODELS[curM()][1],contents,sysFull());
    var nx=extractNext(a);a=nx.text;
    contents.push({role:"model",parts:[{text:a}]});cur.m.push({r:"a",t:a});saveChats();trimMedia();
    await pg.finish(a);w.remove();var md=add("model",a);if(usedTeam&&LAST.plan)addThink(md,LAST.plan);addNext(md,nx.next);if(ADM)afterAdm(a);if(speak)say(strip(a));
    if(ADM&&/```api/i.test(a)){try{await agentLoop(a)}catch(e2){add("model","⚠ "+e2.message,null,true)}}}
  catch(e){if(pg)pg.stop();if(w)w.remove();if(pushed)contents.pop();if(!isExt)cur.m.pop();saveChats();add("model","⚠ "+e.message,null,true)}
  finally{busy=false;paintChats()}
}
$("mic").onclick=function(){var R=window.SpeechRecognition||window.webkitSpeechRecognition,b=this;
  try{if(!R)throw 0;var r=new R();r.lang=L==="bn"?"bn-BD":"en-US";r.onresult=function(e){$("txt").value=e.results[0][0].transcript;$("txt").focus()};r.onerror=function(){b.classList.remove("on");add("model",t().nomic,null,true)};r.onend=function(){b.classList.remove("on")};b.classList.add("on");r.start()}catch(e){add("model",t().nomic,null,true)}};

/* ---------- Admin: hidden locker (password + device face), site control ---------- */
var PH={salt:"66a69880485a0642aa6058e4ffbbb517",hash:"7b423def40de1b1b6f63ea7c09d5a2fcbf79a588ea0918beb35e83e6d1af4a50",it:150000},fails=0,until=0;
function hex(b){return Array.from(new Uint8Array(b)).map(function(x){return("0"+x.toString(16)).slice(-2)}).join("")}
function unhex(s){var a=new Uint8Array(s.length/2);for(var i=0;i<a.length;i++)a[i]=parseInt(s.substr(i*2,2),16);return a}
var SK=[0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2],SIV=[0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
var W=new Int32Array(64);
function blk(H,w,o){var i,x,y;for(i=0;i<16;i++)W[i]=w[i];
  for(i=16;i<64;i++){x=W[i-15];y=W[i-2];W[i]=(W[i-16]+((x>>>7|x<<25)^(x>>>18|x<<14)^(x>>>3))+W[i-7]+((y>>>17|y<<15)^(y>>>19|y<<13)^(y>>>10)))|0}
  var A=H[0]|0,B=H[1]|0,C=H[2]|0,D=H[3]|0,E=H[4]|0,F=H[5]|0,G=H[6]|0,I=H[7]|0,t1,t2;
  for(i=0;i<64;i++){t1=(I+((E>>>6|E<<26)^(E>>>11|E<<21)^(E>>>25|E<<7))+((E&F)^(~E&G))+SK[i]+W[i])|0;t2=(((A>>>2|A<<30)^(A>>>13|A<<19)^(A>>>22|A<<10))+((A&B)^(A&C)^(B&C)))|0;I=G;G=F;F=E;E=(D+t1)|0;D=C;C=B;B=A;A=(t1+t2)|0}
  o[0]=H[0]+A|0;o[1]=H[1]+B|0;o[2]=H[2]+C|0;o[3]=H[3]+D|0;o[4]=H[4]+E|0;o[5]=H[5]+F|0;o[6]=H[6]+G|0;o[7]=H[7]+I|0;return o}
function sha256(m){var l=m.length,n=((l+9+63)>>6)<<6,b=new Uint8Array(n);b.set(m);b[l]=128;var dv=new DataView(b.buffer);dv.setUint32(n-4,(l*8)>>>0);dv.setUint32(n-8,Math.floor(l/536870912));
  var H=new Int32Array(SIV),H2=new Int32Array(8),w=new Int32Array(16),i,o,tmp;
  for(o=0;o<n;o+=64){for(i=0;i<16;i++)w[i]=dv.getUint32(o+i*4);blk(H,w,H2);tmp=H;H=H2;H2=tmp}
  var out=new Uint8Array(32),ov=new DataView(out.buffer);for(i=0;i<8;i++)ov.setUint32(i*4,H[i]);return out}
function hmacJs(kb,m){var ip=new Uint8Array(64+m.length),op=new Uint8Array(96),i;for(i=0;i<64;i++){ip[i]=kb[i]^54;op[i]=kb[i]^92}ip.set(m,64);op.set(sha256(ip),64);return sha256(op)}
function pbkdf2Js(pw,salt,it){
  var kb=new Uint8Array(64);kb.set(pw.length>64?sha256(pw):pw);var kv=new DataView(kb.buffer),ip=new Int32Array(16),op=new Int32Array(16),i,x;
  for(i=0;i<16;i++){x=kv.getUint32(i*4);ip[i]=x^0x36363636;op[i]=x^0x5c5c5c5c}
  var iv=new Int32Array(SIV),Hi=blk(iv,ip,new Int32Array(8)),Ho=blk(iv,op,new Int32Array(8)),m=new Uint8Array(salt.length+4);m.set(salt);m[m.length-1]=1;
  var u=hmacJs(kb,m),dv=new DataView(u.buffer),U=new Int32Array(8);for(i=0;i<8;i++)U[i]=dv.getUint32(i*4);var T=U.slice();
  var w=new Int32Array(16),w2=new Int32Array(16),a=new Int32Array(8);w[8]=-2147483648;w[15]=768;w2[8]=-2147483648;w2[15]=768;
  for(var n=1;n<it;n++){for(i=0;i<8;i++)w[i]=U[i];blk(Hi,w,a);for(i=0;i<8;i++)w2[i]=a[i];blk(Ho,w2,U);for(i=0;i<8;i++)T[i]^=U[i]}
  var o=new Uint8Array(32),ov=new DataView(o.buffer);for(i=0;i<8;i++)ov.setUint32(i*4,T[i]);return hex(o)}
async function pwOk(p){
  var pw=new TextEncoder().encode(p),salt=unhex(PH.salt);
  if(window.crypto&&crypto.subtle){try{var k=await crypto.subtle.importKey("raw",pw,"PBKDF2",false,["deriveBits"]);return hex(await crypto.subtle.deriveBits({name:"PBKDF2",salt:salt,iterations:PH.it,hash:"SHA-256"},k,256))===PH.hash}catch(e){}}
  await new Promise(function(r){setTimeout(r,30)});
  return pbkdf2Js(pw,salt,PH.it)===PH.hash;
}
function lmsg(c,s){var m=$("lmsg");m.className="msg"+(c?" "+c:"");m.textContent=s}
function amsg(c,s){var m=$("amsg");m.className="msg"+(c?" "+c:"");m.textContent=s}
async function faceCreate(){
  var c=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:"Suraiya Flash"},user:{id:crypto.getRandomValues(new Uint8Array(16)),name:"admin",displayName:"Admin"},pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],authenticatorSelection:{authenticatorAttachment:"platform",userVerification:"required"},timeout:60000}});
  ls("sf-face",hex(c.rawId));
}
async function faceCheck(id){await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),allowCredentials:[{type:"public-key",id:unhex(id)}],userVerification:"required",timeout:60000}})}
function paintFace(){var on=!!ls("sf-face"),x=t();$("faceSt").textContent=on?x.faceOn:x.faceOff;$("faceBtn").textContent=on?x.faceDel:x.faceReg}
function openLock(){$("lockM").classList.add("open");$("lkPw").value="";$("lkPw").focus();lmsg("","")}
var taps=0,tapT=0;
function tapAdmin(){if(window.__PREVIEW)return;var n=Date.now();taps=n-tapT<2500?taps+1:1;tapT=n;if(taps>=5){taps=0;openLock()}}
$("ttl").onclick=$("gTtl").onclick=tapAdmin;
if(location.hash==="#admin"&&!window.__PREVIEW)openLock();
addEventListener("hashchange",function(){if(location.hash==="#admin"&&!window.__PREVIEW)openLock()});
$("lockBtn").onclick=function(){if(!window.__PREVIEW)openLock()};
$("lkX").onclick=function(){$("lockM").classList.remove("open");$("lkPw").value=""};
$("lkPw").onkeydown=function(e){if(e.key==="Enter")$("lkGo").click()};
$("lkGo").onclick=async function(){
  var now=Date.now();if(now<until){lmsg("bad",t().lkWait.replace("{n}",Math.ceil((until-now)/1000)));return}
  lmsg("",t().lkChk);await new Promise(function(r){setTimeout(r,20)});
  var ok=false;try{ok=await pwOk($("lkPw").value)}catch(e){}
  $("lkPw").value="";
  if(!ok){if(++fails>=5){fails=0;until=Date.now()+60000}lmsg("bad",t().lkBad);return}
  fails=0;var face=ls("sf-face");
  if(face){lmsg("",t().lkFaceRun);try{await faceCheck(face)}catch(e){lmsg("bad",t().lkFaceBad+(e.name||""));return}}
  lmsg("","");$("lockM").classList.remove("open");try{history.replaceState(null,"",location.pathname)}catch(e){}enterAdmin();
};
function setMode(a){ADM=a;chats=jp(ls(NSK("chats")),[]);memOn=ls(NSK("mem"))!=="0";histOn=ls(NSK("hist"))!=="0";cur=null;contents=[];log=[];clearAtts();$("list").innerHTML=""}
function enterAdmin(){setMode(true);loadDraft();$("ckey").value=KEY;$("gcid").value=cfg("sf-gcid")||"";$("adIn").value=cfg("sf-ad")||"";$("lockHome").classList.add("open");$("memD").open=true;$("docAuto").setAttribute("aria-pressed",ls("sa-doc")!=="0");$("exTok").value=ls("sa-ghtok")||"";$("cnRk").value=ls("sa-rkey")||"";$("pxUrl").value=cfg("sf-proxy")||"";paint();paintFace();setTimeout(function(){runScan(true)},700)}
function exitAdmin(){setMode(false);$("lockHome").classList.remove("open");$("chat").classList.remove("open");closePv();dr(false);$("ckey").value="";$("adIn").value="";$("gcid").value="";$("exTok").value="";$("cnSec").value="";$("cnRk").value="";$("pxUrl").value="";ext.on=false;ext.files={};ext.order=[];ext.pending=null;ext.prev=null;paintX();if(window.speechSynthesis)speechSynthesis.cancel();paint()}
$("lkLock").onclick=exitAdmin;
$("lhChat").onclick=function(){$("lockHome").classList.remove("open");openChat()};
$("faceBtn").onclick=async function(){
  if(ls("sf-face")){try{localStorage.removeItem("sf-face")}catch(e){}paintFace();return}
  try{if(!(navigator.credentials&&window.PublicKeyCredential))throw 0;await faceCreate();amsg("",t().faceOk)}catch(e){amsg("bad",t().faceNo)}paintFace();
};
function renderAd(){
  var a=(cfg("sf-ad")||"").trim(),b=$("adBox");b.innerHTML="";b.dataset.has=a?"1":"";
  if(a){var f=document.createElement("iframe");f.setAttribute("sandbox","allow-scripts allow-popups allow-popups-to-escape-sandbox");
    f.srcdoc='<!doctype html><body style="margin:0;background:transparent;color:#ccc;font:14px sans-serif">'+a+'</body>';f.title="ad";b.appendChild(f)}
  updateGate();
}
function updateGate(){var need=cfg("sf-login")!=="0"&&!user&&!ADM&&!window.__PREVIEW;$("gate").classList.toggle("open",need);$("adBox").classList.toggle("hide",!($("adBox").dataset.has&&!need))}
/* visitor login: Google (Google Identity Services), email, Gmail. Local session only, no server verification */
var gMode="";
function gmsg(s){$("gmsg").textContent=s||""}
function gShow(m){gMode=m;$("gMain").classList.toggle("hide",!!m);$("gForm").classList.toggle("hide",m!=="e"&&m!=="m");$("gGw").classList.toggle("hide",m!=="g");gmsg("");
  $("gEm").placeholder=m==="m"?"name@gmail.com":"name@example.com";if(m==="g")googleInit()}
function login(u){user=u;ls("sf-user",JSON.stringify(u));gShow("");$("gEm").value="";$("gNm").value="";paint()}
function googleInit(){
  var cid=(cfg("sf-gcid")||"").trim();if(!cid){gmsg(t().lgNoG);return}
  function go(){try{google.accounts.id.initialize({client_id:cid,callback:function(r){try{var p=JSON.parse(decodeURIComponent(escape(atob(r.credential.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")))));login({n:p.name||p.email,e:p.email,m:"google"})}catch(e){gmsg(t().lgGfail)}}});
    $("gG").innerHTML="";google.accounts.id.renderButton($("gG"),{theme:"filled_blue",size:"large",text:"signin_with",width:260})}catch(e){gmsg(t().lgGfail)}}
  if(window.google&&google.accounts){go();return}
  var s=document.createElement("script");s.src="https://accounts.google.com/gsi/client";s.async=true;s.onload=go;s.onerror=function(){gmsg(t().lgGfail)};document.head.appendChild(s);
}
$("gbG").onclick=function(){gShow("g")};$("gbE").onclick=function(){gShow("e")};$("gbM").onclick=function(){gShow("m")};$("gBack").onclick=$("gBack2").onclick=function(){gShow("")};
$("gGo").onclick=function(){var e=$("gEm").value.trim().toLowerCase(),n=$("gNm").value.trim();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)){gmsg(t().lgBad);return}
  if(gMode==="m"&&!/@gmail\.com$/.test(e)){gmsg(t().lgGm);return}
  login({n:n||e.split("@")[0],e:e,m:gMode==="m"?"gmail":"email"})};
$("gEm").onkeydown=function(e){if(e.key==="Enter")$("gGo").click()};
$("acOut").onclick=function(){user=null;try{localStorage.removeItem("sf-user")}catch(e){}dr(false);paint()};
$("loginT").onclick=function(){var on=cfg("sf-login")!=="0";ls("sf-login",on?"0":"1");this.setAttribute("aria-pressed",!on);updateGate()};
$("gcid").oninput=function(){ls("sf-gcid",this.value.trim())};
$("adSave").onclick=function(){ls("sf-ad",$("adIn").value);renderAd();amsg("",t().adOk)};
$("adClr").onclick=function(){try{localStorage.removeItem("sf-ad")}catch(e){}$("adIn").value="";renderAd();amsg("",t().adGone)};

/* ---------- Site layer: saved site, pages, draft ---------- */
function sframe(h){var f=document.createElement("iframe");f.setAttribute("sandbox","allow-scripts allow-popups allow-forms");f.dataset.fit="1";f.title="site";
  PF.push(f);f.srcdoc=withSdk(h)+'<script>function __s(){parent.postMessage({sfh:document.documentElement.scrollHeight},"*")}addEventListener("load",__s);if(window.ResizeObserver)new ResizeObserver(__s).observe(document.documentElement)<\/script>';return f}
addEventListener("message",function(e){var d=e.data;if(!d||typeof d.sfh!=="number")return;
  document.querySelectorAll("iframe[data-fit]").forEach(function(f){if(f.contentWindow===e.source)f.style.height=Math.min(Math.max(d.sfh,120),6000)+"px"})});
function showView(n){curView=n;var pv=$("pageView");$("homeView").classList.toggle("hide",n>=0);pv.classList.toggle("hide",n<0);pv.innerHTML="";
  if(n>=0&&SITE.pages[n])pv.appendChild(sframe(SITE.pages[n].h));paint()}
function applySite(){
  var s=$("siteCss");if(!s){s=document.createElement("style");s.id="siteCss";document.head.appendChild(s)}s.textContent=SITE.css||"";
  var hx=$("homeX");hx.innerHTML="";if(SITE.home){hx.appendChild(sframe(SITE.home));hx.classList.remove("hide")}else hx.classList.add("hide");
  showView(curView>=SITE.pages.length?-1:curView);
}
function loadDraft(){draft=jp(ls("sa-draft"),null);if(!draft||!draft.pages)draft=cp(SITE)}
function saveDraft(){ls("sa-draft",JSON.stringify(draft))}
function dirty(){return !!draft&&JSON.stringify(draft)!==JSON.stringify(SITE)}
function paintSbar(){if(!ADM||!draft)return;var d=dirty(),s=$("sst");s.textContent=d?t().sDirty:t().sClean;s.className=d?"dirty":"";$("sSave").disabled=!d;$("sNo").disabled=!d;$("spSave").disabled=!d}
function paintVers(){var vs=jp(ls("sf-sitev"),[]);$("vers").innerHTML=vs.length?vs.map(function(v,i){return '<div class="chs"><button class="vc" type="button" data-r="'+i+'">'+new Date(v.ts).toLocaleString()+'</button></div>'}).join(""):'<p class="msg" style="color:var(--muted)">'+t().noVers+'</p>'}
$("vers").onclick=function(e){var b=e.target.closest("button");if(!b)return;var v=jp(ls("sf-sitev"),[])[+b.dataset.r];if(v){draft=cp(v.s);saveDraft();paintSbar();dr(false);openPv()}};
var rarm=false;
$("siteReset").onclick=function(){var b=this;if(!rarm){rarm=true;b.textContent=t().sResetC;setTimeout(function(){rarm=false;b.textContent=t().sReset},4000);return}
  rarm=false;b.textContent=t().sReset;draft=cp(EMPTY);saveDraft();paintSbar();dr(false);openPv()};
function parseSite(text){
  var res={css:null,home:null,pages:[],removes:[],any:false,cut:false},open=((text.match(/```/g)||[]).length%2)===1,re=/```([^\n]*)\n([\s\S]*?)(?:```|$)/g,m,bl=[];
  while((m=re.exec(text))){bl.push([m[1].trim(),m[2]]);if(re.lastIndex>=text.length)break}
  if(open){bl.pop();res.cut=true}
  bl.forEach(function(b){var info=b[0],lang=info.split(/\s+/)[0].toLowerCase(),rest=info.slice(lang.length).trim(),code=b[1];
    if(lang==="css"&&/^site/i.test(rest||"site")){res.css=code;res.any=true}
    else if(lang==="html"&&/^home/i.test(rest)){res.home=code;res.any=true}
    else if(lang==="html"&&/^page\s*:/i.test(rest)){res.pages.push({t:rest.replace(/^page\s*:\s*/i,"").trim()||"Page",h:code});res.any=true}
    else if(lang==="remove"&&/^page\s*:/i.test(rest)){res.removes.push(rest.replace(/^page\s*:\s*/i,"").trim());res.any=true}});
  return res;
}
function mergeInto(d,p){
  if(p.css!==null)d.css=p.css;if(p.home!==null)d.home=p.home;
  p.pages.forEach(function(pg){var i=-1;d.pages.forEach(function(x,k){if(x.t===pg.t)i=k});if(i<0)d.pages.push(pg);else d.pages[i]=pg});
  p.removes.forEach(function(n){d.pages=d.pages.filter(function(x){return x.t!==n})});return d}
function mergeDraft(p){if(!draft)loadDraft();mergeInto(draft,p);saveDraft();paintSbar()}
function afterAdm(a){var p=parseSite(a);if(p.cut)add("model",t().cut,null,true);if(p.any)mergeDraft(p)}
function applyDraft(){
  if(!dirty())return;var base=healthCheck(),prev=cp(SITE),vs=jp(ls("sf-sitev"),[]);vs.unshift({ts:Date.now(),s:SITE});ls("sf-sitev",JSON.stringify(vs.slice(0,10)));
  SITE=cp(draft);ls("sf-site",JSON.stringify(SITE));applySite();paintSbar();closePv();add("model",t().sApplied);
  setTimeout(function(){var bad=healthCheck().filter(function(x){return base.indexOf(x)<0});if(bad.length){SITE=prev;ls("sf-site",JSON.stringify(SITE));applySite();paintSbar();add("model",t().docRev+bad.join("; "),null,true)}},500);
}
function discardDraft(){draft=cp(SITE);saveDraft();paintSbar();closePv();add("model",t().sDiscard)}
/* preview of the whole site with the draft applied; nothing goes live until saved */
var pvTab="p",pvDev=false;
function splitSrc(){return /<script\s[^>]*\bsrc="[^"]+"[^>]*><\/script>/i.test(SRC)}
function buildPreview(){var base=(splitSrc()&&/^https?:/i.test(location.href||""))?'<base href="'+String(location.href).replace(/[?#].*$/,"").replace(/[^\/]*$/,"")+'">':"";return SRC.replace("<head>",function(){return "<head>"+base+"<script>window.__DRAFT="+JSON.stringify(draft).replace(/</g,"\\u003c")+";window.__PREVIEW=1<\/script>"})}
function codeText(){var d=draft,o="/* CSS */\n"+(d.css||"")+"\n\n";if(d.home)o+="<!-- HOME -->\n"+d.home+"\n\n";d.pages.forEach(function(p){o+="<!-- PAGE: "+p.t+" -->\n"+p.h+"\n\n"});return o}
function paintPv(){var b=$("spBody");b.innerHTML="";
  if(pvTab==="p"){if(splitSrc()&&location.protocol==="file:"){b.textContent=t().pvFile;return}var f=document.createElement("iframe");f.setAttribute("sandbox","allow-scripts allow-popups allow-forms");f.srcdoc=buildPreview();if(pvDev)f.className="ph";b.appendChild(f)}
  else{var pr=document.createElement("pre");pr.textContent=codeText();b.appendChild(pr)}}
function openPv(){if(!draft)loadDraft();$("spv").classList.add("open");paintPv()}
function closePv(){$("spv").classList.remove("open");$("spBody").innerHTML=""}
$("sPv").onclick=openPv;$("sSave").onclick=applyDraft;$("sNo").onclick=discardDraft;$("spSave").onclick=applyDraft;$("spX").onclick=closePv;
$("tabP").onclick=function(){pvTab="p";paintPv()};$("tabC").onclick=function(){pvTab="c";paintPv()};$("devB").onclick=function(){pvDev=!pvDev;this.textContent=pvDev?"🖥":"📱";paintPv()};
$("deepT").onclick=function(){var on=deepOn();ls("sa-deep",on?"0":"1");this.setAttribute("aria-pressed",!on)};
$("teamT").onclick=function(){team=!team;ls("sa-team",team?"1":"0");this.setAttribute("aria-pressed",team)};

/* ---------- Admin AI: Master Control Room ---------- */
var SYSA_TXT="You are Suraiya, the master control room AI of the Suraiya Flash website. The owner talks to you to redesign the website and to add features or pages. You can also build standalone web apps and games as in normal chat. When the owner asks to change the website itself, change it ONLY with these fenced code blocks, always sending complete blocks and never fragments: (1) a fenced block whose info string is 'css site' containing the COMPLETE custom stylesheet for the site, keeping earlier rules you still want; (2) a fenced block whose info string is 'html page:Title' containing one complete self-contained HTML document for a new or updated page, which becomes a menu item named Title, with all CSS and JavaScript inline and no external files; (3) a fenced block whose info string is 'html home' containing a complete self-contained HTML document shown as an extra section on the home page; (4) a fenced block whose info string is 'remove page:Title' with any text inside, to delete a page. Before the blocks write one or two sentences in the owner's language describing the change. The owner previews and saves changes; nothing goes live until saved. Never hide or break #gear, #openChat, #menu or the h2 title. Always make everything mobile friendly."+QUALITY;
var DOMD="Site DOM for CSS: body > .app > nav#menu (div.logo with an img, then buttons) and main. main > div.top (h2#ttl, div.tools with .lang and button#gear), then div#homeView containing div#stage.stage with three article.card.glass (classes f, p, u; children .orb, h3, .bar), div#chatCard.chatcard.glass (h3 and button#openChat.btn), div#adBox, div#homeX; and div#pageView. CSS variables on :root: --bg --navy --white --muted --glass --line --grad --ok --warn --bad. Font: Hind Siliguri. Utility classes: .glass .btn. Use !important when overriding.";
function siteState(){var d=draft||SITE,o="CURRENT SITE STATE (unsaved draft included):\nCSS:\n"+(d.css||"(none)").slice(0,12000)+"\nHOME SECTION HTML:\n"+(d.home||"(none)").slice(0,8000)+"\n";
  d.pages.forEach(function(p){o+="PAGE ["+p.t+"] HTML:\n"+p.h.slice(0,8000)+"\n"});if(!d.pages.length)o+="PAGES: (none)\n";return o}
function SYSA(){return SYSA_TXT+"\n\n"+DOMD+connInfo()+"\n\n"+siteState()}
var DEEP_PLAN="ROLE: You are Suraiya Flash, the product thinker. Do not write code. Think independently, like a product owner and senior designer: infer who will use this and why, then write a brief in English (max 30 lines) with: 1) goal and audience; 2) must-have features; 3) extra features and details that YOU decide would make it clearly better than what was literally asked; 4) user flows and every important state (empty, loading, error, success); 5) content and visual direction; 6) edge cases and risks; 7) technical approach. Be specific.";
var QUICK_PLAN="ROLE: You are Suraiya Flash, the planner. Do not write code. Reply with a short numbered plan (max 8 lines, in English) of exactly what to build or change.";
var DEFAULT_REV="ROLE: You are Suraiya Ultra, the reviewer. Check the draft answer above for bugs, broken or incomplete HTML/CSS, mobile layout problems and anything that would hide #gear, #openChat, #menu or the title. Fix every problem and reply with the FINAL answer in the same block format (complete blocks, in the owner's language). Do not mention this review.";
var NEXT_NOTE=" After the final answer add one last line that starts with NEXT: followed by 3 to 4 short follow-up improvements the owner might want, separated by ' | ', in the owner's language.";
var LAST={plan:""};
function deepOn(){return ls("sa-deep")!=="0"}
async function teamRun(pg,cts,o){o=o||{};cts=cts||contents;
  var base=o.sys||sysFull(),M=MODELS,deep=o.deep!==undefined?o.deep:deepOn();
  pg.label(t().stg1);pg.badge(0);pg.cap(30);
  var plan=await ask(KEY,M[0][1],cts,base+"\n\n"+(deep?DEEP_PLAN:QUICK_PLAN));
  LAST.plan=plan;
  pg.to(33);pg.label(t().stg2);pg.badge(1);pg.cap(63);
  var built=await ask(KEY,M[1][1],cts,base+"\n\nROLE: You are Suraiya Pro, the builder. Follow this brief completely, including every extra feature it lists, and write the final answer in the required format.\nBRIEF:\n"+plan);
  pg.to(66);pg.label(t().stg3);pg.badge(2);pg.cap(93);
  var rv=(o.review||DEFAULT_REV)+"\nBRIEF THE BUILDER WAS GIVEN (check that every item was implemented):\n"+plan+(o.next===false?"":NEXT_NOTE);
  var c2=cts.concat([{role:"model",parts:[{text:built}]},{role:"user",parts:[{text:rv}]}]);
  return await ask(KEY,M[2][1],c2,base);
}
function extractNext(a){var m=/(?:^|\n)[ \t]*NEXT:[ \t]*([^\n]+)[ \t]*$/.exec(a);if(!m)return{text:a,next:[]};return{text:a.slice(0,m.index).replace(/\s+$/,""),next:m[1].split("|").map(function(s){return s.trim()}).filter(Boolean).slice(0,4)}}
function addThink(d,plan){var b=d.querySelector(".b"),dt=document.createElement("details"),sm=document.createElement("summary"),pre=document.createElement("pre");sm.textContent=t().thinkT;pre.textContent=plan;pre.style.whiteSpace="pre-wrap";dt.appendChild(sm);dt.appendChild(pre);b.appendChild(dt)}
function addNext(d,list){if(!list||!list.length)return;var b=d.querySelector(".b"),w=document.createElement("div"),l=document.createElement("div");w.className="chips";l.textContent=t().nxT;l.style.cssText="margin-top:10px;color:var(--muted);font-size:13px";b.appendChild(l);
  list.forEach(function(x){var c=document.createElement("button");c.type="button";c.textContent=x;c.onclick=function(){$("txt").value=x;send()};w.appendChild(c)});b.appendChild(w)}

/* ---------- Site doctor: health check, repair by three AIs, safe rollback ---------- */
function vis(e){if(!e||!e.getBoundingClientRect)return false;var r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>1&&r.height>1&&c.display!=="none"&&c.visibility!=="hidden"&&parseFloat(c.opacity)>.1}
function rgb(s){var m=/rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(s||"");return m?[+m[1],+m[2],+m[3]]:null}
function healthCheck(){try{return healthCheck0()}catch(e){return []}}
function healthCheck0(){
  var is=[],home=curView<0;
  if(!vis($("gear")))is.push("settings button #gear is hidden or missing");
  if(!vis($("ttl")))is.push("site title #ttl is hidden");
  if(!vis($("menu")))is.push("menu #menu is hidden");
  if(home&&!vis($("openChat")))is.push("chat button #openChat is hidden");
  if(home&&!vis($("stage")))is.push("model cards #stage are hidden");
  var de=document.documentElement;if(de.scrollWidth>de.clientWidth+8)is.push("page overflows horizontally");
  var cs=getComputedStyle(document.body),f=rgb(cs.color),b=rgb(cs.backgroundColor);
  if(f&&b&&Math.abs(f[0]-b[0])+Math.abs(f[1]-b[1])+Math.abs(f[2]-b[2])<90)is.push("body text color is too close to the background color");
  return is;
}
function paintDoc(is,errs){var o=$("docOut");o.style.color="var(--white)";
  if(!is.length&&!errs.length){o.style.color="var(--ok)";o.textContent=t().docOk;return}
  o.innerHTML=(is.length?"<b>"+t().docIssues+"</b><br>"+is.map(function(x){return "• "+esc(x)}).join("<br>"):"")+(errs.length?(is.length?"<br>":"")+"<b>"+t().docErr+"</b><br>"+errs.map(function(e){return "• "+esc(e.m)}).join("<br>"):"")}
function dmsg(s,bad){var o=$("docOut");o.style.color=bad?"var(--bad)":"var(--ok)";o.textContent=s}
function applyLive(ns){var prev=cp(SITE),vs=jp(ls("sf-sitev"),[]);vs.unshift({ts:Date.now(),s:prev});ls("sf-sitev",JSON.stringify(vs.slice(0,10)));SITE=cp(ns);ls("sf-site",JSON.stringify(SITE));applySite();return prev}
var docBusy=false;
async function runScan(auto){
  var is=healthCheck(),errs=ERRS.slice(-5);paintDoc(is,errs);
  if(is.length&&auto&&ls("sa-doc")!=="0"&&hasAI()&&!docBusy)await repair(true);
}
async function repair(auto){
  if(docBusy)return;if(!hasAI()){dmsg(t().need,true);return}
  docBusy=true;var keep=draft,is=healthCheck(),errs=ERRS.slice(-6).map(function(e){return e.m}).join("\n"),note=$("docNote").value.trim();
  draft=cp(SITE);dmsg(t().docWork);
  try{
    var q="SITE DOCTOR REQUEST. The live website has a problem. Diagnose it and fix it using ONLY the allowed site-layer blocks (css site, html page, html home, remove page), sending complete corrected blocks. Health check issues found by the browser:\n"+(is.join("\n")||"(none detected)")+"\nRecent JavaScript errors:\n"+(errs||"(none)")+"\nOwner's note: "+(note||"(none)")+"\nIf the cause is in the custom CSS or pages, fix it, for example by removing rules that hide #gear, #openChat, #menu or #ttl or that cause horizontal overflow. If nothing in the site layer can fix it, reply with one sentence and no code blocks.";
    var noop={label:function(){},badge:function(){},cap:function(){},to:function(){}};
    var a=await teamRun(noop,[{role:"user",parts:[{text:q}]}],{deep:false,next:false}),p=parseSite(a);
    if(!p.any||p.cut){dmsg(t().docNoChg,true);return}
    var prev=applyLive(mergeInto(cp(SITE),p));
    await new Promise(function(r){setTimeout(r,400)});
    var after=healthCheck();
    if(after.length>0&&after.length>=is.length){SITE=prev;ls("sf-site",JSON.stringify(SITE));applySite();dmsg(t().docStill,true)}
    else dmsg(t().docFixed);
  }catch(e){dmsg("⚠ "+e.message,true)}
  finally{draft=keep;docBusy=false;paintSbar()}
}
$("docAuto").onclick=function(){var on=ls("sa-doc")!=="0";ls("sa-doc",on?"0":"1");this.setAttribute("aria-pressed",!on)};
$("docScan").onclick=function(){runScan(false)};
$("docFix").onclick=function(){repair(false)};
/* GitHub: download or copy index.html with the saved design, ad and login settings baked in */
function exportHtml(){
  var baked={"sf-site":JSON.stringify(SITE),"sf-ad":cfg("sf-ad")||"","sf-login":cfg("sf-login")==="0"?"0":"1","sf-gcid":cfg("sf-gcid")||"","sf-proxy":cfg("sf-proxy")||""};
  var s=SRC.replace(/<script id="baked">[\s\S]*?<\/script>\s*/,"");
  return s.replace("<head>",function(){return '<head><script id="baked">window.__BAKED='+JSON.stringify(baked).replace(/</g,"\\u003c")+';<\/script>'});
}
$("ghDl").onclick=function(){var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([exportHtml()],{type:"text/html"}));a.download="index.html";document.body.appendChild(a);a.click();a.remove()};
$("ghCp").onclick=function(){copy(exportHtml(),this,t().ghCp)};

/* ---------- Other websites: paste a live link in the locker chat, the three AIs edit it, publish to GitHub ---------- */
var ext={on:false,url:"",owner:"",repo:"",branch:"",tok:"",files:{},order:[],canWrite:false,pending:null,prev:null},xArm=false;
var TEXTEXT=/\.(html?|css|js|mjs|json|svg|md|txt|xml|webmanifest)$/i;
var EXT_SYS="You are a team of senior web developers and designers working on an existing live website. You receive every file of the site and the owner's request, possibly with attached images or videos that you must study carefully. Decide for yourself what changes and features the request needs and build them professionally and realistically, in exactly the style the owner describes. The owner may ask for a small edit or for a complete redesign from scratch, and both are allowed. Reply with one to three sentences in the owner's language describing what you did, then every changed or new file in exactly this format: a line '=== FILE: path ===', the COMPLETE file content, then a line '=== END FILE ==='. Include only files you change or create, never wrap files in markdown fences, keep paths relative (like index.html or css/style.css), keep everything that must keep working, and make the result responsive, accessible, polished and fast. Games need real mechanics, keyboard and touch controls, score and restart. Never include secrets or API keys. "+RULES_EN;
var EXT_REV="ROLE: You are Suraiya Ultra, the reviewer. Check every file in the draft answer above for syntax errors, broken or truncated code, files that other files need but are missing, lost existing features and mobile layout problems. Fix every problem and reply with the FINAL answer in the same format: one to three sentences, then every changed or new file as '=== FILE: path ===', the complete content, '=== END FILE ==='.";
function b64e(s){return btoa(unescape(encodeURIComponent(s)))}
function b64d(s){return decodeURIComponent(escape(atob(String(s).replace(/\s/g,""))))}
function parseGh(u){try{var x=new URL(u);if(!/\.github\.io$/i.test(x.hostname))return null;var o=x.hostname.split(".")[0],seg=x.pathname.split("/").filter(Boolean)[0];return{owner:o,repo:seg&&!/\.html?$/i.test(seg)?seg:o+".github.io"}}catch(e){return null}}
async function gh(path,opt){
  var hd={Accept:"application/vnd.github+json"};if(ext.tok)hd.Authorization="Bearer "+ext.tok;if(opt&&opt.body)hd["Content-Type"]="application/json";
  var r=await fetch("https://api.github.com"+path,{method:(opt&&opt.method)||"GET",headers:hd,body:opt&&opt.body}),d={};
  try{d=await r.json()}catch(e){}if(!r.ok)throw new Error(d.message||("HTTP "+r.status));return d;
}
function rank(p){return p==="index.html"?0:/\.html?$/i.test(p)?1:/\.css$/i.test(p)?2:/\.js$/i.test(p)?3:4}
async function extConnect(url){
  var tok=$("exTok").value.trim()||ls("sa-ghtok")||"";
  ext.tok=tok;ext.on=false;ext.files={};ext.order=[];ext.prev=null;ext.pending=null;ext.url=url;ext.canWrite=false;ext.owner="";ext.repo="";ext.branch="";
  var g=parseGh(url),isGh=!!g;
  if(g&&tok){
    var repo=await gh("/repos/"+g.owner+"/"+g.repo);ext.owner=g.owner;ext.repo=g.repo;ext.branch=repo.default_branch;ext.canWrite=!!(repo.permissions&&repo.permissions.push);
    var tr=await gh("/repos/"+g.owner+"/"+g.repo+"/git/trees/"+encodeURIComponent(ext.branch)+"?recursive=1");
    var list=(tr.tree||[]).filter(function(e){return e.type==="blob"&&TEXTEXT.test(e.path)&&e.size<=80000&&!/(^|\/)(node_modules|\.git|vendor|dist|build)\//.test(e.path)});
    list.sort(function(a,b){return rank(a.path)-rank(b.path)});
    var tot=0,pick=[];list.forEach(function(e){if(pick.length<14&&tot+e.size<=250000){pick.push(e);tot+=e.size}});
    var got=await Promise.all(pick.map(function(e){return gh("/repos/"+g.owner+"/"+g.repo+"/git/blobs/"+e.sha)}));
    pick.forEach(function(e,i){ext.files[e.path]={sha:e.sha,text:b64d(got[i].content)};ext.order.push(e.path)});
    if(!ext.order.length)throw new Error(t().exEmpty);
  }else{
    var r=await fetch(url);if(!r.ok)throw new Error("HTTP "+r.status);
    ext.files["index.html"]={sha:"",text:await r.text()};ext.order=["index.html"];
  }
  for(var k in ext.files)if(/sf-akeys|sa-draft/.test(ext.files[k].text)){ext.on=false;ext.files={};ext.order=[];throw new Error(t().exSelf)}
  ext.on=true;paintX();return{n:ext.order.length,canWrite:ext.canWrite,gh:isGh,tok:!!tok};
}
function hostOf(u){try{var x=new URL(u);return x.hostname+(x.pathname.length>1?x.pathname.replace(/\/$/,""):"")}catch(e){return u}}
function paintX(){
  var b=$("xbar");if(!b||!ext)return;var on=ADM&&ext.on;b.classList.toggle("show",!!on);if(!on)return;
  var np=ext.pending?Object.keys(ext.pending).length:0,x=t();
  $("xst").textContent=x.xOn+hostOf(ext.url)+" · "+ext.order.length+" "+x.xN+" · "+(ext.canWrite?x.xW:x.xR)+(np?" · "+x.xP+np:"");
  $("xPub").classList.toggle("hide",!(ext.canWrite&&np));$("xUndo").classList.toggle("hide",!ext.prev);
}
function normP(p){return String(p).split("#")[0].split("?")[0].replace(/^\.?\//,"")}
function baseUrl(){var u=ext.url||"";if(!/^https?:/i.test(u))return"";u=u.split("#")[0].split("?")[0];return /\/[^\/]*\.[^\/]*$/.test(u)?u.replace(/[^\/]*$/,""):(u.endsWith("/")?u:u+"/")}
function bundle(map){
  var k=map["index.html"]!=null?"index.html":Object.keys(map).filter(function(p){return /\.html?$/i.test(p)})[0];if(!k)return"";
  var html=map[k];
  html=html.replace(/<link\b[^>]*>/gi,function(m){var hm=/href=["']([^"']+)["']/i.exec(m),p=hm&&normP(hm[1]);return(p&&/\.css$/i.test(p)&&map[p]!=null&&/stylesheet/i.test(m))?"<style>"+map[p]+"</style>":m});
  html=html.replace(/<script\b([^>]*)\bsrc=["']([^"']+)["']([^>]*)>\s*<\/script>/gi,function(m,a,s,b){var p=normP(s);return map[p]!=null?"<script"+a+b+">"+map[p].replace(/<\/script/gi,"<\\/script")+"<\/script>":m});
  var base=baseUrl();if(base)html=html.replace(/<head[^>]*>/i,function(m){return m+'<base href="'+base+'">'});
  return html;
}
function parseFiles(a){
  var re=/=== FILE: (.+?) ===\r?\n([\s\S]*?)\r?\n=== END FILE ===/g,m,files={},n=0;
  while((m=re.exec(a))){var p=m[1].trim().replace(/^\.?\//,"");if(/^[\w][\w.\-\/]*$/.test(p)&&p.indexOf("..")<0&&TEXTEXT.test(p)){files[p]=m[2];n++}}
  var rest=a.replace(re,""),cut=/=== FILE:/.test(rest);
  Object.keys(files).forEach(function(p){var o=ext.files[p];if(o&&/\.html?$/i.test(p)&&/<\/html>/i.test(o.text)&&!/<\/html>/i.test(files[p]))cut=true});
  return{desc:rest.split("=== FILE:")[0].replace(/=== END FILE ===/g,"").trim(),files:files,count:n,cut:cut};
}
async function extEdit(req,ma,pg){LAST.plan="";
  var files=ext.order.map(function(p){return "=== FILE: "+p+" ===\n"+ext.files[p].text+"\n=== END FILE ==="}).join("\n");
  var parts=[{text:"WEBSITE FILES:\n"+files+"\n\nOWNER REQUEST:\n"+req}];
  ma.forEach(function(a){parts.push({inline_data:{mime_type:a.mime,data:a.data}})});
  return parseFiles(await teamRun(pg,[{role:"user",parts:parts}],{sys:EXT_SYS+aiNote(),review:EXT_REV}));
}
function fileCard(files){
  var w=document.createElement("div"),h=document.createElement("div"),s=document.createElement("span"),map={},k;
  w.className="cb";h.className="cbh";s.textContent="📦 "+Object.keys(files).length+" "+t().xN;h.appendChild(s);w.appendChild(h);
  for(k in ext.files)map[k]=ext.files[k].text;for(k in files)map[k]=files[k];
  var doc=bundle(map);
  if(doc){var fr=null;
    h.appendChild(btn(t().pvw,function(b){if(!fr){fr=frame(doc);w.insertBefore(fr,w.children[1]||null);b.textContent=t().cod}else{var hid=fr.style.display==="none";fr.style.display=hid?"block":"none";b.textContent=hid?t().cod:t().pvw}}));
    h.appendChild(btn(t().full,function(){var o=document.createElement("div");o.id="pv";var hh=document.createElement("div");hh.className="cbh";var sp=document.createElement("span");sp.textContent="Preview";hh.appendChild(sp);hh.appendChild(btn("✕",function(){o.remove()}));o.appendChild(hh);o.appendChild(frame(doc));document.body.appendChild(o)}));
    h.appendChild(btn(t().dl,function(){var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([doc],{type:"text/html"}));a.download="preview.html";document.body.appendChild(a);a.click();a.remove()}))}
  Object.keys(files).forEach(function(p){var d=document.createElement("details"),sm=document.createElement("summary"),pre=document.createElement("pre");
    sm.textContent=p+" ("+(ext.files[p]?t().xChg:t().xNew)+")";pre.textContent=files[p];d.appendChild(sm);d.appendChild(pre);w.appendChild(d)});
  return w;
}
function showExt(res){
  if(res.cut){add("model",t().exCut,null,true);return}
  if(!res.count){var m0=res.desc||t().exNoFiles;add("model",m0);cur.m.push({r:"a",t:m0});return}
  ext.pending=res.files;var nx=extractNext(res.desc||""),dtx=nx.text||t().exDone,d=add("model",dtx);d.querySelector(".b").appendChild(fileCard(res.files));if(LAST.plan)addThink(d,LAST.plan);addNext(d,nx.next);
  cur.m.push({r:"a",t:dtx+" ["+Object.keys(res.files).join(", ")+"]"});paintX();
}
async function extFlow(q,um,ma){
  var rest=um?q.replace(um,"").trim():q;
  if(um&&(!ext.on||ext.url!==um)){
    var w=workRow(),pg=startProg(w);pg.label(t().exConnecting);
    try{var r=await extConnect(um);await pg.finish("");w.remove();
      var msg=t().exOnMsg.replace("{n}",r.n)+(r.canWrite?t().exCan:(r.gh?(r.tok?t().exCant:t().exNoTok):t().exNoGh))+" "+t().exAsk;
      add("model",msg);cur.m.push({r:"a",t:msg})}
    catch(e){pg.stop();w.remove();var em=e.message;if(/failed to fetch|networkerror|load failed/i.test(em))em=t().exCors;add("model",t().exFetchFail+em,null,true);return}
    if(!rest&&!ma.length)return;
  }
  if(!ext.on)return;
  var w2=workRow(),pg2=startProg(w2);pg2.label(t().exWork);
  try{var res=await extEdit(rest||"Study the attached files and improve the website accordingly.",ma,pg2);await pg2.finish("");w2.remove();showExt(res)}
  catch(e){pg2.stop();w2.remove();add("model","⚠ "+e.message,null,true)}
}
$("exTok").oninput=function(){var v=this.value.trim();if(v){ls("sa-ghtok",v);$("exSt").textContent=t().exSaved}else{try{localStorage.removeItem("sa-ghtok")}catch(e){}$("exSt").textContent=""}};
$("xPub").onclick=async function(){
  var b=this;if(!ext.pending)return;
  if(!xArm){xArm=true;b.textContent=t().exSure;setTimeout(function(){xArm=false;b.textContent=t().xPub},5000);return}
  xArm=false;b.textContent=t().xPub;
  var paths=Object.keys(ext.pending),prev={},done=0;
  try{
    for(var i=0;i<paths.length;i++){var p=paths[i],old=ext.files[p];$("xst").textContent=t().exPubing.replace("{i}",i+1).replace("{n}",paths.length);
      var body={message:"Update via Suraiya Flash",content:b64e(ext.pending[p]),branch:ext.branch};if(old&&old.sha)body.sha=old.sha;
      var r=await gh("/repos/"+ext.owner+"/"+ext.repo+"/contents/"+encodeURI(p),{method:"PUT",body:JSON.stringify(body)});
      prev[p]=old?{existed:true,text:old.text}:{existed:false};ext.files[p]={sha:r.content.sha,text:ext.pending[p]};if(ext.order.indexOf(p)<0)ext.order.push(p);
      delete ext.pending[p];done++}
    ext.pending=null;ext.prev=prev;add("model",t().exPubd)}
  catch(e){if(done)ext.prev=prev;if(ext.pending&&!Object.keys(ext.pending).length)ext.pending=null;add("model",t().exPubFail+e.message,null,true)}
  paintX();
};
$("xUndo").onclick=async function(){
  if(!ext.prev)return;var ps=Object.keys(ext.prev);
  try{
    for(var i=0;i<ps.length;i++){var p=ps[i],pv=ext.prev[p],c=ext.files[p],base="/repos/"+ext.owner+"/"+ext.repo+"/contents/"+encodeURI(p);
      if(pv.existed){var r=await gh(base,{method:"PUT",body:JSON.stringify({message:"Restore previous version via Suraiya Flash",content:b64e(pv.text),sha:c.sha,branch:ext.branch})});ext.files[p]={sha:r.content.sha,text:pv.text}}
      else{await gh(base,{method:"DELETE",body:JSON.stringify({message:"Remove file via Suraiya Flash",sha:c.sha,branch:ext.branch})});delete ext.files[p];ext.order=ext.order.filter(function(x){return x!==p})}}
    ext.prev=null;add("model",t().exUndone)}
  catch(e){add("model",t().exPubFail+e.message,null,true)}
  paintX();
};
$("xOff").onclick=function(){ext.on=false;ext.pending=null;ext.prev=null;ext.files={};ext.order=[];paintX();add("model",t().xOffMsg)};

/* ---------- Proxy: a Cloudflare Worker holds the Gemini key so visitors can chat without one ---------- */
function hasAI(){return !!(KEY||(cfg("sf-proxy")||"").trim())}
async function apiPx(px,model,body){
  var r;try{r=await fetch(px,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:model,body:body})})}catch(e){throw new Error(t().net)}
  var d={};try{d=await r.json()}catch(e){}
  if(!r.ok)throw new Error((d.error&&d.error.message)||(typeof d.error==="string"?d.error:"")||("HTTP "+r.status));return d;
}
$("pxUrl").oninput=function(){var v=this.value.trim();if(v)ls("sf-proxy",v);else{try{localStorage.removeItem("sf-proxy")}catch(e){}}};
$("pxTest").onclick=async function(){var px=$("pxUrl").value.trim();if(!/^https:\/\//i.test(px)){note("bad",t().pxBad+"https://");return}
  note("",t().saving);try{await apiPx(px,MODELS[0][1],{contents:[{role:"user",parts:[{text:"Say OK"}]}]});note("",t().pxOk)}catch(e){note("bad",t().pxBad+e.message)}};

/* ---------- Connections: the AIs can call servers and apps you connect (every risky call needs your approval) ---------- */
var conns=jp(ls("sa-conns"),[]);
function saveConns(){ls("sa-conns",JSON.stringify(conns))}
function paintConns(){var l=$("cnList");if(!l)return;
  l.innerHTML=conns.length?conns.map(function(c,i){return '<div class="kc"><b>'+esc(c.name)+'</b> <span class="chip">'+esc(c.auth)+'</span><code>'+esc(c.base)+'</code><div class="rw"><button class="btn ghost sm" type="button" data-d="'+i+'">'+t().ndel+'</button></div></div>'}).join(""):'<p class="msg" style="color:var(--muted)">'+t().cnNoneL+'</p>';
  $("cnGet").setAttribute("aria-pressed",ls("sa-getauto")!=="0")}
function connInfo(){
  if(!conns.length)return"";
  return "\n\nCONNECTED SERVERS you may call: "+conns.map(function(c){return c.name+" = "+c.base+(c.desc?" ("+c.desc+")":"")}).join("; ")+". To call one, reply with a fenced code block whose info string is api and whose content is JSON like {\"connection\":\"name\",\"method\":\"GET\",\"path\":\"/x?y=1\",\"body\":{}}. The app asks the owner for approval, runs the request and sends you the result so you can continue. Authentication is added by the app, so never ask for or print secrets. Use at most 3 calls per reply and explain briefly what you are doing."}
function parseApi(a){var re=/```api[^\n]*\n([\s\S]*?)```/g,m,out=[];while((m=re.exec(a))){try{var o=JSON.parse(m[1]);if(o&&o.connection)out.push(o)}catch(e){}}return out}
async function apiExec(sp){
  var c=conns.filter(function(x){return x.name.toLowerCase()===String(sp.connection||"").toLowerCase()})[0];if(!c)throw new Error(t().cnNone+sp.connection);
  var m=String(sp.method||"GET").toUpperCase();if(!/^(GET|POST|PUT|PATCH|DELETE)$/.test(m))throw new Error("Bad method");
  var p=String(sp.path||"/");if(/^[a-z][a-z0-9+.\-]*:/i.test(p)||p.indexOf("..")>=0||p.indexOf("//")===0)throw new Error("Bad path");if(p[0]!=="/")p="/"+p;
  var url=c.base.replace(/\/+$/,"")+p,hd={Accept:"application/json"},body=sp.body!=null&&m!=="GET"?JSON.stringify(sp.body):undefined;
  if(c.auth==="bearer")hd.Authorization="Bearer "+c.secret;else if(c.auth==="header")hd[c.hname||"X-API-Key"]=c.secret;else if(c.auth==="query")url+=(url.indexOf("?")<0?"?":"&")+encodeURIComponent(c.hname||"key")+"="+encodeURIComponent(c.secret);
  if(body)hd["Content-Type"]="application/json";
  var rl=(cfg("sf-proxy")||"").trim(),rk=ls("sa-rkey")||"";
  try{var r=await fetch(url,{method:m,headers:hd,body:body});return{status:r.status,text:(await r.text()).slice(0,20000)}}
  catch(e){
    if(!(rl&&rk))throw new Error(t().cnCors);
    var r2=await fetch(rl,{method:"POST",headers:{"Content-Type":"application/json","X-Relay-Key":rk},body:JSON.stringify({relay:{url:url,method:m,headers:hd,body:body}})}),d={};
    try{d=await r2.json()}catch(x){}if(!r2.ok)throw new Error(d.error||("HTTP "+r2.status));return{status:d.status,text:String(d.body||"").slice(0,20000)}}
}
function askApi(sp){
  return new Promise(function(res){
    var m=String(sp.method||"GET").toUpperCase(),auto=m==="GET"&&ls("sa-getauto")!=="0";
    var w=document.createElement("div"),h=document.createElement("div"),s=document.createElement("span"),pre=document.createElement("pre"),row=document.createElement("div");
    w.className="cb";h.className="cbh";row.className="cbh";s.textContent="🔗 "+sp.connection+" · "+m+" "+sp.path;h.appendChild(s);w.appendChild(h);
    pre.textContent=sp.body!=null?JSON.stringify(sp.body,null,2):"—";w.appendChild(pre);
    if(!auto){row.appendChild(btn(t().cnAppr,function(){row.remove();res(true)}));row.appendChild(btn(t().cnRej,function(){row.remove();res(false)}));w.appendChild(row)}
    var d=add("model",auto?t().cnAuto:t().cnAsk);d.querySelector(".b").appendChild(w);if(auto)res(true);
  });
}
async function agentLoop(a){
  for(var round=0;round<4;round++){
    var calls=parseApi(a).slice(0,3);if(!calls.length)return;
    var results=[];
    for(var i=0;i<calls.length;i++){var sp=calls[i];
      if(!(await askApi(sp))){results.push("REJECTED by the owner: "+JSON.stringify(sp));continue}
      try{var r=await apiExec(sp);results.push("RESULT "+sp.connection+" "+sp.method+" "+sp.path+" -> HTTP "+r.status+"\n"+r.text);add("model","↳ HTTP "+r.status+"\n```\n"+r.text.slice(0,1200)+"\n```")}
      catch(e){results.push("ERROR: "+e.message);add("model","⚠ "+e.message,null,true)}}
    var msg="API RESULTS:\n"+results.join("\n\n");
    contents.push({role:"user",parts:[{text:msg}]});cur.m.push({r:"u",t:"[API] "+results.map(function(x){return x.split("\n")[0]}).join(" | ")});
    var w=workRow(),pg=startProg(w);
    try{a=await ask(KEY,MODELS[2][1],contents,sysFull());var nx=extractNext(a);a=nx.text;contents.push({role:"model",parts:[{text:a}]});cur.m.push({r:"a",t:a});saveChats();await pg.finish(a);w.remove();var d=add("model",a);addNext(d,nx.next)}
    catch(e){pg.stop();w.remove();contents.pop();cur.m.pop();add("model","⚠ "+e.message,null,true);return}
  }
}
$("cnList").onclick=function(e){var b=e.target.closest("button");if(!b)return;conns.splice(+b.dataset.d,1);saveConns();paintConns()};
$("cnAdd").onclick=function(){var n=$("cnName").value.trim(),b=$("cnBase").value.trim().replace(/\/+$/,""),m=$("cnMsg");m.className="msg";
  if(!n||!/^https:\/\//i.test(b)){m.className="msg bad";m.textContent=t().cnNeed;return}
  conns=conns.filter(function(c){return c.name.toLowerCase()!==n.toLowerCase()});
  conns.push({name:n,base:b,auth:$("cnAuth").value,hname:$("cnH").value.trim(),secret:$("cnSec").value,desc:$("cnDesc").value.trim()});saveConns();
  ["cnName","cnBase","cnH","cnSec","cnDesc"].forEach(function(i){$(i).value=""});m.textContent=t().cnDone;paintConns()};
$("cnPlay").onclick=function(){$("cnName").value="GooglePlay";$("cnBase").value="https://androidpublisher.googleapis.com/androidpublisher/v3";$("cnAuth").value="bearer";$("cnDesc").value="Google Play Developer API (apps, tracks, reviews, listings)"};
$("cnGh").onclick=function(){$("cnName").value="GitHub";$("cnBase").value="https://api.github.com";$("cnAuth").value="bearer";$("cnDesc").value="GitHub REST API (repositories, issues, files)"};
$("cnGet").onclick=function(){var on=ls("sa-getauto")!=="0";ls("sa-getauto",on?"0":"1");this.setAttribute("aria-pressed",!on)};
$("cnRk").oninput=function(){ls("sa-rkey",this.value.trim())};

$("lockDr").onclick=function(){dr(false);openLock()};
$("gLogo").src=LOGO;fillModels();applySite();renderAd();
