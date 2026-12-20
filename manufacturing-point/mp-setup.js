// Produced by Jack Orville Rose Jr.
// Manufacturing Point — SETUP: one button on the home screen that loads everything slow before you play
// (3D textures, materials and shader programs, the Lessons Learned and Tycoon modules, course data, the voice list and
// the chosen narration engine's model), with a progress bar and a clear "Ready" message.
(function(){'use strict';
var $=function(s){return document.querySelector(s);};
var LSK='mp.setup';
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function wait(test,ms){return new Promise(function(res,rej){var t0=Date.now();(function chk(){var v=null;try{v=test();}catch(e){}if(v)return res(v);if(Date.now()-t0>ms)return rej(new Error('timed out'));setTimeout(chk,120);})();});}
function timeout(p,ms){return Promise.race([p,new Promise(function(_,rej){setTimeout(function(){rej(new Error('timed out after '+Math.round(ms/1000)+' s'));},ms);})]);}
// ---- files kept on this device (Cache Storage via sw.js): later visits load from disk, and the game works offline ----
function cacheName(){return 'mp-'+(window.MP_BUILD||'dev');}
function regSW(){if(!('serviceWorker' in navigator)||location.protocol==='file:')return Promise.resolve(null);return navigator.serviceWorker.register('sw.js').catch(function(e){console.warn('service worker',e);return null;});}
if(document.readyState==='complete')setTimeout(regSW,3000);else addEventListener('load',function(){setTimeout(regSW,3000);});
async function saveFiles(sub){if(!window.caches)return 'this browser has no file cache — skipped';await regSW();
 var r=await fetch('precache.json',{cache:'no-store'});if(!r.ok)throw new Error('file list '+r.status);var M=await r.json();var c=await caches.open(cacheName());
 var done=0,have=0,i=0,F=M.files,errs=0;
 async function one(f){var u=f[0];try{if(await c.match(u)){have++;}else{var res=await fetch(u,{cache:'reload'});if(!res.ok)throw new Error(res.status);await c.put(u,res);}}catch(e){errs++;}done+=f[1];sub(done/M.bytes,Math.round(done/1048576)+' of '+Math.round(M.bytes/1048576)+' MB');}
 var q=F.slice();await Promise.all([0,1,2,3].map(async function(){while(q.length)await one(q.shift());}));
 if(errs)throw new Error(errs+' of '+F.length+' files could not be saved');return F.length+' files, '+Math.round(M.bytes/1048576)+' MB saved on this device'+(have?' ('+have+' already there)':'');}
function loaderPct(){var b=document.getElementById('lbar');return b&&b.style.width?parseFloat(b.style.width)/100:0;}
async function buildWorld(sub){if(window.KPC&&KPC.mode&&KPC.mode!=='god')return 'skipped — another mode is running';if(!window.__mpPrebuild)throw new Error('start code not loaded');window.__mpPrebuild();
 await new Promise(function(res,rej){var t0=Date.now(),lastP=-1,lastT=Date.now(),lastM='';(function chk(){var L=document.getElementById('loader');if(window.__BUILD_ERR)return rej(new Error('3D build failed'));if(L&&L.classList.contains('done')&&window.SIM&&SIM.view)return res();var m=document.getElementById('lmsg'),mt=m?m.textContent:'',p=loaderPct();sub(p,mt);if(p!==lastP||mt!==lastM){lastP=p;lastT=Date.now();lastM=mt;}
  if(Date.now()-lastT>300000)return rej(new Error('no progress for 5 min at "'+mt.slice(0,40)+'" — reload and run Setup again'));if(Date.now()-t0>3600000)return rej(new Error('over 60 min'));setTimeout(chk,250);})();});
 return 'Master Campus built — '+(window.SIMDATA?SIMDATA.PLANTS.length:'all')+' sites, god mode';}
async function buildPark(sub){await new Promise(function(res,rej){var t0=Date.now();(function chk(){if(window.__T&&__T.streamed)return res();var I=window.SIM&&SIM.streamInfo;if(I&&I.total)sub(I.done/I.total,I.done+' of '+I.total+' plants');else if(!(window.SIM&&SIM.streamInfo)&&Date.now()-t0>8000&&!(window.__T&&__T.site))return res();if(Date.now()-t0>1200000)return rej(new Error('still building after 20 min — it carries on in the background'));setTimeout(chk,400);})();});
 var I=window.SIM&&SIM.streamInfo;return I&&I.total?I.total+' Industrial Park plants built':'built with the campus';}
var STEPS=[
 ['fonts','Fonts',function(){return document.fonts?timeout(document.fonts.ready,6000):Promise.resolve();}],
 ['data','Plant, course and case data',function(){return wait(function(){return window.SIMDATA&&window.QUC&&window.QUC.length;},20000).then(function(n){return n+' courses';});}],
 ['engine','3D engine',function(){return wait(function(){return window.__mpReady&&window.MP_PREWARM;},60000);}],
 ['files','Save every game file on this device (for instant later visits and offline play)',saveFiles],
 ['shaders','Textures, materials and shaders',function(){return timeout(window.MP_PREWARM(),45000).then(function(){var p=window.__PREWARM;return p?p.programs+' shader programs, '+p.materials+' materials':'';});}],
 ['modes','Lessons Learned and Tycoon modes',function(){return Promise.all(['ll.js?v=13','tycoon.js?v=5'].map(function(u){return fetch(u).then(function(r){if(!r.ok)throw new Error(u+' '+r.status);return r.text();});}));}],
 ['lib','3D part library (1,501 CAD parts for Make / Inspect)',function(){return window.SIM&&SIM.loadLib?timeout(SIM.loadLib(),120000).then(function(){var n=0;for(var k in SIM.catalog)n+=SIM.catalog[k].length;return n+' products in the catalogs';}):Promise.resolve('not available');}],
 ['voices','Browser voices',function(){var S=window.speechSynthesis;if(!S)return Promise.resolve('no speech synthesis in this browser');var v=S.getVoices();if(v&&v.length)return Promise.resolve(v.length+' voices');
   return timeout(new Promise(function(res){S.addEventListener('voiceschanged',function(){res(S.getVoices().length+' voices');},{once:true});}),4000).catch(function(){return 'voice list not reported';});}],
 ['narr','Narration engine',function(){var N=window.KPN;if(!N||!N.preload)return Promise.resolve('not available');return timeout(N.preload(),240000).then(function(e){return e==='browser'?'browser voice (instant)':'model loaded';});}],
 ['world','Build the Master Campus: every plant, god mode (Simulator then opens at once)',buildWorld],
 ['park','Industrial Park: 200 plants',buildPark]
];
var W={fonts:1,data:1,engine:2,files:10,shaders:3,modes:1,lib:3,voices:1,narr:4,world:40,park:34};
var running=false;
function panel(){var p=$('#mp-setup');if(p)return p;p=document.createElement('div');p.id='mp-setup';p.setAttribute('role','dialog');p.setAttribute('aria-label','Setup');
 p.innerHTML='<div class="su-card"><div class="su-h"><b>⚙ Setup</b><button type="button" class="su-x" aria-label="Close setup">✕</button></div>'+
  '<p class="su-sub">Loads everything that would otherwise load while you play, saves the game files on this device and builds the full Master Campus behind this screen. It can take a few minutes on the first run. Keep this tab open; you can close this box and it carries on.</p>'+
  '<div class="su-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div><div class="su-pc">0 %</div><ol class="su-list"></ol>'+
  '<div class="su-done" hidden></div><div class="su-row"><button type="button" class="su-go">Start setup</button></div></div>';
 document.body.appendChild(p);p.querySelector('.su-x').onclick=function(){p.hidden=true;};p.querySelector('.su-go').onclick=function(){run();};
 p.querySelector('.su-list').innerHTML=STEPS.map(function(s){return '<li data-k="'+s[0]+'"><span class="st">○</span> '+s[1]+' <small></small></li>';}).join('');return p;}
function set(k,st,msg){var li=$('#mp-setup li[data-k="'+k+'"]');if(!li)return;li.className=st;li.querySelector('.st').textContent={run:'◌',ok:'✓',bad:'!'}[st]||'○';li.querySelector('small').textContent=msg?'— '+msg:'';}
function bar(f){var p=Math.round(f*100);var b=$('#mp-setup .su-bar');b.setAttribute('aria-valuenow',p);b.firstChild.style.width=p+'%';$('#mp-setup .su-pc').textContent=p+' %';var sb=$('#mp-setupbtn');if(sb&&running)sb.textContent='⚙ Setup '+p+' %';}
async function run(keys,after){if(running)return;running=true;window.__mpSetupBusy=true;var p=panel();p.hidden=false;var go=p.querySelector('.su-go');go.disabled=true;go.textContent='Loading…';var done=p.querySelector('.su-done');done.hidden=true;
 var LST=keys?STEPS.filter(function(x){return keys.indexOf(x[0])>=0;}):STEPS;p.querySelector('.su-list').innerHTML=LST.map(function(s){return '<li data-k="'+s[0]+'"><span class="st">○</span> '+s[1]+' <small></small></li>';}).join('');
 p.querySelector('.su-sub').textContent=keys?'Loading the downloads God mode needs before it starts: game files, 3D part library and shaders.':'Loads everything that would otherwise load while you play, saves the game files on this device and builds the full Master Campus behind this screen. It can take a few minutes on the first run. Keep this tab open; you can close this box and it carries on.';
 var fails=0,tot=0,acc=0;LST.forEach(function(x){tot+=W[x[0]]||1;});for(var i=0;i<LST.length;i++){var s=LST[i];var w=W[s[0]]||1;set(s[0],'run');bar(acc/tot);
  var sub=(function(k,a0,ww){return function(f,msg){bar((a0+ww*Math.max(0,Math.min(1,f||0)))/tot);if(msg)set(k,'run',msg);};})(s[0],acc,w);
  if(s[0]==='park'&&!keys){window.__mpSetupBusy=true;var pk=s[2](function(f,msg){if(msg)set('park','run',msg+' — carries on in the background');});
   pk.then(function(r){set('park','ok',typeof r==='string'?r:'');},function(e){set('park','bad',String(e&&e.message||e).slice(0,90));}).then(function(){window.__mpSetupBusy=false;});
   set('park','run','building in the background — you do not need to wait');acc+=w;continue;}
  try{var r=await s[2](sub);set(s[0],'ok',typeof r==='string'?r:'');}catch(e){fails++;set(s[0],'bad',String(e&&e.message||e).slice(0,90));}acc+=w;}
 bar(1);running=false;if(!(window.SIM&&SIM.streamInfo&&!(window.__T&&__T.streamed)))window.__mpSetupBusy=false;go.disabled=false;go.textContent='Run setup again';done.hidden=false;
 if(keys){done.className='su-done '+(fails?'warn':'ok');done.textContent=fails?'Starting — '+fails+' item(s) will load when needed.':'✓ Downloads loaded — starting God mode…';setTimeout(function(){p.hidden=true;if(after)after();},fails?1200:500);return;}
 done.className='su-done '+(fails?'warn':'ok');done.textContent=fails?('Ready, with '+fails+' item'+(fails>1?'s':'')+' that did not load (marked !). They will load when needed.'):'✓ Ready — everything is loaded. Press Simulator (or 🔑 God mode) to play the Master Campus at once; the Industrial Park finishes building in the background. Other campuses and modes reload the page and use the saved files.';
 ls(LSK,new Date().toISOString());var sb=$('#mp-setupbtn');if(sb){sb.textContent=fails?'⚙ Setup — ready (with warnings)':'✓ Ready to play';sb.classList.add('ok');}
 if(window.KPN&&window.KPN.on===false){}try{document.dispatchEvent(new CustomEvent('mp-setup',{detail:{fails:fails}}));}catch(e){}}
function mount(){var st=$('#kp-start');if(!st)return;var b=$('#mp-setupbtn'),fresh=!b;if(fresh){b=document.createElement('button');b.type='button';b.id='mp-setupbtn';}b.textContent=ls(LSK)?'⚙ Setup — preload again':'⚙ Setup — preload everything';
 b.title='Load 3D shaders, game modes, voices and the narration model now, so the game does not pause later';b.onclick=function(){if(running){panel().hidden=false;return;}run();};
 if(fresh){var foot=$('#mp-foot');if(foot)foot.parentNode.insertBefore(b,foot);else st.appendChild(b);}}
window.MPSetup={run:run,keyDownloads:['engine','files','shaders','lib'],steps:STEPS.map(function(s){return s[0];})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
