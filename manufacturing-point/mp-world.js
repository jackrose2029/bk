// Produced by Jack Orville Rose Jr.
/* ===== Manufacturing Point — 3D world (three.js r170) ===== */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {Sky} from 'three/addons/objects/Sky.js';
import {makePFX} from './plantfx.js?v=3';import {makeModels} from './mp-models.js?v=2';
import {initPolish} from './polish.js?v=2';let POL=null;
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {CSS2DRenderer,CSS2DObject} from 'three/addons/renderers/CSS2DRenderer.js';
import {mergeGeometries,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';

const SIM=window.SIM,D=window.SIMDATA,PI=Math.PI,TAU=PI*2;
const $=s=>document.querySelector(s);
const lbar=$('#lbar'),lmsg=$('#lmsg');
const prog=(p,m)=>{lbar.style.width=(p*100).toFixed(0)+'%';if(m)lmsg.textContent=m;};
const nextFrame=()=>new Promise(r=>{let d=false;const f=()=>{if(!d){d=true;r();}};requestAnimationFrame(f);setTimeout(f,document.hidden?0:120);});
const rand=(a,b)=>a+Math.random()*(b-a);
const ease=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const seg=(ph,a,b)=>Math.min(1,Math.max(0,(ph-a)/(b-a)));

// ---------- renderer ----------
const view=$('#view');
let W=innerWidth,H=innerHeight;
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.debug.checkShaderErrors=false;/* the check makes the game wait for the graphics card after every shader */renderer.setSize(W,H);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.95;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=(+THREE.REVISION>=186?THREE.PCFShadowMap:THREE.PCFSoftShadowMap)/* soft PCF since r186 */;
view.appendChild(renderer.domElement);
const labelR=new CSS2DRenderer();labelR.setSize(W,H);Object.assign(labelR.domElement.style,{position:'absolute',left:'0',top:'0',pointerEvents:'none'});view.appendChild(labelR.domElement);
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xbfc9d1,420,2400);
const camera=new THREE.PerspectiveCamera(48,W/H,0.25,4000);camera.position.set(120,330,420);scene.add(camera);
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,0,-10);controls.enableDamping=true;controls.dampingFactor=0.08;controls.maxPolarAngle=1.5;controls.minDistance=2.5;controls.maxDistance=1600;controls.screenSpacePanning=false;
const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),0.04).texture;scene.environmentIntensity=0.55;
const maxAniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());

// ---------- textures ----------
function cnv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function blobs(g,size,n,rmin,rmax,cols,amin,amax){for(let i=0;i<n;i++){const x=Math.random()*size,y=Math.random()*size,r=rand(rmin,rmax);const col=cols[Math.floor(Math.random()*cols.length)];const a=rand(amin,amax);
 for(const ox of [-size,0,size])for(const oy of [-size,0,size]){const cx=x+ox,cy=y+oy;if(cx+r<0||cx-r>size||cy+r<0||cy-r>size)continue;const gr=g.createRadialGradient(cx,cy,0,cx,cy,r);gr.addColorStop(0,`rgba(${col},${a})`);gr.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gr;g.fillRect(cx-r,cy-r,2*r,2*r);}}}
function speckle(g,size,amt,chroma){const im=g.getImageData(0,0,size,size),d=im.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*amt;d[i]+=n;d[i+1]+=n*(chroma?.9:1);d[i+2]+=n*(chroma?.8:1);}g.putImageData(im,0,0);}
function surf(size,base,bl,sp,extra){const c=cnv(size,size),g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,size,size);bl.forEach(b=>blobs(g,size,...b));if(extra)extra(g,size);if(sp)speckle(g,size,sp);return c;}
function tex(c,rep=1,srgb=true){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=maxAniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;}
function normalFrom(c,str){const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data;const o=cnv(w,h),og=o.getContext('2d'),im=og.createImageData(w,h);const Hh=(x,y)=>d[(((y+h)%h)*w+((x+w)%w))*4]/255;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(Hh(x+1,y)-Hh(x-1,y))*str,dy=(Hh(x,y+1)-Hh(x,y-1))*str;const l=Math.hypot(dx,dy,1);const i=(y*w+x)*4;im.data[i]=(-dx/l*.5+.5)*255;im.data[i+1]=(dy/l*.5+.5)*255;im.data[i+2]=(1/l*.5+.5)*255;im.data[i+3]=255;}og.putImageData(im,0,0);return o;}
const TX={};
function makeTextures(){
 TX.concrete=surf(512,'#8e8c86',[[90,20,80,['60,58,54','150,148,140','110,104,96'],.05,.16],[40,4,14,['50,48,45'],.1,.25]],22,(g,s)=>{g.strokeStyle='rgba(40,40,38,.55)';g.lineWidth=2;g.strokeRect(0,0,s,s);});
 TX.asphalt=surf(512,'#38393b',[[70,20,90,['20,20,22','70,70,72'],.06,.18]],34);
 TX.grass=surf(512,'#4b6631',[[160,10,60,['70,98,40','52,74,30','98,110,52','40,58,26'],.2,.5]],30);
 TX.epoxy=surf(512,'#7f8b86',[[60,30,120,['100,110,106','70,78,74'],.05,.12],[25,3,9,['40,42,40'],.08,.2]],8,(g,s)=>{g.strokeStyle='rgba(40,40,40,.18)';for(let i=0;i<14;i++){g.lineWidth=rand(1,3);g.beginPath();const x=rand(0,s),y=rand(0,s);g.moveTo(x,y);g.lineTo(x+rand(-60,60),y+rand(-8,8));g.stroke();}});
 TX.gravel=surf(256,'#857f74',[[400,1,3,['60,56,50','170,165,155','120,110,95'],.6,.9]],30);
 TX.sand=surf(256,'#7c6b52',[[80,4,20,['60,50,38','110,96,74'],.2,.4]],30);
 const rib=cnv(256,256),rg=rib.getContext('2d');for(let x=0;x<256;x++){const p=(x%64)/64;const h=p<.12?1:p<.2?1-(p-.12)/.08:p<.5?0:p<.58?(p-.5)/.08:p<.62?1:p<.7?1-(p-.62)/.08*.3:0.7;const v=Math.round(h*255);rg.fillStyle=`rgb(${v},${v},${v})`;rg.fillRect(x,0,1,256);}
 TX.ribN=normalFrom(rib,3);
 TX.clad=surf(256,'#b9bec2',[[50,6,40,['150,155,158','205,208,210'],.08,.2]],6,(g,s)=>{g.fillStyle='rgba(90,90,80,.10)';for(let i=0;i<10;i++){g.fillRect(rand(0,s),rand(0,s*.5),rand(2,5),rand(30,140));}});
 TX.grunge=surf(256,'#c8c8c8',[[60,6,40,['255,255,255','140,140,140'],.15,.35]],18);
 const hz=cnv(128,128),hg=hz.getContext('2d');hg.fillStyle='#f2c000';hg.fillRect(0,0,128,128);hg.fillStyle='#151515';for(let i=-2;i<4;i++){hg.beginPath();hg.moveTo(i*64,0);hg.lineTo(i*64+32,0);hg.lineTo(i*64+160,128);hg.lineTo(i*64+128,128);hg.fill();}TX.hazard=hz;
 const mesh=cnv(128,128),mg=mesh.getContext('2d');mg.strokeStyle='#d8d8d0';mg.lineWidth=3;for(let i=0;i<=128;i+=16){mg.beginPath();mg.moveTo(i,0);mg.lineTo(i,128);mg.stroke();mg.beginPath();mg.moveTo(0,i);mg.lineTo(128,i);mg.stroke();}TX.mesh=mesh;
 const grate=cnv(128,128),gg=grate.getContext('2d');gg.fillStyle='#262a2d';gg.fillRect(0,0,128,128);gg.fillStyle='#6d747a';for(let i=0;i<128;i+=8)gg.fillRect(i,0,3,128);for(let i=0;i<128;i+=32)gg.fillRect(0,i,128,3);TX.grate=grate;
 const sp=cnv(64,64),sg=sp.getContext('2d'),gr=sg.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');sg.fillStyle=gr;sg.fillRect(0,0,64,64);TX.sprite=sp;
 const win=cnv(256,256),wg=win.getContext('2d');wg.fillStyle='#5d666d';wg.fillRect(0,0,256,256);for(let y=0;y<2;y++)for(let x=0;x<4;x++){const g2=wg.createLinearGradient(0,y*128,0,y*128+128);g2.addColorStop(0,'#3b5566');g2.addColorStop(1,'#1d2a33');wg.fillStyle=g2;wg.fillRect(x*64+5,y*128+10,54,108);}TX.win=win;
 const wine=cnv(256,256),we=wine.getContext('2d');we.fillStyle='#000';we.fillRect(0,0,256,256);for(let y=0;y<2;y++)for(let x=0;x<4;x++){if(Math.random()<.75){we.fillStyle=`rgb(${rand(200,255)|0},${rand(180,220)|0},${rand(120,170)|0})`;we.fillRect(x*64+5,y*128+10,54,108);}}TX.winE=wine;
 const pe=cnv(256,512),pg=pe.getContext('2d');pg.fillStyle='#141516';pg.fillRect(0,0,256,512);for(let i=0;i<4;i++){pg.fillStyle='#2f6fd0';pg.fillRect(i*64+28,0,8,512);}pg.save();pg.translate(14,256);pg.rotate(-PI/2);pg.fillStyle='#e8e8e8';pg.font='bold 15px Barlow, sans-serif';pg.fillText('PE100  SDR11  315×28.6  PN16  ISO 4427  MANUFACTURING PT  L2611-H07',-250,4);pg.restore();speckle(pg,256,6);TX.pe=pe;
}
function hmiCanvas(seed){const c=cnv(256,160),g=c.getContext('2d');g.fillStyle='#2b3034';g.fillRect(0,0,256,160);g.fillStyle='#3a4046';g.fillRect(0,0,256,18);g.fillStyle='#c9d0d5';g.font='bold 11px sans-serif';g.fillText(['LINE OVERVIEW','PROCESS','RECIPE','ALARMS'][seed%4],6,13);
 for(let i=0;i<4;i++){g.strokeStyle='#8a949b';g.strokeRect(10+i*60,30,48,40);g.fillStyle=i===seed%4?'#d9a400':'#5f6a72';g.fillRect(14+i*60,60,40*(0.3+Math.random()*.7),6);}
 g.strokeStyle='#e0e4e7';g.beginPath();for(let x=0;x<236;x++){const y=120+Math.sin(x*.07+seed)*10+Math.random()*3;x?g.lineTo(10+x,y):g.moveTo(10,y);}g.stroke();g.strokeStyle='#4caf50';g.strokeRect(10,95,236,50);return c;}
function signCanvas(t1,t2,bg,fg,w=1024,h=160){const c=cnv(w,h),g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font=`700 ${h*.42}px "Barlow Condensed", Barlow, sans-serif`;g.textBaseline='middle';g.fillText(t1,h*.3,h*(t2?.36:.52));if(t2){g.font=`500 ${h*.22}px Barlow, sans-serif`;g.globalAlpha=.85;g.fillText(t2,h*.3,h*.76);}return c;}
function warnCanvas(kind){const c=cnv(128,128),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,128,128);if(kind==='rad'){g.fillStyle='#f5c400';g.beginPath();g.moveTo(64,8);g.lineTo(122,116);g.lineTo(6,116);g.closePath();g.fill();g.fillStyle='#111';for(let i=0;i<3;i++){g.beginPath();g.moveTo(64,78);g.arc(64,78,30,-PI/2+i*TAU/3-PI/6,-PI/2+i*TAU/3+PI/6);g.fill();}g.fillStyle='#f5c400';g.beginPath();g.arc(64,78,9,0,TAU);g.fill();g.fillStyle='#111';g.beginPath();g.arc(64,78,6,0,TAU);g.fill();}
 else if(kind==='exit'){g.fillStyle='#0a8a3c';g.fillRect(0,0,128,128);g.fillStyle='#fff';g.font='bold 34px sans-serif';g.fillText('EXIT',20,60);g.fillRect(20,80,60,10);g.beginPath();g.moveTo(80,70);g.lineTo(104,85);g.lineTo(80,100);g.fill();}
 else{g.fillStyle='#f5c400';g.beginPath();g.moveTo(64,8);g.lineTo(122,116);g.lineTo(6,116);g.closePath();g.fill();g.strokeStyle='#111';g.lineWidth=6;g.stroke();g.fillStyle='#111';g.fillRect(58,40,12,46);g.fillRect(58,94,12,12);}return c;}

// ---------- materials ----------
const M={};
function std(o){return new THREE.MeshStandardMaterial(o);}
function makeMaterials(){
 const t=TX;const grT=tex(t.grunge,1,false);
 M.grass=std({map:tex(t.grass,1),roughness:1});M.asphalt=std({map:tex(t.asphalt),roughness:.92});M.concrete=std({map:tex(t.concrete),roughness:.88});
 M.epoxy=std({map:tex(t.epoxy),roughness:.42,metalness:0});M.gravel=std({map:tex(t.gravel),roughness:1});M.sand=std({map:tex(t.sand),roughness:1,color:0xa89478});
 const ribN=tex(t.ribN,1,false);M.clad=std({map:tex(t.clad),normalMap:ribN,normalScale:new THREE.Vector2(1,1),roughness:.5,metalness:.35,side:THREE.DoubleSide});
 M.cladDark=std({color:0x5d6d79,normalMap:ribN,roughness:.55,metalness:.35,side:THREE.DoubleSide});M.roof=std({color:0x8e979e,normalMap:ribN,roughness:.6,metalness:.4,side:THREE.DoubleSide});
 M.skylight=std({color:0xdfe8ee,transparent:true,opacity:.45,roughness:.3,side:THREE.DoubleSide,depthWrite:false});
 M.wallConc=std({map:tex(t.concrete),color:0xc9c6be,roughness:.9});M.white=std({color:0xdcdcd7,roughness:.7});
 const P=(c,r=.5,m=.15)=>std({color:c,roughness:r,metalness:m,roughnessMap:grT});
 M.grey=P(0xc4c6c2);M.greyD=P(0x8a9096);M.blue=P(0x214f7e);M.green=P(0x3a6a4c);M.orange=P(0xe8731a,.45);M.yellow=P(0xe8b10e,.45);M.red=P(0xb32219,.45);M.cream=P(0xd8d2bd);M.navy=P(0x1d2c3f);
 M.frame=P(0x3d4a57,.55,.4);M.dark=P(0x2b3036,.6,.3);M.black=std({color:0x161718,roughness:.6});M.rubber=std({color:0x1a1b1c,roughness:.95});
 M.steel=std({color:0x9aa1a7,roughness:.38,metalness:1});M.chrome=std({color:0xd6dadd,roughness:.15,metalness:1});M.alu=std({color:0xc7cbcf,roughness:.35,metalness:.85});
 M.cast=std({color:0x4a4643,roughness:.85,metalness:.5,roughnessMap:grT});M.scale=std({color:0x3a3634,roughness:.75,metalness:.6,roughnessMap:grT});M.blasted=std({color:0x80858a,roughness:.75,metalness:.75});
 M.hot=std({color:0x2a0d02,emissive:0xff5a0a,emissiveIntensity:3.2,roughness:.6});M.hotDim=std({color:0x1c0a04,emissive:0xff3c00,emissiveIntensity:1.3,roughness:.7});
 M.molten=std({color:0x331a00,emissive:0xffb347,emissiveIntensity:7,roughness:.4});M.glowFurn=std({color:0x200800,emissive:0xff6a1a,emissiveIntensity:4.5});
 M.glass=std({color:0xa8c1cf,transparent:true,opacity:.2,roughness:.05,metalness:.2,depthWrite:false,side:THREE.DoubleSide});M.glassT=std({color:0x6b7f8c,transparent:true,opacity:.38,roughness:.08,metalness:.3,depthWrite:false});
 M.curtain=std({color:0x8a1b12,transparent:true,opacity:.55,roughness:.4,depthWrite:false,side:THREE.DoubleSide});M.water=std({color:0x2b6075,transparent:true,opacity:.65,roughness:.08,depthWrite:false});
 M.pe=std({map:tex(t.pe),roughness:.32,metalness:0});M.peBlack=std({color:0x141516,roughness:.35});M.copper=std({color:0xb46b3d,roughness:.35,metalness:1});M.brass=std({color:0xc6a04a,roughness:.3,metalness:1});
 M.wood=std({color:0x9b7a4c,roughness:.9});M.card=std({color:0xb08a5a,roughness:.95});M.fbe=std({color:0x3f6e46,roughness:.38});M.varnish=std({color:0x151515,roughness:.28,metalness:.3});M.paintValve=P(0x2b5c9e,.38);M.powder=P(0xc9cac5,.4);M.meter=P(0xd7d1bd,.45);
 M.pcb=std({color:0x1d5e2e,roughness:.5});M.esd=std({color:0x2d5c86,roughness:.8});M.gran=std({color:0x2b2c2e,roughness:.3,metalness:.1});
 M.hazard=std({map:tex(t.hazard,1),roughness:.6});M.lineY=std({color:0xe9b800,roughness:.55});M.lineW=std({color:0xe4e4df,roughness:.6});M.walk=std({color:0x3d6b50,roughness:.5});
 const mt=tex(t.mesh,1,false);M.guard=std({color:0xe1b400,alphaMap:mt,transparent:true,alphaTest:.4,side:THREE.DoubleSide,roughness:.5,metalness:.4});M.fence=std({color:0x9aa3a8,alphaMap:tex(t.mesh,1,false),transparent:true,alphaTest:.3,side:THREE.DoubleSide,metalness:.6,roughness:.5});
 M.grate=std({map:tex(t.grate,1),roughness:.6,metalness:.6});
 M.win=std({map:tex(t.win),emissiveMap:tex(t.winE),emissive:0xffffff,emissiveIntensity:0,roughness:.2,metalness:.4});
 M.lamp=std({color:0xffffff,emissive:0xfff2dc,emissiveIntensity:1.2});M.street=std({color:0xffffff,emissive:0xffe2b0,emissiveIntensity:0});
 M.screen=[0,1,2,3].map(i=>std({color:0x000000,emissiveMap:tex(hmiCanvas(i)),emissive:0xffffff,emissiveIntensity:.9,roughness:.3}));
 M.warn=std({map:tex(warnCanvas('warn')),roughness:.6});M.rad=std({map:tex(warnCanvas('rad')),roughness:.6});M.exit=std({map:tex(warnCanvas('exit')),emissive:0x0a8a3c,emissiveIntensity:.6,roughness:.6});
 M.and={r:[std({color:0x3a0a07,roughness:.3}),std({color:0xff2a1a,emissive:0xff2a1a,emissiveIntensity:5})],a:[std({color:0x3a2a05,roughness:.3}),std({color:0xffaa00,emissive:0xffaa00,emissiveIntensity:4})],g:[std({color:0x06301a,roughness:.3}),std({color:0x22ff66,emissive:0x22ff66,emissiveIntensity:3.5})],b:[std({color:0x0a1a3a,roughness:.3}),std({color:0x3a8dff,emissive:0x3a8dff,emissiveIntensity:4})]};
 M.selRing=new THREE.MeshBasicMaterial({color:0xffcf1f,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false});
 M.hit=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false});M.hit.visible=false;/* click targets: never drawn, still found by clicks */
 M.arc=std({color:0xffffff,emissive:0xbfd8ff,emissiveIntensity:12});M.laserDot=std({color:0xffffff,emissive:0xfff0c0,emissiveIntensity:10});
 M.vc=std({vertexColors:true,roughness:.6,metalness:.1});M.vcShiny=std({vertexColors:true,roughness:.35,metalness:.3});
 M.cars=std({roughness:.3,metalness:.6});M.tree=std({roughness:.9});M.trunk=std({color:0x4a3a2a,roughness:1});
 M.solar=std({color:0x1b2a4a,roughness:.15,metalness:.5});
 [[M.concrete,1],[M.gravel,1],[M.asphalt,2],[M.epoxy,2],[M.walk,3],[M.lineY,4],[M.lineW,4],[M.hazard,4]].forEach(([m,k])=>{m.polygonOffset=true;m.polygonOffsetFactor=-k;m.polygonOffsetUnits=-k*2;});
}

// ---------- geometry helpers ----------
const GC=new Map();const memo=(k,f)=>{let g=GC.get(k);if(!g){g=f();GC.set(k,g);}return g;};
const G={box:(w,h,d)=>memo(`b${w},${h},${d}`,()=>new THREE.BoxGeometry(w,h,d)),cyl:(rt,rb,h,s=20,o=false)=>memo(`c${rt},${rb},${h},${s},${o}`,()=>new THREE.CylinderGeometry(rt,rb,h,s,1,o)),
 sph:(r,w=16,h=12)=>memo(`s${r},${w},${h}`,()=>new THREE.SphereGeometry(r,w,h)),tor:(R,r,rs=10,ts=24,a=TAU)=>memo(`t${R},${r},${rs},${ts},${a}`,()=>new THREE.TorusGeometry(R,r,rs,ts,a)),
 plane:(w,h,us=0)=>memo(`p${w},${h},${us}`,()=>{const g=new THREE.PlaneGeometry(w,h);if(us){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/us,uv.getY(i)*h/us);}return g;})};
function mk(geo,mat,p,x=0,y=0,z=0,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;if(p)p.add(m);return m;}
const B=(p,w,h,d,mat,x,y,z,ry=0)=>mk(G.box(w,h,d),mat,p,x,y+h/2,z,0,ry,0);
const C=(p,r,h,mat,x,y,z,s)=>mk(G.cyl(r,r,h,s||20),mat,p,x,y+h/2,z);
const CX=(p,r,l,mat,x,y,z,s)=>mk(G.cyl(r,r,l,s||20),mat,p,x,y,z,0,0,PI/2);
const CZ=(p,r,l,mat,x,y,z,s)=>mk(G.cyl(r,r,l,s||20),mat,p,x,y,z,PI/2,0,0);
const FLAT=(p,w,d,mat,x,y,z,us,ry=0)=>{const m=mk(G.plane(w,d,us||0),mat,p,x,y,z,-PI/2,0,0);m.rotation.z=ry;m.castShadow=false;return m;};
const grp=(p,x=0,y=0,z=0,ry=0)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;if(p)p.add(g);return g;};
const dyn=o=>{o.userData.dyn=true;return o;};const DG=(p,x,y,z,ry)=>dyn(grp(p,x,y,z,ry));
const noShadow=o=>{o.traverse(c=>{if(c.isMesh){c.castShadow=false;}});return o;};
function vcol(geo,hex){const g=geo.index?geo.clone():geo.clone();const c=new THREE.Color(hex);const n=g.attributes.position.count;const a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;}
function part(geo,hex,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){const g=vcol(geo,hex);const m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));g.applyMatrix4(m);return g;}
function mergeVC(parts){return mergeGeometries(parts.map(p=>p.index?p:p),false);}
function xform(geo,x=0,y=0,z=0,rx=0,ry=0,rz=0){const g=geo.clone();g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(1,1,1)));return g;}

// ---------- particles ----------
const ptVS=`attribute float a;attribute float s;uniform float scale;varying float va;void main(){va=a;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=s*scale/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}`;
const ptFS=`uniform sampler2D map;uniform vec3 color;varying float va;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(color,t.a*va);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const EMIT=[];
class Emitter{constructor(n,o){this.o=Object.assign({size:.08,life:.8,rate:80,spd:3,up:1.5,spread:1,grav:-9.8,drag:.2,color:0xffb040,add:true,alpha:1,grow:0},o);this.n=n;
 this.p=new Float32Array(n*3);this.v=new Float32Array(n*3);this.l=new Float32Array(n);this.ml=new Float32Array(n);this.a=new Float32Array(n);this.s=new Float32Array(n);this.acc=0;this.i=0;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.p,3));g.setAttribute('a',new THREE.BufferAttribute(this.a,1));g.setAttribute('s',new THREE.BufferAttribute(this.s,1));
 const mat=new THREE.ShaderMaterial({uniforms:{map:{value:SPRITE},color:{value:new THREE.Color(this.o.color)},scale:{value:H*1.1}},vertexShader:ptVS,fragmentShader:ptFS,transparent:true,depthWrite:false,blending:this.o.add?THREE.AdditiveBlending:THREE.NormalBlending});
 this.pts=new THREE.Points(g,mat);this.pts.frustumCulled=false;this.pts.userData.keep=true;scene.add(this.pts);this.origin=new THREE.Vector3();EMIT.push(this);}
 update(dt,rate,src){const o=this.o;if(src)this.origin.copy(src);this.acc+=rate*dt;while(this.acc>=1){this.acc--;const i=this.i;this.i=(this.i+1)%this.n;this.p[i*3]=this.origin.x;this.p[i*3+1]=this.origin.y;this.p[i*3+2]=this.origin.z;
   const th=Math.random()*TAU,sp=o.spd*(0.4+Math.random()*.8);this.v[i*3]=Math.cos(th)*sp*o.spread+(o.dir?o.dir.x:0);this.v[i*3+1]=o.up*(0.4+Math.random());this.v[i*3+2]=Math.sin(th)*sp*o.spread+(o.dir?o.dir.z:0);this.l[i]=this.ml[i]=o.life*(.6+Math.random()*.8);}
  for(let i=0;i<this.n;i++){if(this.l[i]<=0){this.a[i]=0;continue;}this.l[i]-=dt;const k=Math.max(0,this.l[i]/this.ml[i]);this.v[i*3+1]+=o.grav*dt;const dr=1-o.drag*dt;this.v[i*3]*=dr;this.v[i*3+2]*=dr;
   this.p[i*3]+=this.v[i*3]*dt;this.p[i*3+1]+=this.v[i*3+1]*dt;this.p[i*3+2]+=this.v[i*3+2]*dt;if(this.p[i*3+1]<0.03&&o.grav<0){this.p[i*3+1]=0.03;this.v[i*3+1]*=-.3;}
   this.a[i]=k*o.alpha;this.s[i]=o.size*(1+o.grow*(1-k));}
  const g=this.pts.geometry;g.attributes.position.needsUpdate=true;g.attributes.a.needsUpdate=true;g.attributes.s.needsUpdate=true;}}
let SPRITE;

// ---------- world state ----------
const WS={st:{},plants:{},hit:[],hitMap:new Map(),aabb:[],labels:[],cranes:[],walkers:[],trucks:[],forks:[],products:[],lights:{hall:[],proc:[]},lampIM:null,roofs:[],fronts:[],frontsLow:[],anims:[],vw:null};
window.__W=WS;
const tmpV=new THREE.Vector3(),tmpV2=new THREE.Vector3();
const STX=[-33,-23.5,-14,-4.5,5,14.5,24,33.5];

// ---------- common station kit ----------
function andon(g,x,z,h=2.6){const p=grp(g,x,0,z);C(p,.035,h,M.dark,0,0,0,8);const lamps={};['b','g','a','r'].forEach((k,i)=>{lamps[k]=dyn(mk(G.cyl(.07,.07,.13,14),M.and[k][0],p,0,h+.07+i*.14,0));lamps[k].castShadow=false;});C(p,.075,.03,M.dark,0,h+.62,0,14);return lamps;}
function disconnect(g,x,z){B(g,.08,1.5,.08,M.dark,x,0,z);B(g,.42,.55,.22,M.greyD,x,1.2,z+.1);B(g,.06,.18,.06,M.red,x+.12,1.42,z+.24);const lk=DG(g,x-.08,1.2,z+.24);B(lk,.09,.11,.05,M.red,0,0,0);mk(G.tor(.035,.008,6,12),M.chrome,lk,0,.14,0);B(lk,.12,.2,.005,M.yellow,0,-.22,.0);lk.visible=false;return lk;}
function cabinet(g,x,z,ry=0,h=2,w=.9){const c=grp(g,x,0,z,ry);B(c,w,h,.5,M.grey,0,.1,0);B(c,w+.04,.1,.54,M.dark,0,0,0);mk(G.plane(.42,.27),M.screen[Math.floor(Math.random()*4)],c,0,1.45,.256);B(c,.12,.05,.02,M.dark,.3,1.0,.26);mk(G.cyl(.035,.035,.04,12),M.red,c,-.3,1.1,.27,PI/2,0,0);mk(G.plane(.16,.14),M.warn,c,.25,1.75,.256);return c;}
function hazardBorder(g,w,d,cz=0){const t=.14;[[0,cz-d/2,w,t],[0,cz+d/2,w,t],[-w/2,cz,t,d],[w/2,cz,t,d]].forEach(([x,z,a,b])=>{const m=FLAT(g,a,b,M.hazard,x,.09,z,.3);m.receiveShadow=true;});}
function guardFence(g,x0,z0,x1,z1,h=2,gapFront=0){const sides=[[x0,z0,x1,z0],[x1,z0,x1,z1],[x0,z1,x0,z0]];if(!gapFront)sides.push([x1,z1,x0,z1]);else{const mx=(x0+x1)/2;sides.push([x1,z1,mx+gapFront/2,z1],[mx-gapFront/2,z1,x0,z1]);}
 sides.forEach(([a,b,c,d])=>{const L=Math.hypot(c-a,d-b);const n=Math.max(1,Math.round(L/1.4));for(let i=0;i<=n;i++){const t=i/n;B(g,.06,h,.06,M.yellow,a+(c-a)*t,0,b+(d-b)*t);}const pm=mk(G.plane(L,h-.25,.5),M.guard,g,(a+c)/2,.15+(h-.25)/2,(b+d)/2,0,-Math.atan2(d-b,c-a),0);pm.castShadow=false;});}
function pipeRun(g,pts,r,mat){for(let i=0;i<pts.length-1;i++){const a=new THREE.Vector3(...pts[i]),b=new THREE.Vector3(...pts[i+1]);const L=a.distanceTo(b);const m=mk(G.cyl(r,r,L,10),mat,g);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());mk(G.sph(r*1.15,10,8),mat,g,b.x,b.y,b.z);}}
function worker(p,vest=0xd9f23a,hat=0xf2c200,x=0,z=0,ry=0){const w=grp(p,x,0,z,ry);const body=mergeGeometries([part(G.box(.42,.58,.24),vest,0,1.18,0),part(G.box(.4,.16,.23),0x2a3440,0,.83,0),part(G.sph(.11,12,10),0xc69a7a,0,1.62,0),part(G.sph(.135,12,8),hat,0,1.69,0,0,0,0,1,.75,1),part(G.cyl(.16,.16,.02,14),hat,0,1.66,.02),part(G.box(.44,.04,.25),0xd8d8d8,0,1.1,0)]);
 const bm=mk(body,M.vc,w);bm.castShadow=true;const legs=[],arms=[];for(const s of [-1,1]){const l=grp(w,s*.1,.84,0);mk(G.box(.14,.8,.16),M.navy,l,0,-.4,0);B(l,.15,.1,.26,M.black,0,-.84,.04);legs.push(l);const a=grp(w,s*.27,1.42,0);mk(vcol(G.box(.1,.56,.12),vest),M.vc,a,0,-.27,0);arms.push(a);}
 dyn(w);return {g:w,legs,arms};}

// ---------- product geometries ----------
const PG={};
function makeProducts(){
 const valveBody=mergeGeometries([xform(G.cyl(.2,.2,.62,20),0,0,0,0,0,PI/2),xform(G.cyl(.3,.3,.06,24),-.31,0,0,0,0,PI/2),xform(G.cyl(.3,.3,.06,24),.31,0,0,0,0,PI/2),xform(G.sph(.27,18,12),0,.04,0),xform(G.cyl(.2,.22,.18,20),0,.3,0)]);
 PG.valveBody=valveBody;PG.valveFull=mergeGeometries([valveBody,xform(G.cyl(.16,.16,.08,18),0,.42,0),xform(G.box(.08,.5,.24),0,.7,0),xform(G.cyl(.025,.025,.55,8),0,.95,0),xform(G.tor(.2,.022,8,24),0,1.0,0,PI/2,0,0),xform(G.cyl(.02,.02,.4,6),0,1.0,0,0,0,PI/2)]);
 PG.mold=G.box(.9,.55,.75);PG.billet=G.cyl(.16,.16,.42,18);PG.pancake=G.cyl(.33,.33,.15,24);
 const prof=[[.12,0],[.34,0],[.34,.07],[.22,.08],[.19,.18],[.16,.26],[.12,.26]].map(p=>new THREE.Vector2(p[0],p[1]));PG.flange=new THREE.LatheGeometry(prof,32);
 const sh=new THREE.Shape();sh.absarc(0,0,.34,0,TAU);const hb=new THREE.Path();hb.absarc(0,0,.12,0,TAU,true);sh.holes.push(hb);for(let i=0;i<8;i++){const a=i/8*TAU+PI/8;const h=new THREE.Path();h.absarc(Math.cos(a)*.27,Math.sin(a)*.27,.028,0,TAU,true);sh.holes.push(h);}
 const disk=new THREE.ExtrudeGeometry(sh,{depth:.07,bevelEnabled:false,curveSegments:24});disk.rotateX(-PI/2);
 const hub=new THREE.LatheGeometry([[.12,.07],[.2,.08],[.17,.18],[.15,.26],[.12,.26]].map(p=>new THREE.Vector2(p[0],p[1])),28).toNonIndexed();PG.flangeD=mergeGeometries([disk,hub]);
 PG.elbow=xform(new THREE.TorusGeometry(.42,.16,14,20,PI/2),-.21,.0,0,PI/2,0,0);PG.elbow.translate(0,0,.0);
 PG.tee=mergeGeometries([xform(G.cyl(.16,.16,.8,20),0,0,0,0,0,PI/2),xform(G.cyl(.16,.16,.38,20),0,.2,0)]);
 PG.pipeS=xform(G.cyl(.16,.16,.9,20),0,0,0,0,0,PI/2);
 PG.housing=G.box(.34,.42,.22);PG.meter=mergeGeometries([xform(G.box(.36,.44,.24),0,0,0),xform(G.cyl(.05,.05,.12,10),-.1,.27,0),xform(G.cyl(.05,.05,.12,10),.1,.27,0),xform(G.box(.18,.1,.03),0,.05,.13)]);PG.carton=G.box(.48,.52,.32);
 PG.pipeL=xform(G.cyl(.17,.17,3.2,22),0,0,0,0,0,PI/2);
 PG.spool=mergeGeometries([xform(G.cyl(.17,.17,2.4,22),-.2,0,0,0,0,PI/2),xform(G.cyl(.33,.33,.08,24),-1.42,0,0,0,0,PI/2),xform(new THREE.TorusGeometry(.42,.17,14,20,PI/2),1.0,.42,0,0,0,-PI/2),xform(G.cyl(.17,.17,.5,22),1.42,.67,0),xform(G.cyl(.33,.33,.08,24),1.42,.95,0)]);
 PG.sheet=G.box(1.2,.02,.8);PG.blank=G.box(.8,.02,.6);PG.bent=mergeGeometries([xform(G.box(.6,.02,.5),0,0,0),xform(G.box(.02,.35,.5),.3,.17,0)]);
 PG.encl=mergeGeometries([xform(G.box(.6,.8,.3),0,0,0),xform(G.box(.56,.76,.02),0,0,.16),xform(G.box(.03,.12,.03),.22,0,.18)]);PG.crate=G.box(.9,.95,.6);
}
// stage → [geo, mat, y]
function productKinds(pid,flow){const e={
 valve:{mold:[PG.mold,M.sand,.28],casting:[PG.valveBody,M.cast,.3],machined:[PG.valveBody,M.steel,.3],assembled:[PG.valveFull,M.steel,.3],painted:[PG.valveFull,M.paintValve,.3]},
 flange:{billet:[PG.billet,M.scale,.21],hot:[PG.billet,M.hot,.21],pancake:[PG.pancake,M.hot,.08],ring:[PG.flange,M.hotDim,0],dark:[PG.flange,M.scale,0],machined:[PG.flange,M.chrome,0],drilled:[PG.flangeD,M.chrome,0]},
 fitting:{pipe:[PG.pipeS,M.scale,.16],hotfit:['alt',M.hot,.16],fit:['alt',M.scale,.16],blasted:['alt',M.blasted,.16],beveled:['alt',M.steel,.16],coated:['alt',M.varnish,.16]},
 meter:{housing:[PG.housing,M.alu,.21],meter:[PG.meter,M.meter,.22],boxed:[PG.carton,M.card,.26]},
 fab:{pipe:[PG.pipeL,M.scale,.17],beveled:[PG.pipeL,M.steel,.17],spool:[PG.spool,M.steel,.17],welded:[PG.spool,M.steel,.17],coated:[PG.spool,M.fbe,.17]},
 univ:{sheet:[PG.sheet,M.steel,.02],blank:[PG.blank,M.chrome,.02],bent:[PG.bent,M.chrome,.02],box:[PG.encl,M.chrome,.4],coated:[PG.encl,M.powder,.4],crate:[PG.crate,M.wood,.48]}};return e[pid]||(POL&&flow?POL.kinds(flow):null);}

// ---------- machine archetypes ----------
// each: (g, st) => {anim(ph,k,t,dt), h, emit?, light?}
const K={};
const wp=new THREE.Vector3();
K.vessel=(g)=>{C(g,1.25,3.2,M.steel,-.4,.9,-2.6,28);const top=mk(new THREE.SphereGeometry(1.25,24,10,0,TAU,0,PI/2),M.steel,g,-.4,4.1,-2.6);const bot=mk(new THREE.SphereGeometry(1.25,24,10,0,TAU,0,PI/2),M.steel,g,-.4,.9,-2.6,PI,0,0);for(const a of [0,PI/2,PI,PI*1.5])B(g,.16,.9,.16,M.frame,-.4+Math.cos(a)*1.0,0,-2.6+Math.sin(a)*1.0);
 C(g,.35,.5,M.dark,1.0,2.2,-2.6,16);B(g,.5,.08,.5,M.frame,-.4,5.35,-2.6);C(g,.08,1.2,M.frame,-.4,5.35,-2.6,8);B(g,.9,.14,.14,M.frame,-.4+.45,5.9,-2.6);const nd=dyn(B(g,.03,.22,.03,M.red||M.dark,.8,5.8,-2.45));nd.position.y=6.0;C(g,.22,.05,M.chrome,.8,5.78,-2.55,16).rotation.x=PI/2;
 return {h:6.4,anim(ph,k,t,dt){nd.rotation.z=-1.9+k*(1.2+Math.sin(ph*TAU)*.6);}};};
K.melt=(g)=>{B(g,6,1.1,3.4,M.frame,-1.2,0,-2.6);FLAT(g,6,3.4,M.grate,-1.2,1.12,-2.6);for(let i=0;i<5;i++)B(g,.9,.22*(i+1),.3,M.frame,2.2,0,-1.1+i*.3*-1-.2);
 for(const fx of [-2.8,-.4]){C(g,.9,1.3,M.green,fx,1.1,-2.8,24);C(g,.98,.14,M.dark,fx,2.4,-2.8,24);for(let a=0;a<4;a++)B(g,.12,1.3,.12,M.dark,fx+Math.cos(a*PI/2+PI/4)*.92,1.1,-2.8+Math.sin(a*PI/2+PI/4)*.92);}
 mk(G.cyl(.66,.66,.05,24),M.molten,g,-2.8,2.56,-2.8);mk(G.cyl(.66,.66,.04,24),M.scale,g,-.4,2.55,-2.8);
 B(g,2.4,.7,2.4,M.grey,-2.8,4.3,-2.8);C(g,.35,3.5,M.greyD,-2.8,5,-3.6);B(g,2.2,2.3,1.1,M.grey,2.4,0,-3.6);cabinet(g,.9,-3.8);
 C(g,.22,5.6,M.yellow,1.6,0,.6,16);C(g,.5,.3,M.yellow,1.6,0,.6,16);
 const boom=DG(g,1.6,5.4,.6);B(boom,5.6,.32,.26,M.yellow,2.6,0,0);const trol=DG(boom,3,0,0);B(trol,.5,.35,.5,M.dark,0,-.35,0);const cab=mk(G.cyl(.012,.012,1.6,4),M.dark,trol,0,-1.15,0);
 const lad=DG(trol,0,-2.0,0);C(lad,.46,.72,M.cast,0,-.36,0,20);mk(G.tor(.5,.035,6,20),M.dark,lad,0,.3,0,PI/2,0,0);mk(G.cyl(.4,.4,.04,20),M.molten,lad,0,.3,0);
 const stream=dyn(mk(G.cyl(.045,.03,1.0,8),M.molten,trol,.42,-2.6,0));stream.castShadow=false;
 const thF=Math.atan2(3.4,-4.4),rF=Math.hypot(-4.4,-3.4),thC=Math.atan2(-3.7,0)+TAU,rC=3.7;
 const em=new Emitter(160,{size:.07,life:.7,spd:2.2,up:2,color:0xffa030});const L=procLight(g,0,3,0,0xff7a2a,0);
 return {h:6,anim(ph,k,t,dt){const go=seg(ph,.12,.35),back=seg(ph,.62,.88);const f=go-back;boom.rotation.y=thF+(thC-thF)*ease(f);trol.position.x=rF+(rC-rF)*ease(f);
  const pour=ph>.38&&ph<.6?Math.sin(seg(ph,.38,.6)*PI):0;lad.rotation.z=-pour*1.1;stream.visible=pour>.3&&k>0;const sl=Math.max(.01,1.35*pour);stream.scale.y=sl;stream.position.y=-2.35-sl/2;
  lad.getWorldPosition(wp);em.update(dt,stream.visible?120:0,wp.set(wp.x,1.5,wp.z+0));L.intensity=(stream.visible?40:12)*(0.85+Math.random()*.3)*(k?1:.4);L.position.set(boom.position.x+Math.cos(boom.rotation.y)*trol.position.x,2.4,boom.position.z-Math.sin(boom.rotation.y)*trol.position.x);}};};
function procLight(g,x,y,z,col,dist=14){const l=new THREE.PointLight(col,0,dist||14,1.6);l.position.set(x,y,z);g.add(l);WS.lights.proc.push(l);return l;}
K.blast=(g)=>{B(g,5,3.6,4,M.greyD,0,0,-2.4);B(g,5.2,.3,4.2,M.dark,0,3.6,-2.4);B(g,1.6,.25,1.6,M.dark,0,3.9,-2.4);C(g,.6,.8,M.grey,-1.5,3.9,-3.2);mk(G.plane(2.4,2.6),M.black,g,0,1.4,-.39);
 const door=DG(g,0,0,-.35);B(door,2.6,2.8,.08,M.greyD,0,0,0);B(g,1.8,4.6,1.6,M.grey,3.6,0,-3.2);for(let i=0;i<3;i++)mk(G.cyl(.3,0,.8,12,false),M.grey,g,3.6,-.0+0.4,-3.2+(i-1)*.5,PI,0,0);C(g,.25,6,M.greyD,3.6,4.6,-3.6);
 const em=new Emitter(120,{size:.35,life:1.2,spd:.6,up:.4,grav:.2,color:0x8a8680,add:false,alpha:.45,grow:2});cabinet(g,-3.2,-3.7);
 return {h:4.2,anim(ph,k,t,dt){const o=ph<.15?1-seg(ph,0,.15):ph>.85?seg(ph,.85,1):0;door.position.y=o*2.4;g.getWorldPosition(wp);em.update(dt,k&&o<.1?30:0,wp.set(wp.x,2.2,wp.z-1.4));}};};
K.furnace=(g,st)=>{const v=st.def.v||'ht';const hot=v==='hot';const w=v==='pwht'?6.4:5,d=4,h=3.4;B(g,w,h,d,v==='pwht'?M.grey:M.cream,0,0,-2.8);B(g,w+.3,.25,d+.3,M.frame,0,h,-2.8);B(g,w,.6,.4,M.frame,0,h-.6,-.75);
 for(let i=0;i<3;i++){C(g,.12,.6,M.greyD,-w/2-.2,.8+i*.9,-2.8,10);pipeRun(g,[[-w/2-.2,1.1+i*.9,-2.8],[-w/2-.6,1.1+i*.9,-2.8],[-w/2-.6,4.2,-2.8]],.05,M.yellow);}
 C(g,.35,3.2,M.greyD,w/2-.8,h,-3.6);mk(G.plane(w-.8,h-.8),M.glowFurn,g,0,h/2,-.79).castShadow=false;
 const door=DG(g,0,0,-.72);B(door,w-.6,h-.6,.2,M.cream,0,.0,0);B(door,w-.4,.12,.25,M.frame,0,h-.7,0);
 for(let i=-1;i<=1;i+=2)B(g,.15,.15,5,M.steel,i*1.2,0,1.6);const car=DG(g,0,.15,1.8);B(car,3,.4,2.2,M.frame,0,0,0);B(car,2.6,.15,1.8,M.grate,0,.4,0);
 const load=DG(car,0,.55,0);(v==='pwht'?CX(load,.3,2.6,M.scale,0,.3,0):[-.7,0,.7].forEach(x=>B(load,.55,.4,.6,M.scale,x,0,0)));cabinet(g,-w/2-.6,-.5,PI/2);
 const L=hot?procLight(g,0,1.6,.6,0xff6a1a,10):null;
 return {h:4,anim(ph,k,t,dt){const open=ph<.2?Math.sin(seg(ph,0,.2)*PI):ph>.5&&ph<.7?Math.sin(seg(ph,.5,.7)*PI):0;door.position.y=open*(h-.4);car.position.z=1.8-(ph>.08&&ph<.55?0:0);
  const hotLoad=ph>.55||ph<.08;load.children.forEach(c=>c.material=hotLoad&&k?(hot?M.hot:M.hotDim):M.scale);if(L)L.intensity=open*45*(.9+Math.random()*.2);}};};
K.cnc=(g,st)=>{const v=st.def.v||'lathe';const w=v==='vtl'?4.4:v==='five'?3.6:3.6,h=v==='vtl'?3.2:2.6,d=3;B(g,w,.5,d,M.navy,0,0,-2.4);B(g,w,h-.5,d,M.grey,0,.5,-2.4);B(g,w+.05,.2,d+.05,M.navy,0,h,-2.4);
 mk(G.plane(w*.55,h*.55),M.black,g,-.2,h*.5,-.89);const door=DG(g,0,0,-.86);B(door,w*.5,h*.62,.06,M.grey,-.2,.55,0);mk(G.plane(w*.36,h*.36),M.glassT,door,-.2,.55+h*.33,.04);
 const pend=grp(g,w/2+.25,0,-1);C(pend,.04,1.4,M.dark,0,1.3,0);B(pend,.55,.45,.12,M.dark,0,2.2,.0);mk(G.plane(.4,.28),M.screen[1],pend,0,2.45,.07);
 B(g,1.1,1.1,2.2,M.greyD,-w/2-.6,0,-2.6);B(g,.9,.5,1.5,M.greyD,-w/2-.6,1.1,-3.1,0);B(g,.8,.8,.7,M.blue,w/2+.5,0,-3.4);
 const spin=DG(g,-.2,v==='vtl'?.9:1.2,-2.2);if(v==='vtl'){C(spin,.9,.25,M.steel,0,0,0,24);}else if(v==='drill'){C(spin,.06,.8,M.chrome,0,.4,0,10);}else if(v==='five'){mk(G.cyl(.45,.45,.25,24),M.steel,spin,0,0,0);}else{mk(G.cyl(.36,.36,.3,20),M.steel,spin,0,0,0,0,0,PI/2);}
 for(let i=0;i<3;i++)B(spin,.06,.12,.12,M.dark,Math.cos(i*TAU/3)*.3,v==='lathe'?0:.25,Math.sin(i*TAU/3)*.3);
 const lt=dyn(mk(G.box(w*.4,.03,.03),M.lamp,g,-.2,h-.3,-1.2));
 return {h:h+.4,anim(ph,k,t,dt){const o=ph<.12?seg(ph,0,.12):ph>.88?1-seg(ph,.88,1):1;door.position.x=(1-o)*w*.45;if(v==='drill'){spin.position.y=1.2+Math.sin(t*3)*.15*k;spin.rotation.y+=dt*30*k;}else spin.rotation[v==='lathe'?'x':'y']+=dt*(v==='vtl'?4:22)*k*(o>.9?1:0);}};};
function robotArm(g,x,z,col,tool){const base=grp(g,x,0,z);C(base,.42,.3,M.dark,0,0,0,20);const yaw=DG(base,0,.3,0);C(yaw,.34,.5,col,0,0,0,18);const sh=DG(yaw,0,.75,0);mk(G.sph(.2,12,10),col,sh,0,0,0);
 B(sh,.26,1.2,.3,col,0,0,0);const el=DG(sh,0,1.2,0);mk(G.sph(.17,12,10),col,el,0,0,0);const fa=grp(el,0,0,0);B(fa,.22,.22,1.05,col,0,-.11,.5);const wr=DG(el,0,0,1.05);mk(G.cyl(.09,.09,.18,12),M.dark,wr,0,0,0,PI/2,0,0);
 const tl=grp(wr,0,0,.12);if(tool==='torch'){mk(G.cyl(.03,.05,.4,8),M.copper,tl,0,-.1,.12,1.2,0,0);}else{B(tl,.22,.06,.1,M.steel,0,0,.06);B(tl,.03,.14,.03,M.steel,-.08,-.08,.1);B(tl,.03,.14,.03,M.steel,.08,-.08,.1);}
 return {yaw,sh,el,wr,tip:tl};}
K.robot=(g,st)=>{const weld=st.def.v==='weld';guardFence(g,-3.8,-4.4,3.8,1.6,2,0);B(g,2.4,.8,1.6,M.greyD,-1.6,0,-2.6);
 const fix=grp(g,-1.6,.8,-2.6);B(fix,1.4,.3,.8,M.steel,0,0,0);const r=robotArm(g,.6,-.6,M.orange,weld?'torch':'grip');cabinet(g,2.8,-3.8);B(g,.6,1.2,.6,M.dark,2.9,0,-2.6);
 C(g,.05,2.2,M.dark,-3.8,0,1.6);C(g,.05,2.2,M.dark,3.8,0,1.6);const em=weld?new Emitter(140,{size:.05,life:.5,spd:2.5,up:1.6}):null;const L=weld?procLight(g,-1.6,1.6,-2.2,0xbfd8ff,8):null;const arc=weld?dyn(mk(G.sph(.05,8,6),M.arc,g,-1.6,1.2,-2.5)):null;
 return {h:3,anim(ph,k,t,dt){const a=ph*TAU;r.yaw.rotation.y=(weld?0.9+Math.sin(a*2)*.25:Math.sin(a)*1.4)+PI/2*0;r.sh.rotation.x=.5+Math.sin(a*2+1)*.25;r.el.rotation.x=1.1+Math.sin(a*2)*.3;r.wr.rotation.z+=dt*k*(weld?0:2);
  if(weld){const on=k&&Math.sin(a*3)>-.3;arc.visible=on;if(on){r.tip.getWorldPosition(wp);arc.position.copy(g.worldToLocal(wp.clone()));}em.update(dt,on?90:0,r.tip.getWorldPosition(wp));L.intensity=on?18*(0.6+Math.random()*.8):0;L.position.copy(arc.position);}}};};
K.test=(g,st)=>{const v=st.def.v;const big=v==='valve'||v==='spool';B(g,big?5:3.6,.7,2,M.frame,0,0,-2.4);for(const x of [-1,1])B(g,.6,2.2,1.6,M.frame,x*(big?2.1:1.4),.7,-2.4);B(g,big?4.8:3.4,.4,.5,M.frame,0,2.7,-2.4);
 const head=DG(g,big?-1.6:-1,1.5,-2.4);CX(head,.35,.6,M.chrome,0,0,0);const item=grp(g,0,1.5,-2.4);
 if(v==='valve')mk(PG.valveFull,M.cast,item,0,-.3,0);else if(v==='spool')mk(PG.pipeL,M.steel,item,0,0,0);else if(v==='ip'){mk(PG.encl,M.chrome,item,0,0,0);}else mk(PG.meter,M.meter,item,0,0,0);
 B(g,1.5,1.2,1.2,M.blue,-3.3,0,-3.6);C(g,.5,1.3,M.steel,-3.3,1.2,-3.6);pipeRun(g,[[-3.3,1.3,-3],[-3.3,.9,-1.4],[-1.6,.9,-1.4],[-1.6,.9,-2]],.04,M.steel);
 const gauge=grp(g,2.6,2.1,-1.2);C(gauge,.04,2.1,M.dark,0,-2.1,0);mk(G.cyl(.32,.32,.08,24),M.white,gauge,0,0,0,PI/2,0,0);const needle=DG(gauge,0,0,.05);B(needle,.025,.26,.01,M.red,0,.0,0).position.y=.12;
 mk(G.plane(3.8,2.2),M.glass,g,0,1.6,-.6);for(const x of [-1.9,1.9])B(g,.08,2.7,.08,M.yellow,x,0,-.6);const bcn=dyn(mk(G.cyl(.1,.1,.18,12),M.and.a[0],g,1.9,2.75,-.6));mk(G.plane(.4,.3),M.warn,g,0,2.9,-.59);cabinet(g,3.3,-3.6);
 const sprayE=v==='ip'?new Emitter(160,{size:.18,life:.6,spd:3,up:.5,grav:-6,color:0x9fc5d8,add:false,alpha:.5,dir:new THREE.Vector3(2,0,0)}):null;
 return {h:3.2,anim(ph,k,t,dt){const cl=seg(ph,0,.1)-seg(ph,.9,1);head.position.x=(big?-1.6:-1)+cl*.25;const pr=sstep(.15,.35,ph)-sstep(.75,.85,ph);needle.rotation.z=-pr*k*2.3+1.15;bcn.material=pr>.1&&k&&Math.sin(t*8)>0?M.and.a[1]:M.and.a[0];
  if(sprayE){g.getWorldPosition(wp);sprayE.update(dt,pr>.2&&k?140:0,wp.set(wp.x-1.2,2,wp.z-2.4));}}};};
K.firelab=(g)=>{B(g,6,3,4,M.wallConc,0,0,-2.8);mk(G.plane(5,2.4),M.black,g,0,1.4,-.79);B(g,6.2,.3,4.2,M.dark,0,3,-2.8);C(g,.4,4,M.greyD,2,3.3,-3.6);
 const item=grp(g,0,.6,-2.4);mk(PG.valveFull,M.cast,item,0,.3,0);const flames=[];for(let i=0;i<5;i++){const f=dyn(mk(G.cyl(0,.22,.9,8),M.hot,g,-1.2+i*.6,.3,-2.4));f.castShadow=false;flames.push(f);}
 mk(G.plane(.5,.45),M.warn,g,2.4,2.4,-.78);const L=procLight(g,0,1.5,-1.2,0xff7a2a,9);const sm=new Emitter(60,{size:1.2,life:3,spd:.3,up:.8,grav:.5,color:0x55504a,add:false,alpha:.35,grow:2.5});
 return {h:3.6,anim(ph,k,t,dt){const on=k&&ph>.2&&ph<.8;flames.forEach((f,i)=>{f.visible=on;f.scale.y=.7+Math.sin(t*12+i*2)*.3+Math.random()*.2;});L.intensity=on?30*(0.8+Math.random()*.4):0;g.getWorldPosition(wp);sm.update(dt,on?8:0,wp.set(wp.x+2,7.4,wp.z-3.6));}};};
K.booth=(g,st)=>{const v=st.def.v;const w=6,h=3.8,d=4.6;B(g,w,h,.15,M.white,0,0,-5);B(g,.15,h,d,M.white,-w/2,0,-2.7);B(g,.15,h,d,M.white,w/2,0,-2.7);B(g,w+.2,.5,d+.2,M.greyD,0,h,-2.7);
 for(let i=0;i<8;i++){const s=mk(G.plane(.7,h-.2),M.curtain,g,-w/2+.4+i*.74,h/2,-.42);s.castShadow=false;}
 B(g,1.6,1.6,1.6,M.greyD,-w/2-1.1,0,-4);C(g,.35,4,M.greyD,-w/2-1.1,1.6,-4);mk(G.plane(w-.4,.4),M.lamp,g,0,h-.1,-4.9).castShadow=false;
 const rail=grp(g,0,h-.3,-2.6);B(rail,w+3,.12,.12,M.dark,0,0,0);const hook=DG(rail,0,0,0);C(hook,.012,1.2,M.dark,0,-1.2,0,4);const it=grp(hook,0,-1.6,0);
 if(v==='powder'){mk(PG.encl,M.powder,it,0,0,0);B(g,3,3,4,M.grey,w/2+1.8,0,-2.7);}else mk(PG.valveFull,M.paintValve,it,0,-.3,0);
 const em=new Emitter(90,{size:.4,life:1,spd:.8,up:.2,grav:-.3,color:v==='powder'?0xd8d8d0:0x6f8fb8,add:false,alpha:.35,grow:1.5});
 return {h:4.4,anim(ph,k,t,dt){hook.position.x=-w/2-1+((ph*(w+2))%(w+2));it.rotation.y+=dt*k*.8;it.getWorldPosition(wp);em.update(dt,k?40:0,wp.set(wp.x+.8,wp.y,wp.z));}};};
K.saw=(g)=>{for(let i=0;i<6;i++)C(g,.06,.85,M.dark,-3.4+i*.8,0,-2.4);B(g,4.8,.1,.9,M.frame,-1.4,.85,-2.4);CX(g,.15,4.4,M.scale,-1.6,1.05,-2.4);
 B(g,1.4,1,1.4,M.yellow,1.6,0,-2.4);const arm=DG(g,1.6,1,-2.4);B(arm,.5,1.4,1.7,M.yellow,0,.2,0);B(arm,.02,.3,1.4,M.steel,-.27,.15,0);C(g,.08,2.6,M.dark,2.3,0,-3.2);B(g,1.6,.6,1.6,M.grey,3.4,0,-3.6);
 const rack=grp(g,0,0,-4.4);for(let i=0;i<4;i++)B(rack,.15,1.6,.15,M.frame,-3+i*2,0,0);for(let j=0;j<3;j++)for(let i=0;i<5;i++)CX(rack,.12,6,M.scale,0,.35+j*.45,-.3+i*.12);cabinet(g,-3.6,-1.4,PI/2);
 return {h:2.4,anim(ph,k){arm.position.y=1+(ph<.6?(.55-ph*.9):(ph-.6)*.9+.01);}};};
K.press=(g,st)=>{const hot=st.def.v==='hot';const s=hot?1.15:1;B(g,4*s,1,3*s,M.frame,0,0,-2.4);for(const x of [-1,1])for(const z of [-1,1])C(g,.2*s,4.6*s,M.chrome,x*1.4*s,1,-2.4+z*1*s,16);
 B(g,4.2*s,1.4*s,3.2*s,M.blue,0,1+4.6*s,-2.4);C(g,.7*s,1.4,M.dark,0,2.2+4.6*s,-2.4,20);const ram=DG(g,0,0,-2.4);B(ram,3.4*s,.9,2.6*s,M.blue,0,0,0);C(ram,.45,2.8,M.chrome,0,.9,0,16);B(g,1.6,.5,1.6,M.dark,0,1,-2.4);
 const wp2=DG(g,0,1.5,-2.4);mk(PG.billet,hot?M.hot:M.scale,wp2,0,0,0).scale.set(1.4,1,1.4);
 B(g,2.4,1.8,2,M.blue,-3.6,0,-3.4);C(g,.4,1.2,M.greyD,-3.6,1.8,-3.4);pipeRun(g,[[-2.5,1.2,-3],[-1.8,1.2,-3],[-1.8,5,-3],[-.8,5,-3]],.06,M.steel);
 for(const x of [-2.2,2.2]){B(g,.12,2,.12,M.yellow,x,0,-.6);for(let i=0;i<10;i++)mk(G.box(.03,.03,.03),M.and.r[1],g,x,.2+i*.18,-.53).castShadow=false;}cabinet(g,3.4,-3.6);
 const em=hot?new Emitter(120,{size:.06,life:.6,spd:3,up:1.5,color:0xff8a30}):null;const L=hot?procLight(g,0,2,-.5,0xff6a1a,8):null;
 return {h:6.5*s,anim(ph,k,t,dt){const dn=ph<.35?seg(ph,.05,.35):ph<.55?1:1-seg(ph,.55,.8);ram.position.y=1+4.6*s-.9-dn*(4.6*s-2.6);const sq=1-.55*sstep(.3,.36,ph)*k;wp2.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));
  if(em){g.getWorldPosition(wp);em.update(dt,k&&ph>.33&&ph<.4?400:0,wp.set(wp.x,1.7,wp.z-2.4));L.intensity=hot&&k?22+Math.random()*6:0;}}};};
K.ringroll=(g)=>{B(g,5,.8,3.4,M.frame,0,0,-2.4);B(g,1,3.2,1.2,M.blue,-1.8,.8,-2.4);C(g,.32,1.4,M.chrome,-1,.8,-2.4,20);C(g,.12,1.6,M.chrome,.2,.8,-2.4,12);
 const cone=DG(g,1.8,1.9,-2.4);mk(G.cyl(.05,.35,.6,16),M.chrome,cone,0,0,0,0,0,PI/2);B(g,1.2,2.6,1.2,M.blue,2.6,.8,-2.4);
 const ring=DG(g,.2,1.25,-2.4);mk(G.tor(1,.14,10,40),M.hot,ring,0,0,0,PI/2,0,0);const L=procLight(g,.2,2.2,-1.2,0xff6a1a,9);cabinet(g,-3.6,-3.6);
 return {h:4,anim(ph,k,t,dt){const s=.55+.5*seg(ph,0,.8);ring.scale.set(s,s,1);ring.rotation.y+=dt*k*2;ring.position.x=.2+(-1+.32+1*s)-.32*0;ring.position.x=-1+.46+s*1;ring.visible=ph<.9;L.intensity=k?24+Math.random()*6:0;}};};
K.bender=(g)=>{B(g,7,.7,1.6,M.frame,-.5,0,-2);for(let i=0;i<6;i++)C(g,.08,.2,M.steel,-3.5+i*1.1,.7,-2,8);const push=DG(g,-4,.95,-2);B(push,.8,.8,1,M.blue,0,0,0);
 const pipe=DG(g,-1.2,1.15,-2);CX(pipe,.17,4.2,M.scale,-1.6,0,0);const coil=grp(g,1.1,1.15,-2);mk(G.tor(.32,.05,8,24),M.hot,coil,0,0,0,0,PI/2,0);B(g,.8,1.6,1.4,M.blue,1.1,0,-3.2);
 const arm=DG(g,1.1,1.15,-.8);B(arm,.25,.25,2.4,M.yellow,0,0,-1.2+0*0);const bent=grp(arm,0,0,-1.2);mk(new THREE.TorusGeometry(1.2,.17,12,16,PI/2),M.hotDim,bent,-1.2,0,0,PI/2,0,0);
 C(g,.18,4,M.blue,1.1,0,-.8,14);const L=procLight(g,1.1,1.8,-1.2,0xff6a1a,9);const st2=new Emitter(80,{size:.5,life:1,spd:.4,up:1.5,grav:.8,color:0xcfd8dc,add:false,alpha:.3,grow:1.5});cabinet(g,-3.6,-3.6);
 return {h:3,anim(ph,k,t,dt){const f=seg(ph,.05,.85);push.position.x=-4+f*2.4;pipe.position.x=-1.2+f*2.2;arm.rotation.y=-f*PI/2*.9;bent.visible=f>.05;L.intensity=k?20+Math.random()*8:0;coil.getWorldPosition(wp);st2.update(dt,k?14:0,wp);}};};
K.inspect=(g)=>{B(g,3,.9,1.6,M.grey,0,0,-2.2);B(g,3.1,.05,1.7,M.esd,0,.9,-2.2);const it=grp(g,0,1.12,-2.2);mk(PG.elbow,M.blasted,it,0,0,0);const probe=DG(g,.3,1.5,-1.8);C(probe,.03,.4,M.dark,0,0,0);
 B(g,.6,.4,.4,M.dark,-1,0.95,-2.6);mk(G.plane(.5,.3),M.screen[2],g,-1,1.45,-2.39);const uv=dyn(mk(G.box(.3,.06,.12),M.and.b[1],g,1,1.9,-2.2));worker(g,0x4ec0ff,0x2b6fd6,.6,-.9,PI).g.userData.static=true;cabinet(g,-3.4,-3.5);
 return {h:2.4,anim(ph,k,t){probe.position.x=Math.sin(t*1.3)*.5*k+.2;probe.position.z=-1.9+Math.cos(t*1.1)*.2;uv.visible=k&&ph>.5;}};};
K.diecast=(g)=>{B(g,8,1,2.6,M.blue,0,0,-2.8);B(g,1.2,2.8,2.6,M.blue,-1.4,1,-2.8);B(g,1.2,2.8,2.6,M.blue,3,1,-2.8);for(const y of [1.6,3.2])for(const z of [-.9,.9])CX(g,.12,4.6,M.chrome,.8,y,-2.8+z);
 const plat=DG(g,0,1,-2.8);B(plat,.8,2.6,2.4,M.blue,0,0,0);CX(g,.45,2.6,M.greyD,-3.1,1.9,-2.8);B(g,1.8,1.4,1.6,M.grey,-3.4,0,-4.6);C(g,.6,1,M.dark,-1.4,0,-.8);mk(G.cyl(.5,.5,.04,16),M.molten,g,-1.4,1.02,-.8);cabinet(g,3.6,-.8);
 const r=robotArm(g,-1.4,-.2,M.orange,'grip');return {h:4,anim(ph,k,t){const c=ph<.3?seg(ph,0,.3):ph<.6?1:1-seg(ph,.6,.9);plat.position.x=.2+(1-c)*1.6;r.yaw.rotation.y=Math.sin(ph*TAU)*1.2;r.sh.rotation.x=.6+Math.sin(ph*TAU*2)*.3;r.el.rotation.x=1.2;}};};
K.smt=(g)=>{const mods=[[-3.2,1.2,'Printer'],[-1.6,1.4,''],[.0,1.4,''],[1.6,1.4,''],[3.4,2.2,'Reflow']];const heads=[];
 mods.forEach(([x,w])=>{B(g,w,1.15,1.4,M.grey,x,0,-2.2);mk(G.box(w*.9,.35,1.2),M.glassT,g,x,1.32,-2.2);if(w===1.4){const h=DG(g,x,1.45,-2.2);B(h,.18,.2,.18,M.dark,0,0,0);heads.push(h);}});
 for(let i=0;i<5;i++)mk(G.plane(.5,.07),M.and.r[1],g,3.4-.8+i*.4,.85,-1.49).castShadow=false;const boards=[];for(let i=0;i<6;i++){const b=dyn(mk(G.box(.3,.02,.22),M.pcb,g,-4+i*1.4,1.17,-2.2));boards.push(b);}
 B(g,.9,1.6,.6,M.grey,-4.4,0,-3.6);cabinet(g,4.8,-3.2,-PI/2);mk(G.plane(9.6,.02),M.lineY,g,0,.03,-.9,-PI/2);
 return {h:2,anim(ph,k,t,dt){heads.forEach((h,i)=>{h.position.x=-1.6+i*1.6+Math.sin(t*6+i)*.45*k;h.position.z=-2.2+Math.cos(t*7+i*2)*.4*k;});boards.forEach((b,i)=>{b.position.x=-4.4+((ph*1.4+i*1.4)%8.4)*k+(k?0:i*1.4);});}};};
K.assembly=(g)=>{const ws=[];for(let i=0;i<3;i++){const x=-2.6+i*2.6;B(g,2,.9,.9,M.grey,x,0,-2);B(g,2.05,.04,.95,M.esd,x,.9,-2);B(g,2,1.3,.1,M.greyD,x,.9,-2.42);for(let j=0;j<4;j++)B(g,.35,.2,.3,[M.blue,M.yellow,M.red,M.green][j],x-.6+j*.4,1.5,-2.32);
 mk(G.plane(1.6,.05),M.lamp,g,x,2.2,-2).rotation.x=PI/2;mk(PG.meter,M.meter,g,x,1.14,-2);ws.push(worker(g,i===1?0x3a7bd5:0xd9f23a,i===1?0xffffff:0xf2c200,x,-1.1,PI));}
 const cob=robotArm(g,3.6,-2.2,M.grey,'grip');B(g,1.2,.8,1,M.greyD,3.6,0,-3.2);
 return {h:2.4,anim(ph,k,t){ws.forEach((w,i)=>{w.arms.forEach((a,j)=>a.rotation.x=-1.0+Math.sin(t*3+i+j*2)*.25*k);});cob.yaw.rotation.y=Math.sin(t*.8)*1.2*k+.4;cob.sh.rotation.x=.6+Math.sin(t*1.6)*.2*k;cob.el.rotation.x=1.4;}};};
K.prover=(g)=>{B(g,7.6,3,.1,M.glass,0,0,.8);C(g,1.25,2.3,M.chrome,-2,0,-2.6,32);const bell=DG(g,-2,1.6,-2.6);C(bell,1.12,2,M.steel,0,0,0,32);C(g,.06,5.2,M.dark,-3.3,0,-2.6);C(g,.06,5.2,M.dark,-.7,0,-2.6);B(g,2.8,.15,.2,M.dark,-2,5.2,-2.6);
 for(const x of [-3.3,-.7])mk(G.cyl(.25,.25,.1,16),M.dark,g,x,5.35,-2.6,PI/2,0,0);const cw=DG(g,-3.45,2.5,-2.6);B(cw,.25,.8,.25,M.dark,0,0,0);
 B(g,3.6,.8,1,M.grey,2.2,0,-3);for(let i=0;i<4;i++)mk(PG.meter,M.meter,g,.8+i*.9,1.02,-3);pipeRun(g,[[-.8,1.6,-2.6],[.4,1.6,-3],[4,1.6,-3]],.05,M.steel);
 B(g,1.4,.75,.7,M.white,2.4,0,-.6);mk(G.plane(.6,.38),M.screen[0],g,2.4,1.1,-.8,-.2,0,0);worker(g,0xffffff,0xffffff,2.4,0,PI).g.userData.static=true;
 return {h:5.6,anim(ph,k){const y=1.6-(ph<.5?seg(ph,0,.5):1-seg(ph,.5,1))*1.4*k;bell.position.y=y;cw.position.y=2.5+(1.6-y);}};};
K.rack=(g,st)=>{if(st.def.v==='meters'){for(let r=0;r<2;r++){const x=-2+r*4;B(g,3.2,2.4,.6,M.grey,x,0,-2.4);for(let j=0;j<4;j++)for(let i=0;i<6;i++){mk(G.box(.38,.42,.12),M.white,g,x-1.3+i*.52,.35+j*.52,-2.04);}}
  const leds=[];for(let i=0;i<10;i++){const l=dyn(mk(G.box(.04,.04,.02),M.and.r[1],g,-3.4+i*.75,2.25,-2.08));leds.push(l);}cabinet(g,3.8,-3.4);return {h:2.6,anim(ph,k,t){leds.forEach((l,i)=>l.visible=k&&Math.sin(t*9+i*1.7)>0);}};}
 for(let i=0;i<5;i++){B(g,.25,3.6,.25,M.frame,-3.6+i*1.8,0,-3.6);for(let j=0;j<4;j++)B(g,.12,.12,1.8,M.frame,-3.6+i*1.8,.6+j*.9,-2.8);}
 for(let j=0;j<4;j++)for(let i=0;i<4;i++)CX(g,.17,7.6,[M.scale,M.steel,M.cast][j%3],0,.85+j*.9,-3.3+i*.38,16);B(g,1,1.1,.6,M.dark,3.6,0,-.8);
 const gun=dyn(worker(g,0x2b6fd6,0xffffff,2.4,-.8,PI/2).g);return {h:3.8,anim(ph,k,t){gun.position.x=2.4-Math.sin(t*.3)*3*k;}};};
K.pack=(g)=>{B(g,2.4,1.5,1.5,M.grey,-2.6,0,-2.4);mk(G.box(1.8,.6,1.2),M.glassT,g,-2.6,1.8,-2.4);const tbl=DG(g,1.8,.15,-2.6);C(tbl,1.1,.12,M.dark,0,0,0,24);B(tbl,1.1,.12,1.1,M.wood,0,.12,0);
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)B(tbl,.32,.9,.32,M.card,-.35+i*.35,.24,-.35+j*.35);B(g,.25,3,.25,M.grey,3.1,0,-2.6);const car=DG(g,3.1,.6,-2.6);B(car,.4,.6,.4,M.dark,-.2,0,0);
 return {h:3,anim(ph,k,t,dt){tbl.rotation.y+=dt*k*1.4;car.position.y=.4+Math.abs(Math.sin(t*.4))*1.6*k;}};};
K.blender=(g)=>{for(let i=0;i<4;i++){B(g,.2,3.4,.2,M.frame,-2+(i%2)*4,0,-4+Math.floor(i/2)*3);}B(g,4.4,.2,3.4,M.grate,0,3.4,-2.5);
 for(let i=0;i<3;i++){C(g,.45,1,M.chrome,-1.2+i*1.2,3.6,-2.5,16);mk(G.cyl(.45,.08,.6,16),M.chrome,g,-1.2+i*1.2,3.3,-2.5);}C(g,.6,1.4,M.grey,0,4.6,-2.5,18);C(g,.5,1.4,M.grey,1.6,1,-1.8,18);
 const mix=DG(g,0,2.6,-2.5);B(mix,.8,.05,.1,M.steel,0,0,0);pipeRun(g,[[0,6,-2.5],[0,8.6,-2.5],[-6,8.6,-2.5]],.09,M.steel);pipeRun(g,[[1.6,2.4,-1.8],[1.6,2.4,1.8],[6,2.4,1.8]],.08,M.steel);cabinet(g,-3.4,-1.6);
 return {h:6,anim(ph,k,t,dt){mix.rotation.y+=dt*k*3;}};};
K.extruder=(g)=>{B(g,9,.9,1.4,M.blue,-1,0,0);const bar=CX(g,.22,6,M.steel,0,1.15,0);for(let i=0;i<8;i++)CX(g,.3,.4,M.hotDim,-2.6+i*.72,1.15,0);B(g,1.6,1.4,1.2,M.blue,-4.6,.9,0);B(g,1.8,1.6,1.4,M.green,-6.2,.9,0);
 C(g,.55,1.1,M.chrome,-3.2,1.6,0,18);mk(G.cyl(.55,.12,.6,18),M.chrome,g,-3.2,1.48,0);C(g,.4,.6,M.grey,-3.2,2.7,0,16);CX(g,.5,1.2,M.steel,3.6,1.15,0,24);for(let i=0;i<3;i++)CX(g,.56,.15,M.hotDim,3.2+i*.4,1.15,0,24);
 B(g,1,1.6,.9,M.blue,1,0,-1.6);C(g,.15,1,M.steel,1,1.6,-1.6);CX(g,.1,1.4,M.yellow,1.6,1.6,-1.0);
 cabinet(g,-2,-2.2);cabinet(g,-.8,-2.2);mk(G.plane(.4,.3),M.warn,g,0,1.1,.71);return {h:3.2,anim(){}};};
K.vacuum=(g)=>{B(g,8,1.4,1.4,M.chrome,0,.5,0);for(let i=0;i<5;i++)mk(G.plane(1.1,.6),M.glassT,g,-3.2+i*1.6,1.25,.71);B(g,7.8,.9,1.2,M.water,0,.55,0);B(g,8.1,.12,1.5,M.steel,0,1.9,0);for(let i=0;i<4;i++)B(g,.12,.5,1.4,M.dark,-3.8+i*2.5,0,0);
 B(g,.9,.9,.9,M.blue,-2,0,-1.6);C(g,.3,.9,M.grey,-2,.9,-1.6);pipeRun(g,[[-2,1.6,-1.6],[-2,2.2,-.6],[-2,2.2,0],[-2,1.95,0]],.05,M.steel);cabinet(g,2,-1.6);return {h:2.4,anim(){}};};
K.cooltank=(g)=>{for(const x of [-3.6,3.6]){B(g,6.6,1.3,1.4,M.chrome,x,.5,0);for(let i=0;i<4;i++)mk(G.plane(1.1,.5),M.glassT,g,x-2.4+i*1.6,1.2,.71);B(g,6.7,.1,1.5,M.steel,x,1.8,0);}
 const em=[new Emitter(80,{size:.35,life:.8,spd:.3,up:.2,grav:-.5,color:0xdfe9ee,add:false,alpha:.25,grow:1.5}),new Emitter(80,{size:.35,life:.8,spd:.3,up:.2,grav:-.5,color:0xdfe9ee,add:false,alpha:.25,grow:1.5})];
 B(g,1,1,1,M.blue,0,0,-1.6);pipeRun(g,[[0,1,-1.6],[0,2.2,-1.6],[0,2.2,0]],.05,M.steel);return {h:2.2,anim(ph,k,t,dt){em.forEach((e,i)=>{g.getWorldPosition(wp);e.update(dt,k?25:0,wp.set(wp.x+(i?3.6:-3.6)+rand(-2.5,2.5),1.6,wp.z));});}};};
K.gauge=(g)=>{B(g,1.6,.9,1.4,M.grey,0,0,0);const ring=DG(g,0,1.1,0);mk(G.tor(.42,.06,10,32),M.steel,ring,0,0,0,0,PI/2,0);for(let i=0;i<6;i++)B(ring,.05,.1,.08,M.dark,0,Math.cos(i*TAU/6)*.4,Math.sin(i*TAU/6)*.4);
 B(g,.5,.6,.5,M.dark,1.4,1.4,0);cabinet(g,1.6,-1.4);return {h:2.2,anim(ph,k,t,dt){ring.rotation.x+=dt*k*1.2;}};};
K.hauloff=(g)=>{B(g,4,.7,1.6,M.blue,0,0,0);for(const y of [.35,1.45])B(g,3.4,.25,.5,M.rubber,0,y+.35,0);B(g,4.1,.3,1.7,M.blue,0,2.2,0);for(const x of [-1.9,1.9])B(g,.2,1.6,1.6,M.blue,x,.6,0);
 const tr=[];for(let i=0;i<14;i++){const c=dyn(mk(G.box(.05,.04,.5),M.steel,g,-1.6+i*.24,1.3,0));tr.push(c);}cabinet(g,2.6,-1.2);return {h:2.8,anim(ph,k,t,dt){tr.forEach((c,i)=>{c.position.x=-1.65+((i*.24+t*.35*k)%3.36);});}};};
K.cutter=(g)=>{B(g,2.2,.9,2,M.grey,0,0,0);B(g,2.2,1.8,2,M.grey,0,.9,0);mk(G.plane(1,1),M.glassT,g,0,1.8,1.01);const bl=DG(g,0,1.15,0);B(bl,.06,.7,.06,M.chrome,0,.25,0);
 for(let i=0;i<14;i++){C(g,.06,.6,M.dark,1.6+i*1,0,0);B(g,.12,.12,1.4,M.chrome,1.6+i*1,.6,0);}B(g,14,.15,.2,M.yellow,8.4,.68,-.75);
 const st=grp(g,0,0,4.5);for(let i=0;i<4;i++)B(st,.2,1.6,.2,M.frame,1.8+i*4,0,0);cabinet(g,-1.6,-1.6);return {h:2.8,anim(ph,k,t,dt){bl.rotation.x+=dt*k*(ph<.25?6:0);}};};
K.lab=(g)=>{B(g,4,1,2,M.blue,-1.8,0,-1);B(g,4.1,.12,2.1,M.steel,-1.8,1,-1);for(let i=0;i<6;i++){CX(g,.12,1.6,M.peBlack,-2.8+Math.floor(i/3)*2,1.2,-1.6+(i%3)*.55);}mk(G.box(3.9,.4,1.9),M.water,g,-1.8,.6,-1);
 B(g,2,.9,.8,M.white,2.2,0,-2.4);B(g,.5,.5,.4,M.grey,1.7,.9,-2.4);B(g,.5,.4,.4,M.grey,2.5,.9,-2.4);cabinet(g,3.6,-.4,-PI/2);worker(g,0xffffff,0xffffff,1.8,-1.4,0).g.userData.static=true;return {h:2.2,anim(){}};};
K.pipecut=(g)=>{B(g,7,.7,1.4,M.frame,0,0,-2.2);for(let i=0;i<5;i++)C(g,.08,.3,M.steel,-3+i*1.5,.7,-2.2,8);const pipe=DG(g,0,1.15,-2.2);CX(pipe,.2,6.4,M.scale,0,0,0,22);B(g,.9,1.6,1.4,M.blue,-3.8,0,-2.2);
 const gan=DG(g,0,0,-2.2);B(gan,.3,2.6,.3,M.yellow,0,0,-1.1);B(gan,.3,.3,1.6,M.yellow,0,2.4,-.5);const tc=dyn(mk(G.cyl(.04,.06,.5,8),M.copper,gan,0,1.75,0));const em=new Emitter(120,{size:.05,life:.5,spd:2,up:-1});cabinet(g,3.6,-3.6);
 return {h:3,anim(ph,k,t,dt){pipe.rotation.x+=dt*k*.8;gan.position.x=-1.5+Math.sin(ph*TAU)*1.5;tc.getWorldPosition(wp);em.update(dt,k?100:0,wp.set(wp.x,wp.y-.35,wp.z));}};};
K.fitup=(g)=>{for(const x of [-2.6,0,2.6]){B(g,.5,.8,.8,M.yellow,x,0,-2.2);mk(G.cyl(.12,.12,.4,10),M.rubber,g,x-.15,.9,-2.2,PI/2,0,0);mk(G.cyl(.12,.12,.4,10),M.rubber,g,x+.15,.9,-2.2,PI/2,0,0);}
 mk(PG.spool,M.steel,g,0,1.2,-2.2);const w=worker(g,0x3a3a3a,0x333333,.2,-1.3,PI);B(g,.8,.9,.6,M.blue,-3.4,0,-3.4);pipeRun(g,[[-3.4,1.5,-3.4],[-3.4,2.5,-3.4],[-1.6,2.2,-2.4]],.07,M.grey);const em=new Emitter(60,{size:.05,life:.4,spd:2,up:1.2});
 return {h:2.4,anim(ph,k,t,dt){const on=k&&Math.sin(t*1.7)>.4;w.arms[1].rotation.x=-1.3;g.getWorldPosition(wp);em.update(dt,on?80:0,wp.set(wp.x+.2,1.45,wp.z-2.0));}};};
K.weld=(g)=>{for(const x of [-2.2,2.2]){B(g,.9,.6,1.2,M.blue,x,0,-2.4);for(const z of [-.35,.35])mk(G.cyl(.18,.18,.3,14),M.rubber,g,x,.75,-2.4+z,0,0,PI/2);}
 const sp=DG(g,0,1.1,-2.4);mk(PG.spool,M.steel,sp,0,-.2,0);C(g,.25,4.2,M.yellow,-3.6,0,-3.8,14);B(g,4.4,.4,.4,M.yellow,-1.6,3.8,-3.8);const head=grp(g,0,3.2,-3.6);C(head,.05,1.3,M.dark,0,-1.4,1.2);const tip=grp(g,0,1.45,-2.4);
 for(let i=0;i<7;i++){const c=mk(G.plane(.9,2.4),M.curtain,g,-3+i*1,1.2,-.5);c.castShadow=false;}B(g,1,1.2,.8,M.dark,3.6,0,-3.6);pipeRun(g,[[3.4,1.2,-3.6],[3.4,2.6,-3.6],[1.2,2.6,-2.6]],.08,M.grey);
 const arc=dyn(mk(G.sph(.05,8,6),M.arc,g,0,1.48,-2.25));const L=procLight(g,0,1.8,-1.6,0xbfd8ff,9);const em=new Emitter(160,{size:.05,life:.55,spd:2.6,up:1.6});cabinet(g,3.6,-1.2,-PI/2);
 return {h:4.4,anim(ph,k,t,dt){sp.rotation.x+=dt*k*.35;const on=k&&ph>.05&&ph<.95;arc.visible=on;L.intensity=on?20*(.5+Math.random()):0;arc.getWorldPosition(wp);em.update(dt,on?110:0,wp);}};};
K.xray=(g)=>{const w=6.4,d=5,h=3.2;B(g,w,h,.5,M.wallConc,0,0,-5.2);B(g,.5,h,d,M.wallConc,-w/2,0,-2.95);B(g,.5,h,d,M.wallConc,w/2,0,-2.95);B(g,w-2.4,h,.5,M.wallConc,-1.2,0,-.7);
 const door=DG(g,2.0,0,-.35);B(door,1.8,2.8,.25,M.greyD,0,0,0);mk(G.plane(.5,.45),M.rad,g,-1.4,2.2,-.44);mk(PG.spool,M.steel,g,0,1.2,-3.2);B(g,.5,.9,.5,M.yellow,0,0,-3.2);
 const tube=DG(g,0,2.4,-2.2);B(tube,.4,.4,.7,M.greyD,0,0,0);C(g,.06,2.4,M.dark,-1.4,0,-2.2);B(g,1.4,.08,.08,M.dark,-.7,2.4,-2.2);const bcn=[];for(const x of [-2.9,2.9]){const b=dyn(mk(G.cyl(.12,.12,.2,12),M.and.r[0],g,x,h+.1,-.6));bcn.push(b);}
 B(g,1.4,.8,.7,M.white,4.4,0,-1);mk(G.plane(.55,.35),M.screen[3],g,4.4,1.15,-.64);return {h:3.6,anim(ph,k,t){const exp=k&&ph>.3&&ph<.7;door.position.x=exp?0:1.6;bcn.forEach(b=>b.material=exp&&Math.sin(t*10)>0?M.and.r[1]:M.and.r[0]);tube.position.x=Math.sin(ph*TAU)*.6;}};};
K.cmm=(g)=>{B(g,2.8,.7,2,M.dark,0,0,-2.4);B(g,2.8,.3,2,M.gran,0,.7,-2.4);const br=DG(g,0,1,-2.4);for(const x of [-1.3,1.3])B(br,.2,1.4,.25,M.white,x,0,0);B(br,2.8,.3,.3,M.white,0,1.4,0);const zc=DG(br,0,1.1,0);B(zc,.25,.9,.25,M.white,0,-.4,0);C(zc,.02,.3,M.chrome,0,-.7,0);
 mk(PG.flange,M.chrome,g,0,1,-2.4);B(g,1.2,.75,.7,M.white,2.6,0,-1.2);mk(G.plane(.55,.35),M.screen[0],g,2.6,1.15,-1.5,-.3,0,0);B(g,1,1.2,.9,M.blue,-2.6,0,-3.4);mk(G.box(.8,.6,.6),M.glassT,g,-2.6,1.5,-3.4);
 return {h:2.6,anim(ph,k,t){br.position.z=-2.4+Math.sin(t*.7)*.6*k;zc.position.x=Math.sin(t*1.1)*.9*k;zc.position.y=1.1+Math.abs(Math.sin(t*2.2))*.15*k;}};};
K.laser=(g)=>{B(g,7,1,2.8,M.grey,0,0,-2.4);B(g,7.2,2.1,.1,M.glassT,0,1,-1);B(g,7.2,2.1,.1,M.grey,0,1,-3.8);B(g,.1,2.1,2.8,M.grey,-3.6,1,-2.4);B(g,.1,2.1,2.8,M.grey,3.6,1,-2.4);B(g,7.2,.1,2.9,M.grey,0,3.1,-2.4);
 const gan=DG(g,0,1.9,-2.4);B(gan,.3,.3,2.7,M.blue,0,0,0);const hd=DG(gan,0,-.3,0);B(hd,.2,.5,.2,M.dark,0,0,0);const dot=dyn(mk(G.sph(.04,8,6),M.laserDot,hd,0,-.35,0));B(g,6.6,.04,2.4,M.steel,0,1.02,-2.4);B(g,1.4,1.8,1.2,M.blue,4.6,0,-3.2);cabinet(g,-4.4,-1.2,PI/2);
 const em=new Emitter(80,{size:.04,life:.3,spd:1.5,up:-1});return {h:3.4,anim(ph,k,t,dt){gan.position.x=Math.sin(t*.9)*2.8*k;hd.position.z=Math.sin(t*2.3)*1*k;dot.visible=!!k;dot.getWorldPosition(wp);em.update(dt,k?80:0,wp);}};};
K.brake=(g)=>{for(const x of [-2,2])B(g,.4,3.2,1.6,M.blue,x,0,-2.6);B(g,4.4,.4,.5,M.blue,0,.6,-2.2);B(g,3.6,.6,.2,M.dark,0,1,-2.2);const ram=DG(g,0,2.4,-2.2);B(ram,4.4,.9,.5,M.blue,0,0,0);B(ram,3.6,.25,.1,M.chrome,0,-.25,0);
 const sh=DG(g,0,1.62,-1.6);B(sh,1.6,.02,1.2,M.chrome,0,0,.6);for(const x of [-2.2,2.2])B(g,.08,2,.08,M.yellow,x,0,-1.4);cabinet(g,3.2,-3.6);
 return {h:3.4,anim(ph,k){const d=ph<.4?seg(ph,.1,.4):ph<.55?1:1-seg(ph,.55,.8);ram.position.y=2.4-d*.75;sh.rotation.x=-d*.6*k;}};};
K.am=(g)=>{for(let i=0;i<2;i++){const x=-1.6+i*3.2;B(g,2.2,2.3,1.6,M.white,x,0,-2.6);mk(G.plane(1,.8),M.glassT,g,x,1.5,-1.79);mk(G.plane(.8,.6),M.black,g,x,1.5,-1.82);B(g,2.2,.2,1.6,M.navy,x,2.3,-2.6);}
 const dots=[0,1].map(i=>dyn(mk(G.sph(.03,8,6),M.laserDot,g,-1.6+i*3.2,1.4,-2.2)));for(let i=0;i<6;i++)C(g,.11,1.5,M.green,3.6,0,-3.6+i*.28,12);B(g,1.2,1.6,1,M.grey,-3.8,0,-3);mk(G.plane(.35,.3),M.warn,g,-3.8,1.3,-2.49);
 return {h:2.8,anim(ph,k,t){dots.forEach((d,i)=>{d.visible=!!k;d.position.x=-1.6+i*3.2+Math.sin(t*7+i)*.3;d.position.z=-2.2+Math.cos(t*5.3+i)*.1;});}};};
K.tensile=(g)=>{B(g,1.4,.9,.9,M.blue,0,0,-2.4);for(const x of [-.5,.5])C(g,.07,2.8,M.chrome,x,.9,-2.4,12);B(g,1.4,.35,.6,M.blue,0,3.7,-2.4);const ch=DG(g,0,2.2,-2.4);B(ch,1.3,.3,.5,M.blue,0,0,0);C(g,.03,.5,M.steel,0,1.4,-2.4);
 B(g,1.4,.75,.7,M.white,2,0,-2);mk(G.plane(.55,.35),M.screen[1],g,2,1.15,-2.3,-.3,0,0);return {h:4,anim(ph,k){ch.position.y=2.2+seg(ph,.1,.9)*.25*k;}};};
K.charpy=(g)=>{B(g,1.6,.6,1,M.blue,0,0,-2.4);for(const x of [-.6,.6])B(g,.15,2.2,.3,M.blue,x,.6,-2.4);const pen=DG(g,0,2.6,-2.4);B(pen,.05,1.6,.05,M.steel,0,-.8,0);B(pen,.4,.3,.15,M.steel,0,-1.7,0);mk(G.box(1.8,2.6,1.2),M.guard,g,0,1.3,-2.4);B(g,.6,.8,.6,M.white,1.8,0,-2.4);
 return {h:3,anim(ph,k){pen.rotation.z=(ph<.5?-2.2:-2.2+Math.sin(seg(ph,.5,.75)*PI)*2.2+seg(ph,.75,1)*0)*1;if(ph>.75)pen.rotation.z=-2.2*seg(ph,.75,1);}};};
K.oes=(g)=>{B(g,1.6,1,.9,M.white,0,0,-2.4);B(g,1.6,.4,.9,M.grey,0,1,-2.4);B(g,.3,.3,.3,M.dark,-.4,1.4,-2.3);C(g,.12,1.4,M.green,1.2,0,-2.8,12);B(g,1.2,.9,.8,M.grey,-1.6,0,-2.4);mk(G.plane(.5,.3),M.screen[2],g,.4,1.6,-2.2,-.4,0,0);
 const sp=dyn(mk(G.sph(.03,8,6),M.arc,g,-.4,1.38,-2.15));return {h:2,anim(ph,k,t){sp.visible=k&&Math.sin(t*20)>.3&&ph<.6;}};};
K.hardlab=(g)=>{B(g,3,.9,.8,M.white,0,0,-2.4);B(g,.5,1,.5,M.blue,-.8,.9,-2.4);B(g,.6,.4,.3,M.blue,-.8,1.7,-2.2);mk(G.box(1.2,.5,.6),M.gran,g,.7,.9,-2.4);const ind=DG(g,-.8,1.55,-2.25);C(ind,.02,.15,M.chrome,0,0,0);return {h:2,anim(ph,k){ind.position.y=1.55-Math.sin(ph*PI)*.08*k;}};};
K.control=(g)=>{for(let i=0;i<4;i++){const c=grp(g,-4.5+i*3,0,-1,0);B(c,2.6,.75,.9,M.dark,0,0,0);for(let j=0;j<3;j++)mk(G.plane(.7,.42),M.screen[(i+j)%4],c,-.8+j*.8,1.05,-.25,-.25,0,0);
  worker(c,0xffffff,0xffffff,0,.7,PI).g.userData.static=true;}
 const vw=mk(G.plane(14,3.6),new THREE.MeshBasicMaterial({color:0x0a0e12}),g,0,2.6,-4.2);(WS.vws=WS.vws||[]).push(vw);WS.vw=vw;return {h:4,anim(){}};};

// ---------- hall ----------
function hall(p){if(p.bld&&BLD[p.bld])return BLD[p.bld](p);const [cx,cz]=p.pos,[L,Wd]=p.size;const Hh=p.lab?4.5:11,ridge=p.lab?0:2;const g=grp(scene,cx,p.y||0,cz);const _st=(POL&&!p.lab&&POL.style(p))||{clad:M.clad,roof:M.roof};const cladM=_st.clad,roofM=_st.roof;
 const _holes=(p.stairs||[]).filter(t=>t.hole).map(t=>t.hole);const slab=(w,d,mat,y)=>{if(!_holes.length){const f=FLAT(g,w,d,mat,0,y,0,6);f.receiveShadow=true;return f;}WS.fl=WS.fl||[];let rs=[[-w/2,-d/2,w/2,d/2]];for(const h of _holes){const nx=[];for(const r of rs){if(h[2]<=r[0]||h[0]>=r[2]||h[3]<=r[1]||h[1]>=r[3]){nx.push(r);continue;}if(h[0]>r[0])nx.push([r[0],r[1],h[0],r[3]]);if(h[2]<r[2])nx.push([h[2],r[1],r[2],r[3]]);const a=Math.max(r[0],h[0]),b=Math.min(r[2],h[2]);if(h[1]>r[1])nx.push([a,r[1],b,h[1]]);if(h[3]<r[3])nx.push([a,h[3],b,r[3]]);}rs=nx;}let f0=null;for(const r of rs){const f=dyn(FLAT(g,r[2]-r[0],r[3]-r[1],mat,(r[0]+r[2])/2,y,(r[1]+r[3])/2,6));f.receiveShadow=true;WS.fl.push(f);f0=f0||f;}return f0;};const floor=slab(L,Wd,M.epoxy,.06);const apron=slab(L+10,Wd+10,M.concrete,.035);
 if(!p.lab){
  // floor markings
  for(const z of [5.2,9.4,-6.2,-10.4]){FLAT(g,L-2,.12,M.lineY,0,.095,z);}FLAT(g,L-2,4.0,M.walk,0,.08,7.3);for(let i=-5;i<=5;i++)FLAT(g,.5,3.4,M.lineW,i*7.5,.095,7.3);
  // frames
  const sg=[];const sx=L/2;const nF=Math.round(L/7);for(let i=0;i<=nF;i++){const x=-sx+i*L/nF;for(const s of [-1,1]){const z=s*Wd/2;sg.push(xform(G.box(.4,Hh,.04),x,Hh/2,z+s*.18),xform(G.box(.4,Hh,.04),x,Hh/2,z-s*.18),xform(G.box(.03,Hh,.34),x,Hh/2,z));
   const rl=Math.hypot(Wd/2,ridge);const ang=Math.atan2(ridge,Wd/2);sg.push(xform(G.box(.3,.7,rl),x,Hh+ridge/2-.1,s*Wd/4,s*ang,0,0));sg.push(xform(G.box(.3,.35,.5),x,8.3,z-s*.5));}}
  for(let j=0;j<5;j++){const zz=-Wd/2+(Wd/2)*(j/4);for(const s of [1,-1]){const z=s*zz;const y=Hh+ridge*(1-Math.abs(z)/(Wd/2));sg.push(xform(G.box(L,.18,.1),0,y+.35,z));}}
  for(const s of [-1,1])sg.push(xform(G.box(L,.6,.35),0,8.1,s*(Wd/2-.5)));
  const fr=mk(mergeGeometries(sg),M.frame,g);
  // walls
  const back=mk(G.plane(L,Hh,1.2),cladM,g,0,Hh/2,-Wd/2-.25);back.receiveShadow=true;
  for(const s of [-1,1]){const x=s*(L/2+.25);const ry=s*PI/2;const side=(Wd/2-3.2);mk(G.plane(side,Hh,1.2),cladM,g,x,Hh/2,-3.2-side/2,0,ry,0);mk(G.plane(side,Hh,1.2),cladM,g,x,Hh/2,3.2+side/2,0,ry,0);mk(G.plane(6.4,Hh-6.5,1.2),cladM,g,x,6.5+(Hh-6.5)/2,0,0,ry,0);
   const sh=new THREE.Shape();sh.moveTo(-Wd/2,0);sh.lineTo(Wd/2,0);sh.lineTo(0,ridge);sh.lineTo(-Wd/2,0);mk(new THREE.ShapeGeometry(sh),cladM,g,x,Hh,0,0,ry,0);B(g,.4,.8,7,M.greyD,x-s*.2,6.5,0);
   const sign=mk(G.plane(9,1.5),new THREE.MeshStandardMaterial({map:tex(signCanvas(p.code+' · '+p.name.toUpperCase(),'',' #1b2a38'.trim(),'#ffffff',1024,170)),roughness:.6}),g,x+s*.05,Hh-1.6,-8,0,ry,0);
   mk(G.plane(.5,.5),M.exit,g,x-s*.05,3.3,4.2,0,-ry,0);}
  // front wall: low (cutaway) and full
  const low=grp(g,0,0,Wd/2+.25);B(low,L/2-2.5,1.1,.3,M.wallConc,-(L/4+1.25),0,0);B(low,L/2-2.5,1.1,.3,M.wallConc,L/4+1.25,0,0);
  const sign=mk(G.plane(18,1.6),new THREE.MeshStandardMaterial({map:tex(signCanvas(p.code+'  '+p.name.toUpperCase(),p.products.split(',')[0],'#11181e','#ffcf1f',1280,140)),roughness:.6}),low,-L/4,1.5,.2);sign.castShadow=false;
  const full=dyn(grp(g,0,0,Wd/2+.25));mk(G.plane(L/2-2.5,Hh,1.2),cladM,full,-(L/4+1.25),Hh/2,0);mk(G.plane(L/2-2.5,Hh,1.2),cladM,full,L/4+1.25,Hh/2,0);mk(G.plane(5,Hh-3,1.2),cladM,full,0,3+(Hh-3)/2,0);mk(G.plane(L-6,1.4),M.glass,full,0,4,.05);full.visible=!SIM.cutaway;WS.fronts.push(full);
  // roof
  const roof=dyn(grp(g,0,0,0));const rl=Math.hypot(Wd/2,ridge),ang=Math.atan2(ridge,Wd/2);for(const s of [-1,1]){mk(G.plane(L+1,rl+.6,1.2),roofM,roof,0,Hh+ridge/2+.48,s*Wd/4,-PI/2+s*ang,0,0);}
  for(const s of [-1,1])for(let i=0;i<5;i++){const sk=mk(G.plane(3,rl*.6),M.skylight,roof,-L/2+8+i*17,Hh+ridge/2+.52,s*Wd/4,-PI/2+s*ang,0,0);sk.castShadow=false;}
  for(let i=0;i<6;i++)C(roof,.5,.8,M.greyD,-L/2+7+i*14,Hh+ridge+.3,0);roof.visible=!SIM.cutaway;WS.roofs.push(roof);
  // gutters / downpipes / sprinkler / services
  for(const s of [-1,1]){B(g,L+.6,.25,.3,M.greyD,0,Hh-.1,s*(Wd/2+.4));for(let i=0;i<4;i++)C(g,.08,Hh,M.greyD,-L/2+6+i*24,0,s*(Wd/2+.5),8);}
  for(const z of [-6,6])CX(g,.08,L-2,M.red,0,Hh-.6,z,10);CX(g,.06,L-2,M.blue,0,6.6,-Wd/2+.6,10);B(g,L-2,.08,.6,M.steel,0,7.2,-Wd/2+.6);
  // crane
  const cr=DG(g,0,8.45,0);for(const z of [-.5,.5])B(cr,.4,.7,Wd-1.4,M.yellow,z,0,0);for(const s of [-1,1])B(cr,1.6,.5,.6,M.yellow,0,-.1,s*(Wd/2-.9));const tro=DG(cr,0,.7,0);B(tro,1.6,.6,1.4,M.yellow,0,0,0);CX(tro,.25,1.1,M.dark,0,.6,0);
  const hk=DG(tro,0,0,0);const cab=mk(G.cyl(.015,.015,1,4),M.dark,hk,0,-.5,0);B(hk,.35,.4,.25,M.yellow,0,-1.2,0);mk(G.plane(1.6,.4),new THREE.MeshStandardMaterial({map:tex(signCanvas('SWL 20 t','',' #e8b10e'.trim(),'#111',512,128))}),cr,.62,.25,0,0,PI/2,0);
  WS.cranes.push({cr,tro,hk,cab,L,Wd,ph:Math.random()*10});
  // lamp positions
  for(let i=0;i<12;i++)for(const z of [-7,7])WS.lampPos.push([cx-L/2+3.5+i*7,Hh-1.1,cz+z]);
  const hl=new THREE.PointLight(0xfff0d8,0,80,1.1);hl.position.set(cx,Hh-2,cz+2);scene.add(hl);WS.lights.hall.push(hl);
  // racks, pallets, extinguishers, benches along back aisle
  for(let i=0;i<5;i++){const x=-34+i*17;const r=grp(g,x,0,-14.2);for(const xx of [-2.4,2.4])for(const zz of [-.5,.5])B(r,.1,4.2,.1,M.blue,xx,0,zz);for(let j=0;j<3;j++){B(r,4.9,.12,1.1,M.orange,0,1.2+j*1.4,0);if(Math.random()<.85)B(r,1.1,.9,1,[M.card,M.wood,M.grey][j],-1.4+Math.random()*2.6,1.32+j*1.4,0);}}
  for(let i=0;i<8;i++){C(g,.12,.55,M.red,-38+i*11,.6,-16.6,10);}
  for(let i=0;i<3;i++){B(g,1.2,.15,1.2,M.wood,-30+i*30,0,13.8);B(g,1,.8,.9,M.card,-30+i*30,.15,13.8);}
 }else{ // QA / control building
  const Hb=9;const back=B(g,L,Hb,.3,M.wallConc,0,0,-Wd/2);for(const s of [-1,1])B(g,.3,Hb,Wd,M.wallConc,s*L/2,0,0);B(g,L,.35,Wd,M.wallConc,0,4.3,0);const rf=dyn(B(g,L+.4,.4,Wd+.4,M.wallConc,0,Hb,0));rf.visible=!SIM.cutaway;WS.roofs.push(rf);
  FLAT(g,L-.6,Wd-.6,M.epoxy,0,4.67,0,6);mk(G.plane(L,Hb,0),M.glass,g,0,Hb/2,Wd/2);for(let i=0;i<=11;i++)B(g,.08,Hb,.12,M.dark,-L/2+i*L/11,0,Wd/2);B(g,L,.15,.2,M.dark,0,4.4,Wd/2);
  for(let i=0;i<4;i++)C(g,1,.7,M.grey,-15+i*10,Hb+.4,-3,16);mk(G.plane(18,1.6),new THREE.MeshStandardMaterial({map:tex(signCanvas('QA LABORATORY & CENTRAL CONTROL','ISO/IEC 17025 · ISA-18.2 · ISA-101','#11181e','#ffcf1f',1280,140))}),g,0,Hb+1.2,Wd/2+.25).castShadow=false;
  for(let i=0;i<4;i++)for(const z of [-5,5])WS.lampPos.push([cx-15+i*10,4,cz+z]);const hl=new THREE.PointLight(0xfff0d8,0,40,1.1);hl.position.set(cx,7.5,cz);scene.add(hl);WS.lights.hall.push(hl);
  B(g,3,1.1,1,M.white,-17,0,6);B(g,3,1.1,1,M.white,17,0,6);
 }
 // labels
 const el=document.createElement('div');el.className='lbl';el.style.setProperty('--c',p.color);el.innerHTML=`<span class="dot"></span><b>${p.code}</b>${p.short}<small></small>`;el.addEventListener('click',e=>{e.stopPropagation();SIM.selectPlant(p.id);});
 const lb=new CSS2DObject(el);lb.position.set(cx,(p.lab?11:15.5)+(p.y||0),cz);scene.add(lb);lb.visible=false;WS.plants[p.id]={g,cx,cz,y:p.y||0,L,Wd,lb,el,lab:!!p.lab};
 // walls collision AABBs (gaps at end doors and front centre)
 if(!p.lab){WS.aabb.push([cx-L/2,cz-Wd/2-.5,cx+L/2,cz-Wd/2+.1],[cx-L/2,cz+Wd/2,cx-2.5,cz+Wd/2+.6],[cx+2.5,cz+Wd/2,cx+L/2,cz+Wd/2+.6]);for(const s of [-1,1]){const x=cx+s*L/2;WS.aabb.push([x-.4,cz-Wd/2,x+.4,cz-3.2],[x-.4,cz+3.2,x+.4,cz+Wd/2]);}}
 else WS.aabb.push([cx-L/2,cz-Wd/2-.3,cx+L/2,cz-Wd/2+.3],[cx-L/2-.3,cz-Wd/2,cx-L/2+.3,cz+Wd/2],[cx+L/2-.3,cz-Wd/2,cx+L/2+.3,cz+Wd/2],[cx-L/2,cz+Wd/2-.2,cx-2,cz+Wd/2+.2],[cx+2,cz+Wd/2-.2,cx+L/2,cz+Wd/2+.2]);
 if(p.levels)try{buildLevels(p,g,cx,cz,Hh,ridge);}catch(e){console.warn('levels',p.id,e);}
 return g;}

// ---------- multi-level plants: basement, mezzanine, roof deck, stairs (see p.levels / p.stairs in mp-data.js) ----------
function buildLevels(p,g,cx,cz,Hh,ridge){
 const LV=p.levels||[],ST_=p.stairs||[];const bsm=LV.find(l=>l.y<0);const holes=ST_.filter(t=>t.hole).map(t=>t.hole);
 LV.forEach(l=>(l.rects||[]).forEach(r=>WS.LVR.push({y:l.y,x0:cx+r[0],z0:cz+r[1],x1:cx+r[2],z1:cz+r[3],pid:p.id,id:l.id,n:l.n})));
 const sign=(par,t1,t2,x,y,z,ry,w=2.6,h=.62)=>{const m=mk(G.plane(w,h),new THREE.MeshStandardMaterial({map:tex(signCanvas(t1,t2||'','#12395f','#ffffff',512,Math.round(512*h/w)))}),par,x,y,z,0,ry||0,0);m.castShadow=false;return m;};
 const rail=(x0,z0,x1,z1,y,h=1.05)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/1.8));const ang=Math.atan2(-(z1-z0),x1-x0);for(let i=0;i<=n;i++)B(g,.06,h,.06,M.yellow,x0+(x1-x0)*i/n,y,z0+(z1-z0)*i/n);for(const hh of [h,h*.5])mk(G.box(L,.05,.05),M.yellow,g,(x0+x1)/2,y+hh,(z0+z1)/2,0,ang,0);mk(G.box(L,.12,.03),M.dark,g,(x0+x1)/2,y+.06,(z0+z1)/2,0,ang,0);};
 const deck=(r,y,mat)=>{const w=r[2]-r[0],d=r[3]-r[1],x=(r[0]+r[2])/2,z=(r[1]+r[3])/2;const t=FLAT(g,w,d,mat||M.grate,x,y+.02,z,6);t.receiveShadow=true;const u=mk(G.plane(w,d),M.dark,g,x,y-.28,z,PI/2,0,0);u.castShadow=false;B(g,w,.28,.25,M.frame,x,y-.3,r[1]);B(g,w,.28,.25,M.frame,x,y-.3,r[3]);B(g,.25,.28,d,M.frame,r[0],y-.3,z);B(g,.25,.28,d,M.frame,r[2],y-.3,z);};
 const aabb=(x0,z0,x1,z1,y)=>WS.aabb.push(y===undefined?[cx+x0,cz+z0,cx+x1,cz+z1]:[cx+x0,cz+z0,cx+x1,cz+z1,y]);
 // ----- stairs: treads, stringers, handrails, side barriers
 ST_.forEach(t=>{const len=t.x1-t.x0,dy=t.yb-t.ya,N=Math.max(6,Math.round(Math.abs(dy)/.18)),zc=(t.z0+t.z1)/2,w=t.z1-t.z0;WS.RAMPS.push({a:t.a,x0:cx+t.x0,x1:cx+t.x1,z0:cz+t.z0,z1:cz+t.z1,ya:t.ya,yb:t.yb,pid:p.id});
  for(let i=0;i<N;i++){const x=t.x0+len*(i+.5)/N,y=t.ya+dy*(i+1)/N;B(g,len/N+.02,.05,w,M.grate,x,y-.05,zc);}
  const ang=Math.atan2(dy,len),Ls=Math.hypot(len,dy);for(const z of [t.z0,t.z1])mk(G.box(Ls,.28,.06),M.frame,g,(t.x0+t.x1)/2,(t.ya+t.yb)/2-.16,z,0,0,ang);
  for(const z of [t.z0-.1,t.z1+.1]){for(const hh of [1.0,.5])mk(G.box(Ls,.04,.04),M.yellow,g,(t.x0+t.x1)/2,(t.ya+t.yb)/2+hh,z,0,0,ang);for(let i=0;i<=Math.round(len/1.5);i++){const x=t.x0+len*i/Math.round(len/1.5);B(g,.05,1.0,.05,M.yellow,x,t.ya+dy*(x-t.x0)/len,z);}}
  const a0=t.x0+len*.12,a1=t.x1-len*.12;aabb(a0,t.z0-.18,a1,t.z0-.12);aabb(a0,t.z1+.12,a1,t.z1+.18);
  if(t.hole){const h=t.hole;rail(h[0],h[1],h[2],h[1],0);rail(h[0],h[3],h[2],h[3],0);rail(h[0],h[1],h[0],h[3],0);aabb(h[0]-.05,h[1],h[0]+.05,h[3],0);aabb(h[0],h[1]-.05,h[2],h[1]+.05);aabb(h[0],h[3]-.05,h[2],h[3]+.05);}
 });
 // ----- basement
 if(bsm){const y=bsm.y,X0=-40,X1=40,Z0=-15,Z1=15;
  const f=FLAT(g,X1-X0,Z1-Z0,M.concrete,0,y+.03,0,6);f.receiveShadow=true;
  for(const z of [Z0,Z1])B(g,X1-X0+.8,-y,.4,M.wallConc,0,y,z+(z<0?-.2:.2));for(const x of [X0,X1])B(g,.4,-y,Z1-Z0,M.wallConc,x+(x<0?-.2:.2),y,0);
  // ceiling underside with the stair opening
  {let rs=[[X0,Z0,X1,Z1]];for(const h of holes){const nx=[];for(const r of rs){if(h[2]<=r[0]||h[0]>=r[2]||h[3]<=r[1]||h[1]>=r[3]){nx.push(r);continue;}if(h[0]>r[0])nx.push([r[0],r[1],h[0],r[3]]);if(h[2]<r[2])nx.push([h[2],r[1],r[2],r[3]]);const a=Math.max(r[0],h[0]),b=Math.min(r[2],h[2]);if(h[1]>r[1])nx.push([a,r[1],b,h[1]]);if(h[3]<r[3])nx.push([a,h[3],b,r[3]]);}rs=nx;}for(const r of rs){const c=mk(G.plane(r[2]-r[0],r[3]-r[1]),M.concrete,g,(r[0]+r[2])/2,-.02,(r[1]+r[3])/2,PI/2,0,0);c.castShadow=false;}}
  for(const x of [-35,-20,0,20,35])for(const z of [-11.5,11.5]){B(g,.55,-y,.55,M.concrete,x,y,z);aabb(x-.3,z-.3,x+.3,z+.3,y);}
  for(let x=-34;x<=34;x+=8)for(const z of [-9,0,9]){if(holes.some(hh=>x>hh[0]-3&&x<hh[2]+3&&Math.abs(z-(hh[1]+hh[3])/2)<2.5))continue;B(g,3,.1,.3,M.lamp,x,-.45,z);}
  FLAT(g,50,.14,M.lineY,-8,y+.05,-8.5);for(const [x,z,w,d] of [[-28,-4,10,10],[-12,5,10,8],[10,5,10,8]])for(const s of [-1,1]){FLAT(g,w,.12,M.lineY,x,y+.05,z+s*d/2);FLAT(g,.12,d,M.lineY,x+s*w/2,y+.05,z);}
  pipeRun(g,[[-12,-1.1,5],[-12,-1.1,-13],[-30,-1.1,-13],[-30,-1.1,-6]],.1,M.blue);pipeRun(g,[[10,-1.4,5],[10,-1.4,-13],[24,-1.4,-13],[24,-1.4,-12.2]],.1,M.steel);
  // radiography bunker around V18: thick concrete, interlocked door on the west face, warning lamp
  {const bx0=22.6,bx1=33.4,bz0=-6.2,bz1=2.2,bh=4.3;B(g,bx1-bx0,.5,.6,M.wallConc,(bx0+bx1)/2,y+bh-.5+.0,bz0);for(const z of [bz0,bz1])B(g,bx1-bx0,bh,.6,M.wallConc,(bx0+bx1)/2,y,z);B(g,.6,bh,bz1-bz0,M.wallConc,bx1,y,(bz0+bz1)/2);B(g,.6,bh,2.6,M.wallConc,bx0,y,bz0+1.3);B(g,.6,bh,2.2,M.wallConc,bx0,y,bz1-1.1);B(g,.6,1.2,2.8,M.wallConc,bx0,y+3.1,-1.9+0);B(g,bx1-bx0+.6,.4,bz1-bz0+.6,M.wallConc,(bx0+bx1)/2,y+bh,(bz0+bz1)/2);
   aabb(bx0-.3,bz0-.3,bx1+.3,bz0+.3,y);aabb(bx0-.3,bz1-.3,bx1+.3,bz1+.3,y);aabb(bx1-.3,bz0,bx1+.3,bz1,y);aabb(bx0-.3,bz0,bx0+.3,bz0+2.6,y);aabb(bx0-.3,bz1-2.2,bx0+.3,bz1,y);
   const lamp=new THREE.MeshStandardMaterial({color:0x330000,emissive:0xff2a1a,emissiveIntensity:1.6});mk(G.cyl(.16,.16,.2,12),lamp,g,bx0-.45,y+3.0,-.6);sign(g,'RADIATION','X-RAY ON WHEN LIT',bx0-.34,y+2.2,-.6,-PI/2,1.5,.45);}
  sign(g,'B1 BASEMENT','Pits · pumps · RT bunker',33.4,-1.4,-9.6,0);sign(g,'WAY OUT','Stair to ground floor',23,y+2.4,-9.6,0,2,.5);
 }
 // ----- mezzanine and roof deck
 for(const l of LV){if(l.y<=0||!l.rects)continue;
  l.rects.forEach(r=>deck(r,l.y,l.y>10?M.grate:M.epoxy));
  if(l.id==='L2'){const r=l.rects[0];for(let x=-36;x<=r[2];x+=9)B(g,.4,l.y-.3,.4,M.frame,x,0,-9.4);rail(-39,-9.2,r[2],-9.2,l.y);rail(r[0],-16.3,r[2],-16.3,l.y);rail(r[2],-16.3,r[2],-9.2,l.y);rail(r[0],-16.3,r[0],-9.2,l.y);
   sign(g,'L2 MEZZANINE','Control · lab · metrology',-25,l.y+2.3,-16.7,0);sign(g,'L2','Control · lab · tool crib',-30.2,3.2,-9.7,PI,2.2,.5);
   for(let x=-34;x<=14;x+=12)B(g,3,.1,.3,M.lamp,x,l.y+3.4,-12.5);}
  if(l.id==='L3'){const roofY=z=>Hh+.5+ridge*(1-Math.abs(z)/(p.size[1]/2));
   for(const r of l.rects.slice(1)){for(let x=r[0]+1;x<=r[2];x+=6)for(const z of (r[3]-r[1]>10?[r[1]+.6,r[3]-.6]:[r[1]+(r[3]-r[1])/2]))if(z>-17&&z<17){const y0=roofY(z);B(g,.22,l.y-.3-y0,.22,M.frame,x,y0,z);}}
   for(const x of [-16.5,-12.5])for(const z of [-19.3]){B(g,.3,l.y-.3,.3,M.frame,x,0,z);}
   const R=l.rects;rail(R[2][0],R[2][1],R[2][2],R[2][1],l.y);rail(R[2][0],R[2][3],R[2][2],R[2][3],l.y);rail(R[2][0],R[2][1],R[2][0],R[2][3],l.y);rail(R[2][2],R[2][1],R[2][2],R[2][3],l.y);
   rail(-14,-19.8,-14,-10,l.y);rail(-12,-19.8,-12,-10,l.y);rail(-14,-19.8,-12,-19.8,l.y);
   sign(g,'L3 ROOF DECK','Fall-arrest area · no loose items',-30,l.y+2.2,-10.6,0,3,.6);}
 }
 // ----- safety equipment on the new levels: fire extinguisher + eyewash / shower at each pit, lab and deck
 const FE=new THREE.MeshStandardMaterial({color:0xc4161c,roughness:.5,metalness:.3}),GR=new THREE.MeshStandardMaterial({color:0x1f9d55,roughness:.6}),YW=new THREE.MeshStandardMaterial({color:0xffd21f,roughness:.6});
 const safe=(x,z,y,ry)=>{const s=grp(g,x,y,z,ry||0);B(s,.08,1.5,.08,M.steel,0,0,0);mk(G.cyl(.1,.1,.5,14),FE,s,.18,.62,.02);mk(G.cyl(.03,.03,.1,8),M.dark,s,.18,.92,.02);B(s,.5,.04,.04,FE,.0,1.45,0);mk(G.plane(.4,.3),new THREE.MeshBasicMaterial({color:0xc4161c}),s,.18,1.3,.07).castShadow=false;
  const ew=grp(s,-.7,0,0);B(ew,.1,1.1,.1,M.steel,0,0,0);mk(G.cyl(.22,.18,.12,16),M.steel,ew,0,1.0,.1);mk(G.cyl(.03,.03,.3,8),GR,ew,0,1.2,.1);B(ew,.5,.3,.04,GR,0,1.35,-.02);B(ew,.5,.04,.04,YW,0,1.62,-.02);};
 if(bsm){safe(-34,-14.2,bsm.y,0);safe(18,-14.2,bsm.y,0);safe(-4,14.2,bsm.y,PI);}
 for(const l of LV){if(l.id==='L2'){safe(-20,-16.2,l.y,0);safe(12,-16.2,l.y,0);}if(l.id==='L3')safe(-9.2,-6.5,l.y,-PI/2);}
 // ----- level signs at the stair entries on the ground floor
 const s2=ST_.find(t=>t.id==='S-L2'),s3=ST_.find(t=>t.id==='S-L3');if(s2)sign(g,'STAIR TO L2','Mezzanine',s2.x1+1.4,2.2,-9.9,0,1.8,.46);if(s3)sign(g,'STAIR TO ROOF','Authorised staff only',s3.x0+1.2,2.2,-20.1,PI,2.2,.46);
}

// ---------- wear and grime: oil / water / scale stains, forklift scuffs and rust streaks, placed from the plant's own stations ----------
let _GR=null;function grimeKit(){if(_GR)return _GR;const mkTex=(draw,w=128,h=128)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);return t;};
 const blot=mkTex((k,w,h)=>{k.fillStyle='#000';k.fillRect(0,0,w,h);for(let i=0;i<26;i++){const a=Math.random()*6.28,r=Math.random()*w*.2,x=w/2+Math.cos(a)*r,y=h/2+Math.sin(a)*r,rad=w*(.1+Math.random()*.22);const g=k.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');k.fillStyle=g;k.beginPath();k.arc(x,y,rad,0,6.28);k.fill();}});
 const streak=mkTex((k,w,h)=>{k.fillStyle='#000';k.fillRect(0,0,w,h);for(let i=0;i<7;i++){const x=w*(.15+Math.random()*.7),ww=3+Math.random()*7;const g=k.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(255,255,255,0)');k.fillStyle=g;k.fillRect(x,0,ww,h*(.5+Math.random()*.5));}},64,128);
 const scuff=mkTex((k,w,h)=>{k.fillStyle='#000';k.fillRect(0,0,w,h);for(let i=0;i<5;i++){const y=h*(.25+Math.random()*.5);const g=k.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');k.fillStyle=g;k.fillRect(0,y,w,2+Math.random()*3);}},256,32);
 const mat=(map,col,op)=>new THREE.MeshStandardMaterial({color:col,alphaMap:map,transparent:true,opacity:op,roughness:.35,metalness:.1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 _GR={blot,streak,scuff,mat};return _GR;}
function grimePlant(p){const P=WS.plants[p.id];if(!P||!P.g)return;const K_=grimeKit();let seed=0;for(const c of p.id)seed=(seed*31+c.charCodeAt(0))>>>0;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const stains=[],scuffs=[],streaks=[];const kindCol=k=>/pump|cool|tank|vat|quench|mixer|filter/.test(k)?[0x24384a,0x2c4258]:/melt|furnace|eaf|ladle|forge|press/.test(k)?[0x2a1a10,0x1a1008]:/blast|sand|grinder|saw/.test(k)?[0x8a7650,0x6d5d3d]:[0x1b1712,0x241d16];
 const ly=l=>(l&&l.y!==undefined?l.y:0);
 for(const s of p.stations){const w=WS.st[s.id];if(!w)continue;const e=w.g.matrixWorld.elements,y=((s.at&&s.at[2])||0)+(WS.plants[p.id].y||0)+.1;const cols=kindCol(s.k),n=2+Math.floor(rnd()*3);for(let i=0;i<n;i++)stains.push([e[12]+(rnd()-.5)*(s.fw||6)*.9,y,e[14]+(rnd()-.5)*(s.fd||5)*.9,.8+rnd()*2.4,rnd()*6.28,cols[i%2]]);}
 const L=p.size[0],Wd=p.size[1],cx=p.pos[0],cz=p.pos[1];const levels=p.levels||[{id:'L1',y:0}];
 for(const lv of levels){const rects=lv.rects&&lv.rects.length?lv.rects:(lv.y===0?[[-L/2+2,-Wd/2+2,L/2-2,Wd/2-2]]:[]);for(const r of rects){const a=(r[2]-r[0])*(r[3]-r[1]);const n=Math.min(40,Math.floor(a/60));for(let i=0;i<n;i++)stains.push([cx+r[0]+rnd()*(r[2]-r[0]),ly(lv)+(p.y||0)+.1,cz+r[1]+rnd()*(r[3]-r[1]),.6+rnd()*1.6,rnd()*6.28,rnd()<.5?0x1b1712:0x2a2218]);
   if(lv.y===0||lv.y<0)for(let i=0;i<Math.min(6,Math.floor((r[2]-r[0])/14));i++)scuffs.push([cx+r[0]+rnd()*(r[2]-r[0]),ly(lv)+(p.y||0)+.09,cz+r[1]+rnd()*(r[3]-r[1]),6+rnd()*8,(rnd()<.8?0:PI/2)]);}
  if(lv.y<0){for(let i=0;i<10;i++)streaks.push([cx+(rnd()<.5?-1:1)*0+(rnd()-.5)*70,lv.y+2.2,cz+(rnd()<.5?-14.6:14.6),rnd()<.5?0:PI,.9+rnd()*.8]);}}
 for(let i=0;i<12;i++)streaks.push([cx+(rnd()-.5)*(L-6),5.5,cz-Wd/2+.2,0,1+rnd()]);
 const inst=(arr,geo,mat,place,tint)=>{if(!arr.length)return;const im=new THREE.InstancedMesh(geo,mat,arr.length);const m=new THREE.Matrix4(),q=new THREE.Quaternion(),pos=new THREE.Vector3(),sc=new THREE.Vector3(),eu=new THREE.Euler(),col=new THREE.Color();arr.forEach((a,i)=>{place(a,pos,eu,sc);q.setFromEuler(eu);m.compose(pos,q,sc);im.setMatrixAt(i,m);if(tint){col.setHex(a[5]);im.setColorAt(i,col);}});im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.castShadow=false;im.receiveShadow=false;im.userData.keep=true;im.frustumCulled=false;scene.add(im);};
 const pl=G.plane(1,1);inst(stains,pl,K_.mat(K_.blot,0xffffff,.8),(a,pos,eu,sc)=>{pos.set(a[0],a[1],a[2]);eu.set(-PI/2,0,a[4],'XYZ');sc.set(a[3]*1.6,a[3]*1.6,1);},true);
 inst(scuffs,pl,K_.mat(K_.scuff,0x201c18,.7),(a,pos,eu,sc)=>{pos.set(a[0],a[1],a[2]);eu.set(-PI/2,0,a[4],'XYZ');sc.set(a[3],1.1,1);});
 inst(streaks,pl,K_.mat(K_.streak,0x7a4020,.6),(a,pos,eu,sc)=>{pos.set(a[0],a[1],a[2]+(a[2]>cz?-.03:.03));eu.set(0,a[3],0);sc.set(1.2,3.4*a[4],1);});}

// ---------- stations ----------
try{Object.assign(K,makeModels({THREE,M,G,B,C,mk,grp,DG,FLAT,PI,cabinet}));}catch(e){console.warn('custom models',e);}
const PFX=makePFX({THREE,M,B,C,mk,grp});try{PFX.fixData(window.SIMDATA.PLANTS);}catch(e){console.warn('plantfx data',e);}window.PFX=PFX;
let w_hb=null;function placeStations(p){const P=WS.plants[p.id];const hp=p.id==='hdpe';const PFL=[];
 const HP={H1:[-37,12],H2:[-30,0],H3:[-16,0],H4:[-2.5,0],H5:[8,0],H6:[14,0],H7:[21,0],H8:[31,10]};const QP={Q1:[-15,0,-3],Q2:[-6,0,-3],Q3:[3,0,-3],Q4:[12,0,-3],Q5:[0,4.67,-3]};
 p.stations.forEach((d,i)=>{let x,y=0,z;if(d.at){x=d.at[0];z=d.at[1];y=d.at[2]||0;}else if(hp)[x,z]=HP[d.id];else if(p.lab)[x,y,z]=QP[d.id];else{x=STX[i%STX.length];z=-1.5;}
  const g=grp(P.g,x,y,z);const st=SIM.st[d.id];const b=(K[d.m]||K[d.k]||K.cnc)(g,st);const h=b.h||3;
  const inline=hp&&!['H1','H8'].includes(d.id);const fw=d.fw||(inline?(d.id==='H4'?14:d.id==='H3'?8.4:d.id==='H2'?10:4.6):8),fd=d.fd||(inline?4:7),fcz=d.fw?0:inline?0:-1.2;
  if(!p.lab&&!d.fw)hazardBorder(g,fw,fd-.6,fcz-.1);
  const lamps=andon(g,inline?fw/2-.3:3.7,inline?-1.6:1.9,inline?2.4:2.7);const lock=disconnect(g,inline?-fw/2+.3:-3.8,inline?-1.6:1.6);
  const hb=mk(G.box(fw,h+.6,fd),M.hit,g,0,(h+.6)/2,fcz);hb.castShadow=false;hb.receiveShadow=false;hb.userData.keep=true;hb.userData.st=d.id;hb.layers.set(1);WS.hit.push(hb);w_hb=hb;
  const el=document.createElement('div');el.className='lbl st';el.textContent=`${d.id} · ${d.n}`;el.addEventListener('click',e=>{e.stopPropagation();SIM.select(d.id);});const lb=new CSS2DObject(el);lb.position.set(0,h+.9,fcz);g.add(lb);lb.visible=false;
  WS.st[d.id]={g,b,lamps,lock,lb,el,k:0,h,fcz,v:'STOP',hb:w_hb};g.updateMatrixWorld(true);
  if(!hp&&!p.lab){try{const o=PFX.decorate({pid:p.id},d,g);if(o)PFL.push({id:d.id,g,o});}catch(e){console.warn('plantfx',d.id,e);}}
  if(!p.lab||d.id!=='Q5'){const wpos=new THREE.Vector3(0,0,fcz);g.localToWorld(wpos);if(d.id!=='Q5')WS.aabb.push([wpos.x-fw/2+.3,wpos.z-fd/2+.3,wpos.x+fw/2-.3,wpos.z+fd/2-.3,(d.at&&d.at[2])||0]);}
 });
 try{if(PFL.length)PFX.finalize({id:p.id,g:P.g},PFL);}catch(e){console.warn('plantfx finalize',e);}
 // conveyor + products
 if(!hp&&!p.lab&&p.flow&&p.flow.length&&(!p.bld||p.bld==='hall')){const cg=grp(P.g,0,0,2.8);for(let i=0;i<=40;i+=(p.park?2:1))B(cg,.08,.78,.08,M.dark,-40+i*2,0,-.55),B(cg,.08,.78,.08,M.dark,-40+i*2,0,.55);for(const z of [-.6,.6])B(cg,80,.1,.08,M.yellow,0,.78,z);
  const rg=[];const rn=p.park?54:160,rs=p.park?1.5:.5;for(let i=0;i<rn;i++)rg.push(xform(G.cyl(.045,.045,1.1,p.park?6:8),-40+i*rs,.82,0,PI/2,0,0));mk(mergeGeometries(rg),M.chrome,cg).castShadow=false;
  const kinds=productKinds(p.id,p.flow);const N=kinds?({valve:9,flange:16,fitting:14,meter:26,fab:6,univ:12}[p.id]||8):0;const items=[];
  for(let i=0;i<N;i++){const m=dyn(mk(PG.pipeS,M.steel,P.g,0,0,2.8));items.push(m);}WS.products.push({p,items,kinds,off:Math.random()*80,flow:p.flow});}
 if(hp){const pipe=dyn(mk(new THREE.CylinderGeometry(.1575,.1575,45,32,1,false),M.pe,P.g,-1.5,1.15,0,0,0,-PI/2));M.pe.map.repeat.set(1,22.5);
  const cut=dyn(mk(new THREE.CylinderGeometry(.1575,.1575,12,28),M.peBlack,P.g,27,1.15,0,0,0,-PI/2));const stack=new THREE.InstancedMesh(new THREE.CylinderGeometry(.1575,.1575,12,24).rotateZ(-PI/2),M.peBlack,18);stack.castShadow=true;stack.userData.keep=true;
  const mtx=new THREE.Matrix4();let n=0;for(let r=0;r<4;r++)for(let i=0;i<5-r;i++){if(n>=18)break;mtx.makeTranslation(28,.3+.16+r*.28,4.2+i*.33+r*.165);stack.setMatrixAt(n++,mtx);}stack.count=3;P.g.add(stack);
  for(let i=0;i<4;i++)B(P.g,.2,1.4,.2,M.frame,22+i*4,0,3.6),B(P.g,.2,1.4,.2,M.frame,22+i*4,0,6);
  WS.hdpe={pipe,cut,stack,len:0,cutX:0};
  // silos outside west end
  const sx=-P.L/2-4;for(let i=0;i<3;i++){const sg=grp(P.g,sx,0,-8+i*7);for(let a=0;a<4;a++)B(sg,.2,4,.2,M.frame,Math.cos(a*PI/2+PI/4)*1.6,0,Math.sin(a*PI/2+PI/4)*1.6);mk(G.cyl(1.9,.3,2.6,24),M.white,sg,0,5.3,0);C(sg,1.9,9,M.white,0,6.6,0,24);mk(G.cyl(.3,1.9,.8,24),M.white,sg,0,16,0);
   for(let k=0;k<12;k++)mk(G.tor(.6,.03,4,12),M.yellow,sg,1.95,7+k*.7,0,0,PI/2,0);mk(G.plane(2.4,.6),new THREE.MeshStandardMaterial({map:tex(signCanvas('SILO S-'+(i+1)+'  PE100','',' #ffffff'.trim(),'#1b2a38',512,128))}),sg,0,12,1.92).castShadow=false;
   pipeRun(sg,[[0,16.4,0],[0,17.2,0],[4.2,17.2,0],[4.2,9,0]],.09,M.steel);}}
}

// ---------- site ----------
function site(){
 const ground=mk(G.plane(1800,1800,12),M.grass,scene,0,0,0,-PI/2);ground.castShadow=false;
 const road=(x0,z0,x1,z1)=>{const w=x1-x0,d=z1-z0;FLAT(scene,w,d,M.asphalt,(x0+x1)/2,.07,(z0+z1)/2,10);};
 road(-182,-118,182,-106);road(-182,92,182,104);road(-182,-118,-170,104);road(170,-118,182,104);road(-176,-50.5,176,-36.5);road(-176,17,176,29);road(-61,-110,-49,98);road(49,-110,61,98);road(-6,104,6,140);
 for(const z of [-43.5,23]){for(let x=-170;x<170;x+=8)FLAT(scene,4,.18,M.lineW,x,.11,z);}for(let z=-104;z<92;z+=8){FLAT(scene,.18,4,M.lineW,-55,.11,z);FLAT(scene,.18,4,M.lineW,55,.11,z);}
 FLAT(scene,120,14,M.concrete,0,.04,-99,8);FLAT(scene,100,24,M.asphalt,0,.07,78,10);for(let i=0;i<22;i++){FLAT(scene,.15,5,M.lineW,-44+i*4.2,.11,72);FLAT(scene,.15,5,M.lineW,-44+i*4.2,.11,84);}
 FLAT(scene,105,58,M.gravel,120,.04,62,6);FLAT(scene,36,26,M.gravel,148,.06,76,4);
 // fence + trees
 const posts=[];const fz0=-126,fz1=120,fx=193;const fseg=(a,b,c,d)=>{const L=Math.hypot(c-a,d-b);const n=Math.round(L/3);for(let i=0;i<=n;i++)posts.push([a+(c-a)*i/n,b+(d-b)*i/n]);const pm=mk(G.plane(L,2.4,.6),M.fence,scene,(a+c)/2,1.3,(b+d)/2,0,-Math.atan2(d-b,c-a),0);pm.castShadow=false;};
 fseg(-fx,fz0,fx,fz0);fseg(fx,fz0,fx,fz1);fseg(-fx,fz1,-12,fz1);fseg(12,fz1,fx,fz1);fseg(-fx,fz1,-fx,fz0);
 const pim=new THREE.InstancedMesh(G.cyl(.05,.05,2.6,6),M.steel,posts.length);const m4=new THREE.Matrix4();posts.forEach((p,i)=>{m4.makeTranslation(p[0],1.3,p[1]);pim.setMatrixAt(i,m4);});pim.userData.keep=true;scene.add(pim);
 const trees=[];for(let i=0;i<240;i++){let x,z;const s=Math.random();if(s<.35){x=rand(-260,260);z=rand(130,200);}else if(s<.6){x=rand(-260,260);z=rand(-210,-135);}else if(s<.8){x=rand(200,280)*(Math.random()<.5?-1:1);z=rand(-130,130);}else{x=rand(-60,60);z=rand(106,116);if(Math.abs(x)<12)continue;}trees.push([x,z,rand(.7,1.4)]);}
 const tr=new THREE.InstancedMesh(G.cyl(.18,.25,3,6),M.trunk,trees.length),cr=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.2,1),M.tree,trees.length);const col=new THREE.Color();
 trees.forEach((t,i)=>{m4.compose(new THREE.Vector3(t[0],1.5*t[2],t[1]),new THREE.Quaternion(),new THREE.Vector3(t[2],t[2],t[2]));tr.setMatrixAt(i,m4);m4.compose(new THREE.Vector3(t[0],4.2*t[2],t[1]),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rand(0,6),0)),new THREE.Vector3(t[2]*rand(.9,1.2),t[2]*rand(1,1.4),t[2]*rand(.9,1.2)));cr.setMatrixAt(i,m4);cr.setColorAt(i,col.setHSL(rand(.22,.3),rand(.35,.5),rand(.18,.28)));});
 [tr,cr].forEach(m=>{m.castShadow=true;m.receiveShadow=true;m.userData.keep=true;scene.add(m);});
 // parking cars + solar canopies
 const cars=[];for(let r=0;r<2;r++)for(let i=0;i<21;i++){if(Math.random()<.2)continue;cars.push([-42+i*4.2,r?86.5:69.5,r?PI:0]);}
 const body=new THREE.InstancedMesh(G.box(1.9,.75,4.3),M.cars,cars.length),cab=new THREE.InstancedMesh(G.box(1.7,.6,2.2),M.glassT,cars.length);const pal=[0xd9d9d9,0x222326,0x8b0f12,0x23427a,0x6b6f73,0xf0f0ee,0x30503a];
 cars.forEach((c,i)=>{m4.compose(new THREE.Vector3(c[0],.65,c[1]),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,c[2],0)),new THREE.Vector3(1,1,1));body.setMatrixAt(i,m4);body.setColorAt(i,col.setHex(pal[i%pal.length]));m4.compose(new THREE.Vector3(c[0],1.3,c[1]-.2),new THREE.Quaternion(),new THREE.Vector3(1,1,1));cab.setMatrixAt(i,m4);});
 [body,cab].forEach(m=>{m.castShadow=true;m.userData.keep=true;scene.add(m);});
 for(const z of [69.5,86.5])for(let i=0;i<4;i++){const x=-34+i*22.6;for(const xx of [-8,8])C(scene,.15,3.2,M.steel,x+xx,0,z);const pn=mk(G.box(21,.1,5.4),M.solar,scene,x,3.35,z,.12,0,0);}
 mk(G.plane(10,1.6),new THREE.MeshStandardMaterial({map:tex(signCanvas('MANUFACTURING POINT INDUSTRIAL COMPLEX','Valves · Flanges · Fittings · Meters · HDPE · Pipe fabrication','#0f1a24','#ffffff',1280,170))}),scene,-16,2.6,123,0,0,0);B(scene,.2,2.6,.2,M.dark,-21,0,123);B(scene,.2,2.6,.2,M.dark,-11,0,123);
 // gatehouse
 B(scene,5,3,4,M.white,12,0,112);B(scene,5.4,.3,4.4,M.dark,12,3,112);mk(G.plane(4,1.2),M.win,scene,12,1.8,114.01);const barrier=dyn(grp(scene,6.5,1,118));B(barrier,9,.12,.12,M.red,4.5,0,0);WS.barrier=barrier;
 // street lights
 const sl=[];for(let x=-165;x<=165;x+=30){sl.push([x,-36],[x,30]);}for(let z=-100;z<=90;z+=30){sl.push([-48,z],[62,z]);}
 const pole=new THREE.InstancedMesh(G.cyl(.08,.12,8,8),M.greyD,sl.length),head=new THREE.InstancedMesh(G.box(.8,.18,.35),M.street,sl.length);sl.forEach((s,i)=>{m4.makeTranslation(s[0],4,s[1]);pole.setMatrixAt(i,m4);m4.makeTranslation(s[0]+.3,8,s[1]);head.setMatrixAt(i,m4);});[pole,head].forEach(m=>{m.userData.keep=true;m.castShadow=true;scene.add(m);});
 utilities();fgYard();pipeRack();foundryStack();
}
function utilities(){
 // substation 33/11 kV
 const ss=grp(scene,148,0,76);for(let i=0;i<3;i++){const t=grp(ss,-8+i*8,0,4);B(t,3.4,3.2,2.6,M.greyD,0,.3,0);for(let f=0;f<10;f++)B(t,.06,2.4,1,M.greyD,-1.5+f*.33,.5,-1.8);for(let f=0;f<10;f++)B(t,.06,2.4,1,M.greyD,-1.5+f*.33,.5,1.8);for(let b=0;b<3;b++){C(t,.12,1.3,M.cream,-1+b,3.5,.6,10);for(let r=0;r<5;r++)mk(G.cyl(.2,.2,.06,12),M.cream,t,-1+b,3.6+r*.22,.6);}B(t,4,.3,3,M.wallConc,0,0,0);}
 for(let i=0;i<4;i++){B(ss,.35,9,.35,M.steel,-12+i*8,0,-5);}B(ss,24.4,.4,.4,M.steel,0,9,-5);for(let i=0;i<3;i++)pipeRun(ss,[[-12,8.6,-5+i*.0],[12,8.6+i*.01,-5]],.025,M.copper);
 for(let i=0;i<3;i++){pipeRun(ss,[[-8+i*8,4.9,4.6],[-8+i*8,8.2,-4.6]],.02,M.copper);}
 const sfs=[];const fsg=(a,b,c,d)=>{const L=Math.hypot(c-a,d-b);mk(G.plane(L,2.4,.6),M.fence,ss,(a+c)/2,1.2,(b+d)/2,0,-Math.atan2(d-b,c-a),0).castShadow=false;};fsg(-17,-12,17,-12);fsg(17,-12,17,12);fsg(17,12,-17,12);fsg(-17,12,-17,-12);
 mk(G.plane(4,1),new THREE.MeshStandardMaterial({map:tex(signCanvas('DANGER  33 kV','Authorized persons only','#c81e14','#ffffff',512,128))}),ss,0,1.6,12.05).castShadow=false;
 // cooling tower
 const ct=grp(scene,92,0,52);B(ct,16,7,9,M.cladDark,0,0,0);B(ct,16.4,.4,9.4,M.dark,0,7,0);const fans=[];for(const x of [-4,4]){C(ct,2.4,2.4,M.cladDark,x,7.4,0,28);const f=DG(ct,x,8.6,0);for(let b=0;b<6;b++){const a=b*TAU/6;mk(G.box(.3,.06,2.1),M.dark,f,Math.sin(a)*1.1,0,Math.cos(a)*1.1,0,a,0);}fans.push(f);}
 mk(G.plane(15,2.6),M.grate,ct,0,1.4,4.52).castShadow=false;WS.fans=fans;WS.plume=[new Emitter(70,{size:7,life:7,spd:.6,up:1.6,grav:.25,color:0xf2f5f7,add:false,alpha:.28,grow:2.5,drag:.05}),new Emitter(70,{size:7,life:7,spd:.6,up:1.6,grav:.25,color:0xf2f5f7,add:false,alpha:.28,grow:2.5,drag:.05})];
 // water tank NFPA 22, pump house
 C(scene,7,12,M.white,128,0,48,40);mk(G.cyl(.4,7.1,1.5,40),M.white,scene,128,12.75,48);for(let i=0;i<16;i++)B(scene,.06,.06,.06,M.dark,128+7.05,1+i*.7,48);mk(G.plane(7,1.6),new THREE.MeshStandardMaterial({map:tex(signCanvas('FIRE WATER 1,500 m³','NFPA 22 · NFPA 20 pumps','#b8231b','#ffffff',768,170))}),scene,128,8,55.05).castShadow=false;
 B(scene,10,4,7,M.wallConc,110,0,78);B(scene,10.4,.3,7.4,M.dark,110,4,78);
 // bulk gases
 for(let i=0;i<3;i++){const x=152+i*7;C(scene,1.5,10,M.white,x,1.2,44,20);for(let a=0;a<4;a++)B(scene,.15,1.4,.15,M.frame,x+Math.cos(a*PI/2)*1.2,0,44+Math.sin(a*PI/2)*1.2);mk(G.plane(2.4,.5),new THREE.MeshStandardMaterial({map:tex(signCanvas(['LIN','LAR','LOX'][i],'',['#2b5fa0','#2e7d4f','#ffffff'][i],i===2?'#111':'#fff',256,64))}),scene,x,6,45.55).castShadow=false;for(let f=0;f<6;f++)B(scene,.08,3,1.2,M.alu,x-1.3+f*.5,0,48.5);}
 // compressor house
 B(scene,14,5,9,M.cladDark,92,0,78);B(scene,14.4,.3,9.4,M.dark,92,5,78);for(let i=0;i<4;i++)mk(G.plane(2,1.2),M.grate,scene,86+i*4,2.8,82.55).castShadow=false;C(scene,1.2,4,M.blue,101,0,74,16);
}
function fgYard(){const y=grp(scene,0,0,-99);for(let s=0;s<4;s++){const x=-48+s*12;for(let r=0;r<4;r++)for(let i=0;i<6-r;i++)CX(y,.17,9,s%2?M.peBlack:M.fbe,x,.2+r*.3,-4+i*.36+r*.18);B(y,.2,.2,2.4,M.wood,x-3,0,-3.2);B(y,.2,.2,2.4,M.wood,x+3,0,-3.2);}
 for(let i=0;i<6;i++){const x=8+i*7;B(y,2.2,1.4,1.6,M.wood,x,0,-2);B(y,2.2,1.4,1.6,M.wood,x,1.4,-2);}for(let i=0;i<3;i++){const c=mk(G.tor(1.2,.5,10,24),M.peBlack,y,52,1.2,-4+i*3.2,PI/2,0,0);}
 B(y,14,1.2,6,M.wallConc,-62,0,-2);}
function pipeRack(){const z=-43.5;for(let x=-160;x<=160;x+=8){for(const s of [-1,1])B(scene,.3,7.5,.3,M.frame,x,0,z+s*2.2);B(scene,.3,.4,5,M.frame,x,7.5,z);B(scene,.3,.3,5,M.frame,x,6,z);}
 [[M.green,-1.6,.25],[M.blue,-.8,.18],[M.yellow,0,.22],[M.red,.8,.3],[M.greyD,1.6,.15]].forEach(([m,dz,r])=>CX(scene,r,322,m,0,8.15,z+dz,14));B(scene,322,.1,.8,M.steel,0,6.4,z);
 mk(G.plane(3,1),new THREE.MeshStandardMaterial({map:tex(signCanvas('CLEARANCE 6.0 m','',' #e8b10e'.trim(),'#111',512,128))}),scene,0,6.3,z+2.55).castShadow=false;}
function foundryStack(){const g=grp(scene,-140,0,-102);for(let i=0;i<3;i++){B(g,3,5,3,M.greyD,i*3.4,2.5,0);mk(G.cyl(1.4,.3,2.4,4),M.greyD,g,i*3.4,1.3,0,0,PI/4,0);for(const a of [[-1.3,-1.3],[1.3,-1.3],[-1.3,1.3],[1.3,1.3]])B(g,.15,2.5,.15,M.frame,i*3.4+a[0],0,a[1]);}
 C(g,.9,26,M.greyD,12,0,0,20);for(let i=0;i<3;i++)mk(G.tor(.95,.06,6,20),M.red,g,12,22+i*1.2,0,PI/2,0,0);pipeRun(g,[[3.4,7.5,0],[3.4,9,8],[3.4,9,18]],.5,M.greyD);WS.stack=new Emitter(60,{size:5,life:6,spd:.5,up:2,grav:.3,color:0xb8b4ae,add:false,alpha:.18,grow:2,drag:.05});}

// ---------- vehicles & people ----------
function truckGeo(load){const parts=[part(G.box(2.5,2.6,2.4),0xc8202a,0,2,0),part(G.box(2.4,.9,1),0x1a2a3a,0,2.5,1.25),part(G.box(2.5,.4,12),0x2b2f33,0,1.2,-7.4),part(G.box(2.2,.5,1.2),0x1a1a1a,0,1,1.3)];
 for(const z of [.6,-4.5,-11,-12.3])for(const s of [-1,1])parts.push(part(G.cyl(.5,.5,.4,14),0x111111,s*1.1,.5,z,0,0,PI/2));
 if(load==='pipe')for(let r=0;r<3;r++)for(let i=0;i<5-r;i++)parts.push(part(G.cyl(.25,.25,11,10),0x3f6e46,-.9+i*.45+r*.22,1.65+r*.42,-7.4,PI/2,0,0));
 else if(load==='box')parts.push(part(G.box(2.5,2.8,11.8),0xe7e7e2,0,2.8,-7.4));else for(let i=0;i<4;i++)parts.push(part(G.tor(.9,.4,8,16),0x151515,0,2.3,-3.5-i*2.6,0,0,0));
 return mergeGeometries(parts);}
function forkGeo(){return mergeGeometries([part(G.box(1.2,1,2),0xf0a500,0,.75,0),part(G.box(1.1,1.2,.7),0x333333,0,.9,-.9),part(G.box(.08,2.6,.08),0x222222,-.35,1.55,1.05),part(G.box(.08,2.6,.08),0x222222,.35,1.55,1.05),part(G.box(.12,.05,1.1),0x777777,-.3,.2,1.6),part(G.box(.12,.05,1.1),0x777777,.3,.2,1.6),part(G.box(1.1,.06,1.3),0x222222,0,2.15,-.1),part(G.box(.06,1,.06),0x222222,-.5,1.7,-.7),part(G.box(.06,1,.06),0x222222,.5,1.7,-.7),
 part(G.cyl(.3,.3,.25,12),0x111111,-.6,.3,.6,0,0,PI/2),part(G.cyl(.3,.3,.25,12),0x111111,.6,.3,.6,0,0,PI/2),part(G.cyl(.25,.25,.2,12),0x111111,-.6,.25,-.6,0,0,PI/2),part(G.cyl(.25,.25,.2,12),0x111111,.6,.25,-.6,0,0,PI/2),part(G.box(1.1,.15,1.1),0x9b7a4c,0,.3,1.6),part(G.box(1,.8,1),0xb08a5a,0,.78,1.6)]);}
function movers(){
 const loop=[[-176,-112],[176,-112],[176,98],[-176,98]];const tg=[truckGeo('pipe'),truckGeo('box'),truckGeo('coil')];
 for(let i=0;i<3;i++){const m=dyn(mk(tg[i],M.vcShiny,scene));WS.trucks.push({m,loop,d:i*330,spd:7+i});}
 const fg=forkGeo();for(const p of D.PLANTS){if(p.lab)continue;const P=WS.plants[p.id];if(!P||P.stub)continue;const m=dyn(mk(fg,M.vc,P.g,0,0,12.2));WS.forks.push({m,a:-36,b:36,z:12.2,ph:Math.random()*10,spd:2.2});
  for(let i=0;i<3;i++){const w=worker(P.g,i===0?0x3a7bd5:0xd9f23a,i===0?0xffffff:i===1?0x2b6fd6:0xf2c200,0,0,7.3);WS.walkers.push({w,a:-38,b:38,z:i===2?-8.2:7.3+(i?.8:-.8),ph:Math.random()*40,spd:1.1+Math.random()*.4,g:P.g});}}
 for(let i=0;i<6;i++){const w=worker(scene,0xff7a1a,0xffffff,0,0,0);WS.walkers.push({w,a:-160,b:160,z:i<3?-34.5:31,ph:Math.random()*200,spd:1.3,g:scene,out:true});}
 const fo=dyn(mk(fg,M.vc,scene,0,0,-95));WS.forks.push({m:fo,a:-50,b:50,z:-93,ph:0,spd:3,out:true});
}

// ---------- lighting / sky ----------
const hemi=new THREE.HemisphereLight(0xdfe9f3,0x3b4034,1.1);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1dc,3.2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;Object.assign(sun.shadow.camera,{near:5,far:900,left:-240,right:240,top:240,bottom:-240});scene.add(sun);scene.add(sun.target);
const sky=new Sky();sky.scale.setScalar(3000);sky.userData.keep=true;scene.add(sky);const su=sky.material.uniforms;su.turbidity.value=7;su.rayleigh.value=1.6;su.mieCoefficient.value=.005;su.mieDirectionalG.value=.8;
const sunDir=new THREE.Vector3();let dayAmt=1,lastNight=null;
function rawHour(){return SIM.lightMode==='auto'?SIM.clock().hh:{day:10.5,dusk:18.2,night:22.5}[SIM.lightMode];}
function hourNow(){const t=rawHour();return POL?POL.smoothHour(t):t;}
function updateSky(){const h=hourNow();const el=h>=5&&h<=19?Math.sin(PI*(h-6)/12)*58:-25;const az=180+(h-12)*15;sunDir.setFromSphericalCoords(1,THREE.MathUtils.degToRad(90-el),THREE.MathUtils.degToRad(az));su.sunPosition.value.copy(sunDir);
 dayAmt=sstep(-6,10,el);const warm=sstep(2,25,el);sun.color.setRGB(1,.72+.27*warm,.5+.38*warm);
 if(el>0){sun.intensity=3.4*sstep(0,12,el)*(POL?POL.dim:1);}else{sun.intensity=.22;sun.color.set(0x9db4ff);}
 hemi.intensity=.12+1.0*dayAmt;hemi.color.setRGB(.55+.33*dayAmt,.62+.29*dayAmt,.8+.15*dayAmt);scene.environmentIntensity=.08+.5*dayAmt;renderer.toneMappingExposure=(1.25-.32*dayAmt)*(POL?POL.expMul:1);
 scene.fog.color.setRGB(.05+.7*dayAmt,.07+.72*dayAmt,.1+.72*dayAmt);
 const night=dayAmt<.35;M.lamp.emissiveIntensity=night?4:1.1;M.street.emissiveIntensity=night?5:0;M.win.emissiveIntensity=night?1.4:0;
 if(night!==lastNight){lastNight=night;WS.lights.hall.forEach(l=>{l.intensity=night?55:0;});}if(POL)POL.sky(h,dayAmt);}
function shadowFollow(force){const d=camera.position.distanceTo(controls.target);const c=mode==='walk'?camera.position:(d<160?controls.target:tmpV2.set(0,0,-10));const half=mode==='walk'?45:d<160?Math.max(35,Math.min(120,d*.9)):240;
 if(!force&&shadowFollow.c&&shadowFollow.c.distanceTo(c)<4&&Math.abs(shadowFollow.h-half)<half*.12)return;shadowFollow.c=(shadowFollow.c||new THREE.Vector3()).copy(c);shadowFollow.h=half;
 const dir=dayAmt>0.02&&sunDir.y>0?sunDir:tmpV.set(-.3,.8,.4).normalize();sun.target.position.copy(c);sun.position.copy(c).addScaledVector(dir,400);const sc=sun.shadow.camera;sc.left=sc.bottom=-half;sc.right=sc.top=half;sc.updateProjectionMatrix();}

// ---------- quality / post ----------
let composer=null,bloom=null;
function setQuality(q){const pr=q==='low'?1:Math.min(devicePixelRatio,q==='ultra'?2:1.5);renderer.setPixelRatio(pr);const shadows=q!=='low';
 if(renderer.shadowMap.enabled!==shadows){renderer.shadowMap.enabled=shadows;scene.traverse(o=>{if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true);}});}
 sun.shadow.mapSize.set(q==='ultra'?4096:2048,q==='ultra'?4096:2048);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}
 WS.lights.proc.forEach(l=>l.visible=q!=='low');
 if(composer){composer.dispose();composer=null;}
 if(q!=='low'){try{const rt=new THREE.WebGLRenderTarget(W*pr,H*pr,{type:THREE.HalfFloatType,samples:q==='ultra'?8:4});composer=new EffectComposer(renderer,rt);composer.setPixelRatio(pr);composer.setSize(W,H);composer.addPass(new RenderPass(scene,camera));bloom=new UnrealBloomPass(new THREE.Vector2(W,H),.42,.55,.95);composer.addPass(bloom);composer.addPass(new OutputPass());{const gp=KPOL.pass();if(gp)composer.addPass(gp);}}catch(e){console.warn('post failed',e);composer=null;}}
 EMIT.forEach(e=>e.pts.material.uniforms.scale.value=H*pr*1.1);}

// ---------- camera modes ----------
let mode='orbit';let tw=null;const keys={};let yaw=0,pitch=0;const vel=new THREE.Vector3();
function flyTo(pos,tgt,dur=1.1){if(mode==='walk')setMode('orbit',true);tw={p0:camera.position.clone(),t0:controls.target.clone(),p1:pos.clone(),t1:tgt.clone(),k:0,dur,h:Math.min(60,camera.position.distanceTo(pos)*.18)};}
controls.addEventListener('start',()=>{tw=null;});
function stWorld(id,y=0){const s=WS.st[id];const v=new THREE.Vector3(0,y,s.fcz);s.g.localToWorld(v);return v;}
function focusStation(id){const s=WS.st[id];if(!s)return;const d=SIM.st[id].def;const fw=d.fw||8,fd=d.fd||7,h=s.h||3;const dist=Math.max(4.2,Math.max(fw,fd)*.62,h*.9);const up=id==='Q5'?4.67:0;const cam=new THREE.Vector3(fw*.22,1.65+up,(s.fcz||0)+fd/2+dist*.55);s.g.localToWorld(cam);const tg=new THREE.Vector3(0,Math.min(h*.42,6)+up*.2,(s.fcz||0)-1);s.g.localToWorld(tg);flyTo(cam,tg,1.0);}
function focusPlant(pid){const P=WS.plants[pid];if(!P)return;const c=new THREE.Vector3(P.cx,P.y||0,P.cz);flyTo(c.clone().add(P.lab?new THREE.Vector3(0,22,42):P.big?new THREE.Vector3(0,80,110):new THREE.Vector3(0,46,64)),c.clone().add(new THREE.Vector3(0,0,-2)));}
const NAMED={overview:[[120,330,420],[0,0,-10]],utilities:[[40,60,-90],[60,0,-150]]};
function focusNamed(n){const v=NAMED[n];if(v)flyTo(new THREE.Vector3(...v[0]),new THREE.Vector3(...v[1]));}
const touch=matchMedia('(pointer:coarse)').matches;
function setMode(m,silent){mode=m;document.querySelectorAll('#modeSeg button').forEach(b=>b.classList.toggle('on',b.dataset.v===m));const walk=m==='walk';controls.enabled=!walk;$('#cross').hidden=true;$('#walkHint').hidden=!walk;$('#pad').hidden=!(walk&&touch);
 if(walk){tw=null;const d=new THREE.Vector3();camera.getWorldDirection(d);yaw=Math.atan2(-d.x,-d.z);pitch=0;if(camera.position.y>3||camera.position.y<1){const t=controls.target;camera.position.set(t.x,1.7,t.z+6);}camera.position.y=1.7+WS.TERR(camera.position.x,camera.position.z);plyEnter();}
 else{plyLeave();camera.up.set(0,1,0);const d=new THREE.Vector3();camera.getWorldDirection(d);controls.target.copy(camera.position).addScaledVector(d,8);controls.target.y=Math.max(0,controls.target.y);SIM.enterZone(null);}
 shadowFollow(true);}
function walkPlant(pid){const P=WS.plants[pid];camera.position.set(P.cx,1.7,P.cz+P.Wd/2+5);setMode('walk');yaw=0;pitch=-.05;}
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;keys[e.code]=true;});addEventListener('keyup',e=>{keys[e.code]=false;});
let dragLook=null;renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,t:performance.now()};if(mode==='walk')dragLook={x:e.clientX,y:e.clientY};});
renderer.domElement.addEventListener('pointermove',e=>{if(dragLook){yaw-=(e.clientX-dragLook.x)*.005;pitch=Math.max(-1.3,Math.min(1.3,pitch-(e.clientY-dragLook.y)*.005));dragLook={x:e.clientX,y:e.clientY};}hoverAt(e);});
addEventListener('pointerup',()=>{dragLook=null;});
const padState={};$('#pad').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-k]');if(b){padState[b.dataset.k]=true;e.preventDefault();}});addEventListener('pointerup',()=>{for(const k in padState)padState[k]=false;});
// ---- on-foot player: a visible worker you walk with WASD; 20 view modes (P / Shift+P), O returns to the Orbit camera ----
const PVIEWS=[['fp','First person'],['tpc','Third person — close'],['tpm','Third person — medium'],['tpf','Third person — far'],['osr','Over the right shoulder'],['osl','Over the left shoulder'],
 ['low','Low chase'],['high','High chase'],['top','Top-down'],['iso','Isometric'],['side','Side-scroller'],['front','Front facing'],['body','Body cam'],['cine','Cinematic orbit'],
 ['drone','Drone follow'],['heli','Helicopter'],['sec','Security camera'],['dutch','Dutch angle'],['dolly','Tracking dolly'],['wide','Establishing wide']];
const PLY={p:new THREE.Vector3(),w:null,h:0,t:0,cam:null,cpos:new THREE.Vector3(),snap:true};window.__PLY=PLY;window.__WS=WS;PLY.setYaw=v=>{yaw=v;pitch=0;};/* test hook: face a heading without the mouse */
let pview=(()=>{try{const v=localStorage.getItem('kp.pview');const i=PVIEWS.findIndex(x=>x[0]===v);return i<0?2:i;}catch(e){return 2;}})();
function plyW(){if(!PLY.w){PLY.w=worker(scene,0x3d8fe0,0xffcf1f,0,0,0);PLY.w.g.visible=false;PLY.w.g.traverse(o=>{if(o.isMesh)o.castShadow=true;});}return PLY.w;}
SIM.viewModes=PVIEWS;SIM.viewMode=()=>PVIEWS[pview][0];
SIM.setView=i=>{pview=(i+PVIEWS.length)%PVIEWS.length;PLY.cam=null;PLY.snap=true;try{localStorage.setItem('kp.pview',PVIEWS[pview][0]);}catch(e){}if(mode!=='walk'){const t=controls.target;camera.position.set(t.x,1.7+WS.TERR(t.x,t.z),t.z+6);setMode('walk');}
 SIM.toast&&SIM.toast('👁 View '+(pview+1)+'/20: '+PVIEWS[pview][1]+' — P next · Shift+P back · O orbit camera');const h=$('#walkHint');if(h)h.dataset.view=PVIEWS[pview][1];};
function plyEnter(){PLY.fy=0;PLY.lvy=0;PLY.ramp=null;PLY.p.set(camera.position.x,WS.TERR(camera.position.x,camera.position.z),camera.position.z);PLY.h=yaw;PLY.snap=true;PLY.cam=null;const w=plyW();w.g.position.copy(PLY.p);w.g.rotation.y=PLY.h+PI;}
function plyLeave(){if(PLY.w)PLY.w.g.visible=false;}
const _v1=new THREE.Vector3(),_v2=new THREE.Vector3(),_up=new THREE.Vector3(0,1,0);
function plyCam(dt,moving){const P=PLY.p,v=PVIEWS[pview][0],fw=_v1.set(-Math.sin(yaw),0,-Math.cos(yaw)),rt=_v2.set(Math.cos(yaw),0,-Math.sin(yaw));PLY.t+=dt;const t=PLY.t;
 const eye=P.y+1.62,cp=Math.cos(pitch),sp=Math.sin(pitch);let pos=new THREE.Vector3(),look=new THREE.Vector3(P.x,eye-.1,P.z),k=8,roll=0;
 const behind=(d,h,side)=>{pos.set(P.x-fw.x*d*cp+rt.x*(side||0),eye+h-sp*d,P.z-fw.z*d*cp+rt.z*(side||0));};
 switch(v){
 case 'tpc':behind(2.6,.35,.0);look.set(P.x+fw.x*3,eye-.2+sp*3,P.z+fw.z*3);break;
 case 'tpm':behind(4.6,.9);look.set(P.x+fw.x*4,eye-.3+sp*4,P.z+fw.z*4);break;
 case 'tpf':behind(8,2.2);look.set(P.x+fw.x*5,eye-.4+sp*5,P.z+fw.z*5);break;
 case 'osr':behind(2.7,.25,.7);look.set(P.x+fw.x*8+rt.x*.6,eye+sp*8,P.z+fw.z*8+rt.z*.6);k=10;break;
 case 'osl':behind(2.7,.25,-.7);look.set(P.x+fw.x*8-rt.x*.6,eye+sp*8,P.z+fw.z*8-rt.z*.6);k=10;break;
 case 'low':behind(3.2,-1.25);look.set(P.x+fw.x*3,eye+.4,P.z+fw.z*3);break;
 case 'high':behind(6,5.5);look.set(P.x+fw.x*2,P.y+.5,P.z+fw.z*2);break;
 case 'top':pos.set(P.x,P.y+28,P.z+.05);look.set(P.x,P.y,P.z);k=5;break;
 case 'iso':pos.set(P.x+14,P.y+16,P.z+14);look.set(P.x,P.y+.8,P.z);k=5;break;
 case 'side':pos.set(P.x+rt.x*9,eye+1,P.z+rt.z*9);look.set(P.x+fw.x*1.5,eye-.3,P.z+fw.z*1.5);k=4;break;
 case 'front':pos.set(P.x+fw.x*3.2,eye+.1,P.z+fw.z*3.2);look.set(P.x,eye-.15,P.z);k=7;break;
 case 'body':pos.set(P.x+fw.x*.35,P.y+1.25+(moving?Math.sin(t*9)*.035:0),P.z+fw.z*.35);look.set(P.x+fw.x*10,P.y+1.2+sp*10,P.z+fw.z*10);k=30;roll=moving?Math.sin(t*4.5)*.03:0;break;
 case 'cine':{const a=t*.11,r=7+2.5*Math.sin(t*.21);pos.set(P.x+Math.cos(a)*r,eye+1.2+Math.sin(t*.17),P.z+Math.sin(a)*r);k=2;break;}
 case 'drone':behind(12,9);look.set(P.x,P.y+.8,P.z);k=2.2;break;
 case 'heli':{const a=t*.08;pos.set(P.x+Math.cos(a)*38,P.y+34,P.z+Math.sin(a)*38);look.set(P.x,P.y,P.z);k=1.5;break;}
 case 'sec':{if(!PLY.cam||PLY.cam.distanceTo(P)>22){PLY.cam=new THREE.Vector3(P.x+fw.x*9+rt.x*7,P.y+6,P.z+fw.z*9+rt.z*7);PLY.snap=true;}pos.copy(PLY.cam);k=60;break;}
 case 'dutch':behind(3.4,.6,.4);roll=.32;break;
 case 'dolly':{if(!PLY.cam)PLY.cam=new THREE.Vector3().copy(rt);pos.set(P.x+PLY.cam.x*6,eye+.2,P.z+PLY.cam.z*6);look.set(P.x,eye-.2,P.z);k=2.5;break;}
 case 'wide':pos.set(P.x-fw.x*24+rt.x*10,P.y+8,P.z-fw.z*24+rt.z*10);look.set(P.x,P.y+1,P.z);k=1.2;break;}
 const g=WS.TERR(pos.x,pos.z)+.3;if(pos.y<g)pos.y=g;
 if(PLY.snap){camera.position.copy(pos);PLY.snap=false;}else camera.position.lerp(pos,Math.min(1,dt*k));camera.up.copy(_up);camera.lookAt(look);if(roll)camera.rotateZ(roll);}
function walkStep(dt){const f=(keys.KeyW||keys.ArrowUp||padState.f?1:0)-(keys.KeyS||keys.ArrowDown||padState.b?1:0);const s=(keys.KeyD||keys.ArrowRight||padState.r?1:0)-(keys.KeyA||keys.ArrowLeft||padState.l?1:0);const sp=(keys.ShiftLeft||keys.ShiftRight)?7:3;
 const fw=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),rt=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));vel.set(0,0,0).addScaledVector(fw,f).addScaledVector(rt,s);if(vel.lengthSq()>0)vel.normalize().multiplyScalar(sp*dt);
 const P=PLY.p,moving=vel.lengthSq()>0;
 const inR=(r,x,z)=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1,LY=()=>PLY.lvy||0;
 const lvOk=(x,z)=>{const y=LY();if(y===0)return true;for(const r of WS.LVR)if(r.y===y&&inR(r,x,z))return true;for(const r of WS.RAMPS)if(inR(r,x,z)&&(r.ya===y||r.yb===y))return true;return false;};
 const tryMove=(dx,dz)=>{const x=P.x+dx,z=P.z+dz,ly=LY();if(!lvOk(x,z))return false;for(const b of WS.aabb){if(b.length>4&&Math.abs(b[4]-ly)>.5)continue;if(x>b[0]-.35&&x<b[2]+.35&&z>b[1]-.35&&z<b[3]+.35)return false;}P.x=x;P.z=z;return true;};
 if(moving&&!tryMove(vel.x,vel.z)){tryMove(vel.x,0);tryMove(0,vel.z);}P.x=Math.max(-770,Math.min(770,P.x));P.z=Math.max(D.PARK?D.PARK.z1-60:-735,Math.min(615,P.z));{let R=PLY.ramp;if(R){if(inR(R,P.x,P.z)){const t=(P.x-R.x0)/(R.x1-R.x0);PLY.fy=R.ya+(R.yb-R.ya)*t;PLY.lvy=t<.5?R.ya:R.yb;}else{PLY.ramp=null;PLY.fy=PLY.lvy||0;}}else for(const r of WS.RAMPS){if(!inR(r,P.x,P.z))continue;const t=(P.x-r.x0)/(r.x1-r.x0);if((t<.2&&Math.abs((PLY.fy||0)-r.ya)<.3)||(t>.8&&Math.abs((PLY.fy||0)-r.yb)<.3)){PLY.ramp=r;break;}}}
 P.y=WS.TERR(P.x,P.z)+(PLY.fy||0);
 const w=plyW(),fp=PVIEWS[pview][0]==='fp';w.g.visible=!fp;w.g.position.copy(P);
 if(moving){const want=Math.atan2(vel.x,vel.z);let d=want-PLY.h;d=Math.atan2(Math.sin(d),Math.cos(d));PLY.h+=d*Math.min(1,dt*12);}else if(fp)PLY.h=Math.atan2(fw.x,fw.z);
 w.g.rotation.y=PLY.h;kpLegs(w,performance.now()/1000*(sp>3?1.45:1),moving);
 if(fp){camera.position.set(P.x,1.7+P.y+(POL?POL.bob(moving):(moving?Math.sin(performance.now()*.012)*.03:0)),P.z);camera.up.copy(_up);camera.rotation.set(pitch,yaw,0,'YXZ');}else plyCam(dt,moving);
 let zone=null;for(const p of D.PLANTS){const Q=WS.plants[p.id];if(!Q||Q.stub)continue;if(Math.abs(P.x-Q.cx)<Q.L/2&&Math.abs(P.z-Q.cz)<Q.Wd/2){zone=p.id;break;}}lvlHud(zone);if(zone!==SIM.zone)SIM.enterZone(zone);}
let _lvEl=null,_lvTxt='';function lvlHud(zone){const pl=zone&&D.PLANTS.find(q=>q.id===zone);let t='';if(pl&&pl.levels){const l=pl.levels.find(l=>l.y===(PLY.lvy||0));if(l)t=l.id+' · '+l.n+' — '+pl.short;}if(t===_lvTxt)return;_lvTxt=t;if(!_lvEl){_lvEl=document.createElement('div');_lvEl.id='mp-lvl';_lvEl.setAttribute('aria-live','polite');document.body.appendChild(_lvEl);}_lvEl.textContent=t;_lvEl.hidden=!t;}
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='KeyP'){if(document.body.classList.contains('qu-on')||GD.on)return;e.preventDefault();SIM.setView(mode==='walk'?pview+(e.shiftKey?-1:1):pview);}});

// ---------- picking ----------
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();ray.layers.enable(1);let down=null,hoverT=0;
function pick(cx,cy){const r=renderer.domElement.getBoundingClientRect();ndc.set((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);const h=ray.intersectObjects(WS.hit,false)[0];return h?h.object.userData.st:null;}
renderer.domElement.addEventListener('click',e=>{
 if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)return;const id=pick(e.clientX,e.clientY);if(id)SIM.select(id,true);});
renderer.domElement.addEventListener('pointerleave',()=>{if(WS.hovSt){WS.hovSt=null;labels();}});renderer.domElement.addEventListener('dblclick',e=>{if(mode==='walk')return;const id=pick(e.clientX,e.clientY);if(id)SIM.select(id,true);});
const tip=$('#tip');function hoverAt(e){if(mode!=='orbit'||touch)return;const now=performance.now();if(now-hoverT<110||e.buttons)return;hoverT=now;const id=pick(e.clientX,e.clientY);if(POL)POL.hover(id);if(WS.hovSt!==(id||null)){WS.hovSt=id||null;labels();}renderer.domElement.style.cursor=id?'pointer':'';
 if(id){const s=SIM.st[id];tip.hidden=false;tip.textContent=`${id} · ${s.def.n} — ${({RUN:'running',IDLE:'idle',FAULT:'FAULT',LOTO:'locked out',STOP:'stopped',ESTOP:'E-stop'})[SIM.vis(id)]}`;tip.style.left=(e.clientX+14)+'px';tip.style.top=(e.clientY+12)+'px';}else tip.hidden=true;}

// ---------- selection ring ----------
let ring=null;function makeRing(){ring=mk(new THREE.RingGeometry(4.2,4.5,64),M.selRing,scene,0,.12,0,-PI/2);ring.castShadow=false;ring.receiveShadow=false;ring.userData.keep=true;ring.visible=false;}

// ---------- minimap ----------
const mini=$('#mini'),mg=mini.getContext('2d');const MX=x=>(x+205)/410*mini.width,MZ=z=>(z+132)/262*mini.height;
function minimap(){const w=mini.width,h=mini.height;mg.fillStyle='#0d1310';mg.fillRect(0,0,w,h);mg.fillStyle='#2a2e31';[[-182,-118,182,-106],[-182,92,182,104],[-182,-118,-170,104],[170,-118,182,104],[-176,-50.5,176,-36.5],[-176,17,176,29],[-61,-110,-49,98],[49,-110,61,98]].forEach(r=>mg.fillRect(MX(r[0]),MZ(r[1]),MX(r[2])-MX(r[0]),MZ(r[3])-MZ(r[1])));
 mg.fillStyle='#3a3f3a';mg.fillRect(MX(70),MZ(35),MX(170)-MX(70),MZ(90)-MZ(35));
 for(const p of D.PLANTS){const [cx,cz]=p.pos,[L,Wd]=p.size;const st=SIM.plantStatus(p.id);mg.fillStyle=p.color+'cc';mg.fillRect(MX(cx-L/2),MZ(cz-Wd/2),MX(cx+L/2)-MX(cx-L/2),MZ(cz+Wd/2)-MZ(cz-Wd/2));mg.lineWidth=SIM.selPlant===p.id?3:1.5;mg.strokeStyle=SIM.selPlant===p.id?'#ffcf1f':st==='bad'?'#ef4136':st==='warn'?'#f2a30f':'#0c0f12';mg.strokeRect(MX(cx-L/2),MZ(cz-Wd/2),MX(cx+L/2)-MX(cx-L/2),MZ(cz+Wd/2)-MZ(cz-Wd/2));
  mg.fillStyle='#0c0f12';mg.font='bold 15px Barlow, sans-serif';mg.textAlign='center';mg.fillText(p.code,MX(cx),MZ(cz)+5);}
 const d=new THREE.Vector3();camera.getWorldDirection(d);const x=MX(camera.position.x),y=MZ(camera.position.z);mg.fillStyle='#fff';mg.beginPath();const a=Math.atan2(d.z,d.x);mg.moveTo(x+Math.cos(a)*11,y+Math.sin(a)*11);mg.lineTo(x+Math.cos(a+2.5)*7,y+Math.sin(a+2.5)*7);mg.lineTo(x+Math.cos(a-2.5)*7,y+Math.sin(a-2.5)*7);mg.fill();}


// ---------- video wall ----------
const vwc=cnv(1280,330),vwg=vwc.getContext('2d');let vwTex=null;
function drawVW(){const g=vwg;g.fillStyle='#262b2f';g.fillRect(0,0,1280,330);g.fillStyle='#e7ecef';g.font='bold 26px Barlow, sans-serif';g.fillText('MANUFACTURING POINT — SITE OVERVIEW   '+SIM.stamp(),20,36);
 D.PLANTS.forEach((p,i)=>{const x=20+i*178,y=60;const st=SIM.plantStatus(p.id);g.fillStyle='#343a3f';g.fillRect(x,y,166,250);g.fillStyle=st==='ok'?'#7d8a93':st==='bad'?'#ef4136':'#f2a30f';g.fillRect(x,y,166,8);g.fillStyle='#e7ecef';g.font='bold 30px Barlow, sans-serif';g.fillText(p.code,x+10,y+46);g.font='18px Barlow, sans-serif';g.fillText(p.short,x+10,y+72);
  const o=SIM.oee(p.id);g.font='bold 40px Barlow, sans-serif';g.fillText(p.lab?'LAB':(o.O*100).toFixed(0)+'%',x+10,y+130);g.font='16px Barlow, sans-serif';g.fillStyle='#aab4bb';g.fillText(p.lab?'tests':'OEE',x+10,y+152);
  const al=SIM.alarms.filter(a=>a.active&&a.st&&SIM.st[a.st]&&SIM.st[a.st].plant===p.id).length;g.fillStyle=al?'#ff8a80':'#aab4bb';g.fillText(al+' active alarms',x+10,y+190);g.fillStyle='#aab4bb';g.fillText('Good '+SIM.plants[p.id].dGood,x+10,y+220);});
 if(vwTex)vwTex.needsUpdate=true;}

// ---------- animate ----------
const clock=new (THREE.Timer||THREE.Clock)();let at=0,uiAcc=0,skyAcc=9,vwAcc=9;const tmpQ=new THREE.Quaternion();
let fpsT=0,fpsN=0,fpsWarned=false;const FR={near:[],t:0,lt:0,pr:null,lo:0,hi:0,menuN:0};const _fr=new THREE.Frustum(),_pm=new THREE.Matrix4(),_sp=new THREE.Sphere();
function detailRange(){return {potato:160,vlow:190,low:230,high:320,ultra:420,extreme:560,max:800}[SIM.quality]||320;}
function nearRange(){return {potato:85,vlow:100,low:120,high:150,ultra:180,extreme:210,max:240}[SIM.quality]||150;}
function frame(){requestAnimationFrame(frame);const raw=(clock.update&&clock.update(),clock.getDelta());if(window.MPSound&&MPSound.on)MPSound.tick(camera.position,yaw,WS,raw);const rdt=Math.min(.05,raw);fpsT+=raw;fpsN++;if(fpsT>2){const fps=fpsN/fpsT;fpsT=0;fpsN=0;FR.fps=fps;if(!document.hidden&&!WS.qBusy&&SIM.autoRes!==false){const base=renderer._mpBase||renderer.getPixelRatio();renderer._mpBase=base;const pr=renderer.getPixelRatio();if(fps<28){FR.lo++;FR.hi=0;if(FR.lo>=2&&pr>Math.max(.45,base*.65)+.01){const n=Math.max(.45,base*.65,pr*.85);renderer.setPixelRatio(n);if(composer){composer.setPixelRatio(n);composer.setSize(W,H);}FR.lo=0;if(!fpsWarned){fpsWarned=true;SIM.toast('Lowering resolution a little to keep the view smooth (Settings → Auto resolution)');}}}else if(fps>52){FR.hi++;FR.lo=0;if(FR.hi>=3&&pr<base){const n=Math.min(base,pr*1.12);renderer.setPixelRatio(n);if(composer){composer.setPixelRatio(n);composer.setSize(W,H);}FR.hi=0;}}else{FR.lo=0;FR.hi=0;}}}const vs=SIM.speed?Math.min(SIM.speed,3):0;const dt=rdt*vs;at+=dt;
 if(tw){tw.k+=rdt/tw.dur;const e=ease(Math.min(1,tw.k));camera.position.lerpVectors(tw.p0,tw.p1,e);camera.position.y+=Math.sin(e*PI)*tw.h;controls.target.lerpVectors(tw.t0,tw.t1,e);if(tw.k>=1)tw=null;}
 if(mode==='walk')walkStep(rdt);else if(mode!=='drive')controls.update();
 skyAcc+=rdt;if(skyAcc>(POL&&POL.skyBusy()?.04:.5)){skyAcc=0;updateSky();}shadowFollow();sky.position.copy(camera.position);
 const __F=window.__F||(window.__F={n:0,st:0,pfx:0,prod:0,ws:0,pol:0,rend:0,lab:0});__F.n++;let __a=performance.now(),__b;
 // stations: the near, on-screen list is rebuilt 3 times a second; only those are animated. Stack lights change only when the state does.
 FR.t-=rdt;if(FR.t<=0||!FR.all){FR.t=.33;tinyCull();FR.all=FR.all||Object.keys(WS.st).map(id=>{const w=WS.st[id];w.wp=new THREE.Vector3(0,0,w.fcz||0);w.g.localToWorld(w.wp);return id;});_pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);_fr.setFromProjectionMatrix(_pm);const R=nearRange(),cp=camera.position;FR.near.length=0;
  const DR=detailRange(),DR2=DR*DR;for(const id of FR.all){const w=WS.st[id];const dx=w.wp.x-cp.x,dz=w.wp.z-cp.z,dy=w.wp.y-cp.y;const d2=dx*dx+dz*dz+dy*dy;const lod=d2<DR2||id===SIM.selSt;if(w.lod!==lod){w.lod=lod;w.g.children.forEach(c=>{if(c===w.hb||c.isCSS2DObject||c===w.lock)return;c.visible=lod;});if(!lod)w.lock.visible=false;else w._lk=null;}if(id===SIM.selSt||(d2<R*R&&(d2<400||_fr.intersectsSphere(_sp.set(w.wp,10)))))FR.near.push(id);}}
 for(const id of FR.near){const w=WS.st[id];if(!w)continue;const v=SIM.vis(id);w.v=v;const tgt=v==='RUN'?1:0;w.k+=(tgt-w.k)*Math.min(1,rdt*2.5);const ph=SIM.st[id].cyc;try{w.b.anim&&w.b.anim(ph,w.k*(vs?1:0),at,dt);}catch(e){if(!w.err){w.err=e;console.warn('anim',id,e);}}}
 FR.lt-=rdt;const bl=Math.sin(performance.now()*.008)>0;if(FR.lt<=0||bl!==FR.bl){const full=FR.lt<=0;if(full)FR.lt=.25;FR.bl=bl;for(const id of (full?FR.all:FR.near)){const w=WS.st[id];if(!w)continue;const v=full?SIM.vis(id):w.v;w.v=v;const key=v+(v==='FAULT'&&bl?'1':'0');if(w._lk===key)continue;w._lk=key;const L=w.lamps;L.g.material=M.and.g[v==='RUN'?1:0];L.a.material=M.and.a[(v==='IDLE'||v==='STOP')?1:0];L.r.material=M.and.r[(v==='FAULT'&&bl)||v==='ESTOP'?1:0];L.b.material=M.and.b[v==='LOTO'?1:0];w.lock.visible=v==='LOTO'&&w.lod!==false;}}
 __b=performance.now();__F.st+=__b-__a;__a=__b;try{const cp=camera.position,R=Math.max(nearRange()+40,detailRange());PFX.tick(dt,id=>WS.st[id]&&WS.st[id].v,rec=>{const p=rec.pg.position;return Math.abs(p.x-cp.x)<R&&Math.abs(p.z-cp.z)<R&&cp.y<R*2.5;});}catch(e){if(!PFX.err){PFX.err=e;console.warn('plantfx tick',e);}}
 __b=performance.now();__F.pfx+=__b-__a;__a=__b;
 // products
 for(const pr of WS.products){if(pr.p.park){const PP=WS.plants[pr.p.id];const far=!PP||Math.abs(camera.position.x-PP.cx)>190||Math.abs(camera.position.z-PP.cz)>170||camera.position.y>300;if(far){if(!pr.hid){pr.hid=1;pr.items.forEach(m=>m.visible=false);}continue;}if(pr.hid){pr.hid=0;pr.items.forEach(m=>m.visible=true);}}const runT=SIM.lineOk(pr.p.id)?1:0;pr.rk=pr.rk==null?runT:pr.rk+(runT-pr.rk)*Math.min(1,rdt*1.4);const run=pr.rk;pr.off=(pr.off+dt*run*.9)%80;const n=pr.items.length;pr.items.forEach((m,i)=>{const x=-40+((pr.off+i*80/n)%80);let kind=pr.flow[0][0];for(const f of pr.flow)if(x>=f[1])kind=f[0];const kd=pr.kinds[kind];let geo=kd[0];if(geo==='alt')geo=i%2?PG.tee:PG.elbow;m.geometry=geo;m.material=kd[1];m.position.set(x,.88+kd[2],2.8);m.rotation.y=pr.p.id==='flange'||pr.p.id==='univ'?0:0;});}
 if(WS.hdpe){const h=WS.hdpe;const run=SIM.lineOk('hdpe')?1:0;const sp=SIM.st.H6.tags[0].pv*.5*run*dt;M.pe.map.offset.y-=sp/2;h.len+=sp;h.cutX+=sp;if(h.len>12){h.len=0;h.cutX=0;h.stack.count=Math.min(18,(h.stack.count+1));if(h.stack.count>=18)h.stack.count=3;}
  h.cut.position.set(27+Math.min(6,h.cutX*.5),1.15,0);}
 // cranes, movers
 WS.cranes.forEach(c=>{if(c.wp===undefined){c.wp=new THREE.Vector3();c.cr.parent.getWorldPosition(c.wp);}const cdx=Math.abs(c.wp.x-camera.position.x),cdz=Math.abs(c.wp.z-camera.position.z);const cv=cdx<detailRange()&&cdz<detailRange();if(c.cr.visible!==cv)c.cr.visible=cv;if(cdx>nearRange()+60||cdz>nearRange()+60)return;c.cr.position.x=Math.sin(at*.05+c.ph)*(c.L/2-6);c.tro.position.z=Math.sin(at*.09+c.ph*2)*(c.Wd/2-4);const hy=-2-Math.abs(Math.sin(at*.13+c.ph))*4;c.hk.position.y=hy+1;c.cab.scale.y=Math.abs(hy)+.2;c.cab.position.y=-(Math.abs(hy)+.2)/2+.0;});
 WS.walkers.forEach(o=>{o.ph+=dt*o.spd;const L=o.b-o.a;const s=(o.ph%(2*L));const fwd=s<L;const x=o.a+(fwd?s:2*L-s);o.w.g.position.set(x,0,o.z);o.w.g.rotation.y=fwd?PI/2:-PI/2;const sw=Math.sin(o.ph*4.5)*.5*(vs?1:0);o.w.legs[0].rotation.x=sw;o.w.legs[1].rotation.x=-sw;o.w.arms[0].rotation.x=-sw*.7;o.w.arms[1].rotation.x=sw*.7;});
 WS.forks.forEach(o=>{o.ph+=dt*o.spd;const L=o.b-o.a;const s=o.ph%(2*L);const fwd=s<L;o.m.position.x=o.a+(fwd?s:2*L-s);o.m.position.z=o.z;o.m.rotation.y=fwd?PI/2:-PI/2;});
 WS.trucks.forEach(o=>{o.d+=dt*o.spd;const lp=o.loop;const segs=lp.map((p,i)=>{const q=lp[(i+1)%lp.length];return Math.hypot(q[0]-p[0],q[1]-p[1]);});const tot=segs.reduce((a,b)=>a+b,0);let d=o.d%tot;let i=0;while(d>segs[i]){d-=segs[i];i++;}
  const p=lp[i],q=lp[(i+1)%lp.length];const f=d/segs[i];o.m.position.set(p[0]+(q[0]-p[0])*f,0,p[1]+(q[1]-p[1])*f);o.m.rotation.y=Math.atan2(q[0]-p[0],q[1]-p[1]);});
 if(WS.fans)WS.fans.forEach(f=>f.rotation.y+=dt*4);if(WS.plume)WS.plume.forEach((e,i)=>e.update(dt,vs?2.2:0,tmpV.set((WS.ctPos?WS.ctPos[0]:92)-4+i*8,9.5,WS.ctPos?WS.ctPos[1]:52)));if(WS.stack)WS.stack.update(dt,vs?1.5:0,tmpV.set(-128,26.5,-102));
 M.molten.emissiveIntensity=6.5+Math.sin(at*7)*.8;
 __b=performance.now();__F.prod+=__b-__a;__a=__b;if(WS.tick)WS.tick(rdt,dt,vs);__b=performance.now();__F.ws+=__b-__a;__a=__b;
 if(POL)try{POL.tick(rdt,dt,vs,at);}catch(e){if(!POL.err){POL.err=e;console.warn('polish tick',e);}}
 __b=performance.now();__F.pol+=__b-__a;__a=__b;
 // selection ring + labels
 const sel=SIM.selSt&&WS.st[SIM.selSt];if(sel&&ring){ring.visible=true;const p=stWorld(SIM.selSt,0);ring.position.set(p.x,(SIM.selSt==='Q5'?4.72:.12),p.z);const s=1+Math.sin(performance.now()*.004)*.04;ring.scale.set(s,s,s);M.selRing.opacity=.65+Math.sin(performance.now()*.006)*.25;}else if(ring)ring.visible=false;
 uiAcc+=rdt;if(uiAcc>.35){uiAcc=0;labels();}
 vwAcc+=rdt;if(vwAcc>2){vwAcc=0;drawVW();}
 __b=performance.now();__F.lab+=__b-__a;__a=__b;const menu=(window.MPPHONE&&MPPHONE.isOpen())||!$('#modal').hidden||!!(window.QU&&QU.ovOpen&&QU.ovOpen());FR.menuN=menu?FR.menuN+1:0;const behind=!!(SS0.el&&!SS0.el.hidden);const skip=WS.qBusy||behind||(menu&&FR.menuN%6!==1);if(!skip)try{if(composer)composer.render(rdt);else renderer.render(scene,camera);}catch(e){console.warn(e);composer=null;}__F.rend+=performance.now()-__a;
 if(POL&&!skip)try{POL.after();}catch(e){}if(!skip||FR.menuN%6===1)labelR.render(scene,camera);window.KPC&&KPC.afterFrame&&KPC.afterFrame();}
function labels(){/* floating titles show only for the hovered or selected station and plant, unless Tags is set to plants or all */const cp=camera.position;const tags=SIM.kpTags;const hs=WS.hovSt&&SIM.st[WS.hovSt]?WS.hovSt:null;const hp=hs?(SIM.st[hs].def.plant||SIM.st[hs].pid||null):null;for(const id in WS.st){try{const w=WS.st[id];const sel=SIM.selSt===id,hov=hs===id;let near=false;if(tags==='all'){if(w.wp)tmpV.copy(w.wp);else w.g.getWorldPosition(tmpV);const d=tmpV.distanceTo(cp);near=mode!=='walk'?d<48:d<14;}w.lb.visible=sel||hov||near;w.el.classList.toggle('sel',sel);}catch(e){}}
 for(const pid in WS.plants){try{const P=WS.plants[pid];if(P.stub)continue;const d=Math.hypot(cp.x-P.cx,cp.z-P.cz);const pick=pid===SIM.selPlant||pid===hp;P.lb.visible=!P.hidden&&(pick||(!!tags&&tags!=='off'&&mode!=='walk'&&(d>60||camera.position.y>40)));if(!P.lb.visible)continue;const st=SIM.plantStatus(pid);P.el.querySelector('.dot').className='dot '+st;const o=SIM.oee(pid);const sm=P.el.querySelector('small');if(sm)sm.textContent=P.lab?'':'OEE '+(o.O*100).toFixed(0)+'%';}catch(e){}}}

addEventListener('resize',()=>{W=innerWidth;H=innerHeight;camera.aspect=W/H;camera.updateProjectionMatrix();renderer.setSize(W,H);labelR.setSize(W,H);if(composer)composer.setSize(W,H);if(bloom)bloom.setSize(W,H);EMIT.forEach(e=>e.pts.material.uniforms.scale.value=H*renderer.getPixelRatio()*1.1);});


// ---------- static batching ----------
const BAKECELL=(()=>{try{return +localStorage.getItem('mp.bakecell')||420;}catch(e){return 420;}})();/* geometry is merged per material inside 420 m cells, so a merged batch that is off screen is skipped by frustum culling */
function mergeGroup(g){g.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();const bk=new Map(),rm=[];
 g.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.material||Array.isArray(o.material)||!o.visible)return;const gg=o.geometry;const key=o.material.uuid+'|'+(o.castShadow?1:0)+(o.receiveShadow?1:0)+'|'+(gg.index?1:0)+'|'+Object.keys(gg.attributes).sort().join(',');let b=bk.get(key);if(!b){b={mat:o.material,cast:o.castShadow,recv:o.receiveShadow,list:[]};bk.set(key,b);}const c=gg.clone();c.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));c.clearGroups();b.list.push(c);rm.push(o);});
 if(rm.length<3)return 0;let made=0;for(const b of bk.values()){try{b.m=mergeGeometries(b.list,false);}catch(e){b.m=null;}if(!b.m){b.list.forEach(x=>x.dispose());return 0;}}
 rm.forEach(o=>o.parent&&o.parent.remove(o));for(const b of bk.values()){const m=new THREE.Mesh(b.m,b.mat);m.castShadow=b.cast;m.receiveShadow=b.recv;g.add(m);b.list.forEach(x=>x.dispose());made++;}return rm.length-made;}
const TINT={mats:new Map(),skip:null,maps:['map','normalMap','roughnessMap','metalnessMap','emissiveMap','bumpMap','alphaMap','aoMap','envMap','lightMap','displacementMap']};
function tintKey(m,g){if(!TINT.skip)TINT.skip=new Set([M.lamp,M.street,M.win,M.molten,M.glass,M.glassT,M.asphalt,M.concrete,M.glowFurn,M.hot,M.selRing].filter(Boolean));
 if(m.type!=='MeshStandardMaterial'||m.transparent||m.vertexColors||m.wireframe||m.flatShading||g.attributes.color||g.morphAttributes.position||!g.attributes.normal||TINT.skip.has(m)||m.emissive.getHex()||TINT.maps.some(k=>m[k])||Object.prototype.hasOwnProperty.call(m,'onBeforeCompile')||m.polygonOffset||m.alphaTest)return null;
 return 'tint|'+m.side+'|'+Math.round(m.roughness*10)+'|'+Math.round(m.metalness*10)+'|'+m.envMapIntensity;}
function tintMat(k,m){let t=TINT.mats.get(k);if(!t){t=m.clone();t.color.setRGB(1,1,1);t.vertexColors=true;TINT.mats.set(k,t);}return t;}
function tintGeo(c,col){for(const a of Object.keys(c.attributes))if(a!=='position'&&a!=='normal')c.deleteAttribute(a);const n=c.attributes.position.count,u=new Uint16Array(n*3),q=[col.r,col.g,col.b].map(v=>Math.round(Math.min(1,Math.max(0,v))*65535));for(let i=0;i<n;i++){u[i*3]=q[0];u[i*3+1]=q[1];u[i*3+2]=q[2];}c.setAttribute('color',new THREE.BufferAttribute(u,3,true));return c;}
/* scenery only a few pixels wide on screen is not drawn (checked 3 times a second) */
function tinyCull(){const cp=camera.position,k=H/(2*Math.tan(camera.fov*PI/360)),lim=['potato','vlow','low'].includes(SIM.quality)?5:2.5;for(const m of (WS.merged||[])){if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();const b=m.geometry.boundingSphere,d=b.center.distanceTo(cp)-b.radius;m.visible=d<=0||2*b.radius*k/d>=lim;}}
function bake(){scene.updateMatrixWorld(true);let saved=0;WS.roofs.concat(WS.fronts).forEach(g=>{try{saved+=mergeGroup(g);}catch(e){}});console.info('roof and wall groups merged, objects saved:',saved);const buckets=new Map(),rm=[];
 scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.material||Array.isArray(o.material))return;let a=o;while(a){if(a.userData.dyn||a.userData.keep)return;a=a.parent;}if(!o.visible)return;if(window.KPC&&(KPC.mode==='campaign'||(KPC.mode==='llp'||KPC.mode==='campus'))){let h=o.parent;while(h){if(h.visible===false)return;h=h.parent;}}
  const g=o.geometry;const me=o.matrixWorld.elements;const cell=Math.floor(me[12]/BAKECELL)+':'+Math.floor(me[14]/BAKECELL);const tk=tintKey(o.material,g);const key=cell+'|'+(tk||o.material.uuid)+'|'+(o.castShadow?1:0)+(o.receiveShadow?1:0)+'|'+(g.index?1:0)+'|'+(tk?'':Object.keys(g.attributes).sort().join(','));let b=buckets.get(key);if(!b){b={mat:tk?tintMat(tk,o.material):o.material,cast:o.castShadow,recv:o.receiveShadow,list:[]};buckets.set(key,b);}
  const c=g.clone();c.applyMatrix4(o.matrixWorld);c.clearGroups();if(tk)tintGeo(c,o.material.color);b.list.push(c);rm.push(o);});
 rm.forEach(o=>o.parent.remove(o));let n=0;for(const b of buckets.values()){let merged=null;try{merged=mergeGeometries(b.list,false);}catch(e){merged=null;}if(!merged){continue;}const m=new THREE.Mesh(merged,b.mat);m.castShadow=b.cast;m.receiveShadow=b.recv;m.matrixAutoUpdate=false;m.updateMatrix();m.userData.keep=true;(WS.merged=WS.merged||[]).push(m);scene.add(m);b.list.forEach(g=>g.dispose());n++;}
 return {removed:rm.length,batches:n};}

function bakeRoots(roots){const buckets=new Map(),rm=[];roots.forEach(r=>{r.updateMatrixWorld(true);r.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.material||Array.isArray(o.material))return;let a=o;while(a){if(a.userData.dyn||a.userData.keep)return;a=a.parent;}if(!o.visible)return;
  const g=o.geometry;const me=o.matrixWorld.elements;const cell=Math.floor(me[12]/BAKECELL)+':'+Math.floor(me[14]/BAKECELL);const tk=tintKey(o.material,g);const key=cell+'|'+(tk||o.material.uuid)+'|'+(o.castShadow?1:0)+(o.receiveShadow?1:0)+'|'+(g.index?1:0)+'|'+(tk?'':Object.keys(g.attributes).sort().join(','));let b=buckets.get(key);if(!b){b={mat:tk?tintMat(tk,o.material):o.material,cast:o.castShadow,recv:o.receiveShadow,list:[]};buckets.set(key,b);}
  const c=g.clone();c.applyMatrix4(o.matrixWorld);c.clearGroups();if(tk)tintGeo(c,o.material.color);b.list.push(c);rm.push(o);});});
 rm.forEach(o=>o.parent.remove(o));let n=0;for(const b of buckets.values()){let merged=null;try{merged=mergeGeometries(b.list,false);}catch(e){merged=null;}if(!merged)continue;const m=new THREE.Mesh(merged,b.mat);m.castShadow=b.cast;m.receiveShadow=b.recv;m.matrixAutoUpdate=false;m.updateMatrix();m.userData.keep=true;(WS.merged=WS.merged||[]).push(m);scene.add(m);b.list.forEach(g=>g.dispose());n++;}return {removed:rm.length,batches:n};}
// ---------- streaming: on the full campus the 200 Industrial Park plants are built after the game is playable, nearest first ----------
const SS0={el:document.getElementById('kp-start')};
/* time given to building plants before yielding: much more while Setup is running or the tab is in the background (a background tab gets one timer tick a second, so small slices made the park crawl) */
const budget=()=>document.hidden?400:(window.__mpSetupBusy?140:(SS0.el&&!SS0.el.hidden?60:10));
const yieldMsg=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0);});
async function streamLater(){const L=WS.later;if(!L||!L.length)return;WS.later=null;WS.streaming=true;const tg=controls.target;
 L.sort((a,b)=>Math.hypot(a.pos[0]-tg.x,a.pos[1]-tg.z)-Math.hypot(b.pos[0]-tg.x,b.pos[1]-tg.z));
 let roofs0=WS.roofs.length,fronts0=WS.fronts.length,lamps0=WS.lampPos.length,roots=[],done=0,t=performance.now();const t0=performance.now();
 const flush=()=>{try{for(let k=roofs0;k<WS.roofs.length;k++)mergeGroup(WS.roofs[k]);for(let k=fronts0;k<WS.fronts.length;k++)mergeGroup(WS.fronts[k]);}catch(e){}roofs0=WS.roofs.length;fronts0=WS.fronts.length;
  if(roots.length)bakeRoots(roots);roots=[];const nl=WS.lampPos.length-lamps0;if(nl>0){const lim=new THREE.InstancedMesh(G.cyl(.32,.4,.3,12),M.lamp,nl);const m4=new THREE.Matrix4();for(let i=0;i<nl;i++){const q=WS.lampPos[lamps0+i];m4.makeTranslation(q[0],q[1],q[2]);lim.setMatrixAt(i,m4);}lim.userData.keep=true;scene.add(lim);lamps0=WS.lampPos.length;}
  FR.all=null;SIM.streamInfo={done,total:L.length};};
 for(const p of L){delete WS.plants[p.id];try{hall(p);placeStations(p);if(POL)POL.plant(p);kpSign1(p);}catch(e){console.warn('stream plant',p.id,e);}const P=WS.plants[p.id];if(P&&P.g)roots.push(P.g);done++;
  if(performance.now()-t>budget()){if(roots.length>=6)flush();await(document.hidden?yieldMsg():nextFrame());t=performance.now();}}
 flush();WS.streaming=false;mark('streamed');console.info('streamed',L.length,'plants in',Math.round(performance.now()-t0),'ms');SIM.toast&&SIM.toast('Industrial Park ready — '+L.length+' plants built around you','ok');}
// ---------- shader pre-warm: while the start screen is up, generate the textures and materials and compile their shader programs ----------
let PRE=null;
function prewarm(){if(PRE)return PRE;PRE=(async()=>{const t0=performance.now();try{await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))]);}catch(e){}
 if(!WS.matsReady){makeTextures();SPRITE=tex(TX.sprite,1,false);makeMaterials();makeProducts();WS.matsReady=true;}
 const g=new THREE.Group();const geo=new THREE.BoxGeometry(1,1,1);let n=0;for(const k in M){const m=M[k];if(m&&m.isMaterial){const me=new THREE.Mesh(geo,m);me.castShadow=me.receiveShadow=true;me.position.set((n%20)*2,-400,Math.floor(n/20)*2);g.add(me);n++;}}
 scene.add(g);try{if(renderer.compileAsync)await Promise.race([renderer.compileAsync(scene,camera),new Promise(r=>setTimeout(r,8000))]);else renderer.compile(scene,camera);}catch(e){}scene.remove(g);geo.dispose();
 window.__PREWARM={materials:n,programs:(renderer.info.programs||[]).length,ms:Math.round(performance.now()-t0)};})();return PRE;}
window.MP_PREWARM=prewarm;
{const st=document.getElementById('kp-start');if(st&&!st.hidden&&!window.__llEarly){const go=()=>{if(!document.body.classList.contains('ty-on'))prewarm();};if('requestIdleCallback' in window)requestIdleCallback(go,{timeout:1200});else setTimeout(go,400);}}
// ---------- build ----------
const __T={};let __t0=performance.now();const mark=n=>{const t=performance.now();__T[n]=Math.round(t-__t0);__t0=t;};window.__T=__T;
async function build(){
 prog(.04,'Loading fonts…');try{await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,400))]);}catch(e){}
 mark('fonts');prog(.06,'Generating materials…');if(PRE){try{await PRE;}catch(e){}}if(!WS.matsReady){makeTextures();SPRITE=tex(TX.sprite,1,false);makeMaterials();makeProducts();WS.matsReady=true;}try{POL=initPolish({THREE,scene,camera,renderer,controls,M,G,PG,mk,B,C,CX,CZ,FLAT,grp,dyn,DG,tex,signCanvas,WS,SIM,D,sun,hemi,sky,xform,part,vcol,mergeGeometries,worker,kpRnd,kpHash,STX,ShaderPass,getMode:()=>mode,setMode:m=>setMode(m),getDay:()=>dayAmt,hourNow:()=>hourNow(),rawHour:()=>rawHour()});window.__POL=POL;}catch(e){console.warn('polish init failed',e);POL=null;}await nextFrame();
 mark('materials');WS.lampPos=[];prog(.12,'Laying out the campus…');site2();try{kpPark();}catch(e){console.warn('park',e);}await nextFrame();
 mark('site');let i=0,sl=performance.now();WS.later=[];const STREAM=SIM.streamPark!==false&&!(window.KPC&&KPC.sel&&(KPC.mode==='campus'||KPC.mode==='llp'||KPC.mode==='campaign'));
 for(const p of D.PLANTS){const later=STREAM&&p.park;if(later)WS.later.push(p);if(later||(window.KPC&&KPC.sel&&(KPC.mode==='campus'||KPC.mode==='llp')&&!KPC.sel.has(p.id))){i++;{const [sx,sz]=p.pos,[sl,sw]=p.size||[10,10];WS.plants[p.id]={g:new THREE.Group(),cx:sx,cz:sz,y:p.y||0,L:sl,Wd:sw,lb:new THREE.Object3D(),el:document.createElement('div'),lab:!!p.lab,big:false,hidden:true,stub:true};}continue;}hall(p);placeStations(p);if(p.up)try{grimePlant(p);}catch(e){console.warn('grime',p.id,e);}if(POL)try{POL.plant(p);}catch(e){console.warn('polish plant',p.id,e);}i++;if(performance.now()-sl>45){prog(.18+i/D.PLANTS.length*.5,`Building ${p.name}… (${i} of ${D.PLANTS.length})`);await nextFrame();sl=performance.now();}}
 mark('plants');prog(.7,'Building the industrial museum…');museum();mark('museum');await nextFrame();prog(.72,'Vehicles, people and lighting…');movers2();makeRing();
 const lim=new THREE.InstancedMesh(G.cyl(.32,.4,.3,12),M.lamp,WS.lampPos.length);const m4=new THREE.Matrix4();WS.lampPos.forEach((p,i)=>{m4.makeTranslation(p[0],p[1],p[2]);lim.setMatrixAt(i,m4);});lim.userData.keep=true;scene.add(lim);
 if(WS.vw){vwTex=tex(vwc,1);vwTex.wrapS=vwTex.wrapT=THREE.ClampToEdgeWrapping;vwTex.repeat.set(1,1);const vwm=new THREE.MeshStandardMaterial({color:0,emissive:0xffffff,emissiveMap:vwTex,emissiveIntensity:.9});(WS.vws||[WS.vw]).forEach(v=>{v.material=vwm;v.userData.keep=true;});drawVW();}
 await nextFrame();prog(.85,'Optimizing geometry…');mark('movers');window.KPC&&KPC.hide&&KPC.hide(WS);try{kpSigns();}catch(e){console.warn('signs failed',e);}mark('kpSigns');mark('kpPolish');mark('polishWorld');prog(.88,'Merging geometry…');const r=bake();mark('bake');console.info('baked',r);await nextFrame();
 prog(.95,'Compiling shaders…');setQuality(SIM.quality);updateSky();shadowFollow(true);mark('setQuality');
 try{if(renderer.compileAsync)await Promise.race([renderer.compileAsync(scene,camera),new Promise(r=>setTimeout(r,2500))]);else renderer.compile(scene,camera);}catch(e){}mark('compile');
 SIM.view={focusStation,focusPlant,focusNamed,setMode,mode:()=>mode,walkPlant,setQuality,setCutaway:c=>{if(POL)POL.cutaway(c);else{WS.roofs.forEach(r=>r.visible=!c);WS.fronts.forEach(f=>f.visible=!c);}(WS.fl||[]).forEach(f=>f.visible=!c);},minimap};
 if(WS.post)WS.post();mark('post');
 setTimeout(()=>{try{kpPolish();}catch(e){console.warn('polish failed',e);}},30);
 if(POL)setTimeout(()=>{try{POL.world();}catch(e){console.warn('polish world',e);}try{POL.ready();}catch(e){console.warn('polish ready',e);}},60);
 window.__CAM=(px,py,pz,tx,ty,tz)=>{tw=null;if(mode!=='orbit')setMode('orbit',true);camera.position.set(px,py,pz);controls.target.set(tx,ty,tz);controls.update();shadowFollow(true);};
 WS.built=true;if(WS.later&&WS.later.length){setTimeout(()=>{SIM.toast&&SIM.toast('Campus ready — the Industrial Park ('+WS.later.length+' plants) is being built around you');streamLater();},1500);}mark('polishReady');prog(1,'Ready');$('#loader').classList.add('done');frame();
 setTimeout(()=>{if(!SIM.tour)SIM.toast('Welcome — click any machine, or press Tour for a guided walkthrough','ok');},1200);}



// ===================== WORLD v2: campus layout, terrain, building types, new station archetypes =====================
const TERR0=(x,z)=>{let h=D.TERR(x,z);const out=Math.max(Math.abs(x)-430,-560-z,z-440,0);if(out>0)h+=Math.min(30,out*0.08)*(0.6+0.4*Math.sin(x*.013)*Math.cos(z*.011));return h;};
WS.TERR=TERR0;WS.LVR=[];WS.RAMPS=[];
// ---- KP polish layer: landscaping, site lighting, rooftop plant, plinths, bollards, parking, flags, clouds, grade ----
const KPOL={on:(()=>{try{return localStorage.getItem('kp.polish')!=='0';}catch(e){return true;}})(),lamps:null,clouds:[],grade:null};
function kpHash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)||1;}
function kpRnd(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return ()=>(s=s*16807%2147483647)/2147483647;}
function kpRoadDist(x,z){const R=WS.roads||[];let d=1e9;for(const pl of R)for(let i=1;i<pl.length;i++){const [ax,az]=pl[i-1],[bx,bz]=pl[i];const vx=bx-ax,vz=bz-az,l=vx*vx+vz*vz||1;const t=Math.max(0,Math.min(1,((x-ax)*vx+(z-az)*vz)/l));d=Math.min(d,Math.hypot(x-ax-vx*t,z-az-vz*t));}return d;}
function kpFree(x,z,own,m){if(kpRoadDist(x,z)<(m||9))return false;for(const p of D.PLANTS){const [px,pz]=p.pos,[L,Wd]=p.size;const mm=p.id===own?1.5:6;if(Math.abs(x-px)<L/2+mm+(p.id===own?0:4)&&Math.abs(z-pz)<Wd/2+mm+(p.id===own?0:8))return false;}return true;}
const KPG={cone:new THREE.ConeGeometry(1,1,7),cone5:new THREE.ConeGeometry(1,1,5),sph:new THREE.SphereGeometry(1,7,5),cyl:new THREE.CylinderGeometry(1,1,1,8),box:new THREE.BoxGeometry(1,1,1)};
function kpPolish(){if(!KPOL.on)return;const heads=[];let n=0;
 const carCols=[0xd7dde2,0x23272b,0x8a929a,0x9b1c1c,0x1f4e8c,0xf2f2f2,0x3b5f3b,0x6b4f2a];
 D.PLANTS.forEach(p=>{const P=WS.plants[p.id];if(!P||P.hidden||!P.g)return;const bld=p.bld||'hall';if(['outdoor','village'].includes(bld))return;
  const L=P.L||p.size[0],Wd=P.Wd||p.size[1],r=kpRnd(kpHash(p.id)),parts=[],roofParts=[];const gx=P.g.position.x,gy=P.g.position.y,gz=P.g.position.z;
  const ground=(x,z)=>{try{return WS.TERR(gx+x,gz+z)-gy;}catch(e){return 0;}};
  const ok=(x,z,m)=>kpFree(gx+x,gz+z,p.id,m)&&Math.abs(ground(x,z))<1.2;
  const pc=new THREE.Color(p.color||'#ffcf1f').getHex();
  const tree=(x,z,s)=>{const y=ground(x,z),h=(5+r()*4)*s,rad=(1.6+r()*1.2)*s,conifer=r()<.45;parts.push(part(KPG.cyl,0x5a4630,x,y+h*.2,z,0,0,0,.22*s,h*.4,.22*s));
   const gc=[0x2f5a2b,0x3b6b33,0x467a3a,0x2a4f2e][Math.floor(r()*4)];if(conifer){parts.push(part(KPG.cone,gc,x,y+h*.55,z,0,r()*3,0,rad,h*.75,rad));parts.push(part(KPG.cone,gc,x,y+h*.85,z,0,r()*3,0,rad*.7,h*.45,rad*.7));}
   else{parts.push(part(KPG.sph,gc,x,y+h*.62,z,0,r()*3,0,rad*1.15,rad*.95,rad*1.15));parts.push(part(KPG.sph,gc,x+rad*.45,y+h*.78,z-rad*.3,0,0,0,rad*.8,rad*.7,rad*.8));}n++;};
  const shrub=(x,z)=>{const y=ground(x,z),s=.6+r()*.5;parts.push(part(KPG.sph,[0x3f6e35,0x52803f,0x5f7f3a][Math.floor(r()*3)],x,y+s*.5,z,0,r()*3,0,s*1.2,s*.8,s*1.2));};
  const lamp=(x,z,face)=>{const y=ground(x,z);parts.push(part(KPG.cyl,0x5b6670,x,y+4.5,z,0,0,0,.09,9,.09));parts.push(part(KPG.box,0x5b6670,x+Math.sin(face)*.8,y+8.9,z+Math.cos(face)*.8,0,face,0,.12,.12,1.7));parts.push(part(KPG.box,0x2a3138,x,y+.25,z,0,0,0,.5,.5,.5));heads.push([gx+x+Math.sin(face)*1.5,gy+y+8.75,gz+z+Math.cos(face)*1.5,face]);};
  const bol=(x,z)=>{const y=ground(x,z);parts.push(part(KPG.cyl,0xf2c018,x,y+.55,z,0,0,0,.14,1.1,.14));parts.push(part(KPG.cyl,0x222222,x,y+.85,z,0,0,0,.145,.12,.145));};
  // building shell accents (halls, warehouses, data centres, offices)
  const H=bld==='hall'?(p.lab?9:11):bld==='warehouse'?13:bld==='office'?12.6:bld==='datacenter'?8:bld==='canopy'?0:0;
  if(H&&bld!=='office'){const gap=bld==='hall'&&!p.lab?3.4:0;
   // dark concrete plinth + plant-colour pinstripe on back and sides
   parts.push(part(KPG.box,0x4a5056,0,.6,-Wd/2-.42,0,0,0,L+.9,1.2,.25));parts.push(part(KPG.box,pc,0,1.28,-Wd/2-.44,0,0,0,L+.9,.16,.27));
   for(const s of [-1,1]){const seg=gap?[[-Wd/2-.4,-gap],[gap,Wd/2+.2]]:[[-Wd/2-.4,Wd/2+.2]];seg.forEach(([a,b])=>{const ln=b-a,mz=(a+b)/2;parts.push(part(KPG.box,0x4a5056,s*(L/2+.42),.6,mz,0,0,0,.25,1.2,ln));parts.push(part(KPG.box,pc,s*(L/2+.44),1.28,mz,0,0,0,.27,.16,ln));});
    if(gap){bol(s*(L/2+1.6),-gap-.9);bol(s*(L/2+1.6),gap+.9);bol(s*(L/2+3.2),-gap-.9);bol(s*(L/2+3.2),gap+.9);}}
   // corner guards
   for(const sx of [-1,1])for(const sz of [-1,1]){parts.push(part(KPG.box,0xf2c018,sx*(L/2+.5),.9,sz*(Wd/2+.45),0,0,0,.3,1.8,.3));}}
  // rooftop plant on halls (on the removable roof group so cutaway still works)
  if(bld==='hall'){const roof=WS.roofs.find(o=>o.parent===P.g);if(roof){const ridge=p.lab?0:2,base=p.lab?9.4:H;const nU=Math.max(2,Math.round(L/30));
   for(let i=0;i<nU;i++){const x=-L/2+L*(i+.5)/nU+(r()-.5)*4,z=(i%2?1:-1)*Wd*(p.lab?.15:.22),y=base+(p.lab?0:ridge*(1-Math.abs(z)/(Wd/2)))+.55;
    roofParts.push(part(KPG.box,0x6b7680,x,y,z,0,0,0,4.2,.3,2.6));roofParts.push(part(KPG.box,0xc9ced3,x,y+.95,z,0,0,0,3.8,1.6,2.2));roofParts.push(part(KPG.cyl,0x3a4148,x+1,y+1.82,z,0,0,0,.75,.12,.75));roofParts.push(part(KPG.cyl,0x3a4148,x-1,y+1.82,z,0,0,0,.75,.12,.75));roofParts.push(part(KPG.box,0x8f99a2,x-2.6,y+.6,z,0,0,0,1.2,.9,.9));}
   if(!p.lab)for(let i=0;i<3;i++){const x=-L/3+i*L/3;roofParts.push(part(KPG.cyl,0x9aa3ab,x,H+ridge+1.4,-Wd*.1,0,0,0,.35,2.6,.35));roofParts.push(part(KPG.cone,0x6b7680,x,H+ridge+2.95,-Wd*.1,0,0,0,.55,.5,.55));}
   if(roofParts.length){const m=new THREE.Mesh(mergeGeometries(roofParts),M.vc);m.castShadow=true;m.receiveShadow=true;roof.add(m);}}}
  // landscaping: hedge + shrubs along the back, trees around the outside, lamp poles at the corners
  const off=bld==='warehouse'?8:7,bz=-Wd/2-off;
  for(let x=-L/2+3;x<=L/2-3;x+=2.4)if(ok(x,bz,8))shrub(x+(r()-.5)*.6,bz+(r()-.5)*.6);
  for(let x=-L/2-4;x<=L/2+4;x+=11+r()*5)if(ok(x,bz-5,9))tree(x,bz-5-r()*2,1);
  for(const s of [-1,1])for(let z=-Wd/2;z<=Wd/2;z+=10+r()*4){if(Math.abs(z)<9)continue;const x=s*(L/2+off+3+r()*2);if(ok(x,z,9))tree(x,z,.85+r()*.3);}
  for(const sx of [-1,1])for(const sz of [-1,1]){const x=sx*(L/2+off-2),z=sz*(Wd/2+off-2);if(ok(x,z,7))lamp(x,z,Math.atan2(-sx,-sz));}
  // offices: front parking with stall lines and parked cars, plus flagpoles
  if(bld==='office'){const pz=Wd/2+15;for(let i=0;i<Math.floor((L-6)/3);i++){const x=-L/2+4.5+i*3;if(!ok(x,pz,6))continue;const y=ground(x,pz);parts.push(part(KPG.box,0xe8e8e8,x-1.5,y+.09,pz,0,0,0,.12,.02,5.2));
    if(r()<.72){const c=carCols[Math.floor(r()*carCols.length)],yy=y+.1;parts.push(part(KPG.box,c,x,yy+.55,pz,0,0,0,1.8,.6,4.3));parts.push(part(KPG.box,c,x,yy+1.05,pz-.2,0,0,0,1.6,.55,2.3));parts.push(part(KPG.box,0x1d2a36,x,yy+1.06,pz-.2,0,0,0,1.62,.42,2.0));for(const wx of [-.85,.85])for(const wz of [-1.4,1.4])parts.push(part(KPG.cyl,0x111111,x+wx,yy+.33,pz+wz,0,0,PI/2,.33,.25,.33));}}
   for(let i=0;i<3;i++){const x=-6+i*6,z=Wd/2+6;if(!ok(x,z,4))continue;const y=ground(x,z);parts.push(part(KPG.cyl,0xdfe3e6,x,y+5,z,0,0,0,.08,10,.08));parts.push(part(KPG.box,[0x2b5fa8,pc,0xffcf1f][i],x+1.1,y+9.2,z,0,0,0,2.1,1.3,.04));}
   for(let x=-L/2;x<=L/2;x+=5)if(ok(x,-Wd/2-6,6))shrub(x,-Wd/2-6);}
  if(parts.length){const m=new THREE.Mesh(mergeGeometries(parts),M.vc);m.castShadow=true;m.receiveShadow=true;P.g.add(m);}
 });
 // lamp heads: one instanced, emissive mesh for the whole campus (glows at night with bloom)
 if(heads.length){const mat=new THREE.MeshStandardMaterial({color:0x2a3138,emissive:0xfff0cc,emissiveIntensity:0,roughness:.4});const im=new THREE.InstancedMesh(new THREE.BoxGeometry(.7,.18,.45),mat,heads.length);const o=new THREE.Object3D();
  heads.forEach((h,i)=>{o.position.set(h[0],h[1],h[2]);o.rotation.set(0,h[3],0);o.updateMatrix();im.setMatrixAt(i,o.matrix);});im.userData.keep=true;scene.add(im);KPOL.lamps=mat;}
 // campus-wide trees on open grass (instanced: two draw calls)
 {const r=kpRnd(4242),pts=[];for(let i=0;i<2600&&pts.length<700;i++){const x=-440+r()*880,z=-560+r()*1000;if(!kpFree(x,z,null,11))continue;let near=false;for(const q of pts)if(Math.abs(q[0]-x)<7&&Math.abs(q[1]-z)<7){near=true;break;}if(near)continue;let y=0;try{y=WS.TERR(x,z);}catch(e){}pts.push([x,z,y,.8+r()*.6,r()]);}
  if(pts.length){const tr=new THREE.InstancedMesh(new THREE.CylinderGeometry(.22,.3,1,6),new THREE.MeshStandardMaterial({color:0x5a4630,roughness:.9}),pts.length);const cr=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,7),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85}),pts.length);const o=new THREE.Object3D(),col=new THREE.Color();
   pts.forEach((q,i)=>{const h=6*q[3];o.position.set(q[0],q[2]+h*.2,q[1]);o.rotation.set(0,q[4]*6,0);o.scale.set(q[3],h*.4,q[3]);o.updateMatrix();tr.setMatrixAt(i,o.matrix);o.position.y=q[2]+h*.62;o.scale.set(2.1*q[3],h*.85,2.1*q[3]);o.updateMatrix();cr.setMatrixAt(i,o.matrix);col.setHex([0x2f5a2b,0x3b6b33,0x467a3a,0x2a4f2e,0x51803f][Math.floor(q[4]*5)]);cr.setColorAt(i,col);});
   [tr,cr].forEach(m=>{m.castShadow=true;m.receiveShadow=true;m.userData.keep=true;scene.add(m);});n+=pts.length;}}
 // drifting clouds
 const cc=document.createElement('canvas');cc.width=cc.height=128;const x=cc.getContext('2d');for(let i=0;i<9;i++){const gr=x.createRadialGradient(30+Math.random()*68,44+Math.random()*40,4,64,64,60);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);}
 const ct=new THREE.CanvasTexture(cc);ct.colorSpace=THREE.SRGBColorSpace;const cr=kpRnd(99);for(let i=0;i<26;i++){const m=new THREE.SpriteMaterial({map:ct,transparent:true,depthWrite:false,fog:false,opacity:.75});const s=new THREE.Sprite(m);const sc=180+cr()*260;s.scale.set(sc,sc*.42,1);s.position.set(-1400+cr()*2800,240+cr()*120,-1300+cr()*2400);s.userData.keep=true;s.renderOrder=-1;scene.add(s);KPOL.clouds.push(s);}
 console.info('polish layer: trees',n,'lamps',heads.length);}
KPOL.tick=dt=>{const day=Math.max(0,Math.min(1,((scene.environmentIntensity||.58)-.08)/.5));KPSIGN.tick(day);if(KPOL.lamps)KPOL.lamps.emissiveIntensity=day>.6?0:(1-day/.6)*3.2;
 KPOL.clouds.forEach((s,i)=>{s.position.x+=dt*(2+i%3);if(s.position.x>1500)s.position.x=-1500;s.material.color.setScalar(.22+.78*day);s.material.opacity=.45+.3*day;});};
KPOL.gradeShader={uniforms:{tDiffuse:{value:null},amt:{value:1}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform sampler2D tDiffuse;uniform float amt;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 col=c.rgb;float l=dot(col,vec3(.2126,.7152,.0722));vec3 g=mix(vec3(l),col,1.08);g=(g-.5)*1.05+.5;g*=vec3(1.015,1.0,.985);vec2 d=vUv-.5;float v=1.-dot(d,d)*.55;col=mix(col,g*v,amt);gl_FragColor=vec4(col,c.a);}'};
KPOL.pass=()=>{if(!KPOL.on)return null;try{return new ShaderPass(KPOL.gradeShader);}catch(e){return null;}};
// ---- big building signs (always on) ----
const KPSIGN={mats:[]};
function kpSignTex(p){const c=document.createElement('canvas');c.width=1024;c.height=224;const x=c.getContext('2d');x.scale(.5,.5);/* half-size sign textures: saves about 2.7 MB of texture memory per plant */const col=p.color||'#ffcf1f';
 x.fillStyle='#10161c';x.fillRect(0,0,2048,448);x.fillStyle=col;x.fillRect(0,0,430,448);x.fillStyle='#ffcf1f';x.fillRect(430,410,1618,38);
 x.fillStyle='#0b0f12';x.textAlign='center';x.textBaseline='middle';let fs=250;x.font=`800 ${fs}px "Barlow Condensed",Barlow,Arial Narrow,Arial,sans-serif`;while(x.measureText(p.code).width>380&&fs>90){fs-=10;x.font=`800 ${fs}px "Barlow Condensed",Barlow,Arial Narrow,Arial,sans-serif`;}x.fillText(p.code,215,232);
 x.textAlign='left';x.fillStyle='#ffffff';const nm=String(p.name||p.short||'').toUpperCase();fs=190;x.font=`800 ${fs}px "Barlow Condensed",Barlow,Arial Narrow,Arial,sans-serif`;while(x.measureText(nm).width>1540&&fs>70){fs-=6;x.font=`800 ${fs}px "Barlow Condensed",Barlow,Arial Narrow,Arial,sans-serif`;}x.fillText(nm,480,190);
 x.fillStyle='#9fb0bc';x.font='600 74px Barlow,Arial,sans-serif';x.fillText('MANUFACTURING POINT INDUSTRIES',484,330);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
function kpSign1(p){const P=WS.plants[p.id];if(!P||!P.g||P.stub)return;try{const bld=p.bld||'hall',L=P.L||p.size[0],Wd=P.Wd||p.size[1];
 const H=bld==='hall'?(p.lab?9:11):bld==='warehouse'?13:bld==='office'?12.6:bld==='datacenter'?8:0;
 const tex=kpSignTex(p),mat=new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.05,roughness:.55,metalness:.05});KPSIGN.mats.push(mat);
 const frame=new THREE.MeshStandardMaterial({color:0x2a3138,roughness:.6,metalness:.4});
 const roof=H>0;const w=roof?Math.min(Math.max(L*.62,16),44):Math.min(Math.max(L*.4,14),26),h=w*448/2048;
 const y0=roof?H+.5:2.4,z=roof?-Wd/2+.6:Wd/2+4;const s=new THREE.Group();s.position.set(0,y0,z);P.g.add(s);
 const geo=new THREE.PlaneGeometry(w,h);const f=new THREE.Mesh(geo,mat);f.position.set(0,h/2+.4,.14);s.add(f);const b=new THREE.Mesh(geo,mat);b.position.set(0,h/2+.4,-.14);b.rotation.y=Math.PI;s.add(b);
 const box=new THREE.Mesh(new THREE.BoxGeometry(w+.5,h+.5,.22),frame);box.position.set(0,h/2+.4,0);s.add(box);
 for(const px of [-w*.35,0,w*.35]){const post=new THREE.Mesh(new THREE.BoxGeometry(.3,roof?.9:2.8,.3),frame);post.position.set(px,roof?.2:-1.0,0);s.add(post);}
 if(!roof){const base=new THREE.Mesh(new THREE.BoxGeometry(w+1.2,.6,1.4),new THREE.MeshStandardMaterial({color:0x6b7177,roughness:.9}));base.position.set(0,-2.1,0);s.add(base);}
 s.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});}catch(e){console.warn('sign',p.id,e);}}
function kpSigns(){D.PLANTS.forEach(kpSign1);}
KPSIGN.tick=day=>{const v=day>.6?.05:.05+(1-day/.6)*1.1;KPSIGN.mats.forEach(m=>m.emissiveIntensity=v);};
const BLD={};
function labelFor(p,cx,cz,y,h){const el=document.createElement('div');el.className='lbl';el.style.setProperty('--c',p.color);el.innerHTML=`<span class="dot"></span><b>${p.code}</b>${p.short}<small></small>`;el.addEventListener('click',e=>{e.stopPropagation();SIM.selectPlant(p.id);});const lb=new CSS2DObject(el);lb.position.set(cx,y+h,cz);scene.add(lb);lb.visible=false;return {lb,el};}
function signPlate(g,t1,t2,x,y,z,w,ry,bg,fg){const m=mk(G.plane(w,w*.16),new THREE.MeshStandardMaterial({map:tex(signCanvas(t1,t2||'',bg||'#11181e',fg||'#ffcf1f',1280,205)),roughness:.6}),g,x,y,z,0,ry||0,0);m.castShadow=false;return m;}
function reg(p,g,cx,cz,y,L,Wd,h){const {lb,el}=labelFor(p,cx,cz,y,h);WS.plants[p.id]={g,cx,cz,y,L,Wd,lb,el,lab:false,big:L>100||Wd>50};}
// ---------- warehouse ----------
BLD.warehouse=p=>{const [cx,cz]=p.pos,[L,Wd]=p.size,y=p.y||0;const Hh=13;const g=grp(scene,cx,y,cz);FLAT(g,L,Wd,M.epoxy,0,.06,0,6);FLAT(g,L+14,Wd+30,M.concrete,0,.035,6,8);
 const back=mk(G.plane(L,Hh,1.2),M.cladDark,g,0,Hh/2,-Wd/2);for(const s of [-1,1]){mk(G.plane(Wd,Hh,1.2),M.cladDark,g,s*L/2,Hh/2,0,0,s*PI/2,0);}
 const front=dyn(grp(g,0,0,Wd/2));const nd=Math.floor(L/12);for(let i=0;i<nd;i++){const x=-L/2+6+i*12;B(front,3.2,.3,.6,M.dark,x,4.3,.25);mk(G.plane(3,3.6),M.grate,front,x,2.5,.02);B(front,3.4,1.2,2.4,M.dark,x,0,1.4);B(front,.3,1.4,.3,M.yellow,x-1.9,0,.4);B(front,.3,1.4,.3,M.yellow,x+1.9,0,.4);}
 for(let i=0;i<nd-1;i++)mk(G.plane(8.8,Hh-4.6),M.cladDark,front,-L/2+12+i*12,4.6+(Hh-4.6)/2,0);mk(G.plane(L,4.6),M.clad,front,0,Hh-2.3,-.01);WS.fronts.push(front);
 const roof=dyn(B(g,L+.6,.5,Wd+.6,M.roof,0,Hh,0));roof.visible=!SIM.cutaway;WS.roofs.push(roof);for(let i=0;i<4;i++)C(g,.7,1,M.greyD,-L/2+10+i*20,Hh+.5,-4);
 signPlate(g,p.code+'  '+p.name.toUpperCase(),'',0,Hh-2.6,Wd/2+.08,Math.min(30,L*.5));
 for(let i=0;i<10;i++)for(const z of [-8,8])WS.lampPos.push([cx-L/2+5+i*L/10,y+Hh-1.2,cz+z]);const hl=new THREE.PointLight(0xfff0d8,0,80,1.1);hl.position.set(cx,y+Hh-2,cz);scene.add(hl);WS.lights.hall.push(hl);
 reg(p,g,cx,cz,y,L,Wd,17);WS.aabb.push([cx-L/2,cz-Wd/2-.4,cx+L/2,cz-Wd/2+.4]);for(const s of [-1,1]){const x=cx+s*L/2;WS.aabb.push([x-.4,cz-Wd/2,x+.4,cz-3],[x-.4,cz+3,x+.4,cz+Wd/2]);}return g;};
// ---------- office (multi-storey) ----------
BLD.office=p=>{const [cx,cz]=p.pos,[L,Wd]=p.size,y=p.y||0;const fl=3,fh=4.2,Hh=fl*fh;const g=grp(scene,cx,y,cz);FLAT(g,L+16,Wd+16,M.concrete,0,.035,0,8);FLAT(g,L,Wd,M.epoxy,0,.06,0,6);
 for(let f=1;f<fl;f++)B(g,L,.3,Wd,M.wallConc,0,f*fh-.3,0);const curt=dyn(grp(g,0,0,0));for(const s of [-1,1]){mk(G.plane(L,Hh,0),M.curtain||M.glass,curt,0,Hh/2,s*Wd/2,0,s<0?PI:0,0);mk(G.plane(Wd,Hh,0),M.curtain||M.glass,curt,s*L/2,Hh/2,0,0,s*PI/2,0);}
 for(let i=0;i<=Math.floor(L/3);i++)for(const s of [-1,1])B(curt,.12,Hh,.14,M.alu,-L/2+i*3,0,s*Wd/2);for(let f=0;f<=fl;f++)for(const s of [-1,1])B(curt,L,.18,.2,M.alu,0,f*fh,s*Wd/2);WS.fronts.push(curt);
 const roof=dyn(B(g,L+.8,.6,Wd+.8,M.wallConc,0,Hh,0));roof.visible=!SIM.cutaway;WS.roofs.push(roof);B(g,L*.3,2.4,Wd*.3,M.greyD,L*.2,Hh+.6,0);B(g,10,.25,4,M.alu,0,3.6,Wd/2+2);for(const x of [-4.6,4.6])C(g,.12,3.6,M.alu,x,0,Wd/2+3.6);
 signPlate(g,p.name.toUpperCase(),'',0,Hh+1.6,Wd/2+.4,Math.min(26,L*.6),0,'#0f1a24','#ffffff');
 for(let i=0;i<6;i++)for(let f=0;f<fl;f++)WS.lampPos.push([cx-L/2+4+i*(L-8)/5,y+f*fh+3.7,cz]);const hl=new THREE.PointLight(0xfff6e8,0,60,1.1);hl.position.set(cx,y+5,cz);scene.add(hl);WS.lights.hall.push(hl);
 reg(p,g,cx,cz,y,L,Wd,Hh+6);WS.aabb.push([cx-L/2,cz-Wd/2-.3,cx+L/2,cz-Wd/2+.3],[cx-L/2-.3,cz-Wd/2,cx-L/2+.3,cz+Wd/2],[cx+L/2-.3,cz-Wd/2,cx+L/2+.3,cz+Wd/2],[cx-L/2,cz+Wd/2-.3,cx-3,cz+Wd/2+.3],[cx+3,cz+Wd/2-.3,cx+L/2,cz+Wd/2+.3]);return g;};
// ---------- data center ----------
BLD.datacenter=p=>{const [cx,cz]=p.pos,[L,Wd]=p.size,y=p.y||0;const g=grp(scene,cx,y,cz);FLAT(g,L+12,Wd+12,M.concrete,0,.035,0,8);FLAT(g,L,Wd,M.epoxy,0,.06,0,6);const Hh=9;
 const shell=grp(g,-10,0,-8);mk(G.plane(70,Hh,1),M.wallConc,shell,0,Hh/2,-14);for(const s of [-1,1])mk(G.plane(28,Hh,1),M.wallConc,shell,s*35,Hh/2,0,0,s*PI/2,0);const fr=dyn(grp(shell,0,0,14));mk(G.plane(70,Hh,1),M.wallConc,fr,0,Hh/2,0);mk(G.plane(8,3),M.glass,fr,20,1.6,.03);WS.fronts.push(fr);
 const roof=dyn(B(shell,70.4,.5,28.4,M.wallConc,0,Hh,0));roof.visible=!SIM.cutaway;WS.roofs.push(roof);signPlate(g,'MANUFACTURING DATA CENTER · NOC · SOC','',-10,Hh+.8,6.3,24);
 const fence=(a,b,c,d)=>{const Lf=Math.hypot(c-a,d-b);mk(G.plane(Lf,2.6,.6),M.fence,g,(a+c)/2,1.3,(b+d)/2,0,-Math.atan2(d-b,c-a),0).castShadow=false;};fence(-L/2,-Wd/2,L/2,-Wd/2);fence(L/2,-Wd/2,L/2,Wd/2);fence(-L/2,-Wd/2,-L/2,Wd/2);fence(-L/2,Wd/2,-6,Wd/2);fence(6,Wd/2,L/2,Wd/2);
 const hl=new THREE.PointLight(0xdfe8ff,0,50,1.1);hl.position.set(cx-10,y+6,cz-8);scene.add(hl);WS.lights.hall.push(hl);for(let i=0;i<8;i++)WS.lampPos.push([cx-40+i*8.5,y+Hh-1,cz-8]);
 reg(p,g,cx,cz,y,L,Wd,14);return g;};
// ---------- outdoor compound (energy, utilities, cement, concrete, terminal) ----------
BLD.outdoor=p=>{const [cx,cz]=p.pos,[L,Wd]=p.size,y=p.y||0;const g=grp(scene,cx,y,cz);FLAT(g,L,Wd,M.gravel,0,.045,0,Math.max(6,L/12));
 const posts=[];const fs=(a,b,c,d,gap)=>{const Lf=Math.hypot(c-a,d-b);if(gap){const mx=(a+c)/2;fs(a,b,mx-gap/2,d);fs(mx+gap/2,b,c,d);return;}mk(G.plane(Lf,2.4,.6),M.fence,g,(a+c)/2,1.2,(b+d)/2,0,-Math.atan2(d-b,c-a),0).castShadow=false;const n=Math.round(Lf/3);for(let i=0;i<=n;i++)posts.push([a+(c-a)*i/n,b+(d-b)*i/n]);};
 fs(-L/2,-Wd/2,L/2,-Wd/2);fs(L/2,-Wd/2,L/2,Wd/2);fs(-L/2,-Wd/2,-L/2,Wd/2);fs(-L/2,Wd/2,L/2,Wd/2,14);
 const pim=new THREE.InstancedMesh(G.cyl(.05,.05,2.5,6),M.steel,posts.length);const m4=new THREE.Matrix4();posts.forEach((q,i)=>{m4.makeTranslation(cx+q[0],y+1.25,cz+q[1]);pim.setMatrixAt(i,m4);});pim.userData.keep=true;scene.add(pim);
 FLAT(g,12,Wd*.5,M.asphalt,0,.06,Wd/4,4);B(g,8,3.4,6,M.white,-L/2+8,0,Wd/2-7);B(g,8.4,.3,6.4,M.dark,-L/2+8,3.4,Wd/2-7);mk(G.plane(3,1.2),M.win,g,-L/2+8,2,Wd/2-3.98);
 signPlate(g,p.code+' · '+p.name.toUpperCase(),'',0,2.6,Wd/2+.3,Math.min(30,L*.45));B(g,.2,2.6,.2,M.dark,-Math.min(30,L*.45)/2,0,Wd/2+.25);B(g,.2,2.6,.2,M.dark,Math.min(30,L*.45)/2,0,Wd/2+.25);
 for(let i=0;i<6;i++){const x=-L/2+L*(i+.5)/6;C(g,.1,9,M.greyD,x,0,-Wd/2+1.2);WS.lampPos.push([cx+x,y+9,cz-Wd/2+1.6]);}
 reg(p,g,cx,cz,y,L,Wd,22);return g;};
// ---------- covered pipe yard canopy ----------
BLD.canopy=p=>{const [cx,cz]=p.pos,[L,Wd]=p.size,y=p.y||0;const Hh=14;const g=grp(scene,cx,y,cz);FLAT(g,L,Wd,M.concrete,0,.05,0,10);FLAT(g,L,10,M.asphalt,0,.06,Wd/2+5,8);
 const sg=[];const nx=Math.round(L/12);for(let i=0;i<=nx;i++){const x=-L/2+i*L/nx;for(const s of [-1,1])sg.push(xform(G.box(.6,Hh,.6),x,Hh/2,s*Wd/2));sg.push(xform(G.box(.5,1.2,Wd),x,Hh+.6,0));}
 for(const s of [-1,1,0])sg.push(xform(G.box(L,.8,.4),0,Hh-.5,s*Wd/2));for(const s of [-1,1])sg.push(xform(G.box(L,.5,.6),0,Hh-3,s*(Wd/2-.8)));mk(mergeGeometries(sg),M.frame,g);
 const roof=dyn(grp(g,0,0,0));for(let i=0;i<nx;i++){const x=-L/2+(i+.5)*L/nx;mk(G.plane(L/nx,Wd+2),i%3===1?M.skylight:M.roof,roof,x,Hh+1.25,0,-PI/2,0,0);}roof.visible=!SIM.cutaway;WS.roofs.push(roof);
 const crs=[];for(let k=0;k<2;k++){const c=DG(g,-L/4+k*L/2,0,0);for(const s of [-1,1])B(c,.8,Hh-3.2,.8,M.yellow,0,0,s*(Wd/2-.8));B(c,1.2,1.2,Wd-1.6,M.yellow,0,Hh-3.2,0);const tro=DG(c,0,Hh-3.6,0);B(tro,2.2,.8,1.8,M.yellow,0,0,0);const hk=DG(tro,0,0,0);const cab=mk(G.cyl(.02,.02,1,4),M.dark,hk,0,-.5,0);B(hk,6,.25,.3,M.yellow,0,-4,0);crs.push({c,tro,hk,cab,L,Wd,ph:k*3});}WS.pyCranes=crs;
 signPlate(g,'COVERED PIPE YARD','',0,Hh-2,Wd/2+.5,40);for(let i=0;i<nx;i++)for(const z of [-15,15])WS.lampPos.push([cx-L/2+(i+.5)*L/nx,y+Hh-1.5,cz+z]);
 reg(p,g,cx,cz,y,L,Wd,Hh+6);return g;};
BLD.hall=null;
// ===================== new station archetypes =====================
const ret=(h,anim)=>({h,anim});
const tank=(g,x,z,r,h,mat,roof)=>{C(g,r,h,mat||M.white,x,0,z,28);if(roof==='dome')mk(G.sph(r,20,10,0,TAU,0,PI/2),mat||M.white,g,x,h,z);else if(roof!=='float')mk(G.cyl(.4,r,r*.25,28),mat||M.white,g,x,h+r*.125,z);mk(G.tor(r+.05,.04,4,28),M.yellow,g,x,h-.1,z,PI/2,0,0);for(let i=0;i<Math.floor(h/1.2);i++)B(g,.04,.04,.6,M.dark,x+r+.05,i*1.2+.6,z);};
const vessel=(g,x,y,z,r,L,mat,ax)=>{const v=grp(g,x,y,z,ax==='z'?PI/2:0);CX(v,r,L,mat||M.white,0,0,0,24);for(const s of [-1,1])mk(G.sph(r,18,10),mat||M.white,v,s*L/2,0,0,0,0,0).scale.set(.45,1,1);for(const s of [-.35,.35])B(v,.4,y,r*1.4,M.frame,s*L,-y,0);return v;};
const col=(g,x,z,r,h,mat)=>{C(g,r,h,mat||M.white,x,0,z,24);mk(G.sph(r,18,8,0,TAU,0,PI/2),mat||M.white,g,x,h,z);for(let i=1;i<h/6;i++){mk(G.cyl(r+1.1,r+1.1,.12,24,1,true),M.grate,g,x,i*6,z);mk(G.tor(r+1.1,.04,4,24),M.yellow,g,x,i*6+1.05,z,PI/2,0,0);}C(g,.05,h,M.yellow,x+r+.6,0,z,4);};
const stackS=(g,x,z,r,h,mat)=>{C(g,r,h,mat||M.greyD,x,0,z,18);for(let i=1;i<4;i++)mk(G.tor(r+.03,.05,4,18),M.red,g,x,h-i*1.2,z,PI/2,0,0);};
const conv=(g,x0,z0,y0,x1,z1,y1,w)=>{const a=new THREE.Vector3(x0,y0,z0),b=new THREE.Vector3(x1,y1,z1);const Lc=a.distanceTo(b);const m=mk(G.box(w||1.2,.25,Lc),M.dark,g);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),b.clone().sub(a).normalize());const n=Math.max(2,Math.floor(Lc/6));for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(p.y>.4)B(g,.15,p.y,.15,M.frame,p.x,0,p.z);}return m;};
const bldg=(g,x,z,w,h,d,mat)=>{B(g,w,h,d,mat||M.clad,x,0,z);B(g,w+.3,.3,d+.3,M.dark,x,h,z);};
const lattice=(g,x,z,h,w)=>{const t=grp(g,x,0,z);const parts=[];for(const sx of [-1,1])for(const sz of [-1,1]){const a=new THREE.Vector3(sx*w/2,0,sz*w/2),b=new THREE.Vector3(sx*w/8,h,sz*w/8);const Lm=a.distanceTo(b);const gm=G.cyl(.08,.08,Lm,4).clone();gm.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize()),new THREE.Vector3(1,1,1)));parts.push(gm);}
 for(let i=1;i<6;i++){const yy=h*i/6,ww=w*(1-i/6*.75);parts.push(xform(G.box(ww,.08,.08),0,yy,ww/2),xform(G.box(ww,.08,.08),0,yy,-ww/2),xform(G.box(.08,.08,ww),ww/2,yy,0),xform(G.box(.08,.08,ww),-ww/2,yy,0));}
 for(const yy of [h*.62,h*.82])parts.push(xform(G.box(w*1.9,.25,.25),0,yy,0));mk(mergeGeometries(parts),M.steel,t);for(const yy of [h*.62,h*.82])for(const s of [-1,1])C(t,.12,1.2,M.cream,s*w*.9,yy-1.2,0,8);return t;};
const fan=(g,x,y,z,r)=>{const f=DG(g,x,y,z);for(let b=0;b<5;b++){const a=b*TAU/5;mk(G.box(.25,.05,r),M.dark,f,Math.sin(a)*r/2,0,Math.cos(a)*r/2,0,a,0);}return f;};
const hut=(g,x,z)=>{bldg(g,x,z,4,3,3,M.white);mk(G.plane(1,.6),M.win,g,x,2,z+1.51);};
// ---- metals / hardware ----
K.wiredraw=(g)=>{for(let i=0;i<4;i++){const x=-3+i*2;C(g,.7,.9,M.navy,x,0,-2.6,20);const cap=DG(g,x,.9,-2.6);C(cap,.65,.5,M.grey,0,0,0,20);B(g,.4,.4,.5,M.dark,x+.8,.6,-2.6);}C(g,1,1.2,M.dark,-5,0,-2.6,20);CX(g,.03,8,M.chrome,-.5,1.2,-2.2);cabinet(g,4.2,-2.6,-PI/2);const caps=g.children.filter(c=>c.userData.dyn);return ret(2.4,(ph,k,at,dt)=>{caps.forEach((c,i)=>c.rotation.y+=dt*k*(4+i*1.5));});};
K.header=(g)=>{B(g,5,1.6,2.4,M.green||M.navy,0,0,-2.6);B(g,4.6,1.2,2,M.grey,0,1.6,-2.6);const ram=DG(g,0,1.4,-1.3);B(ram,1.2,.6,.8,M.steel,0,0,0);C(g,.9,.3,M.dark,-2.3,2.2,-2.6);const fw=DG(g,2.6,1.6,-3.2);mk(G.cyl(.9,.9,.3,24),M.dark,fw,0,0,0,PI/2,0,0);B(g,.8,1.2,.8,M.blue,-3.2,0,-1.4);return ret(3,(ph,k,at,dt)=>{fw.rotation.z+=dt*k*12;ram.position.x=Math.sin(at*12*k)*.2;});};
K.roller=(g)=>{B(g,3.4,1.3,2.2,M.navy,0,0,-2.6);B(g,2.6,.9,.6,M.steel,0,1.3,-2.2);const d=DG(g,0,1.8,-2.2);B(d,1.2,.3,.5,M.chrome,0,0,0);mk(G.cyl(.4,.6,.8,16),M.grey,g,-1.6,1.3,-3,0,0,0);B(g,.6,.3,2,M.chrome,1.9,1,-1.6,.4);return ret(2.4,(ph,k,at)=>{d.position.x=Math.sin(at*9*k)*.5;});};
K.plating=(g)=>{for(let i=0;i<6;i++){B(g,1.3,1.1,1.6,i%2?M.blue:M.grey,-4+i*1.6,0,-2.6);FLAT(g,1.1,1.4,M.water,-4+i*1.6,1.12,-2.6);}B(g,10,.25,.25,M.yellow,0,3.2,-3.6);B(g,10,.25,.25,M.yellow,0,3.2,-1.6);const hoist=DG(g,0,2.9,-2.6);B(hoist,.8,.4,2.2,M.yellow,0,0,0);const bar=DG(hoist,0,-.2,0);C(bar,.4,1.1,M.grey,0,-1.1,0,12);return ret(3.4,(ph,k)=>{hoist.position.x=-4+Math.floor(ph*6)*1.6;bar.position.y=-.2-Math.abs(Math.sin(ph*6*PI))*1.2;});};
K.sorter=(g)=>{B(g,4,1,1.4,M.white,0,0,-2.4);mk(G.cyl(.9,.5,.9,20),M.steel,g,-2.6,1.2,-2.4);B(g,1.2,1.2,1,M.dark,1.2,1,-2.4);mk(G.plane(.6,.4),M.screen[1],g,1.2,1.7,-1.89);for(let i=0;i<3;i++)B(g,.6,.5,.6,M.blue,-1+i*.9,0,-1.2);const disc=DG(g,-2.6,1.7,-2.4);mk(G.cyl(.8,.8,.08,24),M.chrome,disc,0,0,0);return ret(2.2,(ph,k,at,dt)=>{disc.rotation.y+=dt*k*3;});};
K.threader=(g)=>{B(g,6,1,1.6,M.navy,0,0,-2.6);B(g,1.6,1.6,1.6,M.grey,2.2,1,-2.6);const chuck=DG(g,1.2,1.7,-2.6);mk(G.cyl(.5,.5,.5,16),M.chrome,chuck,0,0,0,0,0,PI/2);CX(g,.17,6,M.scale,-2.5,1.7,-2.6);for(let i=0;i<4;i++)B(g,.15,1.6,.15,M.frame,-5+i*1.2,0,-2.6);cabinet(g,-3.8,-1.2,PI/2);return ret(2.6,(ph,k,at,dt)=>{chuck.rotation.x+=dt*k*8;});};
K.coatline=(g,st)=>{B(g,9,1.4,2.4,M.cream,0,0,-2.6);for(let i=0;i<3;i++)B(g,1.4,2.8,2.6,i===1?M.orange:M.grey,-3+i*3,0,-2.6);const p=CX(g,.17,10,M.fbe,0,1.7,-2.6);const lt=procLight(g,0,2.4,-1.5,0xff7020,10);const ring=mk(G.tor(.4,.08,8,20),M.hot||M.orange,g,-3,1.7,-2.6,0,PI/2,0);return ret(3,(ph,k,at)=>{lt.intensity=k*(3+Math.sin(at*5));p.rotation.x+=k*.05;});};
K.wrap=(g)=>{B(g,5,2.4,2.4,M.grey,0,0,-2.6);C(g,.6,2,M.navy,-1,2.4,-2.6,16);const p=CX(g,.17,9,M.peBlack,0,1.6,-1.2);B(g,1.6,1.2,1,M.dark,2.6,0,-1.2);const spin=DG(g,0,1.6,-1.2);mk(G.tor(.5,.06,6,20),M.peBlack,spin,0,0,0,0,PI/2,0);return ret(3,(ph,k,at,dt)=>{spin.rotation.x+=dt*k*6;});};
K.quench=(g)=>{B(g,8,1,2,M.blue,0,0,-2.6);FLAT(g,7.6,1.6,M.water,0,1.02,-2.6);const e=new Emitter(40,{size:.5,life:1.6,spd:.4,up:1.2,grav:.2,color:0xe8eef2,add:false,alpha:.35,grow:1.5});CX(g,.17,9,M.fbe,0,1.2,-2.6);B(g,1,2.2,1,M.grey,4.4,0,-2.6);return ret(2.4,(ph,k,at,dt)=>{e.update(dt,k*3,g.localToWorld(tmpV.set(0,1.4,-2.6)));});};
K.imm=(g)=>{B(g,6,1.4,1.8,M.white,0,0,-2.6);B(g,2.4,1.6,1.8,M.navy,-1.2,1.4,-2.6);const pl=DG(g,1.2,1.4,-2.6);B(pl,.6,1.6,1.6,M.steel,0,.8,0);C(g,.5,1.4,M.grey,-2.8,2.4,-2.6,16);mk(G.cyl(.55,.2,.6,16),M.grey,g,-2.8,3.8,-2.6);B(g,1.8,1.2,1.2,M.blue,3.6,0,-1.4);return ret(3.2,(ph)=>{pl.position.x=1.2+Math.sin(ph*TAU)*.5;});};
K.winder=(g)=>{B(g,2.6,1,1.4,M.grey,0,0,-2.6);const sp=DG(g,0,1.5,-2.6);mk(G.cyl(.5,.5,.6,16),M.copper,sp,0,0,0,0,0,PI/2);B(g,1,1.4,.8,M.navy,1.8,0,-2.6);cabinet(g,-2.4,-2.6,PI/2,1.6,.7);return ret(2.2,(ph,k,at,dt)=>{sp.rotation.x+=dt*k*10;});};
K.ncrcage=(g)=>{const c=grp(g,0,0,-2.8);for(const s of [-1,1]){mk(G.plane(6,2.6,.6),M.fence,c,0,1.3,s*2.2,0,0,0).castShadow=false;mk(G.plane(4.4,2.6,.6),M.fence,c,s*3,1.3,0,0,PI/2,0).castShadow=false;}FLAT(c,6,4.4,M.hazard,0,.08,0,1);for(let i=0;i<4;i++){B(c,1.1,.8+(i%2)*.4,1,i%2?M.card:M.red,-2+i*1.3,0,-.8);}mk(G.plane(2,.5),new THREE.MeshStandardMaterial({map:tex(signCanvas('HOLD — NONCONFORMING','Do not use','#c81e14','#fff',512,128))}),c,0,2.2,2.22).castShadow=false;return ret(2.6);};
K.dock=(g,st)=>{const big=st.def.fw&&st.def.fw>30;if(big){const n=Math.floor(st.def.fw/12);for(let i=0;i<n;i++){const x=-st.def.fw/2+6+i*12;FLAT(g,3.6,20,M.lineY,x,.07,0,2);B(g,.3,1,.3,M.yellow,x-2,0,-10);B(g,.3,1,.3,M.yellow,x+2,0,-10);}return ret(1.5);}B(g,6,1.2,4,M.concrete,0,0,-2.6);B(g,3.2,.15,2.2,M.steel,0,1.2,-1.2);B(g,.4,2.6,.4,M.yellow,-2.2,0,-.8);B(g,.4,2.6,.4,M.yellow,2.2,0,-.8);mk(G.plane(3.4,.5),M.warn,g,0,2.6,-.58).castShadow=false;return ret(2.8);};
K.racks=(g)=>{for(let r=0;r<2;r++){const z=-1.8-r*2.6;for(let i=0;i<4;i++){B(g,.12,9,.12,M.blue,-4+i*2.7,0,z-.5);B(g,.12,9,.12,M.blue,-4+i*2.7,0,z+.5);}for(let lv=0;lv<5;lv++){B(g,8.2,.14,.08,M.orange,-.0,1+lv*1.8,z-.5);B(g,8.2,.14,.08,M.orange,0,1+lv*1.8,z+.5);for(let i=0;i<3;i++)if(Math.random()<.85)B(g,1.1,1,1,[M.card,M.wood,M.blue,M.grey][(i+lv+r)%4],-2.65+i*2.7,1.14+lv*1.8,z);}}return ret(9.5);};
K.crating=(g)=>{B(g,4,.9,2,M.wood,0,0,-2.6);for(let i=0;i<3;i++)B(g,1.6,1.4,1.6,M.wood,-4+i*2,0,-4.6);B(g,2,.05,1,M.white,0,.9,-2.6);C(g,.04,1.4,M.dark,-1.6,.9,-2.6,6);B(g,1.8,1.8,1.6,M.wood,3.4,0,-2);return ret(2);};
K.pipeyard=(g)=>{for(let s=0;s<3;s++){const z=-1-s*2.4;for(let r=0;r<3;r++)for(let i=0;i<5-r;i++)CX(g,.17,7,[M.fbe,M.peBlack,M.steel][s],0,.25+r*.3,z+i*.36+r*.18-.7,10);B(g,.2,.2,2.2,M.wood,-3,0,z);B(g,.2,.2,2.2,M.wood,3,0,z);}return ret(1.2);};
K.pipestack=(g,st)=>{const v=st.def.v;const W=st.def.fw||40,Dp=st.def.fd||40;const mat=v==='coated'?M.fbe:v==='plastic'?M.peBlack:M.steel;const r=v==='plastic'?.16:.3;const geo=G.cyl(r,r,11,12).clone().rotateZ(PI/2);const pos=[];
 for(let b=0;b<4;b++){const z=-Dp/2+5+b*(Dp-10)/3;for(let rr=0;rr<4;rr++)for(let i=0;i<10-rr;i++)pos.push([-W/2+6+((i*2.1*r)+(rr*r))%(W-12),r+.25+rr*r*1.75,z+(i%2)*.1]);for(const x of [-W/2+6,0,W/2-6])B(g,W*.3,.25,.4,M.wood,x,0,z);}
 const im=new THREE.InstancedMesh(geo,mat,pos.length);const m4=new THREE.Matrix4();pos.forEach((q,i)=>{m4.makeTranslation(q[0],q[1],q[2]);im.setMatrixAt(i,m4);});im.castShadow=true;im.receiveShadow=true;g.add(im);im.userData.keep=true;
 if(v==='plastic')for(let i=0;i<4;i++)mk(G.tor(1.1,.45,10,24),M.pe,g,W/2-4,1.2+i*.9,-Dp/2+4,PI/2,0,0);return ret(4);};
K.scale=(g,st)=>{const L=st.def.fw||8;FLAT(g,L,3.4,M.steel,0,.12,0,2);B(g,L,.12,.15,M.yellow,0,0,-1.75);B(g,L,.12,.15,M.yellow,0,0,1.75);hut(g,-L/2-3,-3);mk(G.plane(1.4,.9),M.screen[2],g,L/2+1,1.6,1.8,0,-PI/2,0);B(g,.2,1.6,.2,M.dark,L/2+1,0,1.8);return ret(1.5);};
K.office=(g,st)=>{const v=st.def.v;for(let i=0;i<3;i++)for(let j=0;j<2;j++){const x=-3+i*3,z=-1.8-j*2.2;B(g,1.6,.75,.8,M.wood,x,0,z);mk(G.plane(.6,.38),M.screen[(i+j)%4],g,x,1.05,z-.2);B(g,.5,.5,.5,M.dark,x,0,z+.7);}if(v==='gate')hut(g,0,-2.5);B(g,.1,2.2,4.4,M.glassT||M.glass,4.6,0,-2.8);return ret(2.4);};
K.receiving=(g)=>{B(g,5,.9,3,M.steel,0,0,-2.6);for(let i=0;i<3;i++)B(g,1.1,1,1.1,M.card,-1.6+i*1.4,.9,-2.6);B(g,1.2,1,.6,M.white,3.4,0,-1.4);mk(G.plane(.5,.35),M.screen[0],g,3.4,1.4,-1.09);return ret(2);};
K.stockyard=(g)=>{for(let s=0;s<3;s++){for(let r=0;r<3;r++)for(let i=0;i<4-r;i++)CX(g,.14,7,s===2?M.steel:M.scale,0,.2+r*.26,-1.4-s*1.6+i*.3+r*.15-.5,8);}for(let i=0;i<3;i++)mk(G.tor(.8,.35,10,20),M.steel,g,-4.2,.8,-1.6-i*1.4,0,PI/2,0);B(g,1.6,.4,6,M.wood,4,0,-3);return ret(1.5);};
K.chemstore=(g)=>{B(g,7,.3,4,M.yellow,0,0,-2.8);for(let i=0;i<3;i++){B(g,1.1,1.1,1.1,M.white,-2.4+i*1.6,.3,-2.6);B(g,1.14,.12,1.14,M.dark,-2.4+i*1.6,1.4,-2.6);}for(let i=0;i<4;i++)C(g,.3,.9,[M.blue,M.red,M.green||M.blue,M.yellow][i],2.4+((i%2)*.7),.3,-2-(i>>1)*.7,12);mk(G.plane(2.2,.5),M.warn,g,0,2.4,-.8).castShadow=false;return ret(2.6);};
K.stores=(g)=>{for(let i=0;i<4;i++){B(g,.08,2.4,1,M.grey,-3+i*2,0,-3.2);for(let l=0;l<4;l++)B(g,1.9,.05,1,M.grey,-2+i*2-1,.4+l*.6,-3.2);}B(g,2.4,1,1,M.wood,2.6,0,-1.6);return ret(2.6);};
K.grinder=(g,st)=>{B(g,3.6,1.1,2.2,M.navy,0,0,-2.6);B(g,3.4,1.4,2,M.grey,0,1.1,-2.6);const w=DG(g,.6,1.9,-2.4);mk(G.cyl(.55,.55,.25,24),M.white,w,0,0,0,PI/2,0,0);mk(G.plane(1.6,.9),M.glassT||M.glass,g,0,1.8,-1.59);const sp=new Emitter(50,{size:.03,life:.3,spd:2,up:.5,spread:.8,color:0xffa030});return ret(2.6,(ph,k,at,dt)=>{w.rotation.z+=dt*k*30;sp.update(dt,k*60,g.localToWorld(tmpV.set(.6,1.4,-2.2)));});};
K.loop=(g)=>{pipeRun(g,[[-4.5,1.2,-1.4],[4.5,1.2,-1.4],[4.5,1.2,-4],[-4.5,1.2,-4],[-4.5,1.2,-1.4]],.25,M.steel);for(let i=0;i<3;i++)CX(g,.32,.7,M.blue,-2+i*2,1.2,-1.4,16);B(g,1.6,2.4,1.2,M.white,3,0,-4.6);for(const x of [-4,4])B(g,.2,1.2,.2,M.frame,x,0,-1.4),B(g,.2,1.2,.2,M.frame,x,0,-4);return ret(2.4);};
// ---- oil & gas ----
K.pumpjack=(g,st)=>{const units=[];const n=st.def.fw?6:1;for(let i=0;i<n;i++){const x=-16+i*6.5,z=(i%2)*6-3;const u=grp(g,x,0,z);B(u,4.6,.4,1.4,M.concrete,0,0,0);for(const s of [-1,1])B(u,.2,3.2,.2,M.frame,0,.4,s*.45);const beam=DG(u,0,3.7,0);B(beam,5,.35,.3,M.navy||M.blue,0,0,0);mk(G.cyl(.7,.7,.25,20,1),M.navy||M.blue,beam,2.5,-.5,0,PI/2,0,0);const crank=DG(u,-1.8,1.3,0);B(crank,1.6,.3,.4,M.dark,0,0,0);C(u,.1,1.2,M.steel,2.6,0,0,8);B(u,.6,.5,.6,M.green||M.blue,-2.4,.4,.6);units.push({beam,crank});}
 return ret(5,(ph,k,at)=>{units.forEach((u,i)=>{const a=at*1.2*k+i;u.crank.rotation.z=a;u.beam.rotation.z=Math.sin(a)*.22;});});};
K.wellhead=(g,st)=>{for(let i=0;i<4;i++){const x=-9+i*6;const w=grp(g,x,0,-2);B(w,2,.2,2,M.concrete,0,0,0);C(w,.25,1.8,M.red,0,.2,0,12);for(let j=0;j<3;j++)mk(G.cyl(.32,.32,.12,12),M.red,w,0,.6+j*.4,0);CX(w,.1,1.4,M.red,.7,1.6,0,8);mk(G.cyl(.25,.25,.06,16),M.yellow,w,0,2.1,0,PI/2,0,0);}pipeRun(g,[[-9,1.6,-1],[9,1.6,-1],[12,1.6,4]],.12,M.steel);B(g,6,1.2,3,M.frame,10,0,6);return ret(2.6);};
K.separator=(g,st)=>{const three=st.def.v==='3ph';vessel(g,0,1.6,0,1.1,three?8:6,M.white);C(g,.15,2.4,M.steel,0,2.6,0,8);mk(G.cyl(.25,.25,.5,12),M.red,g,0,5,0);B(g,three?9:7,.15,3,M.grate,0,1.6,2.2);hut(g,-6,4);pipeRun(g,[[3,1.6,0],[5,1.6,0],[5,.5,3]],.1,M.steel);return ret(3.6);};
K.heater=(g,st)=>{const fired=st.def.v==='fired';if(fired){B(g,8,8,6,M.greyD,0,0,0);B(g,8.4,.4,6.4,M.dark,0,8,0);mk(G.cyl(1.6,2.2,2,4),M.greyD,g,0,9.2,0,0,PI/4,0);stackS(g,0,0,.8,24);const lt=procLight(g,0,1.4,3.2,0xff7a2a,14);for(let i=0;i<4;i++)mk(G.plane(.4,.3),M.glowFurn||M.hot,g,-2.4+i*1.6,.8,3.01);return ret(12,(ph,k,at)=>{lt.intensity=k*(5+Math.sin(at*7))*1.5;});}
 C(g,1.4,6,M.white,0,0,0,20);mk(G.sph(1.4,16,8,0,TAU,0,PI/2),M.white,g,0,6,0);stackS(g,1.6,0,.25,8);const lt=procLight(g,1,1,1.6,0xff7a2a,8);return ret(7,(ph,k)=>{lt.intensity=k*2.5;});};
K.tanks=(g,st)=>{const v=st.def.v;if(v==='crude'){tank(g,-10,-4,7,12,M.white,'float');tank(g,8,-4,7,12,M.white,'float');vessel(g,0,1.8,8,1.4,8,M.cream);return ret(13);}
 if(v==='clearwell'){B(g,24,4,16,M.wallConc,0,-1,0);FLAT(g,23,15,M.concrete,0,3.05,0,4);for(let i=0;i<4;i++)C(g,.4,.8,M.dark,-8+i*5,3,0,8);return ret(4);}
 for(let i=0;i<4;i++)tank(g,-9+i*5,-3,2,6,M.cream||M.white,'cone');B(g,4,2,2.6,M.white,8,0,5);pipeRun(g,[[-9,5.6,-3],[6,5.6,-3]],.1,M.steel);B(g,22,.5,9,M.wallConc,-1.5,0,-3);return ret(7);};
K.flare=(g)=>{const h=26;C(g,.45,h,M.greyD,0,0,0,14);for(let a=0;a<3;a++){const ang=a*TAU/3;const x=Math.cos(ang)*8,z=Math.sin(ang)*8;const m=mk(G.cyl(.03,.03,Math.hypot(8,h-2),4),M.steel,g,x/2,(h-2)/2,z/2);m.lookAt(0,h,0);m.rotateX(PI/2);}vessel(g,4,1.4,6,1,4,M.white);
 const fl=dyn(mk(G.cyl(.05,.6,2.6,10,1,true),M.molten||M.hot,g,0,h+1.3,0));fl.castShadow=false;const lt=procLight(g,0,h+2,0,0xffa040,40);return ret(h+3,(ph,k,at)=>{const s=.6+k*.7+Math.sin(at*13)*.15;fl.scale.set(s,s+.2*Math.sin(at*9),s);lt.intensity=3+k*6;});};
K.pumpstation=(g,st)=>{const v=st.def.v;bldg(g,-4,-2,10,5,7,M.clad);for(let i=0;i<3;i++){C(g,.5,1,M.blue,4+i*2.4,0,-3,14);B(g,1,.6,.8,M.navy,4+i*2.4,1,-3);}pipeRun(g,[[3.4,.8,-1],[11,.8,-1]],.25,M.blue);
 if(v==='hs'){C(g,.9,22,M.white,-14,0,6,16);mk(G.sph(5,20,14),M.white,g,-14,26,6);mk(G.plane(6,1.6),new THREE.MeshStandardMaterial({map:tex(signCanvas('MANUFACTURING POINT','water utility','#ffffff','#1b4a7a',512,128))}),g,-14,26,11.01).castShadow=false;return ret(31);}
 if(v==='intake'){B(g,12,1.2,6,M.wallConc,0,-1,6);FLAT(g,11,5,M.water,0,.2,6,2);}if(v==='swd'){C(g,.3,2.5,M.red,10,0,4,10);}return ret(5.5);};
K.slugcatcher=(g)=>{for(let i=0;i<5;i++)CX(g,.7,30,M.white,0,1.2,-6+i*2.4,16);for(const x of [-14,0,14])B(g,.4,.9,13,M.concrete,x,0,-1.2);CZ(g,.9,13,M.white,15.5,1.8,-1.2,16);return ret(3);};
K.column=(g,st)=>{const v=st.def.v;const h=v==='cdu'?42:v==='vdu'?32:v==='cryo'?30:22;col(g,-3,-2,v==='cdu'?2.4:v==='vdu'?3.2:1.6,h,M.white);if(v==='amine'||v==='teg')col(g,4,-3,1.2,16,M.white);if(v==='cryo'){B(g,6,8,4,M.cladDark,5,0,3);C(g,.9,2,M.navy,5,8,3,16);}if(v==='cdu')for(let i=0;i<4;i++)col(g,6,-6+i*4,.6,10,M.white);
 pipeRun(g,[[-3,h-2,-2],[-3,h+1.5,-2],[3,h+1.5,-2],[3,4,3]],.25,M.steel);B(g,8,4,4,M.frame,6,0,5);for(let i=0;i<3;i++)C(g,.45,1,M.blue,4+i*1.5,0,7.5,12);return ret(h+2);};
K.compressor=(g,st)=>{for(let i=0;i<3;i++){const z=-6+i*6;B(g,8,1,3,M.concrete,0,0,z);B(g,4,2,2.4,M.green||M.navy,-1.6,1,z);B(g,3,1.6,2,M.grey,2.4,1,z);for(let c=0;c<3;c++)CZ(g,.35,1.4,M.grey,1.4+c*1,2.2,z+1.4,12);stackS(g,-3,z,.25,7);}bldg(g,0,0,14,7,20,M.clad);return ret(8);};
K.meterrun=(g)=>{for(let i=0;i<3;i++)CX(g,.3,10,M.steel,0,1,-3+i*2.4,16);for(let i=0;i<3;i++){mk(G.cyl(.45,.45,.6,16),M.navy||M.blue,g,0,1,-3+i*2.4,0,0,PI/2);B(g,.4,.5,.4,M.white,0,1.6,-3+i*2.4);}hut(g,7,2);C(g,.3,2.4,M.white,-6,0,3,10);return ret(2.4);};
K.pig=(g)=>{const v=vessel(g,0,1.4,0,.75,7,M.red);mk(G.cyl(.9,.9,.3,20),M.yellow,g,-4.4,1.4,0,0,0,PI/2);CX(g,.45,12,M.steel,8,1.4,0,14);B(g,1,1.2,1,M.dark,2,0,1.6);return ret(2.6);};
K.bullet=(g)=>{for(let i=0;i<3;i++)vessel(g,0,2.4,-7+i*7,1.8,16,M.white);B(g,6,.4,3,M.concrete,12,0,0);B(g,.3,4,.3,M.frame,12,0,-1);B(g,4,.3,.3,M.frame,12,4,-1);return ret(4.6);};
K.reactor=(g,st)=>{const sru=st.def.v==='sru';if(sru){vessel(g,-2,2,-2,1.6,10,M.cream);for(let i=0;i<3;i++)vessel(g,-4+i*4,2,4,1,3.6,M.white);stackS(g,8,0,.8,30);return ret(31);}C(g,1.8,14,M.grey,-3,0,-2,20);mk(G.sph(1.8,16,8),M.grey,g,-3,14,-2);mk(G.sph(1.8,16,8),M.grey,g,-3,0,-2);C(g,1.4,12,M.grey,3,0,-2,20);mk(G.sph(1.4,16,8,0,TAU,0,PI/2),M.grey,g,3,12,-2);B(g,7,7,5,M.greyD,2,0,5);stackS(g,2,5,.6,18);return ret(18);};
K.fcc=(g)=>{C(g,3.2,22,M.cream||M.white,-4,6,0,24);mk(G.sph(3.2,20,10),M.cream||M.white,g,-4,28,0);C(g,2.4,16,M.cream||M.white,5,14,0,24);mk(G.sph(2.4,18,10),M.cream||M.white,g,5,30,0);C(g,.7,30,M.steel,1,0,0,12);B(g,16,6,8,M.frame,0,0,0);for(let l=1;l<5;l++)B(g,16,.2,8,M.grate,0,6+l*5,0);stackS(g,-11,4,1,40);return ret(41);};
K.loadrack=(g)=>{B(g,20,.4,10,M.concrete,0,0,0);for(let i=0;i<4;i++)B(g,.4,7,.4,M.frame,-9+i*6,0,-4.5),B(g,.4,7,.4,M.frame,-9+i*6,0,4.5);B(g,20,.4,10,M.alu,0,7,0);for(let i=0;i<3;i++){C(g,.15,4,M.steel,-6+i*6,3,0,6);const t=grp(g,-6+i*6,0,0);CX(t,1.2,8,M.white,0,1.8,0,16);}for(let i=0;i<4;i++)tank(g,-18+i*6,-14,2.5,8,M.white,'cone');return ret(8);};
K.regulator=(g,st)=>{B(g,12,.3,6,M.concrete,0,0,0);for(let i=0;i<3;i++){CX(g,.2,10,M.yellow,0,.9,-1.6+i*1.6,12);mk(G.sph(.45,12,10),M.blue,g,-1,1.2,-1.6+i*1.6);mk(G.cyl(.35,.35,.5,12),M.blue,g,1.6,1.4,-1.6+i*1.6);}if(st.def.v==='gate'){hut(g,-8,3);C(g,.6,2.2,M.white,7,0,3,12);B(g,3,3,3,M.clad,-8,0,-4);}const fence=(a,b,c,d)=>{const Lf=Math.hypot(c-a,d-b);mk(G.plane(Lf,2.2,.6),M.fence,g,(a+c)/2,1.1,(b+d)/2,0,-Math.atan2(d-b,c-a),0).castShadow=false;};fence(-7,-3.5,7,-3.5);fence(-7,3.5,7,3.5);return ret(2.6);};
K.trench=(g)=>{B(g,20,.8,1.2,M.sand||M.gravel,0,-.4,0);FLAT(g,20,1,M.dark,0,.01,0,4);CX(g,.08,20,M.yellow,0,-.2,0,8);for(let i=0;i<3;i++)B(g,1.2,1.4,.15,M.steel,-6+i*6,-1,.65);B(g,4,.9,2,M.yellow,-8,0,4);B(g,2,1,1.4,M.grey,4,0,4);const arm=DG(g,-8,1.4,4);B(arm,.4,.4,4,M.yellow,0,0,-2);return ret(2,(ph,k,at)=>{arm.rotation.x=-.4+Math.sin(at*.8)*.3*k;});};
K.meterset=(g)=>{bldg(g,0,-3,10,4.5,6,M.clad);for(let i=0;i<5;i++){const x=-4+i*2;C(g,.05,1.1,M.yellow,x,0,1,6);B(g,.5,.55,.35,M.grey,x,1.1,1);}B(g,4,.9,1.4,M.steel,3,0,2.4);return ret(5);};
K.rectifier=(g)=>{B(g,1.2,1.8,.8,M.grey,0,0,-1.6);C(g,.06,2.5,M.dark,1.2,0,-1.6,6);for(let i=0;i<5;i++)C(g,.06,.9,M.yellow,-6+i*3,0,2,6);B(g,.6,.6,.6,M.white,0,1.8,-1.6);return ret(2.6);};
K.lng=(g)=>{C(g,13,16,M.white,0,0,0,40);mk(G.sph(13,32,10,0,TAU,0,PI/5),M.white,g,0,13.4,0);for(let i=0;i<3;i++){const x=17,z=-6+i*6;B(g,3,6,3,M.alu,x,0,z);for(let f=0;f<6;f++)B(g,.06,5.8,2.8,M.alu,x-1.4+f*.55,0,z);}stackS(g,-16,10,.4,10);return ret(18);};
K.depot=(g,st)=>{const v=st.def.v;bldg(g,0,-6,18,6,10,M.clad);for(let i=0;i<4;i++)mk(G.plane(3.4,4),M.grate,g,-6+i*4,2,-.98).castShadow=false;const cols=v==='line'?[0xf0f0f0,0xf0f0f0]:v==='fuel'?[0xd8462b]:[0xf5c400,0xf0f0f0];for(let i=0;i<4;i++){const t=grp(g,-7+i*4.6,0,5);B(t,2,1.6,4.6,new THREE.MeshStandardMaterial({color:cols[i%cols.length],roughness:.5}),0,.5,0);B(t,2,1.1,1.6,M.white,0,2.1,1.4);if(v==='line'&&i<2){const bm=DG(t,0,2.6,-1);B(bm,.3,.3,4,M.white,0,0,-1.6);B(bm,.9,1,.9,M.yellow,0,.4,-3.4);}}
 if(v==='fuel'){B(g,8,.3,4,M.concrete,0,0,12);for(let i=0;i<2;i++)B(g,.6,1.6,.4,M.red,-2+i*4,0,12);B(g,9,.4,5,M.white,0,4.4,12);for(const x of [-4,4])C(g,.15,4.4,M.white,x,0,12);}if(v==='wash'){B(g,6,5,12,M.clad,10,0,4);mk(G.plane(4,4),M.black,g,10,2,10.01);}return ret(6.5);};
// ---- water & wastewater ----
K.basin=(g,st)=>{const aer=st.def.v==='aer';const W=st.def.fw||30,Dd=st.def.fd||24;B(g,W,1.6,Dd,M.wallConc,0,-.6,0);FLAT(g,W-1,Dd-1,M.water,0,.95,0,4);for(let i=1;i<3;i++)B(g,.4,1.7,Dd,M.wallConc,-W/2+i*W/3,-.6,0);B(g,W,.15,1.2,M.grate,0,1.05,Dd/2+.6);
 const e=aer?new Emitter(120,{size:.6,life:1.4,spd:.25,up:.4,grav:0,color:0xd8e4e0,add:false,alpha:.35,grow:1.6,spread:8}):null;const pads=[];if(!aer)for(let i=0;i<3;i++){const p=DG(g,-W/3+i*W/3,1.4,0);for(let b=0;b<4;b++)B(p,.3,.2,3,M.dark,0,0,0,b*PI/4);pads.push(p);}
 if(aer)bldg(g,W/2+5,0,6,4,8,M.clad);return ret(2,(ph,k,at,dt)=>{if(e)e.update(dt,k*40,g.localToWorld(tmpV.set(Math.random()*W-W/2,1,Math.random()*Dd-Dd/2)));pads.forEach(p=>p.rotation.y+=dt*k*.6);});};
K.clarifier=(g,st)=>{const n=st.def.v==='sed'?0:2;const out=[];if(n===0){B(g,26,2,18,M.wallConc,0,-1,0);FLAT(g,25,17,M.water,0,.95,0,4);const br=DG(g,0,1.2,0);B(br,1.2,.6,18,M.steel,0,0,0);out.push(br);return ret(2,(ph,k,at)=>{br.position.x=Math.sin(at*.05)*12;});}
 for(let i=0;i<2;i++){const x=-7+i*14;C(g,6.5,1.6,M.wallConc,x,-.6,0,40);mk(G.cyl(6.2,6.2,.02,40),M.water,g,x,1,0);const br=DG(g,x,1.3,0);B(br,6.4,.5,.8,M.steel,3.2,0,0);C(br,.6,.8,M.grey,0,0,0,12);out.push(br);}return ret(2.4,(ph,k,at,dt)=>{out.forEach(b=>b.rotation.y+=dt*k*.08);});};
K.filter=(g)=>{for(let i=0;i<6;i++){const x=-10+i*4;B(g,3.4,2.4,7,M.wallConc,x,-1,-1);FLAT(g,3,6.4,M.water,x,1.38,-1,2);}B(g,26,4,4,M.clad,-1,0,5);for(let i=0;i<6;i++)mk(G.plane(.6,.4),M.screen[i%4],g,-10+i*4,1.8,7.01);return ret(4.2);};
K.uv=(g,st)=>{bldg(g,0,-2,12,4.5,8,M.clad);for(let i=0;i<4;i++)CX(g,.6,3,M.chrome,-4+i*2.6,1.2,3.6,16);pipeRun(g,[[-8,1.2,3.6],[8,1.2,3.6]],.4,M.blue);if(st.def.v==='wt')for(let i=0;i<2;i++)C(g,1.2,3,M.white,8+i*3,0,-5,16);return ret(4.6);};
K.screen=(g)=>{B(g,10,1.6,6,M.wallConc,0,-.6,0);for(let i=0;i<3;i++){const x=-3+i*3;B(g,1.6,4,.6,M.grey,x,0,-1);B(g,1.6,.3,2,M.steel,x,4,-.2);}C(g,2.4,1.6,M.wallConc,7,0,2,24);bldg(g,0,-6,10,5,5,M.clad);return ret(5);};
K.digester=(g)=>{for(let i=0;i<2;i++){const x=-8+i*15;C(g,6,10,M.cream||M.white,x,0,-2,32);mk(G.sph(6,24,8,0,TAU,0,PI/4),M.greyD,g,x,10,-2);}mk(G.sph(4,20,14),M.white,g,8,4,9);bldg(g,-6,10,10,5,6,M.clad);stackS(g,-12,10,.25,7);const fl=dyn(mk(G.cyl(.04,.3,1.2,8,1,true),M.molten||M.hot,g,-12,7.6,10));const lt=procLight(g,-12,8,10,0xffa040,10);return ret(12,(ph,k,at)=>{fl.scale.y=.8+Math.sin(at*11)*.2;lt.intensity=1.5;});};
// ---- power ----
K.gt=(g)=>{bldg(g,0,0,26,9,12,M.cladDark);B(g,6,4,5,M.grey,-15,0,0);mk(G.plane(5,3.6),M.grate,g,-18.01,2.2,0,0,-PI/2,0).castShadow=false;CX(g,1.6,10,M.grey,2,5,0,24);B(g,4,7,6,M.cladDark,14,0,0);stackS(g,16,-5,.5,12);return ret(10);};
K.hrsg=(g)=>{B(g,10,22,8,M.cream||M.white,0,0,0);B(g,10.6,.6,8.6,M.dark,0,22,0);for(let l=1;l<4;l++)B(g,10.6,.2,1.2,M.grate,0,l*6,4.6);stackS(g,8,0,2.2,40);B(g,1,10,1,M.frame,8,40,0);mk(G.plane(2,1),M.screen[3],g,8,6,2.21).castShadow=false;CX(g,1,6,M.white,-4,24,0,16);return ret(41);};
K.steamturbine=(g)=>{bldg(g,0,0,24,10,12,M.cladDark);CX(g,1.4,12,M.grey,-2,5,0,24);CX(g,1.8,5,M.navy||M.blue,8,5,0,24);B(g,10,4,6,M.greyD,-2,0,0);return ret(10.5);};
K.coolingtower=(g,st)=>{const big=st.def.v==='pg';const W=big?28:16;B(g,W,8,10,M.cladDark,0,0,0);B(g,W+.4,.4,10.4,M.dark,0,8,0);const fans=[];for(let i=0;i<(big?3:2);i++){const x=-W/2+W*(i+.5)/(big?3:2);C(g,3,2.6,M.cladDark,x,8.3,0,28);fans.push(fan(g,x,9.6,0,2.6));}mk(G.plane(W-1,3),M.grate,g,0,1.8,5.02).castShadow=false;
 const ems=fans.map(()=>new Emitter(50,{size:7,life:6,spd:.5,up:1.6,grav:.25,color:0xf2f5f7,add:false,alpha:.26,grow:2.4,drag:.05}));return ret(11,(ph,k,at,dt)=>{fans.forEach((f,i)=>{f.rotation.y+=dt*(.5+k*4);ems[i].update(dt,k*1.6,f.getWorldPosition(tmpV).setY(tmpV.y+.5));});});};
K.xfmr=(g,st)=>{const n=st.def.v==='gsu'?2:st.def.v==='auto'?2:1;for(let i=0;i<n;i++){const x=-6+i*12;B(g,7,1,6,M.wallConc,x,0,0);B(g,4,3.6,3,M.greyD,x,1,0);for(let f=0;f<8;f++)B(g,.06,2.6,1,M.greyD,x-1.8+f*.5,1.3,1.9);for(let b=0;b<3;b++){C(g,.14,1.6,M.cream||M.white,x-1+b,4.6,-.6,10);for(let r=0;r<6;r++)mk(G.cyl(.24,.24,.07,12),M.cream||M.white,g,x-1+b,4.7+r*.22,-.6);}C(g,.6,1.6,M.greyD,x+1.6,4.6,.8,14);}return ret(6.6);};
K.solar=(g,st)=>{const W=st.def.fw||40,Dd=st.def.fd||30;const geo=G.box(2,.05,W-4);const n=Math.floor(Dd/3.2);const rows=[];const im=new THREE.InstancedMesh(geo,M.solar,n*2);const m4=new THREE.Matrix4();g.add(im);im.userData.dynInst=true;im.castShadow=true;
 for(let i=0;i<n;i++){const z=-Dd/2+1.6+i*3.2;CX(g,.08,W-4,M.steel,0,1.8,z,6);for(let j=0;j<4;j++)C(g,.06,1.8,M.steel,-W/2+2+j*(W-4)/3,0,z,6);rows.push(z);}B(g,3,2.6,2.4,M.white,W/2+3,0,0);const q=new THREE.Quaternion(),e=new THREE.Euler();
 return ret(2.6,(ph,k,at)=>{const h=SIM.clock().hh;const tilt=Math.max(-.8,Math.min(.8,(h-12)/6*.8));rows.forEach((z,i)=>{for(const s of [-1,1]){q.setFromEuler(e.set(0,0,tilt));m4.compose(tmpV.set(s*.0+0,1.9,z),q,new THREE.Vector3(1,1,1));im.setMatrixAt(i*2+(s>0?1:0),m4);}});im.instanceMatrix.needsUpdate=true;});};
K.wind=(g,st)=>{const rot=[];for(let i=0;i<4;i++){const x=-15+i*10,z=(i%2)*8-4;C(g,1.2,1,M.concrete,x,0,z,16);mk(G.cyl(.7,1.4,50,16),M.white,g,x,0,z).position.y=25;B(g,2.4,2.4,6,M.white,x,51,z+.4);const r=DG(g,x,51,z+3.6);mk(G.sph(.9,12,10),M.white,r,0,0,0);for(let b=0;b<3;b++){const a=b*TAU/3;const bl=mk(G.box(1,22,.25),M.white,r,Math.sin(a)*11,Math.cos(a)*11,0,0,0,-a);bl.castShadow=true;}rot.push(r);}
 return ret(64,(ph,k,at,dt)=>{const w=SIM.st.PG8?SIM.st.PG8.tags[0].pv:8;rot.forEach((r,i)=>r.rotation.z-=dt*(.2+Math.min(1.6,w*.12))*(k?1:.3));});};
K.switchyard=(g,st)=>{const hv=st.def.v==='hv';const W=st.def.fw||40,Dd=st.def.fd||30;FLAT(g,W,Dd,M.gravel,0,.06,0,6);const nb=hv?6:4;for(let i=0;i<nb;i++){const x=-W/2+5+i*(W-10)/(nb-1);for(let ph=0;ph<3;ph++){const z=-6+ph*3;C(g,.15,hv?4:2.6,M.steel,x,0,z,8);C(g,.25,hv?2.2:1.4,M.cream||M.white,x,hv?4:2.6,z,10);B(g,1.4,1.6,1,M.greyD,x+2,0,z);}}
 for(const z of [-9,9])B(g,W-6,.3,.3,M.steel,0,hv?10:7,z);for(let i=0;i<4;i++){const x=-W/2+4+i*(W-8)/3;for(const z of [-9,9])B(g,.4,hv?10:7,.4,M.steel,x,0,z);}if(!hv){B(g,12,3.6,4,M.grey,8,0,10);B(g,4,3.4,3,M.greyD,-10,0,9);}return ret(hv?11:8);};
K.tower=(g,st)=>{const W=st.def.fw||40;const tw=[lattice(g,-W/2+4,0,30,6),lattice(g,W/2-4,0,30,6)];const pts=[];for(const yy of [30*.62-1.2,30*.82-1.2])for(const s of [-1,1]){const a=new THREE.Vector3(-W/2+4+s*0,yy,s*5.4),b=new THREE.Vector3(W/2-4,yy,s*5.4);const curve=new THREE.QuadraticBezierCurve3(a,new THREE.Vector3(0,yy-3,s*5.4),b);mk(new THREE.TubeGeometry(curve,20,.04,4),M.dark,g);}return ret(30);};
K.pole=(g,st)=>{const W=st.def.fw||40;for(let i=0;i<5;i++){const x=-W/2+3+i*(W-6)/4;C(g,.18,12,M.wood,x,0,0,8);B(g,3,.15,.15,M.wood,x,11,0);for(const s of [-1,0,1])C(g,.06,.3,M.cream||M.white,x+s*1.3,11.1,0,6);if(i%2)C(g,.4,1.1,M.grey,x,9,.4,12);}for(const s of [-1,0,1]){const a=new THREE.Vector3(-W/2+3+s*1.3,11.4,0),b=new THREE.Vector3(W/2-3+s*1.3,11.4,0);mk(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a,new THREE.Vector3(s*1.3,10.5,0),b),16,.02,4),M.dark,g);}B(g,1.4,1,1,M.greyD,0,0,3);return ret(12.4);};
K.gantry=(g)=>ret(4);
// ---- building materials ----
K.logyard=(g)=>{for(let p=0;p<3;p++){const z=-3-p*3;for(let r=0;r<3;r++)for(let i=0;i<6-r;i++)CX(g,.28+Math.random()*.08,6+Math.random()*2,M.wood,-4+p*.4,.3+r*.5,z+i*.55+r*.27-1.4,10);}B(g,3,2.4,3,M.yellow,4,0,-2);const arm=DG(g,4,2.4,-2);B(arm,.4,.4,5,M.yellow,0,0,-2.5);mk(G.tor(1.2,.25,8,20),M.dark,g,0,1.4,2,0,PI/2,0);return ret(3,(ph,k,at)=>{arm.rotation.y=Math.sin(at*.6)*.8*k;});};
K.headrig=(g)=>{B(g,10,.6,1.4,M.dark,0,0,-1.4);const car=DG(g,0,.6,-1.4);B(car,3,1,1.2,M.grey,0,0,0);CX(car,.35,4,M.wood,0,1.3,0,12);B(g,2,5,1.6,M.navy||M.blue,0,0,-3.6);for(const y of [.6,4.4])mk(G.cyl(.9,.9,.3,24),M.grey,g,0,y,-3.6,PI/2,0,0);B(g,.05,3.8,.25,M.chrome,.9,.6,-2.9);return ret(5.5,(ph,k)=>{car.position.x=Math.sin(ph*TAU)*4*k;});};
K.edger=(g)=>{B(g,6,1.2,2.4,M.navy||M.blue,0,0,-2.6);B(g,6,.2,3,M.dark,0,1.2,-1);for(let i=0;i<3;i++)mk(G.cyl(.5,.5,.05,24),M.chrome,g,-1+i,1.6,-2.6,PI/2,0,0);B(g,1.2,1,1,M.white,-3.6,1.4,-2.6);return ret(2.4);};
K.trimmer=(g)=>{B(g,9,1,1.4,M.dark,0,0,-1.6);for(let i=0;i<8;i++){const x=-4+i*1.15;mk(G.cyl(.35,.35,.04,16),M.chrome,g,x,1.4,-2.6,PI/2,0,0);B(g,.9,1.6,1,M.wood,x,0,-4.4);}return ret(2.4);};
K.drykiln=(g)=>{bldg(g,0,-3,12,6,8,M.alu||M.grey);mk(G.plane(5,5),M.grate,g,0,2.6,1.01).castShadow=false;for(let i=0;i<2;i++)B(g,2.4,2.2,6,M.wood,-3+i*6,0,4);stackS(g,5,-6,.3,9);return ret(6.5);};
K.planer=(g)=>{B(g,5,1.4,2.2,M.green||M.navy,0,0,-2.6);B(g,5.4,.8,2.4,M.grey,0,1.4,-2.6);C(g,.3,2,M.yellow,-2.4,2.2,-2.6,10);for(let i=0;i<4;i++)B(g,1.2,.2,.1,M.wood,-6+i*1.4,1,-2.6);const e=new Emitter(40,{size:.06,life:.7,spd:1.2,up:.4,color:0xd9b47a,add:false,alpha:.8});return ret(3,(ph,k,at,dt)=>{e.update(dt,k*40,g.localToWorld(tmpV.set(2.6,1.6,-2.6)));});};
K.grader=(g)=>{B(g,8,.9,1.2,M.dark,0,0,-2);for(let i=0;i<6;i++)B(g,4,.06,.12,M.wood,0,.95,-2.4+i*.16);B(g,1.6,2.6,1.6,M.white,3,0,-4);mk(G.plane(.6,.4),M.screen[2],g,3,1.8,-3.19);return ret(2.6);};
K.quarry=(g)=>{for(let i=0;i<3;i++)B(g,22-i*5,2,10-i*2,M.sand||M.gravel,0,i*2-0,-2-i*.5);B(g,5,6,5,M.greyD,8,0,4);mk(G.cyl(2.4,1,2.4,16),M.grey,g,8,6,4);const tr=grp(g,-6,0,6);B(tr,3,1.6,6,M.yellow,0,.8,0);B(tr,2.8,1.4,4,M.yellow,0,2.4,-.8);return ret(8.5);};
K.stockpile=(g)=>{const m=mk(new THREE.ConeGeometry(9,7,24,1),M.sand||M.gravel,g,-4,3.5,0);m.scale.z=.5;B(g,.6,8,.6,M.frame,8,0,0);const sr=DG(g,8,8,0);B(sr,16,.6,.8,M.yellow,-8,0,0);return ret(9,(ph,k,at)=>{sr.rotation.y=Math.sin(at*.1)*.5;});};
K.mill=(g,st)=>{if(st.def.v==='ball'){CX(g,2.2,12,M.grey,0,3,-1,24);for(const x of [-6.6,6.6])B(g,1.4,3,3,M.concrete,x,0,-1);bldg(g,0,7,16,8,6,M.cladDark);return ret(8);}C(g,3,8,M.grey,0,0,0,24);mk(G.cyl(1.6,3,3,24),M.grey,g,0,9.5,0);C(g,1,6,M.steel,0,11,0,16);bldg(g,8,0,6,10,8,M.cladDark);return ret(17);};
K.preheater=(g)=>{for(let l=0;l<5;l++){B(g,10,.3,10,M.grate,0,l*12+6,0);for(const s of [-1,1])mk(G.cyl(2.2,.8,5,20),M.cream||M.white,g,s*2.6,l*12+3.5,0);}for(const x of [-5,5])for(const z of [-5,5])B(g,.6,62,.6,M.frame,x,0,z);C(g,1.2,62,M.cream||M.white,0,0,6,16);stackS(g,8,8,1.2,70);return ret(70);};
K.rotkiln=(g)=>{const k=DG(g,0,4.5,0);const sh=mk(G.cyl(2.1,2.1,48,32),M.scale||M.grey,k,0,0,0,0,0,PI/2);for(let i=0;i<3;i++){mk(G.tor(2.3,.25,8,32),M.dark,k,-16+i*16,0,0,0,PI/2,0);B(g,2.4,2.6,5,M.concrete,-16+i*16,0,0);}k.rotation.z=-.035;const lt=procLight(g,-24,4,0,0xff6a1a,16);const glow=mk(G.cyl(1.6,1.6,.1,24),M.molten||M.hot,g,-24.05,3.7,0,0,0,PI/2);return ret(7,(ph,kk,at,dt)=>{sh.rotation.y+=dt*kk*.6;lt.intensity=kk*6;});};
K.cooler=(g)=>{B(g,14,5,6,M.cladDark,0,0,0);for(let i=0;i<4;i++)C(g,1,2,M.greyD,-5+i*3.3,0,4.6,16);conv(g,7,0,1,16,0,8,1);return ret(5.5);};
K.silo=(g)=>{for(let i=0;i<4;i++)C(g,3.2,22,M.white,-9+i*6.6,4,-3,28),mk(G.cyl(3.2,.6,3,28),M.white,g,-9+i*6.6,2.5,-3),B(g,.5,4,.5,M.frame,-9+i*6.6-2.4,0,-3),B(g,.5,4,.5,M.frame,-9+i*6.6+2.4,0,-3);B(g,28,.6,7,M.frame,0,26,-3);for(let i=0;i<2;i++){B(g,4,.4,10,M.concrete,-4+i*8,0,6);C(g,.3,4,M.grey,-4+i*8,3,6,8);}return ret(27);};
K.aggregate=(g)=>{for(let i=0;i<4;i++){B(g,4,4,4,M.grey,-6+i*4.2,3,0);mk(G.cyl(.6,2.8,2.6,4),M.grey,g,-6+i*4.2,1.7,0,0,PI/4,0);for(const s of [-1.8,1.8])B(g,.2,3,.2,M.frame,-6+i*4.2+s,0,s);}conv(g,-8,4,.6,8,4,9,1);return ret(9);};
K.batch=(g)=>{B(g,8,14,8,M.cladDark,0,0,0);for(let i=0;i<2;i++)C(g,2,12,M.white,8+i*4.5,6,-2,20),mk(G.cyl(2,.4,2.4,20),M.white,g,8+i*4.5,4.8,-2);B(g,6,.3,8,M.dark,0,4,0);conv(g,-14,0,.6,-4,0,12,1);const dr=DG(g,0,1.8,9);const t=grp(g,0,0,9);B(t,2.4,1.4,7,M.white,0,.6,0);CZ(dr,1.2,3.6,M.orange,0,.8,-1,16);return ret(14.5,(ph,k,at,dt)=>{dr.rotation.z+=dt*(1+k*2);});};
K.precast=(g)=>{bldg(g,0,-4,24,8,12,M.clad);for(let i=0;i<3;i++){C(g,1.6,2,M.concrete,-8+i*6,0,6,24);C(g,1.4,2.02,M.dark,-8+i*6,0,6,24);}for(let i=0;i<4;i++)CX(g,.9,2.4,M.concrete,6+((i%2)*2.4),.9+(i>>1)*1.8,6,20);return ret(8.5);};
K.curing=(g)=>{for(let i=0;i<3;i++){B(g,6,3,8,M.cream||M.white,-8+i*7,0,0);}const e=new Emitter(40,{size:2,life:3,spd:.3,up:1,grav:.2,color:0xffffff,add:false,alpha:.2,grow:2});return ret(3.4,(ph,k,at,dt)=>{e.update(dt,k*4,g.localToWorld(tmpV.set(-8,3,0)));});};
K.rebar=(g)=>{B(g,6,1,2,M.navy||M.blue,0,0,-2);for(let i=0;i<10;i++)CX(g,.02,8,M.scale||M.steel,0,1.1,-2.8+i*.08,4);for(let i=0;i<3;i++){const cg=grp(g,-6+i*4,0,4);for(let r=0;r<8;r++)mk(G.tor(1,.02,4,16),M.scale||M.steel,cg,0,1,-1.5+r*.4,0,0,0);}return ret(2);};
K.yard=(g)=>{for(let i=0;i<8;i++)C(g,1.6,(i%3+1)*.9,M.concrete,-12+i*3.6,0,-4,20);for(let i=0;i<6;i++)CX(g,1,2.4,M.concrete,-10+i*4,1,4,20);B(g,2,5,2,M.yellow,12,0,0);return ret(5);};
K.fleet=(g)=>{const ds=[];for(let i=0;i<4;i++){const t=grp(g,-9+i*6,0,0);B(t,2.4,1.4,8,M.white,0,.6,0);B(t,2.4,1.6,2,M.white,0,1.4,3.6);const d=DG(t,0,3,-1);mk(G.cyl(1,1.3,4,16),M.orange,d,0,0,0,PI/2.4,0,0);ds.push(d);}B(g,8,.6,5,M.wallConc,0,0,8);return ret(4.5,(ph,k,at,dt)=>{ds.forEach(d=>d.rotation.y+=dt*1.5);});};
K.beller=(g)=>{B(g,5,1.2,2,M.white,0,0,-2.6);B(g,1.8,1.8,1.6,M.blue,-1.8,1.2,-2.6);CX(g,.11,6,M.white,1.6,1.4,-2.6,14);const mand=DG(g,-.8,1.4,-2.6);CX(mand,.13,1,M.chrome,0,0,0,12);return ret(3,(ph,k)=>{mand.position.x=-.8+Math.sin(ph*TAU)*.6*k;});};
K.nailer=(g)=>{const fw=[];for(let i=0;i<4;i++){const x=-4.5+i*3;B(g,2.2,1.2,1.6,M.navy||M.blue,x,0,-2.6);const f=DG(g,x+.8,1.5,-3.3);mk(G.cyl(.55,.55,.2,20),M.dark,f,0,0,0,PI/2,0,0);fw.push(f);B(g,.6,.5,.6,M.steel,x-.6,1.2,-2.6);}C(g,.8,1,M.dark,5.5,0,-2.6,16);return ret(2.4,(ph,k,at,dt)=>{fw.forEach(f=>f.rotation.z+=dt*k*20);});};
K.coilline=(g)=>{const c=DG(g,-4,1.6,-2.6);mk(G.cyl(1.4,1.4,1.2,24),M.steel,c,0,0,0,PI/2,0,0);B(g,1.6,1.6,2,M.dark,-4,0,-2.6);B(g,2.4,1.6,1.8,M.yellow,-.8,0,-2.6);B(g,4,1.2,1.4,M.grey,3,0,-2.6);B(g,5,.04,1.1,M.chrome,1,1.2,-2.6);return ret(3,(ph,k,at,dt)=>{c.rotation.x+=dt*k*.8;});};
K.router=(g)=>{B(g,5,.9,3,M.dark,0,0,-2.6);FLAT(g,4.6,2.6,M.wood,0,.92,-2.6);const br=DG(g,0,1.8,-2.6);B(br,.4,1,3.2,M.grey,0,0,0);const hd=DG(br,0,-.2,0);B(hd,.5,.8,.5,M.white,0,0,0);for(const z of [-4.2,-1])B(g,5.2,.3,.3,M.grey,0,1.6,z);return ret(2.4,(ph,k,at)=>{br.position.x=Math.sin(at*.9)*2*k;hd.position.z=Math.cos(at*1.3)*1.2*k;});};
K.edgeband=(g)=>{B(g,7,1.2,1.4,M.white,0,0,-2.6);B(g,7,.4,1.4,M.grey,0,1.2,-2.6);mk(G.cyl(.4,.4,.2,16),M.dark,g,-2.6,1.7,-2.2);B(g,1,.06,1.6,M.wood,0,1.65,-2.6);return ret(2.4);};
K.moulder=(g)=>{B(g,6,1.2,1.8,M.green||M.navy,0,0,-2.6);B(g,5.6,1,1.6,M.grey,0,1.2,-2.6);for(let i=0;i<4;i++)C(g,.25,.6,M.yellow,-2+i*1.3,2.2,-2.6,10);return ret(2.8);};
K.sander=(g)=>{B(g,3.6,1.4,2.6,M.white,0,0,-2.6);B(g,3.6,1.2,2.6,M.grey,0,1.4,-2.6);C(g,.3,1.6,M.yellow,-1,2.6,-2.6,10);B(g,5,.15,1.4,M.dark,0,.9,-1.6);return ret(3.2);};
K.glassfurnace=(g)=>{B(g,10,4,6,M.wallConc,0,0,-3);mk(G.cyl(3.2,3.2,10,20,1,true,0,PI),M.cream||M.white,g,0,4,-3,0,0,PI/2);for(const s of [-1,1])B(g,10,6,2,M.greyD,0,0,-3+s*4.2);stackS(g,-6,-8,.8,26);const lt=procLight(g,5.2,2,-3,0xff7a20,14);mk(G.plane(.8,.6),M.glowFurn||M.hot,g,5.02,2,-3,0,PI/2,0);return ret(8,(ph,k,at)=>{lt.intensity=4+Math.sin(at*4)*.6;});};
K.ismachine=(g)=>{B(g,8,1.6,2.4,M.dark,0,0,-2.6);for(let i=0;i<10;i++){B(g,.6,1.2,1.4,M.grey,-3.6+i*.8,1.6,-2.6);}C(g,.2,2,M.cream||M.white,0,3.2,-2.6,10);const gob=dyn(mk(G.sph(.1,8,6),M.molten||M.hot,g,0,4,-2.6));B(g,10,.1,.4,M.chrome,0,1.1,-1.1);const lt=procLight(g,0,3,-1.6,0xff8a30,6);return ret(4.4,(ph,k)=>{gob.position.x=-3.6+((ph*10)%10)*.8;gob.position.y=4-((ph*10)%1)*2.4;lt.intensity=k*2;});};
K.lehr=(g)=>{B(g,12,1.4,2.2,M.alu||M.grey,0,.8,-2.6);for(let i=0;i<6;i++)B(g,.4,.8,2.2,M.frame,-5.5+i*2.2,0,-2.6);for(let i=0;i<20;i++)C(g,.06,.22,M.glassT||M.glass,-5.6+i*.6,2.25,-1.4,6);return ret(2.6);};
K.glassblow=(g)=>{C(g,.9,1.6,M.greyD,-2.6,0,-2.6,16);mk(G.cyl(.35,.35,.1,16),M.glowFurn||M.hot,g,-2.6,1.2,-1.75,PI/2,0,0);const lt=procLight(g,-2.6,1.2,-1.2,0xff8030,8);B(g,1.6,.8,.8,M.wood,0,0,-2.4);CX(g,.03,1.6,M.steel,0,1.1,-2.4,6);B(g,2,1.2,1.2,M.cream||M.white,2.6,0,-2.6);B(g,2.4,.9,1,M.steel,2.6,0,-.8);return ret(2.4,(ph,k,at)=>{lt.intensity=3+Math.sin(at*6)*.6;});};
K.temper=(g)=>{B(g,6,1.6,2,M.grey,0,0,-2.6);B(g,6.2,1,2.2,M.cladDark,0,1.6,-2.6);B(g,3,.05,1.2,M.glassT||M.glass,4.6,1,-2.6);const lt=procLight(g,0,1.2,-1.5,0xff6020,5);return ret(2.8,(ph,k)=>{lt.intensity=k*1.6;});};
K.pvd=(g)=>{C(g,1,2.2,M.chrome,0,0,-2.6,24);B(g,1.4,2.2,1.4,M.white,2,0,-2.6);C(g,.3,1,M.grey,0,2.2,-2.6,12);mk(G.plane(.5,.5),M.laserDot||M.hot,g,0,1.2,-1.58).castShadow=false;return ret(3.2);};
// ---- IT ----
K.datacenter=(g)=>{for(let r=0;r<4;r++)for(let i=0;i<10;i++){const x=-10+i*2.2,z=-4+r*2.6;B(g,.6,2.2,1.1,M.dark,x,0,z);mk(G.plane(.5,1.9),M.pcb||M.screen[0],g,x,1.1,z+.56).castShadow=false;}for(let r=0;r<2;r++)B(g,22,.1,1.2,M.glassT||M.glass,0,2.4,-2.7+r*5.2);return ret(3);};
K.ups=(g)=>{for(let i=0;i<6;i++)B(g,.9,2,1,M.grey,-3+i*1.1,0,-2.4);for(let i=0;i<6;i++)B(g,.9,2,1,M.dark,-3+i*1.1,0,-.8);return ret(2.4);};
K.genset=(g)=>{for(let i=0;i<3;i++){B(g,3,3,8,M.cream||M.white,-6+i*6,0,0);stackS(g,-6+i*6,-3,.25,5.6);}tank(g,10,0,1.6,3,M.white,'cone');return ret(6);};
K.chiller=(g)=>{const fs=[];for(let i=0;i<5;i++){B(g,6,2.4,3,M.white,-14+i*7,0,0);for(const s of [-1,1])fs.push(fan(g,-14+i*7+s*1.4,2.5,0,1.1));}return ret(3,(ph,k,at,dt)=>{fs.forEach(f=>f.rotation.y+=dt*5);});};
// assign footprints for archetypes that ignore fw (indoor defaults are fine)
// ---------- districts: flatten west (resources) & east (EV), open pit ----------
{const T0=TERR0;const pitP=D.PLANTS.find(p=>p.pit);const pit=pitP?{x:pitP.pos[0]+pitP.pit.x,z:pitP.pos[1]+pitP.pit.z,r:pitP.pit.r,d:pitP.pit.d}:null;
 WS.TERR=(x,z)=>{const flat=(x>-425&&x<425&&z>380&&z<610)||(x>-735&&x<-430&&z>-720&&z<205)||(x>430&&x<735&&z>-720&&z<205);let h=flat?D.TERR(x,z):T0(x,z);if(pit){const r=Math.hypot(x-pit.x,z-pit.z);if(r<pit.r)h-=pit.d*(1-(r/pit.r)**2);}return h;};WS.pit=pit;}
// industrial park (north): flat ground, blended into the hills south of it
if(D.PARK){const T1=WS.TERR;WS.TERR=(x,z)=>{if(Math.abs(x)>770)return T1(x,z);if(z<=-762)return 0;if(z<-700){const t=(z+762)/62,k=t*t*(3-2*t);return T1(x,z)*k;}return T1(x,z);};}
const TERR=(x,z)=>WS.TERR(x,z);
{const o0=BLD.outdoor;BLD.outdoor=p=>{const g=o0(p);if(p.pit&&WS.pit){const fl=g.children.find(c=>c.geometry&&c.geometry.type==='PlaneGeometry'&&Math.abs(c.position.y-.045)<.01);if(fl)g.remove(fl);const P=WS.pit;for(let y=-5;y>-P.d;y-=5){const r=P.r*Math.sqrt(1+y/P.d);const m=mk(new THREE.RingGeometry(Math.max(.5,r-3),r,48),M.sand||M.gravel,scene,P.x,y+.15,P.z,-PI/2,0,0);m.castShadow=false;}}return g;};}
// ---------- Lessons Learned campus: the SAME facility the demo shows, with the plant's stations placed on its structures ----------
{const o1=BLD.outdoor;BLD.outdoor=p=>{if(!p.llcampus)return o1(p);const [cx,cz]=p.pos,[L,Wd]=p.size,y=p.y||0;const g=grp(scene,cx,y,cz);FLAT(g,L,Wd,M.gravel,0,.045,0,Math.max(6,L/12));
 const fg=new THREE.Group();fg.userData.keep=true;g.add(fg);let info=null;
 try{info=window.KPLessons&&KPLessons.buildFacility(p.ll,fg);}catch(e){console.warn('lessons-learned facility',e);}
 if(info&&info.fac==='offshore'){const sea=new THREE.Mesh(new THREE.PlaneGeometry(L,Wd),new THREE.MeshStandardMaterial({color:0x1f5a7a,roughness:.25,metalness:.2}));sea.rotation.x=-Math.PI/2;sea.position.y=.25;sea.userData.keep=true;g.add(sea);}
 g.updateMatrixWorld(true);
 // structures a machine can stand beside: buildings, tanks, columns, the tower and the rocket
 const bx=[];fg.children.forEach(o=>{const b=new THREE.Box3().setFromObject(o);if(!isFinite(b.min.x))return;const w=b.max.x-b.min.x,d=b.max.z-b.min.z,h=b.max.y-b.min.y;if(h<5||w<2.5||d<2.5||w>130||d>110||w*d>5200)return;bx.push({cx:(b.min.x+b.max.x)/2-cx,cz:(b.min.z+b.max.z)/2-cz,x0:b.min.x-cx,x1:b.max.x-cx,z0:b.min.z-cz,z1:b.max.z-cz,w,a:w*d+h*8});});
 bx.sort((a,b)=>b.a-a.a);const top=bx.slice(0,16);const slots=[]; const lim=(v,m)=>Math.max(-m,Math.min(m,v));const near2=(x,z)=>slots.some(s=>Math.abs(s[0]-x)<10&&Math.abs(s[1]-z)<8)||bx.some(b=>x>b.x0-4.2&&x<b.x1+4.2&&z>b.z0-3.7&&z<b.z1+3.7);
 // stand beside each structure: front, right side, left side, back, then more along the front of the big ones
 const SIDE=[b=>[b.cx,b.z1+6],b=>[b.x1+6.5,b.cz],b=>[b.x0-6.5,b.cz],b=>[b.cx,b.z0-6],b=>[b.cx-13,b.z1+6],b=>[b.cx+13,b.z1+6],b=>[b.cx-26,b.z1+6],b=>[b.cx+26,b.z1+6]];
 SIDE.forEach((f,k)=>top.forEach(b=>{if(k>=4&&Math.abs(k%2?13:-13)*(k>5?2:1)>b.w/2+1)return;const q=f(b),x=lim(q[0],L/2-8),z=lim(q[1],Wd/2-8);if(!near2(x,z))slots.push([x,z]);}));
 const ns=p.stations.length;let extra=0;while(slots.length<ns&&extra<60){const x=lim(-L/2+14+extra*14,L/2-8),z=Wd/2-14;extra++;if(!near2(x,z))slots.push([x,z]);}
 const order=slots.slice(0,ns).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const key=Math.max(0,Math.min(ns-1,p.llkey||0));
 if(info&&info.src&&order.length>1){let bi=0,bd=1e9;order.forEach((s,i)=>{const d=Math.hypot(s[0]-info.src.x,s[1]-info.src.z);if(d<bd){bd=d;bi=i;}});const t=order[key];order[key]=order[bi];order[bi]=t;}
 p.stations.forEach((d,i)=>{const s=order[i]||[0,0];d.at=[s[0],s[1]];});
 signPlate(g,p.code+' · '+p.name.toUpperCase(),'',0,2.6,Wd/2+.3,34);B(g,.2,2.6,.2,M.dark,-17,0,Wd/2+.25);B(g,.2,2.6,.2,M.dark,17,0,Wd/2+.25);
 reg(p,g,cx,cz,y,L,Wd,24);return g;};}
// ---------- archetypes: mining, aggregates, forestry, scrap, steel ----------
const truckBody=(g,x,z,ry,col,s)=>{const t=grp(g,x,0,z,ry);s=s||1;B(t,3.6*s,2.2*s,7*s,col||M.yellow,0,1.2*s,-.5*s);B(t,3.4*s,2*s,2.4*s,col||M.yellow,0,1.2*s,3.6*s);for(const zz of [3*s,-2.6*s])for(const sx of [-1,1])mk(G.cyl(1.1*s,1.1*s,.8*s,16),M.rubber||M.dark,t,sx*1.8*s,1.1*s,zz,0,0,PI/2);return t;};
K.drillrig=(g)=>{B(g,4,1.4,7,M.yellow,0,0,0);B(g,.6,14,.6,M.yellow,0,1.4,-2.6);B(g,2,2.2,2,M.white,0,1.4,2.4);for(let i=0;i<6;i++)C(g,.12,.3,M.dark,-6+i*2.4,0,6,8);return ret(15);};
K.shovel=(g)=>{B(g,8,2.2,9,M.greyD,0,0,0);const up=DG(g,0,2.2,0);B(up,7,5,7,M.yellow,0,0,0);const boom=DG(up,0,4,4);B(boom,1,1,16,M.yellow,0,4,6,-.6);const dip=DG(boom,0,9,13);B(dip,3.4,3,3,M.dark,0,-3,0);return ret(14,(ph,k,at)=>{up.rotation.y=Math.sin(at*.4)*.9*k;});};
K.haultruck=(g)=>{const ts=[];for(let i=0;i<2;i++)ts.push(truckBody(g,-5+i*10,0,i*PI,M.yellow,1.4));return ret(5,(ph,k,at)=>{ts[0].position.z=Math.sin(at*.2)*6*k;ts[1].position.z=-Math.sin(at*.2)*6*k;});};
K.crusher=(g)=>{B(g,10,6,10,M.wallConc,0,0,0);mk(G.cyl(3.6,1.2,4,20),M.grey,g,0,8,0);B(g,10,.4,4,M.yellow,0,6,-5);conv(g,0,6,1,0,22,9,1.4);return ret(10);};
K.flotation=(g)=>{for(let r=0;r<2;r++)for(let i=0;i<5;i++){C(g,1.8,3,M.grey,-8+i*4,0,-3+r*6,20);FLAT(g,3,3,M.water,-8+i*4,3.05,-3+r*6,2);C(g,.3,1.4,M.navy||M.blue,-8+i*4,3,-3+r*6,10);}for(let i=0;i<3;i++)CX(g,1.2,4,M.navy||M.blue,10,1.4,-4+i*4,16);return ret(4.4);};
K.pelletizer=(g)=>{for(let i=0;i<3;i++){const d=DG(g,-10+i*5,2.4,-4);mk(G.cyl(2.2,2.2,.6,24),M.grey,d,0,0,0,PI/3,0,0);}CX(g,2.4,24,M.cream||M.white,6,4,3,24);B(g,10,8,6,M.cladDark,-6,0,6);stackS(g,-12,10,1.2,36);return ret(36);};
K.tailings=(g)=>{B(g,40,3,2,M.sand||M.gravel,0,0,8);FLAT(g,38,14,M.water,0,.4,0,6);C(g,.4,3,M.steel,-14,0,10,8);B(g,3,2,3,M.white,16,0,10);return ret(4);};
K.dredge=(g)=>{FLAT(g,30,20,M.water,0,.05,0,6);B(g,6,1.2,4,M.yellow,0,.05,0);B(g,2.4,2,2.4,M.white,-1,1.25,0);B(g,.6,.6,10,M.yellow,0,.8,7,.25);for(let i=0;i<5;i++)C(g,.4,.6,M.orange,-8+i*4,0,9,10);return ret(3.4);};
K.vibscreen=(g)=>{const d=DG(g,0,3,0);for(let l=0;l<3;l++)B(d,6,.2,2.4,M.grey,0,l*.7,0,0);d.rotation.z=.25;for(const x of [-2.6,2.6])for(const z of [-1.4,1.4])B(g,.3,3,.3,M.frame,x,0,z);conv(g,4,0,1,12,0,4,1);return ret(5,(ph,k,at)=>{d.position.y=3+Math.sin(at*40)*.02*k;});};
K.washer=(g)=>{const s=DG(g,0,1.2,0);CX(s,.8,9,M.grey,0,0,0,16);s.rotation.z=.3;B(g,10,1,2.4,M.wallConc,0,0,0);FLAT(g,9,2,M.water,0,1.02,0,2);return ret(3,(ph,k,at,dt)=>{s.rotation.x+=dt*k*2;});};
K.dryer=(g)=>{const d=DG(g,0,2.4,0);CX(d,1.6,14,M.grey,0,0,0,20);for(const x of [-4,4])B(g,2,2,3,M.concrete,x,0,0);B(g,3,4,3,M.greyD,-9,0,0);stackS(g,9,0,.6,12);return ret(12,(ph,k,at,dt)=>{d.rotation.x+=dt*k*.8;});};
K.harvester=(g)=>{for(let i=0;i<10;i++){const x=-12+Math.random()*24,z=-8+Math.random()*16;C(g,.25,6,M.trunk||M.wood,x,0,z,6);mk(G.cyl(.01,1.6,5,8),M.tree||M.green,g,x,7,z);}const m=grp(g,4,0,4);B(m,2.6,1.4,4,M.yellow,0,.8,0);B(m,1.6,1.6,1.6,M.dark,0,2.2,.6);const arm=DG(m,0,2.6,-1);B(arm,.3,.3,5,M.yellow,0,0,-2.5);return ret(8,(ph,k,at)=>{arm.rotation.y=Math.sin(at*.7)*.8;});};
K.skidder=(g)=>{const t=grp(g,0,0,0);B(t,2.4,1.6,5,M.yellow,0,.9,0);for(const z of [-1.6,1.6])for(const s of [-1,1])mk(G.cyl(.9,.9,.6,14),M.rubber||M.dark,t,s*1.4,.9,z,0,0,PI/2);for(let i=0;i<4;i++)CZ(g,.3,7,M.wood,-1.4+i*.5,.6,-6,8);return ret(3,(ph,k,at)=>{t.position.z=Math.sin(at*.25)*5*k;});};
K.logdeck=(g)=>{for(let r=0;r<4;r++)for(let i=0;i<10-r;i++)CX(g,.3,10,M.wood,0,.3+r*.55,-3+i*.6+r*.3,10);const ld=grp(g,8,0,4);B(ld,3,2,4,M.yellow,0,1,0);const a=DG(ld,0,3,0);B(a,.4,.4,6,M.yellow,0,0,-3);return ret(4,(ph,k,at)=>{a.rotation.y=Math.sin(at*.6)*1.2*k;});};
K.logtruck=(g)=>{const t=truckBody(g,0,0,0,M.red,1);for(let i=0;i<6;i++)CZ(t,.28,8,M.wood,-.8+(i%3)*.8,3.3+Math.floor(i/3)*.55,-1.8,8);return ret(4.5);};
K.nursery=(g)=>{for(let i=0;i<3;i++){const x=-10+i*10;B(g,8,3,14,M.glassT||M.glass,x,0,0);}for(let i=0;i<40;i++)C(g,.06,.4+Math.random()*.4,M.green||M.tree,-14+Math.random()*28,0,10+Math.random()*4,5);return ret(3.2);};
K.chipper=(g)=>{B(g,2.6,2.2,6,M.orange,0,0,0);mk(G.cyl(.8,1.6,2,4),M.orange,g,0,2.6,-2.6,0,PI/4,0);B(g,2.6,3,6,M.greyD,0,0,6);const e=new Emitter(40,{size:.08,life:.8,spd:3,up:2,color:0xc9a46a,add:false,alpha:.8});return ret(4,(ph,k,at,dt)=>{e.update(dt,k*40,g.localToWorld(tmpV.set(0,3.2,3)));});};
K.grapple=(g)=>{B(g,3,1.4,4,M.greyD,0,0,0);const up=DG(g,0,1.4,0);B(up,2.6,1.6,3,M.yellow,0,0,0);B(up,1.4,1.6,1.4,M.white,0,3,-1);const bm=DG(up,0,2,1);B(bm,.6,.6,11,M.yellow,0,3,4.4,-.6);mk(G.sph(.9,10,8),M.dark,bm,0,6.8,9.8);for(let i=0;i<5;i++)mk(G.box(3,1.4,3),M.scale||M.steel,g,-8+i*.8,0,6+Math.random()*2);return ret(11,(ph,k,at)=>{up.rotation.y=Math.sin(at*.5)*1.2*k;});};
K.shear=(g)=>{B(g,12,2.6,3,M.yellow,0,0,0);B(g,3,4.4,3.4,M.yellow,5,0,0);const bl=DG(g,5,4.4,0);B(bl,2.6,1,3,M.steel,0,0,0);return ret(5,(ph,k)=>{bl.position.y=3.4+Math.abs(Math.sin(ph*PI))*1.6;});};
K.shredder=(g)=>{B(g,10,8,8,M.greyD,0,0,0);B(g,10.4,.4,8.4,M.dark,0,8,0);conv(g,-14,0,.6,-5,0,7,2);conv(g,5,0,1,18,0,7,1.6);mk(new THREE.ConeGeometry(5,4,16),M.scale||M.steel,g,20,2,0);const e=new Emitter(30,{size:1.2,life:2,spd:.4,up:.8,grav:.1,color:0xb0a898,add:false,alpha:.25,grow:1.5});return ret(9,(ph,k,at,dt)=>{e.update(dt,k*8,g.localToWorld(tmpV.set(0,8.4,0)));});};
K.eddy=(g)=>{for(let i=0;i<3;i++){B(g,3,1.6,2.6,M.grey,-6+i*6,0,0);const d=DG(g,-6+i*6,1.8,0);CX(d,.5,2.4,M.navy||M.blue,0,0,0,14);}for(let i=0;i<3;i++)mk(new THREE.ConeGeometry(1.6,1.6,12),[M.scale,M.alu,M.copper][i]||M.grey,g,-6+i*6,.8,3.6);return ret(2.6);};
K.eaf=(g)=>{C(g,4.2,4,M.greyD,0,0,0,24);mk(G.cyl(4.4,3.6,1.4,24),M.grey,g,0,4.7,0);for(let i=0;i<3;i++){const a=i*TAU/3;C(g,.35,7,M.dark,Math.cos(a)*1.3,5.4,Math.sin(a)*1.3,10);}B(g,2,9,2,M.frame,5.6,0,0);bldg(g,0,-10,24,18,8,M.cladDark);const lt=procLight(g,0,6,0,0xfff0c0,30);const arc=dyn(mk(G.sph(1.2,10,8),M.molten||M.hot,g,0,4.8,0));const e=new Emitter(80,{size:.12,life:.8,spd:4,up:3,color:0xffd080});return ret(18,(ph,k,at,dt)=>{const f=k*(0.6+Math.random()*.4);lt.intensity=f*14;arc.scale.setScalar(.6+f*.6);e.update(dt,k*60,g.localToWorld(tmpV.set(0,6,0)));});};
K.ladle=(g)=>{mk(G.cyl(2.2,1.8,3.4,20),M.greyD,g,0,1.7,0);mk(G.cyl(1.9,1.9,.05,20),M.molten||M.hot,g,0,3.4,0);for(let i=0;i<3;i++)C(g,.25,4,M.dark,-.6+i*.6,3.6,0,8);B(g,6,8,1,M.frame,0,0,-3);const lt=procLight(g,0,4,0,0xffa040,12);return ret(8,(ph,k)=>{lt.intensity=k*5;});};
K.caster=(g)=>{B(g,6,10,6,M.frame,0,0,-4);mk(G.cyl(1.4,1,1.6,16),M.greyD,g,0,10,-4);for(let s=0;s<5;s++){const x=-4+s*2;const c=new THREE.CatmullRomCurve3([new THREE.Vector3(x,9,-4),new THREE.Vector3(x,5,-2),new THREE.Vector3(x,1.2,4),new THREE.Vector3(x,1.2,12)]);mk(new THREE.TubeGeometry(c,24,.2,6),M.hot||M.molten,g);}const lt=procLight(g,0,3,4,0xff7020,14);return ret(12,(ph,k)=>{lt.intensity=k*4;});};
K.rollmill=(g)=>{for(let i=0;i<6;i++){const x=-12+i*5;B(g,2.4,4,3,M.navy||M.blue,x,0,0);const r=DG(g,x,2.2,0);CZ(r,.6,2.2,M.chrome,0,0,0,14);CZ(r,.6,2.2,M.chrome,0,1.2,0,14);}CX(g,.15,34,M.hot||M.molten,0,2.6,0,8);const lt=procLight(g,0,3,2,0xff7020,14);return ret(5,(ph,k,at,dt)=>{lt.intensity=k*3;});};
K.coolbed=(g)=>{B(g,20,.8,10,M.frame,0,0,0);for(let i=0;i<14;i++)CX(g,.1,18,i<4?M.hot||M.molten:M.scale||M.steel,0,.9,-4.5+i*.7,6);B(g,3,2,3,M.yellow,12,0,0);return ret(2);};
// ---------- cooling vats & polishing ----------
K.vat=(g,st)=>{const v=st.def.v;if(v==='cw'){for(let i=0;i<3;i++){B(g,5,2,5,M.wallConc,-6+i*6,-1,0);FLAT(g,4.6,4.6,M.water,-6+i*6,.95,0,2);}B(g,4,3,3,M.blue,8,0,-3);return ret(3);}
 B(g,4.4,1.6,2.6,M.steel,-1,0,-2.6);FLAT(g,4,2.2,v==='quench'&&/oil|B9|W9|HW9/.test(st.id+st.def.n)?M.dark:M.water,-1,1.62,-2.6,2);B(g,4.6,.2,2.8,M.yellow,-1,1.6,-2.6);const el=DG(g,-1,2.2,-2.6);B(el,2.4,.12,1.6,M.steel,0,0,0);for(const x of [-2.2,2.2-2])B(g,.2,3.4,.2,M.frame,x,0,-1.2);B(g,1.4,1.2,1,M.blue,2.6,0,-2.6);CX(g,.12,2,M.blue,1.6,.8,-2.6,8);
 const e=new Emitter(30,{size:.5,life:1.4,spd:.3,up:1,grav:.2,color:0xffffff,add:false,alpha:.3,grow:1.6});return ret(3.4,(ph,k,at,dt)=>{el.position.y=2.2-Math.max(0,Math.sin(ph*TAU))*1.2;if(el.position.y<1.3)e.update(dt,k*20,g.localToWorld(tmpV.set(-1,1.8,-2.6)));});};
K.polish=(g,st)=>{const v=st.def.v;if(v==='vib'){for(let i=0;i<2;i++){const b=DG(g,-1.6+i*3.2,.9,-2.6);mk(G.tor(1,.4,10,24),M.grey,b,0,0,0,PI/2,0,0);B(g,1.4,.9,1.4,M.navy||M.blue,-1.6+i*3.2,0,-2.6);}return ret(1.8,(ph,k,at)=>{g.children.forEach(c=>{if(c.userData.dyn)c.position.y=.9+Math.sin(at*50)*.015*k;});});}
 if(v==='electro'){for(let i=0;i<3;i++){B(g,1.6,1.2,1.4,M.blue,-2.4+i*2,0,-2.6);FLAT(g,1.4,1.2,M.water,-2.4+i*2,1.22,-2.6,2);}B(g,1,1.6,.8,M.grey,3.6,0,-2.6);return ret(2.4);}
 B(g,3.6,1,1.8,M.navy||M.blue,0,0,-2.6);const w=DG(g,v==='lap'?0:-.8,1.4,-2.6);if(v==='lap')mk(G.cyl(.9,.9,.12,28),M.chrome,w,0,0,0);else{mk(G.cyl(.45,.45,.15,20),M.white,w,0,0,0,0,0,PI/2);mk(G.cyl(.45,.45,.15,20),M.cream||M.white,w,1.6,0,0,0,0,PI/2);}mk(G.plane(1.6,.8),M.glassT||M.glass,g,0,1.7,-1.69);C(g,.3,1.2,M.grey,1.6,1,-3.2,10);
 return ret(2.2,(ph,k,at,dt)=>{if(v==='lap')w.rotation.y+=dt*k*3;else w.rotation.x+=dt*k*25;});};
// ---------- EV ----------
K.mixer=(g)=>{for(let i=0;i<2;i++){C(g,1.4,2.4,M.chrome,-2+i*4,1,-2.6,20);mk(G.sph(1.4,16,8),M.chrome,g,-2+i*4,3.4,-2.6);C(g,.3,1,M.grey,-2+i*4,4.4,-2.6,10);for(const s of [-1,1])B(g,.15,1,.15,M.frame,-2+i*4+s,0,-2.6);}return ret(5);};
K.coater=(g)=>{B(g,10,2.6,2.4,M.white,0,0,-2.6);B(g,12,2,2,M.alu||M.grey,-1,2.6,-2.6);const r=DG(g,5.6,1.6,-2.6);CZ(r,.7,2,M.chrome,0,0,0,20);CX(g,.02,12,M.copper,0,2.4,-1.3,4);return ret(4.6,(ph,k,at,dt)=>{r.rotation.z+=dt*k*2;});};
K.calender=(g)=>{B(g,3,3.4,2.4,M.navy||M.blue,0,0,-2.6);const a=DG(g,0,1.6,-2.6),b=DG(g,0,2.6,-2.6);CZ(a,.5,2.2,M.chrome,0,0,0,20);CZ(b,.5,2.2,M.chrome,0,0,0,20);for(const x of [-3.4,3.4])CZ(g,.45,1.4,M.alu||M.grey,x,1.6,-2.6,16);return ret(3.6,(ph,k,at,dt)=>{a.rotation.z+=dt*k*2;b.rotation.z-=dt*k*2;});};
K.cleanroom=(g)=>{B(g,8,3.2,.1,M.glassT||M.glass,0,0,-.4);B(g,8,.2,5,M.white,0,3.2,-2.9);for(const x of [-4,4])B(g,.1,3.2,5,M.white,x,0,-2.9);for(let i=0;i<2;i++){B(g,2.4,1.2,1.6,M.white,-2+i*4,0,-3.2);const h=DG(g,-2+i*4,1.6,-3.2);B(h,.6,.4,.6,M.chrome,0,0,0);}return ret(3.4,(ph,k,at)=>{g.children.forEach(c=>{if(c.userData.dyn)c.position.y=1.6+Math.abs(Math.sin(at*4))*.3*k;});});};
K.filler=(g)=>{B(g,5,1.2,2,M.white,0,0,-2.6);for(let i=0;i<6;i++){C(g,.08,.8,M.chrome,-2+i*.8,1.2,-2.6,6);B(g,.3,.4,.15,M.alu||M.grey,-2+i*.8,1.2,-1.8);}B(g,1.4,2.2,1.4,M.grey,3.4,0,-3);return ret(2.4);};
K.formation=(g)=>{for(let r=0;r<3;r++){B(g,.1,3,1.2,M.grey,-4+r*3,0,-2.6);for(let l=0;l<6;l++){B(g,2.6,.06,1.1,M.grey,-2.7+r*3,.3+l*.5,-2.6);for(let i=0;i<6;i++)B(g,.3,.4,.12,M.alu||M.grey,-3.8+r*3+i*.4,.36+l*.5,-2.6);}}for(let i=0;i<9;i++)mk(G.plane(.08,.08),M.and?M.and.g[1]:M.laserDot,g,-4+i,3.1,-1.98).castShadow=false;return ret(3.2);};
K.discharge=(g)=>{B(g,6,1,3,M.steel,0,0,-2.6);B(g,2.2,.6,1.4,M.dark,-1.4,1,-2.6);B(g,2.2,.6,1.4,M.dark,1.4,1,-2.6);B(g,1.4,2.2,1,M.grey,4,0,-2.6);mk(G.plane(.5,.3),M.screen[3],g,4,1.6,-2.09).castShadow=false;mk(G.plane(2.4,.5),M.warn,g,0,2.2,-1.09).castShadow=false;return ret(2.6);};
K.dismantle=(g)=>ret(2);


// ===================== WORLD v3: site, logistics visuals, NPCs, modes, views, quality, driving =====================
const LAY=D.LAYOUT;
// ---------- site ----------
function ribbon(list,w,mat,yo){const pos=[],uv=[],idx=[];let vi=0;for(const pts of list){let acc=0;const P=[];for(let i=0;i<pts.length-1;i++){const [x0,z0]=pts[i],[x1,z1]=pts[i+1];const L=Math.hypot(x1-x0,z1-z0);const n=Math.max(1,Math.ceil(L/4));for(let k=0;k<n;k++)P.push([x0+(x1-x0)*k/n,z0+(z1-z0)*k/n]);}P.push(pts[pts.length-1]);
  for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const nx=-dz*w/2,nz=dx*w/2;if(i)acc+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);
   for(const s of [-1,1]){const x=P[i][0]+s*nx,z=P[i][1]+s*nz;pos.push(x,TERR(x,z)+(yo||.07),z);uv.push(s<0?0:w/6,acc/6);}if(i){idx.push(vi-2,vi-1,vi,vi-1,vi+1,vi);}vi+=2;}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.userData.keep=true;scene.add(m);return m;}
WS.roads=[];
function site2(){
 const tg=new THREE.PlaneGeometry(1560,1360,156,136);tg.rotateX(-PI/2);tg.translate(0,0,-60);const pa=tg.attributes.position;for(let i=0;i<pa.count;i++)pa.setY(i,TERR(pa.getX(i),pa.getZ(i))-.02);tg.computeVertexNormals();const uv=tg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*156,uv.getY(i)*136);
{const hs=[];D.PLANTS.forEach(p=>{if(p.levels&&p.levels.some(l=>l.y<0)){const [px,pz]=p.pos,[pl,pw]=p.size;hs.push([px-pl/2+1.5,pz-pw/2+1.5,px+pl/2-1.5,pz+pw/2-1.5]);}});
 if(hs.length){const ix=tg.index.array,out=[];const inH=v=>{const x=pa.getX(v),z=pa.getZ(v);return hs.some(h=>x>=h[0]&&x<=h[2]&&z>=h[1]&&z<=h[3]);};for(let i=0;i<ix.length;i+=3){if(inH(ix[i])&&inH(ix[i+1])&&inH(ix[i+2]))continue;out.push(ix[i],ix[i+1],ix[i+2]);}tg.setIndex(out);}}
 const ground=new THREE.Mesh(tg,M.grass);ground.receiveShadow=true;ground.userData.keep=true;scene.add(ground);
 const R=[];const ew=(z,x0,x1)=>R.push([[x0,z],[x1,z]]);const ns=(x,z0,z1)=>R.push([[x,z0],[x,z1]]);
 [-112,-43.5,23,100].forEach(z=>ew(z,-455,455));ew(186,-455,455);ns(-450,-700,186);ns(450,-700,186);ew(-547,450,585);D.PLANTS.filter(p=>Math.abs(p.pos[0])>430).forEach(p=>ew(p.pos[1]+p.size[1]/2+8,Math.sign(p.pos[0])*450,p.pos[0]));ew(-190,-440,400);ew(-215,-420,420);ew(-360,-400,400);ew(-500,-400,400);
 [-275,-165,-55,55,165,275].forEach(x=>ns(x,-190,186));ns(-400,-215,186);ns(400,-215,186);[-400,-200,0,200,400].forEach(x=>ns(x,-500,-215));[-200,0,200].forEach(x=>ns(x,-215,-190));
 R.push([[165,186]].concat(LAY.hillRoad.slice(1)));R.push([[-380,290],[170,290]]);R.push([[170,290],[170,400]]);WS.roads=R;
 ribbon(R,12,M.asphalt);ribbon([[[-780,400],[780,400]]],16,M.asphalt);
 FLAT(scene,150,34,M.asphalt,80,-13.93,384,10);FLAT(scene,240,24,M.asphalt,-230,-13.93,384,10);FLAT(scene,120,50,M.asphalt,0,.05,155,10);FLAT(scene,60,70,M.asphalt,360,-13.93,335,10);
 // dashes
 const dash=[];R.forEach(pts=>{for(let i=0;i<pts.length-1;i++){const [x0,z0]=pts[i],[x1,z1]=pts[i+1];const L=Math.hypot(x1-x0,z1-z0);for(let d=4;d<L-4;d+=10){const x=x0+(x1-x0)*d/L,z=z0+(z1-z0)*d/L;dash.push([x,z,Math.atan2(x1-x0,z1-z0)]);}}});
 const dm=new THREE.InstancedMesh(G.plane(.18,4),M.lineW,dash.length);const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),one=new THREE.Vector3(1,1,1);dash.forEach((d,i)=>{q.setFromEuler(new THREE.Euler(-PI/2,0,d[2]));m4.compose(tmpV.set(d[0],TERR(d[0],d[1])+.1,d[1]),q,one);dm.setMatrixAt(i,m4);});dm.userData.keep=true;scene.add(dm);
 // fences
 const posts=[];const fz=(a,b,c,d)=>{const L=Math.hypot(c-a,d-b);const pm=mk(G.plane(L,2.4,.6),M.fence,scene,(a+c)/2,TERR((a+c)/2,(b+d)/2)+1.3,(b+d)/2,0,-Math.atan2(d-b,c-a),0);pm.castShadow=false;const n=Math.round(L/3);for(let i=0;i<=n;i++){const x=a+(c-a)*i/n,z=b+(d-b)*i/n;posts.push([x,TERR(x,z),z]);}};
 const fenceLine=(a,b,c,d,gaps)=>{const L=Math.hypot(c-a,d-b);let t0=0;const ux=(c-a)/L,uz=(d-b)/L;gaps.sort((x,y)=>x-y).forEach(gp=>{if(gp-8>t0)fz(a+ux*t0,b+uz*t0,a+ux*(gp-8),b+uz*(gp-8));t0=gp+8;});if(t0<L)fz(a+ux*t0,b+uz*t0,c,d);};
 fenceLine(-420,-205,420,-205,[220,420,620]);fenceLine(420,-205,420,198,[93,161.5,228,305,391]);fenceLine(420,198,-420,198,[255]);fenceLine(-420,198,-420,-205,[98,175,241.5,310,388,12]);
 const pim=new THREE.InstancedMesh(G.cyl(.05,.05,2.6,6),M.steel,posts.length);posts.forEach((p,i)=>{m4.makeTranslation(p[0],p[1]+1.3,p[2]);pim.setMatrixAt(i,m4);});pim.userData.keep=true;scene.add(pim);
 // trees
 const rects=D.PLANTS.map(p=>[p.pos[0]-p.size[0]/2-10,p.pos[1]-p.size[1]/2-10,p.pos[0]+p.size[0]/2+10,p.pos[1]+p.size[1]/2+10]);const inR=(x,z)=>rects.some(r=>x>r[0]&&x<r[2]&&z>r[1]&&z<r[3]);const nearRoad=(x,z)=>R.some(pts=>{for(let i=0;i<pts.length-1;i++){const [x0,z0]=pts[i],[x1,z1]=pts[i+1];const L2=(x1-x0)**2+(z1-z0)**2;let t=L2?((x-x0)*(x1-x0)+(z-z0)*(z1-z0))/L2:0;t=Math.max(0,Math.min(1,t));if(Math.hypot(x-x0-t*(x1-x0),z-z0-t*(z1-z0))<10)return true;}return false;})||Math.abs(z-400)<12;
 const trees=[];let guard=0;while(trees.length<900&&guard++<9000){const x=rand(-760,760),z=rand(-720,600);const inside=(x>-425&&x<425&&z>-510&&z<200)||(Math.abs(x)>430&&Math.abs(x)<740&&z>-530&&z<210&&Math.random()<.5&&!(x<-430&&x>-680&&z>-140&&z<10))||(x>-410&&x<410&&z>285&&z<392);if(inside&&Math.random()>.12)continue;if(inR(x,z)||nearRoad(x,z))continue;trees.push([x,z,rand(.7,1.5)]);}
 const tr=new THREE.InstancedMesh(G.cyl(.18,.25,3,6),M.trunk,trees.length),cr=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.2,1),M.tree,trees.length);const col=new THREE.Color();
 trees.forEach((t,i)=>{const y=TERR(t[0],t[1]);m4.compose(tmpV.set(t[0],y+1.5*t[2],t[1]),new THREE.Quaternion(),new THREE.Vector3(t[2],t[2],t[2]));tr.setMatrixAt(i,m4);m4.compose(tmpV.set(t[0],y+4.2*t[2],t[1]),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rand(0,6),0)),new THREE.Vector3(t[2]*rand(.9,1.2),t[2]*rand(1,1.4),t[2]*rand(.9,1.2)));cr.setMatrixAt(i,m4);cr.setColorAt(i,col.setHSL(rand(.22,.3),rand(.35,.5),rand(.18,.28)));});
 [tr,cr].forEach(m=>{m.castShadow=true;m.receiveShadow=true;m.userData.keep=true;scene.add(m);});
 // parking
 const cars=[];for(let r=0;r<4;r++)for(let i=0;i<26;i++){if(Math.random()<.22)continue;cars.push([-55+i*4.3,0,138+r*12,r%2?PI:0]);}for(let r=0;r<5;r++)for(let i=0;i<12;i++){if(Math.random()<.3)continue;cars.push([336+i*4.3,-14,305+r*13,r%2?PI:0]);}
 const body=new THREE.InstancedMesh(G.box(1.9,.75,4.3),M.cars,cars.length),cab=new THREE.InstancedMesh(G.box(1.7,.6,2.2),M.glassT,cars.length);const pal=[0xd9d9d9,0x222326,0x8b0f12,0x23427a,0x6b6f73,0xf0f0ee,0x30503a];
 cars.forEach((c,i)=>{m4.compose(tmpV.set(c[0],c[1]+.65,c[2]),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,c[3],0)),one);body.setMatrixAt(i,m4);body.setColorAt(i,col.setHex(pal[i%pal.length]));m4.compose(tmpV.set(c[0],c[1]+1.3,c[2]-.2),new THREE.Quaternion(),one);cab.setMatrixAt(i,m4);});[body,cab].forEach(m=>{m.castShadow=true;m.userData.keep=true;scene.add(m);});
 for(let i=0;i<5;i++){const x=-44+i*22;for(const z of [138,162]){for(const xx of [-8,8])C(scene,.15,3.2,M.steel,x+xx,0,z);mk(G.box(21,.1,5.4),M.solar,scene,x,3.35,z,.12,0,0);}}
 // street lights
 const sl=[];R.forEach(pts=>{for(let i=0;i<pts.length-1;i++){const [x0,z0]=pts[i],[x1,z1]=pts[i+1];const L=Math.hypot(x1-x0,z1-z0);for(let d=20;d<L;d+=45){const x=x0+(x1-x0)*d/L+7,z=z0+(z1-z0)*d/L+7;sl.push([x,TERR(x,z),z]);}}});
 const pole=new THREE.InstancedMesh(G.cyl(.08,.12,8,8),M.greyD,sl.length),head=new THREE.InstancedMesh(G.box(.8,.18,.35),M.street,sl.length);sl.forEach((s,i)=>{m4.makeTranslation(s[0],s[1]+4,s[2]);pole.setMatrixAt(i,m4);m4.makeTranslation(s[0]+.3,s[1]+8,s[2]);head.setMatrixAt(i,m4);});[pole,head].forEach(m=>{m.userData.keep=true;m.castShadow=true;scene.add(m);});
 // signs & gatehouses
 const sg=grp(scene,175,0,200);mk(G.plane(14,2.2),new THREE.MeshStandardMaterial({map:tex(signCanvas('MANUFACTURING POINT INDUSTRIES','Truck route ↓ terminal & pipe yard — 6 % grade, 25 km/h','#0f1a24','#ffffff',1280,200))}),sg,0,2.8,0);B(sg,.2,3.9,.2,M.dark,-7,0,0);B(sg,.2,3.9,.2,M.dark,7,0,0);
 B(scene,5,3,4,M.white,182,0,192);B(scene,5.4,.3,4.4,M.dark,182,3,192);const gs2=grp(scene,-404,0,-196);B(gs2,5,3,4,M.white,0,0,0);B(gs2,5.4,.3,4.4,M.dark,0,3,0);
 mk(G.plane(18,2.4),new THREE.MeshStandardMaterial({map:tex(signCanvas('ENERGY & UTILITIES DISTRICT','Oil & gas · Water · Wastewater · Power','#11181e','#ffcf1f',1280,170))}),scene,0,3,-206,0,PI,0);
 // extended pipe rack + utilities
 pipeRack();for(const s of [-1,1]){for(let x=168;x<=392;x+=8){for(const ss of [-1,1])B(scene,.3,7.5,.3,M.frame,s*x,0,-43.5+ss*2.2);B(scene,.3,.4,5,M.frame,s*x,7.5,-43.5);}[[M.green,-1.6,.25],[M.blue,-.8,.18],[M.yellow,0,.22],[M.red,.8,.3]].forEach(([m,dz,r])=>CX(scene,r,228,m,s*280,8.15,-43.5+dz,14));}
 const n0=scene.children.length;utilities();const rules=[[x=>x>=135&&x<=170&&true,(o)=>o.position.z>60,[-148,-226]],[x=>x>=78&&x<=106,(o)=>o.position.z<=60,[8,-202]],[x=>x>=104&&x<=136,()=>true,[-350,-198]],[x=>x>=145&&x<=175,(o)=>o.position.z<=60,[-330,-194]],[x=>x>=80&&x<=104,(o)=>o.position.z>60,[48,-228]]];
 scene.children.slice(n0).forEach(o=>{const x=o.position.x;for(const [fx,fz,off] of rules)if(fx(x)&&fz(o)){o.position.x+=off[0];o.position.z+=off[1];break;}});WS.ctPos=[100,-150];
 foundryStack();
 // solar field
 const sp=[];for(let r=0;r<4;r++)for(let i=0;i<34;i++)sp.push([-380+i*7.3,-200+r*4.2]);const pm=new THREE.InstancedMesh(G.box(6.6,.06,3),M.solar,sp.length);sp.forEach((p,i)=>{m4.compose(tmpV.set(p[0],1.6,p[1]),new THREE.Quaternion().setFromEuler(new THREE.Euler(-.4,0,0)),one);pm.setMatrixAt(i,m4);});pm.userData.keep=true;pm.castShadow=true;scene.add(pm);
}
// ---------- NPC crowd (instanced) ----------
const ROLE=[['Operator',0xd9f23a,0xf2c200],['Supervisor',0x3a7bd5,0xffffff],['Quality inspector',0x2b6fd6,0x2b6fd6],['Maintenance',0xff7a1a,0xffffff],['Office staff',0x7d8a99,0x3b2a1e],['Engineer',0xe8e8e8,0xffffff]];
const NPC={list:[],body:[],legL:null,legR:null,armL:null,armR:null};
function npcBuild(){const max=520;const bodyGeo=(vest,hat,office)=>mergeGeometries([part(G.box(.42,.58,.24),vest,0,1.18,0),part(G.box(.4,.16,.23),0x2a3440,0,.83,0),part(G.sph(.11,10,8),0xc69a7a,0,1.62,0),part(G.sph(.135,10,6),hat,0,office?1.67:1.69,0,0,0,0,1,office?.6:.75,1)].concat(office?[]:[part(G.cyl(.16,.16,.02,12),hat,0,1.66,.02),part(G.box(.44,.04,.25),0xd8d8d8,0,1.1,0)]));
 ROLE.forEach((r,i)=>{const im=new THREE.InstancedMesh(bodyGeo(r[1],r[2],i===4),M.vc,max);im.count=0;im.castShadow=true;im.userData.keep=true;im.frustumCulled=false;scene.add(im);NPC.body.push(im);});
 const leg=vcol(G.box(.15,.8,.17).clone().translate(0,-.4,0),0x2a3440),arm=vcol(G.box(.1,.58,.12).clone().translate(0,-.29,0),0x55606b);['legL','legR','armL','armR'].forEach(k=>{const im=new THREE.InstancedMesh(k.startsWith('leg')?leg:arm,M.vc,max*1);im.count=0;im.castShadow=true;im.userData.keep=true;im.frustumCulled=false;scene.add(im);NPC[k]=im;});
 const add=(pid,pts,role,y)=>{if(NPC.list.length>=max)return;NPC.list.push({pid,pts,role,y:y||0,ph:Math.random()*100,spd:1+Math.random()*.4,seg:0,t:Math.random(),name:SIM.nameOf(31000+NPC.list.length)});};
 D.PLANTS.forEach(p=>{const st=p.stations.map(s=>WS.st[s.id]).filter(Boolean);if(!st.length)return;const pts=st.map(w=>{const v=new THREE.Vector3(0,0,(w.fcz||0)+3.4);w.g.localToWorld(v);return [v.x,v.z];});const n=Math.max(2,Math.min(14,Math.round(((D.HEAD[p.id]||[8])[0]+(D.HEAD[p.id]||[0,0,0,8])[3])/8)));
  for(let i=0;i<n;i++){const role=p.bld==='office'||p.bld==='datacenter'?(i%5===0?5:4):i%7===0?1:i%5===0?2:i%4===0?3:0;const a=pts[i%pts.length],b=pts[(i*3+1)%pts.length];add(p.id,[a,b],role,p.y||0);}});
 // outdoor walkers on roads
 for(let i=0;i<40;i++){const R=WS.roads[i%WS.roads.length];add(null,R.map(q=>[q[0]+6,q[1]+6]),i%3?0:3,0);}}
function npcTick(dt){const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),one=new THREE.Vector3(1,1,1),off=new THREE.Matrix4(),lm=new THREE.Matrix4();const cnt=ROLE.map(()=>0);let li=0;const cp=camera.position;
 for(const n of NPC.list){const staff=n.pid?Math.min(1,SIM.staffFactor(n.pid)):1;if(n.pid&&staff<=0.01)continue;const P=n.pts;const L=P.length;n.t+=dt*n.spd/Math.max(1,Math.hypot(P[(n.seg+1)%L][0]-P[n.seg][0],P[(n.seg+1)%L][1]-P[n.seg][1]));if(n.t>=1){n.t=0;n.seg=(n.seg+1)%L;}
  const a=P[n.seg],b=P[(n.seg+1)%L];const x=a[0]+(b[0]-a[0])*n.t,z=a[1]+(b[1]-a[1])*n.t;if(Math.abs(x-cp.x)>260||Math.abs(z-cp.z)>260)continue;const y=n.pid?n.y:TERR(x,z);const ry=Math.atan2(b[0]-a[0],b[1]-a[1]);n.x=x;n.z=z;
  q.setFromEuler(e.set(0,ry,0));m4.compose(tmpV.set(x,y,z),q,one);const im=NPC.body[n.role];im.setMatrixAt(cnt[n.role]++,m4);const sw=Math.sin(n.ph+=dt*5)*.5;
  for(const [k,px,py,rx] of [['legL',-.1,.83,sw],['legR',.1,.83,-sw],['armL',-.27,1.42,-sw*.7],['armR',.27,1.42,sw*.7]]){off.compose(tmpV.set(px,py,0),q.setFromEuler(e.set(rx,0,0)),one);lm.multiplyMatrices(m4,off);NPC[k].setMatrixAt(li,lm);}q.setFromEuler(e.set(0,ry,0));li++;}
 NPC.body.forEach((im,i)=>{im.count=cnt[i];im.instanceMatrix.needsUpdate=true;});['legL','legR','armL','armR'].forEach(k=>{NPC[k].count=li;NPC[k].instanceMatrix.needsUpdate=true;});}
// ---------- logistics visuals ----------
const LOG={};
function polyAt(pts,f){const L=[];let tot=0;for(let i=1;i<pts.length;i++){const l=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);L.push(l);tot+=l;}let d=Math.max(0,Math.min(1,f))*tot;let i=0;while(i<L.length-1&&d>L[i]){d-=L[i];i++;}const a=pts[i],b=pts[i+1]||a;const t=L[i]?d/L[i]:0;const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;return {x,z,y:TERR(x,z),ry:Math.atan2(b[0]-a[0],b[1]-a[1])};}
function place(m,p,rev){m.position.set(p.x,p.y,p.z);m.rotation.set(0,p.ry+(rev?PI:0),0);const ahead=TERR(p.x+Math.sin(p.ry+(rev?PI:0))*4,p.z+Math.cos(p.ry+(rev?PI:0))*4);m.rotation.x=-Math.atan2(ahead-p.y,4);m.visible=true;}
function yardTruckGeo(col){return mergeGeometries([part(G.box(2.3,2.3,2.2),col,0,1.7,2.4),part(G.box(2.2,.8,.9),0x1a2a3a,0,2.2,3.55),part(G.box(2.4,.35,6),0x2b2f33,0,1,-.6),part(G.box(2.4,.6,.1),0x444a50,0,1.45,-3.6)].concat([1.9,-2.2].flatMap(z=>[-1,1].map(s=>part(G.cyl(.45,.45,.35,12),0x111111,s*1.05,.45,z,0,0,PI/2)))));}
function movers2(){WS.trucks=[];
 // per-hall forklifts & walkers (v1 style)
 const fg=forkGeo();for(const p of D.PLANTS){if(p.lab||(p.bld&&p.bld!=='hall'&&p.bld!=='warehouse'))continue;const P=WS.plants[p.id];if(!P||P.stub)continue;const m=dyn(mk(fg,M.vc,P.g,0,0,12.2));WS.forks.push({m,a:-36,b:36,z:12.2,ph:Math.random()*10,spd:2.2});}
 LOG.sh=SIM.shuttles.map(()=>dyn(mk(yardTruckGeo(0x2f6fb0),M.vc,scene)));LOG.yt=SIM.yard.map(()=>dyn(mk(yardTruckGeo(0xf2b200),M.vc,scene)));LOG.tgBox=truckGeo('box');LOG.tgPipe=truckGeo('pipe');LOG.tr=[];LOG.ib=[];
 LOG.huBox=new THREE.InstancedMesh(G.box(1.15,.95,1.15),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8}),1600);LOG.huPipe=new THREE.InstancedMesh(G.cyl(.55,.55,6,10).clone().rotateZ(PI/2),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6,metalness:.3}),900);
 [LOG.huBox,LOG.huPipe].forEach(im=>{im.count=0;im.castShadow=true;im.receiveShadow=true;im.userData.keep=true;im.frustumCulled=false;scene.add(im);});npcBuild();}
const huCol=new THREE.Color();const PIPET=new Set(['bundle','spool','joint']);
function logTick(dt){const S=SIM;
 S.shuttles.forEach((s,i)=>{const m=LOG.sh[i];if(s.state==='idle'||!s.route){m.position.set(S.DC_ENTRY[0]+i*4-10,0,S.DC_ENTRY[1]+22);m.rotation.set(0,0,0);s._p=null;return;}const f=s.t/Math.max(.01,s.dur);let p;
  if(s.state==='toPlant')p=polyAt(s.route,1-f);else if(s.state==='load')p=polyAt(s.route,0);else if(s.state==='toDest')p=polyAt(s.route,f);else if(s.state==='unload')p=polyAt(s.route,1);else p=polyAt(s.route,1-f);place(m,p,s.state==='toPlant'||s.state==='back');s._p=m.position;});
 S.yard.forEach((y,i)=>{const m=LOG.yt[i];if(y.state==='idle'||!y.job){m.position.set(150+i*5,-14,300);m.rotation.set(0,PI,0);return;}const r=S.downRoute(y.job.lane);const f=y.t/Math.max(.01,y.dur);const p=y.state==='up'?polyAt(r,1-f):y.state==='load'?polyAt(r,0):y.state==='down'?polyAt(r,f):polyAt(r,1);place(m,p,y.state==='up');});
 const live=S.trucks.filter(t=>t.state!=='gone');while(LOG.tr.length<live.length){LOG.tr.push(dyn(mk(LOG.tgBox,M.vcShiny,scene)));}LOG.tr.forEach((m,i)=>{const t=live[i];if(!t){m.visible=false;return;}m.geometry=t.py?LOG.tgPipe:LOG.tgBox;const f=t.t/Math.max(.01,t.dur);let p,rev=false;
  if(t.state==='inbound')p=polyAt(S.truckRoute(t.lane,t.py),f);else if(t.state==='waiting'||t.state==='loading'){p=polyAt(S.truckRoute(t.lane,t.py),1);}else if(t.state==='weigh')p=polyAt(S.truckOut(t.lane,t.py).slice(0,3),f);else p=polyAt(S.truckOut(t.lane,t.py).slice(2),f);place(m,p,rev);});
 while(LOG.ib.length<S.inbound.length)LOG.ib.push(dyn(mk(truckGeo('coil'),M.vcShiny,scene)));LOG.ib.forEach((m,i)=>{const b=S.inbound[i];if(!b){m.visible=false;return;}const r=S.rmRoute();const f=b.t/Math.max(.01,b.dur);place(m,b.phase==='in'?polyAt(r,f):b.phase==='unload'?polyAt(r,1):polyAt(r,1-f),b.phase==='out');});
 // handling units: placed 10 times a second, with plant lookups from a map
 const _hn=performance.now();if(_hn-(LOG._hT||0)>=100){LOG._hT=_hn;const PLM=LOG._plm||(LOG._plm=Object.fromEntries(D.PLANTS.map(p=>[p.id,p])));
 const m4=new THREE.Matrix4(),one=new THREE.Vector3(1,1,1),q=new THREE.Quaternion();let nb=0,np=0;const cnt={};const dcP=WS.plants.dc,pyP=WS.plants.py;
 for(const h of S.hus){if(h.loc==='GONE')continue;const pipe=PIPET.has(h.type);const k=h.loc;const c=(cnt[k]=(cnt[k]||0)+1)-1;let x,y,z,ry=0;
  if(k.startsWith('P:')){const pid=k.slice(2),d=S.door(pid),pl=PLM[pid];x=d.dx+(d.dx<pl.pos[0]?-1:1)*(2+(c%3)*(pipe?7:1.6));z=pl.pos[1]-6+Math.floor(c/3)%6*2.2;y=(pl.y||0)+(Math.floor(c/18))*1;}
  else if(k==='DC'&&dcP){x=dcP.cx-38+(c%26)*3;z=dcP.cz-13+Math.floor(c/26)%5*6.2;y=1+Math.floor(c/130)*1.8;}
  else if(k==='PY'&&pyP){x=pyP.cx-100+(c%12)*16;z=pyP.cz-24+Math.floor(c/12)%8*6;y=pyP.y+.6+Math.floor(c/96)*1.1;}
  else if(/^(SH|YT|TR):/.test(k)){const id=k.split(':')[1];let m=null;const si=S.shuttles.findIndex(s=>s.id===id);if(si>=0)m=LOG.sh[si];const yi=S.yard.findIndex(s=>s.id===id);if(yi>=0)m=LOG.yt[yi];const ti=S.trucks.filter(t=>t.state!=='gone').findIndex(t=>t.id===id);if(ti>=0)m=LOG.tr[ti];if(!m)continue;const back=k.startsWith('TR')?-7.4+(c%4)*2.8-4.2:-1.4+(c%2)*1.4;tmpV.set(k.startsWith('TR')?((c>>2)%2-.5)*1.2:0,1.75+(pipe?.4:0)+Math.floor(c/8)*1,back);m.localToWorld(tmpV);x=tmpV.x;y=tmpV.y-.5;z=tmpV.z;ry=m.rotation.y;}
  else if(k.startsWith('TS:')){const t=S.trucks.find(t=>t.id===k.slice(3));if(!t)continue;x=S.TT_LANES[t.lane]+((c%2)-.5)*1.6;z=318+Math.floor(c/2)*1.5;y=-14;}
  else if(k==='VEH'&&DRV.m){tmpV.set(0,.4+DRV.lift,2.2);DRV.m.localToWorld(tmpV);x=tmpV.x;y=tmpV.y;z=tmpV.z;ry=DRV.m.rotation.y;}else continue;
  q.setFromEuler(new THREE.Euler(0,ry,0));m4.compose(tmpV.set(x,y+(pipe?.55:.48),z),q,one);huCol.set((PLM[h.plant]||{}).color||'#c8a060');
  if(pipe){if(np<900){LOG.huPipe.setMatrixAt(np,m4);LOG.huPipe.setColorAt(np,huCol);np++;}}else if(nb<1600){LOG.huBox.setMatrixAt(nb,m4);LOG.huBox.setColorAt(nb,huCol.multiplyScalar(.85));nb++;}}
 LOG.huBox.count=nb;LOG.huPipe.count=np;[LOG.huBox,LOG.huPipe].forEach(im=>{im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;});}
 if(WS.pyCranes)WS.pyCranes.forEach(c=>{const at=performance.now()/1000;c.c.position.x=c.c.position.x*.99+(Math.sin(at*.05+c.ph)*(c.L/4-8)+(c.ph?c.L/4:-c.L/4))*.01;c.tro.position.z=Math.sin(at*.09+c.ph*2)*(c.Wd/2-6);const hy=-2-Math.abs(Math.sin(at*.13+c.ph))*5;c.hk.position.y=hy+1;c.cab.scale.y=Math.abs(hy)+.2;c.cab.position.y=-(Math.abs(hy)+.2)/2;});}
// ---------- light pool ----------
const LP={virt:[],pool:[],acc:0};
function lightPool(){const all=WS.lights.hall.concat(WS.lights.proc);all.forEach(l=>{l.updateMatrixWorld(true);const p=new THREE.Vector3();l.getWorldPosition(p);LP.virt.push({src:l,p});if(l.parent)l.parent.remove(l);});for(let i=0;i<10;i++){const l=new THREE.PointLight(0xffffff,0,20,1.4);l.userData.keep=true;scene.add(l);LP.pool.push(l);}}
function lightTick(dt){LP.acc+=dt;if(LP.acc<.15)return;LP.acc=0;const cp=camera.position;const act=LP.virt.filter(v=>v.src.intensity>0.02&&v.src.visible!==false).map(v=>({v,d:v.p.distanceToSquared(cp)})).sort((a,b)=>a.d-b.d).slice(0,LP.pool.length);LP.pool.forEach((l,i)=>{const a=act[i];if(!a){l.intensity=0;return;}const s=a.v.src;l.position.copy(a.v.p);l.color.copy(s.color);l.intensity=s.intensity;l.distance=s.distance;l.decay=s.decay;});}
// ---------- render quality (7 levels) ----------
let aoPass=null;
function setQuality2(q){const map={potato:.5,vlow:.75,low:1,high:Math.min(devicePixelRatio,1.5),ultra:Math.min(devicePixelRatio,2),extreme:Math.min(devicePixelRatio*1.25,2.5),max:Math.min(devicePixelRatio*1.5,3)};const pr=map[q]||1;renderer.setPixelRatio(pr);SIM.quality=q;
 const shadows=!['potato','vlow','low'].includes(q);if(renderer.shadowMap.enabled!==shadows){renderer.shadowMap.enabled=shadows;scene.traverse(o=>{if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true);}});}
 const maxTex=renderer.capabilities.maxTextureSize||4096;const sm=q==='max'?Math.min(8192,maxTex):q==='extreme'||q==='ultra'?4096:2048;sun.shadow.mapSize.set(sm,sm);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}
 LP.pool.forEach((l,i)=>l.visible=!['potato','vlow'].includes(q)&&(q!=='low'||i<4));scene.fog.near=q==='potato'?200:q==='vlow'?300:420;scene.fog.far=q==='potato'?900:q==='vlow'?1400:2400;
 camera.far=scene.fog.far+350;camera.updateProjectionMatrix();sky.scale.setScalar(Math.min(3000,camera.far*1.1));FR&&(FR.t=0);renderer._mpBase=pr;if(composer){composer.dispose();composer=null;}aoPass=null;
 if(shadows){try{const rt=new THREE.WebGLRenderTarget(W*pr,H*pr,{type:THREE.HalfFloatType,samples:q==='high'?4:8});composer=new EffectComposer(renderer,rt);composer.setPixelRatio(pr);composer.setSize(W,H);composer.addPass(new RenderPass(scene,camera));
  if(q==='extreme'||q==='max'){import('three/addons/postprocessing/GTAOPass.js').then(m=>{if(!composer||SIM.quality!==q)return;aoPass=new m.GTAOPass(scene,camera,W,H);aoPass.updateGtaoMaterial({radius:q==='max'?2.4:1.6,distanceExponent:1,thickness:1,scale:1});composer.insertPass(aoPass,1);}).catch(e=>console.warn('AO unavailable',e));}
  {const bp=POL?POL.bloomFor(q):[q==='max'?.5:.42,.55,.95];bloom=new UnrealBloomPass(new THREE.Vector2(W,H),bp[0],bp[1],bp[2]);}composer.addPass(bloom);composer.addPass(new OutputPass());{const gp=KPOL.pass();if(gp)composer.addPass(gp);}{const pp=POL&&POL.pass(q);if(pp)composer.addPass(pp);}}catch(e){console.warn('post failed',e);composer=null;}}
 EMIT.forEach(e=>e.pts.material.uniforms.scale.value=H*pr*1.1);document.querySelectorAll('[data-act="quality"]').forEach(b=>b.classList.toggle('on',b.dataset.v===q));{const qs=document.getElementById('qSel');if(qs)qs.value=q;}
 if(renderer.compileAsync&&WS.built){WS.qBusy=true;const done=()=>{WS.qBusy=false;SIM.toast&&SIM.toast('Render quality ready','ok');};Promise.race([renderer.compileAsync(scene,camera),new Promise(r=>setTimeout(r,4000))]).then(done,done);}}
// ---------- camera views (V) ----------
const VIEWS=[];
function buildViews(){const v=(name,p,t)=>VIEWS.push({name,p,t});v('Whole company — aerial',[160,620,900],[0,-60,-60]);v('Main campus — overview',[120,330,420],[0,0,-10]);v('Energy & utilities district',[0,300,-80],[0,0,-370]);v('Down the hill — terminal & pipe yard',[200,120,170],[-40,-14,330]);
 v('Hill road (truck route)',[230,30,180],[90,-8,250]);v('Truck terminal (down the hill)',[150,40,270],[70,-14,340]);v('Covered pipe yard',[-110,45,250],[-230,-14,335]);v('Pipe yard — under the canopy',[-180,-10,330],[-280,-12,335]);v('Highway gate',[300,10,420],[100,-14,400]);v('Raw-material gate & receiving',[-300,40,-230],[-110,0,-150]);
 v('Pipe rack corridor',[-40,14,-30],[60,6,-44]);v('Parking & HQ plaza',[0,40,215],[0,0,145]);v('Solar field',[-200,40,-240],[-250,0,-195]);v('Wind farm',[160,30,-330],[100,30,-460]);v('Refinery flare',[160,40,-250],[100,20,-290]);v('Cement kiln line',[230,40,-100],[205,4,-150]);v('Substation & utilities',[40,40,-110],[50,0,-150]);
 D.PLANTS.forEach(p=>{const big=p.size[0]>100;const y=p.y||0;v(`${p.code} ${p.short}`,[p.pos[0],y+(big?70:44),p.pos[1]+(big?110:62)],[p.pos[0],y,p.pos[1]-2]);});
 ['valve','fab','hdpe','dc','ref','pg','gls','lum'].forEach(pid=>{const p=D.PLANTS.find(x=>x.id===pid);const y=p.y||0;v(`${p.code} ${p.short} — floor level`,[p.pos[0]-p.size[0]*.35,y+3,p.pos[1]+p.size[1]*.25],[p.pos[0]+10,y+2,p.pos[1]-3]);});}
let viewI=-1;
function gotoView(i){if(typeof i==='string'){i=VIEWS.findIndex(v=>v.name===i);if(i<0)return;}viewI=(i+VIEWS.length)%VIEWS.length;const v=VIEWS[viewI];flyTo(new THREE.Vector3(...v.p),new THREE.Vector3(...v.t),2);SIM.showView&&SIM.showView(`${viewI+1}/${VIEWS.length} · ${v.name}`);}
// ---------- minimap ----------
const MB={x0:-560,x1:560,z0:-540,z1:440};const MX2=x=>(x-MB.x0)/(MB.x1-MB.x0)*mini.width,MZ2=z=>(z-MB.z0)/(MB.z1-MB.z0)*mini.height;
function minimap2(){const w=mini.width,h=mini.height;mg.fillStyle='#0d1310';mg.fillRect(0,0,w,h);mg.fillStyle='#1a2a1c';mg.fillRect(MX2(-430),MZ2(205),MX2(430)-MX2(-430),MZ2(285)-MZ2(205));mg.strokeStyle='#3a3f44';mg.lineWidth=2;
 WS.roads.forEach(pts=>{mg.beginPath();pts.forEach((p,i)=>i?mg.lineTo(MX2(p[0]),MZ2(p[1])):mg.moveTo(MX2(p[0]),MZ2(p[1])));mg.stroke();});mg.beginPath();mg.moveTo(0,MZ2(400));mg.lineTo(w,MZ2(400));mg.stroke();
 D.PLANTS.forEach(p=>{const st=SIM.plantStatus(p.id);mg.fillStyle=SIM.selPlant===p.id?'#ffcf1f':st==='bad'?'#ef4136':st==='warn'?'#8a6d2a':p.color+'aa';mg.fillRect(MX2(p.pos[0]-p.size[0]/2),MZ2(p.pos[1]-p.size[1]/2),Math.max(2,MX2(p.pos[0]+p.size[0]/2)-MX2(p.pos[0]-p.size[0]/2)),Math.max(2,MZ2(p.pos[1]+p.size[1]/2)-MZ2(p.pos[1]-p.size[1]/2)));});
 mg.fillStyle='#7fd0f0';SIM.trucks.forEach((t,i)=>{const m=LOG.tr[SIM.trucks.filter(x=>x.state!=='gone').indexOf(t)];if(m&&m.visible)mg.fillRect(MX2(m.position.x)-1.5,MZ2(m.position.z)-1.5,3,3);});
 const c=DRV.m?DRV.m.position:camera.position;mg.fillStyle='#fff';mg.beginPath();mg.arc(MX2(c.x),MZ2(c.z),3,0,TAU);mg.fill();if(POL)POL.mini(mg,MX2,MZ2,w,h);}
function miniClick(e){const r=mini.getBoundingClientRect();const x=MB.x0+(e.clientX-r.left)/r.width*(MB.x1-MB.x0),z=MB.z0+(e.clientY-r.top)/r.height*(MB.z1-MB.z0);const p=D.PLANTS.find(p=>Math.abs(x-p.pos[0])<p.size[0]/2+4&&Math.abs(z-p.pos[1])<p.size[1]/2+4);if(p)SIM.selectPlant(p.id);else SIM.A.overview();}
// ---------- driving ----------
const DRV={m:null,v:0,h:0,lift:0,cam:0,id:null};
function vehGeo(v){const c=parseInt(v[6].slice(1),16);const P=[];const W=(x,z,r)=>{for(const s of [-1,1])P.push(part(G.cyl(r||.35,r||.35,.28,12),0x111111,s*x,r||.35,z,0,0,PI/2));};
 switch(v[0]){case 'fork':case 'reach':case 'side':P.push(part(G.box(1.2,1,2.1),c,0,.85,0),part(G.box(1.1,1.2,.7),0x333333,0,1,-.95),part(G.box(.08,2.6,.08),0x222222,-.35,1.6,1.1),part(G.box(.08,2.6,.08),0x222222,.35,1.6,1.1),part(G.box(1.1,.06,1.3),0x222222,0,2.2,-.1));for(const x of [-.5,.5])P.push(part(G.box(.06,1,.06),0x222222,x,1.75,-.7),part(G.box(.06,1,.06),0x222222,x,1.75,.6));W(.6,.6);W(.6,-.7,.3);break;
  case 'tele':P.push(part(G.box(2.2,1.2,4.6),c,0,1.2,0),part(G.box(1,1.6,1.4),0x333333,-.6,2.2,-.4),part(G.box(.5,.5,4.4),c,.4,2.4,.4,-.25,0,0));W(1,1.4,.6);W(1,-1.4,.6);break;
  case 'jack':P.push(part(G.box(.8,1,.7),c,0,.6,-.6),part(G.box(.6,.1,1.2),0x333333,0,.15,.5),part(G.box(.05,1,.05),0x222222,0,1.4,-1));W(.25,-.6,.15);break;
  case 'tug':P.push(part(G.box(1,1.2,1.6),c,0,.9,0));for(let i=1;i<=3;i++){P.push(part(G.box(1.1,.5,1.8),0x8a8f96,0,.6,-i*2.3));W(.5,-i*2.3,.25);}W(.45,.5,.25);break;
  case 'yard':P.push(part(G.box(2.3,2.2,2.2),c,0,1.8,1),part(G.box(2.4,.5,4.5),0x2b2f33,0,.9,-.6),part(G.cyl(.6,.6,.2,16),0x222222,0,1.3,-2.2));W(1.05,1.4,.5);W(1.05,-2,.5);break;
  case 'semi':return truckGeo('pipe');
  case 'pickup':P.push(part(G.box(1.9,.8,5),c,0,.9,0),part(G.box(1.8,.7,2.2),c,0,1.6,.6),part(G.box(1.7,.5,1.8),0x1a2a3a,0,1.65,.65),part(G.box(1.9,.15,.2),0xf2a500,0,2.05,.6));W(.85,1.6,.38);W(.85,-1.6,.38);break;
  case 'crane':P.push(part(G.box(2.6,1.2,7),c,0,1.4,0),part(G.box(1.2,1.4,1.6),0x333333,.6,2.6,2),part(G.box(.6,.6,9),c,0,3.2,-2,-.35,0,0));W(1.2,2.4,.6);W(1.2,-2.4,.6);break;
  case 'scissor':P.push(part(G.box(1.2,.6,2.4),c,0,.5,0),part(G.box(1.2,.1,2.4),0x333333,0,2.6,0),part(G.box(.05,2,.05),0x222222,.55,1.6,.9),part(G.box(.05,2,.05),0x222222,-.55,1.6,-.9));W(.55,.8,.2);W(.55,-.8,.2);break;}
 return mergeGeometries(P);}
function driveStart(id){const v=D.VEHICLES.find(x=>x[0]===id)||D.VEHICLES[0];driveEnd(true);if(mode==='walk')setMode('orbit',true);const g=vehGeo(v);DRV.m=dyn(mk(g,v[0]==='semi'?M.vcShiny:M.vc,scene));DRV.v=0;DRV.lift=0;DRV.id=v[0];DRV.spec=v;const t=controls.target;const sx=SIM.DC_ENTRY[0]-14,sz=SIM.DC_ENTRY[1]+26;DRV.m.position.set(sx,0,sz);DRV.h=PI;DRV.m.rotation.y=DRV.h;controls.enabled=false;mode='drive';
 SIM.drive={name:v[1],cap:v[5],v:0,hu:null};SIM.toast(`Driving the ${v[1]} — W/S, A/D, R/F lift, E pick/drop, C camera, Esc to exit`,'ok');SIM.renderHud();}
function driveEnd(silent){if(!DRV.m)return;if(SIM.drive&&SIM.drive.hu){SIM.dropHU(SIM.drive.hu,'back');}scene.remove(DRV.m);DRV.m=null;SIM.drive=null;mode='orbit';controls.enabled=true;controls.target.copy(camera.position).add(new THREE.Vector3(0,-10,-20));if(!silent)SIM.renderHud();}
function driveTick(dt){const m=DRV.m;if(!m)return;const v=DRV.spec;const thr=(keys.KeyW||keys.ArrowUp||padState.f?1:0)-(keys.KeyS||keys.ArrowDown||padState.b?1:0);const st=(keys.KeyA||keys.ArrowLeft||padState.l?1:0)-(keys.KeyD||keys.ArrowRight||padState.r?1:0);
 DRV.v+=thr*v[3]*dt*(thr*DRV.v<0?2:1);DRV.v*=Math.pow(thr?0.995:0.96,dt*60);DRV.v=Math.max(-v[2]*.4,Math.min(v[2],DRV.v));DRV.h+=st*v[4]*dt*Math.max(-1,Math.min(1,DRV.v/2));
 const nx=m.position.x+Math.sin(DRV.h)*DRV.v*dt,nz=m.position.z+Math.cos(DRV.h)*DRV.v*dt;const hit=WS.aabb.some(b=>nx>b[0]-1.2&&nx<b[2]+1.2&&nz>b[1]-1.2&&nz<b[3]+1.2);if(hit){DRV.v*=-.2;}else{m.position.x=nx;m.position.z=nz;}
 m.position.y=TERR(m.position.x,m.position.z);m.rotation.set(0,DRV.h,0);const ah=TERR(m.position.x+Math.sin(DRV.h)*2,m.position.z+Math.cos(DRV.h)*2);m.rotation.x=-Math.atan2(ah-m.position.y,2);
 if(keys.KeyR)DRV.lift=Math.min(v[5]==='lift'?8:4,DRV.lift+dt*1.2);if(keys.KeyF)DRV.lift=Math.max(0,DRV.lift-dt*1.2);SIM.drive.v=DRV.v;
 const back=[[0,4.5,-9],[0,2.4,.4],[0,40,-.1]][DRV.cam];const want=new THREE.Vector3(back[0],back[1],back[2]);m.localToWorld(want);camera.position.lerp(want,DRV.cam===1?1:Math.min(1,dt*4));const look=new THREE.Vector3(0,1.5+(DRV.cam===2?-1:0),DRV.cam===1?10:6);m.localToWorld(look);camera.lookAt(look);
 SIM.enterZone&&(()=>{let z=null;for(const p of D.PLANTS){if(Math.abs(m.position.x-p.pos[0])<p.size[0]/2&&Math.abs(m.position.z-p.pos[1])<p.size[1]/2){z=p.id;break;}}if(z!==SIM.zone&&!SIM.videoOn)SIM.zone=z;})();}
function driveAct(){const m=DRV.m;if(!m||SIM.drive.cap==='none')return;const pos=m.position;if(SIM.drive.hu){const dDC=Math.hypot(pos.x-SIM.DC_ENTRY[0],pos.z-SIM.DC_ENTRY[1]),dPY=Math.hypot(pos.x-SIM.PY_ENTRY[0],pos.z-SIM.PY_ENTRY[1]);const h=SIM.drive.hu;
  if(dDC<16){SIM.dropHU(h,'DC');SIM.drive.hu=null;}else if(dPY<20){h.loc='PY';h.claim=null;SIM.log1('Logistics',`${h.id} delivered to the pipe yard by ${SIM.drive.name} (player)`);SIM.toast(`${h.id} delivered to the pipe yard`,'ok');SIM.drive.hu=null;}else SIM.toast('Drop at DC1 goods-in (west door) or the pipe-yard entrance','warn');SIM.renderHud();return;}
 let best=null,bd=1e9;for(const p of D.PLANTS){if(!SIM.atPlant||!p.rate)continue;const d=SIM.door(p.id);const dd=Math.hypot(pos.x-d.dx,pos.z-p.pos[1]);if(dd<bd){bd=dd;best=p.id;}}
 if(best&&bd<18){const h=SIM.pickHU(best);if(h){SIM.drive.hu=h;SIM.toast(`Picked up ${h.id} (${h.type}, ${h.qty} units) from ${D.PLANTS.find(p=>p.id===best).code}`,'ok');}else SIM.toast('Nothing staged here right now','warn');}else SIM.toast('Drive to a plant staging pad (outside a plant door) to pick up','warn');SIM.renderHud();}
// ---------- mode helpers: hero item, rep, markers, golf cart, route fly ----------
const HERO={m:null,from:null,to:null,t:0,dur:1,path:null};let follow=null;
function heroGeo(sku){const t=sku.type;if(['joint','pipe','spool','bend','lumber'].includes(t))return G.cyl(.22,.22,3,16).clone().rotateZ(PI/2);if(t==='flow'||t==='readymix')return G.sph(.6,16,12);if(['valve','ball','gate'].includes(t))return G.box(.8,.8,1);return G.box(.7,.6,.7);}
function stPos(id){if(WS.st[id])return stWorld(id,1.4);if(id==='hwy')return new THREE.Vector3(-620,-12.5,400);const pl=D.PLANTS.find(p=>p.id===id);if(pl)return new THREE.Vector3(pl.pos[0],(pl.y||0)+1,pl.pos[1]);return new THREE.Vector3(0,1,0);}
function makePhase(i){const mk_=SIM.make;if(!mk_)return;const p=mk_.ph[i],prev=mk_.ph[Math.max(0,i-1)];if(!HERO.m){const mat=new THREE.MeshStandardMaterial({color:0xffd24a,emissive:0xffa000,emissiveIntensity:.9,metalness:.5,roughness:.35});HERO.m=dyn(mk(heroGeo(mk_.sku),mat,scene));HERO.m.castShadow=true;HERO.halo=dyn(mk(G.tor(1.2,.05,6,32),M.selRing,scene,0,0,0,PI/2,0,0));
  if(mk_.sku.lib&&SIM.lib){const meta=SIM.lib.find(x=>x.id===mk_.sku.lib);if(meta)loadLibGeo(meta).then(g=>{if(HERO.m&&g){g.computeBoundingSphere();const s=Math.min(3,.9/Math.max(.05,g.boundingSphere.radius));HERO.m.geometry=g;HERO.m.scale.setScalar(s);}}).catch(()=>{});}}
 if(p.where==='map'){HERO.m.visible=false;HERO.halo.visible=false;return;}HERO.m.visible=true;HERO.halo.visible=true;const a=i?HERO.m.position.clone():stPos(prev.where),b=stPos(p.where);let path=null;
 if(p.move==='shuttle')path=SIM.route(p.from||mk_.sku.pid,p.where.startsWith('PY')?'PY':'DC').map(q=>new THREE.Vector3(q[0],TERR(q[0],q[1])+2,q[1]));
 else if(p.move==='downhill')path=SIM.downRoute(0).map(q=>new THREE.Vector3(q[0],TERR(q[0],q[1])+2,q[1]));else if(p.move==='truck'&&p.where==='hwy')path=SIM.truckOut(0,false).map(q=>new THREE.Vector3(q[0],TERR(q[0],q[1])+3,q[1]));
 if(kpMakeRide(i,p,prev,a,b))return;rideStop();if(path){path.unshift(a);path.push(b);}HERO.path=path||[a,new THREE.Vector3((a.x+b.x)/2,Math.max(a.y,b.y)+Math.min(20,a.distanceTo(b)*.25),(a.z+b.z)/2),b];HERO.t=0;HERO.dur=['move','ship'].includes(p.k)?8:2.6;follow='hero';}
function heroTick(dt){if(!HERO.m||!HERO.m.visible||RIDE.on)return;HERO.t=Math.min(1,HERO.t+dt/HERO.dur);const P=HERO.path;let pos;if(P.length===3&&!SIM.make?.ph[SIM.make.i]?.move?.match(/shuttle|downhill|truck/)){const c=new THREE.QuadraticBezierCurve3(P[0],P[1],P[2]);pos=c.getPoint(ease(HERO.t));}else{const L=[];let tot=0;for(let i=1;i<P.length;i++){L.push(P[i].distanceTo(P[i-1]));tot+=L[L.length-1];}let d=ease(HERO.t)*tot,i=0;while(i<L.length-1&&d>L[i]){d-=L[i];i++;}pos=P[i].clone().lerp(P[i+1]||P[i],L[i]?d/L[i]:0);}
 HERO.m.position.copy(pos);HERO.m.rotation.y+=dt*.8;HERO.halo.position.copy(pos);HERO.halo.position.y-=.6;const s=1+Math.sin(performance.now()*.006)*.12;HERO.halo.scale.set(s,s,s);
 if(follow==='hero'&&!tw){const tgt=pos.clone();kpCam(tgt,dt,kcam==='chase'?kpHeroCam(tgt):null,tgt);}}
function makeEnd(){rideStop();if(YOU.w)YOU.w.g.visible=false;if(HERO.m){scene.remove(HERO.m);scene.remove(HERO.halo);HERO.m=null;}follow=null;}
// quality representative
let REPM=null;const REPS={a:null,b:null,t:1};
function isoStop(s){if(!REPM){REPM=worker(scene,0x2b6fd6,0xffffff,0,0,0);REPM.g.userData.dyn=true;B(REPM.g,.3,.4,.03,M.white,.3,1.15,.25);}const p=stWorld(s.st,0);const tg=new THREE.Vector3(p.x+3,p.y,p.z+5);REPS.a=REPM.g.position.clone();if(REPS.a.lengthSq()<1)REPS.a=tg.clone().add(new THREE.Vector3(0,0,10));REPS.b=tg;REPS.t=0;REPM.g.visible=true;
 flyTo(tg.clone().add(new THREE.Vector3(8,6.5,13)),tg.clone().add(new THREE.Vector3(-2,1.4,-3)),2.2);follow=null;}
function repTick(dt){if(!REPM||!REPM.g.visible||!REPS.a)return;if(REPS.t<1){REPS.t=Math.min(1,REPS.t+dt/3);REPM.g.position.lerpVectors(REPS.a,REPS.b,REPS.t);const d=REPS.b.clone().sub(REPS.a);REPM.g.rotation.y=Math.atan2(d.x,d.z);const sw=Math.sin(performance.now()*.01)*.5;REPM.legs[0].rotation.x=sw;REPM.legs[1].rotation.x=-sw;}else{REPM.legs[0].rotation.x=0;REPM.legs[1].rotation.x=0;REPM.g.rotation.y=Math.atan2(camera.position.x-REPM.g.position.x,camera.position.z-REPM.g.position.z);}}
function isoEnd(){if(REPM)REPM.g.visible=false;}
// shift markers & carried item
const MK={beam:null,ring:null,carry:null,hold:0};
function shiftTargetPos(t){const sh=SIM.shift;if(!sh)return null;const pl=D.PLANTS.find(p=>p.id===sh.pid);const y=pl.y||0;if(t==='break'){const P=WS.plants[pl.id];return new THREE.Vector3(pl.pos[0]-pl.size[0]/2+5,y,pl.pos[1]+pl.size[1]/2-5);}if(t==='stage'){const d=SIM.door(pl.id);return new THREE.Vector3(pl.bld==='hall'||!pl.bld?d.dx-(d.dx<pl.pos[0]?-6:6):pl.pos[0],y,pl.bld==='hall'||!pl.bld?pl.pos[1]:pl.pos[1]+pl.size[1]/2-6);}if(WS.st[t])return stWorld(t,0).add(new THREE.Vector3(0,0,3.6));return null;}
function shiftTick(dt){const sh=SIM.shift;if(!MK.beam){const bm=new THREE.MeshBasicMaterial({transparent:true,opacity:.35,depthWrite:false});bm.color=new THREE.Color(0xffcf1f);const rm=new THREE.MeshBasicMaterial({});rm.color=new THREE.Color(0xffcf1f);MK.beam=dyn(mk(G.cyl(.35,.35,12,12,true),bm,scene));MK.beam.castShadow=false;MK.ring=dyn(mk(G.tor(1.4,.08,6,32),rm,scene,0,0,0,PI/2,0,0));MK.carry=dyn(mk(G.box(.5,.35,.4),M.card,camera,0,-.45,-.9));MK.carry.castShadow=false;}
 const t=sh?SIMtarget():null;MK.beam.visible=MK.ring.visible=!!t;MK.carry.visible=!!(sh&&sh.carry);if(!t)return;const p=shiftTargetPos(t);if(!p){MK.beam.visible=MK.ring.visible=false;return;}const brk=t==='break';MK.beam.material.color.set(brk?0x2fbf71:0xffcf1f);MK.ring.material.color.set(brk?0x2fbf71:0xffcf1f);MK.beam.position.set(p.x,p.y+6,p.z);MK.ring.position.set(p.x,p.y+.15,p.z);MK.ring.rotation.z+=dt*2;
 const near=Math.hypot(camera.position.x-p.x,camera.position.z-p.z)<3.2;if(near&&keys.KeyE){MK.hold+=dt;const need=(sh.cur&&sh.cur.hold&&!brk)?sh.cur.hold:0;if(MK.hold>=need){MK.hold=-99;SIM.shiftInteract(t);}}if(!keys.KeyE)MK.hold=0;}
const SIMtarget=()=>SIM.shiftTarget();
// golf cart
const CART={m:null,drv:null,t:0,a:null,b:null,pid:null,miss:null,back:false};
function cartCome(pid){const c=SIM.cart;if(!c)return;if(!CART.m){CART.m=dyn(mk(mergeGeometries([part(G.box(1.3,.5,2.4),0xffffff,0,.55,0),part(G.box(1.3,.06,1.6),0xffffff,0,2,.0),part(G.box(.05,1.4,.05),0x222222,.6,1.3,.75),part(G.box(.05,1.4,.05),0x222222,-.6,1.3,.75),part(G.box(.05,1.4,.05),0x222222,.6,1.3,-.75),part(G.box(.05,1.4,.05),0x222222,-.6,1.3,-.75),part(G.box(1.2,.5,.5),0x2b6fd6,0,.9,-.2)].concat([.8,-.8].flatMap(z=>[-1,1].map(s=>part(G.cyl(.25,.25,.2,12),0x111111,s*.62,.25,z,0,0,PI/2))))),M.vc,scene));CART.drv=worker(CART.m,0xff7a1a,0xffffff,0,0,-.2);CART.drv.g.position.y=-.4;}
 const cp=camera.position;const d=new THREE.Vector3();camera.getWorldDirection(d);d.y=0;d.normalize();const b=new THREE.Vector3(cp.x+d.x*3.5,TERR(cp.x,cp.z)+(D.PLANTS.find(p=>p.id===pid).y&&Math.abs(cp.z-335)<60?0:0),cp.z+d.z*3.5);const a=b.clone().add(new THREE.Vector3(-d.z*40,0,d.x*40));a.y=TERR(a.x,a.z);b.y=cp.y-1.7;CART.a=a;CART.b=b;CART.t=0;CART.pid=pid;CART.miss=c.miss;CART.back=false;CART.m.visible=true;}
function cartTick(dt){if(!CART.m||!CART.m.visible)return;CART.t=Math.min(1,CART.t+dt/5);const a=CART.back?CART.b:CART.a,b=CART.back?CART.a:CART.b;CART.m.position.lerpVectors(a,b,ease(CART.t));CART.m.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
 if(CART.t>=1&&!CART.back&&CART.pid){const pid=CART.pid;CART.pid=null;SIM.safetyVideo(pid,CART.miss);}if(CART.t>=1&&!CART.back&&!CART.pid&&!SIM.videoOn){CART.back=true;CART.t=0;}if(CART.t>=1&&CART.back)CART.m.visible=false;}
// ---- KP: shuttle / golf-cart rides between campus areas + floor-level guide ----
const RIDE={on:false,m:null};const YOU={w:null};const GD={on:false,w:null};
function kpCart(){if(RIDE.m)return;const P=(g,c,x,y,z,rx,ry,rz)=>part(g,c,x,y,z,rx||0,ry||0,rz||0);
 const geo=mergeGeometries([P(G.box(1.4,.5,3.2),0xf4f6f8,0,.55,0),P(G.box(1.42,.12,3.22),0x1f7a4d,0,.36,0),P(G.box(1.4,.06,2.6),0xf4f6f8,0,2.05,-.1),P(G.box(1.3,.5,.12),0x1f7a4d,0,1.05,-.25),P(G.box(1.3,.5,.12),0x1f7a4d,0,1.05,-1.25),P(G.box(1.3,.12,.5),0x26303a,0,.86,-.05),P(G.box(1.3,.12,.5),0x26303a,0,.86,-1.0),P(G.box(1.3,.7,.06),0x9fd3ff,0,1.6,1.25,-.25),P(G.box(1.2,.3,.6),0x3a4650,0,.95,1.0)]
  .concat([[.66,.75],[-.66,.75],[.66,-1.4],[-.66,-1.4]].map(([x,z])=>P(G.box(.05,1.5,.05),0x222222,x,1.3,z)))
  .concat([1.05,-1.1].flatMap(z=>[-1,1].map(s=>P(G.cyl(.28,.28,.22,14),0x111111,s*.66,.28,z,0,0,PI/2)))));
 RIDE.m=dyn(mk(geo,M.vc,scene));RIDE.m.castShadow=true;RIDE.drv=worker(RIDE.m,0x1f7a4d,0xffffff,.32,-.15,PI);RIDE.drv.g.position.y=-.42;RIDE.m.visible=false;}
function kpYou(){if(!YOU.w){YOU.w=worker(scene,0xffcf1f,0xffffff,0,0,0);YOU.w.g.visible=false;}return YOU.w;}
const GDW={};const GDC={guide:[0x2fbf71,0x2fbf71],al:[0x1c2b4f,0x2a1a10],chuck:[0xe0702a,0xf2c200]};
function kpGuideW(){const who=GD.who||'guide';if(!GDW[who]){GDW[who]=worker(scene,GDC[who][0],GDC[who][1],0,0,0);GDW[who].g.visible=false;if(who==='al'){const tie=new THREE.Mesh(new THREE.BoxGeometry(.07,.36,.02),new THREE.MeshStandardMaterial({color:0xc81e28}));tie.position.set(0,1.2,.13);GDW[who].g.add(tie);}}for(const k in GDW)if(k!==who)GDW[k].g.visible=false;GD.w=GDW[who];return GD.w;}
function kpLegs(w,t,on){w.legs.forEach((l,i)=>l.rotation.x=on?Math.sin(t*9+i*PI)*.55:0);w.arms.forEach((a,i)=>a.rotation.x=on?Math.sin(t*9+i*PI+PI)*.45:0);}
function kpPlantOf(id){const s=SIM.st[id];if(s)return s.plant;return D.PLANTS.find(p=>p.id===id)?id:null;}
function kpRoad(pa,pb){const A=SIM.plants[pa]&&SIM.plants[pa].def,B=SIM.plants[pb]&&SIM.plants[pb].def;if(!A||!B)return null;const da=SIM.door(pa),db=SIM.door(pb);const za=A.pos[1],zb=B.pos[1];if(A.park||B.park){const Z=D.PARK.z0;const out=(d,z,P)=>P.park?[[d.dx,z],[d.x,z],[d.x,Z]]:[[d.dx,z],[d.x,z],[d.x,23],[450,23],[450,Z]];const qa=out(da,za,A),qb=out(db,zb,B).reverse();return qa.concat(qb);}
 let q=[[da.dx,za],[da.x,za]];if(da.x===db.x)q.push([db.x,zb]);else{const zm=Math.abs(za-23)+Math.abs(zb-23)<Math.abs(za-zb)+60?23:(za+zb)/2;q.push([da.x,zm],[db.x,zm],[db.x,zb]);}q.push([db.dx,zb]);return q;}
function kpPath3(q){return q.map(p=>new THREE.Vector3(p[0],TERR(p[0],p[1])+.02,p[1]));}
function plen(P){let L=0;for(let i=1;i<P.length;i++)L+=P[i].distanceTo(P[i-1]);return L;}
function pat(P,d){for(let i=1;i<P.length;i++){const l=P[i].distanceTo(P[i-1]);if(d<=l||i===P.length-1){const k=l?Math.min(1,d/l):1;return {p:P[i-1].clone().lerp(P[i],k),dir:P[i].clone().sub(P[i-1]).setY(0).normalize()};}d-=l;}return {p:P[P.length-1].clone(),dir:new THREE.Vector3(0,0,1)};}
// a: where you start (Vector3), b: where you end; q: 2D road points. who: [figures riding]. done: callback
function rideStart(q,a,b,label,done,riders){kpCart();const P=kpPath3(q);if(P.length<2)return false;const L=plen(P);RIDE.P=P;RIDE.L=L;RIDE.a=a.clone();RIDE.b=b.clone();RIDE.t=0;RIDE.ph=0;RIDE.dur=Math.max(5,Math.min(16,L/16));RIDE.done=done;RIDE.riders=riders||[kpYou()];RIDE.on=true;SIM.kpRiding=true;RIDE.m.visible=true;
 const s=pat(P,0);RIDE.m.position.copy(s.p);RIDE.m.rotation.y=Math.atan2(s.dir.x,s.dir.z);RIDE.riders.forEach(w=>w.g.visible=true);RIDE.label=label;SIM.kpRideMsg&&SIM.kpRideMsg(label);follow=null;tw=null;if(mode!=='orbit')setMode('orbit');return true;}
function rideStop(){if(!RIDE.on)return;RIDE.on=false;SIM.kpRiding=false;RIDE.m.visible=false;(RIDE.riders||[]).forEach(w=>{if(w!==GD.w)w.g.visible=false;});SIM.kpRideMsg&&SIM.kpRideMsg(null);}
function rideTick(dt){if(!RIDE.on)return;RIDE.t+=dt;const P=RIDE.P,seat=[[-.32,-.25],[.32,-1.0],[-.32,-1.0]];const walkT=1.4;let camAt=null,camLook=null;
 const cart=RIDE.m;const rot=cart.rotation.y;const off=(x,z)=>new THREE.Vector3(x*Math.cos(rot)+z*Math.sin(rot),0,-x*Math.sin(rot)+z*Math.cos(rot));
 if(RIDE.ph===0){const k=Math.min(1,RIDE.t/walkT);RIDE.riders.forEach((w,i)=>{const tgt=cart.position.clone().add(off(seat[i][0]*3.2,seat[i][1]));w.g.position.copy(RIDE.a.clone().setY(TERR(RIDE.a.x,RIDE.a.z)).lerp(tgt,ease(k)));w.g.position.y=Math.max(w.g.position.y,TERR(w.g.position.x,w.g.position.z));w.g.rotation.y=Math.atan2(tgt.x-RIDE.a.x,tgt.z-RIDE.a.z);kpLegs(w,RIDE.t,k<1);});
  camAt=cart.position.clone().add(off(6,-5)).add(new THREE.Vector3(0,3,0));camLook=cart.position.clone().add(new THREE.Vector3(0,1.2,0));if(k>=1){RIDE.ph=1;RIDE.t=0;}}
 else if(RIDE.ph===1){const k=Math.min(1,RIDE.t/RIDE.dur);const s=pat(P,ease(k)*RIDE.L);cart.position.copy(s.p);const ry=Math.atan2(s.dir.x,s.dir.z);let d=ry-cart.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));cart.rotation.y+=d*Math.min(1,dt*6);
  RIDE.riders.forEach((w,i)=>{w.g.position.copy(cart.position.clone().add(off(seat[i][0],seat[i][1])));w.g.position.y=cart.position.y-.42;w.g.rotation.y=cart.rotation.y;kpLegs(w,0,false);});
  const back=new THREE.Vector3(Math.sin(cart.rotation.y),0,Math.cos(cart.rotation.y));camAt=cart.position.clone().sub(back.clone().multiplyScalar(8)).add(new THREE.Vector3(0,3.4,0));camLook=cart.position.clone().add(back.multiplyScalar(6)).add(new THREE.Vector3(0,1.2,0));if(k>=1){RIDE.ph=2;RIDE.t=0;RIDE.from=RIDE.riders.map(w=>w.g.position.clone());}}
 else{const k=Math.min(1,RIDE.t/walkT);RIDE.riders.forEach((w,i)=>{const tgt=RIDE.b.clone().add(new THREE.Vector3(i*.7,0,0));tgt.y=TERR(tgt.x,tgt.z);w.g.position.copy(RIDE.from[i].clone().lerp(tgt,ease(k)));w.g.rotation.y=Math.atan2(tgt.x-RIDE.from[i].x,tgt.z-RIDE.from[i].z);kpLegs(w,RIDE.t,k<1);});
  camAt=cart.position.clone().add(off(-6,-5)).add(new THREE.Vector3(0,3,0));camLook=RIDE.riders[0].g.position.clone().add(new THREE.Vector3(0,1.3,0));if(k>=1){const d=RIDE.done;rideStop();d&&d();return;}}
 if(camAt){kpCam(RIDE.m.position.clone(),dt,camAt,camLook,RIDE.ph===1?RIDE.m.rotation.y:null,3,4);camera.lookAt(controls.target);}}
// make / inspect hook: returns true if a ride took over this phase
function kpMakeRide(i,p,prev,a,b){if(!i||SIM.kpShuttle===false||!p||!prev)return false;let q=null,label='';
 if(p.move==='shuttle'){const pa=kpPlantOf(prev.where);if(pa&&SIM.plants[pa]){q=SIM.route(p.from||pa,p.where.startsWith('PY')?'PY':'DC');label='Riding the campus shuttle to '+(p.where.startsWith('PY')?'the pipe yard':'the distribution centre');}}
 else if(!['truck','downhill'].includes(p.move)&&!['move','ship'].includes(p.k)){const pa=kpPlantOf(prev.where),pb=kpPlantOf(p.where);if(pa&&pb&&pa!==pb){q=kpRoad(pa,pb);const d=SIM.plants[pb].def;label='Golf cart to '+(d.short||d.name);}}
 if(!q)return false;const st=rideStart(q,a,b,label,()=>{if(!HERO.m)return;HERO.path=[b,b,b];HERO.t=1;HERO.dur=1;HERO.m.visible=true;HERO.halo.visible=true;YOU.w&&(YOU.w.g.visible=false);follow='hero';},[kpYou()]);
 if(st){HERO.m.visible=true;HERO.halo.visible=false;}return st;}
function kpHeroRide(){if(!RIDE.on||!HERO.m)return;const c=RIDE.m;HERO.m.position.copy(RIDE.ph===1?c.position.clone().add(new THREE.Vector3(0,1.3,0)):RIDE.ph===0?RIDE.a:RIDE.b);}
// ---- floor guide ----
function kpStops(){const sel=window.KPC&&(KPC.mode==='campaign'||(KPC.mode==='llp'||KPC.mode==='campus'))?KPC.sel:null;const out=[];D.PLANTS.forEach(p=>{if(sel&&!sel.has(p.id))return;if(!WS.plants[p.id]||!WS.plants[p.id].g.visible)return;p.stations.forEach(s=>{if(WS.st[s.id])out.push(s.id);});});return out;}
function kpStand(id){const v=stWorld(id,0);const s=WS.st[id];const f=new THREE.Vector3(0,0,s.fcz+2.6);s.g.localToWorld(f);f.y=TERR(f.x,f.z);const pl=D.PLANTS.find(p=>p.id===kpPlantOf(id));if(pl&&pl.y&&pl.bld!=='outdoor')f.y=Math.max(f.y,pl.y);v.y=f.y;return {stand:f,look:v};}

// ---------- cinematic camera for Quality University lessons: wide fly-around, guide shot, orbit, low dolly, and cut-aways ("meanwhile") to working lines elsewhere ----------
GD.cine=null;
SIM.guideCine=o=>{GD.cine=o?Object.assign({on:true,t:0,bi:0,last:-1},o):null;};
SIM.camForce=v=>{if(v){if(SIM._kc0==null)SIM._kc0=kcam;kcam=v;}else if(SIM._kc0!=null){kcam=SIM._kc0;SIM._kc0=null;}};
const CV={a:new THREE.Vector3(),l:new THREE.Vector3()};
function cineSet(dt,at,look,k){camera.position.lerp(at,Math.min(1,dt*(k||1.1)));controls.target.lerp(look,Math.min(1,dt*(k||1.1)*1.4));camera.lookAt(controls.target);}
function cineCam(dt,id,S_){const C=GD.cine;C.t+=dt;const SH=7;const seq=C.newSite?['wide','guide','orbit','meanwhile','low','wide2','meanwhile']:['guide','orbit','meanwhile','low','wide','meanwhile'];
 const n=Math.floor(C.t/SH);let shot=seq[n%seq.length];const u=(C.t%SH)/SH;const brl=(C.broll||[]).filter(x=>WS.st[x]&&x!==id);
 if(shot==='meanwhile'&&!brl.length)shot='orbit';
 if(n!==C.last){C.last=n;if(shot==='meanwhile'){const bid=brl[C.bi++%brl.length];C.cur=bid;SIM.kpCineInfo&&SIM.kpCineInfo(bid);}else{C.cur=null;SIM.kpCineInfo&&SIM.kpCineInfo(null);}C.cut=true;}
 const look=S_.look.clone();const pid=kpPlantOf(id);const P=WS.plants[pid];const w=GD.w;
 const inB=kpBldAt(look);const clampIn=v=>{if(inB){v.x=Math.min(inB.x1,Math.max(inB.x0,v.x));v.z=Math.min(inB.z1,Math.max(inB.z0,v.z));v.y=Math.min(v.y,inB.H-1.2);}return v;};
 let at,lk,k=1.2;
 if(shot==='guide'){const fwd=new THREE.Vector3(Math.sin(w.g.rotation.y),0,Math.cos(w.g.rotation.y));const rt=new THREE.Vector3(fwd.z,0,-fwd.x);at=clampIn(w.g.position.clone().sub(fwd.clone().multiplyScalar(4.4)).add(rt.multiplyScalar(1.6-u*1.2)).add(new THREE.Vector3(0,1.9,0)));lk=look.clone().add(new THREE.Vector3(0,1.3,0));}
 else if(shot==='orbit'){const a=(C.t*.16)+(C.seed||0);at=clampIn(look.clone().add(new THREE.Vector3(Math.cos(a)*8.5,3.6+Math.sin(C.t*.3)*.8,Math.sin(a)*8.5)));lk=look.clone().add(new THREE.Vector3(0,1.4,0));}
 else if(shot==='low'){const a=(C.seed||0)+1.9;const side=new THREE.Vector3(-Math.sin(a),0,Math.cos(a));at=clampIn(look.clone().add(new THREE.Vector3(Math.cos(a)*5.2,1.25,Math.sin(a)*5.2)).add(side.multiplyScalar((u-.5)*5)));lk=look.clone().add(new THREE.Vector3(0,1.6,0));}
 else if((shot==='wide'||shot==='wide2')&&P){const R=Math.max(P.L||40,P.Wd||30)*.62+26;const a=(shot==='wide2'?2.4:0)+(C.seed||0)+u*.9;const y0=(P.y||0);at=new THREE.Vector3(P.cx+Math.cos(a)*R,y0+R*.42+14-u*6,P.cz+Math.sin(a)*R);lk=new THREE.Vector3(P.cx,y0+4,P.cz);k=.9;}
 else if(shot==='meanwhile'&&C.cur){const B=kpStand(C.cur);const c=B.look;const a=u*.8+(C.bi*1.7);const bIn=kpBldAt(c);at=c.clone().add(new THREE.Vector3(Math.cos(a)*7.5,3.4,Math.sin(a)*7.5));if(bIn){at.x=Math.min(bIn.x1,Math.max(bIn.x0,at.x));at.z=Math.min(bIn.z1,Math.max(bIn.z0,at.z));at.y=Math.min(at.y,bIn.H-1.2);}lk=c.clone().add(new THREE.Vector3(0,1.4,0));}
 else{at=look.clone().add(new THREE.Vector3(7,4,7));lk=look;}
 if(C.cut){C.cut=false;camera.position.copy(at);controls.target.copy(lk);camera.lookAt(lk);return;}
 cineSet(dt,at,lk,k);}
function cineFollow(dt,w,rideCart){const o=rideCart||w.g;const yaw=o.rotation.y;const fwd=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));const at=o.position.clone().sub(fwd.clone().multiplyScalar(rideCart?9:5.5)).add(new THREE.Vector3(0,rideCart?4.2:2.4,0));const b=kpBldAt(o.position);if(b&&!rideCart){at.x=Math.min(b.x1,Math.max(b.x0,at.x));at.z=Math.min(b.z1,Math.max(b.z0,at.z));at.y=Math.min(at.y,b.H-1.2);}cineSet(dt,at,o.position.clone().add(fwd.multiplyScalar(5)).add(new THREE.Vector3(0,1.3,0)),1.6);}
SIM.guideStart=(fromIdx,list,who)=>{GD.who=who||'guide';GD.hold=GD.who!=='guide';const L=list&&list.length?list.filter(id=>WS.st[id]):kpStops();if(!L.length){SIM.toast&&SIM.toast('No stations on this campus','warn');return;}if(SIM.make&&SIM.makeStop)SIM.makeStop();const w=kpGuideW(),y=kpYou();GD.L=L;GD.i=Math.max(0,Math.min(L.length-1,fromIdx||0));GD.on=true;GD.paused=false;
 const st=kpStand(L[GD.i]);w.g.position.copy(st.stand);w.g.visible=true;y.g.visible=false;GD.state='dwell';GD.t=0;follow=null;tw=null;setMode('orbit');camera.position.copy(st.stand.clone().add(new THREE.Vector3(2,1.7,3)));controls.target.copy(st.look);SIM.kpGuideShow&&SIM.kpGuideShow(L[GD.i],GD.i,L.length);};
SIM.guideStop=()=>{GD.on=false;SIM.demo5Stop();rideStop();if(GD.w)GD.w.g.visible=false;if(YOU.w)YOU.w.g.visible=false;SIM.kpGuideShow&&SIM.kpGuideShow(null);};
SIM.guideNav=d=>{if(!GD.on)return;if(RIDE.on){const f=RIDE.done;rideStop();}const n=GD.i+d;if(n<0||n>=GD.L.length)return;GD.go(n);};
SIM.kpStops=()=>kpStops();SIM.guideWho=()=>GD.on?GD.who||'guide':null;SIM.guideHold=b=>{GD.hold=!!b;};SIM.guideIdx=()=>GD.i;SIM.guideGo=n=>{if(!GD.on)return;if(RIDE.on)rideStop();if(n>=0&&n<GD.L.length)GD.go(n);};SIM.guidePause=()=>{GD.paused=!GD.paused;return GD.paused;};SIM.guideNextArea=()=>{if(!GD.on)return;if(RIDE.on)rideStop();const pa=kpPlantOf(GD.L[GD.i]);let n=GD.i+1;while(n<GD.L.length&&kpPlantOf(GD.L[n])===pa)n++;if(n<GD.L.length)GD.go(n);};SIM.guideOn=()=>GD.on;
GD.go=n=>{const from=GD.L[GD.i],to=GD.L[n];GD.i=n;const pa=kpPlantOf(from),pb=kpPlantOf(to);const A=kpStand(from),B=kpStand(to);SIM.kpGuideShow&&SIM.kpGuideShow(to,n,GD.L.length,true);
 if(pa!==pb&&SIM.kpShuttle!==false){const q=kpRoad(pa,pb);if(q){GD.state='ride';rideStart(q,GD.w.g.position.clone(),B.stand,'Golf cart to '+SIM.plants[pb].def.short,()=>{GD.w.g.visible=true;GD.w.g.position.copy(B.stand);GD.state='dwell';GD.t=0;SIM.kpGuideShow&&SIM.kpGuideShow(to,n,GD.L.length);},[GD.w,kpYou()]);return;}}
 if(pa!==pb){GD.w.g.position.copy(B.stand);GD.state='dwell';GD.t=0;SIM.kpGuideShow&&SIM.kpGuideShow(to,n,GD.L.length);return;}
 GD.state='walk';GD.wa=GD.w.g.position.clone();GD.wb=B.stand;GD.t=0;GD.wd=Math.max(1.5,GD.wa.distanceTo(GD.wb)/2.6);};
function guideTick(dt){if(!GD.on)return;if(GD.state==='ride')return;const w=GD.w,y=kpYou();const id=GD.L[GD.i];const S_=kpStand(id);
 if(GD.cine&&GD.cine.on&&GD.state==='dwell'){kpLegs(w,0,false);const tl=S_.look.clone().sub(w.g.position);w.g.rotation.y=Math.atan2(tl.x,tl.z);cineCam(dt,id,S_);return;}
 if(GD.cine&&GD.cine.on&&GD.state==='walk'){GD.t+=dt;const k=Math.min(1,GD.t/GD.wd);w.g.position.copy(GD.wa.clone().lerp(GD.wb,k));w.g.rotation.y=Math.atan2(GD.wb.x-GD.wa.x,GD.wb.z-GD.wa.z);kpLegs(w,GD.t,k<1);cineFollow(dt,w);if(k>=1){GD.state='dwell';GD.t=0;SIM.kpGuideShow&&SIM.kpGuideShow(id,GD.i,GD.L.length);}return;}
 if(GD.state==='walk'){GD.t+=dt;const k=Math.min(1,GD.t/GD.wd);w.g.position.copy(GD.wa.clone().lerp(GD.wb,k));w.g.rotation.y=Math.atan2(GD.wb.x-GD.wa.x,GD.wb.z-GD.wa.z);kpLegs(w,GD.t,k<1);if(k>=1){GD.state='dwell';GD.t=0;SIM.kpGuideShow&&SIM.kpGuideShow(id,GD.i,GD.L.length);}}
 else{kpLegs(w,0,false);const tl=S_.look.clone().sub(w.g.position);w.g.rotation.y=Math.atan2(tl.x,tl.z);if(!GD.paused&&!GD.hold){GD.t+=dt;if(GD.t>(SIM.kpGuideDwell||11)){if(GD.i<GD.L.length-1)GD.go(GD.i+1);else{GD.paused=true;SIM.kpGuideShow&&SIM.kpGuideShow(id,GD.i,GD.L.length,false,true);}}}}
 const fwd=new THREE.Vector3(Math.sin(w.g.rotation.y),0,Math.cos(w.g.rotation.y));const right=new THREE.Vector3(fwd.z,0,-fwd.x);
 const camAt=w.g.position.clone().sub(fwd.clone().multiplyScalar(4.2)).add(right.multiplyScalar(1.5)).add(new THREE.Vector3(0,1.7,0));const look=GD.state==='walk'?w.g.position.clone().add(fwd.multiplyScalar(5)).add(new THREE.Vector3(0,1.4,0)):S_.look.clone().add(new THREE.Vector3(0,1.3,0));
 if(GD.state==='dwell'&&GD.who==='al'){const away=w.g.position.clone().sub(S_.look).setY(0);if(away.lengthSq()<.01)away.set(0,0,1);away.normalize();w.g.rotation.y=Math.atan2(away.x,away.z);const rt=new THREE.Vector3(away.z,0,-away.x);const at=w.g.position.clone().add(away.clone().multiplyScalar(5.2)).add(rt.multiplyScalar(1.4)).add(new THREE.Vector3(0,1.75,0));const lk=w.g.position.clone().lerp(S_.look,.35).add(new THREE.Vector3(0,1.45,0));kpCam(w.g.position.clone(),dt,at,lk,null,2,2.5);camera.lookAt(controls.target);return;}
 if(GD.state==='dwell'&&GD.who==='chuck'){GD.orb=(GD.orb||0)+dt*.16;const c=S_.look.clone();const at=c.clone().add(new THREE.Vector3(Math.cos(GD.orb)*9,4.2,Math.sin(GD.orb)*9));const b=kpBldAt(c);if(b){at.x=Math.min(b.x1,Math.max(b.x0,at.x));at.z=Math.min(b.z1,Math.max(b.z0,at.z));}kpCam(c,dt,at,c.clone().add(new THREE.Vector3(0,1.2,0)),null,1.5,2);camera.lookAt(controls.target);return;}
 kpCam(w.g.position.clone(),dt,camAt,look,w.g.rotation.y,2.5,3);camera.lookAt(controls.target);}

// keep the Make/Inspect follow camera inside the building the hero is in (never behind a wall)
let kpCamOff=null;window.__kpHeroCam=t=>kpHeroCam(new THREE.Vector3(t[0],t[1],t[2])).toArray().map(v=>+v.toFixed(1));window.__kpDbg=()=>({cam:camera.position.toArray().map(v=>+v.toFixed(1)),tgt:controls.target.toArray().map(v=>+v.toFixed(1)),hero:HERO.m?HERO.m.position.toArray().map(v=>+v.toFixed(1)):null,follow,mode,tw:!!tw});
function kpBldAt(t){for(const id in WS.plants){const q=WS.plants[id];if(q.hidden)continue;const d=D.PLANTS.find(x=>x.id===id);const b=d&&(d.bld||'hall');if(!['hall','warehouse','datacenter','office'].includes(b))continue;if(Math.abs(t.x-q.cx)<q.L/2&&Math.abs(t.z-q.cz)<q.Wd/2){const H=(b==='hall'?(d.lab?9:11):b==='warehouse'?13:b==='office'?4:8)+q.y,m=1.6;return {x0:q.cx-q.L/2+m,x1:q.cx+q.L/2-m,z0:q.cz-q.Wd/2+m,z1:q.cz+q.Wd/2-m,H,y:q.y};}}return null;}
// ---- camera styles: K / Shift+K cycle; mouse drag or wheel while following switches to Free ----
const KCAMS=[['chase','Chase'],['free','Free (mouse)'],['drone','Drone'],['cine','Cinematic'],['fp','First person'],['top','Top-down'],['side','Side view'],['low','Low angle']];
let kcam=(()=>{try{return localStorage.getItem('kp.cam')||'chase';}catch(e){return 'chase';}})();if(!KCAMS.some(c=>c[0]===kcam))kcam='chase';
const KC={prev:null,yaw:0,t:0};
SIM.camStyle=()=>kcam;SIM.camStyles=KCAMS;
SIM.setCamStyle=v=>{if(!KCAMS.some(c=>c[0]===v))return;kcam=v;KC.t=0;try{localStorage.setItem('kp.cam',v);}catch(e){}const n=KCAMS.find(c=>c[0]===v)[1];SIM.toast&&SIM.toast('🎥 Camera: '+n+' — K to change'+(v==='free'?' · drag to orbit, scroll to zoom':''));const b=document.getElementById('kpCamBtn');if(b)b.textContent='🎥 '+n;};
SIM.cycleCam=d=>{const i=KCAMS.findIndex(c=>c[0]===kcam);SIM.setCamStyle(KCAMS[(i+(d||1)+KCAMS.length)%KCAMS.length][0]);};
function kpFollowing(){return follow==='hero'||GD.on||RIDE.on;}
// subj: point being followed; want/look: the chase framing for this context; yawHint: heading if known
function kpCam(subj,dt,want,look,yawHint,kp,kl){kp=kp||1.5;kl=kl||2.5;
 if(yawHint!=null)KC.yaw=yawHint;else if(KC.prev){const d=subj.clone().sub(KC.prev);d.y=0;if(d.lengthSq()>1e-4){const y=Math.atan2(d.x,d.z);let dy=y-KC.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));KC.yaw+=dy*Math.min(1,dt*3);}}
 const prev=KC.prev?KC.prev.clone():subj.clone();KC.prev=subj.clone();KC.t+=dt;
 if(kcam==='free'){const mv=subj.clone().sub(prev);if(mv.lengthSq()<400){camera.position.add(mv);controls.target.add(mv);}else{controls.target.copy(subj);}return;}
 if(kcam==='chase'){if(want){camera.position.lerp(want,Math.min(1,dt*kp));controls.target.lerp(look||subj,Math.min(1,dt*kl));}return;}
 const fwd=new THREE.Vector3(Math.sin(KC.yaw),0,Math.cos(KC.yaw)),right=new THREE.Vector3(fwd.z,0,-fwd.x),t=KC.t;let p,l=subj.clone().add(new THREE.Vector3(0,1,0));
 if(kcam==='drone'){const a=t*.12;p=subj.clone().add(new THREE.Vector3(Math.cos(a)*34,28,Math.sin(a)*34));kp=1;kl=2;}
 else if(kcam==='cine'){const a=t*.07,r=13+6*Math.sin(t*.23),h=2+3*(.5+.5*Math.sin(t*.17));p=subj.clone().add(new THREE.Vector3(Math.cos(a)*r,h,Math.sin(a)*r));kp=.7;kl=1.2;}
 else if(kcam==='fp'){p=subj.clone().add(new THREE.Vector3(0,1.35,0)).add(fwd.clone().multiplyScalar(.5));l=p.clone().add(fwd.clone().multiplyScalar(10)).add(new THREE.Vector3(0,-.6,0));kp=6;kl=5;}
 else if(kcam==='top'){p=subj.clone().add(new THREE.Vector3(0,55,.05));l=subj.clone();kp=2;kl=3;}
 else if(kcam==='side'){p=subj.clone().add(right.clone().multiplyScalar(15)).add(new THREE.Vector3(0,3,0));kp=1.5;}
 else if(kcam==='low'){p=subj.clone().sub(fwd.clone().multiplyScalar(4.5)).add(new THREE.Vector3(0,-.25,0));l=subj.clone().add(fwd.clone().multiplyScalar(2)).add(new THREE.Vector3(0,1.3,0));kp=2;}
 // inside a building: stay within the walls (and under the roof unless roofs are cut away)
 const b=kpBldAt(subj);if(b&&kcam!=='fp'){p.x=Math.min(b.x1,Math.max(b.x0,p.x));p.z=Math.min(b.z1,Math.max(b.z0,p.z));if(!SIM.cutaway)p.y=Math.min(b.H-1.2,p.y);}
 try{p.y=Math.max(p.y,WS.TERR(p.x,p.z)+.3);}catch(e){}
 camera.position.lerp(p,Math.min(1,dt*kp));controls.target.lerp(l,Math.min(1,dt*kl));}
// mouse: dragging or scrolling while the camera is following something hands control to you
{let down=null;const el=renderer.domElement;el.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});addEventListener('pointerup',()=>{down=null;});
 const animIdle=()=>!kpFollowing()&&mode==='orbit'&&!['chase','free','fp'].includes(kcam);el.addEventListener('pointermove',e=>{if(!down||kcam==='free'||!(kpFollowing()||animIdle()))return;if(Math.hypot(e.clientX-down[0],e.clientY-down[1])>6){down=null;SIM.setCamStyle('free');}});
 el.addEventListener('wheel',()=>{if(kcam!=='free'&&(kpFollowing()||animIdle()))SIM.setCamStyle('free');},{passive:true});}
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;if(e.code==='KeyK'&&mode!=='walk'&&mode!=='drive'){SIM.cycleCam(e.shiftKey?-1:1);}});
function kpHeroCam(t){const base=new THREE.Vector3(9,7,13);let P=null,pd=null;
 for(const id in WS.plants){const q=WS.plants[id];if(q.hidden)continue;const d=D.PLANTS.find(x=>x.id===id);const b=d&&(d.bld||'hall');if(!['hall','warehouse','datacenter','office'].includes(b))continue;if(Math.abs(t.x-q.cx)<q.L/2&&Math.abs(t.z-q.cz)<q.Wd/2){P=q;pd=d;break;}}
 if(!P){kpCamOff=null;return t.clone().add(base);}
 const b=pd.bld||'hall',H=(b==='hall'?(pd.lab?9:11):b==='warehouse'?13:b==='office'?4:8)+P.y,m=1.6;
 const x0=P.cx-P.L/2+m,x1=P.cx+P.L/2-m,z0=P.cz-P.Wd/2+m,z1=P.cz+P.Wd/2-m;
 const opts=[[9,13],[-9,13],[9,-13],[-9,-13],[14,4],[-14,4],[14,-4],[-14,-4]];let best=null,bs=-1e9;
 for(const [ox,oz] of opts){const cx=t.x+ox,cz=t.z+oz;const room=Math.min(cx-x0,x1-cx,cz-z0,z1-cz);let sc=Math.min(room,4)-(room<0?20:0);if(kpCamOff&&kpCamOff[0]===ox&&kpCamOff[1]===oz)sc+=1.5;if(oz>0)sc+=.5;if(sc>bs){bs=sc;best=[ox,oz];}}
 kpCamOff=best;const w=new THREE.Vector3(t.x+best[0],t.y+7,t.z+best[1]);
 w.x=Math.min(x1,Math.max(x0,w.x));w.z=Math.min(z1,Math.max(z0,w.z));w.y=Math.min(H-1.2,Math.max(P.y+2.5,w.y));
 if(w.distanceTo(t)<5){const dir=w.clone().sub(t).setY(0);if(dir.lengthSq()<.01)dir.set(0,0,1);dir.normalize();w.add(dir.multiplyScalar(5-w.distanceTo(t)));w.y=Math.min(H-1.2,w.y+1.5);}
 return w;}

function kpPark(){if(!D.PARK)return;const z0=D.PARK.z0,z1=D.PARK.z1;
 const W=1540,Dp=-738-(z1-40),cz=-738-Dp/2;const tg=new THREE.PlaneGeometry(W,Dp,77,Math.round(Dp/20));tg.rotateX(-PI/2);tg.translate(0,0,cz);const pa=tg.attributes.position;for(let i=0;i<pa.count;i++)pa.setY(i,TERR(pa.getX(i),pa.getZ(i))-.03);tg.computeVertexNormals();const uv=tg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*154,uv.getY(i)*Dp/10);
 const g=new THREE.Mesh(tg,M.grass);g.receiveShadow=true;g.userData.keep=true;scene.add(g);
 const R=[[[-735,z0],[735,z0]],[[-735,z1],[735,z1]],[[450,z0],[450,-700]],[[-450,z0],[-450,-700]]];D.PARK.roads.forEach(x=>R.push([[x,z0],[x,z1]]));
 ribbon(R,12,M.asphalt);WS.roads.push(...R);
 // park entrance sign
 const sg=grp(scene,450,0,z0+14);mk(G.plane(36,5),new THREE.MeshStandardMaterial({map:tex(signCanvas('MANUFACTURING POINT INDUSTRIAL PARK',(D.PARK2_ON?'200':'100')+' plants · '+(D.PARK2_ON?'18':'9')+' industry groups','#0f1a24','#ffcf1f',1280,180)),emissive:0x222222}),sg,0,6,.2);B(sg,37,5.6,.3,M.dark,0,3.2,0);for(const x of [-15,15])B(sg,.5,3.2,.5,M.dark,x,0,0);
 try{if(D.PARK2_ON)VIEWS.push({name:'Industrial Park North — overview (100 more plants)',p:[0,420,-1400],t:[0,0,-2000]});VIEWS.push({name:'Industrial Park — overview (100 plants)',p:[0,420,-560],t:[0,0,-1150]},{name:'Industrial Park — metal processes',p:[-200,120,-700],t:[-200,0,-820]},{name:'Industrial Park — food, textiles & paper',p:[300,120,-1300],t:[300,0,-1420]});}catch(e){}}
// ---- "make five, inspect, find the difference" demo beside a station ----
const D5={g:null};
SIM.demo5=(stId,o)=>{SIM.demo5Stop();const s=WS.st[stId];if(!s)return false;const st=kpStand(stId);const away=st.stand.clone().sub(st.look).setY(0).normalize();const rt=new THREE.Vector3(away.z,0,-away.x);
 const base=st.stand.clone().add(rt.clone().multiplyScalar(-2.2)).add(away.clone().multiplyScalar(.6));const g=new THREE.Group();g.position.copy(base);g.rotation.y=Math.atan2(rt.x,rt.z)+Math.PI/2;scene.add(g);
 const tm=new THREE.MeshStandardMaterial({color:0x5b6670,roughness:.6,metalness:.3});const top=new THREE.Mesh(new THREE.BoxGeometry(3.6,.08,1.1),tm);top.position.y=.9;g.add(top);for(const x of [-1.7,1.7])for(const z of [-.45,.45]){const l=new THREE.Mesh(new THREE.BoxGeometry(.06,.9,.06),tm);l.position.set(x,.45,z);g.add(l);}
 const col=new THREE.Color(o.color||'#9aa7b1');const items=[];for(let i=0;i<5;i++){let geo;const sh=o.shape||'box';
  if(sh==='cyl')geo=new THREE.CylinderGeometry(.18,.18,.5,20);else if(sh==='disc')geo=new THREE.CylinderGeometry(.26,.26,.1,24);else if(sh==='vial')geo=new THREE.CylinderGeometry(.09,.09,.42,14);else if(sh==='pipe')geo=new THREE.CylinderGeometry(.13,.13,.62,18,1,true);else if(sh==='doc')geo=new THREE.BoxGeometry(.42,.03,.56);else if(sh==='ring')geo=new THREE.TorusGeometry(.2,.06,10,24);else geo=new THREE.BoxGeometry(.36,.3,.36);
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:col,roughness:.45,metalness:sh==='vial'||sh==='doc'?0:.55,emissive:0x000000,side:THREE.DoubleSide}));const x=-1.4+i*.7;const y=.94+(sh==='ring'?.06:sh==='doc'?.02:geo.parameters&&geo.parameters.height?geo.parameters.height/2:.15);m.position.set(x,y,0);if(sh==='pipe')m.rotation.z=Math.PI/2;if(sh==='ring')m.rotation.x=Math.PI/2;
  if(i===o.bad){if(sh==='box'||sh==='doc')m.scale.set(1,1,1.18);else if(sh==='ring'||sh==='disc')m.scale.set(1.12,1,1.12);else m.scale.set(1,1.15,1);}m.scale.multiplyScalar(.001);g.add(m);items.push({m,x,y});}
 const sc=new THREE.Mesh(new THREE.BoxGeometry(.06,.7,1.0),new THREE.MeshStandardMaterial({color:0x3d8bfd,emissive:0x3d8bfd,emissiveIntensity:1.5,transparent:true,opacity:.55}));sc.visible=false;g.add(sc);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.36,.035,8,32),new THREE.MeshStandardMaterial({color:0xef4136,emissive:0xef4136,emissiveIntensity:2}));ring.rotation.x=Math.PI/2;ring.visible=false;g.add(ring);
 D5.g=g;D5.items=items;D5.o=o;D5.t=0;D5.ph='make';D5.i=0;D5.sc=sc;D5.ring=ring;return true;};
SIM.demo5Stop=()=>{if(D5.g){scene.remove(D5.g);D5.g.traverse(o=>{if(o.geometry)o.geometry.dispose();});}D5.g=null;};
function demo5Tick(dt){if(!D5.g)return;const now=performance.now();dt=Math.min(1,(now-(D5.last||now))/1000);D5.last=now;D5.t+=dt;const o=D5.o,it=D5.items;
 if(D5.ph==='make'){const k=D5.t/.9;it.forEach((x,i)=>{const a=Math.max(0,Math.min(1,k-i));x.m.scale.setScalar(.001+a*(1-.001));if(i===o.bad&&a>0){const s=x.m.scale;const sh=o.shape||'box';if(sh==='box'||sh==='doc')s.z*=1.18;else if(sh==='ring'||sh==='disc'){s.x*=1.12;s.z*=1.12;}else s.y*=1.15;}x.m.position.y=x.y+(1-a)*.5;});
  if(k>=5.2){D5.ph='scan';D5.t=0;D5.i=0;D5.sc.visible=true;o.onMade&&o.onMade();}}
 else if(D5.ph==='scan'){const per=2.1,i=Math.min(4,Math.floor(D5.t/per)),f=(D5.t%per)/per;D5.sc.position.set(it[i].x-.3+f*.6,1.25,0);
  if(i!==D5.i||D5.t<dt*1.5){if(i!==D5.i){const p=it[D5.i];p.m.material.emissive.setHex(D5.i===o.bad?0x9a1010:0x0f6a32);}D5.i=i;o.onItem&&o.onItem(i,i===o.bad);}
  if(D5.t>=per*5){const p=it[4];p.m.material.emissive.setHex(4===o.bad?0x9a1010:0x0f6a32);D5.sc.visible=false;D5.ph='done';D5.t=0;const b=it[o.bad];D5.ring.position.set(b.x,.97,0);D5.ring.visible=true;o.onDone&&o.onDone();}}
 else{D5.ring.scale.setScalar(1+.15*Math.sin(D5.t*5));const b=it[o.bad];b.m.position.y=b.y+.12+.06*Math.sin(D5.t*3);b.m.rotation.y+=dt*.8;}}
function kpTick(dt){demo5Tick(dt);rideTick(dt);kpHeroRide();guideTick(dt);KPOL.tick(dt);if(!kpFollowing()){KC.prev=null;if(!tw&&mode==='orbit'&&!['chase','free','fp'].includes(kcam)&&!SIM.tour){if(!KC.anchor||KC.anchor.distanceTo(controls.target)>40)KC.anchor=controls.target.clone();kpCam(KC.anchor.clone(),dt,null,null,null);}else KC.anchor=null;}}
SIM.kpLook=(dx,dy)=>{if(kpFollowing()){if(kcam!=='free')SIM.setCamStyle('free');const t=controls.target,o=camera.position.clone().sub(t);const sp=new THREE.Spherical().setFromVector3(o);sp.theta-=dx;sp.phi=Math.max(.08,Math.min(1.52,sp.phi-dy));o.setFromSpherical(sp);camera.position.copy(t).add(o);return;}if(mode==='walk'){yaw-=dx;pitch=Math.max(-1.3,Math.min(1.3,pitch-dy));}else if(mode==='orbit'){tw=null;follow=null;const t=controls.target,o=camera.position.clone().sub(t);const sp=new THREE.Spherical().setFromVector3(o);sp.theta-=dx;sp.phi=Math.max(.08,Math.min(1.52,sp.phi-dy));o.setFromSpherical(sp);camera.position.copy(t).add(o);}};
SIM.kpZoom=f=>{if(mode!=='orbit')return;if(kpFollowing()&&kcam!=='free')SIM.setCamStyle('free');tw=null;const t=controls.target,o=camera.position.clone().sub(t).multiplyScalar(f);if(o.length()>2&&o.length()<1600)camera.position.copy(t).add(o);};
SIM.kpMode=()=>mode;
// course fly-through
let ROUTEF=null;
function flyRoute(steps){if(!steps.length)return;ROUTEF={steps,i:-1,t:99};}
function routeTick(dt){if(!ROUTEF)return;ROUTEF.t+=dt;if(ROUTEF.t<5.5)return;ROUTEF.i++;ROUTEF.t=0;const cap=$('#caption');if(ROUTEF.i>=ROUTEF.steps.length){ROUTEF=null;if(cap)cap.hidden=true;SIM.toast('Process walkthrough complete','ok');return;}const s=ROUTEF.steps[ROUTEF.i];if(WS.st[s.st]){focusStation(s.st);SIM.selSt=s.st;}if(cap){cap.hidden=false;cap.textContent=`${ROUTEF.i+1}/${ROUTEF.steps.length} · ${s.cap}`;}}
// library model loader (KPM1 packs)
async function loadLibGeo(meta){const pk=await SIM.loadPack(meta.pack);const e=pk.head[meta.k];const q=new Uint16Array(pk.buf,pk.base+e.p,e.nv*3);const pos=new Float32Array(e.nv*3);for(let i=0;i<e.nv;i++)for(let a=0;a<3;a++)pos[i*3+a]=(e.mn[a]+q[i*3+a]/65535*e.sz[a])/1000;
 const idx=e.u32?new Uint32Array(pk.buf,pk.base+e.i,e.ni):new Uint16Array(pk.buf,pk.base+e.i,e.ni);let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(new THREE.BufferAttribute(idx.slice(),1));g.center();try{g=toCreasedNormals(g,PI/6);}catch(err){g.computeVertexNormals();}return g;}
function partViewer(libId,canvas,info){const meta=SIM.lib&&SIM.lib.find(x=>x.id===libId);if(!meta){info.textContent='Part not found';return;}const r=new THREE.WebGLRenderer({canvas,antialias:true});r.setPixelRatio(Math.min(2,devicePixelRatio));r.setSize(canvas.clientWidth,canvas.clientWidth*420/640,false);r.toneMapping=THREE.ACESFilmicToneMapping;
 const sc=new THREE.Scene();sc.background=new THREE.Color(0x151b20);const pm=new THREE.PMREMGenerator(r);const envOn=()=>{sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;};if(r.init&&!r._initialized)r.init().then(envOn).catch(()=>{});else envOn();/* WebGPU: the device opens asynchronously */const cam=new THREE.PerspectiveCamera(35,640/420,.001,50);const oc=new OrbitControls(cam,canvas);sc.add(new THREE.DirectionalLight(0xffffff,2).translateY(3).translateZ(2));
 const steel=/steel|iron|alloy|zinc|brass|bronze|copper|alum/i.test(meta.mat);const mat=new THREE.MeshStandardMaterial({color:/brass|bronze/i.test(meta.mat)?0xc9a24a:/PVC|plastic|PE|nylon|rubber/i.test(meta.mat)?0xdde3e8:/wood|lumber|SPF|pine|oak|MDF/i.test(meta.mat)?0xc49a62:0xb8bec4,metalness:steel?.85:.05,roughness:steel?.35:.6});
 info.innerHTML=`<p><b>${SIM.esc(meta.title)}</b> · ${SIM.esc(meta.std.join(' / '))} · ${SIM.esc(meta.mat)} · ${SIM.fx(meta.mass,1)} g · ${meta.tri.toLocaleString()} triangles (from ${meta.tri0.toLocaleString()}, volume error ${meta.verr} %)</p>${meta.checks.length?`<table class="tbl"><thead><tr><th>Feature</th><th>Nominal</th><th>Model</th><th>Tol.</th><th></th></tr></thead><tbody>${meta.checks.map(c=>`<tr><td>${SIM.esc(c.f)}</td><td>${c.nom}</td><td>${c.meas}</td><td>±${c.tol}</td><td>${c.ok?'✓':'✗'}</td></tr>`).join('')}</tbody></table>`:''}${meta.note?`<p class="warn">⚠ ${SIM.esc(meta.note)}</p>`:''}`;
 loadLibGeo(meta).then(g=>{const m=new THREE.Mesh(g,mat);sc.add(m);g.computeBoundingSphere();const R=g.boundingSphere.radius;cam.position.set(R*2.2,R*1.6,R*2.6);oc.target.set(0,0,0);oc.update();const loop=()=>{if(!document.body.contains(canvas)){r.dispose();return;}m.rotation.y+=.004;oc.update();r.render(sc,cam);requestAnimationFrame(loop);};loop();}).catch(e=>{info.textContent='Could not load model: '+e.message;});}
// ---------- per-frame hook & post-build ----------
WS.tick=(rdt,dt,vs)=>{logTick(dt);npcTick(dt);lightTick(rdt);heroTick(rdt);kpTick(rdt);repTick(rdt);shiftTick(rdt);cartTick(rdt);routeTick(rdt);if(mode==='drive')driveTick(rdt);
 if(WS.plume)WS.plume.forEach((e,i)=>{});};
WS.post=()=>{lightPool();buildViews();setQuality2(SIM.quality||'high');
 Object.assign(SIM.view,{walkTo:id=>WS.walkTo(id),minimap:minimap2,setQuality:setQuality2,nextView:d=>gotoView(viewI+(d||1)),gotoView,viewList:()=>VIEWS,makePhase,makeEnd,isoStop,isoEnd,auditGo:it=>{focusStation(it.st);},flyRoute,cartCome,driveStart,driveEnd:()=>driveEnd(false),mode:()=>mode,partViewer,
  walkPlant:pid=>{const P=WS.plants[pid];if(!P)return;const pl=D.PLANTS.find(p=>p.id===pid);camera.position.set(P.cx,(P.y||0)+1.7,P.cz+P.Wd/2+(pl.bld==='outdoor'?-8:5));setMode('walk');yaw=0;pitch=-.05;}});
 SIM.ownGenKW&&0;SIM.toast('V cycles 60+ camera views · H hides menus · Esc opens the pause menu','ok');};
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;if(mode==='drive'){if(e.code==='KeyE')driveAct();if(e.code==='KeyC')DRV.cam=(DRV.cam+1)%3;}else if(mode==='orbit'&&!tw){const k=e.code;const tg=controls.target,cp=camera.position;const fwd=new THREE.Vector3(tg.x-cp.x,0,tg.z-cp.z).normalize();const rt=new THREE.Vector3(-fwd.z,0,fwd.x);const s=Math.max(2,cp.distanceTo(tg)*.06);let mv=null;
 if(k==='KeyW'||k==='ArrowUp')mv=fwd.multiplyScalar(s);if(k==='KeyS'||k==='ArrowDown')mv=fwd.multiplyScalar(-s);if(k==='KeyA'||k==='ArrowLeft')mv=rt.multiplyScalar(-s);if(k==='KeyD'||k==='ArrowRight')mv=rt.multiplyScalar(s);if(mv){tg.add(mv);cp.add(mv);follow=null;}
 if(k==='KeyQ'||k==='KeyE'){const a=(k==='KeyQ'?1:-1)*.12;const off=cp.clone().sub(tg);off.applyAxisAngle(new THREE.Vector3(0,1,0),a);cp.copy(tg).add(off);}if(k==='KeyR'||k==='KeyF'){const off=cp.clone().sub(tg).multiplyScalar(k==='KeyR'?.85:1.18);if(off.length()>3&&off.length()<1500)cp.copy(tg).add(off);}}});
mini.addEventListener('click',miniClick);
renderer.domElement.addEventListener('click',e=>{if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)return;const r=renderer.domElement.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);const h=ray.intersectObjects(WS.hit,false)[0];if(h&&h.object.userData.museum)SIM.museumInfo&&SIM.museumInfo(h.object.userData.museum);});
(window.__kpGo||Promise.resolve()).then(()=>build()).catch(e=>{console.error(e);window.__BUILD_ERR=e;$('#loader').classList.add('done');$('#nogl').hidden=false;});
// walk to an alarm / station
WS.walkTo=id=>{const w=WS.st[id];if(!w)return;const p=stWorld(id,0);const f=new THREE.Vector3(0,0,(w.fcz||0)+6.5);w.g.localToWorld(f);camera.position.set(f.x,f.y+1.7,f.z);setMode('walk');yaw=Math.atan2(-(p.x-f.x),-(p.z-f.z));pitch=-.08;SIM.select(id,false);SIM.toast(`Walked to ${id} — ${SIM.st[id].def.n}`,'ok');};
setTimeout(()=>{if(SIM.view)SIM.view.walkTo=WS.walkTo;},0);
// ---------- Industrial museum: one exhibit of every machine type on campus ----------
WS.museum={cx:585,cz:-610,L:200,Wd:110,ex:[]};
function museum(){const MU=WS.museum,{cx,cz,L,Wd}=MU;const y=0;const g=grp(scene,cx,y,cz);FLAT(g,L,Wd,M.epoxy,0,.06,0,8);FLAT(g,L+20,Wd+24,M.concrete,0,.035,4,8);const Hh=12;
 mk(G.plane(L,Hh,1.2),M.wallConc,g,0,Hh/2,-Wd/2);for(const s of [-1,1])mk(G.plane(Wd,Hh,1.2),M.wallConc,g,s*L/2,Hh/2,0,0,s*PI/2,0);const fr=dyn(grp(g,0,0,Wd/2));mk(G.plane(L/2-6,Hh,0),M.glass,fr,-(L/4+3),Hh/2,0);mk(G.plane(L/2-6,Hh,0),M.glass,fr,L/4+3,Hh/2,0);mk(G.plane(12,Hh-5,0),M.glass,fr,0,5+(Hh-5)/2,0);WS.fronts.push(fr);
 const roof=dyn(grp(g,0,0,0));for(let i=0;i<10;i++)mk(G.plane(L/10,Wd),i%2?M.roof:M.skylight,roof,-L/2+(i+.5)*L/10,Hh+.2,0,-PI/2,0,0);roof.visible=!SIM.cutaway;WS.roofs.push(roof);
 mk(G.plane(40,4),new THREE.MeshStandardMaterial({map:tex(signCanvas('MANUFACTURING INDUSTRIAL MUSEUM','Every machine on campus — walk in and learn','#0f1a24','#ffcf1f',1280,200))}),g,0,Hh+2.2,Wd/2+.4);B(g,14,.3,6,M.alu,0,4.6,Wd/2+3);
 const seen=new Map();for(const p of D.PLANTS)for(const s of p.stations){if(!seen.has(s.k))seen.set(s.k,[]);seen.get(s.k).push(s.id);}
 const kinds=[...seen.keys()];const cols=13,rows=Math.ceil(kinds.length/cols);const dx=(L-16)/cols,dz=(Wd-14)/rows;
 kinds.forEach((k,i)=>{const c=i%cols,r=Math.floor(i/cols);const x=-L/2+8+dx*(c+.5),z=-Wd/2+7+dz*(r+.5);const ids=seen.get(k);const st=SIM.st[ids[0]];
  const pl=grp(g,x,0,z);B(pl,dx*.86,.35,dz*.8,M.white,0,0,0);FLAT(pl,dx*.8,.5,M.lineY,0,.37,dz*.4-.3,1);const big=(st.def.fw||0)>20||/tower|wind|fcc|preheater|column|flare|hrsg|lng|silo|rotkiln|shovel|pelletizer|gt|steamturbine|eaf/.test(k);const sc=big?.16:.42;const ex=grp(pl,0,.35,.8*sc*3,0);ex.scale.set(sc,sc,sc);
  try{const b=(K[k]||K.cnc)(ex,st);}catch(e){console.warn('museum',k,e);}
  const el=document.createElement('div');el.className='lbl st';el.innerHTML=`🏛 <b>${k}</b> · ${SIM.esc(st.def.n.split(/[(—,]/)[0])}`;el.addEventListener('click',ev=>{ev.stopPropagation();SIM.museumInfo&&SIM.museumInfo(k);});const lb=new CSS2DObject(el);lb.position.set(0,3.2,0);pl.add(lb);lb.visible=false;
  const hb=mk(G.box(dx*.86,3,dz*.8),M.hit,pl,0,1.5,0);hb.castShadow=false;hb.userData.keep=true;hb.userData.museum=k;WS.hit.push(hb);MU.ex.push({k,ids,lb,x:cx+x,z:cz+z});WS.aabb.push([cx+x-dx*.43,cz+z-dz*.4,cx+x+dx*.43,cz+z+dz*.4]);});
 for(let i=0;i<10;i++)for(const z of [-30,0,30])WS.lampPos.push([cx-L/2+10+i*20,y+Hh-1,cz+z]);const hl=new THREE.PointLight(0xfff6e8,0,90,1.1);hl.position.set(cx,y+Hh-2,cz);scene.add(hl);WS.lights.hall.push(hl);
 WS.aabb.push([cx-L/2,cz-Wd/2-.4,cx+L/2,cz-Wd/2+.4],[cx-L/2-.4,cz-Wd/2,cx-L/2+.4,cz+Wd/2],[cx+L/2-.4,cz-Wd/2,cx+L/2+.4,cz+Wd/2],[cx-L/2,cz+Wd/2-.3,cx-6,cz+Wd/2+.3],[cx+6,cz+Wd/2-.3,cx+L/2,cz+Wd/2+.3]);
 const {lb,el}=labelFor({color:'#ffcf1f',code:'MUS',short:'Industrial museum',id:'museum'},cx,cz,0,18);el.onclick=e=>{e.stopPropagation();museumWalk();};MU.lb=lb;}
function museumWalk(){const MU=WS.museum;camera.position.set(MU.cx,1.7,MU.cz+MU.Wd/2+4);setMode('walk');yaw=0;pitch=-.05;SIM.toast('Welcome to the Manufacturing Industrial Museum — walk up to any exhibit (or click its label) to learn about it','ok');}
let muAcc=0;function museumTick(dt){muAcc+=dt;if(muAcc<.4)return;muAcc=0;const cp=camera.position;const MU=WS.museum;if(!MU.ex.length)return;const inside=Math.abs(cp.x-MU.cx)<MU.L/2+30&&Math.abs(cp.z-MU.cz)<MU.Wd/2+30;MU.ex.forEach(e=>{e.lb.visible=inside&&Math.hypot(cp.x-e.x,cp.z-e.z)<(mode==='walk'?9:26);});}
{const t0=WS.tick;WS.tick=(a,b,c)=>{t0(a,b,c);museumTick(a);};const p0=WS.post;WS.post=()=>{p0();Object.assign(SIM.view,{museumWalk});VIEWS.push({name:'Manufacturing Village — employee housing',p:[0,140,300],t:[0,-14,505]},{name:'Industrial museum — entrance',p:[585,30,-480],t:[585,0,-610]},{name:'Industrial museum — inside',p:[530,6,-570],t:[600,1,-630]});};}

// ---------- Manufacturing Village (employee housing) ----------
BLD.village=p=>{const [cx,cz]=p.pos,[L,Wd]=p.size,y=p.y||0;const g=grp(scene,cx,y,cz);const head=SIM.headPlan?SIM.headPlan():6500;const H=D.HOUSING;
 FLAT(g,L,12,M.asphalt,0,.08,-Wd/2+6,10);for(const x of [-300,-150,0,150,300])FLAT(g,10,Wd,M.asphalt,x,.08,0,10);FLAT(g,L,10,M.asphalt,0,.08,10,10);FLAT(g,12,30,M.asphalt,0,.08,-Wd/2-10,6);
 const housesFit=[];for(let x=-L/2+12;x<L/2-10;x+=13)for(let z=Wd/2-62;z<Wd/2-6;z+=16){if([-300,-150,0,150,300].some(r=>Math.abs(x-r)<9)||(x<-250&&z<44))continue;housesFit.push([x,z]);}
 const dorms=4;const hn0=Math.min(Math.ceil(head*.34/H.house),housesFit.length);const aptN=Math.max(6,Math.ceil((head-hn0*H.house-dorms*H.dorm)/H.apt)),houseN=hn0;const one=new THREE.Vector3(1,1,1),q=new THREE.Quaternion(),m4=new THREE.Matrix4(),col=new THREE.Color();
 const winTex=(()=>{const c=cnv(128,128),gx=c.getContext('2d');gx.fillStyle='#c9c2b6';gx.fillRect(0,0,128,128);for(let r=0;r<4;r++)for(let i=0;i<6;i++){gx.fillStyle=Math.random()<.3?'#f2d79a':'#38506a';gx.fillRect(6+i*20,8+r*30,12,16);}return tex(c,1);})();
 const aptMat=new THREE.MeshStandardMaterial({map:winTex,roughness:.8});const apt=new THREE.InstancedMesh(G.box(36,28,14),aptMat,aptN);const roofA=new THREE.InstancedMesh(G.box(36.6,.6,14.6),M.dark,aptN);
 let a=0;for(let i=0;i<aptN;i++){const blockX=[-375,-225,-75,75,225,375][i%6],row=Math.floor(i/6);const x=blockX+((row%2)?-28:28)*0+(((row>>1)%2)?20:-20)*0;const z=-Wd/2+28+Math.floor(i/12)*30+((i%12)>=6?0:0);if(z>Wd/2-80)break;const xx=blockX+(((i/6|0)%2)?-0:0);m4.compose(tmpV.set(cx+xx,y+14,cz+z+((i/6|0)%2)*15),q,one);apt.setMatrixAt(a,m4);m4.compose(tmpV.set(cx+xx,y+28.3,cz+z+((i/6|0)%2)*15),q,one);roofA.setMatrixAt(a,m4);a++;}apt.count=roofA.count=a;
 const hn=Math.min(houseN,housesFit.length);const hb=new THREE.InstancedMesh(G.box(9,4.2,8),M.white,hn),hr=new THREE.InstancedMesh(new THREE.ConeGeometry(7,3,4),M.roof,hn);const pal=[0xe8dcc8,0xc9d7e0,0xd9c2b0,0xb8c9a8,0xf0e6d2,0xa8b8c8];
 for(let i=0;i<hn;i++){const [x,z]=housesFit[i];m4.compose(tmpV.set(cx+x,y+2.1,cz+z),q,one);hb.setMatrixAt(i,m4);hb.setColorAt(i,col.setHex(pal[i%pal.length]));m4.compose(tmpV.set(cx+x,y+5.7,cz+z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,PI/4,0)),one);hr.setMatrixAt(i,m4);}
 [apt,roofA,hb,hr].forEach(m=>{m.castShadow=true;m.receiveShadow=true;m.userData.keep=true;scene.add(m);});
 for(let i=0;i<dorms;i++){B(g,30,18,16,M.cream||M.white,-385+i*34,0,Wd/2-70);}B(g,40,9,26,M.clad,330,0,-20);B(g,28,6,20,M.white,-262,0,-20);for(let i=0;i<6;i++){mk(G.sph(5,10,8),M.tree,g,-35+i*14,6,-25);}FLAT(g,90,40,M.grass,0,.09,-25,10);
 signPlate(g,'MANUFACTURING VILLAGE','Homes for '+Math.round(a*H.apt+dorms*H.dorm+hn*H.house).toLocaleString()+' residents',0,4,-Wd/2-2,26,0,'#0f1a24','#ffffff');
 WS.village={apt:a,houses:hn,dorms,cap:Math.round(a*H.apt+dorms*H.dorm+hn*H.house)};SIM.village=WS.village;reg(p,g,cx,cz,y,L,Wd,24);return g;};
// ---------- WH2 fully stocked racking + generic station detail layer ----------
function stockVisuals(){const P=WS.plants.wh2;if(P){const n=2400;const im=new THREE.InstancedMesh(G.box(1.1,.95,1.1),new THREE.MeshStandardMaterial({roughness:.85}),n);const beams=[];const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),one=new THREE.Vector3(1,1,1),col=new THREE.Color();let k=0;const pal=[0xc8a060,0x3a6ea5,0x9aa3ab,0xd8d0c0,0x4f7a3a,0xb04a3a];
 for(let r=0;r<10;r++){const z=P.cz-28+r*5.6;for(let lv=0;lv<6;lv++){beams.push(xform(G.box(P.L-20,.12,.1),P.cx,P.y+1+lv*1.8,z-.6),xform(G.box(P.L-20,.12,.1),P.cx,P.y+1+lv*1.8,z+.6));for(let i=0;i<40&&k<n;i++){if(Math.random()<.08)continue;m4.compose(tmpV.set(P.cx-P.L/2+11+i*3.45,P.y+1.6+lv*1.8,z),q,one);im.setMatrixAt(k,m4);im.setColorAt(k,col.setHex(pal[(i+r+lv)%pal.length]));k++;}}for(let i=0;i<=40;i+=4)for(const s of [-.6,.6])beams.push(xform(G.box(.1,11,.1),P.cx-P.L/2+10+i*3.45,P.y+5.5,z+s));}
 im.count=k;im.castShadow=true;im.userData.keep=true;scene.add(im);mk(mergeGeometries(beams),M.orange,scene).userData.keep=true;}
 // detail layer: bollards & extinguishers at every indoor station, cable trays over hall lines
 const bol=[],ext=[];for(const id in WS.st){const w=WS.st[id];const p=D.PLANTS.find(x=>x.id===SIM.st[id].plant);if(!p||p.bld&&!['hall','warehouse'].includes(p.bld)||p.lab)continue;const fw=(SIM.st[id].def.fw||8),fd=(SIM.st[id].def.fd||7);for(const sx of [-1,1]){const v=new THREE.Vector3(sx*fw/2,0,(w.fcz||0)+fd/2-.1);w.g.localToWorld(v);bol.push(v);}const e=new THREE.Vector3(-fw/2+.4,0,(w.fcz||0)-fd/2+.4);w.g.localToWorld(e);ext.push(e);}
 const bm=new THREE.InstancedMesh(G.cyl(.09,.09,1.1,10),M.yellow,bol.length),em=new THREE.InstancedMesh(G.cyl(.09,.09,.55,10),M.red,ext.length);const m4=new THREE.Matrix4();bol.forEach((v,i)=>{m4.makeTranslation(v.x,v.y+.55,v.z);bm.setMatrixAt(i,m4);});ext.forEach((v,i)=>{m4.makeTranslation(v.x,v.y+.3,v.z);em.setMatrixAt(i,m4);});[bm,em].forEach(m=>{m.userData.keep=true;m.castShadow=true;scene.add(m);});
 const trays=[];D.PLANTS.forEach(p=>{if(p.bld&&p.bld!=='hall'||p.lab)return;const P=WS.plants[p.id];if(!P||P.stub)return;trays.push(xform(G.box(P.L-4,.08,.6),P.cx,P.y+7.6,P.cz-4.5),xform(G.box(P.L-4,.08,.6),P.cx,P.y+7.6,P.cz+4.5));for(let x=-P.L/2+4;x<P.L/2;x+=6)trays.push(xform(G.box(.04,1.2,.04),P.cx+x,P.y+8.2,P.cz-4.5),xform(G.box(.04,1.2,.04),P.cx+x,P.y+8.2,P.cz+4.5));});if(trays.length)mk(mergeGeometries(trays),M.galv||M.steel,scene).userData.keep=true;}
{const p0=WS.post;WS.post=()=>{stockVisuals();p0();};}
// ---------- +/- zoom ----------
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)||mode!=='orbit')return;const k=e.key;if(k==='+'||k==='='||e.code==='NumpadAdd'||k==='-'||k==='_'||e.code==='NumpadSubtract'){const inZ=(k==='+'||k==='='||e.code==='NumpadAdd');const tg=controls.target,cp=camera.position;const off=cp.clone().sub(tg).multiplyScalar(inZ?.8:1.25);if(off.length()>2&&off.length()<1600){cp.copy(tg).add(off);}tw=null;}});
// ---------- catastrophe effects ----------
const CFX={em:[],meshes:[],shake:0,rain:null,tor:null};
function catFX(c){catEnd2();const fire=/fire|refire|wildfire|pipeline|batteryfire|dust|quake/.test(c.id);const gas=/chlorine|h2s|tailings/.test(c.id);
 c.sites.slice(0,10).forEach(pid=>{const p=D.PLANTS.find(x=>x.id===pid);const y=p.y||0;for(let k=0;k<(fire?3:1);k++){const x=p.pos[0]+(Math.random()-.5)*p.size[0]*.6,z=p.pos[1]+(Math.random()-.5)*p.size[1]*.6;
  if(fire){CFX.em.push({e:new Emitter(160,{size:1.6,life:1.2,spd:2.5,up:5,grav:-1,spread:2.5,color:0xff7a20,add:true,grow:1.2}),p:new THREE.Vector3(x,y+1,z),r:120});CFX.em.push({e:new Emitter(140,{size:9,life:9,spd:1,up:3,grav:.3,color:0x3a3632,add:false,alpha:.45,grow:3,drag:.04}),p:new THREE.Vector3(x,y+6,z),r:14});const l=new THREE.PointLight(0xff7a2a,8,60,1.5);l.position.set(x,y+4,z);l.userData.keep=true;scene.add(l);CFX.meshes.push(l);}
  if(gas){CFX.em.push({e:new Emitter(120,{size:10,life:10,spd:1.4,up:.3,grav:0,spread:6,color:c.id==='chlorine'?0xc8d860:c.id==='h2s'?0xb8b0a0:0x8a7a60,add:false,alpha:.3,grow:2.5,drag:.02}),p:new THREE.Vector3(x,y+1.5,z),r:18});}}
  if(c.id==='flood'){const w=new THREE.Mesh(G.plane(p.size[0]+40,p.size[1]+40),new THREE.MeshStandardMaterial({color:0x5a6b58,roughness:.15,metalness:.1,transparent:true,opacity:.82}));w.rotation.x=-PI/2;w.position.set(p.pos[0],y+1.3,p.pos[1]);w.userData.keep=true;scene.add(w);CFX.meshes.push(w);}});
 if(c.id==='flood'){const w=new THREE.Mesh(G.plane(900,140),new THREE.MeshStandardMaterial({color:0x56664f,roughness:.15,transparent:true,opacity:.8}));w.rotation.x=-PI/2;w.position.set(0,-12.6,350);w.userData.keep=true;scene.add(w);CFX.meshes.push(w);}
 if(/hurricane|tornado|flood/.test(c.id)){CFX.rain=new Emitter(600,{size:.12,life:.9,spd:2,up:-26,grav:-20,spread:60,color:0xaebbc4,add:false,alpha:.55});}
 if(c.id==='tornado'){const t=grp(scene,-500,0,-400);const f=mk(new THREE.ConeGeometry(28,90,32,1,true),new THREE.MeshStandardMaterial({color:0x5c5f60,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false}),t,0,45,0,PI,0,0);f.castShadow=false;CFX.tor={g:t,f,t:0,deb:new Emitter(200,{size:.6,life:2.5,spd:8,up:6,grav:-6,spread:10,color:0x6b5a44,add:false})};CFX.meshes.push(t);}
 if(c.id==='quake')CFX.shake=10;if(c.id==='cyber')document.body.classList.add('cyberHit');if(['hurricane','tornado','blackout'].includes(c.id)){scene.fog.near=120;scene.fog.far=700;}
 const sp=c.sites[0]&&D.PLANTS.find(x=>x.id===c.sites[0]);if(sp)flyTo(new THREE.Vector3(sp.pos[0]+60,(sp.y||0)+70,sp.pos[1]+120),new THREE.Vector3(sp.pos[0],(sp.y||0),sp.pos[1]),2.4);}
function catEnd2(){CFX.em.forEach(o=>{o.e.update(0,0,o.p);if(o.e.pts&&o.e.pts.parent)o.e.pts.parent.remove(o.e.pts);});CFX.em=[];CFX.meshes.forEach(m=>{if(m.parent)m.parent.remove(m);});CFX.meshes=[];if(CFX.rain&&CFX.rain.pts&&CFX.rain.pts.parent)CFX.rain.pts.parent.remove(CFX.rain.pts);CFX.rain=null;if(CFX.tor&&CFX.tor.deb.pts&&CFX.tor.deb.pts.parent)CFX.tor.deb.pts.parent.remove(CFX.tor.deb.pts);CFX.tor=null;CFX.shake=0;document.body.classList.remove('cyberHit');scene.fog.near=420;scene.fog.far=2400;}
function catTick(dt){if(!CFX.em.length&&!CFX.rain&&!CFX.tor&&!CFX.shake)return;CFX.em.forEach(o=>o.e.update(dt,o.r,o.p));if(CFX.rain)CFX.rain.update(dt,400,tmpV.set(camera.position.x,camera.position.y+25,camera.position.z));
 if(CFX.tor){const T=CFX.tor;T.t+=dt*.012;T.g.position.set(-500+T.t*900,0,-400+T.t*700);T.g.position.y=TERR(T.g.position.x,T.g.position.z);T.f.rotation.y+=dt*3;T.deb.update(dt,80,tmpV.copy(T.g.position).setY(T.g.position.y+3));if(T.t>1)T.t=0;}
 if(CFX.shake>0){CFX.shake-=dt;const a=Math.min(1,CFX.shake/3)*.35;camera.position.x+=(Math.random()-.5)*a;camera.position.y+=(Math.random()-.5)*a*.6;}}
{const t0=WS.tick;WS.tick=(a,b,c)=>{t0(a,b,c);catTick(a);};const p0=WS.post;WS.post=()=>{p0();Object.assign(SIM.view,{catFX,catEnd:catEnd2});};}
// ---------- realism layer 2: HMI pedestals, conduit drops, process pipeways between outdoor units, beacons ----------
function realism2(){const ped=[],scr=[],cond=[],pipes=[],bea=[];const m4=new THREE.Matrix4();
 for(const id in WS.st){const w=WS.st[id];const sd=SIM.st[id].def;const p=D.PLANTS.find(x=>x.id===SIM.st[id].plant);if(!p)continue;const fw=sd.fw||8,fd=sd.fd||7;const indoor=!p.bld||['hall','warehouse','datacenter','office'].includes(p.bld);
  const a=new THREE.Vector3(fw/2-1.2,0,(w.fcz||0)+fd/2-1.4);w.g.localToWorld(a);ped.push(a);const sc=new THREE.Vector3(fw/2-1.2,1.25,(w.fcz||0)+fd/2-1.28);w.g.localToWorld(sc);scr.push([sc,w.g.rotation.y]);
  const top=new THREE.Vector3(-fw/2+1,(w.h||3)+.2,(w.fcz||0)-1);w.g.localToWorld(top);if(indoor&&p.bld!=='office')cond.push(top);const bc=new THREE.Vector3(fw/2-.4,(w.h||3)+.25,(w.fcz||0)-fd/2+.6);w.g.localToWorld(bc);bea.push(bc);}
 D.PLANTS.forEach(p=>{if(p.bld!=='outdoor')return;const sts=p.stations.map(s=>WS.st[s.id]).filter(Boolean);for(let i=0;i<sts.length-1;i++){const A=new THREE.Vector3();sts[i].g.getWorldPosition(A);const B2=new THREE.Vector3();sts[i+1].g.getWorldPosition(B2);const y=(p.y||0)+2.2;const pts=[[A.x,y,A.z],[A.x,y,(A.z+B2.z)/2],[B2.x,y,(A.z+B2.z)/2],[B2.x,y,B2.z]];for(let k=0;k<pts.length-1;k++){const a=new THREE.Vector3(...pts[k]),b=new THREE.Vector3(...pts[k+1]);const L=a.distanceTo(b);if(L<.5)continue;for(const off of [-.35,.35]){const g=G.cyl(.16,.16,L,8).clone();g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5).add(new THREE.Vector3(Math.abs(b.x-a.x)<.1?off:0,0,Math.abs(b.z-a.z)<.1?off:0)),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize()),new THREE.Vector3(1,1,1)));pipes.push(g);}for(let d=0;d<L;d+=6){const q=a.clone().lerp(b,d/L);pipes.push(xform(G.box(.18,2.2,.18),q.x,q.y-1.1,q.z));}}}});
 const im=(geo,mat,list,f)=>{if(!list.length)return;const I=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((v,i)=>{f(v,m4);I.setMatrixAt(i,m4);});I.castShadow=true;I.userData.keep=true;scene.add(I);return I;};
 im(G.box(.35,1.1,.3),M.greyD,ped,(v,m)=>m.makeTranslation(v.x,v.y+.55,v.z));const scrM=new THREE.MeshStandardMaterial({color:0x0b1a24,emissive:0x2f9ecf,emissiveIntensity:.8,roughness:.3});im(G.box(.5,.34,.04),scrM,scr,(v,m)=>m.compose(v[0],new THREE.Quaternion().setFromEuler(new THREE.Euler(-.3,v[1],0)),new THREE.Vector3(1,1,1)));
 im(G.cyl(.04,.04,6,6),M.steel,cond,(v,m)=>m.makeTranslation(v.x,v.y+3,v.z));if(pipes.length){const pm=mk(mergeGeometries(pipes.map(g=>g.index?g:g)),M.steel,scene);pm.userData.keep=true;}
 WS.beacons=im(G.cyl(.09,.09,.16,10),new THREE.MeshStandardMaterial({color:0xffa000,emissive:0xff8a00,emissiveIntensity:2}),bea,(v,m)=>m.makeTranslation(v.x,v.y,v.z));}
{const p0=WS.post;WS.post=()=>{try{realism2();}catch(e){console.warn('realism2',e);}p0();};}
