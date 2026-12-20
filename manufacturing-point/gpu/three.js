// Produced by Jack Orville Rose Jr.
/* ===== Manufacturing Point — WebGPU mode =====
   In WebGPU mode the page's import map points "three" here instead of at three.module.min.js.
   This module re-exports Three.js's WebGPU build and replaces the few WebGL-only pieces the game uses,
   so mp-world.js, polish.js, ll.js and tycoon.js run unchanged:
     WebGLRenderer  -> a WebGPURenderer with the WebGL renderer's extra members (capabilities, compile, info.render.calls),
                       bottom-left viewport/scissor coordinates, and the picture-in-picture inset drawn without wiping the frame.
     Points         -> instanced camera-facing quads, because WebGPU draws every point as a single pixel.
                       Handles PointsMaterial and the game's two GLSL point-sprite ShaderMaterials.
   The main renderer is created and its GPU device opened here, before the game starts, so the first frame never waits.
   If the browser has no usable WebGPU adapter, the page is reloaded in WebGL mode and remembers that for this browser. */
import * as T from 'three/webgpu';
import {uniform,attribute,texture,reference,uv,vec2,vec4,float,max,modelViewMatrix,cameraProjectionMatrix,screenSize,renderOutput} from 'three/tsl';
export * from 'three/webgpu';

const {WebGPURenderer,Mesh,MeshBasicNodeMaterial,BufferAttribute,RenderTarget,QuadMesh,Vector2,Vector4,Color,NoToneMapping,LinearSRGBColorSpace}=T;
const _sz=new Vector2();

const GPU=window.MP_GPU||(window.MP_GPU={});

/* ---------------- renderer ---------------- */
let PRE=null,claimed=false;
function compat(r){
  r.capabilities={isWebGL2:true,precision:'highp',getMaxAnisotropy:()=>{try{return r.getMaxAnisotropy();}catch(e){return 8;}},
    get maxTextureSize(){try{return r.backend.device.limits.maxTextureDimension2D;}catch(e){return 8192;}}};
  if(!('autoUpdate' in r.shadowMap))r.shadowMap.autoUpdate=true;
  const ri=r.info.render;if(!('calls' in ri))Object.defineProperty(ri,'calls',{get(){return this.drawCalls;},configurable:true});
  r.info.programs=[];
  r.isWebGPUCompat=true;
}
export class WebGLRenderer extends WebGPURenderer{
  constructor(p={}){
    // the main game renderer was opened during module load; hand it to the first caller that brings no canvas of its own
    if(PRE&&!claimed&&!p.canvas){claimed=true;return PRE;}
    const q=Object.assign({},p);delete q.preserveDrawingBuffer;delete q.precision;delete q.premultipliedAlpha;
    super(q);compat(this);this._mpSc=false;this._mpIn=false;this._mpBorder=null;
  }
  compile(scene,camera){this.compileAsync(scene,camera).catch(()=>{});}
  /* the game uses WebGL's bottom-left origin for viewport and scissor rectangles; WebGPU's is top-left */
  setViewport(x,y,w,h,a,b){if(typeof x==='number')y=this.getSize(_sz).y-y-h;return super.setViewport(x,y,w,h,a,b);}
  setScissor(x,y,w,h){if(typeof x==='number')y=this.getSize(_sz).y-y-h;return super.setScissor(x,y,w,h);}
  setScissorTest(b){this._mpSc=!!b;return super.setScissorTest(b);}
  /* WebGPU clears the whole canvas, not just the scissor box, so a scissored clear becomes the inset's border colour */
  clear(c=true,d=true,s=true){
    if(this._mpSc&&!this._mpIn&&this.getRenderTarget()===null){const vp=super.getViewport(new Vector4());const cc=new Color();this.getClearColor(cc);this._mpBorder={vp,c:cc.convertLinearToSRGB()};return;}
    return super.clear(c,d,s);}
  render(scene,camera){
    if(this._mpSc&&!this._mpIn&&this.getRenderTarget()===null&&this._initialized)return this._mpInset(scene,camera);
    return super.render(scene,camera);}
  /* picture-in-picture: draw the scene to its own target, then paste it (and its border) into the viewport box */
  _mpInset(scene,camera){
    const vp=super.getViewport(new Vector4()),pr=this.getPixelRatio();const w=Math.max(1,Math.round(vp.z*pr)),h=Math.max(1,Math.round(vp.w*pr));
    if(!this._mpRT){this._mpRT=new RenderTarget(w,h,{samples:4});
      const bm=new MeshBasicNodeMaterial({depthTest:false,depthWrite:false});this._mpBC=uniform(new Color());bm.colorNode=this._mpBC;this._mpBQ=new QuadMesh(bm);
      const im=new MeshBasicNodeMaterial({depthTest:false,depthWrite:false});im.colorNode=renderOutput(texture(this._mpRT.texture),this.toneMapping,this.outputColorSpace);this._mpIQ=new QuadMesh(im);}
    else if(this._mpRT.width!==w||this._mpRT.height!==h)this._mpRT.setSize(w,h);
    const st={auto:this.autoClear,tm:this.toneMapping,cs:this.outputColorSpace};this._mpIn=true;super.setScissorTest(false);
    try{
      this.setRenderTarget(this._mpRT);this.autoClear=true;super.render(scene,camera);this.setRenderTarget(null);
      // paste without tone mapping again (it is in the paste material) and without clearing the main picture
      this.autoClear=false;this.toneMapping=NoToneMapping;this.outputColorSpace=LinearSRGBColorSpace;
      if(this._mpBorder){super.setViewport(this._mpBorder.vp);this._mpBC.value.copy(this._mpBorder.c);this._mpBQ.render(this);this._mpBorder=null;}
      super.setViewport(vp);this._mpIQ.render(this);
    }finally{this.autoClear=st.auto;this.toneMapping=st.tm;this.outputColorSpace=st.cs;this._mpIn=false;super.setScissorTest(this._mpSc);}
  }
}

