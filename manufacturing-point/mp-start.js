// Produced by Jack Orville Rose Jr.
(function(){
const S=window.SIM,D=window.SIMDATA,$=s=>document.querySelector(s),esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const K='kp.campaign.v1',DK='kp.demos.v1';let go;window.__kpGo=new Promise(r=>go=r);
const KPC=window.KPC={mode:window.__llEarly?'ll':'god',sel:null,name:''};
// Setup can build the full Master Campus (god mode, all plants) behind the start screen, so Simulator then opens at once.
// If another mode or campus is picked after that, the page reloads straight into it (that world is built differently).
window.__mpPrebuild=()=>{if(window.__mpPrebuilt)return;window.__mpPrebuilt=true;KPC.mode='god';KPC.sel=null;go();};
const rebootTo=q=>{location.href=location.pathname+'?'+q;};
const def=id=>D.PLANTS.find(p=>p.id===id);
const load=()=>{try{return JSON.parse(localStorage.getItem(K)||'null')}catch(e){return null}};
const demos=()=>{try{return JSON.parse(localStorage.getItem(DK)||'[]')}catch(e){return []}};
const saveDemos=a=>{try{localStorage.setItem(DK,JSON.stringify(a))}catch(e){}};
// single start: God mode (campaign modes removed)
$('#kp-ll').onclick=()=>{if(window.__mpPrebuilt){rebootTo('go=ll');return;}KPC.mode='ll';document.body.classList.add('ty-on');$('#kp-start').hidden=true;import('./ll.js?v=13').then(()=>window.KPLessons.start(window.__lld)).catch(e=>{alert('Lessons Learned failed to load: '+e.message);location.href=location.pathname;});};
$('#kp-ty').onclick=()=>{if(window.__mpPrebuilt){rebootTo('go=ty');return;}KPC.mode='tycoon';document.body.classList.add('ty-on');$('#kp-start').hidden=true;import('./tycoon.js?v=5').then(()=>window.KPTycoon.start()).catch(e=>{alert('Tycoon mode failed to load: '+e.message);location.reload();});};

// ---- Campuses: Master Campus (every site) or a single-plant campus; Lessons Learned "run this plant" uses the same path ----
const stopOthers=keep=>{try{const l1=S.log1;S.log1=()=>{};D.PLANTS.forEach(p=>{if(p.id!==keep)try{S.lineStop(p.id);}catch(e){}});S.log1=l1;if(S.alarms)S.alarms.length=0;}catch(e){}};
const campusList=()=>{const seen=new Set(),out=[];(D.COMPANY.divs||[]).forEach(dv=>{const ps=(dv[3]||[]).map(id=>def(id)).filter(p=>p&&p.id!=='llp'&&p.stations&&p.stations.length&&!seen.has(p.id));ps.forEach(p=>seen.add(p.id));if(ps.length)out.push([dv[1],ps]);});const rest=D.PLANTS.filter(p=>p.id!=='llp'&&!seen.has(p.id)&&p.stations&&p.stations.length);if(rest.length)out.push(['Other sites',rest]);return out;};
const campusCount=()=>campusList().reduce((a,g)=>a+g[1].length,0);
const quSites=()=>{const out=new Set();const st2p={};D.PLANTS.forEach(p=>(p.stations||[]).forEach(x=>st2p[x.id]=p.id));(window.QUC||[]).forEach(c=>c.s.forEach(l=>{const a=l[1];if(st2p[a])out.add(st2p[a]);else{const p=D.PLANTS.find(p=>p.id===a||p.code===a);if(p)out.add(p.id);}}));return out;};
const campusOpts=(sel,q)=>{const f=String(q||'').trim().toLowerCase();let h=`<option value="master"${sel==='master'?' selected':''}>🏭 Master Campus — all ${D.PLANTS.filter(p=>p.id!=='llp').length} sites together (the original campus)</option>`+((window.QUC||[]).length?`<option value="qu"${sel==='qu'?' selected':''}>🎓 Quality University campus — the ${quSites().size} sites the 39 courses visit</option>`:'');campusList().forEach(([dn,ps])=>{const m=ps.filter(p=>!f||(p.code+' '+p.name+' '+(p.short||'')+' '+dn+' '+(p.industries||[]).join(' ')).toLowerCase().includes(f));if(m.length)h+=`<optgroup label="${esc(dn)} — ${m.length} single-plant campus${m.length>1?'es':''}">`+m.map(p=>`<option value="${p.id}"${sel===p.id?' selected':''}>${esc(p.code)} · ${esc(p.short||p.name)}</option>`).join('')+'</optgroup>';});return h;};
const campusInfo=id=>{if(id==='qu')return `<b>Quality University campus</b><br>Only the ${quSites().size} sites used by the 39 quality courses are built: receiving, inspection & NDE, the QA lab, document control, headquarters, the valve, flange and pipe plants, distribution and more. Loads quickly and every course lesson has its place.`;if(id==='master')return `All sites on one campus: the main halls, utilities, warehouses, IT/IS and the 200-plant Industrial Park. Full god mode.`;const p=def(id);if(!p)return '';return `<b>${esc(p.name)}</b><br>${p.stations.length} stations · ${esc((p.industries||[]).slice(0,2).join(' · '))}<br><small>A campus of its own: only this plant is built and run, so it loads quickly.</small>`;};
{const pre=document.getElementById('kp-campbox');const box=pre||document.createElement('div');box.id='kp-campbox';const q0=pre&&pre.querySelector('#kp-campq')?pre.querySelector('#kp-campq').value:'';box.innerHTML=`<label for="kp-camp"><b>Choose your campus</b> <small>${campusCount()} single-plant campuses + the Master Campus</small></label><input id="kp-campq" type="search" placeholder="Search plants — e.g. brewery, valve, steel…" aria-label="Search campuses" autocomplete="off"><select id="kp-camp" aria-label="Campus"></select><div id="kp-campinfo"></div>`;
 const sc=$('#kp-splash');const sub=sc&&sc.querySelector('.sub');if(sc&&!pre){if(sub)sub.after(box);else sc.prepend(box);}if(q0){const qq=box.querySelector('#kp-campq');if(qq)qq.value=q0;}
 let last='master';try{last=localStorage.getItem('kp.campus')||'master';}catch(e){}if(last!=='master'&&last!=='qu'&&!def(last))last='master';
 const sel=$('#kp-camp'),qi=$('#kp-campq'),info=$('#kp-campinfo');const fill=()=>{const keep=sel.value||last;sel.innerHTML=campusOpts(keep,qi.value);if(!sel.value&&sel.options.length)sel.selectedIndex=0;info.innerHTML=campusInfo(sel.value);};
 sel.innerHTML=campusOpts(last,'');info.innerHTML=campusInfo(sel.value);sel.onchange=()=>{info.innerHTML=campusInfo(sel.value);try{localStorage.setItem('kp.campus',sel.value);}catch(e){}};qi.oninput=fill;
 const st=document.createElement('style');st.textContent='#kp-campbox{max-width:620px;margin:0 auto 22px;text-align:left;background:#10161bcc;border:1px solid #2b3744;border-left:4px solid #ffcf1f;border-radius:10px;padding:12px 14px;backdrop-filter:blur(6px)}#kp-campbox label{display:block;margin-bottom:6px}#kp-campbox label small{color:#8e9aa3;margin-left:6px}#kp-campbox input,#kp-campbox select{width:100%;box-sizing:border-box;background:#0b1014;color:#e7ecef;border:1px solid #2b3744;border-radius:8px;padding:9px 10px;font:inherit;margin-bottom:6px}#kp-campinfo{color:#b7c2ca;font-size:14px;min-height:38px}#kp-campinfo small{color:#8e9aa3}';document.head.appendChild(st);}
const barCss=document.createElement('style');barCss.textContent='#kp-llbar{position:fixed;left:232px;top:62px;z-index:60;display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#0f1418ee;border:1px solid #ef4136;border-radius:10px;padding:6px 10px;color:#e7ecef;font:14px Barlow,sans-serif;max-width:min(560px,calc(100vw - 260px))}#kp-llbar.camp{border-color:#ffcf1f}#kp-llbar b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:300px}#kp-llbar button,#kp-llbar select{font:600 13px Barlow,sans-serif;background:#141b22;color:#e7ecef;border:1px solid #2b3744;border-radius:8px;padding:5px 10px;cursor:pointer;max-width:230px}@media(max-width:900px){#kp-llbar{left:8px;top:58px;max-width:calc(100vw - 16px)}}';document.head.appendChild(barCss);
function startSingle(pid,o){o=o||{};if(window.__mpPrebuilt&&o.mode!=='llp'){try{localStorage.setItem('kp.campus',pid);}catch(e){}rebootTo('campus='+encodeURIComponent(pid));return;}if(pid==='qu'){const ids=quSites();KPC.mode='campus';KPC.sel=ids;KPC.name='Quality University campus';$('#kp-start').hidden=true;go();const bar=document.createElement('div');bar.id='kp-llbar';bar.className='camp';bar.innerHTML=`<b>🎓 Quality University campus · ${ids.size} sites</b><button id="kp-quo">📚 Courses</button><select id="kp-campsw" aria-label="Switch campus">${campusOpts('qu','')}</select><button id="kp-campx" title="Back to the start screen">⏏ Change campus</button>`;document.body.appendChild(bar);$('#kp-quo').onclick=()=>window.QU&&QU.open();$('#kp-campsw').onchange=e=>{const v=e.target.value;try{localStorage.setItem('kp.campus',v);}catch(x){}location.href=location.pathname+'?campus='+encodeURIComponent(v);};$('#kp-campx').onclick=()=>{location.href=location.pathname;};const t=setInterval(()=>{const L=$('#loader');if(L&&L.classList.contains('done')&&S.view){clearInterval(t);try{const l1=S.log1;S.log1=()=>{};D.PLANTS.forEach(p=>{if(!ids.has(p.id))try{S.lineStop(p.id);}catch(e){}});S.log1=l1;if(S.alarms)S.alarms.length=0;}catch(e){}}},400);return;}
 KPC.mode=o.mode||'campus';KPC.sel=new Set([pid]);KPC.name=o.name||def(pid).name;$('#kp-start').hidden=true;
 (o.pre?o.pre():Promise.resolve()).catch(e=>console.warn('campus prep',e)).then(()=>{go();stopOthers(pid);});
 const bar=document.createElement('div');bar.id='kp-llbar';bar.className=o.mode==='llp'?'':'camp';
 bar.innerHTML=o.mode==='llp'?`<b>🏭 ${esc(def(pid).name)}</b><button id="kp-lld">⚠ Watch the disaster demo</button><button id="kp-llx">⏏ Back to Lessons Learned</button>`:`<b>🏭 ${esc(def(pid).code)} · ${esc(def(pid).short||def(pid).name)}</b><select id="kp-campsw" aria-label="Switch campus">${campusOpts(pid,'')}</select><button id="kp-campx" title="Back to the start screen">⏏ Change campus</button>`;document.body.appendChild(bar);
 if(o.mode==='llp'){$('#kp-lld').onclick=()=>location.href=location.pathname+'?lld='+D.LLP;$('#kp-llx').onclick=()=>location.href=location.pathname+'?lld=-1';}
 else{$('#kp-campsw').onchange=e=>{const v=e.target.value;try{localStorage.setItem('kp.campus',v);}catch(x){}location.href=location.pathname+'?campus='+encodeURIComponent(v);};$('#kp-campx').onclick=()=>{location.href=location.pathname;};}
 const t=setInterval(()=>{const L=$('#loader');if(L&&L.classList.contains('done')&&S.view){clearInterval(t);setTimeout(()=>{S.selectPlant(pid);S.toast&&S.toast(o.toast||('Campus: '+def(pid).name+' — only this plant is built and running. Use the campus menu at the top-left of the view to switch.'));},700);}},400);}
{const qb=$('#kp-qu');if(qb)qb.onclick=()=>{try{localStorage.setItem('kp.campus','qu');localStorage.setItem('qu.pending',JSON.stringify({id:'__cat',from:0}));}catch(e){}if(window.__mpPrebuilt){$('#kp-start').hidden=true;return;}startSingle('qu');};}
const startGo=()=>{const c=($('#kp-camp')||{}).value||'master';try{localStorage.setItem('kp.campus',c);}catch(e){}if(c==='qu'||(c!=='master'&&def(c))){startSingle(c);return;}KPC.mode='god';$('#kp-start').hidden=true;go();};
$('#kp-go').onclick=startGo;
// 🔑 God mode: load the downloads (game files, 3D part library, shaders) first, with the Setup progress box, then start
$('#kp-key').onclick=()=>{if(window.__mpPrebuilt||!window.MPSetup){startGo();return;}const sel=$('#kp-camp');if(sel)sel.value='master';MPSetup.run(MPSetup.keyDownloads,startGo);};
(function(){const q=new URLSearchParams(location.search);
 if(q.get('go')==='ll')setTimeout(()=>$('#kp-ll').click(),0);if(q.get('go')==='ty')setTimeout(()=>$('#kp-ty').click(),0);
 if(q.has('lld')){window.__lld=+q.get('lld');setTimeout(()=>$('#kp-ll').click(),50);}
 if(q.has('campus')){const c=q.get('campus');if(c==='master')setTimeout(()=>$('#kp-go').click(),0);else if(c==='qu'||def(c))setTimeout(()=>startSingle(c),0);}
 if(q.has('qu')){try{localStorage.setItem('qu.pending',JSON.stringify({id:q.get('qu')||'__cat',from:+(q.get('qf')||0)}));}catch(e){}}
 if(q.has('llp')&&def('llp')){startSingle('llp',{mode:'llp',pre:()=>import('./ll.js?v=13'),toast:'Running the campus from the demo — the same buildings, tanks and structures. Every station has live process tags, hazards and standards. The red-flagged station is where this case went wrong.'});}})();
// ---- hide unselected plants before geometry is merged ----
KPC.hide=WS=>{if((KPC.mode!=='campaign'&&KPC.mode!=='llp'&&KPC.mode!=='campus'))return;for(const id in WS.plants){if(KPC.sel.has(id))continue;const P=WS.plants[id];P.hidden=true;if(P.g)P.g.visible=false;if(P.lb)P.lb.visible=false;}};
// ---- campaign tabs, nav and catalog filters ----
S.tabsHook=G=>KPC.mode==='campaign'?[['Campaign',[['make','Make Something!'],['inspect','Inspect Something!'],['kpcreate','Create inspection']]]]:G;
const nav0=S.renderNav2;
function navFilter(){return;/* filtering now happens while the list is built (no per-second DOM churn) */const box=$('#navPlants');if(!box)return;let cur=null,n=0;[...box.children].forEach(el=>{if(el.classList.contains('navg')){if(cur&&!n)cur.remove();cur=el;n=0;}else if(el.dataset.act==='plant'){if(!KPC.sel.has(el.dataset.v))el.remove();else n++;}else if(el.dataset.act==='overview'){const s=el.querySelector('small');if(s)s.textContent=(KPC.name||'Campus')+' · '+KPC.sel.size+' sites';}});if(cur&&!n)cur.remove();}
if(nav0)S.renderNav2=function(){const r=nav0.apply(this,arguments);navFilter();return r;};
const pb=$('#panelBody');if(pb)new MutationObserver(()=>{if((KPC.mode!=='campaign'&&KPC.mode!=='llp'&&KPC.mode!=='campus'))return;const sel=$('#mkPid');if(!sel)return;[...sel.options].forEach(o=>{if(!KPC.sel.has(o.value))o.remove();});if(!KPC.sel.has(S.makePid)&&sel.options.length){S.makePid=sel.options[0].value;S.makeSel=null;S.dirtyPanel=true;}}).observe(pb,{childList:true,subtree:true});
// ---- playing state: hide other UI, dock the step box ----
setInterval(()=>{const b=document.body,p=!!S.make;const au=$('#kp-auto');if(au&&S.make)au.textContent=S.make.auto?'❚❚ Pause':'▶ Auto';b.classList.toggle('kp-step',p);b.classList.toggle('kp-play',p&&KPC.mode==='campaign');},250);
$('#kp-hudtog').onclick=()=>{const m=document.body.classList.toggle('kp-hudmin');$('#kp-hudtog').textContent=m?'▴ Show steps':'▾ Hide steps';};

// ---- MP4 export of a complete Make Something / Inspect Something run ----
(function(){const KPC=window.KPC,S=window.SIM;const wrap=(c,t,x,y,w,lh,max)=>{const words=String(t||'').split(/\s+/);let line='',n=0;for(const wd of words){const test=line?line+' '+wd:wd;if(c.measureText(test).width>w&&line){c.fillText(line,x,y+n*lh);n++;line=wd;if(n>=max){return n;}}else line=test;}if(line&&n<max){c.fillText(line,x,y+n*lh);n++;}return n;};
KPC.amimes=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2','video/mp4;codecs=avc1,opus','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus'];KPC.mimes=null;const mimes=['video/mp4;codecs=avc1.640028','video/mp4;codecs=avc1.42E01E','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
KPC.canMp4=()=>typeof MediaRecorder!=='undefined'&&mimes.slice(0,4).some(m=>MediaRecorder.isTypeSupported(m));
let rec=null;
KPC.afterFrame=()=>{if(!rec||!rec.draw)return;rec.draw();};
KPC.stopRec=cancel=>{if(!rec)return;rec.cancel=!!cancel;clearTimeout(rec.timer);try{rec.mr.stop();}catch(e){}};
KPC.record=async(opts)=>{opts=opts||{};if(rec){S.toast('Already recording','warn');return;}const m=S.make;if(!m){S.toast('Start a Make Something or Inspect Something run first','warn');return;}
 const src=document.querySelector('#view canvas');if(!src||typeof MediaRecorder==='undefined'){S.toast('This browser cannot record video','bad');return;}
 const mime=(KPC.music?KPC.amimes:[]).concat(mimes).find(x=>MediaRecorder.isTypeSupported(x));if(!mime){S.toast('No video format available in this browser','bad');return;}
 const isMp4=/mp4/.test(mime),W=1280,H=720,out=document.createElement('canvas');out.width=W;out.height=H;const c=out.getContext('2d');
 const nar=window.KPN&&KPN.on?await KPN.captureAudio():null;const dwell=opts.dwell||5000,n=m.ph.length;let idx=0;const wasAuto=m.auto;m.auto=false;S.makeGo(0);
 const stream=out.captureStream(30);const mus=KPC.musicTrack&&KPC.musicTrack();const detach=window.KPN?KPN.attach(stream,mus,nar):(mus&&stream.addTrack(mus.track),()=>{});const chunks=[];const mr=new MediaRecorder(stream,{mimeType:mime,audioBitsPerSecond:160000,videoBitsPerSecond:5000000});rec={mr,cancel:false,timer:null};
 mr.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
 const bar=document.getElementById('kp-rec');if(bar)bar.hidden=false;
 const draw=()=>{const mk=S.make;if(!mk)return;const p=mk.ph[mk.i]||{};const sw=src.width,sh=src.height,k=Math.max(W/sw,H/sh);c.fillStyle='#0c0f12';c.fillRect(0,0,W,H);c.drawImage(src,(W-sw*k)/2,(H-sh*k)/2,sw*k,sh*k);
  c.fillStyle='rgba(12,15,18,.82)';c.fillRect(0,H-210,W,190);c.fillStyle='#ffcf1f';c.fillRect(0,H-210,W,3);
  c.fillStyle='#8e9aa3';c.font='600 20px Barlow,Arial,sans-serif';c.fillText((mk.inspect?'INSPECT SOMETHING':'MAKE SOMETHING')+' · '+mk.sku.sku+' · '+mk.qty+' × '+mk.sku.name,28,H-176);
  c.fillStyle='#ffcf1f';c.font='700 32px Barlow,Arial,sans-serif';c.fillText((mk.i+1)+'/'+mk.ph.length+' · '+(p.title||''),28,H-134);
  c.fillStyle='#e7ecef';c.font='400 22px Barlow,Arial,sans-serif';const st=p.where&&S.st[p.where]?p.where+' · '+S.st[p.where].def.n+'  —  ':'';const lines=wrap(c,st+(p.txt||''),28,H-98,W-56,28,2);
  if(p.result&&lines<3){c.fillStyle=p.result.ok===false?'#ef4136':'#2fbf71';c.font='600 22px Barlow,Arial,sans-serif';c.fillText((p.result.ok===false?'✗ ':'✓ ')+String(p.result.txt).slice(0,110),28,H-98+lines*28+4);}
  const dw=(W-56)/mk.ph.length;for(let i=0;i<mk.ph.length;i++){c.fillStyle=i<mk.i?'#2fbf71':i===mk.i?'#ffcf1f':'#3a4650';c.fillRect(28+i*dw,H-22,Math.max(2,dw-3),8);}
  c.fillStyle='rgba(255,207,31,.95)';c.font='700 22px Barlow,Arial,sans-serif';c.fillText('MANUFACTURING POINT',W-190,34);};
 rec.draw=draw;
 const done=new Promise(r=>{mr.onstop=r;});mr.start(500);
 const step=()=>{if(!rec||rec.cancel)return;if(S.kpRiding||(window.KPN&&KPN.busy())){rec.timer=setTimeout(step,300);return;}idx++;if(idx>=n){rec.timer=setTimeout(()=>mr.stop(),dwell*0.6);return;}S.makeGo(idx);const t=document.getElementById('kp-rec-t');if(t)t.textContent='Recording step '+(idx+1)+' of '+n;rec.timer=setTimeout(step,dwell);};
 const t0=document.getElementById('kp-rec-t');if(t0)t0.textContent='Recording step 1 of '+n;rec.timer=setTimeout(step,dwell);
 await done;if(mus)mus.stop();if(nar)nar.stop();detach();const cancelled=rec&&rec.cancel;rec=null;if(bar)bar.hidden=true;if(wasAuto&&S.make)S.make.auto=true;
 if(cancelled||!chunks.length){S.toast('Recording cancelled','warn');return;}
 const blob=new Blob(chunks,{type:mime.split(';')[0]});const a=document.createElement('a');a.href=URL.createObjectURL(blob);const base='manufacturing-'+(m.inspect?'inspection':'make')+'-'+m.sku.sku;a.download=base+(isMp4?'.mp4':'.webm');document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},4000);
 S.toast(isMp4?'Saved '+a.download:'This browser records WebM, not MP4 — saved '+a.download+'. Use Chrome, Edge or Safari for MP4.','ok');};
})();
// ---- Create an inspection + saved demos ----
const ci=KPC.ci={pid:null,sku:null,qty:1,dest:null,off:new Set(),custom:[],name:'',q:''};
function catPlants(){return D.PLANTS.filter(p=>S.catalog&&S.catalog[p.id]&&((KPC.mode!=='campaign'&&KPC.mode!=='llp'&&KPC.mode!=='campus')||KPC.sel.has(p.id)));}
function plan(){const sku=(S.catalog[ci.pid]||[]).find(x=>x.sku===ci.sku);if(!sku)return null;if(!ci._plan||ci._for!==ci.sku+'|'+ci.qty){ci._plan=S.inspectBuild(sku,ci.qty);ci._for=ci.sku+'|'+ci.qty;}return {sku,ph:ci._plan};}
function stOpts(pid){const p=S.plants[pid];return (p&&p.def.stations||[]).map(s=>`<option value="${s.id}">${s.id} · ${esc(s.n)}</option>`).join('');}
S.panelExt=S.panelExt||{};
S.panelExt.kpcreate=()=>{const ps=catPlants();if(!ps.length)return '<h2>Create an inspection</h2><p class="muted">Your campus has no plants with a product catalog. Add a manufacturing plant to the campus.</p>';
 if(!ci.pid||!ps.find(p=>p.id===ci.pid)){ci.pid=ps[0].id;ci.sku=null;}
 const cat=S.catalog[ci.pid]||[],q=ci.q.toLowerCase(),list=cat.filter(x=>!q||(x.sku+' '+x.name).toLowerCase().includes(q)).slice(0,40);const pl=ci.sku?plan():null;
 let h=`<div class="kpci"><h2>Create an inspection</h2><p class="muted">1 Pick a product. 2 Choose which inspection points it includes and add your own. 3 Save it as a demo and watch it run station by station.</p>
 <div class="grid"><label>Plant<select id="ciPid">${ps.map(p=>`<option value="${p.id}" ${p.id===ci.pid?'selected':''}>${p.code} ${esc(p.short)}</option>`).join('')}</select></label><label>Search<input type="text" id="ciQ" value="${esc(ci.q)}" placeholder="Search products"></label></div>
 <div style="max-height:150px;overflow:auto;border:1px solid #ffffff1a;border-radius:6px">${list.map(x=>`<button class="btn" style="display:block;width:100%;text-align:left;${x.sku===ci.sku?'background:#ffcf1f33':''}" data-act="ciSku" data-v="${esc(x.sku)}">${esc(x.sku)} · ${esc(x.name)}</button>`).join('')}</div>`;
 if(pl){h+=`<h3>What is inspected — ${esc(pl.sku.sku)} ${esc(pl.sku.name)}</h3><div class="grid"><label>Quantity<input type="number" id="ciQty" min="1" value="${ci.qty}"></label><label>Ship to<select id="ciDest">${S.destinations().map(d=>`<option ${d.name===ci.dest?'selected':''}>${esc(d.name)}</option>`).join('')}</select></label></div>
 ${pl.ph.map((p,i)=>`<label class="pt"><input type="checkbox" data-act="ciPt" data-v="${i}" ${ci.off.has(p.title)?'':'checked'}><span><b>${esc(p.title)}</b><br><small class="muted">${p.where&&S.st[p.where]?p.where+' · '+esc(S.st[p.where].def.n)+' · ':''}${p.mins} min</small></span></label>`).join('')}
 <h3>Add your own inspection point</h3><div class="grid"><label>Name<input type="text" id="cuT" placeholder="e.g. Wall thickness check"></label><label>Station<select id="cuS">${stOpts(ci.pid)}</select></label><label>What is inspected<input type="text" id="cuW" placeholder="e.g. Body wall thickness, 5 points"></label><label>Acceptance<input type="text" id="cuA" placeholder="e.g. ≥ 6.4 mm"></label><label>Minutes<input type="number" id="cuM" min="1" value="5"></label></div><button class="btn" data-act="ciAdd">+ Add point</button>
 ${ci.custom.length?`<ul>${ci.custom.map((c,i)=>`<li><b>${esc(c.title)}</b> at ${esc(c.st)} — ${esc(c.what)} (${esc(c.acc)}) <button class="lnk" data-act="ciDel" data-v="${i}">remove</button></li>`).join('')}</ul>`:''}
 <h3>Save as a demo</h3><div class="row"><input type="text" id="ciName" placeholder="Demo name" value="${esc(ci.name)}" style="max-width:320px"> <button class="btn pri" data-act="ciSave">Save as new demo &amp; watch it</button></div>`;}
 return h+`</div>`+demoList(true);};
