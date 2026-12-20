import{Matrix4 as Cs,Mesh as Ms,Group as so}from"three";import{StorageBufferAttribute as Gn,StructTypeNode as io}from"three/webgpu";import{storage as Yn}from"three/tsl";import{BufferAttribute as Ii,FrontSide as zr,Ray as Ei,Vector3 as Wr,Matrix4 as Ri}from"three";var zt=Math.pow(2,-24),bt=Symbol("SKIP_GENERATION"),Ne={strategy:0,maxDepth:40,targetLeafSize:10,useSharedArrayBuffer:!1,setBoundingBox:!0,onProgress:null,indirect:!1,verbose:!0,range:null,[bt]:!1};import{Vector3 as Tt,Matrix4 as tr,Line3 as er}from"three";import{Vector3 as Hs}from"three";var tt=class{constructor(){this.min=1/0,this.max=-1/0}setFromPointsField(t,e){let n=1/0,r=-1/0;for(let o=0,i=t.length;o<i;o++){let a=t[o][e];n=a<n?a:n,r=a>r?a:r}this.min=n,this.max=r}setFromPoints(t,e){let n=1/0,r=-1/0;for(let o=0,i=e.length;o<i;o++){let c=e[o],a=t.dot(c);n=a<n?a:n,r=a>r?a:r}this.min=n,this.max=r}isSeparated(t){return this.min>t.max||t.min>this.max}};tt.prototype.setFromBox=(function(){let s=new Hs;return function(e,n){let r=n.min,o=n.max,i=1/0,c=-1/0;for(let a=0;a<=1;a++)for(let l=0;l<=1;l++)for(let f=0;f<=1;f++){s.x=r.x*a+o.x*(1-a),s.y=r.y*l+o.y*(1-l),s.z=r.z*f+o.z*(1-f);let p=e.dot(s);i=Math.min(p,i),c=Math.max(p,c)}this.min=i,this.max=c}})();import{Triangle as ks,Vector3 as nt,Vector2 as Qn,Line3 as Ut,Plane as Ws}from"three";import{Vector3 as Nt,Vector2 as $s,Plane as zs,Line3 as Us}from"three";var js=(function(){let s=new Nt,t=new Nt,e=new Nt;return function(r,o,i){let c=r.start,a=s,l=o.start,f=t;e.subVectors(c,l),s.subVectors(r.end,r.start),t.subVectors(o.end,o.start);let p=e.dot(f),u=f.dot(a),d=f.dot(f),x=e.dot(a),b=a.dot(a)*d-u*u,v,m;b!==0?v=(p*u-x*d)/b:v=0,m=(p+v*u)/d,i.x=v,i.y=m}})(),ce=(function(){let s=new $s,t=new Nt,e=new Nt;return function(r,o,i,c){js(r,o,s);let a=s.x,l=s.y;if(a>=0&&a<=1&&l>=0&&l<=1){r.at(a,i),o.at(l,c);return}else if(a>=0&&a<=1){l<0?o.at(0,c):o.at(1,c),r.closestPointToPoint(c,!0,i);return}else if(l>=0&&l<=1){a<0?r.at(0,i):r.at(1,i),o.closestPointToPoint(i,!0,c);return}else{let f;a<0?f=r.start:f=r.end;let p;l<0?p=o.start:p=o.end;let u=t,d=e;if(r.closestPointToPoint(p,!0,t),o.closestPointToPoint(f,!0,e),u.distanceToSquared(p)<=d.distanceToSquared(f)){i.copy(u),c.copy(p);return}else{i.copy(f),c.copy(d);return}}}})(),Kn=(function(){let s=new Nt,t=new Nt,e=new zs,n=new Us;return function(o,i){let{radius:c,center:a}=o,{a:l,b:f,c:p}=i;if(n.start=l,n.end=f,n.closestPointToPoint(a,!0,s).distanceTo(a)<=c||(n.start=l,n.end=p,n.closestPointToPoint(a,!0,s).distanceTo(a)<=c)||(n.start=f,n.end=p,n.closestPointToPoint(a,!0,s).distanceTo(a)<=c))return!0;let T=i.getPlane(e);if(Math.abs(T.distanceToPoint(a))<=c){let v=T.projectPoint(a,t);if(i.containsPoint(v))return!0}return!1}})();var qs=["x","y","z"],ht=1e-15,Jn=ht*ht;function et(s){return Math.abs(s)<ht}var q=class extends ks{constructor(...t){super(...t),this.isExtendedTriangle=!0,this.satAxes=new Array(4).fill().map(()=>new nt),this.satBounds=new Array(4).fill().map(()=>new tt),this.points=[this.a,this.b,this.c],this.plane=new Ws,this.isDegenerateIntoSegment=!1,this.isDegenerateIntoPoint=!1,this.degenerateSegment=new Ut,this.needsUpdate=!0}intersectsSphere(t){return Kn(t,this)}update(){let t=this.a,e=this.b,n=this.c,r=this.points,o=this.satAxes,i=this.satBounds,c=o[0],a=i[0];this.getNormal(c),a.setFromPoints(c,r);let l=o[1],f=i[1];l.subVectors(t,e),f.setFromPoints(l,r);let p=o[2],u=i[2];p.subVectors(e,n),u.setFromPoints(p,r);let d=o[3],x=i[3];d.subVectors(n,t),x.setFromPoints(d,r);let T=l.length(),b=p.length(),v=d.length();this.isDegenerateIntoPoint=!1,this.isDegenerateIntoSegment=!1,T<ht?b<ht||v<ht?this.isDegenerateIntoPoint=!0:(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(t),this.degenerateSegment.end.copy(n)):b<ht?v<ht?this.isDegenerateIntoPoint=!0:(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(e),this.degenerateSegment.end.copy(t)):v<ht&&(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(n),this.degenerateSegment.end.copy(e)),this.plane.setFromNormalAndCoplanarPoint(c,t),this.needsUpdate=!1}};q.prototype.closestPointToSegment=(function(){let s=new nt,t=new nt,e=new Ut;return function(r,o=null,i=null){this.needsUpdate&&this.update();let{start:c,end:a}=r,l=this.points,f,p=1/0,u=this.plane.distanceToPoint(c),d=this.plane.distanceToPoint(a);if(u*d<0&&this.plane.intersectLine(r,s)!==null&&this.containsPoint(s))return o&&o.copy(s),i&&i.copy(s),0;for(let x=0;x<3;x++){let T=(x+1)%3;e.start.copy(l[x]),e.end.copy(l[T]),ce(e,r,s,t),f=s.distanceToSquared(t),f<p&&(p=f,o&&o.copy(s),i&&i.copy(t))}return this.closestPointToPoint(c,s),f=c.distanceToSquared(s),f<p&&(p=f,o&&o.copy(s),i&&i.copy(c)),this.closestPointToPoint(a,s),f=a.distanceToSquared(s),f<p&&(p=f,o&&o.copy(s),i&&i.copy(a)),Math.sqrt(p)}})();q.prototype.intersectsTriangle=(function(){let s=new q,t=new tt,e=new tt,n=new nt,r=new nt,o=new nt,i=new nt,c=new Ut,a=new Ut,l=new nt,f=new Qn,p=new Qn;function u(y,h,g,_){let S=n;!y.isDegenerateIntoPoint&&!y.isDegenerateIntoSegment?S.copy(y.plane.normal):S.copy(h.plane.normal);let A=y.satBounds,P=y.satAxes;for(let B=1;B<4;B++){let E=A[B],R=P[B];if(t.setFromPoints(R,h.points),E.isSeparated(t)||(i.copy(S).cross(R),t.setFromPoints(i,y.points),e.setFromPoints(i,h.points),t.isSeparated(e)))return!1}let w=h.satBounds,I=h.satAxes;for(let B=1;B<4;B++){let E=w[B],R=I[B];if(t.setFromPoints(R,y.points),E.isSeparated(t)||(i.crossVectors(S,R),t.setFromPoints(i,y.points),e.setFromPoints(i,h.points),t.isSeparated(e)))return!1}return g&&(_||console.warn("ExtendedTriangle.intersectsTriangle: Triangles are coplanar which does not support an output edge. Setting edge to 0, 0, 0."),g.start.set(0,0,0),g.end.set(0,0,0)),!0}function d(y,h,g,_,S,A,P,w,I,B,E){let R=P/(P-w);B.x=_+(S-_)*R,E.start.subVectors(h,y).multiplyScalar(R).add(y),R=P/(P-I),B.y=_+(A-_)*R,E.end.subVectors(g,y).multiplyScalar(R).add(y)}function x(y,h,g,_,S,A,P,w,I,B,E){if(S>0)d(y.c,y.a,y.b,_,h,g,I,P,w,B,E);else if(A>0)d(y.b,y.a,y.c,g,h,_,w,P,I,B,E);else if(w*I>0||P!=0)d(y.a,y.b,y.c,h,g,_,P,w,I,B,E);else if(w!=0)d(y.b,y.a,y.c,g,h,_,w,P,I,B,E);else if(I!=0)d(y.c,y.a,y.b,_,h,g,I,P,w,B,E);else return!0;return!1}function T(y,h,g,_){let S=h.degenerateSegment,A=y.plane.distanceToPoint(S.start),P=y.plane.distanceToPoint(S.end);return et(A)?et(P)?u(y,h,g,_):(g&&(g.start.copy(S.start),g.end.copy(S.start)),y.containsPoint(S.start)):et(P)?(g&&(g.start.copy(S.end),g.end.copy(S.end)),y.containsPoint(S.end)):y.plane.intersectLine(S,n)!=null?(g&&(g.start.copy(n),g.end.copy(n)),y.containsPoint(n)):!1}function b(y,h,g){let _=h.a;return et(y.plane.distanceToPoint(_))&&y.containsPoint(_)?(g&&(g.start.copy(_),g.end.copy(_)),!0):!1}function v(y,h,g){let _=y.degenerateSegment,S=h.a;return _.closestPointToPoint(S,!0,n),S.distanceToSquared(n)<Jn?(g&&(g.start.copy(S),g.end.copy(S)),!0):!1}function m(y,h,g,_){if(y.isDegenerateIntoSegment)if(h.isDegenerateIntoSegment){let S=y.degenerateSegment,A=h.degenerateSegment,P=r,w=o;S.delta(P),A.delta(w);let I=n.subVectors(A.start,S.start),B=P.x*w.y-P.y*w.x;if(et(B))return!1;let E=(I.x*w.y-I.y*w.x)/B,R=-(P.x*I.y-P.y*I.x)/B;if(E<0||E>1||R<0||R>1)return!1;let N=S.start.z+P.z*E,D=A.start.z+w.z*R;return et(N-D)?(g&&(g.start.copy(S.start).addScaledVector(P,E),g.end.copy(S.start).addScaledVector(P,E)),!0):!1}else return h.isDegenerateIntoPoint?v(y,h,g):T(h,y,g,_);else{if(y.isDegenerateIntoPoint)return h.isDegenerateIntoPoint?h.a.distanceToSquared(y.a)<Jn?(g&&(g.start.copy(y.a),g.end.copy(y.a)),!0):!1:h.isDegenerateIntoSegment?v(h,y,g):b(h,y,g);if(h.isDegenerateIntoPoint)return b(y,h,g);if(h.isDegenerateIntoSegment)return T(y,h,g,_)}}return function(h,g=null,_=!1){this.needsUpdate&&this.update(),h.isExtendedTriangle?h.needsUpdate&&h.update():(s.copy(h),s.update(),h=s);let S=m(this,h,g,_);if(S!==void 0)return S;let A=this.plane,P=h.plane,w=P.distanceToPoint(this.a),I=P.distanceToPoint(this.b),B=P.distanceToPoint(this.c);et(w)&&(w=0),et(I)&&(I=0),et(B)&&(B=0);let E=w*I,R=w*B;if(E>0&&R>0)return!1;let N=A.distanceToPoint(h.a),D=A.distanceToPoint(h.b),ot=A.distanceToPoint(h.c);et(N)&&(N=0),et(D)&&(D=0),et(ot)&&(ot=0);let pt=N*D,M=N*ot;if(pt>0&&M>0)return!1;r.copy(A.normal),o.copy(P.normal);let X=r.cross(o),G=0,J=Math.abs(X.x),Ht=Math.abs(X.y);Ht>J&&(J=Ht,G=1),Math.abs(X.z)>J&&(G=2);let dt=qs[G],It=this.a[dt],mt=this.b[dt],Et=this.c[dt],$t=h.a[dt],Re=h.b[dt],Rt=h.c[dt];if(x(this,It,mt,Et,E,R,w,I,B,f,c))return u(this,h,g,_);if(x(h,$t,Re,Rt,pt,M,N,D,ot,p,a))return u(this,h,g,_);if(f.y<f.x){let gt=f.y;f.y=f.x,f.x=gt,l.copy(c.start),c.start.copy(c.end),c.end.copy(l)}if(p.y<p.x){let gt=p.y;p.y=p.x,p.x=gt,l.copy(a.start),a.start.copy(a.end),a.end.copy(l)}return f.y<p.x||p.y<f.x?!1:(g&&(p.x>f.x?g.start.copy(a.start):g.start.copy(c.start),p.y<f.y?g.end.copy(a.end):g.end.copy(c.end)),!0)}})();q.prototype.distanceToPoint=(function(){let s=new nt;return function(e){return this.closestPointToPoint(e,s),e.distanceTo(s)}})();q.prototype.distanceToTriangle=(function(){let s=new nt,t=new nt,e=["a","b","c"],n=new Ut,r=new Ut;return function(i,c=null,a=null){let l=c||a?n:null;if(this.intersectsTriangle(i,l,!0))return(c||a)&&(c&&l.getCenter(c),a&&l.getCenter(a)),0;let f=1/0;for(let p=0;p<3;p++){let u,d=e[p],x=i[d];this.closestPointToPoint(x,s),u=x.distanceToSquared(s),u<f&&(f=u,c&&c.copy(s),a&&a.copy(x));let T=this[d];i.closestPointToPoint(T,s),u=T.distanceToSquared(s),u<f&&(f=u,c&&c.copy(T),a&&a.copy(s))}for(let p=0;p<3;p++){let u=e[p],d=e[(p+1)%3];n.set(this[u],this[d]);for(let x=0;x<3;x++){let T=e[x],b=e[(x+1)%3];r.set(i[T],i[b]),ce(n,r,s,t);let v=s.distanceToSquared(t);v<f&&(f=v,c&&c.copy(s),a&&a.copy(t))}}return Math.sqrt(f)}})();var k=class{constructor(t,e,n){this.isOrientedBox=!0,this.min=new Tt,this.max=new Tt,this.matrix=new tr,this.invMatrix=new tr,this.points=new Array(8).fill().map(()=>new Tt),this.satAxes=new Array(3).fill().map(()=>new Tt),this.satBounds=new Array(3).fill().map(()=>new tt),this.alignedSatBounds=new Array(3).fill().map(()=>new tt),this.needsUpdate=!1,t&&this.min.copy(t),e&&this.max.copy(e),n&&this.matrix.copy(n)}set(t,e,n){this.min.copy(t),this.max.copy(e),this.matrix.copy(n),this.needsUpdate=!0}copy(t){this.min.copy(t.min),this.max.copy(t.max),this.matrix.copy(t.matrix),this.needsUpdate=!0}};k.prototype.update=(function(){return function(){let t=this.matrix,e=this.min,n=this.max,r=this.points;for(let l=0;l<=1;l++)for(let f=0;f<=1;f++)for(let p=0;p<=1;p++){let u=1*l|2*f|4*p,d=r[u];d.x=l?n.x:e.x,d.y=f?n.y:e.y,d.z=p?n.z:e.z,d.applyMatrix4(t)}let o=this.satBounds,i=this.satAxes,c=r[0];for(let l=0;l<3;l++){let f=i[l],p=o[l],u=1<<l,d=r[u];f.subVectors(c,d),p.setFromPoints(f,r)}let a=this.alignedSatBounds;a[0].setFromPointsField(r,"x"),a[1].setFromPointsField(r,"y"),a[2].setFromPointsField(r,"z"),this.invMatrix.copy(this.matrix).invert(),this.needsUpdate=!1}})();k.prototype.intersectsBox=(function(){let s=new tt;return function(e){this.needsUpdate&&this.update();let n=e.min,r=e.max,o=this.satBounds,i=this.satAxes,c=this.alignedSatBounds;if(s.min=n.x,s.max=r.x,c[0].isSeparated(s)||(s.min=n.y,s.max=r.y,c[1].isSeparated(s))||(s.min=n.z,s.max=r.z,c[2].isSeparated(s)))return!1;for(let a=0;a<3;a++){let l=i[a],f=o[a];if(s.setFromBox(l,e),f.isSeparated(s))return!1}return!0}})();k.prototype.intersectsTriangle=(function(){let s=new q,t=new Array(3),e=new tt,n=new tt,r=new Tt;return function(i){this.needsUpdate&&this.update(),i.isExtendedTriangle?i.needsUpdate&&i.update():(s.copy(i),s.update(),i=s);let c=this.satBounds,a=this.satAxes;t[0]=i.a,t[1]=i.b,t[2]=i.c;for(let u=0;u<3;u++){let d=c[u],x=a[u];if(e.setFromPoints(x,t),d.isSeparated(e))return!1}let l=i.satBounds,f=i.satAxes,p=this.points;for(let u=0;u<3;u++){let d=l[u],x=f[u];if(e.setFromPoints(x,p),d.isSeparated(e))return!1}for(let u=0;u<3;u++){let d=a[u];for(let x=0;x<4;x++){let T=f[x];if(r.crossVectors(d,T),e.setFromPoints(r,t),n.setFromPoints(r,p),e.isSeparated(n))return!1}}return!0}})();k.prototype.closestPointToPoint=(function(){return function(t,e){return this.needsUpdate&&this.update(),e.copy(t).applyMatrix4(this.invMatrix).clamp(this.min,this.max).applyMatrix4(this.matrix),e}})();k.prototype.distanceToPoint=(function(){let s=new Tt;return function(e){return this.closestPointToPoint(e,s),e.distanceTo(s)}})();k.prototype.distanceToBox=(function(){let s=["x","y","z"],t=new Array(12).fill().map(()=>new er),e=new Array(12).fill().map(()=>new er),n=new Tt,r=new Tt;return function(i,c=0,a=null,l=null){if(this.needsUpdate&&this.update(),this.intersectsBox(i))return(a||l)&&(i.getCenter(r),this.closestPointToPoint(r,n),i.clampPoint(n,r),a&&a.copy(n),l&&l.copy(r)),0;let f=c*c,p=i.min,u=i.max,d=this.points,x=1/0;for(let b=0;b<8;b++){let v=d[b];r.copy(v).clamp(p,u);let m=v.distanceToSquared(r);if(m<x&&(x=m,a&&a.copy(v),l&&l.copy(r),m<f))return Math.sqrt(m)}let T=0;for(let b=0;b<3;b++)for(let v=0;v<=1;v++)for(let m=0;m<=1;m++){let y=(b+1)%3,h=(b+2)%3,g=v<<y|m<<h,_=1<<b|v<<y|m<<h,S=d[g],A=d[_];t[T].set(S,A);let w=s[b],I=s[y],B=s[h],E=e[T],R=E.start,N=E.end;R[w]=p[w],R[I]=v?p[I]:u[I],R[B]=m?p[B]:u[B],N[w]=u[w],N[I]=v?p[I]:u[I],N[B]=m?p[B]:u[B],T++}for(let b=0;b<=1;b++)for(let v=0;v<=1;v++)for(let m=0;m<=1;m++){r.x=b?u.x:p.x,r.y=v?u.y:p.y,r.z=m?u.z:p.z,this.closestPointToPoint(r,n);let y=r.distanceToSquared(n);if(y<x&&(x=y,a&&a.copy(n),l&&l.copy(r),y<f))return Math.sqrt(y)}for(let b=0;b<12;b++){let v=t[b];for(let m=0;m<12;m++){let y=e[m];ce(v,y,n,r);let h=n.distanceToSquared(r);if(h<x&&(x=h,a&&a.copy(n),l&&l.copy(r),h<f))return Math.sqrt(h)}}return Math.sqrt(x)}})();var vt=class{constructor(t){this._getNewPrimitive=t,this._primitives=[]}getPrimitive(){let t=this._primitives;return t.length===0?this._getNewPrimitive():t.pop()}releasePrimitive(t){this._primitives.push(t)}};var yn=class extends vt{constructor(){super(()=>new q)}},K=new yn;import{Vector3 as nr}from"three";var ae=new nr,xn=new nr;function rr(s,t,e={},n=0,r=1/0){let o=n*n,i=r*r,c=1/0,a=null;if(s.shapecast({boundsTraverseOrder:f=>(ae.copy(t).clamp(f.min,f.max),ae.distanceToSquared(t)),intersectsBounds:(f,p,u)=>u<c&&u<i,intersectsTriangle:(f,p)=>{f.closestPointToPoint(t,ae);let u=t.distanceToSquared(ae);return u<c&&(xn.copy(ae),c=u,a=p),u<o}}),c===1/0)return null;let l=Math.sqrt(c);return e.point?e.point.copy(xn):e.point=xn.clone(),e.distance=l,e.faceIndex=a,e}function O(s,t){return t[s+15]===65535}function $(s,t){return t[s+6]}function U(s,t){return t[s+14]}function L(s){return s+8}function V(s,t){let e=t[s+6];return s+e*8}function jt(s,t){return t[s+7]}import{Vector3 as ct,Vector2 as ue,Triangle as le,DoubleSide as Xs,BackSide as Gs,REVISION as fr}from"three";var Me=parseInt(fr)>=169,Ys=parseInt(fr)<=161,Mt=new ct,Ot=new ct,Ft=new ct,Oe=new ue,Fe=new ue,De=new ue,ir=new ct,or=new ct,cr=new ct,fe=new ct;function Zs(s,t,e,n,r,o,i,c){let a;if(o===Gs?a=s.intersectTriangle(n,e,t,!0,r):a=s.intersectTriangle(t,e,n,o!==Xs,r),a===null)return null;let l=s.origin.distanceTo(r);return l<i||l>c?null:{distance:l,point:r.clone()}}function ar(s,t,e,n,r,o,i,c,a,l,f){Mt.fromBufferAttribute(t,o),Ot.fromBufferAttribute(t,i),Ft.fromBufferAttribute(t,c);let p=Zs(s,Mt,Ot,Ft,fe,a,l,f);if(p){if(n){Oe.fromBufferAttribute(n,o),Fe.fromBufferAttribute(n,i),De.fromBufferAttribute(n,c),p.uv=new ue;let d=le.getInterpolation(fe,Mt,Ot,Ft,Oe,Fe,De,p.uv);Me||(p.uv=d)}if(r){Oe.fromBufferAttribute(r,o),Fe.fromBufferAttribute(r,i),De.fromBufferAttribute(r,c),p.uv1=new ue;let d=le.getInterpolation(fe,Mt,Ot,Ft,Oe,Fe,De,p.uv1);Me||(p.uv1=d),Ys&&(p.uv2=p.uv1)}if(e){ir.fromBufferAttribute(e,o),or.fromBufferAttribute(e,i),cr.fromBufferAttribute(e,c),p.normal=new ct;let d=le.getInterpolation(fe,Mt,Ot,Ft,ir,or,cr,p.normal);p.normal.dot(s.direction)>0&&p.normal.multiplyScalar(-1),Me||(p.normal=d)}let u={a:o,b:i,c,normal:new ct,materialIndex:0};if(le.getNormal(Mt,Ot,Ft,u.normal),p.face=u,p.faceIndex=o,Me){let d=new ct;le.getBarycoord(fe,Mt,Ot,Ft,d),p.barycoord=d}}return p}function lr(s){return s&&s.isMaterial?s.side:s}function kt(s,t,e,n,r,o,i){let c=n*3,a=c+0,l=c+1,f=c+2,{index:p,groups:u}=s;s.index&&(a=p.getX(a),l=p.getX(l),f=p.getX(f));let{position:d,normal:x,uv:T,uv1:b}=s.attributes;if(Array.isArray(t)){let v=n*3;for(let m=0,y=u.length;m<y;m++){let{start:h,count:g,materialIndex:_}=u[m];if(v>=h&&v<h+g){let S=lr(t[_]),A=ar(e,d,x,T,b,a,l,f,S,o,i);if(A)if(A.faceIndex=n,A.face.materialIndex=_,r)r.push(A);else return A}}}else{let v=lr(t),m=ar(e,d,x,T,b,a,l,f,v,o,i);if(m)if(m.faceIndex=n,m.face.materialIndex=0,r)r.push(m);else return m}return null}import{Vector2 as Mo,Vector3 as Oo,Triangle as Fo}from"three";function j(s,t,e,n){let r=s.a,o=s.b,i=s.c,c=t,a=t+1,l=t+2;e&&(c=e.getX(c),a=e.getX(a),l=e.getX(l)),r.x=n.getX(c),r.y=n.getY(c),r.z=n.getZ(c),o.x=n.getX(a),o.y=n.getY(a),o.z=n.getZ(a),i.x=n.getX(l),i.y=n.getY(l),i.z=n.getZ(l)}function ur(s,t,e,n,r,o,i,c){let{geometry:a,_indirectBuffer:l}=s;for(let f=n,p=n+r;f<p;f++)kt(a,t,e,f,o,i,c)}function pr(s,t,e,n,r,o,i){let{geometry:c,_indirectBuffer:a}=s,l=1/0,f=null;for(let p=n,u=n+r;p<u;p++){let d;d=kt(c,t,e,p,null,o,i),d&&d.distance<l&&(f=d,l=d.distance)}return f}function dr(s,t,e,n,r,o,i){let{geometry:c}=e,{index:a}=c,l=c.attributes.position;for(let f=s,p=t+s;f<p;f++){let u;if(u=f,j(i,u*3,a,l),i.needsUpdate=!0,n(i,u,r,o))return!0}return!1}function mr(s,t=null){t&&Array.isArray(t)&&(t=new Set(t));let e=s.geometry,n=e.index?e.index.array:null,r=e.attributes.position,o,i,c,a,l=0,f=s._roots;for(let u=0,d=f.length;u<d;u++)o=f[u],i=new Uint32Array(o),c=new Uint16Array(o),a=new Float32Array(o),p(0,l),l+=o.byteLength;function p(u,d,x=!1){let T=u*2;if(O(T,c)){let b=$(u,i),v=U(T,c),m=1/0,y=1/0,h=1/0,g=-1/0,_=-1/0,S=-1/0;for(let A=3*b,P=3*(b+v);A<P;A++){let w=n[A],I=r.getX(w),B=r.getY(w),E=r.getZ(w);I<m&&(m=I),I>g&&(g=I),B<y&&(y=B),B>_&&(_=B),E<h&&(h=E),E>S&&(S=E)}return a[u+0]!==m||a[u+1]!==y||a[u+2]!==h||a[u+3]!==g||a[u+4]!==_||a[u+5]!==S?(a[u+0]=m,a[u+1]=y,a[u+2]=h,a[u+3]=g,a[u+4]=_,a[u+5]=S,!0):!1}else{let b=L(u),v=V(u,i),m=x,y=!1,h=!1;if(t){if(!m){let w=b/8+d/32,I=v/8+d/32;y=t.has(w),h=t.has(I),m=!y&&!h}}else y=!0,h=!0;let g=m||y,_=m||h,S=!1;g&&(S=p(b,d,m));let A=!1;_&&(A=p(v,d,m));let P=S||A;if(P)for(let w=0;w<3;w++){let I=b+w,B=v+w,E=a[I],R=a[I+3],N=a[B],D=a[B+3];a[u+w]=E<N?E:N,a[u+w+3]=R>D?R:D}return P}}}function Z(s,t,e,n,r){let o,i,c,a,l,f,p=1/e.direction.x,u=1/e.direction.y,d=1/e.direction.z,x=e.origin.x,T=e.origin.y,b=e.origin.z,v=t[s],m=t[s+3],y=t[s+1],h=t[s+3+1],g=t[s+2],_=t[s+3+2];return p>=0?(o=(v-x)*p,i=(m-x)*p):(o=(m-x)*p,i=(v-x)*p),u>=0?(c=(y-T)*u,a=(h-T)*u):(c=(h-T)*u,a=(y-T)*u),o>a||c>i||((c>o||isNaN(o))&&(o=c),(a<i||isNaN(i))&&(i=a),d>=0?(l=(g-b)*d,f=(_-b)*d):(l=(_-b)*d,f=(g-b)*d),o>f||l>i)?!1:((l>o||o!==o)&&(o=l),(f<i||i!==i)&&(i=f),o<=r&&i>=n)}var gn=class{constructor(){this.float32Array=null,this.uint16Array=null,this.uint32Array=null;let t=[],e=null;this.setBuffer=n=>{e&&t.push(e),e=n,this.float32Array=new Float32Array(n),this.uint16Array=new Uint16Array(n),this.uint32Array=new Uint32Array(n)},this.clearBuffer=()=>{e=null,this.float32Array=null,this.uint16Array=null,this.uint32Array=null,t.length!==0&&this.setBuffer(t.pop())}}},F=new gn;function hr(s,t,e,n,r,o,i,c){let{geometry:a,_indirectBuffer:l}=s;for(let f=n,p=n+r;f<p;f++){let u=l?l[f]:f;kt(a,t,e,u,o,i,c)}}function yr(s,t,e,n,r,o,i){let{geometry:c,_indirectBuffer:a}=s,l=1/0,f=null;for(let p=n,u=n+r;p<u;p++){let d;d=kt(c,t,e,a?a[p]:p,null,o,i),d&&d.distance<l&&(f=d,l=d.distance)}return f}function xr(s,t,e,n,r,o,i){let{geometry:c}=e,{index:a}=c,l=c.attributes.position;for(let f=s,p=t+s;f<p;f++){let u;if(u=e.resolveTriangleIndex(f),j(i,u*3,a,l),i.needsUpdate=!0,n(i,u,r,o))return!0}return!1}function gr(s,t,e,n,r,o,i){F.setBuffer(s._roots[t]),Z(0,F.float32Array,n,o,i)&&bn(0,s,e,n,r,o,i),F.clearBuffer()}function bn(s,t,e,n,r,o,i){let{float32Array:c,uint16Array:a,uint32Array:l}=F,f=s*2;if(O(f,a)){let u=$(s,l),d=U(f,a);ur(t,e,n,u,d,r,o,i)}else{let u=L(s);Z(u,c,n,o,i)&&bn(u,t,e,n,r,o,i);let d=V(s,l);Z(d,c,n,o,i)&&bn(d,t,e,n,r,o,i)}}var Ks=["x","y","z"];function br(s,t,e,n,r,o){F.setBuffer(s._roots[t]);let i=null;return Z(0,F.float32Array,n,r,o)&&(i=Tn(0,s,e,n,r,o)),F.clearBuffer(),i}function Tn(s,t,e,n,r,o){let{float32Array:i,uint16Array:c,uint32Array:a}=F,l=s*2;if(O(l,c)){let p=$(s,a),u=U(l,c);return pr(t,e,n,p,u,r,o)}else{let p=jt(s,a),u=Ks[p],x=n.direction[u]>=0,T,b;x?(T=L(s),b=V(s,a)):(T=V(s,a),b=L(s));let m=Z(T,i,n,r,o)?Tn(T,t,e,n,r,o):null;if(m){let g=m.point[u];if(x?g<=i[b+p]:g>=i[b+p+3])return m}let h=Z(b,i,n,r,o)?Tn(b,t,e,n,r,o):null;return m&&h?m.distance<=h.distance?m:h:m||h||null}}import{Box3 as ni,Matrix4 as ri}from"three";function z(s,t,e){return e.min.x=t[s],e.min.y=t[s+1],e.min.z=t[s+2],e.max.x=t[s+3],e.max.y=t[s+4],e.max.z=t[s+5],e}function pe(s){let t=-1,e=-1/0;for(let n=0;n<3;n++){let r=s[n+3]-s[n];r>e&&(e=r,t=n)}return t}function vn(s,t,e){for(let n=0;n<3;n++){let r=t[s+2*n],o=t[s+2*n+1],i=r-o,c=r+o;i<e[n]&&(e[n]=i),c>e[n+3]&&(e[n+3]=c)}}function Le(s){let t=s[3]-s[0],e=s[4]-s[1],n=s[5]-s[2];return 2*(t*e+e*n+n*t)}import{BufferAttribute as Qs}from"three";function wn(s){return s.index?s.index.count:s.attributes.position.count}function wt(s){return wn(s)/3}function Js(s,t=ArrayBuffer){return s>65535?new Uint32Array(new t(4*s)):new Uint16Array(new t(2*s))}function Tr(s,t){if(!s.index){let e=s.attributes.position.count,n=t.useSharedArrayBuffer?SharedArrayBuffer:ArrayBuffer,r=Js(e,n);s.setIndex(new Qs(r,1));for(let o=0;o<e;o++)r[o]=o}}function ti(s,t,e){let n=wn(s)/e,r=t||s.drawRange,o=r.start/e,i=(r.start+r.count)/e,c=Math.max(0,o),a=Math.min(n,i)-c;return{offset:Math.floor(c),count:Math.floor(a)}}function ei(s,t){return s.groups.map(e=>({offset:e.start/t,count:e.count/t}))}function An(s,t,e){let n=ti(s,t,e),r=ei(s,e);if(!r.length)return[n];let o=[],i=n.offset,c=n.offset+n.count,a=wn(s)/e,l=[];for(let u of r){let{offset:d,count:x}=u,T=d,b=isFinite(x)?x:a-d,v=d+b;T<c&&v>i&&(l.push({pos:Math.max(i,T),isStart:!0}),l.push({pos:Math.min(c,v),isStart:!1}))}l.sort((u,d)=>u.pos!==d.pos?u.pos-d.pos:u.type==="end"?-1:1);let f=0,p=null;for(let u of l){let d=u.pos;f!==0&&d!==p&&o.push({offset:p,count:d-p}),f+=u.isStart?1:-1,p=d}return o}var Ve=new ni,Wt=new q,qt=new q,de=new ri,vr=new k,Ce=new k;function wr(s,t,e,n){F.setBuffer(s._roots[t]);let r=Bn(0,s,e,n);return F.clearBuffer(),r}function Bn(s,t,e,n,r=null){let{float32Array:o,uint16Array:i,uint32Array:c}=F,a=s*2;if(r===null&&(e.boundingBox||e.computeBoundingBox(),vr.set(e.boundingBox.min,e.boundingBox.max,n),r=vr),O(a,i)){let f=t.geometry,p=f.index,u=f.attributes.position,d=e.index,x=e.attributes.position,T=$(s,c),b=U(a,i);if(de.copy(n).invert(),e.boundsTree)return z(s,o,Ce),Ce.matrix.copy(de),Ce.needsUpdate=!0,e.boundsTree.shapecast({intersectsBounds:m=>Ce.intersectsBox(m),intersectsTriangle:m=>{m.a.applyMatrix4(n),m.b.applyMatrix4(n),m.c.applyMatrix4(n),m.needsUpdate=!0;for(let y=T*3,h=(b+T)*3;y<h;y+=3)if(j(qt,y,p,u),qt.needsUpdate=!0,m.intersectsTriangle(qt))return!0;return!1}});{let v=wt(e);for(let m=T*3,y=(b+T)*3;m<y;m+=3){j(Wt,m,p,u),Wt.a.applyMatrix4(de),Wt.b.applyMatrix4(de),Wt.c.applyMatrix4(de),Wt.needsUpdate=!0;for(let h=0,g=v*3;h<g;h+=3)if(j(qt,h,d,x),qt.needsUpdate=!0,Wt.intersectsTriangle(qt))return!0}}}else{let f=L(s),p=V(s,c);return z(f,o,Ve),!!(r.intersectsBox(Ve)&&Bn(f,t,e,n,r)||(z(p,o,Ve),r.intersectsBox(Ve)&&Bn(p,t,e,n,r)))}}import{Matrix4 as si,Vector3 as $e}from"three";var He=new si,_n=new k,me=new k,ii=new $e,oi=new $e,ci=new $e,ai=new $e;function Ar(s,t,e,n={},r={},o=0,i=1/0){t.boundingBox||t.computeBoundingBox(),_n.set(t.boundingBox.min,t.boundingBox.max,e),_n.needsUpdate=!0;let c=s.geometry,a=c.attributes.position,l=c.index,f=t.attributes.position,p=t.index,u=K.getPrimitive(),d=K.getPrimitive(),x=ii,T=oi,b=null,v=null;r&&(b=ci,v=ai);let m=1/0,y=null,h=null;return He.copy(e).invert(),me.matrix.copy(He),s.shapecast({boundsTraverseOrder:g=>_n.distanceToBox(g),intersectsBounds:(g,_,S)=>S<m&&S<i?(_&&(me.min.copy(g.min),me.max.copy(g.max),me.needsUpdate=!0),!0):!1,intersectsRange:(g,_)=>{if(t.boundsTree)return t.boundsTree.shapecast({boundsTraverseOrder:A=>me.distanceToBox(A),intersectsBounds:(A,P,w)=>w<m&&w<i,intersectsRange:(A,P)=>{for(let w=A,I=A+P;w<I;w++){j(d,3*w,p,f),d.a.applyMatrix4(e),d.b.applyMatrix4(e),d.c.applyMatrix4(e),d.needsUpdate=!0;for(let B=g,E=g+_;B<E;B++){j(u,3*B,l,a),u.needsUpdate=!0;let R=u.distanceToTriangle(d,x,b);if(R<m&&(T.copy(x),v&&v.copy(b),m=R,y=B,h=w),R<o)return!0}}}});{let S=wt(t);for(let A=0,P=S;A<P;A++){j(d,3*A,p,f),d.a.applyMatrix4(e),d.b.applyMatrix4(e),d.c.applyMatrix4(e),d.needsUpdate=!0;for(let w=g,I=g+_;w<I;w++){j(u,3*w,l,a),u.needsUpdate=!0;let B=u.distanceToTriangle(d,x,b);if(B<m&&(T.copy(x),v&&v.copy(b),m=B,y=w,h=A),B<o)return!0}}}}}),K.releasePrimitive(u),K.releasePrimitive(d),m===1/0?null:(n.point?n.point.copy(T):n.point=T.clone(),n.distance=m,n.faceIndex=y,r&&(r.point?r.point.copy(v):r.point=v.clone(),r.point.applyMatrix4(He),T.applyMatrix4(He),r.distance=T.sub(r.point).length(),r.faceIndex=h),n)}function Br(s,t=null){t&&Array.isArray(t)&&(t=new Set(t));let e=s.geometry,n=e.index?e.index.array:null,r=e.attributes.position,o,i,c,a,l=0,f=s._roots;for(let u=0,d=f.length;u<d;u++)o=f[u],i=new Uint32Array(o),c=new Uint16Array(o),a=new Float32Array(o),p(0,l),l+=o.byteLength;function p(u,d,x=!1){let T=u*2;if(O(T,c)){let b=$(u,i),v=U(T,c),m=1/0,y=1/0,h=1/0,g=-1/0,_=-1/0,S=-1/0;for(let A=b,P=b+v;A<P;A++){let w=3*s.resolveTriangleIndex(A);for(let I=0;I<3;I++){let B=w+I;B=n?n[B]:B;let E=r.getX(B),R=r.getY(B),N=r.getZ(B);E<m&&(m=E),E>g&&(g=E),R<y&&(y=R),R>_&&(_=R),N<h&&(h=N),N>S&&(S=N)}}return a[u+0]!==m||a[u+1]!==y||a[u+2]!==h||a[u+3]!==g||a[u+4]!==_||a[u+5]!==S?(a[u+0]=m,a[u+1]=y,a[u+2]=h,a[u+3]=g,a[u+4]=_,a[u+5]=S,!0):!1}else{let b=L(u),v=V(u,i),m=x,y=!1,h=!1;if(t){if(!m){let w=b/8+d/32,I=v/8+d/32;y=t.has(w),h=t.has(I),m=!y&&!h}}else y=!0,h=!0;let g=m||y,_=m||h,S=!1;g&&(S=p(b,d,m));let A=!1;_&&(A=p(v,d,m));let P=S||A;if(P)for(let w=0;w<3;w++){let I=b+w,B=v+w,E=a[I],R=a[I+3],N=a[B],D=a[B+3];a[u+w]=E<N?E:N,a[u+w+3]=R>D?R:D}return P}}}function Sr(s,t,e,n,r,o,i){F.setBuffer(s._roots[t]),Z(0,F.float32Array,n,o,i)&&Pn(0,s,e,n,r,o,i),F.clearBuffer()}function Pn(s,t,e,n,r,o,i){let{float32Array:c,uint16Array:a,uint32Array:l}=F,f=s*2;if(O(f,a)){let u=$(s,l),d=U(f,a);hr(t,e,n,u,d,r,o,i)}else{let u=L(s);Z(u,c,n,o,i)&&Pn(u,t,e,n,r,o,i);let d=V(s,l);Z(d,c,n,o,i)&&Pn(d,t,e,n,r,o,i)}}var li=["x","y","z"];function _r(s,t,e,n,r,o){F.setBuffer(s._roots[t]);let i=null;return Z(0,F.float32Array,n,r,o)&&(i=In(0,s,e,n,r,o)),F.clearBuffer(),i}function In(s,t,e,n,r,o){let{float32Array:i,uint16Array:c,uint32Array:a}=F,l=s*2;if(O(l,c)){let p=$(s,a),u=U(l,c);return yr(t,e,n,p,u,r,o)}else{let p=jt(s,a),u=li[p],x=n.direction[u]>=0,T,b;x?(T=L(s),b=V(s,a)):(T=V(s,a),b=L(s));let m=Z(T,i,n,r,o)?In(T,t,e,n,r,o):null;if(m){let g=m.point[u];if(x?g<=i[b+p]:g>=i[b+p+3])return m}let h=Z(b,i,n,r,o)?In(b,t,e,n,r,o):null;return m&&h?m.distance<=h.distance?m:h:m||h||null}}import{Box3 as fi,Matrix4 as ui}from"three";var ze=new fi,Xt=new q,Gt=new q,he=new ui,Pr=new k,Ue=new k;function Ir(s,t,e,n){F.setBuffer(s._roots[t]);let r=En(0,s,e,n);return F.clearBuffer(),r}function En(s,t,e,n,r=null){let{float32Array:o,uint16Array:i,uint32Array:c}=F,a=s*2;if(r===null&&(e.boundingBox||e.computeBoundingBox(),Pr.set(e.boundingBox.min,e.boundingBox.max,n),r=Pr),O(a,i)){let f=t.geometry,p=f.index,u=f.attributes.position,d=e.index,x=e.attributes.position,T=$(s,c),b=U(a,i);if(he.copy(n).invert(),e.boundsTree)return z(s,o,Ue),Ue.matrix.copy(he),Ue.needsUpdate=!0,e.boundsTree.shapecast({intersectsBounds:m=>Ue.intersectsBox(m),intersectsTriangle:m=>{m.a.applyMatrix4(n),m.b.applyMatrix4(n),m.c.applyMatrix4(n),m.needsUpdate=!0;for(let y=T,h=b+T;y<h;y++)if(j(Gt,3*t.resolveTriangleIndex(y),p,u),Gt.needsUpdate=!0,m.intersectsTriangle(Gt))return!0;return!1}});{let v=wt(e);for(let m=T,y=b+T;m<y;m++){let h=t.resolveTriangleIndex(m);j(Xt,3*h,p,u),Xt.a.applyMatrix4(he),Xt.b.applyMatrix4(he),Xt.c.applyMatrix4(he),Xt.needsUpdate=!0;for(let g=0,_=v*3;g<_;g+=3)if(j(Gt,g,d,x),Gt.needsUpdate=!0,Xt.intersectsTriangle(Gt))return!0}}}else{let f=L(s),p=V(s,c);return z(f,o,ze),!!(r.intersectsBox(ze)&&En(f,t,e,n,r)||(z(p,o,ze),r.intersectsBox(ze)&&En(p,t,e,n,r)))}}import{Matrix4 as pi,Vector3 as ke}from"three";var je=new pi,Rn=new k,ye=new k,di=new ke,mi=new ke,hi=new ke,yi=new ke;function Er(s,t,e,n={},r={},o=0,i=1/0){t.boundingBox||t.computeBoundingBox(),Rn.set(t.boundingBox.min,t.boundingBox.max,e),Rn.needsUpdate=!0;let c=s.geometry,a=c.attributes.position,l=c.index,f=t.attributes.position,p=t.index,u=K.getPrimitive(),d=K.getPrimitive(),x=di,T=mi,b=null,v=null;r&&(b=hi,v=yi);let m=1/0,y=null,h=null;return je.copy(e).invert(),ye.matrix.copy(je),s.shapecast({boundsTraverseOrder:g=>Rn.distanceToBox(g),intersectsBounds:(g,_,S)=>S<m&&S<i?(_&&(ye.min.copy(g.min),ye.max.copy(g.max),ye.needsUpdate=!0),!0):!1,intersectsRange:(g,_)=>{if(t.boundsTree){let S=t.boundsTree;return S.shapecast({boundsTraverseOrder:A=>ye.distanceToBox(A),intersectsBounds:(A,P,w)=>w<m&&w<i,intersectsRange:(A,P)=>{for(let w=A,I=A+P;w<I;w++){let B=S.resolveTriangleIndex(w);j(d,3*B,p,f),d.a.applyMatrix4(e),d.b.applyMatrix4(e),d.c.applyMatrix4(e),d.needsUpdate=!0;for(let E=g,R=g+_;E<R;E++){let N=s.resolveTriangleIndex(E);j(u,3*N,l,a),u.needsUpdate=!0;let D=u.distanceToTriangle(d,x,b);if(D<m&&(T.copy(x),v&&v.copy(b),m=D,y=E,h=w),D<o)return!0}}}})}else{let S=wt(t);for(let A=0,P=S;A<P;A++){j(d,3*A,p,f),d.a.applyMatrix4(e),d.b.applyMatrix4(e),d.c.applyMatrix4(e),d.needsUpdate=!0;for(let w=g,I=g+_;w<I;w++){let B=s.resolveTriangleIndex(w);j(u,3*B,l,a),u.needsUpdate=!0;let E=u.distanceToTriangle(d,x,b);if(E<m&&(T.copy(x),v&&v.copy(b),m=E,y=w,h=A),E<o)return!0}}}}}),K.releasePrimitive(u),K.releasePrimitive(d),m===1/0?null:(n.point?n.point.copy(T):n.point=T.clone(),n.distance=m,n.faceIndex=y,r&&(r.point?r.point.copy(v):r.point=v.clone(),r.point.applyMatrix4(je),T.applyMatrix4(je),r.distance=T.sub(r.point).length(),r.faceIndex=h),n)}function Nn(s,t,e){return s===null?null:(s.point.applyMatrix4(t.matrixWorld),s.distance=s.point.distanceTo(e.ray.origin),s.object=t,s)}import{Box3 as _i}from"three";function Rr(){return typeof SharedArrayBuffer<"u"}import{Box3 as Si}from"three";function We(s,t,e,n,r){let o=1/0,i=1/0,c=1/0,a=-1/0,l=-1/0,f=-1/0,p=1/0,u=1/0,d=1/0,x=-1/0,T=-1/0,b=-1/0,v=s.offset||0;for(let m=(t-v)*6,y=(t+e-v)*6;m<y;m+=6){let h=s[m+0],g=s[m+1],_=h-g,S=h+g;_<o&&(o=_),S>a&&(a=S),h<p&&(p=h),h>x&&(x=h);let A=s[m+2],P=s[m+3],w=A-P,I=A+P;w<i&&(i=w),I>l&&(l=I),A<u&&(u=A),A>T&&(T=A);let B=s[m+4],E=s[m+5],R=B-E,N=B+E;R<c&&(c=R),N>f&&(f=N),B<d&&(d=B),B>b&&(b=B)}n[0]=o,n[1]=i,n[2]=c,n[3]=a,n[4]=l,n[5]=f,r[0]=p,r[1]=u,r[2]=d,r[3]=x,r[4]=T,r[5]=b}var lt=8,On=8,Mn=new Int32Array(lt),at=new Float32Array(lt*6),Yt=new Float32Array(lt*6),rt=new Float32Array(6),qe=new Float32Array(6),At=new Int32Array(On),Mr=new Float32Array(On*6);function gi(s,t,e,n){for(let r=0;r<3;r++){let o=t[s+2*r],i=t[s+2*r+1],c=o-i,a=o+i;c<e[n+r]&&(e[n+r]=c),a>e[n+r+3]&&(e[n+r+3]=a)}}function Or(s,t){let e=s[t+3]-s[t],n=s[t+4]-s[t+1],r=s[t+5]-s[t+2];return 2*(e*n+n*r+r*e)}function Fr(s,t,e,n,r,o){let i=-1,c=0;if(o===0)i=pe(t),i!==-1&&(c=(t[i]+t[i+3])/2);else if(o===1)i=pe(s),i!==-1&&(c=bi(e,n,r,i));else if(o===2){let a=Le(s),l=1.25*r,f=e.offset||0,p=(n-f)*6,u=(n+r-f)*6;for(let d=0;d<3;d++){let x=t[d],v=(t[d+3]-x)/lt;if(r<On){for(let m=0;m<r;m++){let y=p+m*6,h=e[y+2*d],g=m;for(;g>0&&e[At[g-1]+2*d]>h;)At[g]=At[g-1],g--;At[g]=y}for(let m=0;m<3;m++)rt[m]=1/0,rt[m+3]=-1/0,qe[m]=1/0,qe[m+3]=-1/0;for(let m=r-1;m>=0;m--)vn(At[m],e,qe),Mr.set(qe,m*6);for(let m=0;m<r-1;m++){vn(At[m],e,rt);let y=e[At[m+1]+2*d];if(e[At[m]+2*d]===y)continue;let h=m+1,g=r-h,_=Le(rt)/a,S=Or(Mr,h*6)/a,A=1+1.25*(_*h+S*g);A<l&&(i=d,l=A,c=y)}}else{for(let h=0;h<lt;h++){Mn[h]=0;for(let g=0;g<3;g++)at[h*6+g]=1/0,at[h*6+g+3]=-1/0}for(let h=p;h<u;h+=6){let S=~~((e[h+2*d]-x)/v);S>=lt&&(S=lt-1),Mn[S]++,gi(h,e,at,S*6)}let m=(lt-1)*6;for(let h=0;h<6;h++)Yt[m+h]=at[m+h];for(let h=lt-2;h>=0;h--){let g=h*6,_=g+6;for(let S=0;S<3;S++)Yt[g+S]=Math.min(at[g+S],Yt[_+S]),Yt[g+S+3]=Math.max(at[g+S+3],Yt[_+S+3])}let y=0;for(let h=0;h<lt-1;h++){let g=h*6,_=Mn[h];if(_!==0)for(let I=0;I<3;I++)y===0?(rt[I]=at[g+I],rt[I+3]=at[g+I+3]):(rt[I]=Math.min(rt[I],at[g+I]),rt[I+3]=Math.max(rt[I+3],at[g+I+3]));y+=_;let S=0,A=0;y!==0&&(S=Le(rt)/a);let P=r-y;P!==0&&(A=Or(Yt,g+6)/a);let w=1+1.25*(S*y+A*P);w<l&&(i=d,l=w,c=x+v+h*v)}}}}else typeof o=="function"?{axis:i,pos:c}=o(s,t,e,n,r,e.offset):console.warn(`BVH: Invalid build strategy value ${o} used.`);return{axis:i,pos:c}}function bi(s,t,e,n){let r=0,o=s.offset;for(let i=t,c=t+e;i<c;i++)r+=s[(i-o)*6+n*2];return r/e}function Dr(s,t,e,n,r,o){let i=n,c=n+r-1,a=o.pos,l=o.axis*2,f=e.offset||0;for(;;){for(;i<=c&&e[(i-f)*6+l]<a;)i++;for(;i<=c&&e[(c-f)*6+l]>=a;)c--;if(i<c){for(let p=0;p<t;p++){let u=s[i*t+p];s[i*t+p]=s[c*t+p],s[c*t+p]=u}for(let p=0;p<6;p++){let u=i-f,d=c-f,x=e[u*6+p];e[u*6+p]=e[d*6+p],e[d*6+p]=x}i++,c--}else return i}}var Ti=Math.pow(2,32),Zt=new Float32Array(6),Ge=new Float32Array(6);function vi(s,t,e,n,r,o){let{maxDepth:i,verbose:c,targetLeafSize:a,_strictLeafSize:l=1/0,strategy:f,onProgress:p,useSharedArrayBuffer:u=!1}=r,d=s.primitiveBuffer,x=s.primitiveBufferStride,T=u?SharedArrayBuffer:ArrayBuffer,b=new T(32*Math.max(1,2*Math.ceil(n)-1)),v=new Float32Array(b),m=new Uint32Array(b),y=new Uint16Array(b),h=0,g=!1;return We(t,e,n,Zt,Ge),A(e,n,0),b.slice(0,h*32);function _(P){p&&p((P-o.offset)/o.count)}function S(P,w,I){let B=P*2;m[P+6]=w,y[B+14]=I,y[B+15]=65535,_(w+I)}function A(P,w,I){let B=h++,E=B*8;v.set(Zt,E),!g&&I>=i&&(g=!0,c&&console.warn(`BVH: Max depth of ${i} reached when generating BVH. Consider increasing maxDepth.`));let R=w>l;if(w<=a&&!R||I>=i){S(E,P,w);return}let N=Fr(Zt,Ge,t,P,w,f),D=N.axis===-1?-1:Dr(d,x,t,P,w,N);if(N.axis===-1||D===P||D===P+w){if(!R){S(E,P,w);return}N.axis=Math.max(0,pe(Zt)),D=P+Math.max(1,Math.floor(w/2))}m[E+7]=N.axis;let ot=D-P;We(t,P,ot,Zt,Ge),A(P,ot,I+1);let pt=h-B;if(pt>Ti)throw new Error("MeshBVH: Cannot store relative child node offset greater than 32 bits.");m[E+6]=pt;let M=w-ot;We(t,D,M,Zt,Ge),A(D,M,I+1)}}function Lr(s,t){let e=s.getRootRanges(t.range),n=e[0],r=e[e.length-1],o={offset:n.offset,count:r.offset+r.count-n.offset},i=new Float32Array(6*o.count);i.offset=o.offset,s.computePrimitiveBounds(o.offset,o.count,i),s._roots=e.map(c=>vi(s,i,c.offset,c.count,t,o))}import{Box3 as Ai}from"three";var Bt,Qt,Kt=[],Ye=new vt(()=>new Ai);function Vr(s,t,e,n,r,o){Bt=Ye.getPrimitive(),Qt=Ye.getPrimitive(),Kt.push(Bt,Qt),F.setBuffer(s._roots[t]);let i=Fn(0,s.geometry,e,n,r,o);F.clearBuffer(),Ye.releasePrimitive(Bt),Ye.releasePrimitive(Qt),Kt.pop(),Kt.pop();let c=Kt.length;return c>0&&(Qt=Kt[c-1],Bt=Kt[c-2]),i}function Fn(s,t,e,n,r=null,o=0,i=0){let{float32Array:c,uint16Array:a,uint32Array:l}=F,f=s*2;if(O(f,a)){let u=$(s,l),d=U(f,a);return z(s,c,Bt),n(u,d,!1,i,o+s/8,Bt)}else{let w=function(B){let{uint16Array:E,uint32Array:R}=F,N=B*2;for(;!O(N,E);)B=L(B),N=B*2;return $(B,R)},I=function(B){let{uint16Array:E,uint32Array:R}=F,N=B*2;for(;!O(N,E);)B=V(B,R),N=B*2;return $(B,R)+U(N,E)},u=L(s),d=V(s,l),x=u,T=d,b,v,m,y;if(r&&(m=Bt,y=Qt,z(x,c,m),z(T,c,y),b=r(m),v=r(y),v<b)){x=d,T=u;let B=b;b=v,v=B,m=y}m||(m=Bt,z(x,c,m));let h=O(x*2,a),g=e(m,h,b,i+1,o+x/8),_;if(g===2){let B=w(x),R=I(x)-B;_=n(B,R,!0,i+1,o+x/8,m)}else _=g&&Fn(x,t,e,n,r,o,i+1);if(_)return!0;y=Qt,z(T,c,y);let S=O(T*2,a),A=e(y,S,v,i+1,o+T/8),P;if(A===2){let B=w(T),R=I(T)-B;P=n(B,R,!0,i+1,o+T/8,y)}else P=A&&Fn(T,t,e,n,r,o,i+1);return!!P}}import{Box3 as ge,Matrix4 as Bi}from"three";var xe=new F.constructor,Ze=new F.constructor,St=new vt(()=>new ge),Jt=new ge,te=new ge,Dn=new ge,Ln=new ge,Vn=!1;function Cr(s,t,e,n){if(Vn)throw new Error("MeshBVH: Recursive calls to bvhcast not supported.");Vn=!0;let r=s._roots,o=t._roots,i,c=0,a=0,l=new Bi().copy(e).invert();for(let f=0,p=r.length;f<p;f++){xe.setBuffer(r[f]),a=0;let u=St.getPrimitive();z(0,xe.float32Array,u),u.applyMatrix4(l);for(let d=0,x=o.length;d<x&&(Ze.setBuffer(o[d]),i=st(0,0,e,l,n,c,a,0,0,u),Ze.clearBuffer(),a+=o[d].byteLength/32,!i);d++);if(St.releasePrimitive(u),xe.clearBuffer(),c+=r[f].byteLength/32,i)break}return Vn=!1,i}function st(s,t,e,n,r,o=0,i=0,c=0,a=0,l=null,f=!1){let p,u;f?(p=Ze,u=xe):(p=xe,u=Ze);let d=p.float32Array,x=p.uint32Array,T=p.uint16Array,b=u.float32Array,v=u.uint32Array,m=u.uint16Array,y=s*2,h=t*2,g=O(y,T),_=O(h,m),S=!1;if(_&&g)f?S=r($(t,v),U(t*2,m),$(s,x),U(s*2,T),a,i+t/8,c,o+s/8):S=r($(s,x),U(s*2,T),$(t,v),U(t*2,m),c,o+s/8,a,i+t/8);else if(_){let A=St.getPrimitive();z(t,b,A),A.applyMatrix4(e);let P=L(s),w=V(s,x);z(P,d,Jt),z(w,d,te);let I=A.intersectsBox(Jt),B=A.intersectsBox(te);S=I&&st(t,P,n,e,r,i,o,a,c+1,A,!f)||B&&st(t,w,n,e,r,i,o,a,c+1,A,!f),St.releasePrimitive(A)}else{let A=L(t),P=V(t,v);z(A,b,Dn),z(P,b,Ln);let w=l.intersectsBox(Dn),I=l.intersectsBox(Ln);if(w&&I)S=st(s,A,e,n,r,o,i,c,a+1,l,f)||st(s,P,e,n,r,o,i,c,a+1,l,f);else if(w)if(g)S=st(s,A,e,n,r,o,i,c,a+1,l,f);else{let B=St.getPrimitive();B.copy(Dn).applyMatrix4(e);let E=L(s),R=V(s,x);z(E,d,Jt),z(R,d,te);let N=B.intersectsBox(Jt),D=B.intersectsBox(te);S=N&&st(A,E,n,e,r,i,o,a,c+1,B,!f)||D&&st(A,R,n,e,r,i,o,a,c+1,B,!f),St.releasePrimitive(B)}else if(I)if(g)S=st(s,P,e,n,r,o,i,c,a+1,l,f);else{let B=St.getPrimitive();B.copy(Ln).applyMatrix4(e);let E=L(s),R=V(s,x);z(E,d,Jt),z(R,d,te);let N=B.intersectsBox(Jt),D=B.intersectsBox(te);S=N&&st(P,E,n,e,r,i,o,a,c+1,B,!f)||D&&st(P,R,n,e,r,i,o,a,c+1,B,!f),St.releasePrimitive(B)}}return S}var ft=new class{constructor(){let s=null,t=null,e=null,n=!1;this.root=null,this.buffer=null,this.uint32Array=null,this.uint16Array=null,this.setBVH=(o,i)=>{if(n)throw new Error("BVHTraversalHelper: cannot call setBVH during an active traversal.");this.root=i,this.buffer=s=o._roots[i],this.uint16Array=e=new Uint16Array(s),this.uint32Array=t=new Uint32Array(s)},this.reset=()=>{this.root=null,this.buffer=s=null,this.uint16Array=e=null,this.uint32Array=t=null},this.getRangeStart=o=>{let i=o*2;for(;!O(i,e);)o=L(o),i=o*2;return $(o,t)},this.getRangeEnd=o=>{let i=o*2;for(;!O(i,e);)o=V(o,t),i=o*2;return $(o,t)+U(i,e)};let r=(o,i,c)=>{let a=i*2,l=O(a,e);if(!o(c,l,i)&&!l){let p=L(i),u=V(i,t);r(o,p,c+1),r(o,u,c+1)}};this.traverseBuffer=o=>{if(n)throw new Error("BVHTraversalHelper: cannot start a traversal during an active traversal.");n=!0;try{r(o,0,0)}finally{n=!1}},this.traverse=o=>{this.traverseBuffer((i,c,a)=>{if(c){let l=a*2,f=t[a+6],p=e[l+14];return o(i,c,new Float32Array(s,a*4,6),f,p)}else{let l=jt(a,t);return o(i,c,new Float32Array(s,a*4,6),l)}})}}};var Hr="0.10.1";var $r=new Si,ee=new Float32Array(6);typeof window<"u"&&(window.__THREE_MESH_BVH__?console.warn("three-mesh-bvh: Multiple instances of three-mesh-bvh being imported."):window.__THREE_MESH_BVH__=Hr);var ne=class{constructor(){this._roots=null,this.primitiveBuffer=null,this.primitiveBufferStride=null}init(t){t={...Ne,...t},Lr(this,t)}getRootRanges(){throw new Error("BVH: getRootRanges() not implemented")}writePrimitiveBounds(){throw new Error("BVH: writePrimitiveBounds() not implemented")}writePrimitiveRangeBounds(t,e,n,r){let o=1/0,i=1/0,c=1/0,a=-1/0,l=-1/0,f=-1/0;for(let p=t,u=t+e;p<u;p++){this.writePrimitiveBounds(p,ee,0);let[d,x,T,b,v,m]=ee;d<o&&(o=d),b>a&&(a=b),x<i&&(i=x),v>l&&(l=v),T<c&&(c=T),m>f&&(f=m)}return n[r+0]=o,n[r+1]=i,n[r+2]=c,n[r+3]=a,n[r+4]=l,n[r+5]=f,n}computePrimitiveBounds(t,e,n){let r=n.offset||0;for(let o=t,i=t+e;o<i;o++){this.writePrimitiveBounds(o,ee,0);let[c,a,l,f,p,u]=ee,d=(c+f)/2,x=(a+p)/2,T=(l+u)/2,b=(f-c)/2,v=(p-a)/2,m=(u-l)/2,y=(o-r)*6;n[y+0]=d,n[y+1]=b+(Math.abs(d)+b)*zt,n[y+2]=x,n[y+3]=v+(Math.abs(x)+v)*zt,n[y+4]=T,n[y+5]=m+(Math.abs(T)+m)*zt}return n}shiftPrimitiveOffsets(t){let e=this._indirectBuffer;if(e){if(e.BYTES_PER_ELEMENT===2&&e.some(n=>n+t>=2**16)){let n=e.buffer.constructor;e=new Uint32Array(new n(4*e.length)),e.set(this._indirectBuffer),this._indirectBuffer=e}for(let n=0,r=e.length;n<r;n++)e[n]+=t}else{let n=this._roots;for(let r=0;r<n.length;r++){let o=n[r],i=new Uint32Array(o),c=new Uint16Array(o),a=o.byteLength/32;for(let l=0;l<a;l++){let f=8*l,p=2*f;O(p,c)&&(i[f+6]+=t)}}}}traverse(t,e=0){ft.setBVH(this,e),ft.traverse(t),ft.reset()}refit(){let t=this._roots;for(let e=0,n=t.length;e<n;e++){let r=t[e],o=new Uint32Array(r),i=new Uint16Array(r),c=new Float32Array(r),a=r.byteLength/32;for(let l=a-1;l>=0;l--){let f=l*8,p=f*2;if(O(p,i)){let d=$(f,o),x=U(p,i);this.writePrimitiveRangeBounds(d,x,ee,0),c.set(ee,f)}else{let d=L(f),x=V(f,o);for(let T=0;T<3;T++){let b=c[d+T],v=c[d+T+3],m=c[x+T],y=c[x+T+3];c[f+T]=b<m?b:m,c[f+T+3]=v>y?v:y}}}}}getBoundingBox(t){return t.makeEmpty(),this._roots.forEach(n=>{z(0,new Float32Array(n),$r),t.union($r)}),t}shapecast(t){let{boundsTraverseOrder:e,intersectsBounds:n,intersectsRange:r,intersectsPrimitive:o,scratchPrimitive:i,iterate:c}=t;if(r&&o){let p=r;r=(u,d,x,T,b)=>p(u,d,x,T,b)?!0:c(u,d,this,o,x,T,i)}else r||(o?r=(p,u,d,x)=>c(p,u,this,o,d,x,i):r=(p,u,d)=>d);let a=!1,l=0,f=this._roots;for(let p=0,u=f.length;p<u;p++){let d=f[p];if(a=Vr(this,p,n,r,e,l),a)break;l+=d.byteLength/32}return a}bvhcast(t,e,n){let{intersectsRanges:r}=n;return Cr(this,t,e,r)}};function Pi(s,t){let e=s[s.length-1],n=e.offset+e.count>2**16,r=s.reduce((l,f)=>l+f.count,0),o=n?4:2,i=t?new SharedArrayBuffer(r*o):new ArrayBuffer(r*o),c=n?new Uint32Array(i):new Uint16Array(i),a=0;for(let l=0;l<s.length;l++){let{offset:f,count:p}=s[l];for(let u=0;u<p;u++)c[a+u]=f+u;a+=p}return c}var _t=class extends ne{get indirect(){return!!this._indirectBuffer}get primitiveStride(){return null}get primitiveBufferStride(){return this.indirect?1:this.primitiveStride}set primitiveBufferStride(t){}get primitiveBuffer(){return this.indirect?this._indirectBuffer:this.geometry.index.array}set primitiveBuffer(t){}constructor(t,e={}){if(t.isBufferGeometry){if(t.index&&t.index.isInterleavedBufferAttribute)throw new Error("BVH: InterleavedBufferAttribute is not supported for the index attribute.")}else throw new Error("BVH: Only BufferGeometries are supported.");if(e.useSharedArrayBuffer&&!Rr())throw new Error("BVH: SharedArrayBuffer is not available.");super(),this.geometry=t,this.resolvePrimitiveIndex=e.indirect?n=>this._indirectBuffer[n]:n=>n,this.primitiveBuffer=null,this.primitiveBufferStride=null,this._indirectBuffer=null,e={...Ne,...e},e[bt]||this.init(e)}init(t){let{geometry:e,primitiveStride:n}=this;if(t.indirect){let r=An(e,t.range,n),o=Pi(r,t.useSharedArrayBuffer);this._indirectBuffer=o}else Tr(e,t);super.init(t),!e.boundingBox&&t.setBoundingBox&&(e.boundingBox=this.getBoundingBox(new _i))}getRootRanges(t){return this.indirect?[{offset:0,count:this._indirectBuffer.length}]:An(this.geometry,t,this.primitiveStride)}raycastObject3D(){throw new Error("BVH: raycastObject3D() not implemented")}};var Ke=new k,Qe=new Ei,Ur=new Wr,jr=new Ri,kr=new Wr,Cn=["getX","getY","getZ"],be=class s extends _t{static serialize(t,e={}){e={cloneBuffers:!0,...e};let n=t.geometry,r=t._roots,o=t._indirectBuffer,i=n.getIndex(),c={version:1,roots:null,index:null,indirectBuffer:null};return e.cloneBuffers?(c.roots=r.map(a=>a.slice()),c.index=i?i.array.slice():null,c.indirectBuffer=o?o.slice():null):(c.roots=r,c.index=i?i.array:null,c.indirectBuffer=o),c}static deserialize(t,e,n={}){n={setIndex:!0,indirect:!!t.indirectBuffer,...n};let{index:r,roots:o,indirectBuffer:i}=t;t.version||(console.warn("MeshBVH.deserialize: Serialization format has been changed and will be fixed up. It is recommended to regenerate any stored serialized data."),a(o));let c=new s(e,{...n,[bt]:!0});if(c._roots=o,c._indirectBuffer=i||null,n.setIndex){let l=e.getIndex();if(l===null){let f=new Ii(t.index,1,!1);e.setIndex(f)}else l.array!==r&&(l.array.set(r),l.needsUpdate=!0)}return c;function a(l){for(let f=0;f<l.length;f++){let p=l[f],u=new Uint32Array(p),d=new Uint16Array(p);for(let x=0,T=p.byteLength/32;x<T;x++){let b=8*x,v=2*b;O(v,d)||(u[b+6]=u[b+6]/8-x)}}}}get primitiveStride(){return 3}get resolveTriangleIndex(){return this.resolvePrimitiveIndex}shiftTriangleOffsets(t){return super.shiftPrimitiveOffsets(t)}writePrimitiveBounds(t,e,n){let r=this.geometry,o=this._indirectBuffer,i=r.attributes.position,c=r.index?r.index.array:null,l=(o?o[t]:t)*3,f=l+0,p=l+1,u=l+2;c&&(f=c[f],p=c[p],u=c[u]);for(let d=0;d<3;d++){let x=i[Cn[d]](f),T=i[Cn[d]](p),b=i[Cn[d]](u),v=x;T<v&&(v=T),b<v&&(v=b);let m=x;T>m&&(m=T),b>m&&(m=b),e[n+d]=v,e[n+d+3]=m}return e}computePrimitiveBounds(t,e,n){let r=this.geometry,o=this._indirectBuffer,i=r.attributes.position,c=r.index?r.index.array:null,a=i.normalized;if(t<0||e+t-n.offset>n.length/6)throw new Error("MeshBVH: compute triangle bounds range is invalid.");let l=i.array,f=i.offset||0,p=3;i.isInterleavedBufferAttribute&&(p=i.data.stride);let u=["getX","getY","getZ"],d=n.offset;for(let x=t,T=t+e;x<T;x++){let v=(o?o[x]:x)*3,m=(x-d)*6,y=v+0,h=v+1,g=v+2;c&&(y=c[y],h=c[h],g=c[g]),a||(y=y*p+f,h=h*p+f,g=g*p+f);for(let _=0;_<3;_++){let S,A,P;a?(S=i[u[_]](y),A=i[u[_]](h),P=i[u[_]](g)):(S=l[y+_],A=l[h+_],P=l[g+_]);let w=S;A<w&&(w=A),P<w&&(w=P);let I=S;A>I&&(I=A),P>I&&(I=P);let B=(I-w)/2,E=_*2;n[m+E+0]=w+B,n[m+E+1]=B+(Math.abs(w)+B)*zt}}return n}raycastObject3D(t,e,n=[]){let{material:r}=t;if(r===void 0)return;jr.copy(t.matrixWorld).invert(),Qe.copy(e.ray).applyMatrix4(jr),kr.setFromMatrixScale(t.matrixWorld),Ur.copy(Qe.direction).multiply(kr);let o=Ur.length(),i=e.near/o,c=e.far/o;if(e.firstHitOnly===!0){let a=this.raycastFirst(Qe,r,i,c);a=Nn(a,t,e),a&&n.push(a)}else{let a=this.raycast(Qe,r,i,c);for(let l=0,f=a.length;l<f;l++){let p=Nn(a[l],t,e);p&&n.push(p)}}return n}refit(t=null){return(this.indirect?Br:mr)(this,t)}raycast(t,e=zr,n=0,r=1/0){let o=this._roots,i=[],c=this.indirect?Sr:gr;for(let a=0,l=o.length;a<l;a++)c(this,a,e,t,i,n,r);return i}raycastFirst(t,e=zr,n=0,r=1/0){let o=this._roots,i=null,c=this.indirect?_r:br;for(let a=0,l=o.length;a<l;a++){let f=c(this,a,e,t,n,r);f!=null&&(i==null||f.distance<i.distance)&&(i=f)}return i}intersectsGeometry(t,e){let n=!1,r=this._roots,o=this.indirect?Ir:wr;for(let i=0,c=r.length;i<c&&(n=o(this,i,t,e),!n);i++);return n}shapecast(t){let e=K.getPrimitive(),n=super.shapecast({...t,intersectsPrimitive:t.intersectsTriangle,scratchPrimitive:e,iterate:this.indirect?xr:dr});return K.releasePrimitive(e),n}bvhcast(t,e,n){let{intersectsRanges:r,intersectsTriangles:o}=n,i=K.getPrimitive(),c=this.geometry.index,a=this.geometry.attributes.position,l=K.getPrimitive(),f=t.geometry.index,p=t.geometry.attributes.position;if(o){if(!(t instanceof s))throw new Error('MeshBVH: "intersectsTriangles" callback can only be used with another MeshBVH.');let u=(d,x,T,b,v,m,y,h)=>{for(let g=T,_=T+b;g<_;g++){let S=t.resolveTriangleIndex(g);j(l,S*3,f,p),l.a.applyMatrix4(e),l.b.applyMatrix4(e),l.c.applyMatrix4(e),l.needsUpdate=!0;for(let A=d,P=d+x;A<P;A++){let w=this.resolveTriangleIndex(A);if(j(i,w*3,c,a),i.needsUpdate=!0,o(i,l,w,S,v,m,y,h))return!0}}return!1};if(r){let d=r;r=function(x,T,b,v,m,y,h,g){return d(x,T,b,v,m,y,h,g)?!0:u(x,T,b,v,m,y,h,g)}}else r=u}return super.bvhcast(t,e,{intersectsRanges:r})}intersectsBox(t,e){return Ke.set(t.min,t.max,e),Ke.needsUpdate=!0,this.shapecast({intersectsBounds:n=>Ke.intersectsBox(n),intersectsTriangle:n=>Ke.intersectsTriangle(n)})}intersectsSphere(t){return this.shapecast({intersectsBounds:e=>t.intersectsBox(e),intersectsTriangle:e=>e.intersectsSphere(t)})}closestPointToGeometry(t,e,n={},r={},o=0,i=1/0){return(this.indirect?Er:Ar)(this,t,e,n,r,o,i)}closestPointToPoint(t,e={},n=0,r=1/0){return rr(this,t,e,n,r)}};import{Vector3 as it,Vector2 as we,Ray as Ni,Matrix4 as Mi,FrontSide as Oi,BackSide as Fi,Triangle as Te,REVISION as ts}from"three";var Xr=new it,Gr=new it,Yr=new it,yt=new Ni,Zr=new Mi,Dt=new it,Hn=new it,Di=["x","y","z"],Je=parseInt(ts)>=169,Li=parseInt(ts)<=161,tn=new we,en=new we,nn=new we,Kr=new it,Qr=new it,Jr=new it,rn=class extends _t{get primitiveStride(){return 3}constructor(t,e={}){if(!t.isMesh)throw new Error("SkinnedMeshBVH: First argument must be a Mesh.");super(t.geometry,{...e,[bt]:!0}),this.mesh=t,e[bt]||this.init(e)}writePrimitiveBounds(t,e,n){let{mesh:r,geometry:o}=this,i=this._indirectBuffer,c=o.index?o.index.array:null,l=(i?i[t]:t)*3,f=l+0,p=l+1,u=l+2;c&&(f=c[f],p=c[p],u=c[u]),r.getVertexPosition(f,Xr),r.getVertexPosition(p,Gr),r.getVertexPosition(u,Yr);for(let d=0;d<3;d++){let x=Di[d],T=Xr[x],b=Gr[x],v=Yr[x],m=T;b<m&&(m=b),v<m&&(m=v);let y=T;b>y&&(y=b),v>y&&(y=v),e[n+d]=m,e[n+d+3]=y}return e}shapecast(t){let e=new q;return super.shapecast({...t,intersectsPrimitive:t.intersectsTriangle,scratchPrimitive:e,iterate:Vi})}raycastObject3D(t,e,n=[]){let{material:r}=t;if(r===void 0)return;let{matrixWorld:o}=t,{firstHitOnly:i}=e;Zr.copy(o).invert(),yt.copy(e.ray).applyMatrix4(Zr);let c=null,a=1/0;return this.shapecast({boundsTraverseOrder:l=>l.distanceToPoint(yt.origin),intersectsBounds:l=>{if(i){if(!yt.intersectBox(l,Hn))return 0;let f;return l.containsPoint(yt.origin)?f=0:(Hn.applyMatrix4(o),f=e.ray.origin.distanceTo(Hn)),f<a?1:0}else return yt.intersectsBox(l)?1:0},intersectsTriangle:(l,f)=>{let p=null;if(r.side===Oi?p=yt.intersectTriangle(l.a,l.b,l.c,!0,Dt):r.side===Fi?p=yt.intersectTriangle(l.c,l.b,l.a,!0,Dt):p=yt.intersectTriangle(l.a,l.b,l.c,!1,Dt),!p)return;p=p.clone().applyMatrix4(o);let u=e.ray.origin.distanceTo(p);if(u>=e.near&&u<=e.far){if(i&&u>=a)return;let{geometry:d}=this,{index:x}=d,T=this.resolvePrimitiveIndex(f),b=T*3,v=b+0,m=b+1,y=b+2;x&&(v=x.array[v],m=x.array[m],y=x.array[y]);let h={distance:u,point:p.clone(),object:t,uv:null,uv1:null,normal:null,face:{a:v,b:m,c:y,normal:Te.getNormal(l.a,l.b,l.c,new it),materialIndex:0},faceIndex:T};if(Je){let A=new it;Te.getBarycoord(Dt,l.a,l.b,l.c,A),h.barycoord=A}let g=d.attributes.uv,_=d.attributes.uv1,S=d.attributes.normal;if(g){tn.fromBufferAttribute(g,v),en.fromBufferAttribute(g,m),nn.fromBufferAttribute(g,y),h.uv=new we;let A=Te.getInterpolation(Dt,l.a,l.b,l.c,tn,en,nn,h.uv);Je||(h.uv=A)}if(_){tn.fromBufferAttribute(_,v),en.fromBufferAttribute(_,m),nn.fromBufferAttribute(_,y),h.uv1=new we;let A=Te.getInterpolation(Dt,l.a,l.b,l.c,tn,en,nn,h.uv1);Je||(h.uv1=A),Li&&(h.uv2=h.uv1)}if(S){Kr.fromBufferAttribute(S,v),Qr.fromBufferAttribute(S,m),Jr.fromBufferAttribute(S,y),h.normal=new it;let A=Te.getInterpolation(Dt,l.a,l.b,l.c,Kr,Qr,Jr,h.normal);h.normal.dot(yt.direction)>0&&h.normal.multiplyScalar(-1),Je||(h.normal=A)}a=h.distance,c=h,i||n.push(h)}}}),i&&c&&n.push(c),n}};function Vi(s,t,e,n,r,o,i){let{mesh:c,geometry:a}=e,l=a.index?a.index.array:null;for(let f=s,p=t+s;f<p;f++){let u=e.resolvePrimitiveIndex(f),d=3*u+0,x=3*u+1,T=3*u+2;if(l&&(d=l[d],x=l[x],T=l[T]),c.getVertexPosition(d,i.a),c.getVertexPosition(x,i.b),c.getVertexPosition(T,i.c),i.needsUpdate=!0,n(i,f,r,o))return!0}return!1}import{Node as Ci,TSL as es}from"three/webgpu";var sn=class extends Ci{static get type(){return"ProxyCallNode"}constructor(t,e){super(),this.proxyNode=t,this.params=e}setup(){return this.proxyNode.proxyNode.call(...this.params)}},Ae=class{get isNode(){return!0}get proxyNode(){let{proxyObject:t,proxyProperty:e}=this,n=e.split("."),r=t;for(let o=0,i=n.length;o<i;o++)r=r?.[n[o]];return r&&"functionNode"in r?r.functionNode:r??null}constructor(t,e=null){return this.proxyObject=e,this.proxyProperty=t,new Proxy(this,{get(n,r){if(r in n)return Reflect.get(n,r);{let o=n.proxyNode;if(!o)return;let i=Reflect.get(o,r);return typeof i=="function"?i.bind(o):i}},set(n,r,o){if(r in n)return Reflect.set(n,r,o);throw new Error("NodeProxy: Cannot set members of proxied nodes.")}})}},ns=(...s)=>new Ae(...s),rs=(...s)=>{let t=new Ae(...s),e=(...n)=>new sn(t,n);return es.nodeProxyConstructor(e,t)},on=class extends Ae{get proxyNode(){return super.proxyNode||this.fallbackNode}constructor(t,e){super(t,null),Object.defineProperty(this,"fallbackNode",{value:e})}setup(t){return this.proxyObject=t.getContext(),this.proxyNode.setup(t)}},pl=(...s)=>new on(...s),dl=(...s)=>{let t=new on(...s),e=(...n)=>new sn(t,n);return es.nodeProxyConstructor(e,t)};import{StructTypeNode as re}from"three/webgpu";var ut=new re({min:"array<f32, 3>",max:"array<f32, 3>"},"BVHBoundingBox");ut.getLength=()=>6;var Lt=new re({leftBounds:"BVHBoundingBox",rightBounds:"BVHBoundingBox",rightChildOrTriangleOffset:"uint",splitAxisOrTriangleCount:"uint",_alignment0:"uint",_alignment1:"uint"},"BVHNode");Lt.getLength=()=>2*ut.getLength()+4;var ss=new re({matrixWorld:"mat4x4f",inverseMatrixWorld:"mat4x4f",visible:"uint",indexOffset:"uint",attributesOffset:"uint",_alignment0:"uint"},"ObjectRecord"),Y=new re({origin:"vec3f",direction:"vec3f",maxDist:"float"},"Ray"),Pt=new re({indices:"vec4u",normal:"vec3f",didHit:"bool",barycoord:"vec3f",objectIndex:"uint",side:"float",dist:"float"},"IntersectionResult"),Be=new re({faceIndices:"vec4u",closestPoint:"vec3f",found:"bool",barycoord:"vec3f",objectIndex:"uint",faceNormal:"vec3f",side:"float",distanceSq:"float"},"PointQueryResult");import{DataUtils as Hi,Vector3 as $i,Vector4 as cs}from"three";var an=64,as=an/4,xt=new cs,W=new cs,cn=new $i,is=[0,0,0,0],se=[0,0,0,0];function os(s,t,e,n){let r=t*8;for(let o=0;o<3;o++){let i=s[r+o],c=s[r+o+3];i>c?(e[n+o]=1,e[n+o+3]=-1):(e[n+o]=i,e[n+o+3]=c)}}function ls(s,t,e,n,r){let o=e*8;os(s,e+1,n,r),os(s,e+t[o+6],n,r+6)}function zi(s,t){let e=s?s.array:null,n=new Uint32Array(t.length*3);for(let r=0,o=t.length;r<o;r++){let i=3*r,c=3*t[r];for(let a=0;a<3;a++)n[i+a]=e?e[c+a]:c+a}return n}function $n(s,t,e,n){let r=new Uint32Array(n),o=new Float32Array(n);s._roots.forEach(i=>{let c=new Uint16Array(i),a=new Uint32Array(i),l=new Float32Array(i);for(let f=0,p=i.byteLength/32;f<p;f++){let u=f*8,d=u*2,x=e*as,T=O(d,c);if(T||ls(l,a,f,o,x),t===null){e++;continue}if(T){let b=a[u+6],v=c[d+14],{objectIndex:m,nodeOffset:y}=v===0?{objectIndex:0,nodeOffset:0}:t[b];if(m>16777215)throw new Error(`packBVHBufferUtils: object index ${m} exceeds the 24-bit TLAS leaf limit.`);r[x+12]=y,r[x+13]=4278190080|m&16777215}else r[x+12]=a[u+6],r[x+13]=a[u+7];e++}})}function fs(s,t){return ps(new Uint16Array(s),new Uint32Array(s),t)}function us(s){let t=new Uint16Array(s),e=new Uint32Array(s),n=1/0,r=0;for(let o=0,i=e.length;o<i;o+=8)O(o*2,t)&&(n=Math.min(n,e[o+6]),r+=t[o*2+14]);return{offset:r===0?0:n,count:r}}function ps(s,t,e){if(O(e*8*2,s))return 1;let r=t[e*8+6];return r+ps(s,t,e+r)}function zn(s,t=0){let e=new Uint16Array(s),n=new Uint32Array(s),r=0;return o(t*8,1),r;function o(i,c){let a=i,l=i*2;if(O(l,e))r=Math.max(c,r);else{let p=V(a,n),u=L(a);o(u,c+1),o(p,c+1)}}}function ds(s,t,e,n,r,o){let i=new Uint16Array(o),c=new Uint32Array(o),a=new Float32Array(o),l=new Uint16Array(s),f=new Uint32Array(s),p=new Float32Array(s);for(let u=0;u<e;u++){let d=t+u,x=d*8,T=x*2,b=r*as,v=b*2;O(T,l)?(c[b+12]=f[x+6]+n,i[v+26]=l[T+14],i[v+27]=65535):(ls(p,f,d,a,b),c[b+12]=f[x+6],c[b+13]=f[x+7]),r++}}function ms(s,t,e,n,r){let{geometry:o}=s,{start:i,count:c,vertexStart:a}=t;if(s.indirect){let l=zi(o.index,s._indirectBuffer);for(let f=0;f<l.length;f++)r[f+n]=l[f]-a+e}else if(o.index)for(let l=0;l<c;l++)r[l+n]=o.index.getX(l+i)-a+e;else for(let l=0;l<c;l++)r[l+n]=l+i+e}var Ui={f32:{size:1,structType:"f32"},vec2f:{size:2,structType:"vec2f"},vec3f:{size:3,structType:"vec3f"},vec4f:{size:4,structType:"vec4f"},oct16:{size:1,structType:"vec4f"},"2x16float":{size:1,structType:"vec2f"},"4x16float":{size:2,structType:"vec4f"}};function hs(s){let t=[],e=0;for(let n in s){let r=s[n],o=Ui[r];if(!o)throw new Error(`BVHComputeData: Unsupported attribute type "${r}" for "${n}".`);let{size:i,structType:c}=o;t.push({name:n,type:r,structType:c,offset:e,size:i}),e+=i}return{members:t,stride:e}}function ji(s,t,e,n){let{morphTargetInfluences:r}=s,{morphTargetsRelative:o}=s.geometry;se.fill(0);for(let i=0,c=t.length;i<c;i++){let a=r[i];if(a===0)continue;let l=t[i];for(let f=0,p=l.itemSize;f<p;f++){let u=l.getComponent(e,f),d=o?u:u-n.getComponent(f);se[f]+=a*d}}n.x+=se[0],n.y+=se[1],n.z+=se[2],n.w+=se[3]}function ys(s,t,e,n,r,o){let{geometry:i,mesh:c=null}=s,{vertexStart:a,vertexCount:l}=t,{members:f,stride:p}=r,u=new Uint32Array(n.buffer,n.byteOffset,n.length);f.forEach(({name:d,type:x,structType:T,offset:b,size:v})=>{let m=i.attributes[d];o.getDefaultAttributeValue(d,xt);let y=c&&d==="position",h=c&&c.isSkinnedMesh&&(d==="normal"||d==="tangent"),g=c&&c.morphTargetInfluences&&!y?i.morphAttributes[d]:null;if(m&&!(y||h||!!g)&&!(T!==x)&&!m.normalized&&!m.isFloat16BufferAttribute){let{itemSize:A}=m,P=m.isInterleavedBufferAttribute?m.data.array:m.array,w=m.isInterleavedBufferAttribute?m.data.stride:A,I=m.isInterleavedBufferAttribute?m.offset:0,B=Math.min(A,v);xt.toArray(is);for(let E=0;E<l;E++){let R=(E+a)*w+I,N=(e+E)*p+b;for(let D=0;D<v;D++)n[N+D]=D<B?P[R+D]:is[D]}return}for(let A=0;A<l;A++){if(m){switch(W.fromBufferAttribute(m,A+a),m.itemSize){case 1:W.y=xt.y,W.z=xt.z,W.w=xt.w;break;case 2:W.z=xt.z,W.w=xt.w;break;case 3:W.w=xt.w;break}y?(c.getVertexPosition(A+a,cn),W.set(cn.x,cn.y,cn.z,W.w)):(g&&ji(c,g,A+a,W),h&&c.applyBoneTransform(A+a,W))}else W.copy(xt);let P=(e+A)*p+b;if(x==="oct16")u[P]=ki(W);else if(x==="2x16float")u[P]=ie(W.x)|ie(W.y)<<16;else if(x==="4x16float")u[P]=ie(W.x)|ie(W.y)<<16,u[P+1]=ie(W.z)|ie(W.w)<<16;else for(let w=0;w<v;w++)n[P+w]=W.getComponent(w)}})}function ie(s){return Hi.toHalfFloat(Math.max(-65504,Math.min(65504,s)))}function ki(s){let{x:t,y:e,z:n,w:r}=s,o=Math.abs(t)+Math.abs(e)+Math.abs(n),i=o===0?0:t/o,c=o===0?0:e/o;if(n<0){let f=i;i=(1-Math.abs(c))*(f>=0?1:-1),c=(1-Math.abs(f))*(c>=0?1:-1)}let a=Math.round(Math.max(-1,Math.min(1,i))*32767),l=Math.round(Math.max(-1,Math.min(1,c))*16383);return(a&65535|(l&32767)<<16|(r<0?2147483648:0))>>>0}import{CodeNode as Wi,FunctionNode as qi,Node as xs,TSL as Xi}from"three/webgpu";var Un=class extends xs{constructor(t){super(),this.literal=t}build(){return this.literal}},Se=class extends xs{constructor(t,e="property"){super(),this.node=t,this.output=e}build(t){return this.node.build(t,this.output)}};function Gi(s){return s.isNode?new Se(s):null}function gs(s){let t=[];for(let e of s)if(Array.isArray(e))for(let n of e){let r=Gi(n);r&&t.push(r)}return t}function Yi(s,t){return s.map(e=>(e&&!e.isNode&&e instanceof Function&&(e=e(t)),e&&e.isNode?(e.setup(t),e.isWGSLTagCodeNode?new Se(e,"inline"):new Se(e)):e))}function oe(s,t){let e=t.getDataFromNode(s);return e.normalizedArgs===void 0&&(e.normalizedArgs=Yi(s.args,t)),e.normalizedArgs}function jn(s,t,e){let n="";for(let r=0,o=s.length;r<o;r++)if(n+=s[r],r<t.length){let i=t[r];Array.isArray(i)||(typeof i=="string"||typeof i=="number"?n+=String(i):n+=i.build(e))}return n}var ln=class extends qi{static get type(){return"WGSLTagFnNode"}constructor(t,e,n="wgsl"){super("",gs(e),n),this.isWGSLTagFnNode=!0,this.tokens=t,this.args=e}setup(t){super.setup(t),this._normalizedArgs=oe(this,t)}getNodeFunction(t){let{tokens:e}=this,n=oe(this,t),r=t.getDataFromNode(this),o=r.nodeFunction;if(o===void 0){let i="";for(let c=0,a=e.length;c<a;c++)if(i+=e[c],c<n.length){let l=n[c];Array.isArray(l)||(typeof l=="string"||typeof l=="number"?i+=String(l):l.isStructLayoutNode?i+=l.getNodeType(t):l.isStruct?i+=l.layout.getNodeType(t):i+="_arg"+c)}i=i.replace(/\/\/.*[\n\r]/g,""),o=t.parser.parseFunction(i),r.nodeFunction=o}return o}generate(t,e){let n=super.generate(t,e),r=jn(this.tokens,oe(this,t),t),{type:o}=this.getNodeFunction(t),i=t.getCodeFromNode(this,o);return i.code=r.replace(/\/\/.+[\n\r]/g,"").replace(/->\s*void/,"").trim(),n}},fn=class extends Wi{static get type(){return"WGSLTagCodeNode"}constructor(t,e,n="wgsl"){super("",gs(e),n),this.isWGSLTagCodeNode=!0,this.tokens=t,this.args=e}setup(t){super.setup(t),oe(this,t)}build(t,e){return e==="inline"?jn(this.tokens,oe(this,t),t):super.build(t,e)}generate(t){super.generate(t);let e=t.getCodeFromNode(this,this.getNodeType(t));return e.code=jn(this.tokens,oe(this,t),t),e.code}},bs=s=>{let t=(...e)=>{if(e.length===1&&e[0]&&typeof e[0]=="object"&&!e[0].isNode){let n=e[0];for(let r in n)typeof n[r]=="string"&&(n[r]=new Un(n[r]))}return s.call(...e)};return Xi.nodeProxyConstructor(t,s)},C=(s,...t)=>bs(new ln(s,t)),Vt=(s,...t)=>new fn(s,t),vl=(s,...t)=>bs(new ln(s,t,"glsl")),wl=(s,...t)=>new fn(s,t,"glsl");import{ConstNode as Zi}from"three/webgpu";var _e=new Zi(60,"uint");function Ts(s,t){let{name:e=`bvh_shapecast_fn_${Math.random().toString(36).substring(2,7)}`,shapeStruct:n,resultStruct:r=null,prefixFn:o=null,boundsOrderFn:i=null,intersectsBoundsFn:c,intersectRangeFn:a,transformShapeFn:l=null,transformResultFn:f=null,resetShapeFn:p=null}=t,{nodes:u,objects:d}=s.storage,x="";o&&(x=Vt`${o}();`);let T="";f&&(T=Vt`${f}( result, objectIndex );`);let b="";l&&(b=Vt`enterObject = ${l}( &localShape, objectIndex );`);let v="";p&&(v=Vt`${p}( objectIndex );`);let m="";i&&(m=Vt`
			let leftToRight = ${i}( localShape, splitAxis, node );
			c1 = select( rightIndex, leftIndex, leftToRight );
			c2 = select( leftIndex, rightIndex, leftToRight );
			hit1 = select( hitRight, hitLeft, leftToRight );
			hit2 = select( hitLeft, hitRight, leftToRight );
		`);let y=r?Vt`result: ptr<function, ${r}>`:"",h=r?"result":"",g=C`
		// fn
		fn ${e}( shape: ${n}, ${y} ) -> bool {

			${x}

			var didHit = false;

			var isTLAS = true;
			var pointer: i32 = 0;
			var stack: array<u32, ${_e}>;
			stack[ 0 ] = 0u;

			var blasDidHit: bool = false;
			var objectIndex: u32 = 0;
			var indexOffset: u32 = 0;
			var attributesOffset: u32 = 0;
			var localShape: ${n} = shape;

			// the stack depth the current cluster's BLAS drains back down to once it is complete
			var tlasReset: i32 = 0;

			loop {

				// The cluster's BLAS has drained back to its TLAS leaf. Finalize the cluster that
				// was just traversed and resume the TLAS.
				if ( ! isTLAS && tlasReset == pointer ) {

					if ( blasDidHit ) {

						blasDidHit = false;
						didHit = true;
						${T}

					}

					${v}

					objectIndex = 0;
					isTLAS = true;
					localShape = shape;

				}

				// check if we've finished all nodes on the stack (or overrun the stack)
				if ( pointer < 0 || pointer >= i32( ${_e} ) ) {

					break;

				}

				// a node's bounds were tested by its parent, so the popped node is always entered
				let nodeIndex = stack[ pointer ];
				let node = ${u}[ nodeIndex ];
				pointer = pointer - 1;

				let infoX = node.splitAxisOrTriangleCount;
				let infoY = node.rightChildOrTriangleOffset;
				let isLeaf = ( infoX & 0xffff0000u ) != 0u;

				if ( isLeaf ) {

					if ( isTLAS ) {

						// the leaf encodes the object index in the low 24 bits of infoX
						// and the cluster subtree's absolute node offset in infoY, which is pushed
						// directly as the BLAS entry node. Each TLAS leaf references one cluster.
						objectIndex = infoX & 0x00ffffffu;

						let objectRecord = ${d}[ objectIndex ];
						if ( objectRecord.visible != 0u ) {

							// Transform shape into object local space. A hook that returns false leaves
							// the shape and any per-object state untouched so the TLAS walk continues as is.
							var enterObject = true;
							localShape = shape;
							${b}

							if ( enterObject ) {

								tlasReset = pointer;
								isTLAS = false;
								blasDidHit = false;

								// where the object's geometry starts, passed to the range function
								indexOffset = objectRecord.indexOffset;
								attributesOffset = objectRecord.attributesOffset;

								pointer = pointer + 1;
								stack[ pointer ] = infoY;

							}

						}

					} else {

						let count = infoX & 0x0000ffffu;
						let offset = infoY;
						// Cast bool callbacks to u32 to preserve their existing hit / miss behavior.
						let rangeResult = u32( ${a}( localShape, offset, count, indexOffset, attributesOffset, ${h} ) );
						blasDidHit = rangeResult != ${0}u || blasDidHit;
						if ( rangeResult == ${3}u ) {

							${T}
							${v}
							return true;

						}

					}

				} else {

					// test both children here, pushing the farther one first so the nearer is popped next
					let leftIndex = nodeIndex + 1u;
					let splitAxis = infoX & 0x0000ffffu;
					let rightIndex = nodeIndex + infoY;
					let hitLeft = ${c}( localShape, node.leftBounds, ${h} ) != 0u;
					let hitRight = ${c}( localShape, node.rightBounds, ${h} ) != 0u;

					var c1 = rightIndex;
					var c2 = leftIndex;
					var hit1 = hitRight;
					var hit2 = hitLeft;
					${m}

					if ( hit2 ) {

						pointer = pointer + 1;
						stack[ pointer ] = c2;

					}

					if ( hit1 ) {

						pointer = pointer + 1;
						stack[ pointer ] = c1;

					}

				}

			}

			return didHit;

		}
	`;return g.outputType=r,g.functionName=e,g}import{float as Qi}from"three/tsl";var vs=C`
	// fn
	fn closestPointToTriangle(
		p: vec3f,
		v0: vec3f,
		v1: vec3f,
		v2: vec3f
	) -> vec3f {

		let v10 = v1 - v0;
		let v21 = v2 - v1;
		let v02 = v0 - v2;
		let p0 = p - v0;
		let p1 = p - v1;
		let p2 = p - v2;

		let nor = cross( v10, v02 );
		let q = cross( nor, p0 );
		let d = 1.0 / dot( nor, nor );
		var u = d * dot( q, v02 );
		var v = d * dot( q, v10 );
		var w = 1.0 - u - v;

		if ( u < 0.0 ) {

			w = clamp( dot( p2, v02 ) / dot( v02, v02 ), 0.0, 1.0 );
			u = 0.0;
			v = 1.0 - w;

		} else if ( v < 0.0 ) {

			u = clamp( dot( p0, v10 ) / dot( v10, v10 ), 0.0, 1.0 );
			v = 0.0;
			w = 1.0 - u;

		} else if ( w < 0.0 ) {

			v = clamp( dot( p1, v21 ) / dot( v21, v21 ), 0.0, 1.0 );
			w = 0.0;
			u = 1.0 - v;

		}

		return vec3f( w, u, v );

	}
`,un=C`
	// fn
	fn intersectRayTriangle( ray: ${Y}, a: vec3f, b: vec3f, c: vec3f, threshold: f32 ) -> ${Pt} {

		const DET_EPSILON = 1e-15;

		var result: ${Pt};
		result.didHit = false;

		let edge1 = b - a;
		let edge2 = c - a;
		let n = cross( edge1, edge2 );

		let det = - dot( ray.direction, n );
		if ( abs( det ) < DET_EPSILON ) {

			return result;

		}

		let invdet = 1.0 / det;

		let AO = ray.origin - a;
		let DAO = cross( AO, ray.direction );

		let u = dot( edge2, DAO ) * invdet;
		if ( u < 0.0 || u > 1.0 ) {

			return result;

		}

		let v = - dot( edge1, DAO ) * invdet;
		if ( v < 0.0 || u + v > 1.0 ) {

			return result;

		}

		let t = dot( AO, n ) * invdet;
		let w = 1.0 - u - v;
		if ( t < threshold ) {

			return result;

		}

		result.didHit = true;
		result.barycoord = vec3f( w, u, v );
		result.dist = t;
		result.side = sign( det );
		result.normal = result.side * normalize( n );

		return result;

	}
`,Nl=C`
	// fn
	fn ndcToCameraRay( ndc: vec2f, cameraToWorld: mat4x4f, inverseProjection: mat4x4f ) -> ${Y} {

		var homogeneous = vec4f();
		var ray: ${Y};

		// unproject in camera space: folding the camera translation into the inverse projection
		// loses the direction to float precision once the camera is far from the world origin
		homogeneous = inverseProjection * vec4f( ndc, 0.0, 1.0 );
		let nearPoint = homogeneous.xyz / homogeneous.w;

		// take the direction from the z = 0.5 point rather than the far plane, whose w loses
		// precision for large far / near ratios
		homogeneous = inverseProjection * vec4f( ndc, 0.5, 1.0 );
		let toMidPoint = ( cameraToWorld * vec4f( ( homogeneous.xyz / homogeneous.w ) - nearPoint, 0.0 ) ).xyz;

		homogeneous = inverseProjection * vec4f( ndc, 1.0, 1.0 );
		let toFarPlane = ( cameraToWorld * vec4f( ( homogeneous.xyz / homogeneous.w ) - nearPoint, 0.0 ) ).xyz;

		ray.origin = ( cameraToWorld * vec4f( nearPoint, 1.0 ) ).xyz;
		ray.direction = normalize( toMidPoint );
		ray.maxDist = length( toFarPlane );

		return ray;

	}
`;var pn=C`
	fn bvh_rayBoundsDistance( ray: ${Y}, bounds: ${ut} ) -> f32 {

		let boundsMin = vec3( bounds.min[0], bounds.min[1], bounds.min[2] );
		let boundsMax = vec3( bounds.max[0], bounds.max[1], bounds.max[2] );

		// Avoid 0 * infinity for rays parallel to a slab and on its boundary.
		let parallel = ray.direction == vec3f( 0.0 );
		if ( any( parallel & ( ( ray.origin < boundsMin ) | ( ray.origin > boundsMax ) ) ) ) {

			return - 1.0;

		}

		let invDir = 1.0 / select( ray.direction, vec3f( 1.0 ), parallel );
		let tMinPlane = ( boundsMin - ray.origin ) * invDir;
		let tMaxPlane = ( boundsMax - ray.origin ) * invDir;

		// parallel axes never limit the slab interval
		const FLT_MAX = 3.402823e38;
		let tMinHit = select( min( tMinPlane, tMaxPlane ), vec3f( - FLT_MAX ), parallel );
		let tMaxHit = select( max( tMinPlane, tMaxPlane ), vec3f( FLT_MAX ), parallel );

		let t0 = max( max( tMinHit.x, tMinHit.y ), tMinHit.z );
		let t1 = min( min( tMaxHit.x, tMaxHit.y ), tMaxHit.z );

		let dist = max( t0, 0.0 );
		return select( dist, - 1.0, t1 < dist );

	}
`;function ws(s){let{objects:t}=s.storage,{getTriangleIndices:e,getVertexPosition:n}=s.fns,r=Qi(1).toVar("bvh_rayScalarAnyHit");return s.getShapecastFn({name:"bvh_RaycastAnyHit",shapeStruct:Y,intersectsBoundsFn:C`
			fn rayIntersectsBoundsAnyHit( ray: ${Y}, bounds: ${ut} ) -> u32 {

				let dist = ${pn}( ray, bounds ) * ${r};
				return u32( dist >= 0.0 && ( ray.maxDist <= 0.0 || dist < ray.maxDist ) );

			}
		`,intersectRangeFn:C`
			fn intersectRangeAnyHit( ray: ${Y}, offset: u32, count: u32, indexOffset: u32, attributesOffset: u32 ) -> u32 {

				for ( var ti = offset; ti < offset + count; ti = ti + 1u ) {

					let indices = ${e}( ti, indexOffset );
					let a = ${n}( indices.x, attributesOffset );
					let b = ${n}( indices.y, attributesOffset );
					let c = ${n}( indices.z, attributesOffset );

					let triResult = ${un}( ray, a, b, c, 0.0 );
					if ( triResult.didHit && ( ray.maxDist <= 0.0 || triResult.dist * ${r} < ray.maxDist ) ) {

						return ${3}u;

					}

				}

				return ${0}u;

			}
		`,transformShapeFn:C`
			fn transformRayAnyHit( ray: ptr<function, ${Y}>, objectIndex: u32 ) -> bool {

				let toLocal = ${t}[ objectIndex ].inverseMatrixWorld;
				ray.origin = ( toLocal * vec4f( ray.origin, 1.0 ) ).xyz;
				ray.direction = ( toLocal * vec4f( ray.direction, 0.0 ) ).xyz;

				let len = length( ray.direction );
				ray.direction /= len;
				${r} = 1.0 / len;
				return true;

			}
		`,resetShapeFn:C`
			fn resetRayScalarAnyHit( objectIndex: u32 ) -> void {

				${r} = 1.0;

			}
		`})}import{float as Ji}from"three/tsl";function As(s){let{objects:t}=s.storage,{getTriangleIndices:e,getVertexPosition:n}=s.fns,r=Ji(1).toVar("bvh_rayScalar");return s.getShapecastFn({name:"bvh_RaycastFirstHit",shapeStruct:Y,resultStruct:Pt,boundsOrderFn:C`
			fn getBoundsOrder( ray: ${Y}, splitAxis: u32, node: ${Lt} ) -> bool {

				return ray.direction[ splitAxis ] >= 0.0;

			}
		`,intersectsBoundsFn:C`
			fn rayIntersectsBounds( ray: ${Y}, bounds: ${ut}, result: ptr<function, ${Pt}> ) -> u32 {

				let dist = ${pn}( ray, bounds ) * ${r};
				if ( dist < 0.0 ) {

					return 0u;

				} else if ( ray.maxDist > 0.0 && dist >= ray.maxDist ) {

					return 0u;

				} else if ( result.didHit && dist >= result.dist ) {

					return 0u;

				} else {

					return 1u;

				}

			}

		`,intersectRangeFn:C`
			fn intersectRange( ray: ${Y}, offset: u32, count: u32, indexOffset: u32, attributesOffset: u32, result: ptr<function, ${Pt}> ) -> bool {

				var didHit = false;
				for ( var ti = offset; ti < offset + count; ti = ti + 1u ) {

					let indices = ${e}( ti, indexOffset );
					let a = ${n}( indices.x, attributesOffset );
					let b = ${n}( indices.y, attributesOffset );
					let c = ${n}( indices.z, attributesOffset );

					var triResult = ${un}( ray, a, b, c, 0.0 );
					triResult.dist *= ${r};
					if ( triResult.didHit && ( ray.maxDist <= 0.0 || triResult.dist < ray.maxDist ) && ( ! result.didHit || triResult.dist < result.dist ) ) {

						result.didHit = true;
						result.dist = triResult.dist;
						result.normal = triResult.normal;
						result.side = triResult.side;
						result.barycoord = triResult.barycoord;
						result.indices = vec4u( indices, ti );

						didHit = true;

					}

				}

				return didHit;

			}
		`,transformShapeFn:C`
			fn transformRay( ray: ptr<function, ${Y}>, objectIndex: u32 ) -> bool {

				let toLocal = ${t}[ objectIndex ].inverseMatrixWorld;
				ray.origin = ( toLocal * vec4f( ray.origin, 1.0 ) ).xyz;
				ray.direction = ( toLocal * vec4f( ray.direction, 0.0 ) ).xyz;

				let len = length( ray.direction );
				ray.direction /= len;
				${r} = 1.0 / len;
				return true;

			}
		`,transformResultFn:C`
			fn transformResult( hit: ptr<function, ${Pt}>, objectIndex: u32 ) -> void {

				let toLocal = ${t}[ objectIndex ].inverseMatrixWorld;
				hit.normal = normalize( ( transpose( toLocal ) * vec4f( hit.normal, 0.0 ) ).xyz );
				hit.objectIndex = objectIndex;

			}
		`,resetShapeFn:C`
			fn resetRayScalar( objectIndex: u32 ) -> void {

				${r} = 1.0;

			}
		`})}function Bs(s){let{fns:t,structs:e}=s,n=e.attributes.membersLayout.map(({name:r})=>`result.${r} = a0.${r} * barycoord.x + a1.${r} * barycoord.y + a2.${r} * barycoord.z;`).join(`
`);return C`
		// fn
		fn bvh_sampleTrianglePoint( barycoord: vec3f, indices: vec3u, attributesOffset: u32 ) -> ${e.attributes} {

			var result: ${e.attributes};
			var a0 = ${t.getVertex}( indices.x, attributesOffset );
			var a1 = ${t.getVertex}( indices.y, attributesOffset );
			var a2 = ${t.getVertex}( indices.z, attributesOffset );
			${n}
			return result;

		}
	`}function Ss(s){let{storage:t}=s;return C`
		// fn
		fn bvh_getTriangleIndices( triIndex: u32, indexOffset: u32 ) -> vec3u {

			let base = indexOffset + triIndex * 3u;
			return vec3u(
				${t.geometry}[ base ],
				${t.geometry}[ base + 1u ],
				${t.geometry}[ base + 2u ],
			);

		}
	`}function _s(s,t){let{storage:e,structs:n}=s,r=t.members.map(({name:o,type:i,offset:c,size:a})=>{let l=c,f=c+1,p=c+2,u=c+3;return i==="oct16"?`
					{
						let word = ( *attributes )[ base + ${l}u ];
						let u = unpack2x16snorm( word ).x;
						let v = max( f32( bitcast<i32>( word << 1u ) >> 17u ) / 16383.0, - 1.0 );
						var n = vec3f( u, v, 1.0 - abs( u ) - abs( v ) );
						let t = max( - n.z, 0.0 );
						n.x += select( t, - t, n.x >= 0.0 );
						n.y += select( t, - t, n.y >= 0.0 );
						result.${o} = vec4f( normalize( n ), select( 1.0, - 1.0, ( word & 0x80000000u ) != 0u ) );
					}
				`:i==="2x16float"?`
					result.${o} = unpack2x16float( ( *attributes )[ base + ${l}u ] );
				`:i==="4x16float"?`
					result.${o} = vec4f(
						unpack2x16float( ( *attributes )[ base + ${l}u ] ),
						unpack2x16float( ( *attributes )[ base + ${f}u ] ),
					);
				`:a===1?`
					result.${o} = bitcast<f32>( ( *attributes )[ base + ${l}u ] );
				`:a===2?`
					result.${o} = bitcast<vec2f>( vec2u(
						( *attributes )[ base + ${l}u ],
						( *attributes )[ base + ${f}u ],
					) );
				`:a===3?`
					result.${o} = bitcast<vec3f>( vec3u(
						( *attributes )[ base + ${l}u ],
						( *attributes )[ base + ${f}u ],
						( *attributes )[ base + ${p}u ],
					) );
				`:`
					result.${o} = bitcast<vec4f>( vec4u(
						( *attributes )[ base + ${l}u ],
						( *attributes )[ base + ${f}u ],
						( *attributes )[ base + ${p}u ],
						( *attributes )[ base + ${u}u ],
					) );
				`}).join(`
`);return C`
		// fn
		fn bvh_getVertex( index: u32, attributesOffset: u32 ) -> ${n.attributes} {

			let attributes = &${e.geometry};
			let base = attributesOffset + index * ${t.stride}u;

			var result: ${n.attributes};
			${r}
			return result;

		}
	`}function Ps(s,t){let{storage:e}=s,{offset:n}=t.members.find(r=>r.name==="position");return C`
		// fn
		fn bvh_getVertexPosition( index: u32, attributesOffset: u32 ) -> vec3f {

			let base = attributesOffset + index * ${t.stride}u;
			return bitcast<vec3f>( vec3u(
				${e.geometry}[ base + ${n}u ],
				${e.geometry}[ base + ${n+1}u ],
				${e.geometry}[ base + ${n+2}u ],
			) );

		}
	`}import{mat4 as to}from"three/tsl";function Is(s){let{objects:t}=s.storage,{getTriangleIndices:e,getVertexPosition:n}=s.fns,r=to().toVar("bvh_toWorldMat");return s.getShapecastFn({name:"bvh_ClosestPointToPoint",shapeStruct:"vec3f",resultStruct:Be,boundsOrderFn:C`
			fn cppBoundsOrder( shape: vec3f, splitAxis: u32, node: ${Lt} ) -> bool {

				let toWorld = ${r};
				let absX = abs( toWorld[ 0 ].xyz );
				let absY = abs( toWorld[ 1 ].xyz );
				let absZ = abs( toWorld[ 2 ].xyz );

				// squared distance from the point to each child's bounds in world space
				let lMin = vec3f( node.leftBounds.min[ 0 ], node.leftBounds.min[ 1 ], node.leftBounds.min[ 2 ] );
				let lMax = vec3f( node.leftBounds.max[ 0 ], node.leftBounds.max[ 1 ], node.leftBounds.max[ 2 ] );
				let lHalf = ( lMax - lMin ) * 0.5;
				let lCenter = ( toWorld * vec4f( ( lMin + lMax ) * 0.5, 1.0 ) ).xyz;
				let lExtent = absX * lHalf.x + absY * lHalf.y + absZ * lHalf.z;
				let lDelta = shape - clamp( shape, lCenter - lExtent, lCenter + lExtent );

				let rMin = vec3f( node.rightBounds.min[ 0 ], node.rightBounds.min[ 1 ], node.rightBounds.min[ 2 ] );
				let rMax = vec3f( node.rightBounds.max[ 0 ], node.rightBounds.max[ 1 ], node.rightBounds.max[ 2 ] );
				let rHalf = ( rMax - rMin ) * 0.5;
				let rCenter = ( toWorld * vec4f( ( rMin + rMax ) * 0.5, 1.0 ) ).xyz;
				let rExtent = absX * rHalf.x + absY * rHalf.y + absZ * rHalf.z;
				let rDelta = shape - clamp( shape, rCenter - rExtent, rCenter + rExtent );

				// the nearer child is traversed first
				return dot( lDelta, lDelta ) <= dot( rDelta, rDelta );

			}
		`,intersectsBoundsFn:C`
			fn cppIntersectsBounds( shape: vec3f, bounds: ${ut}, result: ptr<function, ${Be}> ) -> u32 {

				// return 1u;
				// we need to check this no matter what if the result has not been found yet
				if ( ! result.found ) {

					return 1u;

				}

				let toWorld = ${r};

				// transform to world space
				let bMin = vec3f( bounds.min[ 0 ], bounds.min[ 1 ], bounds.min[ 2 ] );
				let bMax = vec3f( bounds.max[ 0 ], bounds.max[ 1 ], bounds.max[ 2 ] );
				let center = ( bMin + bMax ) * 0.5;
				let halfExtent = ( bMax - bMin ) * 0.5;
				let worldCenter = ( toWorld * vec4f( center, 1.0 ) ).xyz;
				let worldHalfExtent =
					abs( toWorld[ 0 ].xyz ) * halfExtent.x +
				    abs( toWorld[ 1 ].xyz ) * halfExtent.y +
				    abs( toWorld[ 2 ].xyz ) * halfExtent.z;
				let worldMin = worldCenter - worldHalfExtent;
				let worldMax = worldCenter + worldHalfExtent;

				// intersect if the distance to the bounds is not bigger than the already found
				let d = shape - clamp( shape, worldMin, worldMax );
				return select( 0u, 1u, dot( d, d ) < result.distanceSq );

			}
		`,intersectRangeFn:C`
			fn cppIntersectsRange( shape: vec3f, offset: u32, count: u32, indexOffset: u32, attributesOffset: u32, result: ptr<function, ${Be}> ) -> bool {

				var didHit = false;
				let toWorld = ${r};

				for ( var i = offset; i < offset + count; i ++ ) {

					// transform the triangle to world space
					let indices = ${e}( i, indexOffset );
					let a = ( toWorld * vec4f( ${n}( indices.x, attributesOffset ), 1.0 ) ).xyz;
					let b = ( toWorld * vec4f( ${n}( indices.y, attributesOffset ), 1.0 ) ).xyz;
					let c = ( toWorld * vec4f( ${n}( indices.z, attributesOffset ), 1.0 ) ).xyz;

					let barycoord = ${vs}( shape, a, b, c );
					let closestPoint = barycoord.x * a + barycoord.y * b + barycoord.z * c;
					let delta = shape - closestPoint;
					let distSq = dot( delta, delta );

					// copy the content over
					if ( ! result.found || distSq < result.distanceSq ) {

						let normal = normalize( cross( a - b, b - c ) );

						result.closestPoint = closestPoint;
						result.barycoord = barycoord;
						result.distanceSq = distSq;
						result.faceNormal = normal;
						result.side = sign( dot( normal, delta ) );
						result.faceIndices = vec4u( indices, i );
						result.found = true;
						didHit = true;

					}

				}

				return didHit;

			}
		`,resetShapeFn:C`
				fn cppResetShape( objectIndex: u32 ) -> void {

					// node bounds are transformed by "toWorld" during the bounds tests. Only the
					// object-local BLAS bounds need the object's world matrix - the top-level bounds
					// are already in world space - so restore identity before top-level traversal resumes.
					${r} = mat4x4f(
						1.0, 0.0, 0.0, 0.0,
						0.0, 1.0, 0.0, 0.0,
						0.0, 0.0, 1.0, 0.0,
						0.0, 0.0, 0.0, 1.0
					);

				}
			`,transformShapeFn:C`
			fn cppTransformShape( shape: ptr<function, vec3f>, objectIndex: u32 ) -> bool {

				${r} = ${t}[ objectIndex ].matrixWorld;
				return true;

			}
		`,transformResultFn:C`
			fn cppTransformResult( result: ptr<function, ${Be}>, objectIndex: u32 ) -> void {

				result.objectIndex = objectIndex;

			}
		`})}import{Matrix4 as Xn,Box3 as no}from"three";function dn(s,t){if(s.isInstancedMesh)for(let e=0,n=s.count;e<n;e++)t(e);else if(s.isBatchedMesh){let{instanceCount:e,maxInstanceCount:n}=s,r=0;for(let o=0;o<n&&r<e;o++)eo(s,o)&&(t(o),r++)}else t(0)}function eo(s,t){try{return s.getVisibleAt(t),!0}catch{return!1}}var Ie=24,kn=(1<<Ie)-1,Rs=31-Ie,ro=(1<<Rs)-1,Wn=new Xn,qn=new no,Pe=new Xn,mn=class extends ne{constructor(t,e){super(),e={getBVH:(i,c)=>{throw new Error("ClusteredBVH: getBVH callback must be provided ")},shouldCluster:i=>i.isSkinnedMesh||i.isInstancedMesh||i.isBatchedMesh,primitiveLimit:64,matrixWorld:Array.isArray(t)?new Xn:t.matrixWorld,includeInstances:!0,_strictLeafSize:1,...e};let n=Array.from(Ns(t)),r=Math.ceil(Math.log2(n.length)),o=(1<<r)-1;this.objects=n,this.getBVH=e.getBVH,this.shouldCluster=e.shouldCluster,this.includeInstances=e.includeInstances,this.primitiveLimit=e.primitiveLimit,this.matrixWorld=e.matrixWorld,this.bvhMap=new WeakMap,this.idBits=r,this.idMask=o,this.primitiveBufferStride=2,this.init(e)}init(t){let e=0,{objects:n,bvhMap:r,matrixWorld:o,includeInstances:i}=this;Wn.copy(o).invert(),n.forEach(c=>{let a=[],l=f=>{let p=this.getBVH(c,f);a[f]=p,p&&(e+=this.shouldCluster(c)?p._roots.length:this._countRelevantLeafNodes(p))};i?dn(c,l):l(0),r.set(c,a)}),this.primitiveBuffer=new Uint32Array(e*2),this._fillPrimitiveBuffer(this.primitiveBuffer),super.init(t)}getRootRanges(){return[{offset:0,count:this.primitiveBuffer.length/this.primitiveBufferStride}]}refit(...t){Wn.copy(this.matrixWorld).invert(),super.refit(...t)}writePrimitiveBounds(t,e,n){let{primitiveBuffer:r,bvhMap:o,objects:i}=this,c=r[2*t+0],a=r[2*t+1],l=i[this.getObjectId(c)],f=this.getInstanceId(c),p=o.get(l)[f],u=this.getBVHRootIndex(a),d=this.getBVHNodeIndex(a);l.isInstancedMesh||l.isBatchedMesh?(l.getMatrixAt(f,Pe),Pe.premultiply(l.matrixWorld)):Pe.copy(l.matrixWorld),Pe.premultiply(Wn),z(d,new Float32Array(p._roots[u]),qn),qn.applyMatrix4(Pe);let{min:x,max:T}=qn;e[n+0]=x.x,e[n+1]=x.y,e[n+2]=x.z,e[n+3]=T.x,e[n+4]=T.y,e[n+5]=T.z}getInstanceId(t){let{idMask:e,idBits:n}=this;return(t&~e)>>>n}getObjectId(t){let{idMask:e}=this;return t&e}getBVHRootIndex(t){return t>>>Ie}getBVHNodeIndex(t){return(t&kn)*8}_fillPrimitiveBuffer(t){let{objects:e,bvhMap:n,idBits:r,primitiveLimit:o}=this,i=0,c=(a,l,f,p)=>{if(p>kn)throw new Error(`ClusteredBVH: cluster node index ${p} exceeds the ${Ie}-bit packing limit and cannot be represented.`);if(f>ro)throw new Error(`ClusteredBVH: bvh root index ${f} exceeds the ${Rs}-bit packing limit and cannot be represented.`);t[2*i+0]=a<<r|l,t[2*i+1]=f<<Ie|p&kn,i++};e.forEach((a,l)=>{n.get(a).forEach((f,p)=>{if(f)if(this.shouldCluster(a))for(let u=0,d=f._roots.length;u<d;u++)c(p,l,u,0);else Es(f,o,(u,d)=>{c(p,l,u,d/8)})})})}_countRelevantLeafNodes(t){let{primitiveLimit:e}=this,n=0;return Es(t,e,(r,o,i,c)=>{n++,c&&i>=e&&console.warn(`ClusteredBVH: a leaf node with ${i} primitives exceeds the cluster primitive limit of ${e} and cannot be subdivided further.`)}),n}};function Es(s,t,e){let n=s._roots.length;for(let r=0;r<n;r++)ft.setBVH(s,r),ft.traverseBuffer((o,i,c)=>{let a=ft.getRangeStart(c),f=ft.getRangeEnd(c)-a;return f<t||i?(e(r,c,f,i),!0):!1});ft.reset()}function Ns(s,t=new Set){return Array.isArray(s)?s.forEach(e=>Ns(e,t)):s.traverse(e=>{e.isMesh&&t.add(e)}),t}var Ct=new Cs,hn=new Cs,Os={start:0,count:0,vertexStart:0,vertexCount:0};function oo(s){let t=s;for(;t;){if(t.visible===!1)return!1;t=t.parent}return!0}function Fs(s){return s._roots.reduce((t,e)=>t+e.byteLength/32,0)}function Ds(s,t){return`${s}_${t}`}function Ls(s){if(s.isObject3D)return s;if(s.isBufferGeometry)return new Ms(s);if(s instanceof _t){let t=new Ms(s.geometry);return t.boundsTree=s,t}else throw new Error("BVHComputeData: Objects must be Object3D, BufferGeometry, or GeometryBVH instances.")}var Vs=class{constructor(t,e={}){let{attributes:n={position:"vec4f"},autogenerateBvh:r=!0}=e;Array.isArray(t)||(t=[t]),t=t.map(Ls),this._bvhCache=new Map,this.autogenerateBvh=r,this.attributes=n,this.objects=t,this.bvh=null,this.attributeLayout=null,this.storage=new Ee,this.structs=new Ee({objectRecord:ss}),this.fns=new Ee({sampleTrianglePoint:null,getTriangleIndices:null,getVertex:null,getVertexPosition:null},rs),this._packedObjects=[],this._updateId=0,this.fns.getTriangleIndices=Ss(this),this.fns.raycastFirstHit=As(this),this.fns.raycastAnyHit=ws(this),this.fns.closestPointToPoint=Is(this)}getRootObject(){let{objects:t}=this;if(t.isObject3D)return t;Array.isArray(t)||(t=[t]),t=t.map(Ls);let e=new so;return e.children=t,e}getShapecastFn(t){return Ts(this,t)}async update(){let t=++this._updateId,e=[];if(this.getRootObject().traverse(M=>{M.isMesh&&dn(M,X=>{e.push(this.getBVH(M,X,Os))})}),await Promise.all(e),t!==this._updateId)return;let n=this.getRootObject(),r=0;n.traverse(M=>{M.isMesh&&r++}),this.bvh=new mn(n,{strategy:2,getBVH:(M,X)=>this._getBVHSync(M,X,Os),primitiveLimit:r<3?1/0:64}),this.dispose();let{attributes:o,structs:i,bvh:c}=this,a=[],l=[],f=new Map,p=Fs(c)*an,u=0,d=0,x=[],T=0,b=this._getTransformMap(c),{primitiveBuffer:v,primitiveBufferStride:m}=c;for(let M=0,X=v.length;M<X;M+=m){let G=v[M],J=v[M+1],Ht=c.objects[c.getObjectId(G)],Zn=c.getInstanceId(G),dt={start:0,count:0,vertexStart:0,vertexCount:0},It=this._getBVHSync(Ht,Zn,dt);if(!It)throw new Error("BVHComputeData: BVH not found.");let mt=a.find(gt=>gt.bvh===It);mt||(mt={index:a.length,bvh:It,range:dt,indexOffset:0,attributesOffset:0},u+=mt.range.count,d+=mt.range.vertexCount,a.push(mt));let Et=c.getBVHRootIndex(J),$t=c.getBVHNodeIndex(J)/8,Re=`${mt.index}_${Et}_${$t}`,Rt=f.get(Re);if(Rt===void 0){let gt=fs(It._roots[Et],$t);Rt={data:mt,root:Et,node:$t,size:gt,base:0},f.set(Re,Rt),l.push(Rt),p+=gt*an,T=Math.max(T,zn(It._roots[Et],$t))}x.push({objectIndex:b.get(Ds(G,Et)).objectIndex,subtree:Rt})}if(zn(c._roots[0])+T-1>_e.value)throw new Error("BVHComputeData: BVH depth overruns the compute stack depth.");let g=Math.max(b.size,2),_=hs(o);this.attributeLayout=_;let S=new io(Object.fromEntries(_.members.map(M=>[M.name,M.structType])),"bvh_GeometryStruct"),A=d*_.stride,P=new Uint32Array(Math.max(u+A,2)),w=new ArrayBuffer(p),I=0;a.forEach(M=>{let{bvh:X,range:G}=M,J=G.vertexCount*_.stride;M.indexOffset=I,M.attributesOffset=I+G.count;let Ht=new Float32Array(P.buffer,M.attributesOffset*4,J);ms(X,G,0,M.indexOffset,P),ys(X,G,0,Ht,_,this),I+=G.count+J});let B=Fs(c);l.forEach(M=>{let{bvh:X,range:G}=M.data,J=X.indirect?0:-G.start/3;M.base=B,ds(X._roots[M.root],M.node,M.size,J,B,w),B+=M.size}),x.forEach(M=>M.nodeOffset=M.subtree.base),$n(c,x,0,w);let E=new ArrayBuffer(i.objectRecord.getLength()*g*4),R=Yn(new Gn(new Uint32Array(w),1),Lt).toReadOnly().setName("bvh_nodes"),N=new Gn(new Uint32Array(E),1),D=Yn(N,i.objectRecord).toReadOnly().setName("bvh_objects"),ot=Yn(new Gn(P,1),"uint").toReadOnly().setName("bvh_geometry");this.storage.objects=D,this.storage.nodes=R,this.storage.geometry=ot,this.structs.attributes=S;let pt=[];b.forEach(({object:M,instanceId:X,group:G,objectIndex:J})=>{pt[J]={object:M,instanceId:X,group:G,data:null,primitiveRange:null}}),x.forEach(M=>{pt[M.objectIndex].data=M.subtree.data}),this._packedObjects=pt,hn.copy(c.matrixWorld).invert(),b.forEach(M=>{this.writeObjectRecord(M,hn,M.objectIndex,E)}),this.fns.getVertex=_s(this,_),this.fns.getVertexPosition=Ps(this,_),this.fns.sampleTrianglePoint=Bs(this),this._bvhCache.clear()}updateTransforms(){let{bvh:t,storage:e}=this;t.refit();let n=e.nodes.proxyNode.value;$n(t,null,0,n.array.buffer),n.needsUpdate=!0;let r=e.objects.proxyNode.value,o=r.array.buffer;hn.copy(t.matrixWorld).invert(),this._getTransformMap(t).forEach(i=>{this.writeObjectRecord(i,hn,i.objectIndex,o)}),r.needsUpdate=!0}writeObjectRecord(t,e,n,r){let{structs:o}=this,i=new Float32Array(r),c=new Uint32Array(r),{object:a,instanceId:l}=t;a.isInstancedMesh||a.isBatchedMesh?(a.getMatrixAt(l,Ct),Ct.premultiply(a.matrixWorld)):Ct.copy(a.matrixWorld),Ct.premultiply(e),Ct.toArray(i,n*o.objectRecord.getLength()),Ct.invert(),Ct.toArray(i,n*o.objectRecord.getLength()+16);let f=oo(a);a.isBatchedMesh&&(f=f&&a.getVisibleAt(l)),c[n*o.objectRecord.getLength()+32]=f?1:0;let{indexOffset:p,attributesOffset:u}=this._packedObjects[n].data;c[n*o.objectRecord.getLength()+33]=p,c[n*o.objectRecord.getLength()+34]=u}getBVH(t,e,n){let{autogenerateBvh:r,_bvhCache:o}=this,i=null;if(t.boundsTree||t.isSkinnedMesh||t.isMesh&&t.morphTargetInfluences){let c=t.geometry;if(n.start=0,n.count=c.index?c.index.count:c.attributes.position.count,n.vertexStart=0,n.vertexCount=c.attributes.position.count,i=t.boundsTree||null,i===null&&r){let a=t.uuid;i=o.get(a)||new rn(t,{strategy:2}),o.set(a,i)}}else if(t.isBatchedMesh){let c=t.getGeometryIdAt(e),a=t.getGeometryRangeAt(c);if(Object.assign(n,a),i=t.boundsTrees?.[c]||null,i===null&&r){let l=`batched_${t.geometry.uuid}_${a.start}_${a.count}`;i=o.get(l)||new be(t.geometry,{strategy:2,range:{...n}}),o.set(l,i)}}else{let c=t.geometry;if(n.start=0,n.count=c.index?c.index.count:c.attributes.position.count,n.vertexStart=0,n.vertexCount=c.attributes.position.count,i=t.geometry.boundsTree||null,i===null&&r){let a=c.uuid;i=o.get(a)||new be(c,{strategy:2}),o.set(a,i)}}return i}getObjectInfo(t,e=0,n=0){let r=this._packedObjects.findIndex(o=>o.object===t&&o.instanceId===e&&o.group===n);return r===-1?null:this._getObjectInfoAt(r)}getAllObjectInfo(){return this._packedObjects.map((t,e)=>this._getObjectInfoAt(e))}_getObjectInfoAt(t){let e=this._packedObjects[t],{object:n,instanceId:r,group:o}=e,{bvh:i,range:c,indexOffset:a,attributesOffset:l}=e.data;e.primitiveRange===null&&(e.primitiveRange=us(i._roots[o]));let f=i.indirect?0:-c.start/3;return{object:n,instanceId:r,group:o,objectIndex:t,indexOffset:a,attributesOffset:l,primitiveOffset:e.primitiveRange.offset+f,primitiveCount:e.primitiveRange.count}}getDefaultAttributeValue(t,e){switch(t){case"position":case"color":e.set(1,1,1,1);break;default:e.set(0,0,0,0)}return e}dispose(){this._updateId++;let{storage:t}=this;for(let e in t)t[e].value?.dispose()}_getBVHSync(t,e,n){let r=this.getBVH(t,e,n);if(r instanceof Promise)throw new Error('BVHComputeData: "getBVH" returned a promise after it was awaited.');return r}_getTransformMap(t){let{primitiveBuffer:e,primitiveBufferStride:n}=t,r=new Map;for(let o=0,i=e.length;o<i;o+=n){let c=e[o],a=t.getBVHRootIndex(e[o+1]),l=Ds(c,a);if(r.has(l))continue;let f=r.size,p=t.objects[t.getObjectId(c)],u=t.getInstanceId(c);r.set(l,{object:p,instanceId:u,compositeId:c,group:a,objectIndex:f})}return r}},Ee=class{constructor(t={},e=ns){let n={};return new Proxy({...t},{get(r,o){return n[o]||(n[o]=e(o,r)),n[o]},set(r,o,i){return r[o]=i,!0}})}};export{Vs as BVHComputeData,_e as BVH_STACK_DEPTH,on as ContextNodeProxy,Ae as NodeProxy,fn as WGSLTagCodeNode,ln as WGSLTagFnNode,ut as bvhNodeBoundsStruct,Lt as bvhNodeStruct,vs as closestPointToTriangle,pl as contextProxy,dl as contextProxyFn,wl as glslTagCode,vl as glslTagFn,un as intersectRayTriangle,Nl as ndcToCameraRay,ss as objectRecordStruct,Be as pointQueryResultStruct,ns as proxy,rs as proxyFn,Pt as rayIntersectionResultStruct,Y as rayStruct,Vt as wgslTagCode,C as wgslTagFn};