/* ---------------- point sprites ---------------- */
const CORNER_UV=new Float32Array([0,0,1,0,1,1,0,1]);
const pxRatio=uniform(1).onRenderUpdate(f=>f.renderer?f.renderer.getPixelRatio():1);
function asInstanced(g){
  if(g.userData&&g.userData.mpSprite)return g;
  const mark=a=>{if(a&&!a.isInterleavedBufferAttribute){a.isInstancedBufferAttribute=true;a.meshPerAttribute=1;}return a;};
  for(const k in g.attributes)mark(g.attributes[k]);
  const set=g.setAttribute.bind(g);g.setAttribute=(n,a)=>set(n,n==='uv'?a:mark(a));
  set('uv',new BufferAttribute(CORNER_UV,2));g.setIndex([0,1,2,0,2,3]);
  g.isInstancedBufferGeometry=true;
  Object.defineProperty(g,'instanceCount',{get(){const p=this.attributes.position;return p?p.count:0;},set(){},configurable:true});
  g.userData.mpSprite=true;return g;
}
const pointCoord=()=>vec2(uv().x,float(1).sub(uv().y));   // gl_PointCoord runs top to bottom
/* one camera-facing quad per point; diam(mvPos) returns the point's size in device pixels, as gl_PointSize would */
function spriteVertex(diam){
  const mv=modelViewMatrix.mul(vec4(attribute('position','vec3'),1));const clip=cameraProjectionMatrix.mul(mv);
  const c=uv().mul(2).sub(1);const d=diam(mv);
  const off=vec2(c.x.mul(d).div(screenSize.x),c.y.mul(d).div(screenSize.y)).mul(clip.w);
  return vec4(clip.xy.add(off),clip.z,clip.w);
}
function fromShader(src){
  // the game's GLSL sprites: size = s * scale / max(.1, -mvPosition.z), colour from a uniform or a per-point attribute, alpha = a * map.a
  const U=src.uniforms||{};const m=new MeshBasicNodeMaterial({transparent:true,depthWrite:src.depthWrite,depthTest:src.depthTest,blending:src.blending,fog:false});
  const scale=uniform(1).onRenderUpdate(()=>U.scale?U.scale.value:1);
  m.vertexNode=spriteVertex(mv=>attribute('s','float').mul(scale).div(max(float(.1),mv.z.negate())));
  const map=texture(U.map&&U.map.value?U.map.value:new T.Texture(),pointCoord());
  const col=/attribute\s+vec3\s+color/.test(src.vertexShader||'')?attribute('color','vec3'):uniform(U.color&&U.color.value?U.color.value:new Color(1,1,1));
  m.colorNode=vec4(col,map.a.mul(attribute('a','float')));
  m.uniforms=U;m.mpSource=src;return m;
}
function fromPoints(src){
  const m=new MeshBasicNodeMaterial({transparent:src.transparent,opacity:src.opacity,depthWrite:src.depthWrite,depthTest:src.depthTest,blending:src.blending,fog:src.fog,vertexColors:src.vertexColors,alphaTest:src.alphaTest});
  m.color.copy(src.color);m.size=src.size;m.sizeAttenuation=src.sizeAttenuation;
  const size=reference('size','float',m);
  m.vertexNode=spriteVertex(mv=>src.sizeAttenuation?size.mul(screenSize.y).mul(.5).div(max(float(.001),mv.z.negate())):size.mul(pxRatio));
  const map=texture(src.map||new T.Texture(),pointCoord());let cur=src.map||null;
  Object.defineProperty(m,'map',{get(){return cur;},set(v){cur=v||null;map.value=v||new T.Texture();},configurable:true});
  const tint=uniform(m.color);
  m.colorNode=src.map?vec4(tint,1).mul(map):vec4(tint,1);
  return m;
}
function spriteMaterial(src){
  if(!src||src.isNodeMaterial)return src;
  if(src.isShaderMaterial&&/gl_PointSize/.test(src.vertexShader||''))return fromShader(src);
  if(src.isPointsMaterial)return fromPoints(src);
  return src;
}
export class Points extends Mesh{
  constructor(geometry=new T.BufferGeometry(),material=new T.PointsMaterial()){
    super(asInstanced(geometry),spriteMaterial(material));
    this.isMPPoints=true;this.type='Points';this.userData.keep=true;   // never merged into static batches, like a real Points object
  }
  raycast(){}
}