function demoList(){const d=demos();return `<div class="kpci"><h3>Saved demos</h3>${d.length?d.map(x=>`<div class="demo"><span><b>${esc(x.name)}</b><br><small class="muted">${esc(x.sku)} · ${x.keep.length+x.custom.length} inspection points · ${new Date(x.t).toLocaleDateString()}</small></span><span><button class="btn pri" data-act="demoRun" data-v="${x.id}">▶ Run</button> <button class="btn" data-act="demoRec" title="Run the demo and save it as a video">⏺ MP4</button> <button class="btn" data-act="demoDel" data-v="${x.id}">Delete</button></span></div>`).join(''):'<p class="muted">No saved demos yet. Create one in the Create inspection tab.</p>'}</div>`;}
S.kpDemosHTML=()=>demos().length?`<div class="kpci" style="margin-bottom:10px">${demoList()}</div>`:'';
const A=S.A,rr=()=>{S.dirtyPanel=true;S.renderPanel();};
const keep=()=>{const g=id=>document.getElementById(id);if(g('ciQty'))ci.qty=Math.max(1,+g('ciQty').value||1);if(g('ciDest'))ci.dest=g('ciDest').value;if(g('ciName'))ci.name=g('ciName').value;};
document.addEventListener('change',e=>{const t=e.target;if(t.id==='ciPid'){ci.pid=t.value;ci.sku=null;ci._plan=null;ci.custom=[];ci.off.clear();rr();}else if(t.id==='ciQty'||t.id==='ciDest'){keep();ci._plan=null;ci._for='';rr();}else if(t.id==='ciQ'){ci.q=t.value;rr();}});
document.addEventListener('input',e=>{if(e.target.id==='ciQ'){ci.q=e.target.value;}});
A.ciSku=v=>{keep();ci.sku=v;ci._plan=null;ci._for='';ci.off.clear();ci.custom=[];rr();};
A.ciPt=(v,b)=>{keep();const p=ci._plan[+v];if(!p)return;b.checked?ci.off.delete(p.title):ci.off.add(p.title);};
A.ciAdd=()=>{keep();const g=id=>document.getElementById(id).value.trim();const t=g('cuT');if(!t){S.toast('Give the inspection point a name','warn');return;}ci.custom.push({title:t,st:g('cuS'),what:g('cuW')||t,acc:g('cuA')||'Per drawing / specification',mins:Math.max(1,+g('cuM')||5)});rr();};
A.ciDel=v=>{keep();ci.custom.splice(+v,1);rr();};
function build(d){const sku=(S.catalog[d.pid]||[]).find(x=>x.sku===d.sku);if(!sku){S.toast('That product is not in the catalog any more','warn');return;}
 S.makeStart(sku,d.qty,[],d.dest);if(!S.make)return;let ph=S.inspectBuild(sku,d.qty).filter(p=>d.keep.includes(p.title));
 const cu=d.custom.map(c=>({k:'insp',title:'Custom — '+c.title,where:c.st,move:'walk',mins:c.mins,txt:'Characteristic: '+c.what+'. Added by you in Create an inspection.',checks:['Acceptance: '+c.acc,'Record: custom inspection record'],result:{txt:'Result within acceptance — '+c.acc,ok:true}}));
 const fi=ph.findIndex(p=>/^Final inspection/.test(p.title));if(fi<0)ph=ph.concat(cu);else ph.splice(fi,0,...cu);
 if(!ph.length){S.makeStop();S.toast('Select at least one inspection point','warn');return;}
 const mins=ph.reduce((a,p)=>a+p.mins,0);Object.assign(S.make,{ph,i:0,inspect:true,mins,cost:{mat:0,lab:mins/60*65,en:0,oh:mins/60*15},co2:0});S.log1('Inspect',`${S.make.id}: demo "${d.name}" (${ph.length} inspection points)`);if(S.view&&S.view.makePhase)S.view.makePhase(0);S.renderHud&&S.renderHud();}