/* ---------------- open the GPU before the game starts ---------------- */
function giveUp(why){
  console.warn('WebGPU unavailable, switching to WebGL:',why);
  try{localStorage.setItem('mp.gpu.bad',navigator.userAgent);sessionStorage.setItem('mp.gpu.note',String(why||''));}catch(e){}
  location.reload();return new Promise(()=>{});           // stop here; the reload starts the WebGL build
}
if(GPU.want){
  try{
    PRE=new WebGLRenderer({antialias:true,powerPreference:'high-performance'});
    await PRE.init();
    if(!PRE.backend||!PRE.backend.isWebGPUBackend)await giveUp('no WebGPU adapter');
    const dev=PRE.backend.device;
    GPU.api='webgpu';GPU.active=true;GPU.renderer=PRE;
    try{const a=PRE.backend.adapter||null;const inf=a&&a.info;GPU.adapter=inf?[inf.vendor,inf.architecture,inf.description].filter(Boolean).join(' · '):'';}catch(e){}
    PRE.onDeviceLost=info=>{GPU.lost=true;console.warn('WebGPU device lost',info);try{window.SIM&&SIM.toast&&SIM.toast('The graphics device was lost. Reload the page to continue.','bad');}catch(e){}};
    if(dev&&dev.addEventListener)dev.addEventListener('uncapturederror',e=>{if(!GPU.errN){console.warn('WebGPU error:',e.error&&e.error.message);}GPU.errN=(GPU.errN||0)+1;});
  }catch(e){await giveUp(e&&e.message||e);}
}