A.ciSave=()=>{keep();const p=plan();if(!p)return;const keepT=p.ph.map(x=>x.title).filter(t=>!ci.off.has(t));if(!keepT.length&&!ci.custom.length){S.toast('Select at least one inspection point','warn');return;}
 const d={id:'d'+Date.now(),name:ci.name.trim()||('Inspection of '+p.sku.sku),pid:ci.pid,sku:p.sku.sku,qty:ci.qty,dest:ci.dest||S.destinations()[0].name,keep:keepT,custom:ci.custom.slice(),t:Date.now()};
 const all=demos();all.unshift(d);saveDemos(all);S.toast('Saved demo "'+d.name+'"','ok');ci.name='';S.tab='inspect';rr();S.render&&S.render();setTimeout(()=>build(d),300);};
A.mkRec=()=>KPC.record();A.mkRecStop=()=>KPC.stopRec(true);A.demoRec=v=>{const d=demos().find(x=>x.id===v);if(!d)return;S.makePid=d.pid;build(d);setTimeout(()=>KPC.record(),1200);};A.demoRun=v=>{const d=demos().find(x=>x.id===v);if(!d)return;S.makePid=d.pid;build(d);};
A.demoDel=v=>{saveDemos(demos().filter(x=>x.id!==v));rr();};
})();
