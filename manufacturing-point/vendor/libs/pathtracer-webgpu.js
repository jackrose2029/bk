var kc=Object.defineProperty;var Bc=(l,e)=>{for(var t in e)kc(l,t,{get:e[t],enumerable:!0})};import{Box3 as Zs,DataTexture as $c,RGBAFormat as og,EventDispatcher as ng,LinearFilter as Nt,RepeatWrapping as lg,ClampToEdgeWrapping as cg,MathUtils as ug,Vector2 as Js,Vector3 as dg,Scene as hg,PerspectiveCamera as fg,Color as mg,NoToneMapping as Qs,HalfFloatType as Ys,Timer as pg,MeshBasicNodeMaterial as gg,Matrix3 as xg,Matrix4 as Oe,WebGPUCoordinateSystem as vg,RenderTarget as yg,NormalBlending as bg,NoBlending as Sg}from"three/webgpu";import{uv as Tg,uniform as xe,varying as wg}from"three/tsl";import{MeshBVH as Ig,SAH as $g}from"three-mesh-bvh";import{ndcToCameraRay as Dg,rayStruct as _g,wgslTagFn as Rg}from"three-mesh-bvh/webgpu";import{FullScreenQuad as mr}from"three/examples/jsm/postprocessing/Pass.js";import{MeshBasicNodeMaterial as qc,NoToneMapping as jc}from"three/webgpu";import{uv as Kc,varying as Qc,texture as ho,vec4 as fo,toneMapping as Xc,uniform as At,wgslFn as Di,Fn as Yc,materialOpacity as Zc}from"three/tsl";import{wgslTagFn as po}from"three-mesh-bvh/webgpu";import{ColorManagement as Vc,FloatType as Uc,HalfFloatType as zg,RGBAFormat as Vg}from"three";import{RedFormat as Wc,RedIntegerFormat as lo,StorageArrayTexture as co,StorageTexture as Gc,UnsignedIntType as uo}from"three/webgpu";import{wgslTagFn as yr}from"three-mesh-bvh/webgpu";import{wgsl as Oc}from"three/tsl";import{StructTypeNode as G}from"three/webgpu";var b=Oc(`

	const PI: f32 = 3.141592653589793;
	const EPSILON: f32 = 1e-5;
	const ONE_MINUS_EPSILON: f32 = 0.99999994; // the largest f32 below 1
	const MIN_ROUGHNESS: f32 = 1e-3;
	const MIN_INCIDENT_COS: f32 = 1e-3;

`),_=new G({color:"vec3f",isTransmissive:"bool",direction:"vec3f",pdf:"float"},"ScatterRecord"),et=new G({extinction:"vec3f",fogVolume:"bool",multiscatterColor:"vec3f",scatterStrength:"float",scatterAnisotropy:"float",volume:"bool"},"MaterialMedium"),yi=new G({reflectance:"vec3f",transmittance:"vec3f",reflectProbability:"float"},"TransmissionFresnel"),oo=new G({color:"vec3",map:"int",metalness:"float",metalnessMap:"int",roughness:"float",roughnessMap:"int",ior:"float",transmission:"float",transmissionMap:"int",emissiveIntensity:"float",emissive:"vec3",emissiveMap:"int",normalMap:"int",normalScale:"vec2",clearcoat:"float",clearcoatMap:"int",clearcoatNormalMap:"int",clearcoatNormalScale:"vec2",clearcoatRoughness:"float",clearcoatRoughnessMap:"int",iridescenceMap:"int",iridescenceThicknessMap:"int",iridescence:"float",iridescenceIor:"float",iridescenceThicknessMinimum:"float",iridescenceThicknessMaximum:"float",diffuseRoughness:"float",dispersion:"float",specularColor:"vec3",specularColorMap:"int",specularIntensity:"float",specularIntensityMap:"int",thinWall:"int",attenuationColor:"vec3",attenuationDistance:"float",alphaMap:"int",opacity:"float",alphaTest:"float",side:"float",matte:"int",sheen:"float",sheenColor:"vec3",sheenColorMap:"int",sheenRoughness:"float",sheenRoughnessMap:"int",vertexColors:"int",flatShading:"int",transparent:"int",fogVolume:"int",anisotropy:"float",anisotropyRotation:"float",anisotropyMap:"int",bumpMap:"int",bumpScale:"float",mapTransform:"mat3",metalnessMapTransform:"mat3",roughnessMapTransform:"mat3",transmissionMapTransform:"mat3",emissiveMapTransform:"mat3",normalMapTransform:"mat3",clearcoatMapTransform:"mat3",clearcoatNormalMapTransform:"mat3",clearcoatRoughnessMapTransform:"mat3",sheenColorMapTransform:"mat3",sheenRoughnessMapTransform:"mat3",iridescenceMapTransform:"mat3",iridescenceThicknessMapTransform:"mat3",specularColorMapTransform:"mat3",specularIntensityMapTransform:"mat3",alphaMapTransform:"mat3",anisotropyMapTransform:"mat3",bumpMapTransform:"mat3",multiscatterColor:"vec3",scatterStrength:"float",scatterAnisotropy:"float",graphIndex:"int"},"Material"),R=new G({barycoord:"vec3f",objectIndex:"int",normal:"vec3f",side:"float",indices:"vec3u",dist:"float",bounce:"uint"},"HitRecord"),Q=new G({volumeParticle:"bool",faceNormal:"vec3f",frontFace:"bool",normal:"vec3f",normalBasis:"mat3x3f",normalInvBasis:"mat3x3f",eta:"f32",f0:"f32",roughness:"f32",diffuseRoughness:"f32",metalness:"f32",anisotropy:"f32",anisotropyVector:"vec2f",color:"vec3f",emission:"vec3f",opacity:"f32",matte:"bool",ior:"f32",transmission:"f32",thinWall:"bool",dispersion:"f32",clearcoatNormal:"vec3f",clearcoatBasis:"mat3x3f",clearcoatInvBasis:"mat3x3f",clearcoat:"f32",clearcoatRoughness:"f32",sheen:"f32",sheenColor:"vec3f",sheenRoughness:"f32",iridescence:"f32",iridescenceIor:"f32",iridescenceThickness:"f32",specularColor:"vec3f",specularIntensity:"f32"},"SurfaceRecord"),bi=new G({color:"vec3f",direction:"vec3f",pdf:"float"},"EnvironmentSample"),be=new G({position:"vec3f",lightType:"int",color:"vec3f",intensity:"float",u:"vec3f",visibleToCameraRays:"int",v:"vec3f",area:"float",radius:"float",decay:"float",distance:"float",coneCos:"float",penumbraCos:"float",iesProfile:"int"},"Light"),N=new G({dist:"float",direction:"vec3f",pdf:"float",emission:"vec3f",lightType:"int"},"LightRecord"),tt=new G({boundsMin:"vec3f",power:"float",boundsMax:"vec3f",isLeaf:"bool",firstChildIndex:"uint",secondChildIndex:"uint",emissiveTriangleIndex:"uint"},"LightTreeNode"),Si=new G({objectIndex:"uint",triangleIndex:"uint",leafNodeIndex:"uint",area:"float"},"EmissiveTriangle"),Ti=new G({diffuse:"float",specular:"float",transmission:"float",clearcoat:"float"},"LobeWeights"),wi=new G({V:"vec3f",L:"vec3f",H:"vec3f",VdotH:"float"},"BxDFContext");var O=3,Hc=.02,zc=.98,no=yr`

	fn isAuxSurface( surface: SurfaceRecord, scatterRec: ${_} ) -> bool {

		let isMirror = surface.roughness <= ${Hc} && surface.metalness >= ${zc};
		return ! scatterRec.isTransmissive && ! isMirror;

	}

`,Ii=yr`

	fn unpackAuxAlbedo( packed: vec3u ) -> vec3f {

		return vec3f( unpack2x16float( packed.x ), unpack2x16float( packed.y ).x );

	}

`,$i=yr`

	fn unpackAuxNormal( packed: vec3u ) -> vec3f {

		return vec3f( unpack2x16float( packed.z ), unpack2x16float( packed.y ).y );

	}

`,br=yr`

	fn blendAux( packed: vec3u, albedo: vec3f, normal: vec3f, weight: f32 ) -> vec3u {

		let meanAlbedo = mix( ${Ii}( packed ), albedo, weight );
		let meanNormal = mix( ${$i}( packed ), normal * 0.5 + 0.5, weight );
		return vec3u(
			pack2x16float( meanAlbedo.rg ),
			pack2x16float( vec2f( meanAlbedo.b, meanNormal.z ) ),
			pack2x16float( meanNormal.xy ),
		);

	}

`;function ee(l=""){let e=new co(1,1,4);return e.format=Wc,e.type=Uc,e.colorSpace=Vc.workingColorSpace,e.name=l,e.generateMipmaps=!1,e}function X(l=""){let e=new Gc(1,1);return e.format=lo,e.type=uo,e.name=l,e.generateMipmaps=!1,e}function Se(l=""){let e=new co(1,1,O);return e.format=lo,e.type=uo,e.name=l,e.generateMipmaps=!1,e}var Jc=Di(`
	fn loadArrayTexel( tex: texture_2d_array<f32>, pixel: vec2u ) -> vec4f {

		return vec4f(
			textureLoad( tex, pixel, 0, 0 ).r,
			textureLoad( tex, pixel, 1, 0 ).r,
			textureLoad( tex, pixel, 2, 0 ).r,
			textureLoad( tex, pixel, 3, 0 ).r,
		);

	}
`),eu=Di(`
	fn loadTexel( tex: texture_2d<f32>, pixel: vec2u ) -> vec4f {

		return textureLoad( tex, pixel, 0 );

	}
`);function go(l,e,t){return po`
		fn ${l}( tex: ${e}, coord: vec2f, nearest: u32 ) -> vec4f {

			// Manual bilinear filtering using textureLoad to support filterable float32 textures
			// on all devices
			let size = vec2f( textureDimensions( tex ) );

			// the path tracer stores its color rows top down
			let texelCoord = vec2f( coord.x, 1.0 - coord.y ) * size;
			if ( nearest != 0u ) {

				return ${t}( tex, vec2u( clamp( vec2i( floor( texelCoord ) ), vec2i( 0 ), vec2i( size ) - 1 ) ) );

			}

			let pxCoord = texelCoord - 0.5;
			let px = vec2i( floor( pxCoord ) );
			let fr = fract( pxCoord );

			// get the four sibling samples
			let s00 = ${t}( tex, vec2u( clamp( px,                 vec2i( 0 ), vec2i( size ) - 1 ) ) );
			let s10 = ${t}( tex, vec2u( clamp( px + vec2i( 1, 0 ), vec2i( 0 ), vec2i( size ) - 1 ) ) );
			let s01 = ${t}( tex, vec2u( clamp( px + vec2i( 0, 1 ), vec2i( 0 ), vec2i( size ) - 1 ) ) );
			let s11 = ${t}( tex, vec2u( clamp( px + vec2i( 1, 1 ), vec2i( 0 ), vec2i( size ) - 1 ) ) );

			// interpolate on the x axis
			let y0 = mix( s00, s10, fr.x );
			let y1 = mix( s01, s11, fr.x );

			// then y
			return mix( y0, y1, fr.y );

		}
	`}var mo=go("sampleArrayTexel","texture_2d_array<f32>",Jc),tu=go("sampleTexel","texture_2d<f32>",eu),ru=Di(`
	fn clampColor( color: vec4f, maxValue: f32, clampNegative: u32 ) -> vec4f {

		var result = color;
		if ( maxValue > 0.0 ) {

			result = min( result, vec4f( maxValue ) );

		}

		if ( clampNegative != 0u ) {

			result = max( result, vec4f( 0.0 ) );

		}

		return result;

	}
`),Sr=class extends qc{get texture(){return this._texNode.value}set texture(e){!!e.isArrayTexture!=!!this.texture.isArrayTexture&&(this.needsUpdate=!0),this._texNode.value=e}get fromTexture(){return this._fromTexNode.value}set fromTexture(e){this._fromTexNode.value=e}get toneMapping(){return this._toneMapping.toneMapping}set toneMapping(e){this._toneMapping.setToneMapping(e)}get transition(){return this._transitionUniform.value}set transition(e){this._transitionUniform.value=e}get nearest(){return this._nearestUniform.value===1}set nearest(e){this._nearestUniform.value=e?1:0}get showPreview(){return this._showPreviewUniform.value===1}set showPreview(e){this._showPreviewUniform.value=e?1:0}get blending(){return this._blending}set blending(e){this._blending!==e&&(this._blending=e,this.needsUpdate=!0)}get maxValue(){return this._maxValueUniform.value}set maxValue(e){this._maxValueUniform.value=e}get clampNegative(){return this._clampNegativeUniform.value===1}set clampNegative(e){this._clampNegativeUniform.value=e?1:0}get exposure(){return this._toneMapping.exposureNode.value}set exposure(e){this._toneMapping.exposureNode.value=e}customProgramCacheKey(){return super.customProgramCacheKey()+(this.texture.isArrayTexture?"-output":"-rgba")}constructor(e){super();let t=ho(ee());this._texNode=t;let r=ho(ee());this._fromTexNode=r;let a=Qc(Kc()),i=At(1);this._transitionUniform=i;let o=At(0,"uint");this._nearestUniform=o;let n=At(0,"uint");this._showPreviewUniform=n;let s=At(0);this._maxValueUniform=s;let u=At(0,"uint");this._clampNegativeUniform=u;let c=Yc(()=>this.texture.isArrayTexture?mo(t,a,o):tu(t,a,o)),d=po`
			fn fade( color: vec4f, uv: vec2f ) -> vec4f {

				if ( ${n} == 0u ) {

					return color;

				}

				let preview = ${mo}( ${r}, uv, ${o} );
				let colorAlpha = color.a * ${i};
				return vec4f( mix( preview.rgb, color.rgb, colorAlpha ), mix( preview.a, 1.0, colorAlpha ) );

			}
		`,h=Xc(jc,1,d(c(),a));this._toneMapping=h,this.transparent=!0,this.colorNode=ru(fo(h.rgb,h.a),s,u),this.outputNode=fo(this.colorNode.rgb,this.colorNode.a.mul(Zc)),this.setValues(e)}};import{Matrix4 as xo,StructTypeNode as au}from"three/webgpu";import{uniform as rt,uint as iu,float as vo}from"three/tsl";import{wgslTagFn as Ue,ndcToCameraRay as su,rayStruct as Et,bvhNodeBoundsStruct as ou,bvhNodeStruct as nu,intersectRayTriangle as lu}from"three-mesh-bvh/webgpu";var _i=Ue`
	fn debugHeatColor( t: f32 ) -> vec3f {

		let r = clamp( 1.5 - abs( 4.0 * t - 3.0 ), 0.0, 1.0 );
		let g = clamp( 1.5 - abs( 4.0 * t - 2.0 ), 0.0, 1.0 );
		let b = clamp( 1.5 - abs( 4.0 * t - 1.0 ), 0.0, 1.0 );
		return vec3f( r, g, b );

	}
`,Tr=new au({tlasCount:"uint",blasCount:"uint",didHit:"bool",dist:"float"},"DebugBoundsResult");function yo(l,e){let{objects:t}=l.storage,{getTriangleIndices:r,getVertexPosition:a}=l.fns,{materials:i}=e.storage,o=rt(new xo),n=rt(new xo),s=rt(1),u=rt(1),c=rt(0),d=rt(64),h=iu(0).toVar("bvh_debugBoundsLevel"),f=vo(1).toVar("bvh_debugRayScalar"),m=vo(0).toVar("bvh_debugMaterialSide"),g=Ue`
		fn debugGetBoundsOrder( ray: ${Et}, splitAxis: u32, node: ${nu} ) -> bool {

			return ray.direction[ splitAxis ] >= 0.0;

		}
	`,p=Ue`
		fn debugIntersectsBounds( ray: ${Et}, bounds: ${ou}, result: ptr<function, ${Tr}> ) -> u32 {

			let boundsMin = vec3( bounds.min[ 0 ], bounds.min[ 1 ], bounds.min[ 2 ] );
			let boundsMax = vec3( bounds.max[ 0 ], bounds.max[ 1 ], bounds.max[ 2 ] );

			let invDir = 1.0 / ray.direction;
			let tMinPlane = ( boundsMin - ray.origin ) * invDir;
			let tMaxPlane = ( boundsMax - ray.origin ) * invDir;

			let tMinHit = min( tMinPlane, tMaxPlane );
			let tMaxHit = max( tMinPlane, tMaxPlane );

			let t0 = max( max( tMinHit.x, tMinHit.y ), tMinHit.z );
			let t1 = min( min( tMaxHit.x, tMaxHit.y ), tMaxHit.z );

			let dist = max( t0, 0.0 );
			if ( t1 < dist ) {

				return 0u;

			} else if ( result.didHit && dist * ${f} >= result.dist ) {

				return 0u;

			}

			if ( ${h} == 1u ) {

				result.blasCount = result.blasCount + 1u;

			} else {

				result.tlasCount = result.tlasCount + 1u;

			}

			return 1u;

		}
	`,y=Ue`
		fn debugIntersectRange( ray: ${Et}, offset: u32, count: u32, indexOffset: u32, attributesOffset: u32, result: ptr<function, ${Tr}> ) -> bool {

			var didHit = false;
			if ( ${c} > 0.5 ) {

				for ( var ti = offset; ti < offset + count; ti = ti + 1u ) {

					let indices = ${r}( ti, indexOffset );
					let a = ${a}( indices.x, attributesOffset );
					let b = ${a}( indices.y, attributesOffset );
					let c = ${a}( indices.z, attributesOffset );

					var triResult = ${lu}( ray, a, b, c, 0.0 );
					triResult.dist *= ${f};
					if ( triResult.didHit && ( ! result.didHit || triResult.dist < result.dist ) ) {

						// cull faces that don't match the material side
						if ( ${m} != 0.0 && triResult.side != ${m} ) {

							continue;

						}

						result.didHit = true;
						result.dist = triResult.dist;
						didHit = true;

					}

				}

			}

			return didHit;

		}
	`,S=Ue`
		fn debugTransformRay( ray: ptr<function, ${Et}>, objectIndex: u32 ) -> bool {

			let objectInfo = ${t}[ objectIndex ];
			let toLocal = objectInfo.inverseMatrixWorld;
			ray.origin = ( toLocal * vec4f( ray.origin, 1.0 ) ).xyz;
			ray.direction = ( toLocal * vec4f( ray.direction, 0.0 ) ).xyz;

			let len = length( ray.direction );
			ray.direction = ray.direction / len;
			${f} = 1.0 / len;

			${m} = ${i}[ objectInfo.materialIndex ].side;
			${h} = 1u;
			return true;

		}
	`,I=Ue`
		fn debugResetLevel( objectIndex: u32 ) -> void {

			${f} = 1.0;
			${h} = 0u;

		}
	`,T=l.getShapecastFn({name:"debugBoundsCount",shapeStruct:Et,resultStruct:Tr,boundsOrderFn:g,intersectsBoundsFn:p,intersectRangeFn:y,transformShapeFn:S,resetShapeFn:I}),D=Ue`
		fn debugBounds( vUv: vec2f ) -> vec4f {

			let ndc = vUv * 2.0 - vec2f( 1.0 );
			var ray = ${su}( ndc, ${o}, ${n} );

			// count the boxes the ray crosses, pruning those behind the nearest hit surface
			var result: ${Tr};
			${T}( ray, &result );

			let tlas = select( 0u, result.tlasCount, ${s} > 0.5 );
			let blas = select( 0u, result.blasCount, ${u} > 0.5 );
			let count = tlas + blas;

			let t = clamp( f32( count ) / max( ${d}, 1.0 ), 0.0, 1.0 );

			return vec4f( ${_i}( t ), 1.0 );

		}
	`;return D.uniforms={cameraToModelMatrix:o,inverseProjectionMatrix:n,displayTLAS:s,displayBLAS:u,stopAtSurface:c,saturationCount:d},D}import{Vector2 as En}from"three/webgpu";import{DataTexture as xn,Vector2 as vn}from"three/webgpu";var v=class{get computeNode(){return this.kernel.computeNode}get workgroupSize(){return this.kernel.workgroupSize}set needsUpdate(e){this.setWorkgroupSize(...this.workgroupSize)}constructor(e,t={}){let{workgroupSize:r=[64],context:a={}}=t;this._fn=e,this.kernel=null,this.context=a,this.setWorkgroupSize(...r)}defineUniformAccessors(e){for(let t in e){if(t in this)throw new Error(`ComputeNode: Uniform name ${t} is already defined.`);let r=e[t];r.isStorageBufferNode&&!r.name&&r.setName(`kernel_${t}`),"value"in r&&Object.defineProperty(this,t,{get(){return e[t].value},set(a){e[t].value=a}})}}setWorkgroupSize(e=64,t=1,r=1){let a=this._fn.context(this.context);return a.parameters=this._fn.parameters,this.kernel?.dispose(),this.kernel=a.computeKernel([e,t,r]),this}dispose(){this.kernel?.dispose(),this.kernel=null}getDispatchSize(e=1,t=1,r=1,a=[]){let[i,o,n]=this.workgroupSize;return a.length=3,a[0]=Math.ceil(e/i),a[1]=Math.ceil(t/o),a[2]=Math.ceil(r/n),a}};import{texture as Xu,sampler as Yu,uniform as K,globalId as Zu,textureStore as Yi}from"three/tsl";import{contextProxyFn as st}from"three-mesh-bvh/webgpu";var Dr={};Bc(Dr,{rand1:()=>Ci,rand2:()=>Fi,rand3:()=>Mi,rand4:()=>Ni,rngInit:()=>Ai,rngNextBounce:()=>Ei});import{uint as Ir,float as cu,wgsl as uu,wgslFn as Pt}from"three/tsl";import{wgslTagFn as at,wgslTagCode as wr}from"three-mesh-bvh/webgpu";var So=cu(1/16777216),du=uu(`

	const SOBOL_DIRECTIONS_1 = array<u32, 32>(
		0x80000000u, 0xc0000000u, 0xa0000000u, 0xf0000000u,
		0x88000000u, 0xcc000000u, 0xaa000000u, 0xff000000u,
		0x80800000u, 0xc0c00000u, 0xa0a00000u, 0xf0f00000u,
		0x88880000u, 0xcccc0000u, 0xaaaa0000u, 0xffff0000u,
		0x80008000u, 0xc000c000u, 0xa000a000u, 0xf000f000u,
		0x88008800u, 0xcc00cc00u, 0xaa00aa00u, 0xff00ff00u,
		0x80808080u, 0xc0c0c0c0u, 0xa0a0a0a0u, 0xf0f0f0f0u,
		0x88888888u, 0xccccccccu, 0xaaaaaaaau, 0xffffffffu
	);

	const SOBOL_DIRECTIONS_2 = array<u32, 32>(
		0x80000000u, 0xc0000000u, 0x60000000u, 0x90000000u,
		0xe8000000u, 0x5c000000u, 0x8e000000u, 0xc5000000u,
		0x68800000u, 0x9cc00000u, 0xee600000u, 0x55900000u,
		0x80680000u, 0xc09c0000u, 0x60ee0000u, 0x90550000u,
		0xe8808000u, 0x5cc0c000u, 0x8e606000u, 0xc5909000u,
		0x6868e800u, 0x9c9c5c00u, 0xeeee8e00u, 0x5555c500u,
		0x8000e880u, 0xc0005cc0u, 0x60008e60u, 0x9000c590u,
		0xe8006868u, 0x5c009c9cu, 0x8e00eeeeu, 0xc5005555u
	);

	const SOBOL_DIRECTIONS_3 = array<u32, 32>(
		0x80000000u, 0xc0000000u, 0x20000000u, 0x50000000u,
		0xf8000000u, 0x74000000u, 0xa2000000u, 0x93000000u,
		0xd8800000u, 0x25400000u, 0x59e00000u, 0xe6d00000u,
		0x78080000u, 0xb40c0000u, 0x82020000u, 0xc3050000u,
		0x208f8000u, 0x51474000u, 0xfbea2000u, 0x75d93000u,
		0xa0858800u, 0x914e5400u, 0xdbe79e00u, 0x25db6d00u,
		0x58800080u, 0xe54000c0u, 0x79e00020u, 0xb6d00050u,
		0x800800f8u, 0xc00c0074u, 0x200200a2u, 0x50050093u
	);

	const SOBOL_DIRECTIONS_4 = array<u32, 32>(
		0x80000000u, 0x40000000u, 0x20000000u, 0xb0000000u,
		0xf8000000u, 0xdc000000u, 0x7a000000u, 0x9d000000u,
		0x5a800000u, 0x2fc00000u, 0xa1600000u, 0xf0b00000u,
		0xda880000u, 0x6fc40000u, 0x81620000u, 0x40bb0000u,
		0x22878000u, 0xb3c9c000u, 0xfb65a000u, 0xddb2d000u,
		0x78022800u, 0x9c0b3c00u, 0x5a0fb600u, 0x2d0ddb00u,
		0xa2878080u, 0xf3c9c040u, 0xdb65a020u, 0x6db2d0b0u,
		0x800228f8u, 0x400b3cdcu, 0x200fb67au, 0xb00ddb9du
	);

`),To=Ir(0).toVar("sobolPixelIndex"),wo=Ir(0).toVar("sobolPathIndex"),Ri=Ir(0).toVar("sobolBounceIndex"),Io=Ir(0).toVar("sobolGlobalSeed"),hu=Pt(`
	fn getMaskedSobol( index: u32, directions: array<u32, 32> ) -> u32 {

		var X = 0u;
		for ( var bit = 0u; bit < 32u; bit ++ ) {

			let mask = ( index >> bit ) & 1u;
			X ^= mask * directions[ bit ];

		}
		return X;

	}
`),fu=(l=1)=>{if(l<=0)return;let e=l>1?`vec${l}u`:"u32",t=Pt(`
		fn sobolReverseBits_${e}( in: ${e} ) -> ${e} {

			var x = in;
			x = ( ( ( x & ${e}( 0xaaaaaaaau ) ) >> ${e}( 1 ) ) | ( ( x & ${e}( 0x55555555u ) ) << ${e}( 1 ) ) );
			x = ( ( ( x & ${e}( 0xccccccccu ) ) >> ${e}( 2 ) ) | ( ( x & ${e}( 0x33333333u ) ) << ${e}( 2 ) ) );
			x = ( ( ( x & ${e}( 0xf0f0f0f0u ) ) >> ${e}( 4 ) ) | ( ( x & ${e}( 0x0f0f0f0fu ) ) << ${e}( 4 ) ) );
			x = ( ( ( x & ${e}( 0xff00ff00u ) ) >> ${e}( 8 ) ) | ( ( x & ${e}( 0x00ff00ffu ) ) << ${e}( 8 ) ) );
			return ( ( x >> ${e}( 16 ) ) | ( x << ${e}( 16 ) ) );

		}
	`),r=Pt(`
		fn sobolHashCombine_${e}( seed: u32, v: ${e} ) -> ${e} {

			return ${e}( seed ) ^ ( v + ${e}( ( seed << 6 ) + ( seed >> 2 ) ) );

		}
	`),a=Pt(`
		fn sobolLaineKarrasPermutation_${e}( in: ${e}, seed: ${e} ) -> ${e} {

			var x = in;
			x += seed;
			x ^= x * 0x6c50b47cu;
			x ^= x * 0xb82f1e52u;
			x ^= x * 0xc7afe638u;
			x ^= x * 0x8d22f6e6u;
			return x;

		}
	`),i=at`
		fn nestedUniformScrambleBase2_${e}( x: ${e}, seed: ${e} ) -> ${e} {

			var res = ${a}( x, seed );
			res = ${t}( res );
			return res;

		}
	`;return{reverseBits:t,hashCombine:r,lkPermutation:a,scramble:i}},Te=Array.from({length:5},(l,e)=>fu(e)),mu=l=>{let e=l>1?`vec${l}f`:"f32",t=a=>wr`f32( ${Te[1].reverseBits}( ${hu}( index, ${a} ) ) & 0x00ffffffu )`,r;return l===1?r=t("SOBOL_DIRECTIONS_1"):l===2?r=wr`vec2f(
			${t("SOBOL_DIRECTIONS_1")},
			${t("SOBOL_DIRECTIONS_2")},
		)`:l===3?r=wr`vec3f(
			${t("SOBOL_DIRECTIONS_1")},
			${t("SOBOL_DIRECTIONS_2")},
			${t("SOBOL_DIRECTIONS_3")},
		)`:r=wr`vec4f(
			${t("SOBOL_DIRECTIONS_1")},
			${t("SOBOL_DIRECTIONS_2")},
			${t("SOBOL_DIRECTIONS_3")},
			${t("SOBOL_DIRECTIONS_4")},
		)`,at`
		${[du]}
		fn generateSobolPoint${l}( index: u32 ) -> ${e} {

			return ${r} * ${So};

		}
	`},pu=Array.from({length:5},(l,e)=>e>0?mu(e):null),bo=Pt(`
	fn sobolHash( in: u32 ) -> u32 {

		var x = in;
		// finalizer from murmurhash3
		x ^= x >> 16;
		x *= 0x85ebca6bu;
		x ^= x >> 13;
		x *= 0xc2b2ae35u;
		x ^= x >> 16;
		return x;

	}
`),gu=at`
	fn sobolGetSeed( effect: u32 ) -> u32 {

		return ${bo}(
			${Te[1].hashCombine}(
				${Te[1].hashCombine}(
					${Te[1].hashCombine}(
						${bo}( ${Ri} ),
						${To}
					),
					${Io}
				),
				effect
			)
		);

	}
`,$r=(l=1)=>{if(l<=0)return;let e=l>1?`vec${l}u`:"u32",t=l>1?`vec${l}f`:"f32",r="1u";return l===2?r="vec2( 1u, 2u )":l===3?r="vec3( 1u, 2u, 3u )":l===4&&(r="vec4( 1u, 2u, 3u, 4u )"),at`
		fn sobol${l}( effect: u32 ) -> ${t} {

			let seed = ${gu}( effect );
			let index = ${wo};

			let shuffle_seed = ${Te[1].hashCombine}( seed, 0u );
			let shuffled_index = ${Te[1].scramble}( ${Te[1].reverseBits}( index ), shuffle_seed );
			let sobol_pt = ${pu[l]}( shuffled_index );
			var result = ${e}( sobol_pt * 16777216.0 );

			let seed2 = ${Te[l].hashCombine}( seed, ${r} );
			result = ${Te[l].scramble}( result, seed2 );

			return ${So} * ${t}( result >> ${e}( 8 ) );

		}
	`},Ci=$r(1),Fi=$r(2),Mi=$r(3),Ni=$r(4),Ai=at`
	fn sobolInit( globalSeed: u32, pixel: vec2u, pathIndex: u32, bounceIndex: u32 ) -> void {

		${To} = ( pixel.x << 16 ) | pixel.y;
		${wo} = pathIndex;
		${Ri} = bounceIndex;
		${Io} = globalSeed;

	}
`,Ei=at`
	fn sobolNextBounce() -> void {

		${Ri}++;

	}
`;var _r=0,Rr=1,$o=2,Cr=3;var Fr=5,Mr=6,Nr=7,Me=8,it=9,Ar=50,A=st("random.rngInit",Ai),ot=st("random.rngNextBounce",Ei),te=st("random.rand1",Ci),C=st("random.rand2",Fi),sx=st("random.rand3",Mi),Er=st("random.rand4",Ni);import{wgslFn as re}from"three/tsl";import{wgslTagFn as vu}from"three-mesh-bvh/webgpu";import{wgslFn as E,sRGBTransferEOTF as Lt,expression as kt}from"three/tsl";import{wgslTagFn as Bt,contextProxy as Do}from"three-mesh-bvh/webgpu";var Pi=E(`

	fn inverse(m: mat3x3f) -> mat3x3f {
		var adj: mat3x3f;
		adj[0][0] =   (m[1][1] * m[2][2] - m[2][1] * m[1][2]);
		adj[1][0] = - (m[1][0] * m[2][2] - m[2][0] * m[1][2]);
		adj[2][0] =   (m[1][0] * m[2][1] - m[2][0] * m[1][1]);
		adj[0][1] = - (m[0][1] * m[2][2] - m[2][1] * m[0][2]);
		adj[1][1] =   (m[0][0] * m[2][2] - m[2][0] * m[0][2]);
		adj[2][1] = - (m[0][0] * m[2][1] - m[2][0] * m[0][1]);
		adj[0][2] =   (m[0][1] * m[1][2] - m[1][1] * m[0][2]);
		adj[1][2] = - (m[0][0] * m[1][2] - m[1][0] * m[0][2]);
		adj[2][2] =   (m[0][0] * m[1][1] - m[1][0] * m[0][1]);

		let det = ( m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
			- m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
			+ m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]));

		return adj * ( 1.0 / det );
	}

`),We=E(`

	fn getBasisFromNormal( normal: vec3f ) -> mat3x3f {

		var other: vec3f;
		if ( abs( normal.x ) > 0.5 ) {

			other = vec3f( 0.0, 1.0, 0.0 );

		} else {

			other = vec3f( 1.0, 0.0, 0.0 );

		}

		let ortho = normalize( cross( normal, other ) );
		let ortho2 = normalize( cross( normal, ortho ) );
		return mat3x3f( ortho2, ortho, normal );

	}

`),q=E(`

	fn iorToF0( ior: f32 ) -> f32 {
		return pow( ( 1 - ior ) / ( 1 + ior ), 2 );
	}

`),Ro=E(`

	fn iorToF0General( transmittedIor: f32, incidentIor: f32 ) -> f32 {

		return pow( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ), 2 );

	}

`),Co=E(`

	fn iorToF0GeneralVec( transmittedIor: vec3f, incidentIor: vec3f ) -> vec3f {

		let v = ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor );
		return v * v;

	}

`),Fo=E(`

	fn fresnel0ToIor( f0: vec3f ) -> vec3f {

		let sqrtF0 = sqrt( f0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );

	}

`),ue=E(`

	fn schlickFresnel( cosine: f32, f0: f32 ) -> f32 {

		return f0 + ( 1.0 - f0 ) * pow( 1.0 - cosine, 5.0 );

	}

`),nt=E(`

	fn schlickFresnelVec( cosine: f32, f0: vec3f, f90: vec3f ) -> vec3f {

		return f0 + ( f90 - f0 ) * pow( 1.0 - cosine, 5.0 );

	}

`),Lr=E(`

	fn totalInternalReflection( cosTheta: f32, eta: f32 ) -> bool {

		let sinTheta = sqrt( 1.0 - cosTheta * cosTheta );
		return eta * sinTheta > 1.0;

	}

`),Mo=E(`

	fn totalInternalReflectionVec( cosTheta: f32, eta: vec3f ) -> vec3<bool> {

		let sinTheta = sqrt( 1.0 - cosTheta * cosTheta );
		return eta * sinTheta > vec3f( 1.0 );

	}

`),ux=E(`

	fn evaluateFresnel( cosine: f32, eta: f32, f0: vec3f, f90: vec3f ) -> vec3f {

		if ( totalInternalReflection( cosine, eta ) ) {

			return f90;

		}

		return f0 + ( f90 - f0 ) * pow( 1.0 - cosine, 5.0 );
	}

`,[Lr]),Ge=E(`

	fn dielectricFresnel( cosThetaI: f32, eta: f32 ) -> f32 {

		// https://schuttejoe.github.io/post/disneybsdf/
		let ni = eta;
		let nt = 1.0;

		// Check for total internal reflection
		let sinThetaISq = 1.0 - cosThetaI * cosThetaI;
		let sinThetaTSq = eta * eta * sinThetaISq;
		if ( sinThetaTSq >= 1.0 ) {

			return 1.0;

		}

		let sinThetaT = sqrt( sinThetaTSq );
		let cosThetaT = sqrt( max( 0.0, 1.0 - sinThetaT * sinThetaT ) );
		let rParallel = ( ( nt * cosThetaI ) - ( ni * cosThetaT ) ) / ( ( nt * cosThetaI ) + ( ni * cosThetaT ) );
		let rPerpendicular = ( ( ni * cosThetaI ) - ( nt * cosThetaT ) ) / ( ( ni * cosThetaI ) + ( nt * cosThetaT ) );
		return ( rParallel * rParallel + rPerpendicular * rPerpendicular ) / 2.0;

	}

`),No=E(`

	fn disneyFresnel( wo: vec3f, wi: vec3f, wh: vec3f, f0: f32, eta: f32, metalness: f32 ) -> f32 {

		let dotHV = dot( wo, wh );
		if ( totalInternalReflection( dotHV, eta ) ) {

			return 1.0;

		}

		let dotHL = dot( wi, wh );
		let dielectricF = dielectricFresnel( abs( dotHV ), eta );
		let metallicF = schlickFresnel( dotHL, f0 );

		return mix( dielectricF, metallicF, metalness );

	}

`,[Lr,Ge,ue]),lt=E(`

	fn isTerminatingScatter( scatterRec: ScatterRecord ) -> bool {

		return scatterRec.pdf <= 0;

	}

`,[_]),P=Bt`

	fn clampPathContribution( contribution: vec3f, pathDepth: u32 ) -> vec3f {

		let limit = select( ${Do("clampIndirect")}, ${Do("clampDirect")}, pathDepth <= 1u ) * 3.0;
		if ( limit <= 0.0 ) {

			return contribution;

		}

		let strength = dot( abs( contribution ), vec3f( 1.0 ) );
		if ( strength > limit ) {

			return contribution * ( limit / strength );

		}

		return contribution;

	}

`,_o=E(`

	fn applyWrap( v: f32, wrapMode: i32 ) -> f32 {

		var res = v;
		if ( wrapMode == 1 ) {

			// ClampToEdge
			res = clamp( res, 0.0, 1.0 );

		} else if ( wrapMode == 2 ) {

			// MirroredRepeat
			res = 1.0 - abs( 2.0 * fract( res * 0.5 ) - 1.0 );

		} else {

			// Repeat
			res = fract( res );

		}

		return res;

	}

`),we=E(`

	fn offsetRayOrigin( point: vec3f, direction: vec3f, geometricNormal: vec3f ) -> vec3f {

		let normal = normalize( select( -geometricNormal, geometricNormal, dot( direction, geometricNormal ) >= 0.0 ) );
		let intScale = 256.0;
		let integerOffset = vec3i( intScale * normal );
		let pointBits = bitcast<vec3i>( point );
		let signedOffset = select( integerOffset, -integerOffset, point < vec3f( 0.0 ) );
		let offsetPoint = bitcast<vec3f>( pointBits + signedOffset );
		let origin = 1.0 / 32.0;
		let floatScale = 1.0 / 65536.0;
		return select( offsetPoint, point + floatScale * normal, abs( point ) < vec3f( origin ) );

	}

`),Li=Bt`
	fn linearTextureLoad( tex: texture_2d<f32>, index: u32 ) -> vec4f {

		let width = textureDimensions( tex ).x;
		return textureLoad( tex, vec2u( index % width, index / width ), 0 );

	}
`,ki=Bt`
	fn linearTextureLoadUint( tex: texture_2d<u32>, index: u32 ) -> vec4u {

		let width = textureDimensions( tex ).x;
		return textureLoad( tex, vec2u( index % width, index / width ), 0 );

	}
`,Pr=E(`

	fn wrapTexelIndex( i: i32, size: i32, wrapMode: i32 ) -> i32 {

		if ( wrapMode == 0 ) {

			// Repeat wraps to the opposite edge
			return ( ( i % size ) + size ) % size;

		}

		// ClampToEdge and MirroredRepeat both fold back onto the edge texel
		return clamp( i, 0, size - 1 );

	}

`),Ao=(l,e="getTextureSize")=>Bt`

	fn ${e}( packed: i32 ) -> vec2f {

		let info = textureLoad( ${l}, vec2i( packed & 0x3FFFFF, 0 ), 0 );
		return vec2f( vec2u( info.y & 0xFFFFu, info.y >> 16u ) );

	}
`,Eo=(l,e,t="sampleTexel")=>Bt`

	fn ${t}( uv: vec2f, packed: i32, lod: f32 ) -> vec4f {

		let texIndex = packed & 0x3FFFFF;
		let wrapS    = ( packed >> 25 ) & 0x3;
		let wrapT    = ( packed >> 27 ) & 0x3;
		let nearest  = ( packed >> 29 ) & 0x1;
		let srgb     = ( packed >> 30 ) & 0x1;

		// look up the texture's rect and page within the atlas
		let info   = textureLoad( ${l}, vec2i( texIndex, 0 ), 0 );
		let offset = vec2f( vec2u( info.x & 0xFFFFu, info.x >> 16u ) );
		let size   = vec2f( vec2u( info.y & 0xFFFFu, info.y >> 16u ) );
		let page   = i32( info.z & 0xFFFFu );

		// wrap is applied on the logical uv first, then remapped into the tile
		let wrappedUv = vec2f(
			${_o}( uv.x, wrapS ),
			${_o}( uv.y, wrapT ),
		);

		if ( nearest == 1 ) {

			let tileTexel = clamp( vec2i( wrappedUv * size ), vec2i( 0 ), vec2i( size ) - vec2i( 1 ) );
			var texel = textureLoad( ${e}, vec2i( offset ) + tileTexel, page, 0 );
			if ( srgb == 1 ) {

				texel = vec4f( ${Lt(kt("texel.rgb","vec3"))}, texel.a );

			}

			return texel;

		} else {

			// The tile's neighbors in the atlas are unrelated textures, so hardware
			// filtering cannot supply the taps that fall outside it. Filter here instead
			// and resolve each tap through the wrap mode.
			let texelPos = wrappedUv * size - vec2f( 0.5 );
			let basePos = floor( texelPos );
			let base = vec2i( basePos );
			let f = texelPos - basePos;

			let intSize = vec2i( size );
			let x0 = ${Pr}( base.x,     intSize.x, wrapS );
			let x1 = ${Pr}( base.x + 1, intSize.x, wrapS );
			let y0 = ${Pr}( base.y,     intSize.y, wrapT );
			let y1 = ${Pr}( base.y + 1, intSize.y, wrapT );

			let tile = vec2i( offset );
			var c00 = textureLoad( ${e}, tile + vec2i( x0, y0 ), page, 0 );
			var c10 = textureLoad( ${e}, tile + vec2i( x1, y0 ), page, 0 );
			var c01 = textureLoad( ${e}, tile + vec2i( x0, y1 ), page, 0 );
			var c11 = textureLoad( ${e}, tile + vec2i( x1, y1 ), page, 0 );
			if ( srgb == 1 ) {

				c00 = vec4f( ${Lt(kt("c00.rgb","vec3"))}, c00.a );
				c10 = vec4f( ${Lt(kt("c10.rgb","vec3"))}, c10.a );
				c01 = vec4f( ${Lt(kt("c01.rgb","vec3"))}, c01.a );
				c11 = vec4f( ${Lt(kt("c11.rgb","vec3"))}, c11.a );

			}

			return mix(
				mix( c00, c10, f.x ),
				mix( c01, c11, f.x ),
				f.y,
			);

		}

	}
`;import{wgslTagCode as xu}from"three-mesh-bvh/webgpu";var x=l=>(e,...t)=>{let r=xu(e,...t);return a=>a.getContext().shadingModel.features.isUsed(l)?r:""};var yu=re(`

	fn sampleSphere( uv: vec2f ) -> vec3f {

		let u = ( uv.x - 0.5 ) * 2.0;
		let t = uv.y * PI * 2.0;
		let f = sqrt( 1.0 - u * u );

		return vec3f( f * cos( t ), f * sin( t ), u );

	}

`,[b]),Po=re(`

	fn diffuseDirection( wo: vec3f, uv: vec2f ) -> vec3f {

		var lightDirection = sampleSphere( uv );
		lightDirection.z += 1.0;
		lightDirection = normalize( lightDirection );

		return lightDirection;

	}

`,[yu]),Bi=vu`

	// TODO: replace the fixed clearcoat weight and "woClearcoat" with generic layers, each taking its share of the weight
	// in turn from an array of layers
	fn getLobeWeights( wo: vec3f, wi: vec3f, woClearcoat: vec3f, wh: vec3f, clearcoatIor: f32, surf: SurfaceRecord ) -> ${Ti} {

		var weights: ${Ti};
		var remaining = 1.0;

		// without clearcoat the weight keeps its zero initial value, so the lobe is never selected
		${x("CLEARCOAT")`
			let clearcoatF0 = ${q}( clearcoatIor );
			let clearcoatFresnel = ${ue}( saturate( woClearcoat.z ), clearcoatF0 );
			weights.clearcoat = surf.clearcoat * clearcoatFresnel;
			remaining -= weights.clearcoat;
		`}

		// this specular lobe only handles the opaque portion of the specular
		let fEstimate = ${No}( wo, wi, wh, surf.f0, surf.eta, surf.metalness );
		weights.specular = remaining * ( surf.metalness + ( 1.0 - surf.metalness ) * ( 1.0 - surf.transmission ) * fEstimate );
		remaining -= weights.specular;

		// the transmission lobe covers both the reflected and refracted halves of the transmissive portion
		weights.transmission = remaining * surf.transmission;
		remaining -= weights.transmission;

		weights.diffuse = remaining;

		return weights;

	}

`,ct=re(`

	fn equirectDirectionToUv(direction: vec3f) -> vec2f {

		// from Spherical.setFromCartesianCoords
		var uv = vec2f( atan2( direction.z, direction.x ), acos( direction.y ) );
		uv /= vec2f( 2.0 * PI, PI );

		// apply adjustments to get values in range [0, 1] and y right side up
		uv.x += 0.5;
		uv.y = 1.0 - uv.y;
		return uv;

	}

`),Lo=re(`

	fn sampleHemisphere( n: vec3f, uv: vec2f ) -> vec3f {

		// https://www.rorydriscoll.com/2009/01/07/better-sampling/
		// https://graphics.pixar.com/library/OrthonormalB/paper.pdf
		let sign = select( sign( n.z ), 1.0, n.z == 0.0 );
		let a = - 1.0 / ( sign + n.z );
		let b = n.x * n.y * a;
		let b1 = vec3( 1.0 + sign * n.x * n.x * a, sign * b, - sign * n.x );
		let b2 = vec3( b, sign + n.y * n.y * a, - n.y );

		let r = sqrt( uv.x );
		let theta = 2.0 * PI * uv.y;
		let x = r * cos( theta );
		let y = r * sin( theta );
		return x * b1 + y * b2 + sqrt( 1.0 - uv.x ) * n;

	}

`,[b]),ko=.001,ut=re(`

	fn sampleHenyeyGreenstein( d: vec3f, g: f32, uv: vec2f ) -> vec3f {

		var cosTheta = 1.0 - 2.0 * uv.x;
		if ( abs( g ) > ${ko} ) {

			let sqrTerm = ( 1.0 - g * g ) / ( 1.0 - g + 2.0 * g * uv.x );
			cosTheta = clamp( ( 1.0 + g * g - sqrTerm * sqrTerm ) / ( 2.0 * g ), - 1.0, 1.0 );

		}

		// orthonormal basis around "d", from https://graphics.pixar.com/library/OrthonormalB/paper.pdf
		let sign = select( sign( d.z ), 1.0, d.z == 0.0 );
		let a = - 1.0 / ( sign + d.z );
		let b = d.x * d.y * a;
		let b1 = vec3( 1.0 + sign * d.x * d.x * a, sign * b, - sign * d.x );
		let b2 = vec3( b, sign + d.y * d.y * a, - d.y );

		let sinTheta = sqrt( max( 0.0, 1.0 - cosTheta * cosTheta ) );
		let phi = 2.0 * PI * uv.y;
		return normalize( sinTheta * cos( phi ) * b1 + sinTheta * sin( phi ) * b2 + cosTheta * d );

	}

`,[b]),dt=re(`

	fn henyeyGreensteinPdf( cosTheta: f32, g: f32 ) -> f32 {

		if ( abs( g ) <= ${ko} ) {

			return 1.0 / ( 4.0 * PI );

		}

		let denom = 1.0 + g * g - 2.0 * g * cosTheta;
		return ( 1.0 - g * g ) / ( 4.0 * PI * denom * sqrt( denom ) );

	}

`,[b]),de=re(`

	fn misHeuristic( a: f32, b: f32 ) -> f32 {

		// computed as a ratio so squaring large pdfs can't overflow to Inf / Inf
		if ( a >= b ) {

			let r = b / a;
			return 1.0 / ( 1.0 + r * r );

		}

		let r = a / b;
		return r * r / ( 1.0 + r * r );

	}

`),Bo=re(`

	fn luminance( color: vec3f ) -> f32 {

		return dot( color, vec3f( 0.2126, 0.7152, 0.0722 ) );

	}

`),Oo=re(`

	fn equirectUvToDirection( uvIn: vec2f ) -> vec3f {

		// undo the adjustments applied in equirectDirectionToUv
		var uv = uvIn;
		uv.x -= 0.5;
		uv.y = 1.0 - uv.y;

		let theta = uv.x * 2.0 * PI;
		let phi = uv.y * PI;
		let sinPhi = sin( phi );

		return vec3f( sinPhi * cos( theta ), cos( phi ), sinPhi * sin( theta ) );

	}

`,[b]),yx=re(`

	fn equirectDirectionPdf( direction: vec3f ) -> f32 {

		let uv = equirectDirectionToUv( direction );
		let theta = uv.y * PI;
		let sinTheta = sin( theta );
		if ( sinTheta == 0.0 ) {

			return 0.0;

		}

		return 1.0 / ( 2.0 * PI * PI * sinTheta );

	}

`,[b,ct]),kr=re(`

	fn weightedAlphaBlend( prevColor: vec4f, newColor: vec4f, weight: f32 ) -> vec4f {

		let invWeight = 1.0 - weight;
		let totalAlpha = prevColor.a * invWeight + newColor.a * weight;
		var blendedColor = vec4f( 0 );
		if ( totalAlpha != 0.0 ) {

			let prevContrib = prevColor.rgb * invWeight * prevColor.a / totalAlpha;
			let resContrib = newColor.rgb * weight * newColor.a / totalAlpha;
			blendedColor = vec4f( prevContrib + resContrib, totalAlpha );

		}

		return blendedColor;

	}

`);import{StructTypeNode as qo}from"three/webgpu";import{wgslTagFn as M,rayStruct as jo,contextProxy as Vr,contextProxyFn as $u}from"three-mesh-bvh/webgpu";import{wgslFn as Ie}from"three/tsl";import{rayStruct as bu,wgslTagFn as Su}from"three-mesh-bvh/webgpu";var Br=0,Or=1,Oi=2,Hi=3,zi=4,Vi=5,Ui=6,Y=1e30,Tu=1/65536,wu=1e-5,ht=Su`
	fn writeLightPoint( lightRec: ptr<function, ${N}>, rayOrigin: vec3f, lightPoint: vec3f, lightNormal: vec3f ) -> void {

		let toLight = ${we}( lightPoint, rayOrigin - lightPoint, lightNormal ) - rayOrigin;
		lightRec.dist = length( toLight );
		lightRec.direction = toLight / max( lightRec.dist, ${wu} );

	}
`,Hr=Ie(`

	fn getShadowRay( hitPoint: vec3f, hitNormal: vec3f, lightDirection: vec3f, lightDist: f32, outRay: ptr<function, Ray> ) -> void {

		var rayStart = hitPoint;
		if ( any( hitNormal != vec3f( 0.0 ) ) ) {

			rayStart = offsetRayOrigin( hitPoint, lightDirection, hitNormal );

		}

		outRay.origin = rayStart;
		outRay.direction = lightDirection;
		outRay.maxDist = lightDist;

		// lights at infinity have no point to end at
		if ( lightDist < ${Y} ) {

			let toLight = hitPoint + lightDirection * lightDist - rayStart;
			let dist = length( toLight );
			outRay.maxDist = dist * ( 1.0 - ${Tu} );
			outRay.direction = toLight / dist;

		}

	}

`,[bu,we]),Ho=Ie(`

	fn isMISWeightLight( lightType: i32 ) -> bool {

		return lightType == ${Vi} ||
			lightType == ${Or} ||
			lightType == ${Br} ||
			lightType == ${Ui};

	}

`),Wi=Ie(`

	fn getSpotAttenuation( coneCosine: f32, penumbraCosine: f32, angleCosine: f32 ) -> f32 {

		return smoothstep( coneCosine, penumbraCosine, angleCosine );

	}

`),zr=Ie(`

	fn getDistanceAttenuation( lightDistance: f32, cutoffDistance: f32, decayExponent: f32 ) -> f32 {

		// based upon Frostbite 3 Moving to Physically-based Rendering
		// https://seblagarde.files.wordpress.com/2015/07/course_notes_moving_frostbite_to_pbr_v32.pdf
		var distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), EPSILON );
		if ( cutoffDistance > 0.0 ) {

			let window = clamp( 1.0 - pow( lightDistance / cutoffDistance, 4.0 ), 0.0, 1.0 );
			distanceFalloff *= window * window;

		}

		return distanceFalloff;

	}

`,[b]),zo=Ie(`

	fn intersectsRectangle( center: vec3f, normal: vec3f, u: vec3f, v: vec3f, rayOrigin: vec3f, rayDirection: vec3f ) -> f32 {

		let t = dot( center - rayOrigin, normal ) / dot( rayDirection, normal );
		if ( t > EPSILON ) {

			let p = rayOrigin + rayDirection * t;
			let vi = p - center;

			let a1 = dot( u, vi );
			if ( abs( a1 ) <= 0.5 ) {

				let a2 = dot( v, vi );
				if ( abs( a2 ) <= 0.5 ) {

					return t;

				}

			}

		}

		return - 1.0;

	}

`,[b]),Vo=Ie(`

	fn intersectsCircle( position: vec3f, normal: vec3f, u: vec3f, v: vec3f, rayOrigin: vec3f, rayDirection: vec3f ) -> f32 {

		let t = dot( position - rayOrigin, normal ) / dot( rayDirection, normal );
		if ( t > EPSILON ) {

			let hit = rayOrigin + rayDirection * t;
			let vi = hit - position;

			let a1 = dot( u, vi );
			let a2 = dot( v, vi );
			if ( length( vec2f( a1, a2 ) ) <= 0.5 ) {

				return t;

			}

		}

		return - 1.0;

	}

`,[b]),Uo=Ie(`

	fn randomAreaLightSample( light: Light, rayOrigin: vec3f, ruv: vec2f ) -> LightRecord {

		var randomPos = vec3f( 0.0 );
		if ( light.lightType == ${Br} ) {

			randomPos = light.position + light.u * ( ruv.x - 0.5 ) + light.v * ( ruv.y - 0.5 );

		} else if ( light.lightType == ${Or} ) {

			let r = 0.5 * sqrt( ruv.x );
			let theta = ruv.y * 2.0 * PI;
			randomPos = light.position + light.u * ( r * cos( theta ) ) + light.v * ( r * sin( theta ) );

		}

		let toLight = randomPos - rayOrigin;
		let lightDistSq = dot( toLight, toLight );
		let dist = sqrt( lightDistSq );
		let direction = toLight / dist;
		let lightNormal = normalize( cross( light.u, light.v ) );

		var lightRec: LightRecord;
		lightRec.lightType = light.lightType;
		lightRec.emission = light.color * light.intensity;
		writeLightPoint( &lightRec, rayOrigin, randomPos, lightNormal );

		// points behind or edge-on to the light receive no contribution
		let cosTheta = dot( direction, lightNormal );
		if ( cosTheta <= 0.0 ) {

			lightRec.pdf = 0.0;

		} else {

			lightRec.pdf = lightDistSq / ( light.area * cosTheta );

		}

		return lightRec;

	}

`,[be,N,b,ht]),Wo=Ie(`

	fn randomSpotLightSample( light: Light, rayOrigin: vec3f, ruv: vec2f ) -> LightRecord {

		let radius = light.radius * sqrt( ruv.x );
		let theta = ruv.y * 2.0 * PI;
		let x = radius * cos( theta );
		let y = radius * sin( theta );

		let u = light.u;
		let v = light.v;
		let normal = normalize( cross( u, v ) );

		let angle = acos( light.coneCos );
		let angleTan = tan( angle );
		let startDistance = light.radius / max( angleTan, EPSILON );

		let randomPos = light.position - normal * startDistance + u * x + v * y;
		let dist = length( randomPos - rayOrigin );
		let distanceAttenuation = getDistanceAttenuation( dist, light.distance, light.decay );

		var lightRec: LightRecord;
		lightRec.lightType = light.lightType;
		writeLightPoint( &lightRec, rayOrigin, randomPos, normal );
		lightRec.emission = light.color * light.intensity * distanceAttenuation;
		lightRec.pdf = 1.0;

		return lightRec;

	}

`,[be,N,b,zr,ht]),Go=Ie(`

	fn getSpotLightNearest( light: Light, position: vec3f ) -> vec2f {

		let normal = normalize( cross( light.u, light.v ) );
		let startDistance = light.radius / max( tan( acos( light.coneCos ) ), EPSILON );
		let discCenter = light.position - normal * startDistance;

		let toPosition = position - discCenter;
		let along = dot( toPosition, - normal );
		let across = max( length( toPosition + normal * along ) - light.radius, 0.0 );
		let dist = length( vec2f( along, across ) );
		return vec2f( along / max( dist, EPSILON ), dist );

	}

`,[be,b]);import{StructTypeNode as Iu}from"three/webgpu";var ft=class extends Iu{constructor(e,t,r=[]){super(e,t),this.dependencies=r}setup(e){for(let t of this.dependencies)t.build(e);super.setup(e)}};var Du=1e-6,_u=1e-6,Ur=.999,$e=4,Wr=4294967295,L=new qo({ids:`array<u32, ${$e}>`},"MediumStack"),Ru=2*$e,Cu=.5*Y,Ko={extinction:"vec3f",scatters:"uint",albedo:"vec3f",anisotropy:"float",subsurface:"uint"},k=new ft({stack:L.name,...Ko},"Medium",[L]),Qo={};for(let l=0;l<$e;l++)Qo[`stack${l}`]="uint";k.getLength=()=>new qo({...Qo,...Ko}).getLength();var Fu=M`

	fn getSingleScatterAlbedo( multiscatterAlbedo: vec3f, anisotropy: f32 ) -> vec3f {

		let a = multiscatterAlbedo;
		let s = clamp( 4.09712 + 4.20863 * a - sqrt( 9.59217 + 41.6808 * a + 17.7126 * a * a ), vec3f( 0.0 ), vec3f( 1.0 ) );
		let s2 = select( s * s, vec3f( 1.0 ), a <= vec3f( 0.0 ) );
		return ( 1.0 - s2 ) / ( 1.0 - anisotropy * s2 );

	}

`,Gr=$u("shadingModel.fns.getMaterialMedium"),Mu=Vr("bvhData.fns.raycastFirstHit.outputType"),Nu=Vr("bvhData.fns.raycastFirstHit"),Au=0,Ot=1,mt=2,Xo=M`

	fn getMaterialExtinction( attenuationColor: vec3f, attenuationDistance: f32 ) -> vec3f {

		return - log( max( attenuationColor, vec3f( ${Du} ) ) ) / attenuationDistance;

	}

`,Ht=M`

	fn isSubsurfaceMaterial( materialIndex: u32 ) -> bool {

		let material = ${Gr}( materialIndex );
		return material.scatterStrength > 0.0 && any( material.multiscatterColor > vec3f( 0.0 ) ) && any( material.extinction > vec3f( 0.0 ) );

	}

`,qr=M`

	fn getSubsurfaceMedium( materialIndex: u32 ) -> ${k} {

		let material = ${Gr}( materialIndex );
		let anisotropy = clamp( material.scatterAnisotropy, - ${Ur}, ${Ur} );

		var medium: ${k};
		medium.extinction = material.extinction;
		medium.albedo = ${Fu}( material.multiscatterColor * material.scatterStrength, anisotropy );
		medium.anisotropy = anisotropy;
		medium.scatters = 1u;
		medium.subsurface = 1u;
		return medium;

	}

`,Ne=M`

	fn addToMediumStack( stack: ptr<function, ${L}>, materialIndex: u32 ) -> void {

		if ( all( ${Gr}( materialIndex ).extinction <= vec3f( 0.0 ) ) || ${Ht}( materialIndex ) ) {

			return;

		}

		for ( var i = 0u; i < ${$e}u; i ++ ) {

			if ( stack.ids[ i ] == materialIndex ) {

				return;

			}

		}

		for ( var i = 0u; i < ${$e}u; i ++ ) {

			if ( stack.ids[ i ] == ${Wr}u ) {

				stack.ids[ i ] = materialIndex;
				return;

			}

		}

	}

`,qe=M`

	fn removeFromMediumStack( stack: ptr<function, ${L}>, materialIndex: u32 ) -> void {

		for ( var i = 0u; i < ${$e}u; i ++ ) {

			if ( stack.ids[ i ] == materialIndex ) {

				stack.ids[ i ] = ${Wr}u;

			}

		}

	}

`,zt=M`

	fn getEmptyMediumStack() -> ${L} {

		var stack: ${L};
		for ( var i = 0u; i < ${$e}u; i ++ ) {

			stack.ids[ i ] = ${Wr}u;

		}

		return stack;

	}

`,jr=M`

	fn getMediumStackAtPoint( point: vec3f ) -> ${L} {

		var ray: ${jo};
		ray.origin = point;
		ray.direction = vec3f( 0.0, 0.0, 1.0 );
		ray.maxDist = 0.0;

		var stack = ${zt}();

		// the volumes entered along the ray
		var enclosed: ${L};
		var enclosedCount = 0u;

		// negative so a hit at the point itself counts
		var minDist = - 1.0;
		for ( var step = 0u; step < ${Ru}u && enclosedCount < ${$e}u; step ++ ) {

			var hit: ${Vr("bvhData.fns.raycastVolumeHit.outputType")};
			hit.didHit = false;
			hit.minDist = minDist;
			${Vr("bvhData.fns.raycastVolumeHit")}( ray, &hit );
			if ( ! hit.didHit ) {

				break;

			}

			if ( hit.side < 0.0 ) {

				// exiting a volume that wasn't entered: the point is inside it
				var wasEntered = false;
				for ( var i = 0u; i < enclosedCount; i ++ ) {

					wasEntered = wasEntered || enclosed.ids[ i ] == hit.materialIndex;

				}

				if ( ! wasEntered ) {

					${Ne}( &stack, hit.materialIndex );

				}

			} else {

				enclosed.ids[ enclosedCount ] = hit.materialIndex;
				enclosedCount ++;

			}

			minDist = hit.dist;

		}

		return stack;

	}

`,he=M`

	fn getCombinedMedium( stack: ${L} ) -> ${k} {

		var extinction = vec3f( 0.0 );
		var scattering = vec3f( 0.0 );
		var maxAlbedo = vec3f( 0.0 );
		var anisotropy = 0.0;
		var anisotropyWeight = 0.0;
		var ids = stack.ids;
		for ( var i = 0u; i < ${$e}u; i ++ ) {

			if ( ids[ i ] == ${Wr}u ) {

				continue;

			}

			let material = ${Gr}( ids[ i ] );
			let entryAnisotropy = clamp( material.scatterAnisotropy, - ${Ur}, ${Ur} );
			let entryExtinction = material.extinction;

			// a fog volume's color is its single scatter albedo already
			let entryAlbedo = select( vec3f( 0.0 ), material.multiscatterColor, material.fogVolume );
			let entryScattering = entryAlbedo * entryExtinction;
			let weight = dot( entryScattering, vec3f( 1.0 / 3.0 ) );
			extinction += entryExtinction;
			scattering += entryScattering;
			maxAlbedo = max( maxAlbedo, entryAlbedo );
			anisotropy += entryAnisotropy * weight;
			anisotropyWeight += weight;

		}

		// channels without extinction keep the largest albedo for the channel choice
		var medium: ${k};
		medium.stack = stack;
		medium.subsurface = 0u;
		medium.extinction = extinction;
		medium.albedo = select( maxAlbedo, scattering / extinction, extinction > vec3f( 0.0 ) );
		medium.anisotropy = select( 0.0, anisotropy / anisotropyWeight, anisotropyWeight > 0.0 );
		medium.scatters = select( 0u, 1u, any( medium.albedo > vec3f( 0.0 ) ) && any( extinction > vec3f( 0.0 ) ) );
		return medium;

	}

`,Kr=M`

	fn getShadowMediumStack(
		stack: ${L}, materialIndex: u32, side: f32, thinWall: bool,
		direction: vec3f, lightDirection: vec3f, normal: vec3f,
	) -> ${L} {

		var result = stack;
		let crossesSurface = dot( direction, normal ) * dot( lightDirection, normal ) > 0.0;
		if ( crossesSurface && ! thinWall ) {

			if ( side > 0.0 ) {

				${Ne}( &result, materialIndex );

			} else {

				${qe}( &result, materialIndex );

			}

		}

		return result;

	}

`,Gi=M`

	fn getFogShadowDistance( maxDist: f32 ) -> f32 {

		return select( maxDist, 0.0, maxDist >= ${Cu} );

	}

`,Qr=M`

	fn getShadowMediumDepth( stack: ${L}, maxDist: f32 ) -> vec3f {

		return ${he}( stack ).extinction * ${Gi}( maxDist );

	}

`,Xr=M`

	fn getShadowTransmittance( depth: vec3f, occlusion: f32 ) -> vec3f {

		return ( 1.0 - occlusion ) * exp( - max( depth, vec3f( 0.0 ) ) );

	}

`,qi=M`

	fn getMediumChannelPdf( throughput: vec3f, albedo: vec3f ) -> vec3f {

		let weights = abs( throughput * albedo );
		let weightSum = weights.r + weights.g + weights.b;
		if ( weightSum > 0.0 ) {

			return weights / weightSum;

		}

		return vec3f( 1.0 / 3.0 );

	}

`,Yo=M`

	fn sampleMediumDistance( medium: ${k}, channelPdf: vec3f, u: vec2f ) -> f32 {

		var channel = 2u;
		if ( u.x < channelPdf.r ) {

			channel = 0u;

		} else if ( u.x < channelPdf.r + channelPdf.g ) {

			channel = 1u;

		}

		// a channel with no extinction never scatters, and WGSL doesn't guarantee an infinite quotient
		let extinction = medium.extinction[ channel ];
		if ( extinction <= 0.0 ) {

			return ${Y};

		}

		return - log( 1.0 - u.y ) / extinction;

	}

`,Zo=M`

	fn getMediumDistancePdf( medium: ${k}, dist: f32, scattered: bool ) -> vec3f {

		let transmittance = exp( - medium.extinction * dist );
		return select( transmittance, medium.extinction * transmittance, scattered );

	}

`,pt=M`

	fn sampleFogDistance( medium: ${k}, throughput: vec3f, u: vec2f ) -> f32 {

		if ( medium.scatters == 0u || medium.subsurface != 0u ) {

			return 0.0;

		}

		return ${Yo}( medium, ${qi}( throughput, medium.albedo ), u );

	}

`,Yr=M`

	fn getMediumSegmentWeight( medium: ${k}, throughput: vec3f, scatterDist: f32, surfaceDist: f32 ) -> vec3f {

		if ( medium.scatters == 0u ) {

			return exp( - medium.extinction * surfaceDist );

		}

		if ( scatterDist <= 0.0 ) {

			return vec3f( 1.0 );

		}

		let scattered = scatterDist < surfaceDist;
		let segmentDist = select( surfaceDist, scatterDist, scattered );
		let transmittance = exp( - medium.extinction * segmentDist );
		let distancePdf = dot( ${qi}( throughput, medium.albedo ), ${Zo}( medium, segmentDist, scattered ) );
		if ( distancePdf <= 0.0 ) {

			return vec3f( 0.0 );

		}

		return select( transmittance, medium.albedo * medium.extinction * transmittance, scattered ) / distancePdf;

	}

`,Zr=M`

	fn walkMediumStep(
		medium: ${k}, throughput: vec3f, maxSubsurfaceBounces: u32,
		ray: ptr<function, ${jo}>, hitResult: ptr<function, ${Mu}>,
		weight: ptr<function, vec3f>, subsurfaceBounces: ptr<function, u32>,
	) -> u32 {

		// only trace up to the sampled scatter event
		let channelPdf = ${qi}( throughput, medium.albedo );
		let scatterDist = ${Yo}( medium, channelPdf, ${C}( ${Me} ) );
		ray.maxDist = scatterDist;

		let didHit = ${Nu}( *ray, hitResult );
		let surfaceDist = select( ${Y}, hitResult.dist, didHit );

		let scattered = scatterDist < surfaceDist;
		let segmentDist = select( surfaceDist, scatterDist, scattered );
		let transmittance = exp( - medium.extinction * segmentDist );
		let distancePdf = dot( channelPdf, ${Zo}( medium, segmentDist, scattered ) );
		if ( distancePdf <= 0.0 ) {

			return ${mt}u;

		}

		if ( ! scattered ) {

			// reaching the surface, weighted by the chance of not scattering before it
			*weight = transmittance / distancePdf;
			return ${Ot}u;

		}

		*weight = medium.albedo * medium.extinction * transmittance / distancePdf;
		ray.origin += ray.direction * scatterDist;
		ray.direction = ${ut}( ray.direction, medium.anisotropy, ${C}( ${it} ) );

		// capped separately from bounces, and ends once the throughput is negligible
		*subsurfaceBounces += 1u;
		let walkThroughput = throughput * ( *weight );
		if ( *subsurfaceBounces >= maxSubsurfaceBounces || max( max( walkThroughput.r, walkThroughput.g ), walkThroughput.b ) < ${_u} ) {

			return ${mt}u;

		}

		return ${Au}u;

	}

`;import{proxy as qt,proxyFn as jt,contextProxy as Zi,contextProxyFn as ie,wgslTagFn as yn,rayStruct as bn}from"three-mesh-bvh/webgpu";import{ColorManagement as Pu,LinearSRGBColorSpace as Lu}from"three/webgpu";import{wgslFn as H,mat3 as ku}from"three/tsl";import{wgslFn as je}from"three/tsl";var Ke=je(`

	fn ggxDirection( incidentDir: vec3f, alpha: vec2f, uv: vec2f ) -> vec3f {

		// Implementation from reference [1]
		// stretch view
		let V = normalize( vec3f( alpha * incidentDir.xy, incidentDir.z ) );

		// orthonormal basis
		var T1: vec3f;
		if ( V.z < 0.9999 ) {

			T1 = normalize( cross( V, vec3( 0.0, 0.0, 1.0 ) ) );

		} else {

			T1 = vec3( 1.0, 0.0, 0.0 );

		}

		let T2 = cross( T1, V );

		// sample point with polar coordinates (r, phi)
		let a = 1.0 / ( 1.0 + V.z );
		let r = sqrt( uv.x );
		var phi: f32;
		if ( uv.y < a ) {

			phi = uv.y / a * PI;

		} else {

			phi = PI + ( uv.y - a ) / ( 1.0 - a ) * PI;

		}

		let P1 = r * cos( phi );
		var P2 = r * sin( phi );
		if ( uv.y >= a ) {

			P2 *= V.z;

		}

		// compute normal
		var N = P1 * T1 + P2 * T2 + V * sqrt( max( 0.0, 1.0 - P1 * P1 - P2 * P2 ) );

		// unstretch
		N = normalize( vec3( alpha * N.xy, max( 0.0, N.z ) ) );

		return N;

	}

`,[b]),Eu=je(`

	fn ggxLambda( V: vec3f, alpha: vec2f ) -> f32 {

		let alphaT = alpha.x;
		let alphaB = alpha.y;

		// abs v.z to support transmitted rays
		let NdotV = max( abs( V.z ), MIN_INCIDENT_COS );
		let cos2 = NdotV * NdotV;
		let t = ( alphaT * alphaT * V.x * V.x + alphaB * alphaB * V.y * V.y ) / cos2;
		let numerator = - 1.0 + sqrt( 1.0 + t );
		return numerator / 2.0;

	}

`,[b]),Jr=je(`

	fn ggxShadowMaskG1( V: vec3f, alpha: vec2f ) -> f32 {

		// TODO: this could be collapsed to a simpler form as an optimization
		return 1.0 / ( 1.0 + ggxLambda( V, alpha ) );

	}

`,[Eu]),Jo=je(`

	fn ggxSmithVisibility( V: vec3f, L: vec3f, alpha: vec2f ) -> f32 {

		let alphaT = alpha.x;
		let alphaB = alpha.y;

		let NdotV = max( V.z, MIN_INCIDENT_COS );
		let NdotL = max( L.z, MIN_INCIDENT_COS );

		let TdotV = V.x;
		let TdotL = L.x;

		let BdotV = V.y;
		let BdotL = L.y;

		let GGXV = NdotL * length( vec3f( alphaT * TdotV, alphaB * BdotV, NdotV ) );
		let GGXL = NdotV * length( vec3f( alphaT * TdotL, alphaB * BdotL, NdotL ) );

		return 0.5 / ( GGXV + GGXL );

	}

`,[b]),Vt=je(`

	fn ggxDistribution( H: vec3f, alpha: vec2f ) -> f32 {

		let alphaT = alpha.x;
		let alphaB = alpha.y;

		let NdotH = H.z;
		let TdotH = H.x;
		let BdotH = H.y;

		let a2 = alphaT * alphaB;
		let v = vec3f( alphaB * TdotH, alphaT * BdotH, a2 * NdotH );
		let v2 = dot( v, v );
		let w2 = a2 / v2;

		return a2 * w2 * w2 / PI;

	}

`,[b]),Qe=je(`

	fn ggxReflectionAdjustedPDF( V: vec3f, H: vec3f, alpha: vec2f ) -> f32 {

		let NdotV = max( V.z, MIN_INCIDENT_COS );
		let D = ggxDistribution( H, alpha );
		let G1 = ggxShadowMaskG1( V, alpha );

		return D * G1 / ( 4 * NdotV );

	}
`,[Vt,Jr]),ea=je(`

	fn ggxRefractionAdjustedPDF( V: vec3f, L: vec3f, H: vec3f, alpha: vec2f, eta: f32 ) -> f32 {

		let NdotV = max( V.z, MIN_INCIDENT_COS );
		let HdotV = dot( V, H );
		let HdotL = dot( L, H );
		let D = ggxDistribution( H, alpha );
		let G1 = ggxShadowMaskG1( V, alpha );

		let denom = eta * HdotV + HdotL;
		return D * G1 * abs( HdotV ) * abs( HdotL ) / ( NdotV * denom * denom );

	}
`,[Vt,Jr]);import{wgslTagFn as ae,contextProxy as rn,contextProxyFn as Xe}from"three-mesh-bvh/webgpu";var Bu=Xe("shadingModel.materialGraphs.evaluateFn"),en=ae`

	fn ensureValidReflectionNormal( n: vec3f, ng: vec3f, i: vec3f ) -> vec3f {

		// reflected ray
		let R = 2.0 * dot( n, i ) * n - i;

		let Iz = dot( i, ng );

		// reflection rays may always be at least as shallow as the incoming ray
		let threshold = min( 0.9 * Iz, 0.01 );
		if ( dot( ng, R ) >= threshold ) {

			return n;

		}

		// Form coordinate system with Ng as the Z axis and N inside the X-Z-plane.
   		// The X axis is found by normalizing the component of N that's orthogonal to Ng.
   		// The Y axis isn't actually needed.
		let orthoN = n - dot( n, ng ) * ng;
		let orthoLen = length( orthoN );
		let X = select( n, orthoN / orthoLen, orthoLen != 0.0 );

		// Calculate N.z and N.x in the local coordinate system.
		//
		// The goal of this computation is to find a N' that is rotated towards Ng just enough
   		// to lift R' above the threshold (here called t), therefore dot(R', Ng) = t.
		//
		// See the Blender implementation for a full description of the solution.
		let Ix = dot( i, X );

		let a = Ix * Ix + Iz * Iz;
		let b = 2.0 * ( a + Iz * threshold );
		let c = ( threshold + Iz ) * ( threshold + Iz );

		// only one root is valid; the sign of Ix selects it
		var Nz2: f32;
		if ( Ix < 0.0 ) {

			Nz2 = 0.25 * ( b + sqrt( max( b * b - 4.0 * a * c, 0.0 ) ) ) / a;

		} else {

			Nz2 = 0.25 * ( b - sqrt( max( b * b - 4.0 * a * c, 0.0 ) ) ) / a;

		}

		let Nx = sqrt( max( 1.0 - Nz2, 0.0 ) );
		let Nz = sqrt( max( Nz2, 0.0 ) );

		return Nx * X + Nz * ng;

	}

`,tn=ae`

	fn ensureValidViewNormal( n: vec3f, ng: vec3f, view: vec3f ) -> vec3f {

		// ensure the view is at least slightly above the surface normal hemisphere
		const MIN_VIEW_COS = 1e-6;

		// if we're positive already then early out
		let c = dot( n, view );
		if ( c > MIN_VIEW_COS ) {

			return n;

		}

		// perpendicular vector to normal and view
		var perp = n - c * view;
		let perpLen = length( perp );

		// if we reach here that means that he view is nearly the opposite direction and
		// we can't derive plan to rotate on towards the view, so just use the geometry
		// normal. This could likely only really happen with a severe normal map application.
		if ( perpLen <= 1e-6 ) {

			return ng;

		}

		perp = perp / perpLen;

		// rotate the normal to be at larger than the above threshold - pythagorean
		// theorem for generating normal with threshold*view component
		return MIN_VIEW_COS * view + sqrt( 1.0 - MIN_VIEW_COS * MIN_VIEW_COS ) * perp;

	}

`,ra=3402823466e29,an=({materialStruct:l,surfaceRecordStruct:e,attributesStruct:t,getVertex:r,objectsStorage:a,sampleTexel:i,getTextureSize:o,getUvFromChannel:n,getColor:s})=>ae`
	${[b]}
	fn getSurfaceRecord(
		material: ${l},
		objectColor: vec4f,
		vertexData: ${t},
		hit: ${R},
		view: vec3f,
		blurRoughness: f32,
	) -> ${e} {

		let side = hit.side;
		let faceNormal = hit.normal;

		var surf: ${e};

		// "faceNormal" is provided on the hit side so flip it back to the geometric side
		var normal = faceNormal * side;
		if ( material.flatShading == 0 ) {

			normal = normalize( vertexData.normal.xyz );

		}

		var baseNormal = normal;
		if ( material.normalMap != -1 ) {

			// some provided tangents can be malformed (0, 0, 0) causing the normal to be degenerate
			// resulting in NaNs and slow path tracing.
			if ( length( vertexData.tangent.xyz ) > 0.0 && vertexData.tangent.w != 0.0 ) {

				// TODO: consider re-orthonormalizing against the normal here since attribute
				// interpolation could result in drift.
				let tangent = normalize( vertexData.tangent.xyz );
				let bitangent = normalize( cross( baseNormal, tangent ) * vertexData.tangent.w );
				let vTBN = mat3x3f( tangent, bitangent, baseNormal );

				let uvPrime = material.normalMapTransform * vec3( ${n}( vertexData,material.normalMap ), 1.0 );
				var texNormal = ${i}( uvPrime.xy,material.normalMap, 0 ).xyz;
				texNormal = texNormal * 2.0 - 1.0;
				texNormal = texNormal * vec3f( material.normalScale, 1.0 );
				normal = normalize( vTBN * texNormal );

			}

		} else if ( material.bumpMap != -1 ) {

			// "Bump Mapping Unparametrized Surfaces on the GPU" by Morten S. Mikkelsen, as in three.js, with the
			// triangle's edges in place of the screen-space derivatives
			// https://mmikk.github.io/papers3d/mm_sfgrad_bump.pdf
			let objectInfo = ${a}[ hit.objectIndex ];
			let a0 = ${r}( hit.indices.x, objectInfo.attributesOffset );
			let a1 = ${r}( hit.indices.y, objectInfo.attributesOffset );
			let a2 = ${r}( hit.indices.z, objectInfo.attributesOffset );

			// the triangle's edges in world space, and in the bump map's uv space
			let sigmaX = ( objectInfo.matrixWorld * vec4f( a1.position.xyz - a0.position.xyz, 0.0 ) ).xyz;
			let sigmaY = ( objectInfo.matrixWorld * vec4f( a2.position.xyz - a0.position.xyz, 0.0 ) ).xyz;
			let uv0 = ( material.bumpMapTransform * vec3f( ${n}( a0, material.bumpMap ), 1.0 ) ).xy;
			let uv1 = ( material.bumpMapTransform * vec3f( ${n}( a1, material.bumpMap ), 1.0 ) ).xy;
			let uv2 = ( material.bumpMapTransform * vec3f( ${n}( a2, material.bumpMap ), 1.0 ) ).xy;

			// the height gradient in uv space, with central differences one texel apart
			let uv = ( material.bumpMapTransform * vec3f( ${n}( vertexData, material.bumpMap ), 1.0 ) ).xy;
			let texelSize = 1.0 / ${o}( material.bumpMap );
			let dx = vec2f( texelSize.x, 0.0 );
			let dy = vec2f( 0.0, texelSize.y );
			let gradU = ( ${i}( uv + dx, material.bumpMap, 0 ).x - ${i}( uv - dx, material.bumpMap, 0 ).x ) / ( 2.0 * texelSize.x );
			let gradV = ( ${i}( uv + dy, material.bumpMap, 0 ).x - ${i}( uv - dy, material.bumpMap, 0 ).x ) / ( 2.0 * texelSize.y );

			// bumpScale is a height in local units, so it follows the object's scale along the normal
			let scale = material.bumpScale * length( ( transpose( objectInfo.matrixWorld ) * vec4f( baseNormal, 0.0 ) ).xyz );
			let dBx = scale * dot( vec2f( gradU, gradV ), uv1 - uv0 );
			let dBy = scale * dot( vec2f( gradU, gradV ), uv2 - uv0 );

			let R1 = cross( sigmaY, baseNormal );
			let R2 = cross( baseNormal, sigmaX );
			let det = dot( sigmaX, R1 );
			let grad = sign( det ) * ( dBx * R1 + dBy * R2 );
			normal = normalize( abs( det ) * baseNormal - grad );

		}

		normal *= side;

		// the object and vertex colors tint the material's color, applied after the material graphs
		var albedo = vec4( material.color, material.opacity );
		var tint = objectColor;
		if ( material.vertexColors == 1 ) {

			tint *= ${s}( vertexData );

		}

		if ( material.map != -1 ) {

			let uvPrime = material.mapTransform * vec3f( ${n}( vertexData,material.map ), 1 );
			albedo *= ${i}( uvPrime.xy,material.map, 0 );

		}

		if ( material.alphaMap != -1 ) {

			let uvPrime = material.alphaMapTransform * vec3f( ${n}( vertexData,material.alphaMap ), 1 );
			albedo.a *= ${i}( uvPrime.xy,material.alphaMap, 0 ).g;

		}

		var roughness = material.roughness;
		if ( material.roughnessMap != -1 ) {

			let uvPrime = material.roughnessMapTransform * vec3f( ${n}( vertexData,material.roughnessMap ), 1 );
			let texColor = ${i}( uvPrime.xy,material.roughnessMap, 0 );
			roughness *= texColor.g;

		}

		var metalness = material.metalness;
		if ( material.metalnessMap != -1 ) {

			let uvPrime = material.metalnessMapTransform * vec3f( ${n}( vertexData,material.metalnessMap ), 1 );
			let texColor = ${i}( uvPrime.xy,material.metalnessMap, 0 );
			metalness *= texColor.b;

		}

		var emission = material.emissiveIntensity * material.emissive;
		if ( material.emissiveMap != -1 ) {

			let uvPrime = material.emissiveMapTransform * vec3f( ${n}( vertexData,material.emissiveMap ), 1 );
			let texColor = ${i}( uvPrime.xy,material.emissiveMap, 0 );
			emission *= texColor.rgb;

		}

		${x("TRANSMISSION")`
			surf.transmission = material.transmission;
			if ( material.transmissionMap != -1 ) {

				let uvPrime = material.transmissionMapTransform * vec3f( ${n}( vertexData,material.transmissionMap ), 1 );
				let texColor = ${i}( uvPrime.xy,material.transmissionMap, 0 );
				surf.transmission *= texColor.r;

			}

			surf.thinWall = material.thinWall == 1;
			surf.dispersion = material.dispersion;
		`}

		${x("CLEARCOAT")`
			surf.clearcoat = material.clearcoat;
			if ( material.clearcoatMap != -1 ) {

				let uvPrime = material.clearcoatMapTransform * vec3f( ${n}( vertexData,material.clearcoatMap ), 1 );
				let texColor = ${i}( uvPrime.xy,material.clearcoatMap, 0 );
				surf.clearcoat *= texColor.r;

			}

			surf.clearcoatRoughness = material.clearcoatRoughness;
			if ( material.clearcoatRoughnessMap != -1 ) {

				let uvPrime = material.clearcoatRoughnessMapTransform * vec3f( ${n}( vertexData,material.clearcoatRoughnessMap ), 1 );
				let texColor = ${i}( uvPrime.xy,material.clearcoatRoughnessMap, 0 );
				surf.clearcoatRoughness *= texColor.g;

			}

			var clearcoatNormal = baseNormal;
			if ( material.clearcoatNormalMap != -1 ) {

				// some provided tangents can be malformed (0, 0, 0) causing the normal to be degenerate
				// resulting in NaNs and slow path tracing.
				if ( length( vertexData.tangent.xyz ) > 0.0 && vertexData.tangent.w != 0.0 ) {

					// TODO: consider re-orthonormalizing against the normal here since attribute
					// interpolation could result in drift.
					let tangent = normalize( vertexData.tangent.xyz );
					let bitangent = normalize( cross( baseNormal, tangent ) * vertexData.tangent.w );
					let vTBN = mat3x3f( tangent, bitangent, baseNormal );

					let uvPrime = material.clearcoatNormalMapTransform * vec3( ${n}( vertexData,material.clearcoatNormalMap ), 1.0 );
					var texNormal = ${i}( uvPrime.xy,material.clearcoatNormalMap, 0 ).xyz;
					texNormal = texNormal * 2.0 - 1.0;
					texNormal = texNormal * vec3f( material.clearcoatNormalScale, 1.0 );
					clearcoatNormal = normalize( vTBN * texNormal );

				}

			}

			surf.clearcoatNormal = clearcoatNormal * side;
		`}

		${x("SHEEN")`
			surf.sheen = material.sheen;
			surf.sheenColor = material.sheenColor;
			if ( material.sheenColorMap != -1 ) {

				let uvPrime = material.sheenColorMapTransform * vec3f( ${n}( vertexData,material.sheenColorMap ), 1 );
				let texColor = ${i}( uvPrime.xy,material.sheenColorMap, 0 );
				surf.sheenColor *= texColor.rgb;

			}

			surf.sheenRoughness = material.sheenRoughness;
			if ( material.sheenRoughnessMap != -1 ) {

				let uvPrime = material.sheenRoughnessMapTransform * vec3f( ${n}( vertexData,material.sheenRoughnessMap ), 1 );
				let texColor = ${i}( uvPrime.xy,material.sheenRoughnessMap, 0 );
				surf.sheenRoughness *= texColor.a;

			}
		`}

		// without iridescence these stay zero, so the film mix in the specular lobe drops out
		${x("IRIDESCENCE")`
			surf.iridescence = material.iridescence;
			if ( material.iridescenceMap != -1 ) {

				let uvPrime = material.iridescenceMapTransform * vec3f( ${n}( vertexData,material.iridescenceMap ), 1 );
				let texColor = ${i}( uvPrime.xy,material.iridescenceMap, 0 );
				surf.iridescence *= texColor.r;

			}

			surf.iridescenceIor = material.iridescenceIor;
			surf.iridescenceThickness = material.iridescenceThicknessMaximum;
			if ( material.iridescenceThicknessMap != -1 ) {

				let uvPrime = material.iridescenceThicknessMapTransform * vec3f( ${n}( vertexData,material.iridescenceThicknessMap ), 1 );
				let texColor = ${i}( uvPrime.xy,material.iridescenceThicknessMap, 0 );

				surf.iridescenceThickness = mix(
					material.iridescenceThicknessMinimum,
					material.iridescenceThicknessMaximum,
					texColor.g,
				);

			}
		`}

		var specularColor = material.specularColor;
		if ( material.specularColorMap != -1 ) {

			let uvPrime = material.specularColorMapTransform * vec3f( ${n}( vertexData,material.specularColorMap ), 1 );
			let texColor = ${i}( uvPrime.xy,material.specularColorMap, 0 );
			specularColor *= texColor.rgb;

		}

		var specularIntensity = material.specularIntensity;
		if ( material.specularIntensityMap != -1 ) {

			let uvPrime = material.specularIntensityMapTransform * vec3f( ${n}( vertexData,material.specularIntensityMap ), 1 );
			let texColor = ${i}( uvPrime.xy,material.specularIntensityMap, 0 );
			specularIntensity *= texColor.a;

		}

		// without anisotropy the strength stays zero and the frame follows the normal
		${x("ANISOTROPY")`
			// extract the anisotropy magnitude vector in tangent space
			surf.anisotropyVector = material.anisotropy * vec2f( cos( material.anisotropyRotation ), sin( material.anisotropyRotation ) );
			if ( material.anisotropyMap != -1 ) {

				let uvPrime = material.anisotropyMapTransform * vec3f( ${n}( vertexData,material.anisotropyMap ), 1.0 );
				let aniTex = ${i}( uvPrime.xy,material.anisotropyMap, 0 );

				// map rg encode the direction ([-1,1]), b the strength; rotate + scale by the material anisotropy.
				let mapDir = aniTex.rg * 2.0 - vec2f( 1.0 );
				let mapStr = aniTex.b;
				let mapLen = length( mapDir );
				if ( mapLen > EPSILON ) {

					surf.anisotropyVector = mat2x2f(
						surf.anisotropyVector.x, surf.anisotropyVector.y,
						- surf.anisotropyVector.y, surf.anisotropyVector.x
					) * mapStr * mapDir / mapLen;

				}

			}
		`}

		surf.volumeParticle = false;
		surf.faceNormal = faceNormal;
		surf.normal = normal;

		surf.metalness = metalness;
		surf.diffuseRoughness = material.diffuseRoughness;
		surf.color = albedo.rgb;
		surf.emission = emission;
		surf.opacity = albedo.a;
		surf.roughness = roughness;

		surf.ior = material.ior;

		surf.specularColor = specularColor;
		surf.specularIntensity = specularIntensity;

		// node material graphs replace the surface values. A point a graph discards passes through
		// TODO: build three.js' "setupDiffuseColor" in the graphs now that they can discard, so its color cascade applies
		var discarded = false;
		${x("MATERIAL_GRAPHS")`
			${Bu}( hit, vertexData, view, &surf, &discarded );
		`}

		surf.normal = ${tn}( surf.normal, faceNormal, view );
		surf.normal = ${en}( surf.normal, faceNormal, view );

		var surfaceBasis = ${We}( surf.normal );
		${x("ANISOTROPY")`
			// adjust the surface basis to be oriented along the anisotropic vector, after the graphs that may replace it.
			// The strength is saturated as in three.js
			let anisotropyLength = length( surf.anisotropyVector );
			surf.anisotropy = saturate( anisotropyLength );
			if ( anisotropyLength > 0.0 && length( vertexData.tangent.xyz ) > 0.0 && vertexData.tangent.w != 0.0 ) {

				let anisotropyDir = surf.anisotropyVector / anisotropyLength;

				// re-orthonormalize the tangent against the shading normal so the frame stays orthonormal -
				// normal map adjustments will cause the normal and tangent to become non-orthonormal.
				let tangent = normalize( vertexData.tangent.xyz - surf.normal * dot( surf.normal, vertexData.tangent.xyz ) );
				let bitangent = cross( surf.normal, tangent ) * vertexData.tangent.w;

				surfaceBasis = mat3x3f(
					tangent * anisotropyDir.x + bitangent * anisotropyDir.y,
					bitangent * anisotropyDir.x - tangent * anisotropyDir.y,
					surf.normal
				);

			}
		`}

		// discarded and alpha tested surfaces below the cutoff are passed, like in "getHitOpacity"
		surf.color *= tint.rgb;
		let opacity = surf.opacity * tint.a;
		let alphaTested = discarded || opacity < material.alphaTest;
		surf.opacity = select( select( 1.0, opacity, material.transparent != 0 ), 0.0, alphaTested );
		surf.matte = material.matte != 0;

		let minRoughness = max( MIN_ROUGHNESS, blurRoughness );
		surf.roughness = clamp( surf.roughness, minRoughness, 1.0 );
		${x("SHEEN")`
			surf.sheenRoughness = clamp( surf.sheenRoughness, minRoughness, 1.0 );
		`}

		// frontFace is used to determine transmissive properties and PDF. If no transmission is used
		// then we can just always assume this is a front face.
		surf.frontFace = side == 1.0 || surf.transmission == 0.0;
		if ( surf.thinWall || surf.frontFace ) {

			surf.eta = 1.0 / surf.ior;

		} else {

			surf.eta = surf.ior;

		}
		surf.f0 = ${q}( surf.eta );

		// get the normal frames
		surf.normalBasis = surfaceBasis;
		surf.normalInvBasis = ${Pi}( surf.normalBasis );

		// the clearcoat's normal checks, roughness clamp and frame, after the graphs as for the base surface
		${x("CLEARCOAT")`
			surf.clearcoatNormal = ${tn}( surf.clearcoatNormal, faceNormal, view );
			surf.clearcoatNormal = ${en}( surf.clearcoatNormal, faceNormal, view );
			surf.clearcoatRoughness = clamp( surf.clearcoatRoughness, minRoughness, 1.0 );
			surf.clearcoatBasis = ${We}( surf.clearcoatNormal );
			surf.clearcoatInvBasis = ${Pi}( surf.clearcoatBasis );
		`}

		return surf;
	}

`,Gx=H(`

	fn diffuseBrdf( NdotV: f32, NdotL: f32, VdotH: f32, surf: SurfaceRecord ) -> vec3f {

		// https://blog.selfshadow.com/publications/s2015-shading-course/burley/s2015_pbs_disney_bsdf_notes.pdf
		// See equation (4)

		let fl = schlickFresnel( NdotL, 0.0 );
		let fv = schlickFresnel( NdotV, 0.0 );

		let alpha = surf.roughness * surf.roughness;
		let bias = mix( 0.0, 0.5, alpha ) - 1;
		let energyFactor = mix( 1.0, 1.0 / 1.51, alpha );

		let rr = 2.0 * alpha * VdotH * VdotH;
		let retro = rr * ( fl + fv + fl * fv * ( rr + 2.0 * bias ) );
		let fresnel = ( 1.0 + bias * fl ) * ( 1.0f + bias * fv );

		// TODO: subsurface approx?

		return energyFactor * ( surf.color / PI ) * ( retro + fresnel );

	}

`,[b,ue,Q]),qx=H(`

	fn lambertBrdf( NdotV: f32, NdotL: f32, VdotH: f32, surf: SurfaceRecord ) -> vec3f {

		return surf.color / PI;

	}

`,[b,Q]),Ki=H(`

	fn specularBrdf( V: vec3f, L: vec3f, H: vec3f, alpha: vec2f ) -> vec3f {

		let alphaT = alpha.x;
		let alphaB = alpha.y;

		let Vis = ggxSmithVisibility( V, L, alpha );
		let D = ggxDistribution( H, alpha );

		return vec3f( D * Vis );

	}

`,[Jo,Vt]),gt=H(`

	fn isMatchedIor( eta: f32 ) -> bool {

		return abs( eta - 1.0 ) < EPSILON;

	}

`,[b]),Qi=H(`

	fn specularBtdf( V: vec3f, L: vec3f, H: vec3f, alpha: vec2f, eta: f32 ) -> vec3f {

		let NdotV = V.z;
		let NdotL = L.z;
		let HdotV = dot( V, H );
		let HdotL = dot( L, H );

		// Heaviside function for G term
		if ( NdotV * HdotV < 0.0 || NdotL * HdotL < 0.0 || HdotV * HdotL > 0.0 ) {

			return vec3f( 0.0 );

		}

		let G1_i = ggxShadowMaskG1( V, alpha );
		let G1_o = ggxShadowMaskG1( L, alpha );

		// separable G2 product, no height correlation
		let denom = eta * HdotV + HdotL;
		let Vis = G1_i * G1_o * abs( HdotV ) * abs( HdotL ) /
			( abs( NdotV ) * abs( NdotL ) * denom * denom );

		let F = dielectricFresnel( abs( HdotV ), eta );

		let D = ggxDistribution( H, alpha );

		return vec3f( ( 1 - F ) * D * Vis );

	}

`,[Jr,Vt,Ge]),aa=H(`

	fn thinWallTransmissionRoughness( alpha: f32, eta: f32 ) -> f32 {

		let t = 3.4 * ( eta - 1.0 ) * ( eta - 0.5 ) * ( eta - 0.5 ) / ( eta * eta * eta );
		return saturate( alpha * sqrt( max( t, 0.0 ) ) );

	}

`),ia=380,sa=780,sn=`
	const WAVELENGTH_FIT_A = 21.71348444564851;
	const WAVELENGTH_FIT_X0 = 0.5554867905834258;
	const WAVELENGTH_FIT_Y0 = 0.021659159132699574;
	const WAVELENGTH_FIT_N = 0.9707633294863183;
`,oa=H(`

	fn sampleDispersionWavelength( rand: f32 ) -> f32 {

		${sn}
		let r = WAVELENGTH_FIT_N * rand + WAVELENGTH_FIT_Y0;
		let micrometers = - log( 1.0 / r - 1.0 ) / WAVELENGTH_FIT_A + WAVELENGTH_FIT_X0;
		return clamp( 1000.0 * micrometers, ${ia}.0, ${sa}.0 );

	}

`),Ou=H(`

	fn dispersionWavelengthPdf( wavelength: f32 ) -> f32 {

		${sn}
		let cdf = 1.0 / ( 1.0 + exp( - WAVELENGTH_FIT_A * ( wavelength / 1000.0 - WAVELENGTH_FIT_X0 ) ) );
		let range = ( ${sa}.0 - ${ia}.0 ) / 1000.0;
		return WAVELENGTH_FIT_A * cdf * ( 1.0 - cdf ) * range / WAVELENGTH_FIT_N;

	}

`),Hu=H(`

	fn dispersionIor( ior: f32, dispersion: f32, wavelength: f32 ) -> f32 {

		let nd = max( ior, 1.0 );
		let scale = ( nd - 1.0 ) * max( dispersion, 0.0 ) / 20.0;
		let lambda = clamp( wavelength, ${ia}.0, ${sa}.0 );
		return max( nd + scale * ( 523655.0 / ( lambda * lambda ) - 1.5168 ), 1.0 );

	}

`),De=rn("shadingModel.storage.materials"),ta=Xe("bvhData.fns.sampleTrianglePoint"),Wt=Xe("shadingModel.fns.sampleTexel"),Gt=Xe("bvhData.fns.getUvFromChannel"),zu=Xe("bvhData.fns.getColor"),on=ae`

	fn getHitOpacity( materialIndex: u32, objectAlpha: f32, indices: vec3u, attributesOffset: u32, barycoord: vec3f, side: f32 ) -> f32 {

		let material = &${De}[ materialIndex ];
		if ( side != 0.0 && material.side != 0.0 && side != material.side ) {

			return 0.0;

		}

		if ( material.transparent == 0 && material.alphaTest <= 0.0 ) {

			return 1.0;

		}

		let vertex = ${ta}( barycoord, indices, attributesOffset );
		var opacity = material.opacity * objectAlpha;
		if ( material.vertexColors == 1 ) {

			opacity *= ${zu}( vertex ).a;

		}

		if ( material.map != - 1 ) {

			let uv = ${Gt}( vertex, material.map );
			// TODO: the transform is read by index to work around a WebKit bug, which fails to compile a
			// matrix read through a storage pointer times a vector. Use "material" once it's fixed.
			let uvPrime = ${De}[ materialIndex ].mapTransform * vec3f( uv, 1 );
			opacity *= ${Wt}( uvPrime.xy, material.map, 0 ).a;

		}

		if ( material.alphaMap != - 1 ) {

			let uv = ${Gt}( vertex, material.alphaMap );
			let uvPrime = ${De}[ materialIndex ].alphaMapTransform * vec3f( uv, 1 );
			opacity *= ${Wt}( uvPrime.xy, material.alphaMap, 0 ).g;

		}

		// alpha tested surfaces below the cutoff are passed, and opaque alpha tested surfaces are fully opaque
		if ( opacity < material.alphaTest ) {

			return 0.0;

		}

		return select( 1.0, opacity, material.transparent != 0 );

	}

`,nn=ae`

	fn getHitTransmission( materialIndex: u32, indices: vec3u, attributesOffset: u32, barycoord: vec3f ) -> f32 {

		let material = &${De}[ materialIndex ];
		if ( material.transmission == 0.0 ) {

			return 0.0;

		}

		let vertex = ${ta}( barycoord, indices, attributesOffset );
		var transmission = material.transmission;
		if ( material.transmissionMap != - 1 ) {

			// the transform is read by index, as in "getHitOpacity"
			let uv = ${Gt}( vertex, material.transmissionMap );
			let uvPrime = ${De}[ materialIndex ].transmissionMapTransform * vec3f( uv, 1 );
			transmission *= ${Wt}( uvPrime.xy, material.transmissionMap, 0 ).r;

		}

		var metalness = material.metalness;
		if ( material.metalnessMap != - 1 ) {

			let uv = ${Gt}( vertex, material.metalnessMap );
			let uvPrime = ${De}[ materialIndex ].metalnessMapTransform * vec3f( uv, 1 );
			metalness *= ${Wt}( uvPrime.xy, material.metalnessMap, 0 ).b;

		}

		return transmission * ( 1.0 - metalness );

	}

`,Ut=rn("bvhData.storage.objects"),Vu=Xe("shadingModel.fns.getSurfaceRecord"),Uu=Xe("shadingModel.materialGraphs.hasEmissionFn"),ln=ae`

	fn getHitEmission( objectIndex: u32, indices: vec3u, barycoord: vec3f, side: f32, faceNormal: vec3f, view: vec3f ) -> vec3f {

		let materialIndex = ${Ut}[ objectIndex ].materialIndex;
		let attributesOffset = ${Ut}[ objectIndex ].attributesOffset;
		let material = &${De}[ materialIndex ];
		if ( material.side != 0.0 && side != material.side ) {

			return vec3f( 0.0 );

		}

		// an emission graph runs with the rest of the material, at the point as a hit
		// TODO: only evaluate the graph fields the emission uses rather than the full surface record
		${x("MATERIAL_GRAPHS")`
			if ( ${Uu}( material.graphIndex ) ) {

				var hit: ${R};
				hit.barycoord = barycoord;
				hit.objectIndex = i32( objectIndex );
				hit.normal = faceNormal;
				hit.side = side;
				hit.indices = indices;

				var vertexData = ${ta}( barycoord, indices, attributesOffset );
				let matrixWorld = ${Ut}[ objectIndex ].matrixWorld;
				vertexData.normal = normalize( transpose( ${Ut}[ objectIndex ].inverseMatrixWorld ) * vec4f( vertexData.normal.xyz, 0.0 ) );
				vertexData.tangent = vec4f( ( matrixWorld * vec4f( vertexData.tangent.xyz, 0.0 ) ).xyz, vertexData.tangent.w );
				vertexData.position = ( matrixWorld * vec4f( vertexData.position, 1.0 ) ).xyz;

				let objectColor = ${Ut}[ objectIndex ].color;
				return ${Vu}( ${De}[ materialIndex ], objectColor, vertexData, hit, view, 0.0 ).emission;

			}
		`}

		var emission = material.emissiveIntensity * material.emissive;
		if ( material.emissiveMap != - 1 ) {

			let vertex = ${ta}( barycoord, indices, attributesOffset );
			let uv = ${Gt}( vertex, material.emissiveMap );
			let uvPrime = ${De}[ materialIndex ].emissiveMapTransform * vec3f( uv, 1.0 );
			emission *= ${Wt}( uvPrime.xy, material.emissiveMap, 0.0 ).rgb;

		}

		return emission;

	}

`,cn=ae`

	fn applyDispersion( surf: ptr<function, SurfaceRecord>, wavelength: f32 ) -> bool {

		if ( surf.dispersion <= 0.0 || surf.ior <= 1.0 || surf.transmission <= 0.0 || surf.thinWall ) {

			return false;

		}

		surf.ior = ${Hu}( surf.ior, surf.dispersion, wavelength );
		surf.eta = select( surf.ior, 1.0 / surf.ior, surf.thinWall || surf.frontFace );
		surf.f0 = ${q}( surf.eta );
		return true;

	}

`,Wu=[[.362,442,.0624,.0374],[1.056,599.8,.0264,.0323],[-.065,501.1,.049,.0382]],Gu=[[.821,568.8,.0213,.0247],[.286,530.9,.0613,.0322]],qu=[[1.217,437,.0845,.0278],[.681,459,.0385,.0725]],un=ku(Pu.spaces[Lu].fromXYZ),ju=[2.2719377,3.4647771,3.6605261],Ku=H(`

	fn cieLobe( lambda: f32, center: f32, widthBelow: f32, widthAbove: f32 ) -> f32 {

		let t = ( lambda - center ) * select( widthAbove, widthBelow, lambda < center );
		return exp( - 0.5 * t * t );

	}

`),ji=l=>l.map(([e,t,r,a])=>`${e} * cieLobe( lambda, ${t}, ${r}, ${a} )`).join(" + "),na=ae`

	${[Ku]}
	fn dispersionColorWeight( wavelength: f32 ) -> vec3f {

		let lambda = clamp( wavelength, ${ia}.0, ${sa}.0 );
		let xyz = vec3f(
			${ji(Wu)},
			${ji(Gu)},
			${ji(qu)},
		);

		let linearRgb = max( ${un} * xyz, vec3f( 0.0 ) );
		return linearRgb * vec3f( ${ju.join(", ")} ) / ${Ou}( lambda );

	}

`,dn=H(`

	fn fresnelMix( VdotH: f32, f0Color: vec3f, ior: f32, eta: f32, weight: f32, base: vec3f, layer: vec3f ) -> vec3f {

		var f0 = iorToF0( ior ) * f0Color;
		f0 = min( f0, vec3f( 1.0 ) );

		// reflect all light on total internal reflection, matching the WebGL evaluateFresnel function
		var fr = vec3f( 1.0 );
		if ( ! totalInternalReflection( abs( VdotH ), eta ) ) {

			fr = schlickFresnelVec( abs( VdotH ), f0, vec3f( 1.0 ) );

		}

		let maxFr = max( max( fr.r, fr.g ), fr.b );

		return ( 1.0 - weight * maxFr ) * base + weight * fr * layer;

	}

`,[nt,q,Lr]),Qu=ae`

	fn evalSensitivity( OPD: f32, shift: vec3f ) -> vec3f {

		let phase = 2.0 * ${Math.PI} * OPD * 1.0e-9;
		const val = vec3(5.4856e-13, 4.4201e-13, 5.2481e-13);
		const pos = vec3(1.6810e+06, 1.7953e+06, 2.2084e+06);
		const _var = vec3(4.3278e+09, 9.3046e+09, 6.6121e+09);

		var xyz = val * sqrt(2.0 * ${Math.PI} * _var) * cos(pos * phase + shift) * exp(-phase * phase * _var);
		xyz.x += 9.7470e-14 * sqrt(2.0 * ${Math.PI} * 4.5282e+09) * cos(2.2399e+06 * phase + shift.x) * exp(-4.5282e+09 * phase * phase);
		xyz /= 1.0685e-7;

		let rgb = ${un} * xyz;
		return rgb;

	}

`,Xi=H(`

	fn iridescentFresnel(
		cosTheta1: f32, baseF0: vec3f, iridescenceIor: f32,
		outsideIor: f32, iridescenceThickness: f32,
	) -> vec3f {

		let sinTheta2Sq = pow( outsideIor / iridescenceIor, 2.0 ) * ( 1.0 - pow( cosTheta1, 2.0 ) );
		let cosTheta2Sq = 1.0 - sinTheta2Sq;

		// Handle total internal reflection
		if ( cosTheta2Sq < 0.0 ) {

			return vec3( 1.0 );

		}

		let cosTheta2 = sqrt( cosTheta2Sq );

		// First interface: air -> iridescent thin film
		let R0 = iorToF0General( iridescenceIor, outsideIor );
		let R12 = schlickFresnel( cosTheta1, R0 );
		let R21 = R12;
		let T121 = 1.0 - R12;
		let phi12 = select( 0.0, PI, iridescenceIor < outsideIor );
		let phi21 = PI - phi12;

		// Second interface: iridescent thin film -> base material
		let baseIor = fresnel0ToIor( clamp( baseF0, vec3( 0.0 ), vec3( 0.9999 ) ) ); // guard against 1.0
		let R1 = iorToF0GeneralVec( baseIor, vec3( iridescenceIor ) );
		var R23 = schlickFresnelVec( cosTheta2, R1, vec3( 1.0 ) );

		// Handle total internal reflection at the film -> base interface
		// NOTE: Added separately from the original implementation. Is this correct?
		R23 = select( R23, vec3( 1.0 ), totalInternalReflectionVec( cosTheta2, vec3( iridescenceIor ) / baseIor ) );
		let phi23 = select( vec3( 0.0 ), vec3( PI ), baseIor < vec3( iridescenceIor ) );

		// Phase shift
		let OPD = 2.0 * iridescenceIor * iridescenceThickness * cosTheta2;
		let phi = vec3( phi21 ) + phi23;

		// Analytical integration
		// Compound terms
		let R123 = clamp( R12 * R23, vec3( 1e-5 ), vec3( 0.9999 ) );
		let r123 = sqrt( R123 );
		let Rs = T121 * T121 * R23 / ( vec3( 1.0 ) - R123 );

		// Reflectance term for m = 0 (DC term amplitude)
		let C0 = R12 + Rs;
		var I = C0;

		// Reflectance term for m > 0 (pairs of diracs)
		var Cm = Rs - T121;
		for (var m = 1; m <= 2; m += 1) {

			Cm *= r123;
			let Sm = 2.0 * evalSensitivity( f32( m ) * OPD, f32( m ) * phi );
			I += Cm * Sm;

		}

		return max( I, vec3(0.0) );

	}

`,[Ro,Co,ue,Fo,Qu,Mo]),hn=(l=Xi)=>ae`

	fn transmissionFresnel( cosTheta: f32, surf: ${Q} ) -> ${yi} {

		var result: ${yi};
		let cosine = saturate( abs( cosTheta ) );
		let matchedIor = ${gt}( surf.eta );
		let airIncident = surf.thinWall || surf.frontFace;
		let dielectricFresnel = ${Ge}( cosine, surf.eta );

		// Keep matched media transparent unless a real thin-film layer is present. This avoids
		// introducing the non-physical Schlick F90 reflection produced by KHR_materials_specular
		// when the substrate itself has no IOR boundary.
		var reflectance = vec3f( 0.0 );
		if ( ! matchedIor ) {

			let specularF0 = min( surf.f0 * surf.specularColor, vec3f( 1.0 ) );
			let dielectricReflectance = select(
				vec3f( dielectricFresnel ),
				${nt}( cosine, specularF0, vec3f( 1.0 ) ),
				airIncident,
			);
			reflectance = surf.specularIntensity * dielectricReflectance;

		}

		reflectance = clamp( reflectance, vec3f( 0.0 ), vec3f( 1.0 ) );
		var transmittance = vec3f( 1.0 ) - reflectance;

		${x("IRIDESCENCE")`
			if ( surf.iridescence > 0.0 ) {

				// The media on either side of the film are air outside and the volume interior as
				// the base. Swap them on interior hits so film-interface TIR remains possible.
				let outsideIor = select( surf.ior, 1.0, airIncident );
				let filmBaseIor = select( 1.0, surf.ior, airIncident );
				let filmReflectance = clamp( ${l}(
					cosine,
					vec3f( ${q}( filmBaseIor ) ),
					surf.iridescenceIor,
					outsideIor,
					surf.iridescenceThickness,
				), vec3f( 0.0 ), vec3f( 1.0 ) );

				reflectance = mix( reflectance, filmReflectance, surf.iridescence );
				transmittance = mix( transmittance, vec3f( 1.0 ) - filmReflectance, surf.iridescence );

			}
		`}

		result.reflectance = reflectance;
		result.transmittance = transmittance;

		// Include the base-color tint in the transmission energy, as Cycles does when it
		// computes the glass reflection probability from its two tinted coefficients.
		let reflectEnergy = dot( reflectance, vec3f( 1.0 / 3.0 ) );
		let transmissionTint = select( sqrt( surf.color ), surf.color, surf.thinWall );
		let transmitEnergy = dot( transmittance * transmissionTint, vec3f( 1.0 / 3.0 ) );
		let totalEnergy = reflectEnergy + transmitEnergy;
		result.reflectProbability = select( 0.0, reflectEnergy / max( totalEnergy, EPSILON ), totalEnergy > EPSILON );

		return result;

	}

`,fn=H(`

	fn conductorFresnel( VdotH: f32, f0: vec3f, specular: vec3f ) -> vec3f {

		return specular * schlickFresnelVec( abs( VdotH ), f0, vec3f( 1 ) );

	}

`,[nt]),mn=H(`

	fn fresnelCoat( VdotNc: f32, ior: f32, base: vec3f, layer: vec3f, weight: f32 ) -> vec3f {

		let f0 = iorToF0( ior );
		let F = schlickFresnel( abs( VdotNc ), f0 );

		return mix( base, layer, weight * F );

	}

`,[q,ue]),pn=l=>ae`

	fn albedo(
		eta: f32,
		includeFresnel: bool,
		includeRefraction: bool,
		globalId: vec3u,
		layer: u32,
	) -> void {

		// The matched-IOR limit is a unit-energy delta transmission event, so it cannot
		// be integrated with the rough BTDF below.
		if ( includeRefraction && ${gt}( eta ) ) {

			textureStore( ${l}, vec3( globalId.xy, layer ), vec4( 1.0 ) );
			return;

		}

		// sample the brdf directions in a grid pattern
		const GRID_SIZE = 64u;

		// TODO: this sampling means that energy at 0.0 & 1.0 roughness (and 0 and 90deg cos) are never
		// written to the texture due to the half texel inset, resulting in small, though possibly noticeable,
		// error in common cases.
		let dimensions = textureDimensions( ${l} ).xy;
		let uv = ( vec2f( globalId.xy ) + vec2f( 0.5 ) ) / vec2f( dimensions );

		let cosThetaO = uv.x;
		let roughness = uv.y;
		let alpha = roughness * roughness;

		let wo = vec3( sqrt( 1 - cosThetaO * cosThetaO ), 0 , cosThetaO );

		let f0 = ${q}( eta );

		var result = 0.0;
		for ( var x = 0u; x < GRID_SIZE; x++ ) {

			for ( var y = 0u; y < GRID_SIZE; y++ ) {

				// calculate the half vector to sample
				let gridPoint = vec2f( vec2u( x, y ) ) + vec2f( 0.5 );
				let sampleUv = gridPoint / f32( GRID_SIZE );
				let wh = ${Ke}( wo, vec2( alpha ), sampleUv );

				var f = 1.0;
				if ( includeFresnel ) {

					// use the exact dielectric fresnel so the table agrees with the fresnel used
					// for lobe sampling
					f = ${Ge}( dot( wo, wh ), eta );

				}

				// air-incident reflection is evaluated with schlick in bsdfEval - only the
				// volume-incident ( TIR ) glass reflection uses the exact fresnel
				var reflectionF = f;
				if ( eta < 1.0 ) {

					reflectionF = ${ue}( dot( wo, wh ), f0 );

				}

				// reflection lobe - samples landing below the surface are lost
				let wi = - reflect( wo, wh );
				let reflectionPdf = ${Qe}( wo, wh, vec2f( alpha ) );
				if ( wi.z > 0.0 && reflectionPdf != 0.0 ) {

					let specular = ${Ki}( wo, wi, wh, vec2f( alpha ) );
					result += reflectionF * specular.x * wi.z / reflectionPdf;

				}

				// refraction lobe - the btdf carries its own ( 1 - F ) fresnel weight, and
				// samples landing back above the surface are lost
				if ( includeRefraction ) {

					let wiRefract = refract( - wo, wh, eta );
					if ( wiRefract.z < 0.0 ) {

						let transmission = ${Qi}( wo, wiRefract, wh, vec2f( alpha ), eta );
						let pdf = ${ea}( wo, wiRefract, wh, vec2f( alpha ), eta );
						if ( pdf != 0.0 ) {

							result += transmission.x * abs( wiRefract.z ) / pdf;

						}

					}

				}

			}

		}

		result /= f32( GRID_SIZE * GRID_SIZE );

		textureStore( ${l}, vec3( globalId.xy, layer ), vec4( result ) );

	}

`;var gn=Dr;var la=0,xt=1,ca=2,vt=2147483648,Ae=1073741824,j=1073741823;var ua=class extends v{constructor(){let e={envInfo:{value:null},lightsInfo:{value:null},outputTarget:Yi(ee()).toReadWrite(),sampleCountTarget:Yi(X()).toReadWrite(),offset:K(new vn),tileSize:K(new vn),globalSeed:K(0,"uint"),maxBounces:K(5,"uint"),maxTransparentBounces:K(5,"uint"),maxSubsurfaceBounces:K(256,"uint"),maxFogBounces:K(0,"uint"),cameraInVolume:K(1,"uint"),misEnabled:K(1,"uint"),maxSamples:K(0,"uint"),filterGlossy:K(1),backgroundInfo:{value:null},transmissiveBackground:K(xt),accumulateAux:K(0,"uint"),auxTarget:Yi(Se()).toReadWrite(),textures:Xu(new xn),textureSampler:Yu(new xn),globalId:Zu},t=Zi("bvhData.fns.raycastFirstHit.outputType"),r=ie("bvhData.fns.raycastFirstHit"),a=ie("bvhData.fns.raycastShadow"),i=ie("bvhData.fns.sampleTrianglePoint"),o=ie("shadingModel.fns.getSurfaceRecord"),n=ie("bvhData.fns.getCameraRay"),s=ie("shadingModel.fns.bsdfSample"),u=ie("shadingModel.fns.bsdfEvalPdf"),c=ie("shadingModel.fns.getMaterialMedium"),d=ie("shadingModel.fns.applyDispersion"),h=ie("shadingModel.fns.isAuxSurface"),f=ie("shadingModel.fns.isMatte"),m=Zi("shadingModel.storage.materials"),g=Zi("bvhData.storage.objects"),p=qt("envInfo.value.getTotalSum",e),y=qt("envInfo.value.intensityNode",e),S=qt("envInfo.value.sampleColor",e),I=qt("envInfo.value.getDirPdf",e),T=qt("backgroundInfo.value.sampleColor",e),D=jt("lightsInfo.value.getDirectLight",e),$=jt("lightsInfo.value.getLightHits",e),F=jt("lightsInfo.value.getEnvironmentPdf",e),ye=jt("lightsInfo.value.getEmissiveHitWeight",e),B=jt("lightsInfo.value.sampleLight",e),He=yn`
			fn getLightContribution(
				lightRec: ${N}, evalColor: vec3f, evalPdf: f32, hitPoint: vec3f, hitNormal: vec3f, stack: ${L},
				throughput: vec3f, bounce: u32, maxBounces: u32,
			) -> vec3f {

				if ( evalPdf <= 0.0 ) {

					return vec3f( 0.0 );

				}

				// the shadow ray toward the light
				var shadowRay: ${bn};
				${Hr}( hitPoint, hitNormal, lightRec.direction, lightRec.dist, &shadowRay );
				let mediumDepth = ${Qr}( stack, shadowRay.maxDist );

				// opaque occlusion, and the light let through by the partially transparent surfaces and the volumes passed
				var shadowHit: ${t};
				let occluded = ${a}( shadowRay, &shadowHit );
				let transmittance = ${Xr}( mediumDepth + shadowHit.fogDepth, shadowHit.occlusion );
				if ( occluded ) {

					return vec3f( 0.0 );

				}

				return ${D}(
					lightRec.pdf, lightRec.emission, lightRec.lightType, evalColor, evalPdf,
					transmittance, shadowHit.skippedOcclusion, throughput, bounce + 1u, maxBounces,
				);

			}
		`,pr=yn`

			fn compute(

				// indices and target
				globalId: vec3u,

				// tiles
				offset: vec2u,
				tileSize: vec2u,

				// settings
				globalSeed: u32,
				maxBounces: u32,
				maxTransparentBounces: u32,
				maxSubsurfaceBounces: u32,
				maxFogBounces: u32,
				cameraInVolume: u32,
				misEnabled: u32,
				maxSamples: u32,
				filterGlossy: f32,

				transmissiveBackground: u32,
				accumulateAux: u32,

			) -> void {

				// make sure we don't bleed over the edge of our tile
				if ( globalId.x >= tileSize.x || globalId.y >= tileSize.y ) {

					return;

				}

				// to screen coordinates
				let indexUV = offset + globalId.xy;
				let targetDimensions = textureDimensions( ${e.outputTarget} );
				if ( indexUV.x >= targetDimensions.x || indexUV.y >= targetDimensions.y ) {

					return;

				}

				// skip the pixel once it has hit the sample limit
				let sampleCount = textureLoad( ${e.sampleCountTarget}, indexUV ).r & ${j}u;
				if ( maxSamples != 0u && sampleCount >= maxSamples ) {

					return;

				}

				// the sample count indexes the pixel's sequence, as in the wavefront, and the global seed gives each render its own
				${A}( globalSeed, indexUV.xy, sampleCount, 0 );

				// scene ray
				var ray: ${bn};
				if ( ! ${n}( indexUV, ${C}( ${_r} ), vec2f( targetDimensions ), &ray ) ) {

					// a declined pixel never takes a sample, so with a cap it counts as finished
					if ( maxSamples != 0u ) {

						textureStore( ${e.sampleCountTarget}, indexUV, vec4( maxSamples ) );

					}

					return;

				}

				ray.direction = normalize( ray.direction );

				// CameraRayKernel
				// path state
				var resultColor = vec4f( 0, 0, 0, 1 );
				var throughputColor = vec3f( 1.0 );
				var scatterPdf = 1.0;
				var minPdf = 1.0;
				var isFullyTransmissive = true;

				// alpha pass throughs move the traversal start, "rayStart" along the ray, and keep the origin for MIS
				var alphaDepth = 0u;
				var rayStart = 0.0;
				var maxDist = ray.maxDist;
				var traceOrigin = ray.origin;

				// negative until the first dispersive hit applies its weight
				${x("TRANSMISSION")`
					var dispersionWavelength = - ${oa}( ${te}( ${Nr} ) );
				`}

				// scatter events in subsurface walks and fog, counted apart from bounces
				var subsurfaceBounces = 0u;
				var fogBounces = 0u;

				// set after a subsurface scatter, where no light is sampled
				var mediumScattered = false;

				// CameraMediumKernel
				// the medium the camera ray starts in
				var cameraStack = ${zt}();
				if ( cameraInVolume != 0u ) {

					cameraStack = ${jr}( ray.origin );

				}

				var medium = ${he}( cameraStack );

				// added last, a camera miss overwrites the pixel with the background
				var lightHitColor = vec3f( 0.0 );
				var cameraHitLight = false;

				// the denoiser's albedo and normal, from the first scatter, or the last mirror or transmission hit
				var auxFound = false;
				var auxAlbedo = vec3f( 0.0 );
				var auxNormal = vec3f( 0.0 );

				for ( var bounce = 0u; bounce < maxBounces; bounce ++ ) {

					// TraceRayKernel
					// trace the queued segment, in fog up to a sampled scatter distance as "queueRay" does
					var traceRay = Ray( traceOrigin, ray.direction, 0.0 );
					// the records declared in this loop are initialized explicitly: Chrome on Linux keeps a struct's values from the
					// previous iteration instead of zeroing it, and a stale hit would cull every surface farther than it
					var hitResult = ${t}();
					var didHitSurface = false;
					var scatterDist = 0.0;
					if ( medium.subsurface == 0u ) {

						${x("FOG")`
							scatterDist = ${pt}( medium, throughputColor, ${C}( ${Me} ) );
						`}
						traceRay.maxDist = select( maxDist, select( scatterDist, min( maxDist, scatterDist ), maxDist > 0.0 ), scatterDist > 0.0 );
						didHitSurface = ${r}( traceRay, &hitResult );

					}

					// SubsurfaceKernel
					// walk a path inside a subsurface medium, scatter by scatter, until it reaches a surface or ends
					if ( medium.subsurface != 0u ) {

						var isWalkTerminated = false;
						loop {

							var stepWeight = vec3f( 0.0 );
							let walkStep = ${Zr}(
								medium, throughputColor, maxSubsurfaceBounces,
								&traceRay, &hitResult, &stepWeight, &subsurfaceBounces,
							);
							throughputColor *= stepWeight;

							if ( walkStep == ${Ot}u ) {

								didHitSurface = hitResult.didHit;
								break;

							} else if ( walkStep == ${mt}u ) {

								isWalkTerminated = true;
								break;

							}

							mediumScattered = true;
							isFullyTransmissive = false;
							${ot}();

						}

						if ( isWalkTerminated ) {

							break;

						}

						// the walk ends with a segment from its last scatter
						ray.origin = traceRay.origin;
						ray.direction = traceRay.direction;
						rayStart = 0.0;
						traceOrigin = ray.origin;

					}

					// LogicKernel
					let surfaceDist = select( ${Y}, hitResult.dist, didHitSurface );

					// the segment's medium weight. In fog it scatters at its sampled distance unless a surface is nearer
					throughputColor *= ${Yr}( medium, throughputColor, scatterDist, surfaceDist );
					var segmentDist = surfaceDist;
					var didHit = didHitSurface;
					${x("FOG")`
						let isFogScatter = scatterDist > 0.0 && scatterDist < surfaceDist;
						segmentDist = select( surfaceDist, scatterDist, isFogScatter );
						didHit = didHitSurface || isFogScatter;
					`}

					// MIS against the light sampling at the previous vertex. None for camera segments or subsurface scatters
					let isMISWeighted = misEnabled != 0u && bounce > 0u && ! mediumScattered;

					// area lights crossed along the segment
					let segmentLightHits = ${$}( ray.origin, ray.direction, rayStart, rayStart + segmentDist, throughputColor, scatterPdf, isMISWeighted, bounce );
					lightHitColor += segmentLightHits.rgb;
					cameraHitLight = cameraHitLight || ( bounce == 0u && segmentLightHits.a > 0.0 );

					// next event estimation. The vertex below evaluates the bsdf or phase function toward the light. A fog
					// scatter has no surface, its position is measured along the ray from the origin
					var position = traceOrigin + ray.direction * segmentDist;
					${x("FOG")`
						if ( isFogScatter ) {

							position = ray.origin + ray.direction * ( rayStart + scatterDist );

						}
					`}

					// the MIS weight of the hit's emission against sampling it as a light from the previous vertex
					var emissionWeight = 1.0;
					if ( isMISWeighted && didHitSurface ) {

						emissionWeight = ${ye}( ray.origin, position, hitResult.normal, hitResult.objectIndex, hitResult.indices.w, scatterPdf );

					}

					var lightRec = ${N}();
					if ( didHit ) {

						if ( misEnabled != 0u ) {

							lightRec = ${B}( position, ${Er}( ${Fr} ) );

						}

					} else {

						// escaped: the environment, or the background for camera segments and fully transmissive paths
						if ( bounce > 0u && ! isFullyTransmissive ) {

							var misWeight = 1.0;
							if ( isMISWeighted ) {

								// weighted against the light sampling choosing the environment
								let envPdf = ${F}( ray.origin, ray.direction );
								misWeight = select( 1.0, ${de}( scatterPdf, envPdf ), envPdf > 0.0 );

							}

							let environment = ${S}( ray.direction ).rgb * throughputColor * misWeight;
							let environmentLight = ${P}( environment, bounce );
							resultColor += vec4f( environmentLight, 0.0 );

						} else {

							// the background, blended by the transmissive background mode
							let rng = ${C}( ${Rr} );
							let bg = ${T}( ray.direction, rng );
							if ( bounce == 0u ) {

								// camera ray
								let background = ${P}( bg.a * bg.rgb, bounce );
								resultColor = vec4f( background, bg.a );

							} else {

								// seen through transmissive surfaces
								let env = ${S}( ray.direction );
								let avg = saturate( dot( throughputColor, vec3f( 1.0 / 3.0 ) ) );
								let transparency = ( 1.0 - bg.a ) * avg;

								var misWeight = 1.0;
								if ( misEnabled != 0u && ${p}() > 0.0 && ${y} > 0.0 ) {

									let envPdf = ${I}( ray.direction );
									misWeight = ${de}( scatterPdf, envPdf );

								}

								if ( transmissiveBackground == ${la}u ) {

									// display the env map through transmissive surfaces
									let background = ${P}( env.rgb * throughputColor * misWeight, bounce );
									resultColor = vec4f(
										resultColor.rgb + background,
										1.0,
									);

								} else if ( transmissiveBackground == ${ca}u ) {

									// fade the background by the throughput color average
									let background = ${P}( bg.a * bg.rgb * throughputColor * misWeight, bounce );
									resultColor = vec4f(
										resultColor.rgb + background,
										1.0 - transparency,
									);

								} else {

									// fade the background by the throughput color average, mixing in env lighting
									var light = mix( env.rgb, bg.rgb, bg.a ) * misWeight;
									let background = ${P}( light * throughputColor, bounce );
									resultColor = vec4f(
										resultColor.rgb + background,
										1.0 - transparency,
									);

								}

							}

						}

						break;

					}

					// MaterialKernel
					// the vertex: its light evaluation, next direction, and where the bounce and shadow rays start. The shadow
					// ray leaves the hit point, offset off the surface along its normal, which stays zero in fog
					var scatterRec = ${_}();
					var lightEvalColor = vec3f( 0.0 );
					var lightEvalPdf = 0.0;
					var bounceOrigin = position;
					var shadowHitPoint = position;
					var shadowHitNormal = vec3f( 0.0 );
					var shadowStack = medium.stack;
					var keepsScatterPdf = false;
					var emission = vec3f( 0.0 );
					var isTerminated = false;

					// the hit as staged by the wavefront. A fog scatter has no surface
					var hit = ${R}();
					hit.bounce = bounce;

					// without fog the surface branch below is a plain block
					${x("FOG")`
						if ( isFogScatter ) {

							// a fog scatter. The phase function is its own pdf. Out of fog bounces the path ends here
							lightEvalPdf = ${dt}( dot( ray.direction, lightRec.direction ), medium.anisotropy );
							lightEvalColor = vec3f( lightEvalPdf );
							scatterRec.direction = ${ut}( ray.direction, medium.anisotropy, ${C}( ${it} ) );
							scatterRec.pdf = ${dt}( dot( ray.direction, scatterRec.direction ), medium.anisotropy );
							scatterRec.color = vec3f( scatterRec.pdf );
							isTerminated = fogBounces >= maxFogBounces;
							isFullyTransmissive = false;
							fogBounces ++;

						} else
					`} {

						hit.barycoord = hitResult.barycoord;
						hit.objectIndex = i32( hitResult.objectIndex );
						hit.normal = hitResult.normal;
						hit.side = hitResult.side;
						hit.indices = hitResult.indices.xyz;
						hit.dist = hitResult.dist;

						// whole structs, not pointer aliases, which Safari fails to compile
						let objectInfo = ${g}[ hit.objectIndex ];
						let materialInfo = ${m}[ objectInfo.materialIndex ];

						var vertexData = ${i}( hit.barycoord, hit.indices, objectInfo.attributesOffset );
						vertexData.normal = normalize( transpose( objectInfo.inverseMatrixWorld ) * vec4f( vertexData.normal.xyz, 0.0 ) );
						vertexData.tangent = vec4f( ( objectInfo.matrixWorld * vec4f( vertexData.tangent.xyz, 0.0 ) ).xyz, vertexData.tangent.w );
						vertexData.position = ( objectInfo.matrixWorld * vec4f( vertexData.position, 1.0 ) ).xyz;

						let view = - ray.direction;

						// blur glossy surfaces after low pdf bounces, Cycles' filter glossy
						let blurRoughness = sqrt( clamp( 1.0 - filterGlossy * minPdf, 0.0, 1.0 ) ) * 0.5;

						var surface = ${o}( materialInfo, objectInfo.color, vertexData, hit, view, blurRoughness );
						let materialMedium = ${c}( objectInfo.materialIndex );

						// a matte surface hit by the camera renders transparent. Lights passed stay, added after the loop
						let isMatte = ${f}( surface ) && hit.bounce == 0u;
						if ( isMatte ) {

							resultColor = vec4f( 0.0 );
							break;

						}

						// pass through partially transparent surfaces by chance, and fog boundaries always, advancing the
						// alpha depth but not the bounce
						let passesThrough = ${x("FOG")`materialMedium.fogVolume ||`} ${te}( ${Ar} ) > surface.opacity;
						if ( passesThrough ) {

							// out of transparent bounces
							if ( alphaDepth >= maxTransparentBounces ) {

								break;

							}

							${x("FOG")`
								if ( materialMedium.fogVolume ) {

									var stack = medium.stack;
									if ( hit.side > 0.0 ) {

										${Ne}( &stack, objectInfo.materialIndex );

									} else {

										${qe}( &stack, objectInfo.materialIndex );

									}

									medium = ${he}( stack );

								}
							`}

							// restart the traversal past the surface. The ray keeps its origin
							traceOrigin = ${we}( vertexData.position.xyz, ray.direction, hit.normal );
							maxDist = max( maxDist - hit.dist, 0.0 );
							rayStart += hit.dist;
							alphaDepth ++;
							${ot}();
							bounce --;
							continue;

						}

						// dispersion, with the hero wavelength's weight applied at the first dispersive hit
						${x("TRANSMISSION")`
							let wavelength = abs( dispersionWavelength );
							if ( ${d}( &surface, wavelength ) && dispersionWavelength < 0.0 ) {

								dispersionWavelength = wavelength;
								throughputColor *= ${na}( wavelength );

							}
						`}

						// emission, gathered below
						emission = surface.emission * emissionWeight;

						// the previous vertex's light sample already passed a surface hidden from shadow rays, so this one
						// skips lights behind it. Camera rays have no previous light sample
						let isShadowHidden = isMISWeighted && objectInfo.visibleToShadowRays == 0u;
						if ( isShadowHidden && dot( lightRec.direction, hit.normal ) < 0.0 ) {

							lightRec.pdf = 0.0;

						}

						// evaluate the bsdf toward the light. The pdf is 0 without NEE
						if ( lightRec.pdf > 0.0 ) {

							let evalRec = ${u}( hit, surface, view, lightRec.direction );
							lightEvalColor = evalRec.color;
							lightEvalPdf = evalRec.pdf;
							shadowHitPoint = vertexData.position.xyz;
							shadowHitNormal = hit.normal;
							shadowStack = ${Kr}(
								medium.stack, objectInfo.materialIndex, hit.side, ! materialMedium.volume,
								ray.direction, lightRec.direction, hit.normal,
							);

						}

						// sample the next bounce direction
						scatterRec = ${s}( hit, surface, view );

						// the denoiser's albedo and normal, from the first scatter
						if ( ! auxFound ) {

							auxFound = ${h}( surface, scatterRec );
							auxAlbedo = saturate( throughputColor * surface.color );
							auxNormal = surface.normal;

						}

						isTerminated = all( scatterRec.color == vec3f( 0.0 ) ) || ${lt}( scatterRec );
						isFullyTransmissive = isFullyTransmissive && scatterRec.isTransmissive;

						// transmitting through a surface hidden from shadow rays keeps the previous vertex's pdf for MIS, like
						// an alpha pass through
						keepsScatterPdf = isShadowHidden && scatterRec.isTransmissive;

						// track the smallest pdf seen along the path for the glossy filter
						minPdf = min( minPdf, scatterRec.pdf );

						// refracting through a volume's surface enters or exits it
						if ( scatterRec.isTransmissive && materialMedium.volume ) {

							var stack = medium.stack;
							if ( hit.side > 0.0 ) {

								${Ne}( &stack, objectInfo.materialIndex );

							} else {

								${qe}( &stack, objectInfo.materialIndex );

							}

							// a subsurface volume isn't on the stack, refracting into one starts a walk through it
							medium = ${he}( stack );
							if ( hit.side > 0.0 && ${Ht}( objectInfo.materialIndex ) ) {

								medium = ${qr}( objectInfo.materialIndex );
								medium.stack = stack;

							}

						}

						bounceOrigin = ${we}( vertexData.position.xyz, scatterRec.direction, hit.normal );

					}

					// finished paths skip the bounce but still gather the vertex's light below
					let newBounce = hit.bounce + 1u;
					isTerminated = isTerminated || newBounce >= maxBounces;

					// Russian roulette from the second vertex on, as in Cycles' path_state_continuation_probability
					if ( ! isTerminated && hit.bounce >= 1u ) {

						let rrThroughput = throughputColor * scatterRec.color / scatterRec.pdf;
						let rrProb = saturate( sqrt( max( max( rrThroughput.r, rrThroughput.g ), rrThroughput.b ) ) );
						isTerminated = rrProb <= 0.0 || ${te}( ${Mr} ) > rrProb;
						if ( ! isTerminated ) {

							// fold the survival boost into the scatter color
							scatterRec.color /= rrProb;

						}

					}

					// LogicKernel, resolving the vertex on its next pass
					// the vertex's light sample and emission, with the pre-scatter throughput, clamped at the segment's depth
					if ( lightRec.pdf > 0.0 ) {

						let directLight = ${He}( lightRec, lightEvalColor, lightEvalPdf, shadowHitPoint, shadowHitNormal, shadowStack, throughputColor, bounce, maxBounces );
						resultColor += vec4f( directLight, 0.0 );

					}

					resultColor += vec4f( ${P}( throughputColor * emission, bounce ), 0.0 );

					if ( isTerminated ) {

						break;

					}

					// apply the scatter across the next segment
					throughputColor *= scatterRec.color / scatterRec.pdf;
					scatterPdf = select( scatterRec.pdf, scatterPdf, keepsScatterPdf );
					mediumScattered = false;
					if ( all( throughputColor == vec3f( 0.0 ) ) ) {

						break;

					}

					// MaterialKernel
					// the next segment starts at the bounce origin
					ray.origin = bounceOrigin;
					ray.direction = scatterRec.direction;
					rayStart = 0.0;
					maxDist = 0.0;
					traceOrigin = ray.origin;

					${ot}();

				}

				// visible lights are opaque against a transparent background
				resultColor += vec4f( lightHitColor, 0.0 );
				if ( cameraHitLight ) {

					resultColor.a = 1.0;

				}

				let nextSampleCount = sampleCount + 1;
				// store the color rows top down to match a rasterized render target
				let colorIndex = vec2u( indexUV.x, targetDimensions.y - 1u - indexUV.y );

				// the color is updated in place, a layer per channel. Firefox doesn't accept storage textures as function
				// arguments, so the binding is accessed directly
				let prevColor = vec4f(
					textureLoad( ${e.outputTarget}, colorIndex, 0 ).r,
					textureLoad( ${e.outputTarget}, colorIndex, 1 ).r,
					textureLoad( ${e.outputTarget}, colorIndex, 2 ).r,
					textureLoad( ${e.outputTarget}, colorIndex, 3 ).r,
				);
				let blendedColor = ${kr}( prevColor, resultColor, 1.0 / f32( nextSampleCount ) );
				textureStore( ${e.sampleCountTarget}, indexUV, vec4( ${Ae}u | nextSampleCount ) );
				textureStore( ${e.outputTarget}, colorIndex, 0, vec4f( blendedColor.r ) );
				textureStore( ${e.outputTarget}, colorIndex, 1, vec4f( blendedColor.g ) );
				textureStore( ${e.outputTarget}, colorIndex, 2, vec4f( blendedColor.b ) );
				textureStore( ${e.outputTarget}, colorIndex, 3, vec4f( blendedColor.a ) );

				// the auxiliary images are blended the same way, in the same row order
				if ( accumulateAux != 0u ) {

					var auxPacked: vec3u;
					for ( var layer = 0u; layer < ${O}u; layer ++ ) {

						auxPacked[ layer ] = textureLoad( ${e.auxTarget}, colorIndex, layer ).r;

					}

					auxPacked = ${br}( auxPacked, auxAlbedo, auxNormal, 1.0 / f32( nextSampleCount ) );
					for ( var layer = 0u; layer < ${O}u; layer ++ ) {

						textureStore( ${e.auxTarget}, colorIndex, layer, vec4u( auxPacked[ layer ] ) );

					}

				}

			}`;super(pr(e)),this.defineUniformAccessors(e)}};import*as es from"three/webgpu";import{StorageBufferAttribute as ld,TimestampQuery as cd}from"three/webgpu";import{uniform as Nn}from"three/tsl";import{StorageTexture as Ju}from"three/webgpu";import{textureStore as ed,globalId as td}from"three/tsl";import{wgslTagFn as rd}from"three-mesh-bvh/webgpu";var yt=class extends v{constructor(){let e={globalId:td,outputTarget:ed(new Ju(1,1)).toWriteOnly()},t=()=>e.outputTarget.value.isArrayTexture?"globalId.xy, globalId.z":"globalId.xy",r=rd`
			fn compute( globalId: vec3u ) -> void {

				textureStore( ${e.outputTarget}, ${t}, vec4( 0, 0, 0, 0 ) );

			}
		`;super(r(e)),this.defineUniformAccessors({target:e.outputTarget})}};import{StorageBufferAttribute as Sn,StorageTexture as ad,StructTypeNode as id}from"three/webgpu";import{storage as Tn,textureStore as sd,globalId as od,uniform as nd}from"three/tsl";import{wgslTagFn as wn}from"three-mesh-bvh/webgpu";var In=0,$n=1,Dn=2,_n=3,Rn=4,Cn=5,Ji=6,Fn=4294967296,Mn=new id({minSamples:{type:"uint",atomic:!0},maxSamples:{type:"uint",atomic:!0},totalLo:{type:"uint",atomic:!0},totalHi:{type:"uint",atomic:!0},pixelCount:{type:"uint",atomic:!0},finishedCount:{type:"uint",atomic:!0}},"SampleCounters"),da=class extends v{constructor(){let e={counters:Tn(new Sn(1,1),Mn)},t=wn`
			fn compute() -> void {

				atomicStore( &${e.counters}[ 0 ].minSamples, 0xFFFFFFFFu );
				atomicStore( &${e.counters}[ 0 ].maxSamples, 0u );
				atomicStore( &${e.counters}[ 0 ].totalLo, 0u );
				atomicStore( &${e.counters}[ 0 ].totalHi, 0u );
				atomicStore( &${e.counters}[ 0 ].pixelCount, 0u );
				atomicStore( &${e.counters}[ 0 ].finishedCount, 0u );

			}
		`;super(t(e)),this.defineUniformAccessors(e)}},ha=class extends v{constructor(){let e={globalId:od,maxSamples:nd(0,"uint"),counters:Tn(new Sn(1,1),Mn),sampleCountTarget:sd(new ad(1,1)).toReadOnly()},t=wn`
			fn compute( globalId: vec3u, maxSamples: u32 ) -> void {

				let targetDimensions = textureDimensions( ${e.sampleCountTarget} );
				if ( globalId.x >= targetDimensions.x || globalId.y >= targetDimensions.y ) {

					return;

				}

				// pixels without a camera ray aren't part of the image, so skip rather than count zero
				let combinedField = textureLoad( ${e.sampleCountTarget}, globalId.xy ).r;
				if ( ( combinedField & ${Ae}u ) == 0u ) {

					return;

				}

				let samples = combinedField & ${j}u;

				atomicMin( &${e.counters}[ 0 ].minSamples, samples );
				atomicMax( &${e.counters}[ 0 ].maxSamples, samples );
				atomicAdd( &${e.counters}[ 0 ].pixelCount, 1u );

				if ( maxSamples != 0u && samples >= maxSamples ) {

					atomicAdd( &${e.counters}[ 0 ].finishedCount, 1u );

				}

				// the sum overflowed if it came out smaller than the value already there, so carry
				// the wrap into "totalHi"
				let previousTotal = atomicAdd( &${e.counters}[ 0 ].totalLo, samples );
				if ( previousTotal + samples < previousTotal ) {

					atomicAdd( &${e.counters}[ 0 ].totalHi, 1u );

				}

			}
		`;super(t(e)),this.defineUniformAccessors(e)}};var ud=0,An=1,bt=class{constructor(e){this.renderer=e,this.maxBounces=15,this.frameBudget=25e4,this.maxTransparentBounces=15,this.maxSubsurfaceBounces=256,this.maxFogBounces=0,this.lowResMode=!1,this.stableNoise=!0,this.cameraInVolume=!0,this.clampDirect=Nn(0),this.clampIndirect=Nn(10),this.maxSamples=0,this.compiling=!1,this.timing={count:0,frameTime:0,frameBudget:0,frameWork:0},this._renderTask=null,this._compileState=new WeakMap,this._timestampUIDs=null,this._timingFrame=!1,this.gpuTimer=es.GPUTimer?new es.GPUTimer(e):null,this.outputTarget=ee("Output"),this.sampleCountTarget=X("Sample Count"),this.sampleCountClearKernel=new yt().setWorkgroupSize(8,8,1),this.outputTargetClearKernel=new yt().setWorkgroupSize(8,8,1),this.auxTargetClearKernel=new yt().setWorkgroupSize(8,8,1),this.auxTarget=null,this._auxPlaceholder=Se(),this.sampleCountersStorage=new ld(new Uint32Array(Ji),Ji),this.sampleCountersStorage.name="Sample Counters",this.primeSampleCountersKernel=new da().setWorkgroupSize(1,1,1),this.tallySampleCountsKernel=new ha().setWorkgroupSize(8,8,1),this._samplesPromise=null}setAccumulateAux(e){if(!!this.auxTarget!==e){if(this.auxTarget?.dispose(),this.auxTarget=null,e){let{width:t,height:r}=this.outputTarget;this.auxTarget=Se("Auxiliary Images"),this.auxTarget.setSize(t,r,O)}this.reset()}}setRandom(e){}setBVHData(e){}setTextures(e){}setShadingModel(e){}setCameraUniforms(e){}setFilterGlossy(e){}setClamping(e,t){this.clampDirect.value=e,this.clampIndirect.value=t,this.reset()}setLightsInfo(e){}setBackgroundInfo(e){}compileKernels(e){let{renderer:t,_compileState:r}=this;if(!t.compileComputeAsync||this._renderTask)return;let a=e.map(o=>o.kernel),i=a.filter(o=>!r.has(o));this.compiling&&i.length>0&&(i.forEach(o=>r.set(o,ud)),t.compileComputeAsync(i).catch(()=>{}).finally(()=>{i.forEach(o=>r.set(o,An))})),this.compiling=a.some(o=>r.get(o)!==An)}rebuild(){this._renderTask=null}setSize(e,t){e=Math.ceil(e),t=Math.ceil(t);let{width:r,height:a}=this.outputTarget;return r===e&&a===t?!1:(this.outputTarget.dispose(),this.sampleCountTarget.dispose(),this.outputTarget=this.outputTarget.clone(),this.sampleCountTarget=this.sampleCountTarget.clone(),this.outputTarget.setSize(e,t,this.outputTarget.depth),this.sampleCountTarget.setSize(e,t),this.auxTarget?.setSize(e,t,O),this.reset(),!0)}getSize(e){let{width:t,height:r}=this.outputTarget;return e.x=t,e.y=r,e}getPreviewPixelBudget(){return this.frameBudget}update(){let{renderer:e}=this;if(!e.initialized)return;this._renderTask||(this._renderTask=this.createRenderTask());let{gpuTimer:t}=this,r=this.canMeasureFrameTime()&&!this._timingFrame;this._timestampUIDs=r?[]:null,r&&t&&t.begin();let a=this._renderTask.next().value,i=r&&t?t.end():null;if(r&&this._timestampUIDs.length>0){let o=t?i.then(n=>n?n.delta:null):this._readTimestamps(this._timestampUIDs);this._measureFrameTime(o,a)}this._timestampUIDs=null}canMeasureFrameTime(){let{renderer:e}=this;return this.gpuTimer?e.hasFeature("timestamp-query"):e.backend.trackTimestamp}dispatch(e,t){let{renderer:r}=this;r.compute(e.kernel,t),this._timestampUIDs?.push(r.backend.getTimestampUID(e.kernel))}async _measureFrameTime(e,t){let{timing:r,frameBudget:a}=this;this._timingFrame=!0;let i=await e;this._timingFrame=!1,i!==null&&(r.frameTime=i,r.frameBudget=a,r.frameWork=t,r.count++)}async _readTimestamps(e){let{renderer:t}=this,{backend:r}=t;return await t.resolveTimestampsAsync(cd.COMPUTE),e.every(a=>r.hasTimestampQuery(a))?e.reduce((a,i)=>a+r.getTimestamp(i),0):null}*createRenderTask(){}getSampleCountsAsync(){if(this._samplesPromise===null){let e=this._measureSampleCounts().finally(()=>{this._samplesPromise===e&&(this._samplesPromise=null)});this._samplesPromise=e}return this._samplesPromise}async _measureSampleCounts(){let{renderer:e,sampleCountTarget:t,sampleCountersStorage:r,primeSampleCountersKernel:a,tallySampleCountsKernel:i}=this;if(!e.initialized||this.lowResMode)return{min:0,max:0,avg:0,finished:0,unfinishedPixels:1/0};a.counters=r,e.compute(a.kernel,[1,1,1]),i.counters=r,i.sampleCountTarget=t,i.maxSamples=this.maxSamples,e.compute(i.kernel,i.getDispatchSize(t.width,t.height));let o=await e.getArrayBufferAsync(r),n=new Uint32Array(o),s=n[Rn];if(s===0)return{min:0,max:0,avg:0,finished:0,unfinishedPixels:1/0};let u=n[_n]*Fn+n[Dn],c=n[Cn];return{min:n[In],max:n[$n],avg:u/s,finished:c/s,unfinishedPixels:s-c}}reset(){let{renderer:e,outputTargetClearKernel:t,sampleCountClearKernel:r,outputTarget:a,sampleCountTarget:i}=this;if(!e.initialized)return;let{width:o,height:n,depth:s}=a,u=t.getDispatchSize(o,n);if(t.target=a,e.compute(t.kernel,t.getDispatchSize(o,n,s)),r.target=i,e.compute(r.kernel,u),this.auxTarget){let{auxTargetClearKernel:c}=this;c.target=this.auxTarget,e.compute(c.kernel,c.getDispatchSize(o,n,O))}this._renderTask=null,this._samplesPromise=null}dispose(){this.outputTarget.dispose(),this.sampleCountTarget.dispose(),this.sampleCountClearKernel.dispose(),this.outputTargetClearKernel.dispose(),this.auxTargetClearKernel.dispose(),this.auxTarget?.dispose(),this._auxPlaceholder.dispose(),this.sampleCountersStorage.dispose(),this.primeSampleCountersKernel.dispose(),this.tallySampleCountsKernel.dispose(),this._renderTask=null}};var se=new En,fa=class extends bt{constructor(e){super(e),this.kernel=new ua().setWorkgroupSize(8,8,1),this.kernel.context.clampDirect=this.clampDirect,this.kernel.context.clampIndirect=this.clampIndirect}setBVHData(e){this.kernel.context.bvhData=e,this.rebuild()}rebuild(){super.rebuild(),this.kernel.needsUpdate=!0,this.reset()}setRandom(e){this.kernel.context.random=e,this.rebuild()}setShadingModel(e){this.kernel.context.shadingModel=e,this.rebuild()}setCameraUniforms(e){this.kernel.context.camera=e,this.rebuild()}setFilterGlossy(e){this.kernel.filterGlossy=e===0?ra:1/e,this.reset()}setLightsInfo(e){this.kernel.lightsInfo=e,this.kernel.envInfo=e.envInfo,this.rebuild()}setMultipleImportanceSampling(e){this.kernel.misEnabled=e?1:0,this.reset()}setBackgroundInfo(e){this.kernel.backgroundInfo=e,this.rebuild()}setTransmissiveBackground(e){this.kernel.transmissiveBackground=e,this.reset()}compileKernels(){super.compileKernels([this.kernel])}*createRenderTask(){let{kernel:e,maxBounces:t,maxTransparentBounces:r,maxSubsurfaceBounces:a,maxFogBounces:i,cameraInVolume:o,outputTarget:n,sampleCountTarget:s,lowResMode:u}=this,c=new En;e.outputTarget=n,e.sampleCountTarget=s,e.maxBounces=t,e.maxTransparentBounces=r,e.maxSubsurfaceBounces=a,e.maxFogBounces=i,e.cameraInVolume=Number(o),e.globalSeed=this.stableNoise?0:e.globalSeed+1;let d=0,h=0,f=0;for(;;){if(e.maxSamples=this.maxSamples,e.auxTarget=this.auxTarget??this._auxPlaceholder,e.accumulateAux=this.auxTarget?1:0,this.maxSamples!==0&&d>=this.maxSamples){yield f,h=0,f=0;continue}this.getSize(se);let m=Math.sqrt(this.frameBudget),g=u||se.x*se.y<=this.frameBudget;c.x=g?1:Math.ceil(se.x/m),c.y=g?1:Math.ceil(se.y/m);let p=e.tileSize;this.getSize(p).divide(c).ceil(),c.x=Math.ceil(se.x/p.x),c.y=Math.ceil(se.y/p.y);let y=c.x*c.y,S=e.getDispatchSize(p.x,p.y),I=1;y===1&&!u&&(I=Math.max(1,Math.floor(this.frameBudget/(se.x*se.y))));for(let T=0;T<c.x;T++)for(let D=0;D<c.y;D++){e.offset.set(T,D).multiply(p),this.dispatch(e,S);let $=Math.min(p.x,se.x-e.offset.x),F=Math.min(p.y,se.y-e.offset.y);f+=$*F,h++,h>=I&&(yield f,h=0,f=0)}d++}}dispose(){super.dispose(),this.kernel.dispose()}};import{StorageBufferAttribute as oe,Vector2 as hh}from"three/webgpu";import{Vector2 as hd}from"three";import{StorageBufferAttribute as ts}from"three/webgpu";import{uniform as Ln,storage as rs,globalId as fd}from"three/tsl";import{wgslTagFn as md}from"three-mesh-bvh/webgpu";import{StructTypeNode as Kt}from"three/webgpu";var Pn={throughputColor:"vec3f",sampleIndex:"uint",resultColor:"vec4f",emission:"vec3f",scatterPdf:"float",scatterColor:"vec3f",minPdf:"float",origin:"vec3f",isFullyTransmissive:"uint",direction:"vec3f",pixelIndex:"uint",lightDirection:"vec3f",lightPdf:"float",lightEmission:"vec3f",lightDist:"float",lightEvalColor:"vec3f",lightEvalPdf:"float",rayIntersectionIndex:"int",shadowRayIntersectionIndex:"int",lightType:"int",misPdf:"float",alphaDepth:"uint",rayStart:"float",maxDist:"float",dispersionWavelength:"float",auxAlbedo:"uint",auxNormal:"uint",subsurfaceBounces:"uint",fogBounces:"uint",walkPending:"uint",mediumScattered:"uint",fogScatter:"uint",cameraHitLight:"uint",scatterDist:"float",emissionWeight:"float"},w=new ft({hit:R.name,...Pn,medium:k.name},"RayData",[R,k]),dd=new Kt(Pn).getLength();w.getLength=()=>R.getLength()+dd+k.getLength();var z=new Kt({origin:"vec3f",pixelIndex:"uint",direction:"vec3f",rngIndex:"uint",sampleIndex:"uint",maxDist:"float",_alignment0:"uint",_alignment1:"uint",mediumDepth:"vec3f"},"TraceQueuedRay"),Ee=new Kt({barycoord:"vec3f",objectIndex:"int",position:"vec3f",dist:"float",normal:"vec3f",side:"float",indices:"vec4u"},"TraceResult"),St=new Kt({transmittance:"vec3f",objectIndex:"int",skippedOcclusion:"float"},"ShadowTraceResult"),fe=0,Tt=1,ma=2,wt=0,Ye=1,Z=new Kt({frontCount:{type:"uint",atomic:!0},backCount:{type:"uint",atomic:!0},frontCursor:{type:"uint",atomic:!0},backCursor:{type:"uint",atomic:!0},minSamples:{type:"uint",atomic:!0},maxSamples:{type:"uint",atomic:!0},sampleCountMidpoint:{type:"uint",atomic:!0}},"PixelQueueInfo"),_e=4294967295;var pa=class extends v{constructor(){let e={rayDataStorage:rs(new ts(1,1),w),pixelQueue:rs(new ts(1,1),"uint"),pixelQueueInfo:rs(new ts(1,1),Z),targetDimensions:Ln(new hd),frameBudget:Ln(0,"uint"),globalId:fd},t=md`
			fn compute( targetDimensions: vec2u, frameBudget: u32, globalId: vec3u ) -> void {

				let rayDataStorage = &${e.rayDataStorage};
				let pixelQueue = &${e.pixelQueue};

				if ( globalId.x >= targetDimensions.x || globalId.y >= targetDimensions.y ) {

					return;

				}

				let rayCount = min( frameBudget, arrayLength( rayDataStorage ) );
				let pixelIndex = globalId.x + globalId.y * targetDimensions.x;
				if ( pixelIndex < rayCount ) {

					rayDataStorage[ pixelIndex ].pixelIndex = ${_e}u;
					rayDataStorage[ pixelIndex ].resultColor = vec4f( 0.0 );
					rayDataStorage[ pixelIndex ].throughputColor = vec3f( 0.0 );
					rayDataStorage[ pixelIndex ].hit.objectIndex = - 1;
					rayDataStorage[ pixelIndex ].alphaDepth = 0u;
					rayDataStorage[ pixelIndex ].rayIntersectionIndex = - 1;
					rayDataStorage[ pixelIndex ].shadowRayIntersectionIndex = - 1;

				}

				let queueIndex = atomicAdd( &${e.pixelQueueInfo}[ 0 ].frontCount, 1u );
				pixelQueue[ queueIndex ] = ( globalId.x << 16 ) | globalId.y;

			}
		`;super(t(e)),this.defineUniformAccessors(e)}};import{StorageBufferAttribute as as}from"three/webgpu";import{uniform as Ze,storage as is,textureStore as ss,globalId as pd}from"three/tsl";import{proxy as Qt,proxyFn as Xt,wgslTagFn as gd}from"three-mesh-bvh/webgpu";var ga=class extends v{constructor(){let e={envInfo:{value:null},backgroundInfo:{value:null},lightsInfo:{value:null},outputTarget:ss(ee()).toReadWrite(),sampleCountTarget:ss(X()).toReadWrite(),auxTarget:ss(Se()).toReadWrite(),globalSeed:Ze(0,"uint"),misEnabled:Ze(1,"uint"),rayCount:Ze(0,"uint"),maxBounces:Ze(5,"uint"),transmissiveBackground:Ze(xt),accumulateAux:Ze(0,"uint"),lowResMode:Ze(0,"uint"),rayDataStorage:is(new as(1,1),w),rayIntersectionsStorage:is(new as(1,1),Ee),shadowRayIntersectionsStorage:is(new as(1,1),St),globalId:pd},t=Qt("envInfo.value.getTotalSum",e),r=Qt("envInfo.value.intensityNode",e),a=Qt("envInfo.value.sampleColor",e),i=Qt("envInfo.value.getDirPdf",e),o=Qt("backgroundInfo.value.sampleColor",e),n=Xt("lightsInfo.value.getDirectLight",e),s=Xt("lightsInfo.value.getLightHits",e),u=Xt("lightsInfo.value.getEnvironmentPdf",e),c=Xt("lightsInfo.value.getEmissiveHitWeight",e),d=Xt("lightsInfo.value.sampleLight",e),h=gd`

			fn compute(
				// settings
				globalSeed: u32,
				misEnabled: u32,
				rayCount: u32,
				maxBounces: u32,
				transmissiveBackground: u32,
				accumulateAux: u32,
				lowResMode: u32,

				globalId: vec3u
			) -> void {

				let rayDataStorage = &${e.rayDataStorage};
				let rayIntersectionsStorage = &${e.rayIntersectionsStorage};
				let shadowRayIntersectionsStorage = &${e.shadowRayIntersectionsStorage};

				// bound by "rayCount" rather than the pool length. See MaterialKernel
				let index = globalId.x;
				if ( index >= rayCount ) {

					return;

				}

				// skip slots that have never spawned a ray
				// whole structs are read from the buffer, not the pointer alias, which Safari fails to compile
				let input = ${e.rayDataStorage}[ index ];
				if ( input.rayIntersectionIndex < 0 ) {

					return;

				}

				let indexUV = vec2u( input.pixelIndex >> 16, input.pixelIndex & 0xFFFF );
				${A}( globalSeed, indexUV, input.sampleIndex, input.hit.bounce + input.alphaDepth + input.subsurfaceBounces );

				var resultColor = input.resultColor;
				var throughputColor = input.throughputColor;

				// added last, since a camera ray miss overwrites the pixel with the background
				var lightHitColor = vec3f( 0.0 );
				var cameraHitLight = input.cameraHitLight != 0u;

				// resolve the previous surface's NEE shadow ray (pre-scatter throughput). The index
				// is negative when no shadow ray was enqueued last frame
				if ( input.shadowRayIntersectionIndex >= 0 && input.lightPdf > 0.0 ) {

					let shadowHit = ${e.shadowRayIntersectionsStorage}[ u32( input.shadowRayIntersectionIndex ) ];
					let occluded = shadowHit.objectIndex >= 0;
					if ( ! occluded ) {

						let directLight = ${n}(
							input.lightPdf, input.lightEmission, input.lightType, input.lightEvalColor, input.lightEvalPdf,
							shadowHit.transmittance, shadowHit.skippedOcclusion, throughputColor, input.hit.bounce, maxBounces,
						);
						resultColor += vec4f( directLight, 0.0 );

					}

				}

				// emission gathered at the previous surface (pre-scatter throughput). Found light clamps
				// at the depth of the segment that found it, as in Cycles, so one less than the current
				let emission = ${P}( throughputColor * input.emission, max( input.hit.bounce, 1u ) - 1u );
				resultColor += vec4f( emission, 0.0 );

				// reconstruct the scatter record staged by MaterialKernel
				var scatterRec: ${_};
				scatterRec.color = input.scatterColor;
				scatterRec.pdf = input.scatterPdf;

				// the bounce limit, russian roulette, and terminating scatter checks all ran in
				// MaterialKernel, which stages a zeroed pdf and skips the bounce trace when they fire
				var isTerminated = all( throughputColor == vec3f( 0.0 ) ) || input.hit.bounce >= maxBounces || ${lt}( scatterRec );

				// apply the scatter across the traced segment, including the weight of a medium walk
				if ( ! isTerminated ) {

					throughputColor *= scatterRec.color / scatterRec.pdf;

				}

				let isWalking = ! isTerminated && input.walkPending != 0u;
				if ( isWalking ) {

					// the walk hasn't reached a surface yet, so there's no hit to stage. Clear what was
					// resolved and let SubsurfaceKernel accumulate the walk's weight
					rayDataStorage[ index ].emission = vec3f( 0.0 );
					rayDataStorage[ index ].lightPdf = 0.0;
					rayDataStorage[ index ].shadowRayIntersectionIndex = - 1;
					rayDataStorage[ index ].scatterColor = vec3f( 1.0 );
					rayDataStorage[ index ].scatterPdf = 1.0;

				} else if ( ! isTerminated ) {

					let hitResult = ${e.rayIntersectionsStorage}[ u32( input.rayIntersectionIndex ) ];
					let didHitSurface = hitResult.objectIndex >= 0;
					let surfaceDist = select( ${Y}, hitResult.dist, didHitSurface );

					// the segment's medium weight. In fog it scatters at its sampled distance unless a surface is nearer, a
					// vertex staged like a surface hit
					throughputColor *= ${Yr}( input.medium, throughputColor, input.scatterDist, surfaceDist );
					var segmentDist = surfaceDist;
					var didHit = didHitSurface;
					${x("FOG")`
						let isFogScatter = input.scatterDist > 0.0 && input.scatterDist < surfaceDist;
						segmentDist = select( surfaceDist, input.scatterDist, isFogScatter );
						didHit = didHitSurface || isFogScatter;
					`}

					// MIS weights against the light sampling at the vertex this segment left. Camera segments have none,
					// and neither do scatter events in a subsurface walk
					let isMISWeighted = misEnabled != 0u && input.hit.bounce > 0u && input.mediumScattered == 0u;

					// forward hits on area lights along the traced segment, which starts "rayStart" along the ray
					let segmentLightHits = ${s}( input.origin, input.direction, input.rayStart, input.rayStart + segmentDist, throughputColor, input.misPdf, isMISWeighted, input.hit.bounce );
					lightHitColor += segmentLightHits.rgb;
					cameraHitLight = cameraHitLight || ( input.hit.bounce == 0u && segmentLightHits.a > 0.0 );

					if ( didHit ) {

						// stage the hit for MaterialKernel
						rayDataStorage[ index ].hit.barycoord = hitResult.barycoord;
						rayDataStorage[ index ].hit.normal = hitResult.normal;
						rayDataStorage[ index ].hit.side = hitResult.side;
						rayDataStorage[ index ].hit.indices = hitResult.indices.xyz;
						rayDataStorage[ index ].hit.dist = hitResult.dist;
						${x("FOG")`
							rayDataStorage[ index ].fogScatter = select( 0u, 1u, isFogScatter );
						`}

						// a fog scatter has no object, and is staged at "origin". Any non-negative index keeps the slot from
						// being respawned, and MaterialKernel handles the scatter before reading the object
						var position = hitResult.position;
						rayDataStorage[ index ].hit.objectIndex = max( hitResult.objectIndex, 0 );
						${x("FOG")`
							if ( isFogScatter ) {

								position = input.origin + input.direction * ( input.rayStart + input.scatterDist );
								rayDataStorage[ index ].origin = position;

							}
						`}

						// the MIS weight of the hit's emission against sampling it as a light from the previous vertex
						var emissionWeight = 1.0;
						if ( isMISWeighted && didHitSurface ) {

							emissionWeight = ${c}( input.origin, position, hitResult.normal, u32( hitResult.objectIndex ), hitResult.indices.w, input.misPdf );

						}

						rayDataStorage[ index ].emissionWeight = emissionWeight;

						// next event estimation: choose one light or the environment by its estimated
						// contribution. MaterialKernel evaluates the bsdf, or the phase function at a scatter
						// event in fog, and enqueues the shadow ray
						var lightPdf = 0.0;
						if ( misEnabled != 0u ) {

							let lightRec = ${d}( position, ${Er}( ${Fr} ) );
							if ( lightRec.pdf > 0.0 ) {

								lightPdf = lightRec.pdf;
								rayDataStorage[ index ].lightDirection = lightRec.direction;
								rayDataStorage[ index ].lightEmission = lightRec.emission;
								rayDataStorage[ index ].lightDist = lightRec.dist;
								rayDataStorage[ index ].lightType = lightRec.lightType;

							}

						}

						rayDataStorage[ index ].lightPdf = lightPdf;

					} else {

						// the segment escaped the scene: gather the environment for opaque paths, or
						// the background for camera segments and fully transmissive paths
						if ( input.hit.bounce > 0u && input.isFullyTransmissive == 0u ) {

							var misWeight = 1.0;
							if ( isMISWeighted ) {

								// weighted against the light sampling choosing the environment
								let envPdf = ${u}( input.origin, input.direction );
								misWeight = select( 1.0, ${de}( input.misPdf, envPdf ), envPdf > 0.0 );

							}

							let environment = ${a}( input.direction ).rgb * throughputColor * misWeight;
							let environmentLight = ${P}( environment, input.hit.bounce );
							resultColor += vec4f( environmentLight, 0.0 );

						} else {

							// hit the background
							// support multiple transparent background blending techniques
							let rng = ${C}( ${Rr} );
							let bg = ${o}( input.direction, rng );
							if ( input.hit.bounce == 0u ) {

								// sample the background directly if this is the primary ray
								let background = ${P}( bg.a * bg.rgb, input.hit.bounce );
								resultColor = vec4f( background, bg.a );

							} else {

								// transmissive ray handling
								let env = ${a}( input.direction );
								let avg = saturate( dot( throughputColor, vec3f( 1.0 / 3.0 ) ) );
								let transparency = ( 1.0 - bg.a ) * avg;

								var misWeight = 1.0;
								if ( misEnabled != 0u && ${t}() > 0.0 && ${r} > 0.0 ) {

									let envPdf = ${i}( input.direction );
									misWeight = ${de}( input.misPdf, envPdf );

								}

								if ( transmissiveBackground == ${la}u ) {

									// display the env map through transmissive surfaces
									let background = ${P}( env.rgb * throughputColor * misWeight, input.hit.bounce );
									resultColor = vec4f(
										resultColor.rgb + background,
										1.0,
									);

								} else if ( transmissiveBackground == ${ca}u ) {

									// fade the background by the throughput color average
									let background = ${P}( bg.a * bg.rgb * throughputColor * misWeight, input.hit.bounce );
									resultColor = vec4f(
										resultColor.rgb + background,
										1.0 - transparency,
									);

								} else {

									// fade the background by the throughput color average, mixing in env lighting
									var light = mix( env.rgb, bg.rgb, bg.a ) * misWeight;
									let background = ${P}( light * throughputColor, input.hit.bounce );
									resultColor = vec4f(
										resultColor.rgb + background,
										1.0 - transparency,
									);

								}

							}

						}

						isTerminated = true;

					}

				}

				// visible lights are opaque against a transparent background
				resultColor += vec4f( lightHitColor, 0.0 );
				if ( cameraHitLight ) {

					resultColor.a = 1.0;

				}

				// the color rows are stored top down to match a rasterized render target
				let colorIndex = vec2u( indexUV.x, textureDimensions( ${e.outputTarget} ).y - 1u - indexUV.y );
				let storedSamples = textureLoad( ${e.sampleCountTarget}, indexUV ).r & ${j}u;

				if ( isTerminated ) {

					// blend the finished sample into the output and free the slot for a new camera ray
					// the color is updated in place, a layer per channel. Firefox doesn't accept storage textures as
					// function arguments, so the binding is accessed directly
					let sampleCount = storedSamples + 1;
					let prevColor = vec4f(
						textureLoad( ${e.outputTarget}, colorIndex, 0 ).r,
						textureLoad( ${e.outputTarget}, colorIndex, 1 ).r,
						textureLoad( ${e.outputTarget}, colorIndex, 2 ).r,
						textureLoad( ${e.outputTarget}, colorIndex, 3 ).r,
					);
					let blendedColor = ${kr}( prevColor, resultColor, 1.0 / f32( sampleCount ) );
					textureStore( ${e.sampleCountTarget}, indexUV, vec4( ${Ae}u | sampleCount ) );
					textureStore( ${e.outputTarget}, colorIndex, 0, vec4f( blendedColor.r ) );
					textureStore( ${e.outputTarget}, colorIndex, 1, vec4f( blendedColor.g ) );
					textureStore( ${e.outputTarget}, colorIndex, 2, vec4f( blendedColor.b ) );
					textureStore( ${e.outputTarget}, colorIndex, 3, vec4f( blendedColor.a ) );

					// the auxiliary images are blended the same way, in the same row order
					if ( accumulateAux != 0u ) {

						var auxPacked: vec3u;
						for ( var layer = 0u; layer < ${O}u; layer ++ ) {

							auxPacked[ layer ] = textureLoad( ${e.auxTarget}, colorIndex, layer ).r;

						}

						let albedo = unpack4x8unorm( input.auxAlbedo ).rgb;
						let normal = unpack4x8snorm( input.auxNormal ).xyz;
						auxPacked = ${br}( auxPacked, albedo, normal, 1.0 / f32( sampleCount ) );
						for ( var layer = 0u; layer < ${O}u; layer ++ ) {

							textureStore( ${e.auxTarget}, colorIndex, layer, vec4u( auxPacked[ layer ] ) );

						}

					}

					rayDataStorage[ index ].hit.objectIndex = - 1;
					rayDataStorage[ index ].pixelIndex = ${_e}u;

				} else {

					// the low res preview shows the path so far, which the first sample overwrites
					if ( lowResMode != 0u && storedSamples == 0u ) {

						textureStore( ${e.outputTarget}, colorIndex, 0, vec4f( resultColor.r ) );
						textureStore( ${e.outputTarget}, colorIndex, 1, vec4f( resultColor.g ) );
						textureStore( ${e.outputTarget}, colorIndex, 2, vec4f( resultColor.b ) );
						textureStore( ${e.outputTarget}, colorIndex, 3, vec4f( resultColor.a ) );

					}

					rayDataStorage[ index ].resultColor = resultColor;
					rayDataStorage[ index ].throughputColor = throughputColor;
					rayDataStorage[ index ].cameraHitLight = select( 0u, 1u, cameraHitLight );

				}

			}
		`;super(h(e)),this.defineUniformAccessors(e)}};import{StorageBufferAttribute as Yt}from"three/webgpu";import{uniform as It,storage as Zt,globalId as xd}from"three/tsl";import{contextProxy as kn,contextProxyFn as Pe,wgslTagFn as os,rayStruct as vd}from"three-mesh-bvh/webgpu";var xa=class extends v{constructor(){let e={globalSeed:It(0,"uint"),rayCount:It(0,"uint"),filterGlossy:It(1),maxTransparentBounces:It(5,"uint"),maxBounces:It(5,"uint"),maxFogBounces:It(0,"uint"),rayDataStorage:Zt(new Yt(1,1),w),rayQueue:Zt(new Yt(1,1),z),shadowRayQueue:Zt(new Yt(1,1),z),queueCounters:Zt(new Yt(1,1),"uint").toAtomic(),materialSortIndices:Zt(new Yt(1,1),"uint").toReadOnly(),globalId:xd},t=Pe("bvhData.fns.sampleTrianglePoint"),r=Pe("shadingModel.fns.getSurfaceRecord"),a=Pe("shadingModel.fns.bsdfSample"),i=Pe("shadingModel.fns.bsdfEvalPdf"),o=Pe("shadingModel.fns.getMaterialMedium"),n=Pe("shadingModel.fns.applyDispersion"),s=Pe("shadingModel.fns.isAuxSurface"),u=Pe("shadingModel.fns.isMatte"),c=kn("shadingModel.storage.materials"),d=kn("bvhData.storage.objects"),h=os`
			fn queueShadowRay( input: ${w}, hitPoint: vec3f, hitNormal: vec3f, stack: ${L} ) -> i32 {

				var shadowRay: ${vd};
				${Hr}( hitPoint, hitNormal, input.lightDirection, input.lightDist, &shadowRay );

				var queuedRay: ${z};
				queuedRay.origin = shadowRay.origin;
				queuedRay.direction = shadowRay.direction;
				queuedRay.maxDist = shadowRay.maxDist;
				queuedRay.pixelIndex = input.pixelIndex;
				queuedRay.rngIndex = input.hit.bounce + input.alphaDepth + input.subsurfaceBounces;
				queuedRay.sampleIndex = input.sampleIndex;
				queuedRay.mediumDepth = ${Qr}( stack, queuedRay.maxDist );

				let shadowIndex = atomicAdd( &${e.queueCounters}[ ${Tt}u ], 1u );
				${e.shadowRayQueue}[ shadowIndex ] = queuedRay;
				return i32( shadowIndex );

			}
		`,f=os`
			fn queueRay(
				index: u32, input: ${w}, origin: vec3f, direction: vec3f, rngIndex: u32, maxDist: f32,
				medium: ${k}, throughput: vec3f,
			) -> void {

				let indexUV = vec2u( input.pixelIndex >> 16, input.pixelIndex & 0xFFFF );
				${A}( ${e.globalSeed}, indexUV, input.sampleIndex, rngIndex );
				var scatterDist = 0.0;
				${x("FOG")`
					scatterDist = ${pt}( medium, throughput, ${C}( ${Me} ) );
				`}

				var queuedRay: ${z};
				queuedRay.origin = origin;
				queuedRay.direction = direction;
				queuedRay.pixelIndex = input.pixelIndex;
				queuedRay.rngIndex = rngIndex;
				queuedRay.sampleIndex = input.sampleIndex;
				queuedRay.maxDist = select( maxDist, select( scatterDist, min( maxDist, scatterDist ), maxDist > 0.0 ), scatterDist > 0.0 );

				let rayIndex = atomicAdd( &${e.queueCounters}[ ${fe}u ], 1u );
				${e.rayQueue}[ rayIndex ] = queuedRay;
				${e.rayDataStorage}[ index ].rayIntersectionIndex = i32( rayIndex );
				${e.rayDataStorage}[ index ].scatterDist = scatterDist;

			}
		`,m=os`

			fn compute(
				globalSeed: u32,
				rayCount: u32,
				filterGlossy: f32,
				maxTransparentBounces: u32,
				maxBounces: u32,
				maxFogBounces: u32,

				globalId: vec3u
			) -> void {

				let rayDataStorage = &${e.rayDataStorage};

				// bound by "rayCount" rather than the pool length. The dispatch rounds up to the
				// workgroup size and those extra slots hold a zeroed pixel index
				var index = globalId.x;
				if ( index >= rayCount ) {

					return;

				}

				${x("MATERIAL_GRAPHS")`
					// read the slots in their sorted order
					index = ${e.materialSortIndices}[ index ];
				`}

				// whole structs are read from the buffer, not the pointer alias, which Safari fails to compile
				let input = ${e.rayDataStorage}[ index ];
				if ( input.hit.objectIndex >= 0 && input.walkPending == 0u ) {

					// evaluate the vertex staged by LogicKernel. Paths still walking a medium have none, and
					// CameraRayKernel starts new paths in the free slots
					let indexUV = vec2u( input.pixelIndex >> 16, input.pixelIndex & 0xFFFF );
					${A}( globalSeed, indexUV, input.sampleIndex, input.hit.bounce + input.alphaDepth + input.subsurfaceBounces );

					// the medium the path is in, which the bsdf sample may enter or exit
					var medium = input.medium;
					var throughputColor = input.throughputColor;

					// The vertex's next direction, its evaluation toward the light LogicKernel selected, and where the
					// bounce and shadow rays start. The shadow ray leaves the hit point, offset off the surface along its
					// normal, which stays zero in fog
					var scatterRec: ${_};
					var lightEvalColor = vec3f( 0.0 );
					var lightEvalPdf = 0.0;
					var bounceOrigin = input.origin;
					var shadowHitPoint = input.origin;
					var shadowHitNormal = vec3f( 0.0 );
					var shadowStack = medium.stack;
					var emission = vec3f( 0.0 );
					var minPdf = input.minPdf;
					var isFullyTransmissive = 0u;
					var keepsScatterPdf = false;
					var fogBounces = input.fogBounces;
					var isTerminated = false;

					// without fog the surface branch below is a plain block
					${x("FOG")`
						if ( input.fogScatter != 0u ) {

							// A scatter event in fog, staged at "origin" by LogicKernel. The phase function is its own pdf, so a
							// sample's weight is one. Out of fog bounces the path ends here, keeping the light sampled at it
							lightEvalPdf = ${dt}( dot( input.direction, input.lightDirection ), medium.anisotropy );
							lightEvalColor = vec3f( lightEvalPdf );
							scatterRec.direction = ${ut}( input.direction, medium.anisotropy, ${C}( ${it} ) );
							scatterRec.pdf = ${dt}( dot( input.direction, scatterRec.direction ), medium.anisotropy );
							scatterRec.color = vec3f( scatterRec.pdf );
							isTerminated = fogBounces >= maxFogBounces;
							fogBounces ++;

						} else
					`} {

						let objectInfo = ${d}[ u32( input.hit.objectIndex ) ];
						let materialInfo = ${c}[ objectInfo.materialIndex ];

						var vertexData = ${t}( input.hit.barycoord, input.hit.indices, objectInfo.attributesOffset );
						vertexData.normal = normalize( transpose( objectInfo.inverseMatrixWorld ) * vec4f( vertexData.normal.xyz, 0.0 ) );
						vertexData.tangent = vec4f( ( objectInfo.matrixWorld * vec4f( vertexData.tangent.xyz, 0.0 ) ).xyz, vertexData.tangent.w );
						vertexData.position = ( objectInfo.matrixWorld * vec4f( vertexData.position, 1.0 ) ).xyz;

						let view = - input.direction;

						// blur glossy surfaces after low-probability bounces to suppress fireflies,
						// from the Cycles "filter glossy" approach in integrator/surface_shader.h
						let blurRoughness = sqrt( clamp( 1.0 - filterGlossy * input.minPdf, 0.0, 1.0 ) ) * 0.5;

						var surface = ${r}( materialInfo, objectInfo.color, vertexData, input.hit, view, blurRoughness );
						let materialMedium = ${o}( objectInfo.materialIndex );

						// a matte surface hit by the camera ray renders as a fully transparent, behind the lights its
						// segment passed, which stay opaque: at this point the result holds only those light hits
						let isMatte = ${u}( surface ) && input.hit.bounce == 0u;
						if ( isMatte ) {

							rayDataStorage[ index ].resultColor = vec4f( input.resultColor.rgb, select( 0.0, 1.0, input.cameraHitLight != 0u ) );
							rayDataStorage[ index ].throughputColor = vec3f( 0.0 );
							rayDataStorage[ index ].emission = vec3f( 0.0 );
							rayDataStorage[ index ].lightPdf = 0.0;
							rayDataStorage[ index ].shadowRayIntersectionIndex = - 1;
							return;

						}

						// Stochastically pass through partially transparent surfaces by re-enqueueing
						// the ray at the hit point, advancing the alpha depth but not the bounce count. A
						// fog volume's boundary is always passed, entering or leaving its volume
						let passesThrough = ${x("FOG")`materialMedium.fogVolume ||`} ${te}( ${Ar} ) > surface.opacity;
						if ( passesThrough ) {

							// out of transparent bounces, so stop rather than shading a surface that
							// should be invisible. A zeroed throughput terminates in LogicKernel.
							if ( input.alphaDepth >= maxTransparentBounces ) {

								rayDataStorage[ index ].throughputColor = vec3f( 0.0 );
								rayDataStorage[ index ].emission = vec3f( 0.0 );
								rayDataStorage[ index ].lightPdf = 0.0;
								rayDataStorage[ index ].shadowRayIntersectionIndex = - 1;
								return;

							}

							${x("FOG")`
								if ( materialMedium.fogVolume ) {

									var stack = medium.stack;
									if ( input.hit.side > 0.0 ) {

										${Ne}( &stack, objectInfo.materialIndex );

									} else {

										${qe}( &stack, objectInfo.materialIndex );

									}

									// a whole struct is written to the buffer, not through the pointer alias, which Safari fails to compile
									medium = ${he}( stack );
									${e.rayDataStorage}[ index ].medium = medium;

								}
							`}

							let alphaOrigin = ${we}( vertexData.position.xyz, input.direction, input.hit.normal );
							if ( medium.subsurface != 0u ) {

								// inside a medium, SubsurfaceKernel walks on past the surface, from the surface. No fog
								// distance is sampled for a walked segment
								rayDataStorage[ index ].walkPending = 1u;
								rayDataStorage[ index ].origin = alphaOrigin;
								rayDataStorage[ index ].rayStart = 0.0;
								rayDataStorage[ index ].scatterDist = 0.0;

							} else {

								// the origin advanced to the hit point, so the remaining budget shrinks by the distance already
								// traced. The ray keeps its origin, and only the queued traversal starts past the surface
								let maxDist = max( input.maxDist - input.hit.dist, 0.0 );
								${f}(
									index, input, alphaOrigin, input.direction, input.hit.bounce + input.alphaDepth + 1u + input.subsurfaceBounces,
									maxDist, medium, throughputColor,
								);
								rayDataStorage[ index ].rayStart = input.rayStart + input.hit.dist;
								rayDataStorage[ index ].maxDist = maxDist;

							}

							// the surface is skipped, so no scatter or emission is staged for LogicKernel.
							// "pdf" is left alone so the previous scatter still weights the forward MIS,
							// and "bsdf" matches it so applying the scatter leaves the throughput as is.
							rayDataStorage[ index ].alphaDepth = input.alphaDepth + 1u;
							rayDataStorage[ index ].emission = vec3f( 0.0 );
							rayDataStorage[ index ].scatterColor = vec3f( input.scatterPdf );
							rayDataStorage[ index ].lightPdf = 0.0;
							rayDataStorage[ index ].shadowRayIntersectionIndex = - 1;
							return;

						}

						// apply the hero wavelength to dispersive surfaces, folding the spectral weight
						// into the throughput at the path's first dispersive interaction
						${x("TRANSMISSION")`
							let wavelength = abs( input.dispersionWavelength );
							if ( ${n}( &surface, wavelength ) && input.dispersionWavelength < 0.0 ) {

								rayDataStorage[ index ].dispersionWavelength = wavelength;
								throughputColor *= ${na}( wavelength );
								rayDataStorage[ index ].throughputColor = throughputColor;

							}
						`}

						// emission, resolved by LogicKernel
						emission = surface.emission * input.emissionWeight;

						// the previous vertex's light sample already passed a surface hidden from shadow rays, so this one
						// skips lights behind it. Camera rays have no previous light sample
						let isMISWeighted = input.hit.bounce > 0u && input.mediumScattered == 0u;
						let isShadowHidden = isMISWeighted && objectInfo.visibleToShadowRays == 0u;
						let skipsLight = isShadowHidden && dot( input.lightDirection, input.hit.normal ) < 0.0;

						// evaluate the bsdf toward the light LogicKernel selected. The light pdf is 0 if NEE is disabled
						if ( input.lightPdf > 0.0 && ! skipsLight ) {

							let evalRec = ${i}( input.hit, surface, view, input.lightDirection );
							lightEvalColor = evalRec.color;
							lightEvalPdf = evalRec.pdf;
							shadowHitPoint = vertexData.position.xyz;
							shadowHitNormal = input.hit.normal;
							shadowStack = ${Kr}(
								medium.stack, objectInfo.materialIndex, input.hit.side, ! materialMedium.volume,
								input.direction, input.lightDirection, input.hit.normal,
							);

						}

						// sample the next bounce direction
						scatterRec = ${a}( input.hit, surface, view );

						// The first surface the path scatters off fills the denoiser's auxiliary images. Until one is
						// found the last mirror or transmission hit stands in, for paths that reach the environment.
						// The albedo is tinted by the throughput of the surfaces looked past to reach it. The packed
						// albedo's alpha marks the surface found
						let auxFound = unpack4x8unorm( input.auxAlbedo ).a != 0.0;
						if ( ! auxFound ) {

							let isAuxSurface = ${s}( surface, scatterRec );
							let auxAlbedo = saturate( throughputColor * surface.color );
							rayDataStorage[ index ].auxAlbedo = pack4x8unorm( vec4f( auxAlbedo, select( 0.0, 1.0, isAuxSurface ) ) );
							rayDataStorage[ index ].auxNormal = pack4x8snorm( vec4f( surface.normal, 0.0 ) );

						}

						isTerminated = all( scatterRec.color == vec3f( 0.0 ) ) || ${lt}( scatterRec );
						isFullyTransmissive = input.isFullyTransmissive & select( 0u, 1u, scatterRec.isTransmissive );

						// transmitting through a surface hidden from shadow rays keeps the previous vertex's pdf for MIS, like
						// an alpha pass through
						keepsScatterPdf = isShadowHidden && scatterRec.isTransmissive;

						// track the smallest pdf seen along the path for the glossy filter
						minPdf = min( input.minPdf, scatterRec.pdf );

						// refracting through a volume's surface enters or exits it
						if ( scatterRec.isTransmissive && materialMedium.volume ) {

							var stack = medium.stack;
							if ( input.hit.side > 0.0 ) {

								${Ne}( &stack, objectInfo.materialIndex );

							} else {

								${qe}( &stack, objectInfo.materialIndex );

							}

							// a subsurface volume isn't on the stack, refracting into one starts a walk through it
							medium = ${he}( stack );
							if ( input.hit.side > 0.0 && ${Ht}( objectInfo.materialIndex ) ) {

								medium = ${qr}( objectInfo.materialIndex );
								medium.stack = stack;

							}

							// a whole struct is written to the buffer, not through the pointer alias, which Safari fails to compile
							${e.rayDataStorage}[ index ].medium = medium;

						}

						bounceOrigin = ${we}( vertexData.position.xyz, scatterRec.direction, input.hit.normal );

					}

					// decide termination now so finished paths skip the bounce trace entirely - a
					// zeroed pdf reads as a terminating scatter in LogicKernel, which still resolves
					// the vertex's emission and NEE before freeing the slot
					let newBounce = input.hit.bounce + 1u;
					isTerminated = isTerminated || newBounce >= maxBounces;

					// Russian roulette from the second vertex on, as in Cycles' path_state_continuation_probability
					if ( ! isTerminated && input.hit.bounce >= 1u ) {

						let rrThroughput = throughputColor * scatterRec.color / scatterRec.pdf;
						let rrProb = saturate( sqrt( max( max( rrThroughput.r, rrThroughput.g ), rrThroughput.b ) ) );
						isTerminated = rrProb <= 0.0 || ${te}( ${Mr} ) > rrProb;
						if ( ! isTerminated ) {

							// fold the survival boost into the scatter color so LogicKernel's
							// throughput update applies it without a separate division
							scatterRec.color /= rrProb;

						}

					}

					// Write the ray storage content here since things like the emissive value is read
					// in the logic kernel on the subsequent frame.
					rayDataStorage[ index ].scatterColor = scatterRec.color;
					rayDataStorage[ index ].scatterPdf = select( scatterRec.pdf, 0.0, isTerminated );
					rayDataStorage[ index ].misPdf = select( scatterRec.pdf, input.misPdf, keepsScatterPdf );
					rayDataStorage[ index ].minPdf = minPdf;
					rayDataStorage[ index ].isFullyTransmissive = isFullyTransmissive;
					rayDataStorage[ index ].emission = emission;
					rayDataStorage[ index ].hit.bounce = newBounce;
					rayDataStorage[ index ].fogBounces = fogBounces;
					rayDataStorage[ index ].mediumScattered = 0u;
					rayDataStorage[ index ].fogScatter = 0u;

					// the NEE shadow ray below still resolves the vertex's direct light, so only
					// the bounce segment is skipped for finished paths. Inside a medium, SubsurfaceKernel walks it
					if ( ! isTerminated ) {

						rayDataStorage[ index ].origin = bounceOrigin;
						rayDataStorage[ index ].direction = scatterRec.direction;
						rayDataStorage[ index ].rayStart = 0.0;
						rayDataStorage[ index ].maxDist = 0.0;
						if ( medium.subsurface != 0u ) {

							// no fog distance is sampled for a walked segment
							rayDataStorage[ index ].walkPending = 1u;
							rayDataStorage[ index ].scatterDist = 0.0;

						} else {

							${f}(
								index, input, bounceOrigin, scatterRec.direction, newBounce + input.alphaDepth + input.subsurfaceBounces,
								0.0, medium, throughputColor * scatterRec.color / scatterRec.pdf,
							);

						}

					}

					// enqueue the shadow ray toward the light LogicKernel selected
					if ( input.lightPdf > 0.0 && lightEvalPdf > 0.0 ) {

						rayDataStorage[ index ].lightEvalColor = lightEvalColor;
						rayDataStorage[ index ].lightEvalPdf = lightEvalPdf;
						rayDataStorage[ index ].shadowRayIntersectionIndex = ${h}( input, shadowHitPoint, shadowHitNormal, shadowStack );

					} else {

						rayDataStorage[ index ].lightPdf = 0.0;
						rayDataStorage[ index ].shadowRayIntersectionIndex = - 1;

					}

				}

			}
		`;super(m(e)),this.defineUniformAccessors(e)}};import{StorageBufferAttribute as ns}from"three/webgpu";import{uniform as Bn,storage as ls,globalId as yd}from"three/tsl";import{contextProxy as On,wgslTagFn as bd,wgslTagCode as va}from"three-mesh-bvh/webgpu";var $t=class extends v{constructor(e={}){let{pass:t="count"}=e,r={rayCount:Bn(0,"uint"),keyCount:Bn(1,"uint"),rayDataStorage:ls(new ns(1,1),w).toReadOnly(),materialSortOffsets:ls(new ns(1,1),"uint").toAtomic(),materialSortIndices:ls(new ns(1,1),"uint"),globalId:yd},a=On("bvhData.storage.objects"),i=On("shadingModel.storage.materials"),o=va`

			var position = 0u;
			for ( var key = 0u; key < keyCount; key ++ ) {

				let count = atomicLoad( &${r.materialSortOffsets}[ key ] );
				atomicStore( &${r.materialSortOffsets}[ key ], position );
				position += count;

			}

		`,n=va`

			let rayDataStorage = &${r.rayDataStorage};
			let index = globalId.x;
			if ( index >= rayCount ) {

				return;

			}

			var key = 0u;
			let objectIndex = rayDataStorage[ index ].hit.objectIndex;
			if ( objectIndex >= 0 && rayDataStorage[ index ].walkPending == 0u && rayDataStorage[ index ].fogScatter == 0u ) {

				let materialIndex = ${a}[ u32( objectIndex ) ].materialIndex;
				key = u32( ${i}[ materialIndex ].graphIndex + 1 );

			}

			${t==="write"?va`

				let position = atomicAdd( &${r.materialSortOffsets}[ key ], 1u );
				${r.materialSortIndices}[ position ] = index;

			`:va`

				atomicAdd( &${r.materialSortOffsets}[ key ], 1u );

			`}

		`,s=bd`

			fn compute( rayCount: u32, keyCount: u32, globalId: vec3u ) -> void {

				${t==="offsets"?o:n}

			}
		`;super(s(r)),this.defineUniformAccessors(r)}};import{StorageBufferAttribute as cs}from"three/webgpu";import{storage as us,uniform as Sd,globalId as Td}from"three/tsl";import{contextProxy as Hn,wgslTagFn as wd}from"three-mesh-bvh/webgpu";var ya=class extends v{constructor(){let e={globalSeed:Sd(0,"uint"),rayQueue:us(new cs(1,1),z),queueCounters:us(new cs(1,1),"uint"),rayIntersectionsStorage:us(new cs(1,1),Ee),globalId:Td},t=Hn("bvhData.fns.raycastFirstHit.outputType"),r=Hn("bvhData.fns.raycastFirstHit"),a=wd`

			fn compute( globalSeed: u32, globalId: vec3u ) -> void {

				let rayQueue = &${e.rayQueue};
				let queueCounters = &${e.queueCounters};
				let rayIntersectionsStorage = &${e.rayIntersectionsStorage};

				let index = globalId.x;
				if ( index >= queueCounters[ ${fe}u ] ) {

					return;

				}

				// whole structs are read from the buffer, not the pointer alias, which Safari fails to compile
				let queuedRay = ${e.rayQueue}[ index ];
				let indexUV = vec2u( queuedRay.pixelIndex >> 16, queuedRay.pixelIndex & 0xFFFF );
				${A}( globalSeed, indexUV, queuedRay.sampleIndex, queuedRay.rngIndex );

				let ray = Ray( queuedRay.origin, queuedRay.direction, queuedRay.maxDist );
				var hitResult: ${t};
				if ( ${r}( ray, &hitResult ) ) {

					rayIntersectionsStorage[ index ].barycoord = hitResult.barycoord;
					rayIntersectionsStorage[ index ].objectIndex = i32( hitResult.objectIndex );
					rayIntersectionsStorage[ index ].position = ray.origin + ray.direction * hitResult.dist;
					rayIntersectionsStorage[ index ].dist = hitResult.dist;
					rayIntersectionsStorage[ index ].normal = hitResult.normal.xyz;
					rayIntersectionsStorage[ index ].side = hitResult.side;
					rayIntersectionsStorage[ index ].indices = hitResult.indices;

				} else {

					rayIntersectionsStorage[ index ].objectIndex = - 1;

				}

			}
		`;super(a(e)),this.defineUniformAccessors(e)}};import{StorageBufferAttribute as ds}from"three/webgpu";import{storage as hs,uniform as Id,globalId as $d}from"three/tsl";import{contextProxy as zn,wgslTagFn as Dd}from"three-mesh-bvh/webgpu";var ba=class extends v{constructor(){let e={globalSeed:Id(0,"uint"),shadowRayQueue:hs(new ds(1,1),z),queueCounters:hs(new ds(1,1),"uint"),shadowRayIntersectionsStorage:hs(new ds(1,1),St),globalId:$d},t=zn("bvhData.fns.raycastFirstHit.outputType"),r=zn("bvhData.fns.raycastShadow"),a=Dd`

			fn compute( globalSeed: u32, globalId: vec3u ) -> void {

				let shadowRayQueue = &${e.shadowRayQueue};
				let queueCounters = &${e.queueCounters};
				let shadowRayIntersectionsStorage = &${e.shadowRayIntersectionsStorage};

				let index = globalId.x;
				if ( index >= queueCounters[ ${Tt}u ] ) {

					return;

				}

				// whole structs are read from the buffer, not the pointer alias, which Safari fails to compile
				let queuedRay = ${e.shadowRayQueue}[ index ];
				let indexUV = vec2u( queuedRay.pixelIndex >> 16, queuedRay.pixelIndex & 0xFFFF );
				${A}( globalSeed, indexUV, queuedRay.sampleIndex, queuedRay.rngIndex );

				let ray = Ray( queuedRay.origin, queuedRay.direction, queuedRay.maxDist );
				var hitResult: ${t};
				let occluded = ${r}( ray, &hitResult );
				shadowRayIntersectionsStorage[ index ].objectIndex = select( - 1, i32( hitResult.objectIndex ), occluded );
				shadowRayIntersectionsStorage[ index ].skippedOcclusion = hitResult.skippedOcclusion;
				shadowRayIntersectionsStorage[ index ].transmittance = ${Xr}( queuedRay.mediumDepth + hitResult.fogDepth, hitResult.occlusion );

			}
		`;super(a(e)),this.defineUniformAccessors(e)}};import{StorageBufferAttribute as fs}from"three/webgpu";import{storage as ms,uniform as Sa,globalId as _d}from"three/tsl";import{contextProxy as Rd,wgslTagFn as Cd}from"three-mesh-bvh/webgpu";var Ta=class extends v{constructor(){let e={globalSeed:Sa(0,"uint"),maxSubsurfaceBounces:Sa(256,"uint"),stepsPerPass:Sa(16,"uint"),rayCount:Sa(0,"uint"),rayDataStorage:ms(new fs(1,1),w),mediumQueue:ms(new fs(1,1),"uint"),rayIntersectionsStorage:ms(new fs(1,1),Ee),globalId:_d},t=Rd("bvhData.fns.raycastFirstHit.outputType"),r=Cd`

			fn compute( globalSeed: u32, maxSubsurfaceBounces: u32, stepsPerPass: u32, rayCount: u32, globalId: vec3u ) -> void {

				let rayDataStorage = &${e.rayDataStorage};
				let mediumQueue = &${e.mediumQueue};
				let rayIntersectionsStorage = &${e.rayIntersectionsStorage};

				if ( globalId.x >= mediumQueue[ ${wt}u ] ) {

					return;

				}

				let index = mediumQueue[ ${Ye}u + globalId.x ];
				// whole structs are read from the buffer, not the pointer alias, which Safari fails to compile
				let input = ${e.rayDataStorage}[ index ];
				let medium = input.medium;

				let indexUV = vec2u( input.pixelIndex >> 16, input.pixelIndex & 0xFFFF );
				${A}( globalSeed, indexUV, input.sampleIndex, input.hit.bounce + input.alphaDepth + input.subsurfaceBounces );

				var ray = Ray( input.origin, input.direction, 0.0 );
				var hitResult: ${t};
				var weight = input.scatterColor;
				var subsurfaceBounces = input.subsurfaceBounces;
				var hasScattered = false;
				var isFinished = false;
				var isTerminated = false;

				for ( var i = 0u; i < stepsPerPass; i ++ ) {

					var stepWeight = vec3f( 0.0 );
					let walkStep = ${Zr}(
						medium, input.throughputColor * weight / input.scatterPdf, maxSubsurfaceBounces,
						&ray, &hitResult, &stepWeight, &subsurfaceBounces,
					);
					weight *= stepWeight;

					if ( walkStep == ${Ot}u ) {

						// The hit fills the ray results from the back, by the walk's medium queue position, while the
						// traced rays fill them from the front. A path slot walking a medium queued no ray this round,
						// so the two ranges never exceed the slot count or overlap
						let resultIndex = rayCount - 1u - globalId.x;
						rayIntersectionsStorage[ resultIndex ].barycoord = hitResult.barycoord;
						// a walk that leaves without hitting anything is a miss, as in the trace kernel
						rayIntersectionsStorage[ resultIndex ].objectIndex = select( - 1, i32( hitResult.objectIndex ), hitResult.didHit );
						rayIntersectionsStorage[ resultIndex ].position = ray.origin + ray.direction * hitResult.dist;
						rayIntersectionsStorage[ resultIndex ].dist = hitResult.dist;
						rayIntersectionsStorage[ resultIndex ].normal = hitResult.normal.xyz;
						rayIntersectionsStorage[ resultIndex ].side = hitResult.side;
						rayIntersectionsStorage[ resultIndex ].indices = hitResult.indices;
						rayDataStorage[ index ].rayIntersectionIndex = i32( resultIndex );

						isFinished = true;
						break;

					} else if ( walkStep == ${mt}u ) {

						isTerminated = true;
						break;

					}

					hasScattered = true;
					${ot}();

				}

				// a zeroed pdf terminates the path in LogicKernel
				rayDataStorage[ index ].scatterColor = weight;
				rayDataStorage[ index ].scatterPdf = select( input.scatterPdf, 0.0, isTerminated );
				rayDataStorage[ index ].origin = ray.origin;
				rayDataStorage[ index ].direction = ray.direction;
				rayDataStorage[ index ].subsurfaceBounces = subsurfaceBounces;
				rayDataStorage[ index ].walkPending = select( 1u, 0u, isFinished || isTerminated );
				if ( hasScattered ) {

					rayDataStorage[ index ].mediumScattered = 1u;
					rayDataStorage[ index ].isFullyTransmissive = 0u;

				}

			}
		`;super(r(e)),this.defineUniformAccessors(e)}};import{StorageBufferAttribute as Vn}from"three/webgpu";import{uniform as Fd,storage as Un,globalId as Md}from"three/tsl";import{wgslTagFn as Nd}from"three-mesh-bvh/webgpu";var wa=class extends v{constructor(){let e={rayCount:Fd(0,"uint"),rayDataStorage:Un(new Vn(1,1),w).toReadOnly(),mediumQueue:Un(new Vn(1,1),"uint").toAtomic(),globalId:Md},t=Nd`

			fn compute( rayCount: u32, globalId: vec3u ) -> void {

				let rayDataStorage = &${e.rayDataStorage};
				let mediumQueue = &${e.mediumQueue};

				let index = globalId.x;
				if ( index >= rayCount ) {

					return;

				}

				if ( rayDataStorage[ index ].walkPending != 0u && rayDataStorage[ index ].hit.objectIndex >= 0 ) {

					let queueIndex = atomicAdd( &mediumQueue[ ${wt}u ], 1u );
					atomicStore( &mediumQueue[ ${Ye}u + queueIndex ], index );

				}

			}
		`;super(t(e)),this.defineUniformAccessors(e)}};import{Vector2 as Ad}from"three";import{StorageBufferAttribute as ps}from"three/webgpu";import{uniform as Ia,storage as gs,textureStore as Ed,globalId as Pd}from"three/tsl";import{contextProxyFn as Ld,rayStruct as kd,wgslTagFn as Bd}from"three-mesh-bvh/webgpu";var Od=4,$a=class extends v{constructor(){let e={globalSeed:Ia(0,"uint"),targetDimensions:Ia(new Ad),maxSamples:Ia(0,"uint"),rayCount:Ia(0,"uint"),sampleCountTarget:Ed(X()).toReadWrite(),rayDataStorage:gs(new ps(1,1),w),pixelQueue:gs(new ps(1,1),"uint"),pixelQueueInfo:gs(new ps(1,1),Z),globalId:Pd},t=Ld("bvhData.fns.getCameraRay"),r=Bd`

			fn compute(
				globalSeed: u32,
				targetDimensions: vec2u,
				maxSamples: u32,
				rayCount: u32,

				globalId: vec3u
			) -> void {

				let rayDataStorage = &${e.rayDataStorage};
				let pixelQueue = &${e.pixelQueue};

				// bound by "rayCount" rather than the pool length. The dispatch rounds up to the
				// workgroup size and those extra slots hold a zeroed pixel index
				let index = globalId.x;
				if ( index >= rayCount ) {

					return;

				}

				// whole structs are read from the buffer, not the pointer alias, which Safari fails to compile
				let input = ${e.rayDataStorage}[ index ];
				if ( input.hit.objectIndex >= 0 ) {

					return;

				}

				// pop from the front of the queue, then the back, until a pixel takes a sample
				let frontCount = atomicLoad( &${e.pixelQueueInfo}[ 0 ].frontCount );
				let backCount = atomicLoad( &${e.pixelQueueInfo}[ 0 ].backCount );

				var pixelIndex = 0u;
				var indexUV = vec2u( 0u );
				var samples = 0u;
				var ray: ${kd};
				var hasPixel = false;
				for ( var attempt = 0u; attempt < ${Od}u; attempt ++ ) {

					var queueIndex = atomicAdd( &${e.pixelQueueInfo}[ 0 ].frontCursor, 1u );
					if ( queueIndex >= frontCount ) {

						let backIndex = atomicAdd( &${e.pixelQueueInfo}[ 0 ].backCursor, 1u );
						if ( backIndex >= backCount ) {

							break;

						}

						queueIndex = arrayLength( pixelQueue ) - 1u - backIndex;

					}

					pixelIndex = pixelQueue[ queueIndex ];
					indexUV = vec2u( pixelIndex >> 16, pixelIndex & 0xFFFF );

					// skip the pixel if it has hit the sample limit
					let combinedField = textureLoad( ${e.sampleCountTarget}, indexUV ).r;
					samples = ( ${j}u & combinedField );
					if ( maxSamples != 0u && samples >= maxSamples ) {

						continue;

					}

					${A}( globalSeed, indexUV, samples, 0 );

					if ( ${t}( indexUV, ${C}( ${_r} ), vec2f( targetDimensions ), &ray ) ) {

						hasPixel = true;
						break;

					}

					// the camera declined the pixel. With a sample cap the pixel counts as finished, since it
					// will never take a sample
					// TODO: mark declined pixels with their own flag rather than a fake sample count, and let the
					// camera say whether a pixel is declined for good or only for this sample
					if ( maxSamples != 0u ) {

						textureStore( ${e.sampleCountTarget}, indexUV, vec4( ( combinedField & ~${j}u ) | maxSamples ) );

					}

				}

				// nothing to sample this round, so the slot stays idle
				if ( ! hasPixel ) {

					rayDataStorage[ index ].pixelIndex = ${_e}u;
					rayDataStorage[ index ].rayIntersectionIndex = - 1;
					rayDataStorage[ index ].shadowRayIntersectionIndex = - 1;
					return;

				}

				ray.direction = normalize( ray.direction );

				rayDataStorage[ index ].origin = ray.origin;
				rayDataStorage[ index ].direction = ray.direction;
				rayDataStorage[ index ].pixelIndex = pixelIndex;
				rayDataStorage[ index ].sampleIndex = samples;
				rayDataStorage[ index ].hit.bounce = 0u;
				rayDataStorage[ index ].throughputColor = vec3f( 1.0 );
				rayDataStorage[ index ].resultColor = vec4f( 0.0, 0.0, 0.0, 1.0 );
				rayDataStorage[ index ].scatterColor = vec3f( 1.0 );
				rayDataStorage[ index ].scatterPdf = 1.0;
				rayDataStorage[ index ].minPdf = 1.0;
				rayDataStorage[ index ].isFullyTransmissive = 1u;
				rayDataStorage[ index ].emission = vec3f( 0.0 );
				rayDataStorage[ index ].lightPdf = 0.0;
				rayDataStorage[ index ].alphaDepth = 0u;
				rayDataStorage[ index ].rayStart = 0.0;
				rayDataStorage[ index ].maxDist = ray.maxDist;
				rayDataStorage[ index ].shadowRayIntersectionIndex = - 1;
				rayDataStorage[ index ].dispersionWavelength = - ${oa}( ${te}( ${Nr} ) );
				rayDataStorage[ index ].auxAlbedo = 0u;
				rayDataStorage[ index ].auxNormal = 0u;
				rayDataStorage[ index ].subsurfaceBounces = 0u;
				rayDataStorage[ index ].fogBounces = 0u;
				rayDataStorage[ index ].walkPending = 0u;
				rayDataStorage[ index ].mediumScattered = 0u;
				rayDataStorage[ index ].fogScatter = 0u;
				rayDataStorage[ index ].cameraHitLight = 0u;

				// marks the slot as spawned this round. CameraMediumKernel replaces it with the ray's queue index
				rayDataStorage[ index ].rayIntersectionIndex = 0;

				// write the active params & dispatched flag
				textureStore( ${e.sampleCountTarget}, indexUV, vec4( ${vt}u | ${Ae}u | samples ) );

			}
		`;super(r(e)),this.defineUniformAccessors(e)}};import{StorageBufferAttribute as xs}from"three/webgpu";import{uniform as vs,storage as ys,globalId as Hd}from"three/tsl";import{wgslTagFn as zd}from"three-mesh-bvh/webgpu";var Da=class extends v{constructor(){let e={globalSeed:vs(0,"uint"),rayCount:vs(0,"uint"),cameraInVolume:vs(1,"uint"),rayDataStorage:ys(new xs(1,1),w),rayQueue:ys(new xs(1,1),z),queueCounters:ys(new xs(1,1),"uint").toAtomic(),globalId:Hd},t=zd`

			fn compute( globalSeed: u32, rayCount: u32, cameraInVolume: u32, globalId: vec3u ) -> void {

				let rayDataStorage = &${e.rayDataStorage};
				let rayQueue = &${e.rayQueue};
				let queueCounters = &${e.queueCounters};

				let index = globalId.x;
				if ( index >= rayCount ) {

					return;

				}

				// only camera rays spawned this round. Whole structs are read from the buffer, not the pointer alias,
				// which Safari fails to compile
				let input = ${e.rayDataStorage}[ index ];
				if ( input.hit.objectIndex >= 0 || input.rayIntersectionIndex < 0 ) {

					return;

				}

				// the medium the camera ray starts in
				var cameraStack = ${zt}();
				if ( cameraInVolume != 0u ) {

					cameraStack = ${jr}( input.origin );

				}

				// a whole struct is written to the buffer, not through the pointer alias, which Safari fails to compile
				let medium = ${he}( cameraStack );
				${e.rayDataStorage}[ index ].medium = medium;

				let indexUV = vec2u( input.pixelIndex >> 16, input.pixelIndex & 0xFFFF );
				${A}( globalSeed, indexUV, input.sampleIndex, 0u );
				var scatterDist = 0.0;
				${x("FOG")`
					scatterDist = ${pt}( medium, input.throughputColor, ${C}( ${Me} ) );
				`}
				rayDataStorage[ index ].scatterDist = scatterDist;

				let rayIndex = atomicAdd( &queueCounters[ ${fe}u ], 1u );
				rayQueue[ rayIndex ].origin = input.origin;
				rayQueue[ rayIndex ].direction = input.direction;
				rayQueue[ rayIndex ].pixelIndex = input.pixelIndex;
				rayQueue[ rayIndex ].rngIndex = 0u;
				rayQueue[ rayIndex ].sampleIndex = input.sampleIndex;
				rayQueue[ rayIndex ].maxDist = select( input.maxDist, select( scatterDist, min( input.maxDist, scatterDist ), input.maxDist > 0.0 ), scatterDist > 0.0 );
				rayDataStorage[ index ].rayIntersectionIndex = i32( rayIndex );

			}
		`;super(t(e)),this.defineUniformAccessors(e)}};import{IndirectStorageBufferAttribute as Vd,StorageBufferAttribute as Ud}from"three/webgpu";import{storage as Wn}from"three/tsl";import{wgslTagFn as Wd}from"three-mesh-bvh/webgpu";var Dt=class extends v{constructor(e=fe,t=64){let r={queueCounters:Wn(new Ud(1,1),"uint").toAtomic(),outputDispatch:Wn(new Vd(3,1),"u32").setName("outputDispatch")},a=Wd`
			fn compute() -> void {

				let queueCounters = &${r.queueCounters};
				let outputDispatch = &${r.outputDispatch};

				let queueLength = atomicLoad( &queueCounters[ ${e}u ] );
				outputDispatch[ 0 ] = ( queueLength + ${t-1}u ) / ${t}u;
				outputDispatch[ 1 ] = 1u;
				outputDispatch[ 2 ] = 1u;

			}
		`;super(a(r)),this.defineUniformAccessors(r)}};import{StorageBufferAttribute as Gd}from"three/webgpu";import{uniform as bs,storage as qd,textureStore as jd,globalId as Kd}from"three/tsl";import{wgslTagFn as Qd}from"three-mesh-bvh/webgpu";var _a=class extends v{constructor(){let e={rayDataStorage:qd(new Gd(1,1),w),sampleCountTarget:jd(X()).toReadWrite(),start:bs(0,"uint"),end:bs(0,"uint"),addingSlots:bs(0,"uint"),globalId:Kd},t=Qd`
			fn compute( start: u32, end: u32, addingSlots: u32, globalId: vec3u ) -> void {

				let rayDataStorage = &${e.rayDataStorage};

				let index = start + globalId.x;
				if ( index >= end ) {

					return;

				}

				if ( addingSlots == 0u ) {

					// the path is discarded, so the pixel is no longer active
					let pixelIndex = rayDataStorage[ index ].pixelIndex;
					if ( pixelIndex != ${_e}u ) {

						let indexUV = vec2u( pixelIndex >> 16, pixelIndex & 0xFFFF );
						let combinedField = textureLoad( ${e.sampleCountTarget}, indexUV ).r;
						textureStore( ${e.sampleCountTarget}, indexUV, vec4( combinedField & ~${vt}u ) );

					}

				} else {

					rayDataStorage[ index ].pixelIndex = ${_e}u;
					rayDataStorage[ index ].resultColor = vec4f( 0.0 );
					rayDataStorage[ index ].throughputColor = vec3f( 0.0 );
					rayDataStorage[ index ].hit.objectIndex = - 1;
					rayDataStorage[ index ].alphaDepth = 0u;
					rayDataStorage[ index ].rayIntersectionIndex = - 1;
					rayDataStorage[ index ].shadowRayIntersectionIndex = - 1;

				}

			}
		`;super(t(e)),this.defineUniformAccessors(e)}};import{Vector2 as Xd}from"three";import{IndirectStorageBufferAttribute as Yd,StorageBufferAttribute as Zd}from"three/webgpu";import{uniform as Jd,storage as Gn}from"three/tsl";import{wgslTagFn as eh}from"three-mesh-bvh/webgpu";var Ra=class extends v{constructor(e=8){let t={targetDimensions:Jd(new Xd),pixelQueueInfo:Gn(new Zd(1,1),Z),outputDispatch:Gn(new Yd(3,1),"u32").setName("outputDispatch")},r=eh`
			fn compute( targetDimensions: vec2u ) -> void {

				let outputDispatch = &${t.outputDispatch};

				let frontCount = atomicLoad( &${t.pixelQueueInfo}[ 0 ].frontCount );
				let backCount = atomicLoad( &${t.pixelQueueInfo}[ 0 ].backCount );
				let frontCursor = atomicLoad( &${t.pixelQueueInfo}[ 0 ].frontCursor );
				let backCursor = atomicLoad( &${t.pixelQueueInfo}[ 0 ].backCursor );
				let isPassComplete = frontCursor >= frontCount && backCursor >= backCount;

				let groups = ( targetDimensions + vec2u( ${e-1}u ) ) / ${e}u;
				outputDispatch[ 0 ] = select( 0u, groups.x, isPassComplete );
				outputDispatch[ 1 ] = select( 0u, groups.y, isPassComplete );
				outputDispatch[ 2 ] = 1u;

				if ( isPassComplete ) {

					// split at the middle of the sample range the last rebuild recorded, if any
					let minSamples = atomicLoad( &${t.pixelQueueInfo}[ 0 ].minSamples );
					let maxSamples = atomicLoad( &${t.pixelQueueInfo}[ 0 ].maxSamples );
					atomicStore( &${t.pixelQueueInfo}[ 0 ].sampleCountMidpoint, select( ( minSamples + maxSamples ) / 2u, 0u, minSamples > maxSamples ) );

					atomicStore( &${t.pixelQueueInfo}[ 0 ].frontCount, 0u );
					atomicStore( &${t.pixelQueueInfo}[ 0 ].backCount, 0u );
					atomicStore( &${t.pixelQueueInfo}[ 0 ].frontCursor, 0u );
					atomicStore( &${t.pixelQueueInfo}[ 0 ].backCursor, 0u );
					atomicStore( &${t.pixelQueueInfo}[ 0 ].minSamples, 0xFFFFFFFFu );
					atomicStore( &${t.pixelQueueInfo}[ 0 ].maxSamples, 0u );

				}

			}
		`;super(r(t)),this.defineUniformAccessors(t)}};import{Vector2 as th}from"three";import{StorageBufferAttribute as qn}from"three/webgpu";import{uniform as jn,storage as Kn,textureStore as rh,globalId as ah}from"three/tsl";import{wgslTagFn as ih}from"three-mesh-bvh/webgpu";var Ca=class extends v{constructor(){let e={maxSamples:jn(0,"uint"),targetDimensions:jn(new th),sampleCountTarget:rh(X()).toReadOnly(),pixelQueue:Kn(new qn(1,1),"uint"),pixelQueueInfo:Kn(new qn(1,1),Z),globalId:ah},t=ih`
			fn compute( maxSamples: u32, targetDimensions: vec2u, globalId: vec3u ) -> void {

				let uv = globalId.xy;
				if ( uv.x >= targetDimensions.x || uv.y >= targetDimensions.y ) {

					return;

				}

				let combinedField = textureLoad( ${e.sampleCountTarget}, uv ).r;
				let samples = combinedField & ${j}u;
				let isActive = ( combinedField & ${vt}u ) != 0u;
				let isFinished = maxSamples != 0u && samples >= maxSamples;
				if ( isActive || isFinished ) {

					return;

				}

				// TODO: the midpoint comes from the previous rebuild's sample range, a pass late. Measuring the range
				// before the rebuild needs another full resolution pass
				var queueIndex: u32;
				if ( samples <= atomicLoad( &${e.pixelQueueInfo}[ 0 ].sampleCountMidpoint ) ) {

					queueIndex = atomicAdd( &${e.pixelQueueInfo}[ 0 ].frontCount, 1u );

				} else {

					queueIndex = arrayLength( &${e.pixelQueue} ) - 1u - atomicAdd( &${e.pixelQueueInfo}[ 0 ].backCount, 1u );

				}

				${e.pixelQueue}[ queueIndex ] = ( uv.x << 16 ) | uv.y;

				// checked first so most threads skip the atomics
				if ( samples < atomicLoad( &${e.pixelQueueInfo}[ 0 ].minSamples ) ) {

					atomicMin( &${e.pixelQueueInfo}[ 0 ].minSamples, samples );

				}

				if ( samples > atomicLoad( &${e.pixelQueueInfo}[ 0 ].maxSamples ) ) {

					atomicMax( &${e.pixelQueueInfo}[ 0 ].maxSamples, samples );

				}

			}
		`;super(t(e)),this.defineUniformAccessors(e)}};import{IndirectStorageBufferAttribute as sh}from"three/webgpu";import{storage as oh,globalId as nh}from"three/tsl";import{wgslTagFn as lh}from"three-mesh-bvh/webgpu";var Fa=class extends v{constructor(e={}){let{type:t="u32"}=e,r={globalId:nh,outputTarget:oh(new sh(1,1),t)},a=lh`
			fn compute( globalId: vec3u ) -> void {

				${r.outputTarget}[ globalId.x ] = 0;

			}
		`;super(a(r)),this.defineUniformAccessors({target:r.outputTarget})}};import{StorageBufferAttribute as Qn}from"three/webgpu";import{uniform as ch,storage as Xn,globalId as uh}from"three/tsl";import{wgslTagFn as dh}from"three-mesh-bvh/webgpu";var Ma=class extends v{constructor(e){let t={source:Xn(new Qn(1,1),e).toReadOnly(),target:Xn(new Qn(1,1),e),count:ch(0,"uint"),globalId:uh},r=dh`
			fn compute( count: u32, globalId: vec3u ) -> void {

				let index = globalId.x;
				if ( index >= count ) {

					return;

				}

				${t.target}[ index ] = ${t.source}[ index ];

			}
		`;super(r(t)),this.defineUniformAccessors(t)}};var fh=134217728,Yn=Math.floor(fh/(w.getLength()*4)),mh=5,ph=32,gh=250,Jt=class extends bt{constructor(e){super(e),this.globalSeed=0,this.mediumStepsPerPass=16,this.rayCount=0,this.rayDataStorage=null,this.rayQueue=null,this.shadowRayQueue=null,this.queueCounters=new oe(new Uint32Array(ma),1),this.queueCounters.name="Queue Counters",this.materialSortIndices=null,this.materialSortOffsets=null,this.rayIntersectionsStorage=null,this.shadowRayIntersectionsStorage=null,this.mediumQueue=null,this.pixelQueue=null,this.pixelQueueInfo=new oe(new Uint32Array(Z.getLength()),Z.getLength()),this.pixelQueueInfo.name="Pixel Queue Info",this.populatePixelIndicesKernel=new pa().setWorkgroupSize(8,8,1),this.logicKernel=new ga().setWorkgroupSize(64,1,1),this.materialKernel=new xa().setWorkgroupSize(64,1,1),this.countSortKeysKernel=new $t({pass:"count"}).setWorkgroupSize(64,1,1),this.sortKeyOffsetsKernel=new $t({pass:"offsets"}).setWorkgroupSize(1,1,1),this.writeSortedIndicesKernel=new $t({pass:"write"}).setWorkgroupSize(64,1,1),this.traceRayKernel=new ya().setWorkgroupSize(64,1,1),this.traceShadowRayKernel=new ba().setWorkgroupSize(64,1,1),this.subsurfaceKernel=new Ta().setWorkgroupSize(64,1,1),this.queueMediumWalksKernel=new wa().setWorkgroupSize(64,1,1),this.cameraRayKernel=new $a().setWorkgroupSize(64,1,1),this.cameraMediumKernel=new Da().setWorkgroupSize(64,1,1),this.rayDispatchConverter=new Dt(fe).setWorkgroupSize(1,1,1),this.shadowDispatchConverter=new Dt(Tt).setWorkgroupSize(1,1,1),this.mediumDispatchConverter=new Dt(wt).setWorkgroupSize(1,1,1),this.resetSlotsKernel=new _a().setWorkgroupSize(64,1,1),this.copyRayDataKernel=new Ma(w).setWorkgroupSize(64,1,1),this.pixelQueueRebuildDispatchKernel=new Ra(8).setWorkgroupSize(1,1,1),this.rebuildPixelQueueKernel=new Ca().setWorkgroupSize(8,8,1),this.cameraRayKernel.pixelQueueInfo=this.pixelQueueInfo,this.populatePixelIndicesKernel.pixelQueueInfo=this.pixelQueueInfo,this.pixelQueueRebuildDispatchKernel.pixelQueueInfo=this.pixelQueueInfo,this.rebuildPixelQueueKernel.pixelQueueInfo=this.pixelQueueInfo,this.logicKernel.context.clampDirect=this.clampDirect,this.logicKernel.context.clampIndirect=this.clampIndirect,this.zeroDispatchKernel=new Fa().setWorkgroupSize(1,1,1)}setBVHData(e){this.materialKernel.context.bvhData=e,this.countSortKeysKernel.context.bvhData=e,this.writeSortedIndicesKernel.context.bvhData=e,this.traceRayKernel.context.bvhData=e,this.traceShadowRayKernel.context.bvhData=e,this.subsurfaceKernel.context.bvhData=e,this.cameraRayKernel.context.bvhData=e,this.cameraMediumKernel.context.bvhData=e,this.logicKernel.context.bvhData=e,this.rebuild()}rebuild(){super.rebuild(),this.logicKernel.needsUpdate=!0,this.materialKernel.needsUpdate=!0,this.countSortKeysKernel.needsUpdate=!0,this.writeSortedIndicesKernel.needsUpdate=!0,this.traceRayKernel.needsUpdate=!0,this.traceShadowRayKernel.needsUpdate=!0,this.subsurfaceKernel.needsUpdate=!0,this.cameraRayKernel.needsUpdate=!0,this.cameraMediumKernel.needsUpdate=!0,this.reset()}setRandom(e){this.logicKernel.context.random=e,this.materialKernel.context.random=e,this.cameraRayKernel.context.random=e,this.traceRayKernel.context.random=e,this.traceShadowRayKernel.context.random=e,this.subsurfaceKernel.context.random=e,this.cameraMediumKernel.context.random=e,this.rebuild()}setShadingModel(e){this.logicKernel.context.shadingModel=e,this.materialKernel.context.shadingModel=e,this.countSortKeysKernel.context.shadingModel=e,this.writeSortedIndicesKernel.context.shadingModel=e,this.traceRayKernel.context.shadingModel=e,this.traceShadowRayKernel.context.shadingModel=e,this.subsurfaceKernel.context.shadingModel=e,this.cameraMediumKernel.context.shadingModel=e,this.logicKernel.context.shadingModel=e,this.rebuild()}setCameraUniforms(e){this.logicKernel.context.camera=e,this.materialKernel.context.camera=e,this.traceRayKernel.context.camera=e,this.traceShadowRayKernel.context.camera=e,this.subsurfaceKernel.context.camera=e,this.cameraMediumKernel.context.camera=e,this.rebuild()}setFilterGlossy(e){this.materialKernel.filterGlossy=e===0?ra:1/e,this.reset()}setTransmissiveBackground(e){this.logicKernel.transmissiveBackground=e,this.reset()}setLightsInfo(e){this.logicKernel.lightsInfo=e,this.logicKernel.envInfo=e.envInfo,this.rebuild()}setMultipleImportanceSampling(e){this.logicKernel.misEnabled=e?1:0,this.reset()}setBackgroundInfo(e){this.logicKernel.backgroundInfo=e,this.rebuild()}dispose(){super.dispose(),this.rayDataStorage?.dispose(),this.rayQueue?.dispose(),this.shadowRayQueue?.dispose(),this.queueCounters.dispose(),this.materialSortIndices?.dispose(),this.materialSortOffsets?.dispose(),this.rayIntersectionsStorage?.dispose(),this.shadowRayIntersectionsStorage?.dispose(),this.mediumQueue?.dispose(),this.pixelQueue?.dispose(),this.pixelQueueInfo.dispose(),this.rayDispatchConverter.outputDispatch.dispose(),this.shadowDispatchConverter.outputDispatch.dispose(),this.mediumDispatchConverter.outputDispatch.dispose(),this.pixelQueueRebuildDispatchKernel.outputDispatch.dispose(),this.populatePixelIndicesKernel.dispose(),this.logicKernel.dispose(),this.materialKernel.dispose(),this.countSortKeysKernel.dispose(),this.sortKeyOffsetsKernel.dispose(),this.writeSortedIndicesKernel.dispose(),this.traceRayKernel.dispose(),this.traceShadowRayKernel.dispose(),this.subsurfaceKernel.dispose(),this.queueMediumWalksKernel.dispose(),this.cameraRayKernel.dispose(),this.cameraMediumKernel.dispose(),this.rayDispatchConverter.dispose(),this.shadowDispatchConverter.dispose(),this.mediumDispatchConverter.dispose(),this.resetSlotsKernel.dispose(),this.copyRayDataKernel.dispose(),this.zeroDispatchKernel.dispose(),this.pixelQueueRebuildDispatchKernel.dispose(),this.rebuildPixelQueueKernel.dispose()}_updatePixelQueue(e,t){let r=Math.max(e*t,1),a=this.pixelQueue?this.pixelQueue.array.length:0;(a<r||a!==r&&!this.lowResMode)&&(this.pixelQueue?.dispose(),this.pixelQueue=new oe(new Float32Array(r),r),this.pixelQueue.name="Pixel Queue",this.cameraRayKernel.pixelQueue=this.pixelQueue,this.populatePixelIndicesKernel.pixelQueue=this.pixelQueue,this.rebuildPixelQueueKernel.pixelQueue=this.pixelQueue)}_resizePool(e,t){let{resetSlotsKernel:r,copyRayDataKernel:a}=this,i=this.rayCount,o=Math.min(i,t),n=Math.min(e,t);r.sampleCountTarget=this.sampleCountTarget,n<o&&(r.rayDataStorage=this.rayDataStorage,r.start=n,r.end=o,r.addingSlots=!1,this.dispatch(r,r.getDispatchSize(o-n,1,1)));let s=new oe(e,w.getLength());s.name="Ray Data";let u=new oe(e,z.getLength());u.name="Ray Queue";let c=new oe(e,z.getLength());c.name="Shadow Ray Queue";let d=new oe(e,Ee.getLength());d.name="Ray Intersections";let h=new oe(e,St.getLength());h.name="Shadow Ray Intersections";let f=new oe(new Uint32Array(e),e);f.name="Material Sort Indices";let m=Ye+e,g=new oe(new Uint32Array(m),m);g.name="Medium Queue";let p=Math.min(e,i);p>0&&(a.source=this.rayDataStorage,a.target=s,a.count=p,this.dispatch(a,a.getDispatchSize(p,1,1))),this.rayDataStorage?.dispose(),this.rayQueue?.dispose(),this.shadowRayQueue?.dispose(),this.materialSortIndices?.dispose(),this.rayIntersectionsStorage?.dispose(),this.shadowRayIntersectionsStorage?.dispose(),this.mediumQueue?.dispose(),this.rayDataStorage=s,this.rayQueue=u,this.shadowRayQueue=c,this.materialSortIndices=f,this.rayIntersectionsStorage=d,this.shadowRayIntersectionsStorage=h,this.mediumQueue=g,this.rayCount=e,n>o&&(r.rayDataStorage=s,r.start=o,r.end=n,r.addingSlots=!0,this.dispatch(r,r.getDispatchSize(n-o,1,1)))}_getRequestedSlotCount(e){let t=Math.max(1,Math.floor(this.frameBudget)),r=2**Math.ceil(Math.log2(Math.max(e,1)));return Math.min(Yn,t,r)}_getPreviewIterations(){return Math.max(1,Math.min(this.maxBounces,mh))}getPreviewPixelBudget(){return Math.min(this.frameBudget/this._getPreviewIterations(),Yn)}_applyBudget(e,t){let r=this._getRequestedSlotCount(t);r!==this.rayCount&&this._resizePool(r,e)}compileKernels(){super.compileKernels([this.logicKernel,this.materialKernel,this.countSortKeysKernel,this.sortKeyOffsetsKernel,this.writeSortedIndicesKernel,this.traceRayKernel,this.traceShadowRayKernel,this.subsurfaceKernel,this.queueMediumWalksKernel,this.cameraRayKernel,this.cameraMediumKernel,this.rayDispatchConverter,this.shadowDispatchConverter,this.mediumDispatchConverter,this.zeroDispatchKernel,this.populatePixelIndicesKernel,this.resetSlotsKernel,this.copyRayDataKernel,this.pixelQueueRebuildDispatchKernel,this.rebuildPixelQueueKernel])}*createRenderTask(){let{maxTransparentBounces:e,logicKernel:t,materialKernel:r,countSortKeysKernel:a,sortKeyOffsetsKernel:i,writeSortedIndicesKernel:o,traceRayKernel:n,traceShadowRayKernel:s,subsurfaceKernel:u,queueMediumWalksKernel:c,cameraRayKernel:d,cameraMediumKernel:h,rayDispatchConverter:f,shadowDispatchConverter:m,mediumDispatchConverter:g,zeroDispatchKernel:p,populatePixelIndicesKernel:y,pixelQueueRebuildDispatchKernel:S,rebuildPixelQueueKernel:I}=this,T=new hh;this.getSize(T),this._updatePixelQueue(T.x,T.y);let D=T.x*T.y;this._applyBudget(D,1/0),p.target=this.queueCounters,this.dispatch(p,[ma]),p.target=this.pixelQueueInfo,this.dispatch(p,[Z.getLength()]),y.rayDataStorage=this.rayDataStorage,y.pixelQueue=this.pixelQueue,y.frameBudget=Math.min(this.rayCount,D),y.targetDimensions.copy(T),this.dispatch(y,y.getDispatchSize(T.x,T.y,1)),this.globalSeed=this.stableNoise?0:this.globalSeed+1,t.globalSeed=this.globalSeed,r.globalSeed=this.globalSeed,d.globalSeed=this.globalSeed,n.globalSeed=this.globalSeed,s.globalSeed=this.globalSeed,u.globalSeed=this.globalSeed,h.globalSeed=this.globalSeed;let{shadingModel:$}=r.context,F=$.features.isUsed("MATERIAL_GRAPHS"),ye=$.features.isUsed("SUBSURFACE"),B=F?$.materialGraphs.graphs.length+1:0;F&&(!this.materialSortOffsets||this.materialSortOffsets.count!==B)&&(this.materialSortOffsets?.dispose(),this.materialSortOffsets=new oe(new Uint32Array(B),1),this.materialSortOffsets.name="Material Sort Offsets");let He=1/0,pr=-1/0;for(;;){let eo=Math.max(1,Math.min(this.rayCount,D,He)),Ac=this.lowResMode?this._getPreviewIterations():1,Ec=Math.round(this.frameBudget/eo),Pc=Math.min(ph,Math.max(Ac,Ec)),to=0;for(let gr=0;gr<Pc;gr++){to+=eo,t.outputTarget=this.outputTarget,t.sampleCountTarget=this.sampleCountTarget,t.auxTarget=this.auxTarget??this._auxPlaceholder,t.accumulateAux=this.auxTarget?1:0,t.lowResMode=this.lowResMode?1:0,t.rayDataStorage=this.rayDataStorage,t.rayIntersectionsStorage=this.rayIntersectionsStorage,t.shadowRayIntersectionsStorage=this.shadowRayIntersectionsStorage,t.maxBounces=this.maxBounces,t.rayCount=Math.min(this.rayCount,D),this.dispatch(t,t.getDispatchSize(t.rayCount,1,1)),this._applyBudget(D,He);let{rayDataStorage:ze,rayQueue:vi,shadowRayQueue:ao,queueCounters:Ve,materialSortIndices:io,materialSortOffsets:xr,rayIntersectionsStorage:so,shadowRayIntersectionsStorage:Lc,mediumQueue:vr}=this,W=Math.min(this.rayCount,D);p.target=Ve,this.dispatch(p,[ma]),ye&&(p.target=vr,this.dispatch(p,[Ye])),F&&(p.target=xr,this.dispatch(p,[B]),a.rayDataStorage=ze,a.materialSortOffsets=xr,a.rayCount=W,this.dispatch(a,a.getDispatchSize(W,1,1)),i.materialSortOffsets=xr,i.keyCount=B,this.dispatch(i,[1,1,1]),o.rayDataStorage=ze,o.materialSortOffsets=xr,o.materialSortIndices=io,o.rayCount=W,this.dispatch(o,o.getDispatchSize(W,1,1))),r.rayDataStorage=ze,r.rayQueue=vi,r.shadowRayQueue=ao,r.queueCounters=Ve,r.materialSortIndices=io,r.rayCount=W,r.maxTransparentBounces=e,r.maxBounces=this.maxBounces,r.maxFogBounces=this.maxFogBounces,this.dispatch(r,r.getDispatchSize(W,1,1)),S.targetDimensions.copy(T),this.dispatch(S,[1,1,1]),I.pixelQueue=this.pixelQueue,I.sampleCountTarget=this.sampleCountTarget,I.maxSamples=this.maxSamples,I.targetDimensions.copy(T),this.dispatch(I,S.outputDispatch),d.rayDataStorage=ze,d.pixelQueue=this.pixelQueue,d.sampleCountTarget=this.sampleCountTarget,d.maxSamples=this.maxSamples,d.rayCount=W,d.targetDimensions.copy(T),this.dispatch(d,d.getDispatchSize(W,1,1)),h.rayDataStorage=ze,h.rayQueue=vi,h.queueCounters=Ve,h.rayCount=W,h.cameraInVolume=Number(this.cameraInVolume),this.dispatch(h,h.getDispatchSize(W,1,1)),f.queueCounters=Ve,this.dispatch(f,[1,1,1]),n.rayQueue=vi,n.queueCounters=Ve,n.rayIntersectionsStorage=so,this.dispatch(n,f.outputDispatch),m.queueCounters=Ve,this.dispatch(m,[1,1,1]),s.shadowRayQueue=ao,s.queueCounters=Ve,s.shadowRayIntersectionsStorage=Lc,this.dispatch(s,m.outputDispatch),ye&&(c.rayDataStorage=ze,c.mediumQueue=vr,c.rayCount=W,this.dispatch(c,c.getDispatchSize(W,1,1)),g.queueCounters=vr,this.dispatch(g,[1,1,1]),u.rayDataStorage=ze,u.mediumQueue=vr,u.rayIntersectionsStorage=so,u.rayCount=W,u.maxSubsurfaceBounces=this.maxSubsurfaceBounces,u.stepsPerPass=this.mediumStepsPerPass,this.dispatch(u,g.outputDispatch))}let ro=performance.now();ro-pr>=gh&&(pr=ro,this.getSampleCountsAsync().then(gr=>{He=gr.unfinishedPixels})),yield to}}};import{storage as cf,uniform as uf}from"three/tsl";import{StorageBufferAttribute as _l,HalfFloatType as df}from"three/webgpu";import{wgslTagFn as le}from"three-mesh-bvh/webgpu";import{MeshBasicMaterial as vh,MeshBasicNodeMaterial as yh,RenderTarget as bh,NoToneMapping as Sh,QuadMesh as Jn,NoBlending as el,Color as Th,Matrix3 as wh,DataTexture as tl,Texture as Ih,RGBAIntegerFormat as rl,UnsignedIntType as al,SRGBColorSpace as il,NoColorSpace as $h}from"three/webgpu";import{texture as Ss,vec4 as Dh,sRGBTransferOETF as _h}from"three/tsl";function xh(l,e){return l.uuid<e.uuid?1:l.uuid>e.uuid?-1:0}function _t(l){return`${l.source.uuid}:${l.source.version}:${l.colorSpace}`}function Zn(l){let e=[];return l.traverseVisible(t=>{(t.isRectAreaLight||t.isSpotLight||t.isPointLight||t.isDirectionalLight||t.isSunLight)&&e.push(t)}),e.sort(xh)}var sl=new Th,ol=new wh;function Rh(l,e,t,r){if(l[e].x+t>r)return-1;let i=t,o=0,n=e;for(;i>0;){if(n>=l.length)return-1;o=Math.max(o,l[n].y),i-=l[n].width,n++}return o}function Ch(l,e,t,r){let a=e+r,i=[],o=!1;for(let n=0;n<l.length;n++){let s=l[n],u=s.x+s.width;u<=e?i.push(s):s.x>=a?(o||(i.push({x:e,y:t,width:r}),o=!0),i.push(s)):(o||(i.push({x:e,y:t,width:r}),o=!0),u>a&&i.push({x:a,y:s.y,width:u-a}))}o||i.push({x:e,y:t,width:r}),l.length=0;for(let n=0;n<i.length;n++){let s=i[n],u=l[l.length-1];u&&u.y===s.y&&u.x+u.width===s.x?u.width+=s.width:l.push(s)}}function nl(l,e,t,r,a){let i=1/0,o=0,n=-1;for(let s=0;s<l.length;s++){let u=Rh(l,s,e,r);u>=0&&u+t<=a&&u<i&&(i=u,o=l[s].x,n=s)}return n===-1?null:(Ch(l,o,i+t,e),{x:o,y:i})}var Rt=class{get width(){return this.renderTarget.width}get height(){return this.renderTarget.height}get pageCount(){return this.renderTarget.depth}get texture(){return this.renderTarget.texture}constructor(e={},t=""){this.renderTarget=new bh(1,1,{depthBuffer:!1,depth:1,...e}),this.texture.isArrayTexture=!0,this.textureInfo=new tl(new Uint32Array(4),1,1,rl,al),this.textureInfoNode=Ss(this.textureInfo),this.sampleTexel=Eo(this.textureInfoNode,Ss(this.texture),`sample${t}Texel`),this.getTextureSize=Ao(this.textureInfoNode,`get${t}TextureSize`),this.hashes=[],this.placements=[],this.quadMesh=new Jn(new vh),this.quadMesh.material.blending=el,this.srgbMap=Ss(new Ih),this.srgbQuadMesh=new Jn(new yh),this.srgbQuadMesh.material.blending=el,this.srgbQuadMesh.material.colorNode=Dh(_h(this.srgbMap.rgb),this.srgbMap.a)}setTextures(e,t){let r=t.map((d,h)=>h);if(r.sort((d,h)=>t[d].source.uuid<t[h].source.uuid?-1:1),t=r.map(d=>t[d]),this._hashesMatch(t)){this._buildCallerTextureInfo(r);return}let a=t.reduce((d,h)=>Math.max(d,h.width,h.height),1);a=Math.min(e.backend.device.limits.maxTextureDimension2D,a);let i=a,o=a,{renderTarget:n}=this,{placements:s,pageCount:u}=this._packTextures(t,i,o);n.setSize(i,o,u),this.texture.isArrayTexture=!0,this._renderTextures(e,t,s),this.placements=s;let c=new Array(t.length);for(let d=0,h=t.length;d<h;d++){let f=_t(t[d]);c[d]=f}this.hashes=c,this._buildCallerTextureInfo(r)}_buildCallerTextureInfo(e){let t=new Array(e.length);for(let r=0,a=e.length;r<a;r++)t[e[r]]=this.placements[r];this._buildTextureInfo(t)}dispose(){this.renderTarget.dispose(),this.textureInfo.dispose(),this.quadMesh.material.dispose(),this.srgbQuadMesh.material.dispose()}_hashesMatch(e){let t=this.hashes;if(t.length!==e.length)return!1;for(let r=0,a=e.length;r<a;r++)if(t[r]!==_t(e[r]))return!1;return!0}_packTextures(e,t,r){let a=[];for(let s=0,u=e.length;s<u;s++){let c=e[s];a.push({index:s,w:Math.min(c.width,t),h:Math.min(c.height,r)})}let i=a.sort((s,u)=>u.h-s.h),o=new Array(e.length),n=[];for(let s=0,u=i.length;s<u;s++){let c=i[s],d=null,h=-1;for(let f=0;f<n.length;f++)if(d=nl(n[f],c.w,c.h,t,r),d){h=f;break}if(!d){let f=[{x:0,y:0,width:t}];d=nl(f,c.w,c.h,t,r),n.push(f),h=n.length-1}o[c.index]={x:d.x,y:d.y,w:c.w,h:c.h,page:h}}return{placements:o,pageCount:Math.max(n.length,1)}}_buildTextureInfo(e){let t=Math.max(e.length,1);this.textureInfo.image.width!==t&&(this.textureInfo.dispose(),this.textureInfo=new tl(new Uint32Array(t*4),t,1,rl,al),this.textureInfoNode.value=this.textureInfo);let r=this.textureInfo,{data:a}=r.image;for(let i=0,o=e.length;i<o;i++){let{x:n,y:s,w:u,h:c,page:d}=e[i];a[i*4+0]=n&65535|(s&65535)<<16,a[i*4+1]=u&65535|(c&65535)<<16,a[i*4+2]=d&65535}r.needsUpdate=!0}_renderTextures(e,t,r){let{quadMesh:a,srgbQuadMesh:i,srgbMap:o,renderTarget:n,width:s,height:u}=this,c=e.getRenderTarget(),d=e.toneMapping,h=e.autoClear,f=e.getScissorTest(),m=e.getClearAlpha();e.getClearColor(sl),e.toneMapping=Sh,e.autoClear=!1,e.setScissorTest(!0),e.setClearColor(0,0);for(let g=0,p=n.depth;g<p;g++)n.viewport.set(0,0,s,u),n.scissor.set(0,0,s,u),e.setRenderTarget(n,g),e.clear();for(let g=0,p=t.length;g<p;g++){let{x:y,y:S,w:I,h:T,page:D}=r[g],$=t[g];if(n.viewport.set(y,S,I,T),n.scissor.set(y,S,I,T),e.setRenderTarget(n,D),$.isRenderTargetTexture){let F=$.matrixAutoUpdate,ye=$.channel;ol.copy($.matrix),$.matrix.identity(),$.matrixAutoUpdate=!1,$.channel=0,$.colorSpace===il?(o.value=$,i.render(e)):(a.material.map=$,a.render(e)),$.matrixAutoUpdate=F,$.matrix.copy(ol),$.channel=ye}else{let F=$.clone();F.matrixAutoUpdate=!1,F.matrix.identity(),F.channel=0,F.colorSpace===il&&(F.colorSpace=$h),a.material.map=F,a.render(e),F.dispose()}}n.viewport.set(0,0,s,u),n.scissor.set(0,0,s,u),a.material.map=null,o.value=null,e.setClearColor(sl,m),e.setScissorTest(f),e.autoClear=h,e.setRenderTarget(c),e.toneMapping=d}};import{Matrix3 as Lh,DataTexture as kh,LinearFilter as dl}from"three/webgpu";import{texture as hl,sampler as Bh,uniform as fl,PI as ir}from"three/tsl";import{wgslTagFn as Je}from"three-mesh-bvh/webgpu";import{StorageTexture as Mh,RedFormat as Nh,FloatType as Ah,NearestFilter as ll}from"three/webgpu";import{texture as Eh,storageTexture as Ph,globalId as cl}from"three/tsl";import{wgslTagFn as ar}from"three-mesh-bvh/webgpu";import{PI as Fh}from"three/tsl";import{wgslTagFn as tr}from"three-mesh-bvh/webgpu";var er=tr`
	fn readCdf( cdf: texture_2d<f32>, i: u32 ) -> f32 {

		let width = textureDimensions( cdf ).x;
		return textureLoad( cdf, vec2u( i % width, i / width ), 0 ).r;

	}
`,Ts=tr`
	fn searchCdf( cdf: texture_2d<f32>, r: f32, offset: u32, count: u32, fraction: ptr<function, f32> ) -> u32 {

		var lower = 0u;
		var upper = count - 1u;
		while ( lower < upper ) {

			let mid = ( lower + upper ) >> 1u;
			if ( ${er}( cdf, offset + mid + 1u ) <= r ) {

				lower = mid + 1u;

			} else {

				upper = mid;

			}

		}

		let start = ${er}( cdf, offset + lower );
		let end = ${er}( cdf, offset + lower + 1u );
		*fraction = select( 0.5, saturate( ( r - start ) / ( end - start ) ), end > start );
		return lower;

	}
`,Re=tr`
	fn getEnvPatchRowStart( map: texture_2d<f32>, row: u32 ) -> f32 {

		let height = f32( textureDimensions( map ).y );
		return clamp( f32( row ) - 0.5, 0.0, height );

	}
`,Na=tr`
	fn getEnvCornerWeight( map: texture_2d<f32>, x: u32, row: u32 ) -> f32 {

		let size = textureDimensions( map );
		let texel = vec2u( x % size.x, u32( clamp( i32( row ) - 1, 0, i32( size.y ) - 1 ) ) );
		let luminance = dot( textureLoad( map, texel, 0 ).rgb, vec3f( 0.2126, 0.7152, 0.0722 ) );
		return luminance * sin( ${Fh} * ${Re}( map, row ) / f32( size.y ) );

	}
`,rr=tr`
	fn getEnvPatchCorners( map: texture_2d<f32>, cell: vec2u ) -> vec4f {

		return vec4f(
			${Na}( map, cell.x, cell.y ),
			${Na}( map, cell.x + 1u, cell.y ),
			${Na}( map, cell.x, cell.y + 1u ),
			${Na}( map, cell.x + 1u, cell.y + 1u ),
		);

	}
`;var ul=8192,Aa=class extends Mh{constructor(){super(8,1),this.format=Nh,this.type=Ah,this.minFilter=ll,this.magFilter=ll,this.generateMipmaps=!1,this._mapNode=null,this._rowKernel=null,this._marginalKernel=null}generate(e,t){let{width:r,height:a}=t.image,i=a+2+(a+1)*(r+1)+1;this.setSize(Math.min(i,ul),Math.ceil(i/ul)),this._rowKernel===null&&this._initKernels(t),this._mapNode.value=t;let{_rowKernel:o,_marginalKernel:n}=this;e.compute(o.kernel,o.getDispatchSize(a+1)),e.compute(n.kernel,[1,1,1])}dispose(){super.dispose(),this._rowKernel?.dispose(),this._marginalKernel?.dispose(),this._rowKernel=null,this._marginalKernel=null}_initKernels(e){let t=Eh(e),r=Ph(this).toReadWrite(),a=ar`
			fn readCdfEntry( i: u32 ) -> f32 {

				let width = textureDimensions( ${r} ).x;
				return textureLoad( ${r}, vec2u( i % width, i / width ) ).r;

			}
		`,i=ar`
			fn writeCdfEntry( i: u32, value: f32 ) -> void {

				let width = textureDimensions( ${r} ).x;
				textureStore( ${r}, vec2u( i % width, i / width ), vec4f( value ) );

			}
		`,o=ar`
			fn getPatchWeight( cell: vec2u ) -> f32 {

				let height = ${Re}( ${t}, cell.y + 1u ) - ${Re}( ${t}, cell.y );
				return height * dot( ${rr}( ${t}, cell ), vec4f( 0.25 ) );

			}
		`,n=ar`
			fn compute( globalId: vec3u ) -> void {

				let size = textureDimensions( ${t} );
				let row = globalId.x;
				if ( row > size.y ) {

					return;

				}

				var total = 0.0;
				for ( var x = 0u; x < size.x; x ++ ) {

					total += ${o}( vec2u( x, row ) );

				}

				// an all black row is never picked, so its CDF is left at zero
				let rowStart = size.y + 2u + row * ( size.x + 1u );
				var sum = 0.0;
				${i}( rowStart, 0.0 );
				for ( var x = 0u; x < size.x; x ++ ) {

					sum += ${o}( vec2u( x, row ) );
					${i}( rowStart + x + 1u, select( 0.0, sum / total, total > 0.0 ) );

				}

				${i}( row + 1u, total );

			}
		`,s=ar`
			fn compute( globalId: vec3u ) -> void {

				if ( globalId.x != 0u ) {

					return;

				}

				let size = textureDimensions( ${t} );
				var total = 0.0;
				for ( var y = 0u; y <= size.y; y ++ ) {

					total += ${a}( y + 1u );

				}

				var sum = 0.0;
				${i}( 0u, 0.0 );
				for ( var y = 0u; y <= size.y; y ++ ) {

					sum += ${a}( y + 1u );
					${i}( y + 1u, select( 0.0, sum / total, total > 0.0 ) );

				}

				${i}( size.y + 2u + ( size.y + 1u ) * ( size.x + 1u ), total );

			}
		`;this._mapNode=t,this._rowKernel=new v(n({globalId:cl}),{workgroupSize:[64]}),this._marginalKernel=new v(s({globalId:cl}),{workgroupSize:[1]})}};var Ea=class{constructor(){let e=new kh(new Uint8Array(4),1,1);e.minFilter=dl,e.magFilter=dl,e.needsUpdate=!0,this.defaultMap=e,this.cdfTexture=new Aa,this.mapNode=hl(e),this.mapSampler=Bh(this.mapNode),this.cdfTextureNode=hl(this.cdfTexture).setName("envCdf"),this.rotationNode=fl(new Lh),this.intensityNode=fl(1),this._initFns()}updateFrom(e,t){this.mapNode.value=t,this.cdfTexture.generate(e,t)}dispose(){this.defaultMap.dispose(),this.cdfTexture.dispose()}_initFns(){let{mapNode:e,mapSampler:t,cdfTextureNode:r,rotationNode:a,intensityNode:i}=this;this.getTotalSum=Je`
			fn getEnvTotalSum() -> f32 {

				let resolution = textureDimensions( ${e} );
				return ${er}( ${r}, resolution.y + 2u + ( resolution.y + 1u ) * ( resolution.x + 1u ) );

			}
		`;let o=Je`
			${[b]}
			fn sampleEnvLinear( u: f32, a: f32, b: f32 ) -> f32 {

				let denominator = a + sqrt( mix( a * a, b * b, u ) );
				return select( u, min( u * ( a + b ) / denominator, ONE_MINUS_EPSILON ), denominator > 0.0 );

			}
		`,n=Je`
			fn getEnvPatchPdf( corners: vec4f, local: vec2f, uv: vec2f ) -> f32 {

				// the bilinear weight over the total is the pdf over the map in texels
				let weight = mix( mix( corners.x, corners.y, local.x ), mix( corners.z, corners.w, local.x ), local.y );
				let total = ${this.getTotalSum}();
				let resolution = vec2f( textureDimensions( ${e} ) );

				// the equirect projection stretches the map by 1 / sin( theta ) over the sphere
				let sinTheta = sin( ${ir} * uv.y );
				let isValid = sinTheta > 0.0 && total > 0.0;
				return select( 0.0, weight * resolution.x * resolution.y / ( total * 2.0 * ${ir} * ${ir} * sinTheta ), isValid );

			}
		`;this.sampleColor=Je`
			fn sampleEnv( direction: vec3f ) -> vec4f {

				let sampleDir = ${a} * direction;
				let mapUv = ${ct}( sampleDir );
				let col = textureSampleLevel( ${e}, ${t}, mapUv, 0 );

				return vec4f( ${i} * col.rgb, col.a );

			}
		`,this.sampleDir=Je`
			fn sampleEnvDir( r: vec2f ) -> ${bi} {

				var result: ${bi};

				// pick a patch: the marginal CDF picks its row and that row's CDF picks its column. Where each random
				// value falls between its two CDF entries is kept as a fraction, to place the sample within the patch
				let resolution = textureDimensions( ${e} );
				var rowFraction = 0.0;
				var columnFraction = 0.0;
				let row = ${Ts}( ${r}, r.x, 0u, resolution.y + 1u, &rowFraction );
				let column = ${Ts}( ${r}, r.y, resolution.y + 2u + row * ( resolution.x + 1u ), resolution.x, &columnFraction );
				let cell = vec2u( column, row );

				// place the sample within the patch in proportion to its bilinear weight, from 0 to 1 on each axis: its
				// height from the summed top and bottom corner weights, then its position across at that height
				let corners = ${rr}( ${e}, cell );
				var local: vec2f;
				local.y = ${o}( rowFraction, corners.x + corners.y, corners.z + corners.w );
				local.x = ${o}( columnFraction, mix( corners.x, corners.z, local.y ), mix( corners.y, corners.w, local.y ) );

				// the sample's position in texels. Patch column "column" starts at texel center "column", so the last
				// column wraps around the seam
				let position = vec2f(
					f32( column ) + 0.5 + local.x,
					mix( ${Re}( ${e}, row ), ${Re}( ${e}, row + 1u ), local.y ),
				);
				let uv = vec2f( fract( position.x / f32( resolution.x ) ), position.y / f32( resolution.y ) );

				let direction = ${Oo}( uv );
				let color = textureSampleLevel( ${e}, ${t}, uv, 0 ).rgb;

				result.direction = transpose( ${a} ) * direction;
				result.color = color * ${i};
				result.pdf = ${n}( corners, local, uv );

				return result;

			}
		`,this.getWeight=Je`
			fn getEnvWeight() -> f32 {

				let resolution = textureDimensions( ${e} );
				return ${i} * ${ir} * ${ir} * ${this.getTotalSum}() / ( 2.0 * f32( resolution.x * resolution.y ) );

			}
		`,this.getDirPdf=Je`
			fn getEnvDirPdf( direction: vec3f ) -> f32 {

				// the patch holding the direction, and where in it the direction falls from 0 to 1 on each axis. Patch
				// column "x" starts at texel center "x", so directions left of texel center 0 fall in the last column
				let rotatedDir = ${a} * direction;
				let mapUv = ${ct}( rotatedDir );
				let resolution = textureDimensions( ${e} );
				let x = mapUv.x * f32( resolution.x ) - 0.5;
				let y = mapUv.y * f32( resolution.y );
				let column = u32( floor( x ) + f32( resolution.x ) ) % resolution.x;
				let row = min( u32( y + 0.5 ), resolution.y );
				let start = ${Re}( ${e}, row );
				let end = ${Re}( ${e}, row + 1u );
				let local = vec2f( x - floor( x ), saturate( ( y - start ) / ( end - start ) ) );

				return ${n}( ${rr}( ${e}, vec2u( column, row ) ), local, mapUv );

			}
		`}};import{texture as ws,uniform as qh}from"three/tsl";import{Box3 as jh,RGBAFormat as vl,RGIntegerFormat as yl,RGBAIntegerFormat as bl,FloatType as Sl,UnsignedIntType as Ba}from"three/webgpu";import{wgslTagFn as Le,contextProxy as Kh,contextProxyFn as Oa}from"three-mesh-bvh/webgpu";import{BVH as Oh,CENTER as Hh}from"three-mesh-bvh";var ml=8,pl=6,zh=15,Vh=65535,Pa=8,La=3,Uh=4,gl=7,ka=class extends Oh{constructor(e,t){super(),this.triangleBounds=e,this.trianglePowers=t,this.primitiveBuffer=new Uint32Array(e.length/6).map((r,a)=>a),this.primitiveBufferStride=1,this.init({strategy:Hh,targetLeafSize:1,_strictLeafSize:1,maxDepth:1/0,verbose:!1})}getRootRanges(){return[{offset:0,count:this.primitiveBuffer.length}]}writePrimitiveBounds(e,t,r){for(let a=0;a<6;a++)t[r+a]=this.triangleBounds[e*6+a]}packNodesBuffer(){let{trianglePowers:e,primitiveBuffer:t}=this,r=this._roots[0],a=new Float32Array(r),i=new Uint32Array(r),o=new Uint16Array(r),n=a.length/ml,s=new Float32Array(n*Pa),u=new Uint32Array(e.length);for(let c=n-1;c>=0;c--){let d=c*ml,h=c*Pa;for(let m=0;m<3;m++)s[h+m]=a[d+m],s[h+Uh+m]=a[d+3+m];if(o[d*2+zh]===Vh){let m=i[d+pl],g=t[m];s[h+La]=e[g],s[h+gl]=-(g+1),u[g]=c}else{let m=c+1,g=c+i[d+pl],p=s[m*Pa+La],y=s[g*Pa+La];s[h+La]=p+y,s[h+gl]=g}}return{nodesBuffer:s,leafNodeIndices:u}}};import{DataTexture as Wh,NearestFilter as xl}from"three/webgpu";var Gh=8192,Ce=class extends Wh{constructor(e,t,r,a){let i=e.length/t,o=Math.min(Math.max(i,1),Gh),n=Math.max(Math.ceil(i/o),1),s=new e.constructor(o*n*t);s.set(e),super(s,o,n,r,a),this.minFilter=xl,this.magFilter=xl,this.generateMipmaps=!1,this.needsUpdate=!0}};var Qh=1e-20,Is=new jh,Ha=class{constructor(){this.triangleCountNode=qh(0,"uint"),this.lightTreeTextureNode=ws(new Ce(new Float32Array(0),4,vl,Sl)).setName("lightTree"),this.emissiveTrianglesTextureNode=ws(new Ce(new Uint32Array(0),4,bl,Ba)).setName("emissiveTriangles"),this.firstTrianglesTextureNode=ws(new Ce(new Uint32Array(0),2,yl,Ba)).setName("firstEmissiveTriangles"),this._initFns()}update(e){if(e.bvh===null)return;let t=e.getAllObjectInfo(),r=new Uint32Array(t.length*2),a=[],i=0;t.forEach(h=>{let{objectIndex:f,primitiveOffset:m,primitiveCount:g,visible:p}=h,y=e.shadingModel.getEmissiveLuminance(e.getMaterial(h));y>0&&p&&(r[f*2]=i+1,r[f*2+1]=m,a.push({objectIndex:f,luminance:y}),i+=g)});let o=new Uint32Array(i*4),n=new Float32Array(o.buffer),s=new Float32Array(i*6),u=new Float32Array(i),c=0;a.forEach(({objectIndex:h,luminance:f})=>{e.forEachTriangle(h,(m,g)=>{let p=m.getArea();o[c*4]=h,o[c*4+1]=g,n[c*4+3]=p,u[c]=p*f,Is.makeEmpty().expandByPoint(m.a).expandByPoint(m.b).expandByPoint(m.c),Is.min.toArray(s,c*6),Is.max.toArray(s,c*6+3),c++})});let d=new Float32Array(0);if(i>0){let{nodesBuffer:h,leafNodeIndices:f}=new ka(s,u).packNodesBuffer();f.forEach((m,g)=>o[g*4+2]=m),d=h}this.dispose(),this.triangleCountNode.value=i,this.lightTreeTextureNode.value=new Ce(d,4,vl,Sl),this.emissiveTrianglesTextureNode.value=new Ce(o,4,bl,Ba),this.firstTrianglesTextureNode.value=new Ce(r,2,yl,Ba)}dispose(){this.lightTreeTextureNode.value.dispose(),this.emissiveTrianglesTextureNode.value.dispose(),this.firstTrianglesTextureNode.value.dispose()}_initFns(){let{lightTreeTextureNode:e,emissiveTrianglesTextureNode:t,firstTrianglesTextureNode:r,triangleCountNode:a}=this,i=Kh("bvhData.storage.objects"),o=Oa("bvhData.fns.getTriangleIndices"),n=Oa("bvhData.fns.getVertexPosition"),s=Oa("shadingModel.fns.getHitEmission"),u=Oa("shadingModel.fns.getHitOpacity"),c=Le`
			fn readLightTreeNode( nodeIndex: u32 ) -> ${tt} {

				let firstTexel = ${Li}( ${e}, nodeIndex * 2u );
				let secondTexel = ${Li}( ${e}, nodeIndex * 2u + 1u );

				// negative for a leaf
				let childOrTriangle = secondTexel.w;

				var node: ${tt};
				node.boundsMin = firstTexel.xyz;
				node.power = firstTexel.w;
				node.boundsMax = secondTexel.xyz;
				node.isLeaf = childOrTriangle < 0.0;
				if ( node.isLeaf ) {

					node.emissiveTriangleIndex = u32( - childOrTriangle - 1.0 );

				} else {

					node.firstChildIndex = nodeIndex + 1u;
					node.secondChildIndex = u32( childOrTriangle );

				}

				return node;

			}
		`,d=Le`
			fn readEmissiveTriangle( emissiveTriangleIndex: u32 ) -> ${Si} {

				let texel = ${ki}( ${t}, emissiveTriangleIndex );

				var triangle: ${Si};
				triangle.objectIndex = texel.x;
				triangle.triangleIndex = texel.y;
				triangle.leafNodeIndex = texel.z;
				triangle.area = bitcast<f32>( texel.w );
				return triangle;

			}
		`,h=Le`
			fn getEmissiveTriangleIndex( objectIndex: u32, triangleIndex: u32 ) -> i32 {

				let texel = vec2i( ${ki}( ${r}, objectIndex ).xy );
				let firstEmissiveTriangleIndex = texel.x - 1;
				let firstTriangleIndex = texel.y;
				if ( firstEmissiveTriangleIndex < 0 ) {

					return - 1;

				}

				return firstEmissiveTriangleIndex + i32( triangleIndex ) - firstTriangleIndex;

			}
		`,f=Le`
			fn getLightTreeNodeImportance( node: ${tt}, position: vec3f ) -> f32 {

				let toCenter = ( node.boundsMin + node.boundsMax ) * 0.5 - position;
				let boundsSize = node.boundsMax - node.boundsMin;
				let distSq = dot( toCenter, toCenter );
				let radiusSq = dot( boundsSize, boundsSize ) * 0.25;
				return node.power / max( max( distSq, radiusSq ), ${Qh} );

			}
		`,m=Le`
			fn getFirstChildChance( firstChild: ${tt}, secondChild: ${tt}, position: vec3f ) -> f32 {

				let firstImportance = ${f}( firstChild, position );
				let secondImportance = ${f}( secondChild, position );
				let totalImportance = firstImportance + secondImportance;
				if ( totalImportance <= 0.0 ) {

					return - 1.0;

				}

				return firstImportance / totalImportance;

			}
		`;this.getWeight=Le`
			fn getEmissiveWeight( position: vec3f ) -> f32 {

				if ( ${a} == 0u ) {

					return 0.0;

				}

				return ${f}( ${c}( 0u ), position );

			}
		`,this.sample=Le`
			fn sampleEmissiveTriangle( position: vec3f, ruv: vec3f ) -> ${N} {

				var lightRec: ${N};

				// pick a leaf by walking down the tree, rescaling the random number to reuse it at each node
				var node = ${c}( 0u );
				var trianglePdf = 1.0;
				var random = ruv.x;
				while ( ! node.isLeaf ) {

					let firstChild = ${c}( node.firstChildIndex );
					let secondChild = ${c}( node.secondChildIndex );
					let firstChildChance = ${m}( firstChild, secondChild, position );
					if ( firstChildChance < 0.0 ) {

						return lightRec;

					}

					if ( random < firstChildChance ) {

						node = firstChild;
						trianglePdf *= firstChildChance;
						random = random / firstChildChance;

					} else {

						node = secondChild;
						trianglePdf *= 1.0 - firstChildChance;
						random = ( random - firstChildChance ) / ( 1.0 - firstChildChance );

					}

				}

				// get the triangle of the leaf
				let triangle = ${d}( node.emissiveTriangleIndex );
				let objectInfo = ${i}[ triangle.objectIndex ];
				let indices = ${o}( triangle.triangleIndex, objectInfo.indexOffset );
				let a = ${n}( indices.x, objectInfo.attributesOffset );
				let b = ${n}( indices.y, objectInfo.attributesOffset );
				let c = ${n}( indices.z, objectInfo.attributesOffset );
				let triangleNormal = normalize( ( transpose( objectInfo.inverseMatrixWorld ) * vec4f( cross( b - a, c - a ), 0.0 ) ).xyz );

				// pick a point uniformly over the triangle's area
				let sqrtRandom = sqrt( ruv.y );
				let barycoord = vec3f( 1.0 - sqrtRandom, ruv.z * sqrtRandom, ( 1.0 - ruv.z ) * sqrtRandom );
				let localPoint = barycoord.x * a + barycoord.y * b + barycoord.z * c;
				let lightPoint = ( objectInfo.matrixWorld * vec4f( localPoint, 1.0 ) ).xyz;

				let toPosition = position - lightPoint;
				let distSq = dot( toPosition, toPosition );
				let cosLight = dot( triangleNormal, toPosition ) * inverseSqrt( distSq );
				let side = select( - 1.0, 1.0, cosLight > 0.0 );

				// get the light emitted toward the position, scaled by the surface's opacity
				let opacity = ${u}( objectInfo.materialIndex, objectInfo.color.a, indices, objectInfo.attributesOffset, barycoord, side );
				let emission = opacity * ${s}(
					triangle.objectIndex, indices, barycoord, side, triangleNormal * side, toPosition * inverseSqrt( distSq ),
				);
				if ( triangle.area <= 0.0 || distSq <= 0.0 || cosLight == 0.0 || all( emission == vec3f( 0.0 ) ) ) {

					return lightRec;

				}

				${ht}( &lightRec, position, lightPoint, triangleNormal );
				lightRec.emission = emission;
				lightRec.lightType = ${Ui};

				// convert the pdf from the triangle's area to solid angle
				lightRec.pdf = trianglePdf / triangle.area * distSq / abs( cosLight );
				return lightRec;

			}
		`,this.getPdf=Le`
			fn getEmissiveTrianglePdf( position: vec3f, lightPoint: vec3f, triangleNormal: vec3f, objectIndex: u32, triangleIndex: u32 ) -> f32 {

				if ( ${a} == 0u ) {

					return 0.0;

				}

				let emissiveTriangleIndex = ${h}( objectIndex, triangleIndex );
				if ( emissiveTriangleIndex < 0 ) {

					return 0.0;

				}

				let triangle = ${d}( u32( emissiveTriangleIndex ) );
				let toPosition = position - lightPoint;
				let distSq = dot( toPosition, toPosition );
				let cosLight = abs( dot( triangleNormal, toPosition ) ) * inverseSqrt( distSq );
				if ( triangle.area <= 0.0 || distSq <= 0.0 || cosLight <= 0.0 ) {

					return 0.0;

				}

				// walk down the tree to the triangle's leaf. Nodes before the second child are under the first child
				var node = ${c}( 0u );
				var trianglePdf = 1.0;
				while ( ! node.isLeaf ) {

					let firstChild = ${c}( node.firstChildIndex );
					let secondChild = ${c}( node.secondChildIndex );
					let firstChildChance = ${m}( firstChild, secondChild, position );
					if ( firstChildChance < 0.0 ) {

						return 0.0;

					}

					if ( triangle.leafNodeIndex < node.secondChildIndex ) {

						node = firstChild;
						trianglePdf *= firstChildChance;

					} else {

						node = secondChild;
						trianglePdf *= 1.0 - firstChildChance;

					}

				}

				// convert the pdf from the triangle's area to solid angle
				return trianglePdf / triangle.area * distSq / cosLight;

			}
		`}};import{DataTexture as Xh,RGBAFormat as Yh,ClampToEdgeWrapping as wl,FloatType as Zh,Vector3 as sr,Quaternion as Jh,Matrix4 as ef,NearestFilter as Il}from"three";function Tl(l){let e=0;if(l.byteLength!==0){let t=new Uint8Array(l);for(let r=0;r<l.byteLength;r++){let a=t[r];e=(e<<5)-e+a,e|=0}}return e}var $s=6,tf=11,rf=0,af=1,sf=2,of=3,nf=4,ne=new sr,V=new sr,$l=new ef,Ct=new Jh,Dl=new sr,me=new sr,lf=new sr(0,1,0),za=class{constructor(){let e=new Xh(new Float32Array(4),1,1);e.format=Yh,e.type=Zh,e.wrapS=wl,e.wrapT=wl,e.generateMipmaps=!1,e.minFilter=Il,e.magFilter=Il,this.tex=e,this.count=0}updateFrom(e,t=[]){let r=this.tex,a=Math.max(e.length*$s,1),i=Math.ceil(Math.sqrt(a));r.image.width!==i&&(r.dispose(),r.image.data=new Float32Array(i*i*4),r.image.width=i,r.image.height=i);let o=r.image.data;for(let s=0,u=e.length;s<u;s++){let c=e[s],d=s*$s*4,h=0;for(let m=0;m<$s*4;m++)o[d+m]=0;c.getWorldPosition(V),o[d+h++]=V.x,o[d+h++]=V.y,o[d+h++]=V.z;let f=rf;if(c.isRectAreaLight&&c.isCircular?f=af:c.isSpotLight?f=sf:c.isDirectionalLight||c.isSunLight?f=of:c.isPointLight&&(f=nf),o[d+h++]=f,o[d+h++]=c.color.r,o[d+h++]=c.color.g,o[d+h++]=c.color.b,o[d+h++]=c.intensity,c.getWorldQuaternion(Ct),c.isRectAreaLight)ne.set(c.width,0,0).applyQuaternion(Ct),o[d+h++]=ne.x,o[d+h++]=ne.y,o[d+h++]=ne.z,h++,V.set(0,c.height,0).applyQuaternion(Ct),o[d+h++]=V.x,o[d+h++]=V.y,o[d+h++]=V.z,o[d+h++]=ne.cross(V).length()*(c.isCircular?Math.PI/4:1);else if(c.isSpotLight){let m=c.radius||0;Dl.setFromMatrixPosition(c.matrixWorld),me.setFromMatrixPosition(c.target.matrixWorld),$l.lookAt(Dl,me,lf),Ct.setFromRotationMatrix($l),ne.set(1,0,0).applyQuaternion(Ct),o[d+h++]=ne.x,o[d+h++]=ne.y,o[d+h++]=ne.z,h++,V.set(0,1,0).applyQuaternion(Ct),o[d+h++]=V.x,o[d+h++]=V.y,o[d+h++]=V.z,o[d+h++]=Math.PI*m*m,o[d+h++]=m,o[d+h++]=c.decay,o[d+h++]=c.distance,o[d+h++]=Math.cos(c.angle),o[d+h++]=Math.cos(c.angle*(1-c.penumbra)),o[d+h++]=c.iesMap?t.indexOf(c.iesMap):-1}else if(c.isPointLight){let m=ne.setFromMatrixPosition(c.matrixWorld);o[d+h++]=m.x,o[d+h++]=m.y,o[d+h++]=m.z,h++,h+=4,h+=1,o[d+h++]=c.decay,o[d+h++]=c.distance}else if(c.isDirectionalLight){let m=ne.setFromMatrixPosition(c.matrixWorld),g=V.setFromMatrixPosition(c.target.matrixWorld);me.subVectors(m,g).normalize(),o[d+h++]=me.x,o[d+h++]=me.y,o[d+h++]=me.z}else c.isSunLight&&(me.setFromMatrixPosition(c.matrixWorld).normalize(),o[d+h++]=me.x,o[d+h++]=me.y,o[d+h++]=me.z);o[d+tf]=c.visibleToCameraRays?1:0}this.count=e.length;let n=Tl(o.buffer);return this.hash!==n?(this.hash=n,r.needsUpdate=!0,!0):!1}};var Va=class extends za{constructor(){super(),this.envInfo=new Ea,this.emissiveTriangles=new Ha,this.countNode=uf(this.count,"uint"),this.buffer=new _l(new Float32Array(2*be.getLength()),be.getLength()),this.bufferNode=cf(this.buffer,be).toReadOnly().setName("lights"),this.iesAtlas=new Rt({type:df},"Ies"),this._initFns()}updateFrom(e,t){let r=Array.from(new Set(t.map(u=>u.iesMap).filter(u=>u)));super.updateFrom(t,r),this.iesAtlas.setTextures(e,r);let a=be.getLength(),i=this.count,o=Math.max(i,2);this.buffer.array.length!==o*a&&(this.buffer.dispose(),this.buffer=new _l(new Float32Array(o*a),a),this.bufferNode.value=this.buffer);let n=this.tex.image.data;this.buffer.array.set(n.subarray(0,i*a));let s=new Int32Array(this.buffer.array.buffer);for(let u=0;u<i;u++){let c=u*a;s[c+3]=Math.round(n[c+3]),s[c+11]=Math.round(n[c+11]),s[c+21]=Math.round(n[c+21])}this.buffer.needsUpdate=!0,this.countNode.value=this.count}_initFns(){let{bufferNode:e,countNode:t,iesAtlas:r,envInfo:a,emissiveTriangles:i}=this;this.isLightVisibleToCamera=le`
			fn isLightVisibleToCamera( index: u32 ) -> bool {

				return ${e}[ index ].visibleToCameraRays != 0;

			}
		`,this.getLightWeight=le`
			fn getLightWeight( index: u32, position: vec3f ) -> f32 {

				let light = ${e}[ index ];
				let power = ${Bo}( light.color * light.intensity );
				if ( light.lightType == ${Oi} ) {

					// the most any point on the spot's disc lights the position. Ies profiles are not
					// evaluated here
					let nearest = ${Go}( light, position );
					var attenuation = 1.0;
					if ( light.iesProfile < 0 ) {

						attenuation = ${Wi}( light.coneCos, light.penumbraCos, nearest.x );

					}

					return power * attenuation * ${zr}( nearest.y, light.distance, light.decay );

				} else if ( light.lightType == ${zi} ) {

					// the point light's world position is packed into the u slot
					let dist = length( light.u - position );
					return power * ${zr}( dist, light.distance, light.decay );

				} else if ( light.lightType == ${Hi} ) {

					return power;

				} else {

					let toLight = light.position - position;
					let distSq = dot( toLight, toLight );
					if ( distSq == 0.0 ) {

						return 0.0;

					}

					// area lights only emit from their front face, and the distance is held above the size
					// of the light so positions on or near it do not dominate
					let normal = normalize( cross( light.u, light.v ) );
					let cosTheta = dot( toLight, normal ) * inverseSqrt( distSq );
					return power * light.area * max( cosTheta, 0.0 ) / max( distSq, light.area );

				}

			}
		`,this.getLightsWeight=le`
			fn getLightsWeight( position: vec3f ) -> f32 {

				var total = ${a.getWeight}();
				${x("EMISSIVE_TRIANGLES")`total += ${i.getWeight}( position );`}
				for ( var i = 0u; i < ${t}; i ++ ) {

					total += ${this.getLightWeight}( i, position );

				}

				return total;

			}
		`,this.getEnvironmentPdf=le`
			fn getEnvironmentPdf( position: vec3f, direction: vec3f ) -> f32 {

				let envWeight = ${a.getWeight}();
				if ( envWeight <= 0.0 ) {

					return 0.0;

				}

				return ${a.getDirPdf}( direction ) * envWeight / ${this.getLightsWeight}( position );

			}
		`,this.selectLight=le`
			fn selectLight( position: vec3f, r: f32, selectionPdf: ptr<function, f32> ) -> u32 {

				let count = ${t};
				let envWeight = ${a.getWeight}();
				let totalWeight = ${this.getLightsWeight}( position );
				if ( totalWeight <= 0.0 ) {

					*selectionPdf = 0.0;
					return 0u;

				}

				let targetWeight = r * totalWeight;
				var accumulated = 0.0;

				// choose the emissive triangles
				${x("EMISSIVE_TRIANGLES")`
					let emissiveWeight = ${i.getWeight}( position );
					if ( targetWeight < emissiveWeight ) {

						*selectionPdf = emissiveWeight / totalWeight;
						return count + 1u;

					}

					accumulated = emissiveWeight;
				`}

				var lastWeighted = 0u;
				var index = count;
				for ( var i = 0u; i < count; i ++ ) {

					let lightWeight = ${this.getLightWeight}( i, position );
					accumulated += lightWeight;
					if ( lightWeight > 0.0 ) {

						lastWeighted = i;

					}

					if ( targetWeight < accumulated ) {

						index = i;
						break;

					}

				}

				// rounding can carry the target past the last light when there is no environment
				if ( index == count && envWeight <= 0.0 ) {

					index = lastWeighted;

				}

				var weight = envWeight;
				if ( index < count ) {

					weight = ${this.getLightWeight}( index, position );

				}

				*selectionPdf = weight / totalWeight;
				return index;

			}
		`,this.randomLightSample=le`
			fn randomLightSample( lightIndex: u32, rayOrigin: vec3f, ruv: vec2f ) -> ${N} {

				let light = ${e}[ lightIndex ];

				var result: ${N};
				if ( light.lightType == ${Oi} ) {

					result = ${Wo}( light, rayOrigin, ruv );

					let spotNormal = normalize( cross( light.u, light.v ) );
					let cosTheta = dot( result.direction, spotNormal );
					var spotAttenuation: f32;
					if ( light.iesProfile >= 0 ) {

						// half a texel of the profile's tile in the atlas
						let texelInset = 0.5 / ${r.getTextureSize}( light.iesProfile );

						// tilt spans [ 0, 180 ]deg inset to the texel centers, twist covers [ 0, 359 ]deg and wraps
						let tiltAngle = mix( texelInset.x, 1.0 - texelInset.x, acos( cosTheta ) / PI );
						let twistAngle = ( atan2( dot( result.direction, light.v ), dot( result.direction, light.u ) ) + PI ) / ( 2.0 * PI ) + texelInset.y;
						let packedProfile = ( 1 << 25 ) | light.iesProfile;
						spotAttenuation = ${r.sampleTexel}( vec2f( tiltAngle, twistAngle ), packedProfile, 0.0 ).r;

					} else {

						spotAttenuation = ${Wi}( light.coneCos, light.penumbraCos, cosTheta );

					}

					result.emission *= spotAttenuation;

				} else if ( light.lightType == ${zi} ) {

					// the point light's world position is packed into the u slot
					let lightRay = light.u - rayOrigin;
					let lightDist = length( lightRay );
					let cutoffDistance = light.distance;
					var distanceFalloff = 1.0 / max( pow( lightDist, light.decay ), 0.01 );
					if ( cutoffDistance > 0.0 ) {

						let window = clamp( 1.0 - pow( lightDist / cutoffDistance, 4.0 ), 0.0, 1.0 );
						distanceFalloff *= window * window;

					}

					${ht}( &result, rayOrigin, light.u, lightRay );
					result.pdf = 1.0;
					result.emission = light.color * light.intensity * distanceFalloff;
					result.lightType = light.lightType;

				} else if ( light.lightType == ${Hi} ) {

					// the directional light's direction is packed into the u slot
					result.dist = ${Y};
					result.direction = light.u;
					result.pdf = 1.0;
					result.emission = light.color * light.intensity;
					result.lightType = light.lightType;

				} else {

					result = ${Uo}( light, rayOrigin, ruv );

				}

				return result;

			}
		`,this.sampleLight=le`
			fn sampleLight( position: vec3f, random: vec4f ) -> ${N} {

				var lightRec: ${N};
				var selectionPdf = 0.0;
				let lightIndex = ${this.selectLight}( position, random.x, &selectionPdf );
				if ( selectionPdf <= 0.0 ) {

					return lightRec;

				}

				let environmentIndex = ${t};
				${x("EMISSIVE_TRIANGLES")`
					let emissiveTrianglesIndex = ${t} + 1u;
					if ( lightIndex == emissiveTrianglesIndex ) {

						lightRec = ${i.sample}( position, random.yzw );

					} else
				`}
				if ( lightIndex == environmentIndex ) {

					// the environment, sampled from its CDF, as a light of kind ENVIRONMENT
					let envSample = ${a.sampleDir}( random.zw );
					lightRec.direction = envSample.direction;
					lightRec.emission = envSample.color;
					lightRec.pdf = envSample.pdf;
					lightRec.dist = ${Y};
					lightRec.lightType = ${Vi};

				} else {

					lightRec = ${this.randomLightSample}( lightIndex, position, random.zw );

				}

				lightRec.pdf *= selectionPdf;
				return lightRec;

			}
		`,this.intersectLightAtIndex=le`
			fn intersectLightAtIndex( rayOrigin: vec3f, rayDirection: vec3f, index: u32, lightRec: ptr<function, ${N}> ) -> bool {

				let light = ${e}[ index ];

				var u = light.u;
				var v = light.v;
				let normal = normalize( cross( u, v ) );

				// only front-facing area lights can be hit
				if ( dot( normal, rayDirection ) > 0.0 ) {

					u *= 1.0 / dot( u, u );
					v *= 1.0 / dot( v, v );

					var dist = - 1.0;
					if ( light.lightType == ${Br} ) {

						dist = ${zo}( light.position, normal, u, v, rayOrigin, rayDirection );

					} else if ( light.lightType == ${Or} ) {

						dist = ${Vo}( light.position, normal, u, v, rayOrigin, rayDirection );

					}

					if ( dist > 0.0 ) {

						let cosTheta = dot( rayDirection, normal );
						lightRec.dist = dist;
						lightRec.pdf = ( dist * dist ) / ( light.area * cosTheta );
						lightRec.emission = light.color * light.intensity;
						lightRec.direction = rayDirection;
						lightRec.lightType = light.lightType;
						return true;

					}

				}

				return false;

			}
		`,this.getDirectLight=le`
			fn getDirectLight(
				lightPdf: f32, lightEmission: vec3f, lightType: i32, evalColor: vec3f, evalPdf: f32,
				transmittance: vec3f, skippedOcclusion: f32, throughput: vec3f, bounce: u32, maxBounces: u32,
			) -> vec3f {

				let isMISWeighted = ${Ho}( lightType ) && bounce < maxBounces;
				let misWeight = select( 1.0, mix( ${de}( lightPdf, evalPdf ), 1.0, skippedOcclusion ), isMISWeighted );
				let directLight = throughput * lightEmission * transmittance * evalColor * misWeight / lightPdf;
				return ${P}( directLight, bounce );

			}
		`,this.getLightHits=le`
			fn getLightHits(
				origin: vec3f, direction: vec3f, start: f32, end: f32,
				throughput: vec3f, scatterPdf: f32, isMISWeighted: bool, bounce: u32,
			) -> vec4f {

				// NEE's total weight at the ray's origin
				var lightTotalWeight = 0.0;
				if ( isMISWeighted ) {

					lightTotalWeight = ${this.getLightsWeight}( origin );

				}

				var light = vec3f( 0.0 );
				var didHit = false;
				for ( var i = 0u; i < ${t}; i ++ ) {

					if ( bounce == 0u && ! ${this.isLightVisibleToCamera}( i ) ) {

						continue;

					}

					var lightRec: ${N};
					if ( ${this.intersectLightAtIndex}( origin, direction, i, &lightRec ) && lightRec.dist > start && lightRec.dist < end ) {

						var misWeight = 1.0;
						if ( isMISWeighted ) {

							let selectionPdf = ${this.getLightWeight}( i, origin ) / lightTotalWeight;
							misWeight = ${de}( scatterPdf, lightRec.pdf * selectionPdf );

						}

						light += ${P}( lightRec.emission * throughput * misWeight, bounce );
						didHit = true;

					}

				}

				return vec4f( light, select( 0.0, 1.0, didHit ) );

			}
		`,this.getEmissiveHitWeight=le`
			fn getEmissiveHitWeight(
				origin: vec3f, position: vec3f, normal: vec3f, objectIndex: u32, triangleIndex: u32, scatterPdf: f32,
			) -> f32 {

				${x("EMISSIVE_TRIANGLES")`
					let trianglePdf = ${i.getPdf}( origin, position, normal, objectIndex, triangleIndex );
					if ( trianglePdf > 0.0 ) {

						let selectionPdf = ${i.getWeight}( origin ) / ${this.getLightsWeight}( origin );
						return ${de}( scatterPdf, trianglePdf * selectionPdf );

					}
				`}

				return 1.0;

			}
		`}dispose(){this.tex.dispose(),this.buffer.dispose(),this.iesAtlas.dispose(),this.envInfo.dispose(),this.emissiveTriangles.dispose()}};import{DataTexture as hf,LinearFilter as Rl,Matrix4 as ff,RGBAFormat as mf,RepeatWrapping as Cl}from"three";import{sampler as pf,texture as gf,uniform as Ds}from"three/tsl";import{wgslTagFn as xf}from"three-mesh-bvh/webgpu";var Ua=class{get map(){return this.mapNode.value}set map(e){this.mapNode.value=e}get blur(){return this.blurNode.value}set blur(e){this.blurNode.value=e}get rotation(){return this.rotationNode.value}get intensity(){return this.intensityNode.value}set intensity(e){this.intensityNode.value=e}constructor(){let e=new hf(new Uint8Array([0,0,0,255]),1,1,mf);e.minFilter=Rl,e.magFilter=Rl,e.wrapS=Cl,e.wrapT=Cl,e.generateMipmaps=!1,e.needsUpdate=!0,this.mapNode=gf(e),this.mapSampler=pf(this.mapNode),this.blurNode=Ds(0),this.rotationNode=Ds(new ff),this.intensityNode=Ds(1),this._initFns()}dispose(){this.map.dispose()}_initFns(){let{mapNode:e,mapSampler:t,blurNode:r,rotationNode:a,intensityNode:i}=this;this.sampleColor=xf`
			fn sampleBackground( direction: vec3f, uv: vec2f ) -> vec4f {

				let rotatedDir = ( ${a} * vec4f( direction, 0.0 ) ).xyz;
				let offsetDir = ${Lo}( rotatedDir, uv ) * 0.5 * ${r};
				let sampleDir = normalize( rotatedDir + offsetDir );

				let mapUv = ${ct}( sampleDir );
				let col = textureSampleLevel( ${e}, ${t}, mapUv, 0 );

				return vec4f( ${i} * col.rgb, col.a );

			}
		`}};import{EquirectangularReflectionMapping as Sf,FloatType as Tf,LinearFilter as wf,LinearMipMapLinearFilter as If,RepeatWrapping as El,NodeMaterial as $f,QuadMesh as Df,RenderTarget as _f}from"three/webgpu";import{cubeTexture as Rf,uv as Cf}from"three/tsl";import{RenderTarget as LS,FloatType as kS,HalfFloatType as BS,RGBAFormat as OS,DataTexture as HS,DataUtils as zS,EquirectangularReflectionMapping as VS,NodeMaterial as US,QuadMesh as WS}from"three/webgpu";import{Fn as vf,pmremTexture as qS,uniform as jS,uv as KS,vec3 as yf,float as bf,sin as Fl,cos as Ml}from"three/tsl";var Nl=Math.PI,Al=vf(([l])=>{let e=l.x.sub(.5),t=bf(1).sub(l.y),r=e.mul(2*Nl),a=t.mul(Nl),i=Fl(a);return yf(i.mul(Ml(r)),Ml(a),i.mul(Fl(r)))});var _s=class extends $f{constructor(){super(),this.envMapNode=Rf(null,Al(Cf())),this.colorNode=this.envMapNode,this.toneMapped=!1,this.depthWrite=!1,this.depthTest=!1}},Wa=class{constructor(e){this._renderer=e,this._quad=new Df(new _s)}generate(e,t=null,r=null){if(!e.isCubeTexture)throw new Error("CubeToEquirectMaterial: Source can only be cube textures.");let a=e.images[0],i=this._renderer,o=this._quad;t===null&&(t=4*a.height),r===null&&(r=2*a.height);let n=new _f(t,r,{type:Tf,colorSpace:a.colorSpace,depthBuffer:!1});o.material.envMapNode.value=e;let s=i.getRenderTarget(),u=i.autoClear;i.autoClear=!0,i.setRenderTarget(n),o.render(i),i.setRenderTarget(s),i.autoClear=u;let c=n.texture;return c.minFilter=If,c.magFilter=wf,c.wrapS=El,c.wrapT=El,c.mapping=Sf,n}dispose(){this._quad.material.dispose()}};import{DataUtils as Ff}from"three";function Ga(l){let e=new Uint16Array(l.length);for(let t=0,r=l.length;t<r;++t)e[t]=Ff.toHalfFloat(l[t]);return e}var qa=class{constructor(e){this.onStop=e,this._called=!1,this._frame=null,this._check=()=>{if(!this._called){this._frame=null,this.onStop();return}this._called=!1,this._frame=requestAnimationFrame(this._check)}}markCalled(){this._called=!0,this._frame===null&&typeof requestAnimationFrame<"u"&&(this._frame=requestAnimationFrame(this._check))}dispose(){this._frame!==null&&(cancelAnimationFrame(this._frame),this._frame=null)}};import{BufferAttribute as Mf,BufferGeometry as Wl,StructTypeNode as Ps,Vector4 as Nf,Mesh as Af,SkinnedMesh as Pl,Matrix3 as Ef,Matrix4 as Ls,Raycaster as Pf,Triangle as Lf,Vector3 as Gl,MeshBasicMaterial as kf,DoubleSide as Bf}from"three/webgpu";import{BVHComputeData as Of,intersectRayTriangle as Rs,bvhNodeBoundsStruct as Cs,bvhNodeStruct as Hf,rayStruct as ce,wgslTagFn as U,contextProxyFn as Fs}from"three-mesh-bvh/webgpu";import{float as zf,uint as Vf}from"three/tsl";import{SkinnedMeshBVH as Ms,MeshBVH as Ll,SAH as ja,NOT_INTERSECTED as Ns,INTERSECTED as kl,STOP_TRAVERSAL as Uf,OrientedBox as Wf}from"three-mesh-bvh";var or=new Nf,cr=new Ls,Bl=new Ls,Ka=new Ls,Ol=new Lf,Qa=new Wf,Hl=new Ef,zl=new Gl,Vl=new Gl(0,0,1),As=new Pf,Gf={matrixWorld:cr,material:new kf({side:Bf})},Ul=32,qf=35,jf=36,Kf=40,nr=new Ps({matrixWorld:"mat4x4f",inverseMatrixWorld:"mat4x4f",visible:"uint",indexOffset:"uint",attributesOffset:"uint",materialIndex:"uint",visibleToShadowRays:"uint",_alignment0:"uint",_alignment1:"uint",_alignment2:"uint",color:"vec4f"},"PathTracerObjectRecord");function Qf(l,e){if(l.isBatchedMesh&&!l.getVisibleAt(e))return!1;for(let t=l;t;t=t.parent)if(t.visible===!1)return!1;return!0}function ks(l){let e=new Map;l.forEach(r=>r.traverse(a=>{let i=a.geometry?.index;if(i){let o=e.get(i.array)||new Set;o.add(a.geometry),e.set(i.array,o)}}));let t=new Set;return e.forEach(r=>{r.size>1&&r.forEach(a=>t.add(a))}),t}function Xf(l){let e=new Wl;return e.attributes=l.attributes,e.morphAttributes=l.morphAttributes,e.morphTargetsRelative=l.morphTargetsRelative,e.groups=l.groups,l.index&&(e.index=l.index.clone()),e}var lr=new Ps({indices:"vec4u",normal:"vec3f",didHit:"bool",barycoord:"vec3f",objectIndex:"uint",fogDepth:"vec3f",side:"float",dist:"float",skippedOcclusion:"float",occlusion:"float"},"PathTracerIntersectionResult"),Es=new Ps({didHit:"bool",materialIndex:"uint",dist:"float",side:"float",minDist:"float"},"VolumeHit"),ur=class extends Of{constructor(e,t,r={}){super(e,{attributes:{position:"vec3f",normal:"oct16",tangent:"oct16"},...r}),this.shadingModel=t,this.structs.objectRecord=nr,this.bvhMap=new Map,this.sharedIndexGeometries=new Set}boxIntersectsMesh(e,t,r){let a=this.bvh.bvhMap.get(r)||[];for(let i=0;i<a.length;i++){let o=a[i];if(!o)continue;if(cr.copy(r.matrixWorld),(r.isInstancedMesh||r.isBatchedMesh)&&r.getMatrixAt(i,cr).premultiply(r.matrixWorld),Bl.copy(cr).invert().multiply(t),Qa.set(e.min,e.max,Bl),Qa.needsUpdate=!0,o.shapecast({intersectsBounds:u=>Qa.intersectsBox(u),intersectsTriangle:u=>Qa.intersectsTriangle(u)}))return!0;e.getCenter(zl).applyMatrix4(t),As.set(zl,Vl),As.firstHitOnly=!0;let s=o.raycastObject3D(Gf,As)[0];if(s&&(Hl.getNormalMatrix(cr),s.face.normal.applyMatrix3(Hl).dot(Vl)>0))return!0}return!1}updateUvAttributesFromScene(){let{attributes:e}=this,t=new Set(["color"]);delete e.color;for(let r=0;r<8;r++){let a=r===0?"uv":"uv"+r;delete e[a],t.add(a)}this.getRootObject().traverse(r=>{if(r.geometry)for(let a in r.geometry.attributes)t.has(a)&&(a==="color"?e[a]="4x16float":/^uv/.test(a)?e[a]="vec2f":e[a]="vec4f")})}updateUvSampleFunction(){let{structs:e,fns:t}=this,r=[],a=null;e.attributes.membersLayout.forEach(({name:i})=>{if(/^uv/.test(i)){let o=i==="uv"?0:Number(i.replace(/^uv/,""));r.push(`
					case ${o}u: {

						return vertexData.${i}.xy;

					}
				`),a===null&&(a=`vertexData.${i}.xy`)}}),t.getUvFromChannel=U`
			fn getUvFromChannel( vertexData: ${e.attributes}, packed: i32 ) -> vec2f {

				// the uv channel is packed into bits 22-24 of the "*Map" descriptor
				let channel = u32( ( packed >> 22 ) & 0x7 );
				switch ( channel ) {

					${r.join(`
`)}
					default: {

						return ${a??"vec2f( 0.0 )"};

					}

				}

			}
		`}updateColorSampleFn(){let{structs:e,fns:t}=this;!!e.attributes.membersLayout.find(({name:a})=>a==="color")?t.getColor=U`
				fn getColor( vertexData: ${e.attributes} ) -> vec4f {

					return vertexData.color;

				}
			`:t.getColor=U`
				fn getColor( vertexData: ${e.attributes} ) -> vec4f {

					return vec4f( 1.0 );

				}
			`}useTransparencyRaycastFn(){let{storage:e,fns:t}=this,r=Fs("shadingModel.fns.getHitOpacity"),a=Fs("shadingModel.fns.getHitTransmission"),i=Fs("shadingModel.fns.getMaterialMedium"),o=Vf().toVar("bvh_objectIndex"),n=zf(1).toVar("bvh_rayScalar"),s=U`
			fn rayBoundsDistance( ray: ${ce}, bounds: ${Cs} ) -> f32 {

				let boundsMin = vec3( bounds.min[0], bounds.min[1], bounds.min[2] );
				let boundsMax = vec3( bounds.max[0], bounds.max[1], bounds.max[2] );

				// avoid 0 * infinity for rays parallel to a slab and on its boundary, as in three-mesh-bvh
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
				if ( t1 < dist ) {

					return - 1.0;

				}

				return dist * ${n};

			}
		`,u={shapeStruct:ce,resultStruct:lr,boundsOrderFn:U`
				fn getBoundsOrder( ray: ${ce}, splitAxis: u32, node: ${Hf} ) -> bool {

					return ray.direction[ splitAxis ] >= 0.0;

				}
			`,intersectsBoundsFn:U`
				fn rayIntersectsBounds( ray: ${ce}, bounds: ${Cs}, result: ptr<function, ${lr}> ) -> u32 {

					let dist = ${s}( ray, bounds );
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

			`,transformShapeFn:U`
				fn transformRay( ray: ptr<function, ${ce}>, objectIndex: u32 ) -> bool {

					let toLocal = ${e.objects}[ objectIndex ].inverseMatrixWorld;
					ray.origin = ( toLocal * vec4f( ray.origin, 1.0 ) ).xyz;
					ray.direction = ( toLocal * vec4f( ray.direction, 0.0 ) ).xyz;

					let len = length( ray.direction );
					ray.direction /= len;
					${n} = 1.0 / len;
					${o} = objectIndex;
					return true;

				}
			`,transformResultFn:U`
				fn transformResult( hit: ptr<function, ${lr}>, objectIndex: u32 ) -> void {

					let toLocal = ${e.objects}[ objectIndex ].inverseMatrixWorld;
					hit.normal = normalize( ( transpose( toLocal ) * vec4f( hit.normal, 0.0 ) ).xyz );
					hit.objectIndex = objectIndex;

				}
			`,resetShapeFn:U`
				fn resetRayScalar( objectIndex: u32 ) -> void {

					${n} = 1.0;

				}
			`};t.raycastFirstHit=this.getShapecastFn({...u,name:"raycastFirstHit",intersectRangeFn:U`
				fn intersectRange( ray: ${ce}, offset: u32, count: u32, indexOffset: u32, attributesOffset: u32, result: ptr<function, ${lr}> ) -> u32 {

					var didHit = false;
					for ( var ti = offset; ti < offset + count; ti = ti + 1u ) {

						let indices = ${t.getTriangleIndices}( ti, indexOffset );
						let a = ${t.getVertexPosition}( indices.x, attributesOffset );
						let b = ${t.getVertexPosition}( indices.y, attributesOffset );
						let c = ${t.getVertexPosition}( indices.z, attributesOffset );

						var triResult = ${Rs}( ray, a, b, c, 0.0 );
						triResult.dist *= ${n};
						if ( triResult.didHit && ( ray.maxDist <= 0.0 || triResult.dist < ray.maxDist ) && ( ! result.didHit || triResult.dist < result.dist ) ) {

							// partial opacity is resolved at surface processing, but faces on the side the material
							// doesn't render, fully transparent and alpha tested surfaces are skipped here
							let object = ${e.objects}[ ${o} ];
							let opacity = ${r}( object.materialIndex, object.color.a, indices, attributesOffset, triResult.barycoord, triResult.side );
							if ( opacity <= 0.0 ) {

								continue;

							}

							result.didHit = true;
							result.dist = triResult.dist;
							result.normal = triResult.normal;
							result.side = triResult.side;
							result.barycoord = triResult.barycoord;
							result.indices = vec4u( indices, ti );

							didHit = true;

						}

					}

					return select( ${Ns}u, ${kl}u, didHit );

				}
			`}),t.raycastShadow=this.getShapecastFn({...u,name:"raycastShadow",intersectRangeFn:U`
				fn intersectShadowRange( ray: ${ce}, offset: u32, count: u32, indexOffset: u32, attributesOffset: u32, result: ptr<function, ${lr}> ) -> u32 {

					for ( var ti = offset; ti < offset + count; ti = ti + 1u ) {

						let indices = ${t.getTriangleIndices}( ti, indexOffset );
						let a = ${t.getVertexPosition}( indices.x, attributesOffset );
						let b = ${t.getVertexPosition}( indices.y, attributesOffset );
						let c = ${t.getVertexPosition}( indices.z, attributesOffset );

						var triResult = ${Rs}( ray, a, b, c, 0.0 );
						triResult.dist *= ${n};
						if ( triResult.didHit && ( ray.maxDist <= 0.0 || triResult.dist < ray.maxDist ) ) {

							let object = ${e.objects}[ ${o} ];

							// pass fog volume boundaries, in any order: entering adds the fog's optical depth back from
							// the fog shadow distance, and leaving takes it away
							${x("FOG")`
								let medium = ${i}( object.materialIndex );
								if ( medium.fogVolume ) {

									let depth = medium.extinction * ( ${Gi}( ray.maxDist ) - triResult.dist );
									result.fogDepth += select( - depth, depth, triResult.side > 0.0 );
									continue;

								}
							`}

							// faces on either side block the light, past fully transparent and alpha tested surfaces
							let opacity = ${r}( object.materialIndex, object.color.a, indices, attributesOffset, triResult.barycoord, 0.0 );
							if ( opacity <= 0.0 ) {

								continue;

							}

							// skip the objects not visible to shadow rays. Record the share of bsdf rays this face
							// would stop on the side the material renders: all of them if it's opaque, its opacity if
							// it's partially transparent, less the share it transmits, which bsdf rays pass
							if ( object.visibleToShadowRays == 0u ) {

								let sideOpacity = ${r}( object.materialIndex, object.color.a, indices, attributesOffset, triResult.barycoord, triResult.side );
								let transmission = ${a}( object.materialIndex, indices, attributesOffset, triResult.barycoord );
								result.skippedOcclusion += ( 1.0 - result.skippedOcclusion ) * sideOpacity * ( 1.0 - transmission );
								continue;

							}

							// pass partially transparent surfaces, each blocking its opacity's share of the light still
							// getting through, just as bsdf rays pass them by chance
							if ( opacity < 1.0 ) {

								result.occlusion += ( 1.0 - result.occlusion ) * opacity;
								continue;

							}

							// the first opaque hit ends the whole traversal
							result.didHit = true;
							return ${Uf}u;

						}

					}

					return ${Ns}u;

				}
			`}),t.raycastVolumeHit=this.getShapecastFn({name:"raycastVolumeHit",shapeStruct:ce,resultStruct:Es,boundsOrderFn:u.boundsOrderFn,intersectsBoundsFn:U`
				fn volumeRayIntersectsBounds( ray: ${ce}, bounds: ${Cs}, result: ptr<function, ${Es}> ) -> u32 {

					let dist = ${s}( ray, bounds );
					if ( dist < 0.0 || ( result.didHit && dist >= result.dist ) ) {

						return 0u;

					}

					return 1u;

				}
			`,intersectRangeFn:U`
				fn intersectVolumeRange( ray: ${ce}, offset: u32, count: u32, indexOffset: u32, attributesOffset: u32, result: ptr<function, ${Es}> ) -> u32 {

					let object = ${e.objects}[ ${o} ];

					var didHit = false;
					for ( var ti = offset; ti < offset + count; ti = ti + 1u ) {

						let indices = ${t.getTriangleIndices}( ti, indexOffset );
						let a = ${t.getVertexPosition}( indices.x, attributesOffset );
						let b = ${t.getVertexPosition}( indices.y, attributesOffset );
						let c = ${t.getVertexPosition}( indices.z, attributesOffset );

						var triResult = ${Rs}( ray, a, b, c, 0.0 );
						triResult.dist *= ${n};
						if ( ! triResult.didHit || triResult.dist <= result.minDist || ( result.didHit && triResult.dist >= result.dist ) ) {

							continue;

						}

						// fully transparent and alpha tested surfaces on either side are passed
						let opacity = ${r}( object.materialIndex, object.color.a, indices, attributesOffset, triResult.barycoord, 0.0 );
						if ( opacity <= 0.0 ) {

							continue;

						}

						result.didHit = true;
						result.materialIndex = object.materialIndex;
						result.dist = triResult.dist;
						result.side = triResult.side;

						didHit = true;

					}

					return select( ${Ns}u, ${kl}u, didHit );

				}
			`,transformShapeFn:U`
				fn transformVolumeRay( ray: ptr<function, ${ce}>, objectIndex: u32 ) -> bool {

					let isVolume = ${i}( ${e.objects}[ objectIndex ].materialIndex ).volume;
					return isVolume && ${u.transformShapeFn}( ray, objectIndex );

				}
			`,resetShapeFn:u.resetShapeFn})}async update(){this.updateUvAttributesFromScene(),this.sharedIndexGeometries=ks(this.objects);let{bvh:e}=this;await super.update(),this.bvh!==e&&(this.updateUvSampleFunction(),this.updateColorSampleFn(),this.bvhMap.clear(),this.useTransparencyRaycastFn())}updateTransforms(){this.bvh!==null&&super.updateTransforms()}setShadingModel(e){this.shadingModel=e,this.updateMaterialIndices()}updateMaterialIndices(){let e=this.storage.objects.proxyNode;e!==null&&(this.getAllObjectInfo().forEach(t=>{this.writeMaterialData(t,t.objectIndex,e.value.array.buffer)}),e.value.needsUpdate=!0)}getMaterial({object:e,group:t}){let{material:r,geometry:a}=e;return Array.isArray(r)?r[a.groups[t].materialIndex]:r}_getObjectInfoAt(e){let t=this.storage.objects.proxyNode.value.array;return{...super._getObjectInfoAt(e),visible:t[e*nr.getLength()+Ul]!==0}}forEachTriangle(e,t){let{storage:r,attributeLayout:a}=this,{indexOffset:i,attributesOffset:o,primitiveOffset:n,primitiveCount:s}=this._getObjectInfoAt(e),u=r.geometry.proxyNode.value.array,c=new Float32Array(u.buffer,u.byteOffset,u.length),d=r.objects.proxyNode.value.array;Ka.fromArray(new Float32Array(d.buffer,d.byteOffset,d.length),e*nr.getLength());let{stride:h,members:f}=a,m=o+f.find(({name:S})=>S==="position").offset,{a:g,b:p,c:y}=Ol;for(let S=n;S<n+s;S++){let I=i+S*3;g.fromArray(c,m+u[I]*h).applyMatrix4(Ka),p.fromArray(c,m+u[I+1]*h).applyMatrix4(Ka),y.fromArray(c,m+u[I+2]*h).applyMatrix4(Ka),t(Ol,S)}}writeMaterialData(e,t,r){let{shadingModel:a}=this,{object:i,instanceId:o}=e,n=t*nr.getLength(),s=new Uint32Array(r),u=a.getMaterialIndex(this.getMaterial(e));s[n+Ul]=u!==-1&&Qf(i,o)?1:0,s[n+qf]=u,i.isInstancedMesh&&i.instanceColor?(i.getColorAt(o,or),or.w=1):i.isBatchedMesh&&i._colorsTexture?i.getColorAt(o,or):or.setScalar(1),or.toArray(new Float32Array(r),n+Kf)}writeObjectRecord(e,t,r,a){super.writeObjectRecord(e,t,r,a),this.writeMaterialData(e,r,a);let i=new Uint32Array(a);i[r*nr.getLength()+jf]=e.object.visibleToShadowRays===!1?0:1}getBVH(e,t,r){let{bvhMap:a,sharedIndexGeometries:i}=this,{geometry:o}=e,n=e.isSkinnedMesh||!!e.morphTargetInfluences;if(n?!e.boundsTree:i.has(o)){let u=n?e:o;if(!a.has(u)){let d=Xf(o),h;if(n){let f=e.isSkinnedMesh?new Pl:new Af;f.copy(e,!1),f.geometry=d,h=new Ms(f,{strategy:ja,targetLeafSize:5})}else h=new Ll(d,{strategy:ja,targetLeafSize:5});a.set(u,{bvh:h,range:{start:0,count:d.index.count,vertexStart:0,vertexCount:d.attributes.position.count}})}let c=a.get(u);return Object.assign(r,c.range),c.bvh}let s=super.getBVH(e,t,r);if(a.has(s)){let u=a.get(s);return Object.assign(r,u.range),u.bvh}else if(s.indirect){let u=new Wl;u.attributes=s.geometry.attributes,u.groups=s.geometry.groups;let c;if(s.geometry.index)c=s.geometry.index.array.slice(r.start,r.count+r.start);else{let{start:h,count:f}=r;c=new Uint32Array(f);for(let m=0,g=r.count;m<g;m++)c[m]=h+m}u.index=new Mf(c,1),r.start=0;let d;if(s instanceof Ms){let h=s.mesh,f=new Pl;f.copy(h),f.geometry=u,f.matrixWorld.copy(h.matrixWorld).decompose(f.position,f.quaternion,f.scale),d=new Ms(f,{strategy:ja,targetLeafSize:5})}else d=new Ll(u,{strategy:ja,targetLeafSize:5});return a.set(s,{bvh:d,range:{...r}}),d}else return s}};import{MeshBasicNodeMaterial as Yf,DataTexture as Zf,NoBlending as Jf}from"three/webgpu";import{uv as em,varying as tm,texture as rm,uniform as am,wgslFn as im}from"three/tsl";var Xa=class extends Yf{set texture(e){this._texNode.value=e}set layer(e){this._layerUniform.value=e}constructor(){super(),this.blending=Jf,this._texNode=rm(new Zf),this._layerUniform=am(0),this.colorNode=im(`
			fn atlasDebug( tex: texture_2d_array<f32>, coord: vec2f, layer: f32 ) -> vec4f {

				// flip y so texel origin shows at the top-left
				let dims = vec2f( textureDimensions( tex, 0 ).xy );
				let texel = vec2i( vec2f( coord.x, 1.0 - coord.y ) * dims );
				return textureLoad( tex, texel, i32( layer ), 0 );

			}
		`)(this._texNode,tm(em()),this._layerUniform)}};import{MeshBasicNodeMaterial as sm,NoBlending as om,StorageTexture as nm}from"three/webgpu";import{uv as lm,varying as cm,texture as um,uniform as ql}from"three/tsl";import{wgslTagFn as dm}from"three-mesh-bvh/webgpu";var Ya=class extends sm{set texture(e){this._texNode.value=e}set minCount(e){this._minUniform.value=e}set maxCount(e){this._maxUniform.value=e}constructor(){super(),this.blending=om,this._texNode=um(new nm(1,1)),this._minUniform=ql(0),this._maxUniform=ql(1);let e=dm`
			fn sampleDensity( tex: texture_2d<u32>, coord: vec2f, minCount: f32, maxCount: f32 ) -> vec4f {

				let dims = vec2f( textureDimensions( tex, 0 ) );
				let texel = vec2i( coord * dims );

				// the high bits hold the ray state flags rather than part of the count
				let samples = textureLoad( tex, texel, 0 ).r & ${j}u;

				// stretched across the recorded range rather than from zero, otherwise a converged
				// image with counts bunched near the max reads as uniformly hot
				let range = max( maxCount - minCount, 1.0 );
				let t = clamp( ( f32( samples ) - minCount ) / range, 0.0, 1.0 );

				return vec4f( ${_i}( t ), 1.0 );

			}
		`;this.colorNode=e(this._texNode,cm(lm()),this._minUniform,this._maxUniform)}};import{MeshBasicNodeMaterial as hm,NoBlending as fm}from"three/webgpu";import{uv as mm,varying as pm,texture as gm,uniform as xm}from"three/tsl";import{wgslTagFn as vm}from"three-mesh-bvh/webgpu";var Za=class extends hm{set texture(e){this._texNode.value=e}set showNormal(e){this._showNormalUniform.value=e?1:0}constructor(){super(),this.blending=fm,this._texNode=gm(Se()),this._showNormalUniform=xm(0,"uint");let e=vm`
			fn auxDebug( tex: texture_2d_array<u32>, coord: vec2f, showNormal: u32 ) -> vec4f {

				// the rows are stored top down, so the quad's bottom up uv is flipped
				let texel = vec2u( vec2f( coord.x, 1.0 - coord.y ) * vec2f( textureDimensions( tex, 0 ) ) );
				var packed: vec3u;
				for ( var layer = 0u; layer < ${O}u; layer ++ ) {

					packed[ layer ] = textureLoad( tex, texel, layer, 0 ).r;

				}

				let albedo = ${Ii}( packed );
				let normal = ${$i}( packed );
				return vec4f( select( albedo, normal, showNormal == 1u ), 1.0 );

			}
		`;this.colorNode=e(this._texNode,pm(mm()),this._showNormalUniform)}};import{BufferAttribute as Ja}from"three";function jl(l,e){if(!l.index){let t=l.attributes.position.count,r=new Array(t);for(let a=0;a<t;a++)r[a]=a;l.setIndex(r)}if(!l.attributes.normal&&e&&e.includes("normal")&&l.computeVertexNormals(),!l.attributes.uv&&e&&e.includes("uv")){let t=l.attributes.position.count;l.setAttribute("uv",new Ja(new Float32Array(t*2),2,!1))}if(!l.attributes.uv2&&e&&e.includes("uv2")){let t=l.attributes.position.count;l.setAttribute("uv2",new Ja(new Float32Array(t*2),2,!1))}if(!l.attributes.tangent&&e&&e.includes("tangent"))if(l.attributes.uv&&l.attributes.normal)l.computeTangents();else{let t=l.attributes.position.count;l.setAttribute("tangent",new Ja(new Float32Array(t*4),4,!1))}if(!l.attributes.color&&e&&e.includes("color")){let t=l.attributes.position.count,r=new Float32Array(t*4);r.fill(1),l.setAttribute("color",new Ja(r,4))}}import{BackSide as Ap,FrontSide as Ep,DoubleSide as Pp,ColorManagement as Lp,Vector3 as Tc}from"three/webgpu";import{float as wc,vec3 as kp,cameraWorldMatrix as Bp,diffuseColor as Op,diffuseContribution as Hp,metalness as zp,roughness as Vp,ior as Up,specularColor as Wp,specularColorBlended as Gp,specularF90 as qp,diffuseRoughness as jp,clearcoat as Kp,clearcoatRoughness as Qp,sheen as Xp,sheenRoughness as Yp,iridescence as Zp,iridescenceIOR as Jp,iridescenceThickness as eg,transmission as tg,dispersion as rg,emissive as ag}from"three/tsl";import{wgslTagFn as fr,contextProxy as qs,contextProxyFn as js}from"three-mesh-bvh/webgpu";import{RepeatWrapping as bm,ClampToEdgeWrapping as Sm,MirroredRepeatWrapping as Tm,NearestFilter as wm,SRGBColorSpace as Im,StorageBufferAttribute as Kl,StructTypeNode as Xl}from"three/webgpu";import{storage as $m}from"three/tsl";import{wgslTagFn as pe,proxyFn as Dm,contextProxy as _m}from"three-mesh-bvh/webgpu";import{proxy as ym}from"three-mesh-bvh/webgpu";var Ft=class{constructor(e={},t=ym){let r={};return new Proxy({...e},{get(a,i){return r[i]||(r[i]=t(i,a)),r[i]},set(a,i,o){return a[i]=o,!0}})}};var ei=class{constructor(){this._features={}}isUsed(e){return e in this._features}getUsedFeatures(){return Object.keys(this._features)}setUsed(e,t=!0){t===!1?delete this._features[e]:this._features[e]=!0}reset(){this._features={}}};function Ql(l){switch(l){case bm:return 0;case Sm:return 1;case Tm:return 2;default:return 0}}var Rm=new Xl({color:"vec3"},"Material"),Cm=new Xl({normal:"vec3f",color:"vec3f",emission:"vec3f",opacity:"f32"},"SurfaceRecord"),ti=class{constructor(){this.structs=new Ft({material:null,surfaceRecord:null}),this.storage=new Ft({materials:null}),this.fns=new Ft({sampleTexel:null,getTextureSize:null,getSurfaceRecord:null,bsdfSample:null,bsdfEvalPdf:null,getHitOpacity:null,getHitTransmission:null,getHitEmission:null,getMaterialMedium:null,applyDispersion:null,isAuxSurface:null,isMatte:null},Dm),this.textureAtlas=new Rt,this.features=new ei,this.materials=[],this.materialsMap=new Map,this.textures=[],this.texturesMap=new Map,this.materialGraphs=null,this.materialGraphOutputs=[],this.materialGraphProperties=[]}init(){}updateFunctions(){let{structs:e,fns:t,textureAtlas:r}=this;e.material=Rm,e.surfaceRecord=Cm,t.sampleTexel=r.sampleTexel,t.getTextureSize=r.getTextureSize,t.getSurfaceRecord=pe`

			fn getSurfaceRecord(
				material: ${e.material},
				objectColor: vec4f,
				vertexData: ${_m("bvhData.structs.attributes")},
				hit: ${R},
				view: vec3f,
				blurRoughness: f32,
			) -> ${e.surfaceRecord} {

				var surf: ${e.surfaceRecord};
				surf.normal = hit.normal;
				surf.color = material.color * objectColor.rgb;
				surf.opacity = 1.0;
				return surf;

			}

		`,t.bsdfSample=pe`

			fn bsdfSample( hit: ${R}, surf: ${e.surfaceRecord}, worldWo: vec3f ) -> ${_} {

				var record: ${_};

				let basis = ${We}( surf.normal );
				let wo = normalize( worldWo * basis );
				let wi = ${Po}( wo, ${C}( ${Cr} ) );
				record.color = surf.color * max( wi.z, 0.0 ) / PI;
				record.pdf = max( wi.z, 0.0 ) / PI;
				record.direction = normalize( basis * wi );

				return record;

			}

		`,t.bsdfEvalPdf=pe`

			fn bsdfEvalPdf( hit: ${R}, surf: ${e.surfaceRecord}, worldWo: vec3f, worldWi: vec3f ) -> ${_} {

				var record: ${_};
				record.direction = worldWi;

				let cosine = max( dot( surf.normal, worldWi ), 0.0 );
				record.color = surf.color * cosine / PI;
				record.pdf = cosine / PI;

				return record;

			}

		`,t.getHitOpacity=pe`

			fn getHitOpacity( materialIndex: u32, objectAlpha: f32, indices: vec3u, attributesOffset: u32, barycoord: vec3f, side: f32 ) -> f32 {

				return 1.0;

			}

		`,t.getHitTransmission=pe`

			fn getHitTransmission( materialIndex: u32, indices: vec3u, attributesOffset: u32, barycoord: vec3f ) -> f32 {

				return 0.0;

			}

		`,t.getHitEmission=pe`

			fn getHitEmission( objectIndex: u32, indices: vec3u, barycoord: vec3f, side: f32, faceNormal: vec3f, view: vec3f ) -> vec3f {

				return vec3f( 0.0 );

			}

		`,t.getMaterialMedium=pe`

			fn getMaterialMedium( materialIndex: u32 ) -> ${et} {

				var medium: ${et};
				return medium;

			}

		`,t.applyDispersion=pe`

			fn applyDispersion( surf: ptr<function, ${e.surfaceRecord}>, wavelength: f32 ) -> bool {

				return false;

			}

		`,t.isAuxSurface=pe`

			fn isAuxSurface( surf: ${e.surfaceRecord}, scatterRec: ${_} ) -> bool {

				return true;

			}

		`,t.isMatte=pe`

			fn isMatte( surf: ${e.surfaceRecord} ) -> bool {

				return false;

			}

		`}updateFeatures(){let{features:e}=this,t=e.getUsedFeatures().sort().join();return e.reset(),this.materials.forEach(r=>this.detectFeatures(r,e)),this.materialGraphs&&this.materialGraphs.graphs.length>0&&e.setUsed("MATERIAL_GRAPHS"),e.getUsedFeatures().sort().join()!==t}detectFeatures(){}getEmissiveLuminance(){return 0}updateTextures(e){let{materialGraphs:t}=this;t&&t.descriptorUniforms.forEach((r,a)=>{this.addTexture(a),r.value=this.getAtlasDescriptor(a)}),this.textureAtlas.setTextures(e,this.textures)}getTextureDescriptor(e,t){return t in e&&e[t]?(this.addTexture(e[t]),this.getAtlasDescriptor(e[t])):-1}addTexture(e){let{textures:t,texturesMap:r}=this,a=_t(e);r.has(a)||(r.set(a,t.length),t.push(e))}getAtlasDescriptor(e){let t=this.texturesMap.get(_t(e)),r=e.channel&7,a=Ql(e.wrapS),i=Ql(e.wrapT),o=e.magFilter===wm?1:0;return(e.colorSpace===Im?1:0)<<30|o<<29|i<<27|a<<25|r<<22|t&4194303}isVolumeMaterial(){return!1}writeTextureMatrixToArray(e,t,r,a){let i=e[t]&&e[t].isTexture?e[t]:null;if(i){i.matrixAutoUpdate&&i.updateMatrix();let o=i.matrix.elements;for(let n=0;n<3;n++)r[a+4*n+0]=o[3*n+0],r[a+4*n+1]=o[3*n+1],r[a+4*n+2]=o[3*n+2],r[a+4*n+3]=0}return 12}writeMaterialsBuffer(e){let t=this.structs.material.proxyNode.getLength(),r=new Float32Array(Math.max(e.length,2)*t);for(let a=0,i=e.length;a<i;a++){let o=e[a],n=a*t;r[n+0]="color"in o?o.color.r:1,r[n+1]="color"in o?o.color.g:1,r[n+2]="color"in o?o.color.b:1}return{materialData:new Int32Array(r.buffer)}}updateMaterials(e,t){let{materials:r,materialsMap:a,textures:i,texturesMap:o,structs:n}=this;if(a.clear(),r.length=0,o.clear(),i.length=0,e.traverse(p=>{p.material&&(Array.isArray(p.material)?p.material.forEach(y=>y&&g(y)):g(p.material))}),r.forEach((p,y)=>{a.set(p,y)}),this.storage.materials.proxyNode===null){let p=n.material.proxyNode,y=new Kl(new Uint8Array,p.getLength());this.storage.materials=$m(y,p).toReadOnly().setName("bvh_materials")}let{materialGraphs:s}=this,u=s?s.update(r,this.materialGraphOutputs):!1,{materialData:c}=this.writeMaterialsBuffer(r),d=n.material.proxyNode,h=this.storage.materials.proxyNode,f=c.length/d.getLength();h.value.count<f&&(h.value.dispose(),h.value=new Kl(c,d.getLength())),h.value.array.set(c),h.value.needsUpdate=!0;let m=this.updateFeatures();return this.updateTextures(t),u||m;function g(p){a.has(p)||(r.push(p),a.set(p,-1))}}getMaterialIndex(e){let{materialsMap:t}=this;return t.has(e)?t.get(e):-1}dispose(){this.storage.materials.proxyNode?.value.dispose(),this.storage.materials=null,this.textureAtlas.dispose(),this.initialized=!1}};import{wgslFn as J}from"three/tsl";var Fm=J(`

	fn eonDirectionalAlbedo( mu: f32, roughness: f32, A: f32 ) -> f32 {

		let muComp = 1.0 - mu;
		let gOverPi = muComp * (
			0.0571085289 + muComp * (
				0.491881867 + muComp * (
					- 0.332181442 + muComp * 0.0714429953
				)
			)
		);
		return A * ( 1.0 + roughness * gOverPi );

	}

`),Yl=J(`

	fn fonSingleScatter( NdotV: f32, NdotL: f32, VdotH: f32, roughness: f32, A: f32, rho: vec3f ) -> vec3f {

		let VdotL = 2.0 * VdotH * VdotH - 1.0;
		let s = VdotL - NdotV * NdotL;
		let sOverT = select( s, s / max( NdotV, NdotL ), s > 0.0 );

		return ( rho / PI ) * A * ( 1.0 + roughness * sOverT );

	}

`,[b]),WT=J(`

	fn fonBrdf( NdotV: f32, NdotL: f32, VdotH: f32, surf: SurfaceRecord ) -> vec3f {

		let roughness = surf.diffuseRoughness;
		if ( roughness < 1e-5 ) {

			return surf.color / PI;

		}

		let rho = saturate( surf.color );
		let A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );

		return fonSingleScatter( NdotV, NdotL, VdotH, roughness, A, rho );

	}

`,[b,Q,Yl]),Zl=J(`

	fn eonBrdf( NdotV: f32, NdotL: f32, VdotH: f32, surf: SurfaceRecord ) -> vec3f {

		let roughness = surf.diffuseRoughness;
		if ( roughness < 1e-5 ) {

			return surf.color / PI;

		}

		let rho = saturate( surf.color );
		let A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		let singleScatter = fonSingleScatter( NdotV, NdotL, VdotH, roughness, A, rho );

		let averageDirectionalAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		let directionalAlbedoV = eonDirectionalAlbedo( NdotV, roughness, A );
		let directionalAlbedoL = eonDirectionalAlbedo( NdotL, roughness, A );

		let rhoMultiScatter = rho * rho * averageDirectionalAlbedo /
			max( vec3f( 1e-7 ), vec3f( 1.0 ) - rho * ( 1.0 - averageDirectionalAlbedo ) );
		let multiScatter = ( rhoMultiScatter / PI ) *
			max( 1e-7, 1.0 - directionalAlbedoV ) *
			max( 1e-7, 1.0 - directionalAlbedoL ) /
			max( 1e-7, 1.0 - averageDirectionalAlbedo );

		return singleScatter + multiScatter;

	}

`,[b,Q,Fm,Yl]),Jl=J(`

	fn eonLtcCoeffs( mu: f32, roughness: f32 ) -> vec4f {

		let a = 1.0 + roughness * (
			0.303392 + ( - 0.518982 + 0.111709 * mu ) * mu +
			( - 0.276266 + 0.335918 * mu ) * roughness
		);
		let b = roughness * (
			- 1.16407 + 1.15859 * mu + ( 0.150815 - 0.150105 * mu ) * roughness
		) / ( mu * mu * mu - 1.43545 );
		let c = 1.0 + roughness * ( 0.20013 + ( - 0.506373 + 0.261777 * mu ) * mu );
		let d = roughness * (
			0.540852 + ( - 1.01625 + 0.475392 * mu ) * mu
		) / ( - 1.0743 + ( 0.0725628 + mu ) * mu );

		return vec4f( a, b, c, d );

	}

`),ec=J(`

	fn eonLtcBasis( wo: vec3f ) -> mat3x3f {

		let lenSqr = dot( wo.xy, wo.xy );
		let invLen = inverseSqrt( lenSqr );
		let x = select(
			vec3f( 1.0, 0.0, 0.0 ),
			vec3f( wo.x, wo.y, 0.0 ) * invLen,
			lenSqr > 0.0,
		);
		let y = vec3f( - x.y, x.x, 0.0 );

		return mat3x3f( x, y, vec3f( 0.0, 0.0, 1.0 ) );

	}

`),Mm=J(`

	fn eonCltcPdf( wo: vec3f, wi: vec3f, roughness: f32 ) -> f32 {

		let toLtc = transpose( eonLtcBasis( wo ) );
		let wiLtc = toLtc * wi;
		let coeffs = eonLtcCoeffs( saturate( wo.z ), roughness );
		let a = coeffs.x;
		let b = coeffs.y;
		let c = coeffs.z;
		let d = coeffs.w;
		let detM = c * ( a - b * d );
		let wh = vec3f(
			c * ( wiLtc.x - b * wiLtc.z ),
			( a - b * d ) * wiLtc.y,
			- c * ( d * wiLtc.x - a * wiLtc.z ),
		);
		let lenSqr = max( dot( wh, wh ), 1e-7 );
		let vz = inverseSqrt( d * d + 1.0 );
		let s = 0.5 * ( 1.0 + vz );
		let jacobian = detM * detM / ( lenSqr * lenSqr );

		return jacobian * max( wh.z, 0.0 ) / ( PI * s );

	}

`,[b,Jl,ec]),Nm=J(`

	fn eonCltcDirection( wo: vec3f, roughness: f32, uv: vec2f ) -> vec3f {

		let coeffs = eonLtcCoeffs( saturate( wo.z ), roughness );
		let a = coeffs.x;
		let b = coeffs.y;
		let c = coeffs.z;
		let d = coeffs.w;
		let radius = sqrt( uv.x );
		let phi = 2.0 * PI * uv.y;
		let y = radius * sin( phi );
		let vz = inverseSqrt( d * d + 1.0 );
		let s = 0.5 * ( 1.0 + vz );
		let x = - mix( sqrt( max( 1.0 - y * y, 0.0 ) ), radius * cos( phi ), s );
		let wh = vec3f( x, y, sqrt( max( 1.0 - x * x - y * y, 0.0 ) ) );
		let wiUnnormalized = vec3f(
			a * wh.x + b * wh.z,
			c * wh.y,
			d * wh.x + wh.z,
		);
		let wi = normalize( eonLtcBasis( wo ) * wiUnnormalized );

		return wi;

	}

`,[b,Jl,ec]),Am=J(`

	fn eonUniformHemisphereSample( uv: vec2f ) -> vec3f {

		let sinTheta = sqrt( max( 1.0 - uv.x * uv.x, 0.0 ) );
		let phi = 2.0 * PI * uv.y;
		return vec3f( sinTheta * cos( phi ), sinTheta * sin( phi ), uv.x );

	}

`,[b]),tc=J(`

	fn eonUniformProbability( wo: vec3f, roughness: f32 ) -> f32 {

		let mu = saturate( wo.z );
		return clamp( pow( roughness, 0.1 ), 0.0, 1.0 ) * (
			0.162925 + ( - 0.372058 + ( 0.538233 - 0.290822 * mu ) * mu ) * mu
		);

	}

`),rc=J(`

	fn eonDirection( wo: vec3f, roughness: f32, uv: vec2f ) -> vec3f {

		let uniformProbability = eonUniformProbability( wo, roughness );
		if ( uv.x <= uniformProbability && uniformProbability > 0.0 ) {

			return eonUniformHemisphereSample( vec2f( uv.x / uniformProbability, uv.y ) );

		}

		let cltcProbability = 1.0 - uniformProbability;
		let cltcUv = vec2f(
			( uv.x - uniformProbability ) / max( cltcProbability, 1e-7 ),
			uv.y,
		);
		return eonCltcDirection( wo, roughness, cltcUv );

	}

`,[Nm,Am,tc]),ac=J(`

	fn eonPdf( wo: vec3f, wi: vec3f, roughness: f32 ) -> f32 {

		// The EON proposal is defined over the positive hemisphere.
		if ( wo.z <= 0.0 || wi.z <= 0.0 ) {

			return 0.0;

		}

		let uniformProbability = eonUniformProbability( wo, roughness );
		let cltcProbability = 1.0 - uniformProbability;
		let uniformPdf = 1.0 / ( 2.0 * PI );

		return uniformProbability * uniformPdf +
			cltcProbability * eonCltcPdf( wo, wi, roughness );

	}

`,[b,Mm,tc]);import{wgslTagFn as ke}from"three-mesh-bvh/webgpu";var Em=ke`

	fn velvetD( cosThetaH: f32, roughness: f32 ) -> f32 {

		var alpha = max( roughness, 0.07 );
		alpha = alpha * alpha;

		let invAlpha = 1.0 / alpha;
		let sqrCosThetaH = cosThetaH * cosThetaH;
		let sinThetaH = max( 1.0 - sqrCosThetaH, 0.001 );

		return ( 2.0 + invAlpha ) * pow( sinThetaH, 0.5 * invAlpha ) / ( 2.0 * PI );

	}

`,dr=ke`

	fn velvetParamsInterpolate( i: i32, oneMinusAlphaSquared: f32 ) -> f32 {

		let p0 = array<f32, 5>( 25.3245, 3.32435, 0.16801, - 1.27393, - 4.85967 );
		let p1 = array<f32, 5>( 21.5473, 3.82987, 0.19823, - 1.97760, - 4.32054 );

		return mix( p1[ i ], p0[ i ], oneMinusAlphaSquared );

	}

`,Bs=ke`

	fn velvetL( x: f32, alpha: f32 ) -> f32 {

		let oneMinusAlpha = 1.0 - alpha;
		let oneMinusAlphaSquared = oneMinusAlpha * oneMinusAlpha;

		let a = ${dr}( 0, oneMinusAlphaSquared );
		let b = ${dr}( 1, oneMinusAlphaSquared );
		let c = ${dr}( 2, oneMinusAlphaSquared );
		let d = ${dr}( 3, oneMinusAlphaSquared );
		let e = ${dr}( 4, oneMinusAlphaSquared );

		return a / ( 1.0 + b * pow( abs( x ), c ) ) + d * x + e;

	}

`,ic=ke`

	fn velvetLambda( cosTheta: f32, alpha: f32 ) -> f32 {

		if ( abs( cosTheta ) < 0.5 ) {

			return exp( ${Bs}( cosTheta, alpha ) );

		} else {

			return exp( 2.0 * ${Bs}( 0.5, alpha ) - ${Bs}( 1.0 - cosTheta, alpha ) );

		}

	}

`,Pm=ke`

	fn velvetG( cosThetaO: f32, cosThetaI: f32, roughness: f32 ) -> f32 {

		var alpha = max( roughness, 0.07 );
		alpha = alpha * alpha;

		return 1.0 / ( 1.0 + ${ic}( cosThetaO, alpha ) + ${ic}( cosThetaI, alpha ) );

	}

`,sc=ke`

	fn directionalAlbedoSheen( cosThetaIn: f32, alpha: f32 ) -> f32 {

		let cosTheta = saturate( cosThetaIn );
		let c = 1.0 - cosTheta;
		let c3 = c * c * c;

		return 0.65584461 * c3 + 1.0 / ( 4.16526551 + exp( -7.97291361 * sqrt( alpha ) + 6.33516894 ) );

	}

`,oc=ke`

	fn sheenAlbedoScaling( wo: vec3f, wi: vec3f, surf: ${Q} ) -> f32 {

		var alpha = max( surf.sheenRoughness, 0.07 );
		alpha = alpha * alpha;

		let maxSheenColor = max( max( surf.sheenColor.r, surf.sheenColor.g ), surf.sheenColor.b );

		let eWo = ${sc}( clamp( wo.z, 0.001, 1.0 ), alpha );
		let eWi = ${sc}( clamp( wi.z, 0.001, 1.0 ), alpha );

		return min( 1.0 - maxSheenColor * eWo, 1.0 - maxSheenColor * eWi );

	}

`,nc=ke`

	fn sheenColor( wo: vec3f, wi: vec3f, wh: vec3f, surf: ${Q} ) -> vec3f {

		let cosThetaO = clamp( wo.z, 0.001, 1.0 );
		let cosThetaI = clamp( wi.z, 0.001, 1.0 );
		let cosThetaH = wh.z;

		let D = ${Em}( cosThetaH, surf.sheenRoughness );
		let G = ${Pm}( cosThetaO, cosThetaI, surf.sheenRoughness );

		// See equation (1) in http://www.aconty.com/pdf/s2017_pbs_imageworks_sheen.pdf
		var color = surf.sheenColor;
		color *= D * G / ( 4.0 * abs( cosThetaO * cosThetaI ) );

		return color;

	}

`;import{Storage3DTexture as Lm,RGBAFormat as km,LinearFilter as lc,HalfFloatType as Bm,MathUtils as cc}from"three/webgpu";import{storageTexture3D as Om,globalId as Hm,uniform as ri,texture3D as zm,sampler as Vm}from"three/tsl";import{wgslTagFn as ai,proxyFn as Os}from"three-mesh-bvh/webgpu";var ii=32,si=16,oi=class extends Lm{constructor(){super(ii,ii,31),this.type=Bm,this.format=km,this.minFilter=lc,this.magFilter=lc,this.dielectricLayerCount=10,this.transmissiveLayerCount=10,this.minIoR=1,this.maxIoR=2.5,this.sampleConductorFn=Os("_sampleConductorFn",this),this.sampleDielectricFn=Os("_sampleDielectricFn",this),this.sampleTransmissiveFn=Os("_sampleTransmissiveFn",this)}generate(e){let{dielectricLayerCount:t,transmissiveLayerCount:r,minIoR:a,maxIoR:i}=this,o={outputTarget:Om(this).toWriteOnly(),globalId:Hm,eta:ri(1),layer:ri(0,"uint"),includeFresnel:ri(0),includeRefraction:ri(0)},n=[ii/si,ii/si,1],s=new v(pn(o.outputTarget)(o),{workgroupSize:[si,si,1]});o.layer.value=0,o.eta.value=1,o.includeFresnel.value=0,o.includeRefraction.value=0,e.compute(s.kernel,n);for(let g=0;g<t;g++)o.layer.value++,o.eta.value=1/cc.mapLinear(g,0,t-1,a,i),o.includeFresnel.value=1,e.compute(s.kernel,n);o.includeFresnel.value=1,o.includeRefraction.value=1;for(let g=0;g<r;g++){let p=cc.mapLinear(g,0,r-1,a,i);o.layer.value=1+t+g,o.eta.value=1/p,e.compute(s.kernel,n),o.layer.value=1+t+r+g,o.eta.value=p,e.compute(s.kernel,n)}s.dispose();let u=ai`
			fn mapLinearClamped( v: f32, a0: f32, a1: f32, b0: f32, b1: f32 ) -> f32 {

				let mapped = saturate( ( v - a0 ) / ( a1 - a0 ) );
				return mix( b0, b1, mapped );

			}
		`,c=zm(this).setName("turquinTexture"),d=Vm(this).setName("turquinSampler"),h=1/(1+t+2*r);this._sampleConductorFn=ai`
			fn sampleConductor( cosTheta0: f32, roughness: f32 ) -> f32 {

				let layer = 0.5;
				let uvw = vec3f( cosTheta0, roughness, layer * ${h} );
				return textureSampleLevel( ${c}, ${d}, uvw, 0 ).r;

			}
		`,this._sampleDielectricFn=ai`
			fn sampleDielectric( cosTheta0: f32, roughness: f32, ior: f32 ) -> f32 {

				let blockStart = 1.0;
				let layer = ${u}(
					ior,
					f32( ${a} ), f32( ${i} ),
					0.5, f32( ${t} ) - 0.5,
				) + blockStart;

				let uvw = vec3f( cosTheta0, roughness, layer * ${h} );
				return textureSampleLevel( ${c}, ${d}, uvw, 0 ).r;

			}
		`;let f=1+t,m=1+t+r;this._sampleTransmissiveFn=ai`
			fn sampleTransmissive( cosTheta0: f32, roughness: f32, ior: f32, entering: bool ) -> f32 {

				let blockStart = select(
					f32( ${m} ),
					f32( ${f} ),
					entering
				);
				let layer = ${u}(
					ior,
					f32( ${a} ), f32( ${i} ),
					0.5, f32( ${r} ) - 0.5,
				) + blockStart;

				let uvw = vec3f( cosTheta0, roughness, layer * ${h} );
				return textureSampleLevel( ${c}, ${d}, uvw, 0 ).r;

			}
		`}};import{uniform as Mp}from"three/tsl";import{wgslTagFn as gc,wgslTagCode as ni,contextProxy as li}from"three-mesh-bvh/webgpu";import{BufferAttribute as Wm,BufferGeometry as Gm,Node as qm,PerspectiveCamera as jm,WGSLNodeBuilder as Km}from"three/webgpu";import{overrideNodes as Qm,expression as Fe,convert as Xm,float as Ym,mat3 as Zm,vec3 as Jm,vec4 as ep,frontFacing as tp,positionViewDirection as rp,normalFlat as ap,modelWorldMatrix as ip,modelWorldMatrixInverse as sp,modelNormalMatrix as op,modelPosition as np,modelScale as lp,modelDirection as cp,modelViewPosition as up,cameraViewMatrix as dp,cameraWorldMatrix as hp,cameraNormalMatrix as fp,cameraPosition as mp,cameraProjectionMatrix as pp,cameraProjectionMatrixInverse as gp,cameraNear as xp,cameraFar as vp}from"three/tsl";import{wgslTagFn as Be,wgslTagCode as yp,contextProxy as Us,contextProxyFn as Ws}from"three-mesh-bvh/webgpu";import{VaryingNode as Um}from"three/webgpu";Um.prototype.setup=function(l){let e=l.shaderStage==="compute"&&l.renderer.backend.isWebGLBackend!==!0;if(e||l.context.inlineVaryings===!0&&l.shaderStage==="fragment"){let t=this.node;for(;t.isSubBuildNode===!0;)t=t.node;if((e||t.isIndexNode!==!0)&&(t.isAttributeNode!==!0||t.getContextAttribute(l)))return this.node}this.setupVarying(l),l.flowNodeFromShaderStage("vertex",this.node)};var uc=Us("bvhData.structs.attributes"),dc=Us("shadingModel.structs.surfaceRecord"),bp=Us("bvhData.storage.objects"),Hs=Ws("bvhData.fns.getVertex"),Mt=Ws("bvhData.fns.getUvFromChannel"),Sp=Ws("bvhData.fns.getColor"),ge=yp`
	var<private> graphHit: ${R};
	var<private> graphVertexData: ${uc};
	var<private> graphMatrixWorld: mat4x4f;
	var<private> graphMatrixWorldInverse: mat4x4f;
	var<private> graphAttributesOffset: u32;
	var<private> graphView: vec3f;
	var<private> graphSurf: ${dc};
	var<private> graphDiscarded: bool;
`,hc=Be`
	fn setMaterialGraphHit( hit: ${R}, vertexData: ${uc}, view: vec3f, surf: ${dc} ) -> void {

		${[ge]}
		let objectInfo = &${bp}[ hit.objectIndex ];
		graphHit = hit;
		graphVertexData = vertexData;
		graphMatrixWorld = objectInfo.matrixWorld;
		graphMatrixWorldInverse = objectInfo.inverseMatrixWorld;
		graphAttributesOffset = objectInfo.attributesOffset;
		graphView = view;
		graphSurf = surf;
		graphDiscarded = false;

	}
`,Gs=l=>l.replace(/\bsurf\b/g,"graphSurf"),Tp=Be`
	fn getGraphPosition() -> vec3f {

		${[ge]}
		return ( graphMatrixWorldInverse * vec4f( graphVertexData.position.xyz, 1.0 ) ).xyz;

	}
`,fc=Be`
	fn getGraphNormal() -> vec3f {

		${[ge]}
		return normalize( ( transpose( graphMatrixWorld ) * vec4f( graphVertexData.normal.xyz, 0.0 ) ).xyz );

	}
`,wp=Be`
	fn getGraphUv() -> vec2f {

		${[ge]}
		return ${Mt}( graphVertexData, 0 );

	}
`,Ip=Be`
	fn getGraphUv1() -> vec2f {

		${[ge]}
		return ${Mt}( graphVertexData, 1 << 22 );

	}
`,$p=Be`
	fn getGraphColor() -> vec4f {

		${[ge]}
		return ${Sp}( graphVertexData );

	}
`,Dp=Be`
	fn getGraphTangent() -> vec4f {

		${[ge]}
		let normal = ${fc}();
		let vertexTangent = vec4f( ( graphMatrixWorldInverse * vec4f( graphVertexData.tangent.xyz, 0.0 ) ).xyz, graphVertexData.tangent.w );
		if ( length( vertexTangent.xyz ) > 0.0 && vertexTangent.w != 0.0 ) {

			return vertexTangent;

		}

		let indices = graphHit.indices;
		let v0 = ${Hs}( indices.x, graphAttributesOffset );
		let v1 = ${Hs}( indices.y, graphAttributesOffset );
		let v2 = ${Hs}( indices.z, graphAttributesOffset );
		let edge1 = v1.position.xyz - v0.position.xyz;
		let edge2 = v2.position.xyz - v0.position.xyz;
		let uvEdge1 = ${Mt}( v1, 0 ) - ${Mt}( v0, 0 );
		let uvEdge2 = ${Mt}( v2, 0 ) - ${Mt}( v0, 0 );
		let uvDet = uvEdge1.x * uvEdge2.y - uvEdge2.x * uvEdge1.y;
		let du = ( edge1 * uvEdge2.y - edge2 * uvEdge1.y ) / select( 1.0, uvDet, uvDet != 0.0 );
		let dv = ( edge2 * uvEdge1.x - edge1 * uvEdge2.x ) / select( 1.0, uvDet, uvDet != 0.0 );
		let tangent = du - normal * dot( normal, du );
		if ( uvDet == 0.0 || length( tangent ) == 0.0 ) {

			return vec4f( ${We}( normal )[ 0 ], 1.0 );

		}

		return vec4f( normalize( tangent ), select( - 1.0, 1.0, dot( cross( normal, tangent ), dv ) >= 0.0 ) );

	}
`;function mc(l,e,t,r,a){return Be`
		fn ${l}() -> ${i=>i.getType(r)} {

			${[ge]}
			${new zs(e,t,r,a)}

		}
	`}function hr(l){return!!(l&&l.isTexture)&&!l.isCubeTexture&&!l.isData3DTexture&&!l.isDataArrayTexture&&!l.isArrayTexture&&!l.isDepthTexture&&!l.isStorageTexture}var zs=class extends qm{constructor(e,t,r,a){super(),this.material=e,this.graphType=r,this.materialGraphs=a,this._graphNode=t}build(e){return new Vs(e,this.material,this.materialGraphs).buildGraph(this._graphNode,this.graphType)}},Vs=class extends Km{constructor(e,t,r){super(e.object,e.renderer),this.kernelBuilder=e,this.material=t,this.materialGraphs=r,this.camera=new jm,this.geometry=new Gm,Object.entries({position:3,normal:3,tangent:4,uv:2,uv1:2,color:4}).forEach(([a,i])=>{this.geometry.setAttribute(a,new Wm(new Float32Array(i),i))}),this.setShaderStage("compute")}getUniformFromNode(e,t,r,a=null){let{kernelBuilder:i}=this,{textureAtlas:o}=i.getContext().shadingModel,n=e.value===o.texture||e.value===o.textureInfo;return e.isTextureNode&&!n&&hr(e.value)?super.getUniformFromNode(e,t,r,a):i.getUniformFromNode(e,t,i.shaderStage,a)}generateTexture(e,t,r,...a){if(!hr(e))return super.generateTexture(e,t,r,...a);let{shadingModel:i}=this.kernelBuilder.getContext(),o=this.materialGraphs.getDescriptorUniform(e);return i.fns.sampleTexel(Fe(r,"vec2"),o,Ym(0)).build(this,"vec4")}generateTextureLevel(e,t,r,...a){return hr(e)?this.generateTexture(e,t,r):super.generateTextureLevel(e,t,r,...a)}generateTextureBias(e,t,r,...a){return hr(e)?this.generateTexture(e,t,r):super.generateTextureBias(e,t,r,...a)}generateTextureGrad(e,t,r,...a){return hr(e)?this.generateTexture(e,t,r):super.generateTextureGrad(e,t,r,...a)}getCodeFromNode(e,t){let{kernelBuilder:r}=this;return r.getCodeFromNode(e,t,r.shaderStage)}getStructTypeFromNode(e,t,r=null){let{kernelBuilder:a}=this;return a.getStructTypeFromNode(e,t,r,a.shaderStage)}getNodeFromHash(e){return this.kernelBuilder.getNodeFromHash(e)??super.getNodeFromHash(e)}addLineFlowCode(e,t){return super.addLineFlowCode(e==="discard"?"graphDiscarded = true":e,t)}buildGraph(e,t){let{kernelBuilder:r,material:a}=this,{camera:i,shadingModel:o}=r.getContext(),n={position:Tp().toVar(),normal:fc().toVar(),tangent:Dp().toVar(),uv:wp(),uv1:Ip(),color:$p()},s=Fe("graphMatrixWorld","mat4"),u=Fe("graphMatrixWorldInverse","mat4"),{viewMatrix:c}=i,d=s.element(3).xyz,h=[...o.materialGraphProperties.map(({node:g,type:p,read:y})=>[g,Fe(Gs(y),p)]),[dp,c],[hp,i.worldMatrix],[fp,i.normalMatrix],[mp,i.position],[pp,i.projectionMatrix],[gp,i.projectionMatrixInverse],[xp,i.near],[vp,i.far],[ip,s],[sp,u],[op,Zm(u).transpose()],[np,d],[lp,Jm(s.element(0).xyz.length(),s.element(1).xyz.length(),s.element(2).xyz.length())],[cp,s.element(2).xyz.normalize()],[up,c.mul(ep(d,1)).xyz],[tp,Fe("graphHit.side == 1.0","bool")],[ap,Fe("graphHit.normal","vec3").transformDirection(c)],[rp,Fe("graphView","vec3").transformDirection(c)]];this.context={...r.getContext(),getAttribute:g=>n[g]??null,setupNormal:()=>Fe("graphSurf.normal","vec3").transformDirection(c),setupClearcoatNormal:()=>Fe("graphSurf.clearcoatNormal","vec3").transformDirection(c),setupPositionView:()=>a.setupPositionView(this)};let f=Qm(h,Xm(e,t)),m=this.flowStagesNode(f,t);return this.nodes.forEach(g=>r.addNode(g)),this.sequentialNodes.forEach(g=>r.addSequentialNode(g)),`${m.vars}
${m.code}
	return ${m.result};`}};var _p=li("bvhData.structs.attributes"),Rp=li("shadingModel.structs.surfaceRecord"),Cp=li("bvhData.storage.objects"),Fp=li("shadingModel.storage.materials");function xc(l,e){let t=l.map(({material:r,outputs:a},i)=>{let o=a.map(({field:n,type:s,node:u,transform:c,write:d})=>{let h=c?c(u):u,f=mc(`materialGraph${i}_${n}`,r,h,s,e);return d?ni`{ let value = ${f}(); ${Gs(d)} }`:ni`graphSurf.${n} = ${f}();`});return ni`
			case ${i}: {

				${pc(o)}

			}
		`});return gc`
		fn evaluateMaterialGraph(
			hit: ${R},
			vertexData: ${_p},
			view: vec3f,
			surf: ptr<function, ${Rp}>,
			discarded: ptr<function, bool>,
		) -> void {

			${[ge]}
			${hc}( hit, vertexData, view, *surf );

			let materialIndex = ${Cp}[ hit.objectIndex ].materialIndex;
			switch ( ${Fp}[ materialIndex ].graphIndex ) {

				${pc(t)}
				default: {}

			}

			*surf = graphSurf;
			*discarded = graphDiscarded;

		}
	`}function vc(l){let e=[];l.forEach(({outputs:r},a)=>{r.some(({field:i})=>i==="emission")&&e.push(a)});let t=e.length===0?"":`
		case ${e.join(", ")}: {

			return true;

		}
	`;return gc`
		fn hasEmissionGraph( graphIndex: i32 ) -> bool {

			switch ( graphIndex ) {

				${t}
				default: {

					return false;

				}

			}

		}
	`}function pc(l){return ni(["",...l.map(()=>`
`)],...l)}var ci=class{constructor(){this.graphs=[],this.graphIndices=new Map,this.descriptorUniforms=new Map,this.evaluateFn=null,this.hasEmissionFn=null}update(e,t){let r=[];this.graphIndices.clear(),e.forEach(i=>{if(!i.isNodeMaterial)return;let o=t.filter(({property:n})=>i[n]).map(({property:n,...s})=>({...s,node:i[n]}));o.length>0&&(this.graphIndices.set(i,r.length),r.push({material:i,outputs:o}))});let a=this.evaluateFn===null||!Np(r,this.graphs);return this.graphs=r,a&&(this.evaluateFn=xc(r,this),this.hasEmissionFn=vc(r),this.descriptorUniforms.clear()),a}getGraphIndex(e){return this.graphIndices.get(e)??-1}getDescriptorUniform(e){let{descriptorUniforms:t}=this;return t.has(e)||t.set(e,Mp(0,"int")),t.get(e)}};function Np(l,e){if(l.length!==e.length)return!1;for(let t=0;t<l.length;t++){let r=l[t],a=e[t];if(r.material!==a.material||r.outputs.length!==a.outputs.length)return!1;for(let i=0;i<r.outputs.length;i++){let o=r.outputs[i],n=a.outputs[i];if(o.node!==n.node||o.field!==n.field||o.type!==n.type)return!1}}return!0}var ig=new Tc,yc=new Tc,bc=wc(1.5),Sc=wc(1e6),ui=class extends ti{constructor(e={}){super();let{specularBrdf:t=Ki,specularBtdf:r=Qi,diffuseBrdf:a=Zl,fresnelMix:i=dn,conductorFresnel:o=fn,fresnelCoat:n=mn,iridescentFresnel:s=Xi}=e;this.turquinTexture=new oi,this.specularBrdf=t,this.specularBtdf=r,this.diffuseBrdf=a,this.fresnelMix=i,this.conductorFresnel=o,this.fresnelCoat=n,this.iridescentFresnel=s,this.transmissionFresnel=hn(s),this.materialGraphs=new ci;let u=h=>kp(h).transformDirection(Bp);this.materialGraphOutputs=[{property:"normalNode",field:"normal",type:"vec3",transform:u},{property:"clearcoatNormalNode",field:"clearcoatNormal",type:"vec3",transform:u},{property:"opacityNode",field:"opacity",type:"float"},{property:"colorNode",field:"color",type:"vec4",write:"surf.color = value.rgb; surf.opacity *= value.a;"},{property:"metalnessNode",field:"metalness",type:"float"},{property:"roughnessNode",field:"roughness",type:"float"},{property:"iorNode",field:"ior",type:"float"},{property:"specularColorNode",field:"specularColor",type:"vec3"},{property:"specularIntensityNode",field:"specularIntensity",type:"float"},{property:"diffuseRoughnessNode",field:"diffuseRoughness",type:"float"},{property:"clearcoatNode",field:"clearcoat",type:"float"},{property:"clearcoatRoughnessNode",field:"clearcoatRoughness",type:"float"},{property:"sheenNode",field:"sheenColor",type:"vec3",write:"surf.sheenColor = value; surf.sheen = 1.0;"},{property:"sheenRoughnessNode",field:"sheenRoughness",type:"float"},{property:"iridescenceNode",field:"iridescence",type:"float"},{property:"iridescenceIORNode",field:"iridescenceIor",type:"float"},{property:"iridescenceThicknessNode",field:"iridescenceThickness",type:"float"},{property:"anisotropyNode",field:"anisotropyVector",type:"vec2"},{property:"transmissionNode",field:"transmission",type:"float"},{property:"dispersionNode",field:"dispersion",type:"float"},{property:"emissiveNode",field:"emission",type:"vec3"}];let c="( ( surf.ior - 1.0 ) / ( surf.ior + 1.0 ) )",d=`min( ${c} * ${c} * surf.specularColor, vec3f( 1.0 ) ) * surf.specularIntensity`;this.materialGraphProperties=[{node:Op,type:"vec4",read:"vec4f( surf.color, surf.opacity )"},{node:Hp,type:"vec3",read:"surf.color * ( 1.0 - surf.metalness )"},{node:zp,type:"float",read:"surf.metalness"},{node:Vp,type:"float",read:"clamp( surf.roughness, 0.045, 1.0 )"},{node:Up,type:"float",read:"surf.ior"},{node:Wp,type:"vec3",read:d},{node:Gp,type:"vec3",read:`mix( ${d}, surf.color, surf.metalness )`},{node:qp,type:"float",read:"mix( surf.specularIntensity, 1.0, surf.metalness )"},{node:jp,type:"float",read:"saturate( surf.diffuseRoughness )"},{node:Kp,type:"float",read:"surf.clearcoat"},{node:Qp,type:"float",read:"clamp( surf.clearcoatRoughness, 0.045, 1.0 )"},{node:Xp,type:"vec3",read:"surf.sheenColor * surf.sheen"},{node:Yp,type:"float",read:"surf.sheenRoughness"},{node:Zp,type:"float",read:"surf.iridescence"},{node:Jp,type:"float",read:"surf.iridescenceIor"},{node:eg,type:"float",read:"surf.iridescenceThickness"},{node:tg,type:"float",read:"surf.transmission"},{node:rg,type:"float",read:"surf.dispersion"},{node:ag,type:"vec3",read:"surf.emission"}]}init(e){this.turquinTexture.generate(e)}dispose(){super.dispose(),this.turquinTexture.dispose()}updateFunctions(){super.updateFunctions();let{structs:e,fns:t}=this;e.material=oo,e.surfaceRecord=Q,t.getSurfaceRecord=an({materialStruct:e.material,surfaceRecordStruct:e.surfaceRecord,attributesStruct:qs("bvhData.structs.attributes"),getVertex:js("bvhData.fns.getVertex"),objectsStorage:qs("bvhData.storage.objects"),sampleTexel:t.sampleTexel,getTextureSize:t.getTextureSize,getUvFromChannel:js("bvhData.fns.getUvFromChannel"),getColor:js("bvhData.fns.getColor")});let r=e.surfaceRecord,a=fr`

			// The material is organized as one scoped block per lobe in cascade order - clearcoat,
			// sheen, transmission, specular, diffuse - each accumulating into a shared result and
			// guarding its own hemisphere.
			// TODO: energy only cascades downward through front faces, so the layers are always traversed
			// outside-in and cannot reflect energy back into the glass from below.
			fn bsdfEval( ctx: ${wi}, surf: ${r} ) -> vec3f {

				let NdotV = ctx.V.z;
				let NdotL = ctx.L.z;

				// Each lobe contributes into "result" within its own scope, evaluated in cascade.
				// "attenuation" carries the fraction of energy each layer passes through to
				// the layers beneath it. Every lobe guards its own hemisphere.
				var result = vec3f( 0.0 );
				var attenuation = vec3f( 1.0 );

				${x("CLEARCOAT")`
					// clearcoat
					if ( NdotL > 0.0 && surf.clearcoat > 0.0 ) {

						// the clearcoat evaluates in its own frame
						let toClearcoatMat = surf.clearcoatInvBasis * surf.normalBasis;
						let Vc = normalize( toClearcoatMat * ctx.V );
						let Lc = normalize( toClearcoatMat * ctx.L );
						let Hc = normalize( toClearcoatMat * ctx.H );
						let NdotVc = Vc.z;

						let clearcoatAlpha = surf.clearcoatRoughness * surf.clearcoatRoughness;

						// reuse the same pattern for energy conservation used in the dielectric layer
						let clearcoatEnergySS = max( ${this.turquinTexture.sampleConductorFn}( NdotVc, surf.clearcoatRoughness ), 1e-5 );
						let clearcoatBoost = 1.0 + ${q}( 1.5 ) * ( 1.0 - clearcoatEnergySS ) / clearcoatEnergySS;

						let clearcoatSpecular = ${this.specularBrdf}( Vc, Lc, Hc, vec2( clearcoatAlpha ) ) * clearcoatBoost;
						let clearcoatFresnel = ${ue}( abs( dot( Vc, Hc ) ), ${q}( 1.5 ) );

						// retrieve specular energy reflected by this layer
						let clearcoatFresnelEnergySS = ${this.turquinTexture.sampleDielectricFn}( NdotVc, surf.clearcoatRoughness, 1.5 ) * clearcoatBoost;

						result += surf.clearcoat * clearcoatFresnel * clearcoatSpecular;
						attenuation *= 1.0 - surf.clearcoat * clearcoatFresnelEnergySS;

					}
				`}

				${x("SHEEN")`
					// sheen
					if ( NdotL > 0.0 && surf.sheen > 0.0 ) {

						result += attenuation * surf.sheen * ${nc}( ctx.V, ctx.L, ctx.H, surf );
						attenuation *= mix( 1.0, ${oc}( ctx.V, ctx.L, surf ), surf.sheen );

					}
				`}

				${x("TRANSMISSION")`
					// transmission
					// handles specular reflection and transmission
					if ( surf.transmission > 0.0 ) {

						let matchedIor = ${gt}( surf.eta );

						// anisotropic roughness along tangent, bitangent
						let alphaB = surf.roughness * surf.roughness;
						let alphaT = mix( alphaB, 1.0, surf.anisotropy * surf.anisotropy );
						let alpha = vec2( alphaT, alphaB );

						// multiscatter compensation, looked up at the RMS alpha as in the specular lobe below
						let compensationRoughness = sqrt( sqrt( 0.5 * dot( alpha, alpha ) ) );
						var glassBoost = 0.0;
						if ( matchedIor ) {

							glassBoost = 1.0;

						} else if ( surf.thinWall ) {

							// thin wall halves are reflection-shaped so each is compensated with the conductor albedo at its own roughness.
							glassBoost = 1.0 / max( ${this.turquinTexture.sampleConductorFn}( NdotV, compensationRoughness ), 1e-5 );

						} else {

							// volumetric bsdf is scaled by its total reflected + refracted energy
							glassBoost = 1.0 / max( ${this.turquinTexture.sampleTransmissiveFn}( NdotV, compensationRoughness, surf.ior, surf.frontFace ), 1e-5 );

						}

						let fresnelCosine = select( ctx.VdotH, NdotV, surf.thinWall );
						let fresnel = ${this.transmissionFresnel}( fresnelCosine, surf );

						if ( NdotL < 0.0 ) {

							var refraction = vec3f( 0.0 );
							if ( surf.thinWall && ! matchedIor ) {

								// evaluate the flipped reflection, compensated at the remapped roughness
								let wiMirror = vec3f( ctx.L.xy, - ctx.L.z );
								let thinWallAlpha = vec2f( ${aa}( alphaB, surf.ior ) );
								let thinWallEnergySS = max( ${this.turquinTexture.sampleConductorFn}( NdotV, sqrt( thinWallAlpha.x ) ), 1e-5 );
								refraction = fresnel.transmittance * ${this.specularBrdf}( ctx.V, wiMirror, ctx.H, thinWallAlpha ) / thinWallEnergySS;

							} else if ( ! matchedIor ) {

								// The default BTDF contains the plain dielectric Fresnel complement. Replace it
								// with the colored thin-film-aware coefficient shared by sampling and the PDF.
								let dielectricTransmittance = 1.0 - ${Ge}( abs( ctx.VdotH ), surf.eta );
								if ( dielectricTransmittance > EPSILON ) {

									refraction = ${this.specularBtdf}( ctx.V, ctx.L, ctx.H, alpha, surf.eta ) *
										fresnel.transmittance / dielectricTransmittance * glassBoost;

								}

							}

							// the refracted half is not attenuated by the layers above. A volume is entered and exited,
							// so each crossing takes the square root of the color, as in Cycles
							let transmissionTint = select( sqrt( surf.color ), surf.color, surf.thinWall );
							result += ( 1.0 - surf.metalness ) * surf.transmission * refraction * transmissionTint;

						} else {

							// the raw single scatter lobe scaled by the glass compensation boost rather
							// than the opaque dielectric boost
							let specular = ${this.specularBrdf}( ctx.V, ctx.L, ctx.H, alpha );
							let dielectricSpecular = specular * glassBoost;

							let reflection = dielectricSpecular * fresnel.reflectance;

							result += attenuation * ( 1.0 - surf.metalness ) * surf.transmission * reflection;

						}

					}
				`}

				// specular
				// metallic + dielectric + iridescence
				if ( NdotL > 0.0 ) {

					// anisotropic roughness along tangent, bitangent
					let alphaB = surf.roughness * surf.roughness;
					let alphaT = mix( alphaB, 1.0, surf.anisotropy * surf.anisotropy );
					let alpha = vec2( alphaT, alphaB );

					// Sample the single scatter energy for specular. Anisotropic lobes are looked up at the root mean square
					// of their projected alpha over the view azimuth, which is the base roughness when isotropic
					let compensationRoughness = sqrt( sqrt( 0.5 * dot( alpha, alpha ) ) );
					let energySS = max( ${this.turquinTexture.sampleConductorFn}( NdotV, compensationRoughness ), 1e-5 );
					let specular = ${this.specularBrdf}( ctx.V, ctx.L, ctx.H, alpha );

					// metallic with the multiscatter comp
					let metallicBoost = 1.0 + surf.color * ( 1.0 - energySS ) / energySS;
					let metallicSpecular = specular * metallicBoost;
					var metallicReflectance = ${this.conductorFresnel}( ctx.VdotH, surf.color, vec3f( 1.0 ) );

					// dielectric with the multiscatter comp
					let dielectricBoost = 1.0 + surf.f0 * ( 1.0 - energySS ) / energySS;
					let dielectricSpecular = specular * dielectricBoost;

					// KHR_materials_specular: fold the specular color and intensity into the dielectric f0.
					// Schlick is used on both hit sides, matching Cycles - the opaque specular carries no
					// TIR so the energy removed from the base always matches the energy paid back
					let dielectricF0 = min( surf.f0 * surf.specularColor, vec3f( 1.0 ) );
					let dielectricFr = ${nt}( ctx.VdotH, dielectricF0, vec3f( 1.0 ) );
					var dielectricReflectance = surf.specularIntensity * dielectricFr;

					// iridescence
					var filmFresnelMax = 0.0;
					${x("IRIDESCENCE")`
						if ( surf.iridescence > 0.0 ) {

							// the media on either side of the film - air outside and the volume interior
							// as the base on front faces, swapped on back faces so TIR can take effect
							let outsideIor = select( surf.ior, 1.0, surf.frontFace );
							let filmBaseIor = select( 1.0, surf.ior, surf.frontFace );

							let metallicFilmFresnel = ${this.iridescentFresnel}( ctx.VdotH, surf.color, surf.iridescenceIor, outsideIor, surf.iridescenceThickness );
							metallicReflectance = mix( metallicReflectance, metallicFilmFresnel, surf.iridescence );

							let dielectricFilmFresnel = ${this.iridescentFresnel}( ctx.VdotH, vec3f( ${q}( filmBaseIor ) ), surf.iridescenceIor, outsideIor, surf.iridescenceThickness );
							dielectricReflectance = mix( dielectricReflectance, dielectricFilmFresnel, surf.iridescence );
							filmFresnelMax = max( max( dielectricFilmFresnel.r, dielectricFilmFresnel.g ), dielectricFilmFresnel.b );

						}
					`}

					let metallic = metallicSpecular * metallicReflectance;
					let dielectric = dielectricSpecular * dielectricReflectance;

					// The energy the specular interface takes from the layers below, at the lobe's specular color
					// and intensity. The table holds the albedo at the ior's f0, and the Schlick albedo is linear
					// in f0, so the tinted albedo slides from it toward the conductor albedo at f0 = 1
					let iorEnergySS = ${this.turquinTexture.sampleDielectricFn}( NdotV, compensationRoughness, surf.ior );
					let tintedEnergySS = iorEnergySS + ( dielectricF0 - surf.f0 ) * ( energySS - iorEnergySS ) / ( 1.0 - surf.f0 );
					let fresnelEnergySS = surf.specularIntensity * tintedEnergySS * dielectricBoost;

					result += attenuation * mix( ( 1.0 - surf.transmission ) * dielectric, metallic, surf.metalness );
					attenuation *= ( 1.0 - surf.metalness ) * mix( 1.0 - fresnelEnergySS, vec3f( 1.0 - filmFresnelMax ), surf.iridescence );

				}

				// diffuse
				if ( NdotL > 0.0 ) {

					// the dielectric base mixes diffuse with transmission - the transmissive half
					// is carried by the glass lobe above
					let diffuseVdotH = sqrt( saturate( 0.5 * ( 1.0 + dot( ctx.V, ctx.L ) ) ) );
					let reflection = ${this.diffuseBrdf}( NdotV, NdotL, diffuseVdotH, surf );
					let diffuse = ( 1.0 - surf.transmission ) * reflection;

					result += attenuation * diffuse;

				}

				return result;

			}

		`;t.bsdfSample=fr`

			fn bsdfSample( hit: ${R}, surf: ${r}, worldWo: vec3f ) -> ${_} {

				var result: ${_};
				result.color = vec3f( 0.0 );
				result.isTransmissive = false;
				result.direction = vec3f( 0.0 );
				result.pdf = 0.0;

				let wo = normalize( surf.normalInvBasis * worldWo );

				// the view direction in the clearcoat's frame, or the base frame's without clearcoat
				var woClearcoat = wo;
				${x("CLEARCOAT")`
					woClearcoat = normalize( surf.clearcoatInvBasis * worldWo );
				`}

				// TODO: mirror bsdfEval's layer structure - the glass layer should own both its
				// reflection and refraction halves
				// lobe selection weights and cumulative bounds in cascade order:
				// clearcoat, specular, transmission, diffuse
				let weights = ${Bi}( wo, wo, woClearcoat, vec3( 0, 0, 1 ), ${bc}, surf );
				let cdfClearcoat = weights.clearcoat;
				let cdfSpecular = cdfClearcoat + weights.specular;
				let cdfTransmission = cdfSpecular + weights.transmission;
				let cdfTotal = cdfTransmission + weights.diffuse;

				// random samples for lobes
				let lobeSample = ${te}( ${$o} ) * cdfTotal;
				let directionUV = ${C}( ${Cr} );

				// output
				var wi: vec3f;
				var wh: vec3f;

				// TODO: see if we can clean up these flags so they're not necessary
				var isTransmissionLobe = false;
				var isDead = false;
				${x("TRANSMISSION")`
					var isDeltaTransmission = false;
					var deltaTransmittance = vec3f( 1.0 );
					var deltaProbability = 1.0;
				`}

				// without clearcoat the lobe chain starts at the specular lobe, so the gated "else" chains onto its "if"
				${x("CLEARCOAT")`
					if ( lobeSample <= cdfClearcoat ) {

						// clearcoat
						let clearcoatAlpha = surf.clearcoatRoughness * surf.clearcoatRoughness;
						let whCoat = ${Ke}( woClearcoat, vec2( clearcoatAlpha ), directionUV );
						let wiCoat = - normalize( reflect( woClearcoat, whCoat ) );

						wi = normalize( surf.normalInvBasis * surf.clearcoatBasis * wiCoat );
						wh = normalize( surf.normalInvBasis * surf.clearcoatBasis * whCoat );

						// reflected rays must leave above the geometry surface - flip rays that land
						// below it due to the shading normal. Rays below the shading hemisphere are
						// left as is since their loss is refunded by the energy compensation tables
						let faceNormal = normalize( surf.normalInvBasis * surf.faceNormal );
						let geomDotDir = dot( wi, faceNormal );
						if ( wi.z > 0.0 && geomDotDir < 0.0 ) {

							wi = normalize( wi - 2.0 * geomDotDir * faceNormal );

						}

					} else
				`} if ( lobeSample <= cdfSpecular ) {

					// specular
					// anisotropic roughness along tangent, bitangent
					let alphaB = surf.roughness * surf.roughness;
					let alphaT = mix( alphaB, 1.0, surf.anisotropy * surf.anisotropy );
					let alpha = vec2( alphaT, alphaB );

					wh = ${Ke}( wo, alpha, directionUV );
					wi = - normalize( reflect( wo, wh ) );

					// reflected rays must leave above the geometry surface - flip rays that land
					// below it due to the shading normal. Rays below the shading hemisphere are
					// left as is since their loss is refunded by the energy compensation tables
					let faceNormal = normalize( surf.normalInvBasis * surf.faceNormal );
					let geomDotDir = dot( wi, faceNormal );
					if ( wi.z > 0.0 && geomDotDir < 0.0 ) {

						wi = normalize( wi - 2.0 * geomDotDir * faceNormal );

					}

				} else
				// without transmission the specular "else" chains onto the diffuse "if"
				${x("TRANSMISSION")`
					if ( lobeSample <= cdfTransmission ) {

						// transmission
						isTransmissionLobe = true;

						// anisotropic roughness along tangent, bitangent
						let alphaB = surf.roughness * surf.roughness;
						let alphaT = mix( alphaB, 1.0, surf.anisotropy * surf.anisotropy );
						let alpha = vec2( alphaT, alphaB );

						// sample the half vector first and select reflection or refraction by the
						// facet fresnel, matching Cycles - total internal reflection drives the
						// fresnel to 1 so TIR facets always reflect with a matching pdf
						wh = ${Ke}( wo, alpha, directionUV );

						let fresnelCosine = select( dot( wo, wh ), wo.z, surf.thinWall );
						let fresnel = ${this.transmissionFresnel}( fresnelCosine, surf );

						let fresnelSample = ( lobeSample - cdfSpecular ) / ( cdfTransmission - cdfSpecular );
						let doReflect = fresnelSample < fresnel.reflectProbability;
						if ( doReflect ) {

							wi = - normalize( reflect( wo, wh ) );

						} else if ( ${gt}( surf.eta ) ) {

							// With no IOR boundary, rough transmission collapses to straight-through
							// delta transmission independent of the sampled microfacet.
							wi = - wo;
							wh = vec3f( 0.0, 0.0, 1.0 );
							isDeltaTransmission = true;
							deltaTransmittance = fresnel.transmittance;
							deltaProbability = 1.0 - fresnel.reflectProbability;

						} else if ( surf.thinWall ) {

							// model the double refraction as a single reflection flipped through the
							// surface at the remapped thin wall roughness
							let thinWallAlpha = vec2f( ${aa}( alphaB, surf.ior ) );
							wh = ${Ke}( wo, thinWallAlpha, directionUV );
							wi = - normalize( reflect( wo, wh ) );
							wi = vec3f( wi.xy, - wi.z );

						} else {

							wi = refract( - wo, wh, surf.eta );

							// "refract" returns zero on total internal reflection, so reflect instead and let "isDead" drop it
							if ( dot( wi, wi ) == 0.0 ) {

								wi = - normalize( reflect( wo, wh ) );

							}

						}

						// the facet choice must agree with the resulting hemisphere - reflection above,
						// transmission below. Mismatched samples are dropped since their loss is
						// refunded by the energy compensation tables
						isDead = doReflect != ( wi.z > 0.0 );

					} else
				`} if ( lobeSample <= cdfTotal ) {

					// diffuse
					// all diffuse BRDF variants share the EON sampling proposal
					wi = ${rc}( wo, surf.diffuseRoughness, directionUV );
					wh = normalize( wi + wo );

					// reflected rays must leave above the geometry surface - flip rays that land
					// below it due to the shading normal. Rays below the shading hemisphere are
					// left as is since their loss is refunded by the energy compensation tables
					let faceNormal = normalize( surf.normalInvBasis * surf.faceNormal );
					let geomDotDir = dot( wi, faceNormal );
					if ( wi.z > 0.0 && geomDotDir < 0.0 ) {

						wi = normalize( wi - 2.0 * geomDotDir * faceNormal );

					}

				}

				let worldWi = normalize( surf.normalBasis * wi );
				${x("TRANSMISSION")`
					if ( isDeltaTransmission ) {

						// Cycles represents a singular event with a large matching BSDF and PDF. Their
						// ratio preserves throughput while forward MIS correctly gives the event full weight.
						let transmissionTint = select( sqrt( surf.color ), surf.color, surf.thinWall );
						result.color = ( 1.0 - surf.metalness ) * surf.transmission * transmissionTint *
							deltaTransmittance * ${Sc};
						result.direction = worldWi;
						result.pdf = weights.transmission * deltaProbability * ${Sc};
						result.isTransmissive = dot( worldWi, surf.faceNormal ) < 0.0;

					} else
				`} {

					// evaluate the shared eval / pdf function for the sampled direction so the sample
					// and light-sampling paths can never disagree on color or pdf
					result = ${t.bsdfEvalPdf}( hit, surf, worldWo, worldWi );

				}

				// mismatched glass facets and reflection lobe samples that land below the
				// hemisphere carry no energy - their loss is refunded by the compensation tables
				let invalid = isDead || ( ! isTransmissionLobe && wi.z <= 0.0 );
				result.color *= select( 1.0, 0.0, invalid );

				return result;

			}

		`,t.bsdfEvalPdf=fr`

			fn bsdfEvalPdf( hit: ${R}, surf: ${r}, worldWo: vec3f, worldWi: vec3f ) -> ${_} {

				var result: ${_};
				result.color = vec3f( 0.0 );
				result.isTransmissive = false;
				result.direction = worldWi;
				result.pdf = 0.0;

				let wo = normalize( surf.normalInvBasis * worldWo );
				let wi = normalize( surf.normalInvBasis * worldWi );

				let isTransmission = wi.z < 0.0;
				if ( isTransmission && ${gt}( surf.eta ) ) {

					// Delta transmission has no finite solid-angle BSDF or PDF. It is handled
					// explicitly by bsdfSample, matching PBRT-v4's eta == 1 path.
					return result;

				}

				// reconstruct the half vector bsdfSample would have used for this direction -
				// reflections use the standard half vector while refractions use the generalized
				// form scaled by the ior ratio, oriented into the upper hemisphere
				var wh: vec3f;
				if ( ! isTransmission ) {

					wh = normalize( wo + wi );

				} else ${x("TRANSMISSION")`
					if ( surf.thinWall ) {

						// thin wall transmission is modeled as a reflection flipped through the surface
						wh = normalize( wo + vec3f( wi.xy, - wi.z ) );

					} else
				`} {

					wh = normalize( wi + wo * surf.eta );
					wh *= sign( wh.z );

				}

				// the view direction in the clearcoat's frame, or the base frame's without clearcoat
				var woClearcoat = wo;
				${x("CLEARCOAT")`
					woClearcoat = normalize( surf.clearcoatInvBasis * worldWo );
				`}

				let weights = ${Bi}( wo, wo, woClearcoat, vec3( 0, 0, 1 ), ${bc}, surf );

				// TODO: mirror bsdfEval's layer structure - the glass layer should own both its
				// reflection and refraction halves
				// pdf mixture - every lobe that can produce the direction contributes its share,
				// in the same cascade order and with the same terms as bsdfSample

				${x("CLEARCOAT")`
					// clearcoat
					if ( weights.clearcoat > 0.0 ) {

						// the clearcoat lobe evaluates in its own frame
						let toClearcoatMat = surf.clearcoatInvBasis * surf.normalBasis;
						let wiClearcoat = normalize( toClearcoatMat * wi );
						if ( wiClearcoat.z > 0.0 ) {

							let whClearcoat = normalize( toClearcoatMat * wh );
							let clearcoatAlpha = surf.clearcoatRoughness * surf.clearcoatRoughness;
							result.pdf += weights.clearcoat * ${Qe}( woClearcoat, whClearcoat, vec2( clearcoatAlpha ) );

						}

					}
				`}

				// specular
				if ( weights.specular > 0.0 && wi.z > 0.0 ) {

					// anisotropic roughness along tangent, bitangent
					let alphaB = surf.roughness * surf.roughness;
					let alphaT = mix( alphaB, 1.0, surf.anisotropy * surf.anisotropy );
					let alpha = vec2( alphaT, alphaB );

					result.pdf += weights.specular * ${Qe}( wo, wh, alpha );

				}

				${x("TRANSMISSION")`
					// transmission
					if ( weights.transmission > 0.0 ) {

						// anisotropic roughness along tangent, bitangent
						let alphaB = surf.roughness * surf.roughness;
						let alphaT = mix( alphaB, 1.0, surf.anisotropy * surf.anisotropy );
						let alpha = vec2( alphaT, alphaB );

						// the glass lobe selects reflection or refraction by the facet fresnel so
						// each side carries the corresponding share of the transmission pdf
						let fresnelCosine = select( dot( wo, wh ), wo.z, surf.thinWall );
						let fresnel = ${this.transmissionFresnel}( fresnelCosine, surf );

						if ( wi.z > 0.0 ) {

							result.pdf += weights.transmission * fresnel.reflectProbability * ${Qe}( wo, wh, alpha );

						} else if ( surf.thinWall ) {

							// the flipped reflection shares the reflection pdf at the remapped roughness
							let thinWallAlpha = vec2f( ${aa}( alphaB, surf.ior ) );
							result.pdf += weights.transmission * ( 1.0 - fresnel.reflectProbability ) * ${Qe}( wo, wh, thinWallAlpha );

						} else {

							result.pdf += weights.transmission * ( 1.0 - fresnel.reflectProbability ) * ${ea}( wo, wi, wh, alpha, surf.eta );

						}

					}
				`}

				// diffuse
				if ( weights.diffuse > 0.0 ) {

					result.pdf += weights.diffuse * ${ac}( wo, wi, surf.diffuseRoughness );

				}

				//

				// construct the scatter context
				var ctx: ${wi};
				ctx.V = wo;
				ctx.L = wi;
				ctx.H = wh;
				ctx.VdotH = saturate( dot( wo, wh ) );

				// evaluate the bsdf for the direction
				result.color = ${a}( ctx, surf ) * abs( wi.z );

				// a direction crossing below the surface enters or leaves the volume
				result.isTransmissive = isTransmission && dot( worldWi, surf.faceNormal ) < 0.0;

				return result;

			}

		`,t.getHitOpacity=on,t.getHitTransmission=nn,t.getHitEmission=ln;let i=qs("shadingModel.storage.materials");t.getMaterialMedium=fr`

			fn getMaterialMedium( materialIndex: u32 ) -> ${et} {

				let material = &${i}[ materialIndex ];
				var medium: ${et};
				medium.extinction = ${Xo}( material.attenuationColor, material.attenuationDistance );
				medium.fogVolume = material.fogVolume != 0;
				medium.multiscatterColor = material.multiscatterColor;
				medium.scatterStrength = material.scatterStrength;
				medium.scatterAnisotropy = material.scatterAnisotropy;
				medium.volume = medium.fogVolume || ( material.transmission > 0.0 && material.thinWall == 0 );
				return medium;

			}

		`,t.applyDispersion=cn,t.isAuxSurface=no,t.isMatte=fr`

			fn isMatte( surf: ${r} ) -> bool {

				return surf.matte;

			}

		`}getField(e,t,r){return t in e?e[t]:r}isVolumeMaterial(e){let t=!!e.isFogVolumeMaterial;return!(this.getField(e,"thickness",0)===0&&this.getField(e,"attenuationDistance",1/0)===1/0)&&e.transmission>0||t}detectFeatures(e,t){super.detectFeatures(e,t),e.isFogVolumeMaterial&&t.setUsed("FOG"),(this.getField(e,"clearcoat",0)>0||e.clearcoatNode)&&t.setUsed("CLEARCOAT"),(this.getField(e,"sheen",0)>0||e.sheenNode)&&t.setUsed("SHEEN"),(this.getField(e,"iridescence",0)>0||e.iridescenceNode)&&t.setUsed("IRIDESCENCE"),(this.getField(e,"anisotropy",0)>0||e.anisotropyNode)&&t.setUsed("ANISOTROPY"),(this.getField(e,"transmission",0)>0||e.transmissionNode)&&t.setUsed("TRANSMISSION"),this.getField(e,"scatterStrength",0)>0&&t.setUsed("SUBSURFACE"),this.getEmissiveLuminance(e)>0&&t.setUsed("EMISSIVE_TRIANGLES")}getEmissiveLuminance(e){return!e||e.isFogVolumeMaterial||!(e.emissive||e.emissiveNode)?0:e.emissiveNode?1:(Lp.getLuminanceCoefficients(yc),ig.setFromColor(e.emissive).dot(yc)*this.getField(e,"emissiveIntensity",1))}writeMaterialsBuffer(e){let t=0,r=Math.max(e.length,2),a=new Float32Array(r*this.structs.material.proxyNode.getLength()),i=new Int32Array(a.buffer);for(let o=0,n=e.length;o<n;o++){let s=e[o],u=!!s.isFogVolumeMaterial;"color"in s?(a[t++]=s.color.r,a[t++]=s.color.g,a[t++]=s.color.b):(a[t++]=1,a[t++]=1,a[t++]=1),i[t++]=this.getTextureDescriptor(s,"map"),a[t++]=this.getField(s,"metalness",0),i[t++]=this.getTextureDescriptor(s,"metalnessMap"),a[t++]=this.getField(s,"roughness",0),i[t++]=this.getTextureDescriptor(s,"roughnessMap"),a[t++]=this.getField(s,"ior",1.5),a[t++]=this.getField(s,"transmission",0),i[t++]=this.getTextureDescriptor(s,"transmissionMap"),a[t++]=this.getField(s,"emissiveIntensity",0),"emissive"in s?(a[t++]=s.emissive.r,a[t++]=s.emissive.g,a[t++]=s.emissive.b):(a[t++]=0,a[t++]=0,a[t++]=0),i[t++]=this.getTextureDescriptor(s,"emissiveMap"),i[t++]=s.normalNode?-1:this.getTextureDescriptor(s,"normalMap"),t++,"normalScale"in s?(a[t++]=s.normalScale.x,a[t++]=s.normalScale.y):(a[t++]=1,a[t++]=1),a[t++]=this.getField(s,"clearcoat",0),i[t++]=this.getTextureDescriptor(s,"clearcoatMap"),i[t++]=s.clearcoatNormalNode?-1:this.getTextureDescriptor(s,"clearcoatNormalMap"),t++,"clearcoatNormalScale"in s?(a[t++]=s.clearcoatNormalScale.x,a[t++]=s.clearcoatNormalScale.y):(a[t++]=1,a[t++]=1),a[t++]=this.getField(s,"clearcoatRoughness",0),i[t++]=this.getTextureDescriptor(s,"clearcoatRoughnessMap"),i[t++]=this.getTextureDescriptor(s,"iridescenceMap"),i[t++]=this.getTextureDescriptor(s,"iridescenceThicknessMap"),a[t++]=this.getField(s,"iridescence",0),a[t++]=this.getField(s,"iridescenceIOR",1.3),a[t++]=this.getField(s,"iridescenceThicknessMinimum",100),a[t++]=this.getField(s,"iridescenceThicknessMaximum",400),a[t++]=this.getField(s,"diffuseRoughness",0),a[t++]=this.getField(s,"dispersion",0),"specularColor"in s?(a[t++]=s.specularColor.r,a[t++]=s.specularColor.g,a[t++]=s.specularColor.b):(a[t++]=1,a[t++]=1,a[t++]=1),i[t++]=this.getTextureDescriptor(s,"specularColorMap"),a[t++]=this.getField(s,"specularIntensity",1),i[t++]=this.getTextureDescriptor(s,"specularIntensityMap");let c=this.getField(s,"thickness",0)===0&&this.getField(s,"attenuationDistance",1/0)===1/0;if(i[t++]=Number(c),t++,u?(a[t++]=Math.exp(-1),a[t++]=Math.exp(-1),a[t++]=Math.exp(-1)):"attenuationColor"in s?(a[t++]=s.attenuationColor.r,a[t++]=s.attenuationColor.g,a[t++]=s.attenuationColor.b):(a[t++]=1,a[t++]=1,a[t++]=1),u?a[t++]=s.density>0?1/s.density:1/0:a[t++]=this.getField(s,"attenuationDistance",1/0),i[t++]=this.getTextureDescriptor(s,"alphaMap"),a[t++]=s.opacity,a[t++]=s.alphaTest,this.isVolumeMaterial(s))a[t++]=0;else switch(s.side){case Ep:a[t++]=1;break;case Ap:a[t++]=-1;break;case Pp:a[t++]=0;break}i[t++]=Number(this.getField(s,"matte",!1)),a[t++]=this.getField(s,"sheen",0),t+=2,"sheenColor"in s?(a[t++]=s.sheenColor.r,a[t++]=s.sheenColor.g,a[t++]=s.sheenColor.b):(a[t++]=0,a[t++]=0,a[t++]=0),i[t++]=this.getTextureDescriptor(s,"sheenColorMap"),a[t++]=this.getField(s,"sheenRoughness",0),i[t++]=this.getTextureDescriptor(s,"sheenRoughnessMap"),i[t++]=Number(s.vertexColors),i[t++]=Number(s.flatShading),i[t++]=Number(s.transparent),i[t++]=Number(u),a[t++]=this.getField(s,"anisotropy",0),a[t++]=this.getField(s,"anisotropyRotation",0),i[t++]=this.getTextureDescriptor(s,"anisotropyMap"),i[t++]=this.getTextureDescriptor(s,"bumpMap"),a[t++]=this.getField(s,"bumpScale",1),t++,t+=this.writeTextureMatrixToArray(s,"map",a,t),t+=this.writeTextureMatrixToArray(s,"metalnessMap",a,t),t+=this.writeTextureMatrixToArray(s,"roughnessMap",a,t),t+=this.writeTextureMatrixToArray(s,"transmissionMap",a,t),t+=this.writeTextureMatrixToArray(s,"emissiveMap",a,t),t+=this.writeTextureMatrixToArray(s,"normalMap",a,t),t+=this.writeTextureMatrixToArray(s,"clearcoatMap",a,t),t+=this.writeTextureMatrixToArray(s,"clearcoatNormalMap",a,t),t+=this.writeTextureMatrixToArray(s,"clearcoatRoughnessMap",a,t),t+=this.writeTextureMatrixToArray(s,"sheenColorMap",a,t),t+=this.writeTextureMatrixToArray(s,"sheenRoughnessMap",a,t),t+=this.writeTextureMatrixToArray(s,"iridescenceMap",a,t),t+=this.writeTextureMatrixToArray(s,"iridescenceThicknessMap",a,t),t+=this.writeTextureMatrixToArray(s,"specularColorMap",a,t),t+=this.writeTextureMatrixToArray(s,"specularIntensityMap",a,t),t+=this.writeTextureMatrixToArray(s,"alphaMap",a,t),t+=this.writeTextureMatrixToArray(s,"anisotropyMap",a,t),t+=this.writeTextureMatrixToArray(s,"bumpMap",a,t);let d=u?s.color:this.getField(s,"multiscatterColor",null);a[t++]=d?d.r:1,a[t++]=d?d.g:1,a[t++]=d?d.b:1,a[t++]=this.getField(s,"scatterStrength",0),a[t++]=this.getField(s,"scatterAnisotropy",0),i[t++]=this.materialGraphs.getGraphIndex(s),t+=2}return{materialData:i}}};import{Vector3 as sg}from"three";var Ks=new sg;function Ic(l,e,t=null){for(let r=-1;r<=1;r+=2)for(let a=-1;a<=1;a+=2)Ks.set(r,a,0).applyMatrix4(l.projectionMatrixInverse),t&&Ks.applyMatrix4(t),e.expandByPoint(Ks);return e}var ve=new Js,di=new mg,Dc=new Zs,_c=new Oe,hi=new Oe,Xs=new Zs,fi=new Js,Cg=250,Rc=16,Cc=1.15,Fc=2,Fg=4096,Mc={strategy:$g,targetLeafSize:5},Mg=4,mi=0,pi=1,gi=2;function Ng(l){let e=ks([l]),t=new Map;return l.traverse(r=>{let{geometry:a}=r;r.isBatchedMesh?r._geometryInfo.forEach((i,o)=>{if(i.active&&!r.boundsTrees?.[o]){let n=r.getGeometryRangeAt(o);t.set(i,{geometry:a,options:{...Mc,range:n},triangles:n.count/3,setBVH:s=>{r.boundsTrees=r.boundsTrees||[],r.boundsTrees[o]=s}})}}):r.isMesh&&!r.isSkinnedMesh&&!r.morphTargetInfluences&&!a.boundsTree&&!e.has(a)&&t.set(a,{geometry:a,options:Mc,triangles:(a.index?a.index.count:a.attributes.position.count)/3,setBVH:i=>{a.boundsTree=i}})}),t}var xi=class{constructor(e,t){this.key=t,this.renderer=e,this.texture=null,this.hash=null;let r=new $c(Ga([1,1,1,1]),1,1);r.type=Ys,r.minFilter=Nt,r.magFilter=Nt,this.colorTex=r}dispose(){this.colorTex.dispose(),this.texture?.dispose()}setFromScene(e){let{renderer:t,key:r,colorTex:a}=this,i=e[r],o="";if(i)if(i.isColor)a.image.data.set(Ga([i.r,i.g,i.b,1])),i=a,o=a.image.data.join(),a.needsUpdate=o!==this.hash;else if(i.isCubeTexture){o=null;let s=new Wa(t);i=s.generate(i),s.dispose()}else if(i.isRenderTargetTexture){o=null;let{width:s,height:u}=i.image,c=new $c(null,s,u,og,i.type);c.colorSpace=i.colorSpace,c.minFilter=Nt,c.magFilter=Nt,c.source.dataReady=!1,c.needsUpdate=!0,t.copyTextureToTexture(i,c),i=c}else o=i.uuid+"_"+i.version,o!==this.hash&&(i=i.clone(),i.minFilter=Nt,i.magFilter=Nt);else{let s=t.getClearAlpha();t.getClearColor(di),a.image.data.set(Ga([di.r,di.g,di.b,s])),i=a,o=a.image.data.join(),a.needsUpdate=o!==this.hash}let n=o===null||o!==this.hash;if(n){let s=i.isRenderTarget?i.texture:i;s.wrapS=lg,s.wrapT=cg,this.texture?.dispose(),this.texture=i,this.hash=o}return n}},Nc=class extends ng{get maxBounces(){return this._pathTracer.maxBounces}set maxBounces(e){this._pathTracer.maxBounces=e,this.reset()}get frameBudget(){return this._pathTracer.frameBudget}set frameBudget(e){this._pathTracer.frameBudget=e}get frameTime(){return this._pathTracer.timing.frameTime}get maxTransparentBounces(){return this._pathTracer.maxTransparentBounces}set maxTransparentBounces(e){this._pathTracer.maxTransparentBounces=e,this.reset()}get maxSubsurfaceBounces(){return this._pathTracer.maxSubsurfaceBounces}set maxSubsurfaceBounces(e){this._pathTracer.maxSubsurfaceBounces=e,this.reset()}get maxFogBounces(){return this._pathTracer.maxFogBounces}set maxFogBounces(e){this._pathTracer.maxFogBounces=e,this.reset()}get maxSamples(){return this._pathTracer.maxSamples}set maxSamples(e){this._pathTracer.maxSamples=e,this._denoiser?.reset(),this._lastSampleCounts.finished=0}get complete(){let e=this._denoiser;return this._lastSampleCounts.finished>=1&&(!e||e.complete)}async getSampleCountsAsync(){let e=this._pathTracer,t=this._lastSampleCounts,r=await e.getSampleCountsAsync();return t.min=r.min,t.max=r.max,t.avg=r.avg,t.finished=r.finished,t.renderTime=this.getRenderTime(),t.elapsedTime=Math.max(this._resetTime,0),t.samplesPerSecond=t.renderTime>0?1e3*t.avg/t.renderTime:0,{...t}}get transmissiveBackground(){return this._transmissiveBackground}set transmissiveBackground(e){this._transmissiveBackground!==e&&(this._transmissiveBackground=e,this._pathTracer.setTransmissiveBackground(e),this.reset())}get filterGlossyFactor(){return this._filterGlossyFactor}set filterGlossyFactor(e){this._filterGlossyFactor!==e&&(this._filterGlossyFactor=e,this._pathTracer.setFilterGlossy(e))}get multipleImportanceSampling(){return this._multipleImportanceSampling}set multipleImportanceSampling(e){this._multipleImportanceSampling!==e&&this.setMultipleImportanceSampling(e)}get clampDirect(){return this._clampDirect}set clampDirect(e){e=Math.max(0,e),this._clampDirect!==e&&(this._clampDirect=e,this._pathTracer.setClamping(e,this._clampIndirect))}get clampIndirect(){return this._clampIndirect}set clampIndirect(e){e=Math.max(0,e),this._clampIndirect!==e&&(this._clampIndirect=e,this._pathTracer.setClamping(this._clampDirect,e))}get fadeState(){return this._fadeState}get lowResTarget(){return this._lowResTarget}get lowResMode(){return this._pathTracer.lowResMode}get compiling(){return this._pathTracer.compiling}get textureAtlas(){return this._shadingModel.textureAtlas}useMegakernel(e){let t=this._pathTracer.maxSamples;this._pathTracer.dispose(),this._pathTracer=e?new fa(this._renderer):new Jt(this._renderer),this._pathTracer.maxSamples=t,this._timingCount=0,this._pathTracer.setBVHData(this._bvhData),this._pathTracer.setLightsInfo(this._lightsInfo),this._pathTracer.setBackgroundInfo(this._backgroundInfo),this._pathTracer.setShadingModel(this._shadingModel),this._pathTracer.setCameraUniforms(this._cameraUniforms),this._pathTracer.setRandom(this._random),this._pathTracer.setMultipleImportanceSampling(this.multipleImportanceSampling),this._pathTracer.setTransmissiveBackground(this._transmissiveBackground),this._pathTracer.setFilterGlossy(this._filterGlossyFactor),this._pathTracer.setClamping(this._clampDirect,this._clampIndirect),this._pathTracer.setAccumulateAux(!!(this._denoiser&&this._denoiser.useAuxiliaryBuffers)),this.setCamera(this.camera),this.reset()}constructor(e){super(),this._renderer=e,this._timer=new pg,typeof document<"u"&&this._timer.connect(document),this._environmentCache=new xi(e,"environment"),this._backgroundCache=new xi(e,"background"),this._resetTime=-1,this._fadeState=0,this._lastSampleCounts={min:0,max:0,avg:0,finished:0,samplesPerSecond:0,renderTime:0,elapsedTime:0},this._size=new Js,this._renderTime=0,this._renderedLastCall=!1,this._renderWatchdog=new qa(()=>{this._timer.update(),this._renderedLastCall&&(this._renderTime+=1e3*this._timer.getDelta()),this._renderedLastCall=!1}),this._blitQuad=new mr(new Sr),this._timingCount=0,this._frameTimeTotal=0,this._frameWorkTotal=0,this._frameTimeCount=0,this._warnedTimestamps=!1,this._fullFrameBudget=null,this._lowResTarget=ee("Low Res Preview"),this._lightsInfo=new Va,this._backgroundInfo=new Ua,this._cameraUniforms={viewMatrix:xe(new Oe),worldMatrix:xe(new Oe),normalMatrix:xe(new xg),position:xe(new dg),projectionMatrix:xe(new Oe),projectionMatrixInverse:xe(new Oe),near:xe(0),far:xe(0)},this._pathTracer=new Jt(e),this._pathTracer.setLightsInfo(this._lightsInfo),this._pathTracer.setBackgroundInfo(this._backgroundInfo),this._pathTracer.setCameraUniforms(this._cameraUniforms),this._denoiser=null,this._upscaler=null,this._inputTarget=null,this._onDenoiserProgress=t=>this.dispatchEvent({type:"progress",stage:"denoising",progress:t.progress}),this._stage=mi,this._sceneAbortController=new AbortController,this.minSamples=1,this.renderDelay=16,this.fadeDuration=250,this.dynamicLowRes=!0,this.adaptiveFrameBudget=!0,this.targetFrameTime=16,this.renderScale=1,this.interpolateDisplay=!0,this.synchronizeRenderSize=!0,this.renderToCanvas=!0,this.generateMissingAttributes=!0,this.commonAttributes=["normal","tangent"],this.stableNoise=!0,this.pause=!1,this.filterGlossyFactor=1,this._clampDirect=0,this._clampIndirect=10,this.multipleImportanceSampling=!0,this.transmissiveBackground=xt,this._random=gn,this._shadingModel=new ui,this._cameraWorldMatrix=xe(new Oe),this._cameraProjectionInverse=xe(new Oe),this._cameraRayFnHandle=null,this._BVHWorker=null,this._lastCompleteCheck=0,this._wasComplete=!1,this.setShadingModel(this._shadingModel),this.setRandom(this._random),this.scene=new hg,this._bvhData=new ur(this.scene,this._shadingModel),this._bvhData.update(),this._pathTracer.setBVHData(this._bvhData),this.setCamera(new fg)}setMultipleImportanceSampling(e){this._multipleImportanceSampling=e,this._pathTracer.setMultipleImportanceSampling(e),this.reset()}setDenoiser(e){this._denoiser?.reset(),this._denoiser?.removeEventListener("progress",this._onDenoiserProgress),this._denoiser=e,e&&(e.init(this._renderer),e.addEventListener("progress",this._onDenoiserProgress)),this._pathTracer.setAccumulateAux(!!(e&&e.useAuxiliaryBuffers)),this._updateInputTarget(),this.reset()}setUpscaler(e){this._upscaler=e,e&&e.init(this._renderer),this._updateInputTarget()}_updateInputTarget(){let e=!!(this._denoiser||this._upscaler);e&&!this._inputTarget?this._inputTarget=new yg(1,1,{type:Ys,depthBuffer:!1}):!e&&this._inputTarget&&(this._inputTarget.dispose(),this._inputTarget=null)}_upscale(e,t){let r=this._denoiser?.texture??this._renderInput();this._upscaler.upscale(r,this.camera,e,t)}_renderInput(){return this.renderTo(this._inputTarget,{output:"accumulated"}),this._inputTarget.texture}async setScene(e,t){this._sceneAbortController.abort(),this._sceneAbortController=new AbortController;let{signal:r}=this._sceneAbortController;this._setStage(mi),this._denoiser?.reset();try{let a=Ng(e);if(this._BVHWorker&&a.size>0){if(await this._buildBVHsInWorkers(a,r),r.aborted)return}else a.forEach(({geometry:i,options:o,setBVH:n})=>{n(new Ig(i,o))});await this._setBuiltScene(e,t,r)}catch(a){throw r.aborted||(this._setStage(pi),this.updateMaterials()),a}}setBVHWorker(e){this._BVHWorker=e}async _buildBVHsInWorkers(e,t){let r=[...e.values()],a=[];for(let u=0,c=Math.min(Mg,r.length);u<c;u++)a.push(new this._BVHWorker);let i=r.reduce((u,c)=>u+c.triangles,0),o=0,n=async u=>{for(;r.length>0;){let{geometry:c,options:d,triangles:h,setBVH:f}=r.shift(),m=0,g=p=>{o+=(p-m)*h,m=p,this.dispatchEvent({type:"progress",stage:"building",progress:o/i})};f(await u.generate(c,{...d,onProgress:g})),g(1)}},s=new Promise(u=>t.addEventListener("abort",u));try{await Promise.race([s,Promise.all(a.map(n))])}finally{r.length=0,a.forEach(u=>u.dispose())}}async _setBuiltScene(e,t,r){e.updateMatrixWorld(!0),t.updateMatrixWorld(),e.traverse(o=>{this.generateMissingAttributes&&o.geometry?.isBufferGeometry&&jl(o.geometry,this.commonAttributes),o.isSkinnedMesh&&(o.boundsTree?(o.boundsTree.refit(),o.boundingBox===null&&(o.boundingBox=new Zs),o.boundsTree.getBoundingBox(o.boundingBox)):o.computeBoundingBox())});let{_shadingModel:a}=this,i=new ur(e,a);if(await i.update(),r.aborted){i.dispose();return}a.updateMaterials(e,this._renderer),i.updateMaterialIndices(),this._setStage(pi),this._bvhData&&this._bvhData.dispose(),this.scene=e,this._bvhData=i,this._pathTracer.setBVHData(i),this._updateEmissiveTriangles(),this.setCamera(t),this.updateEnvironment(),this.updateLights()}getShadingModel(){return this._shadingModel}setShadingModel(e){this._shadingModel=e,e.updateFunctions();let{_bvhData:t,_renderer:r,scene:a}=this;t&&(e.updateMaterials(a,r),t.setShadingModel(e),this._updateEmissiveTriangles()),this._pathTracer.setShadingModel(e),this.reset()}setRandom(e){this._random=e,this._pathTracer.setRandom(e),this.reset()}setCamera(e){if(this.camera=e,e.getCameraRayFn)this._cameraRayFnHandle=e.getCameraRayFn();else{let{_cameraWorldMatrix:t,_cameraProjectionInverse:r}=this;this._cameraRayFnHandle={update:()=>(e.coordinateSystem=vg,e.updateMatrixWorld(),(e.isOrthographicCamera||e.isPerspectiveCamera)&&e.updateProjectionMatrix(),t.value.copy(e.matrixWorld),r.value.copy(e.projectionMatrixInverse),!1),fn:Rg`
					fn getCameraRay( pixel: vec2u, sample: vec2f, resolution: vec2f, ray: ptr<function, ${_g}> ) -> bool {

						let uv = ( vec2f( pixel ) + sample ) / resolution;
						let ndc = uv * 2.0 - vec2f( 1.0 );
						*ray = ${Dg}( ndc, ${t}, ${r} );
						return true;

					}
				`,getRayOriginBounds:e.isPerspectiveCamera||e.isOrthographicCamera?(a,i)=>(i.copy(e.matrixWorld),Ic(e,a)):null}}this._bvhData.fns.getCameraRay=this._cameraRayFnHandle.fn,this._cameraRayFnHandle.update(),this._updateCameraUniforms(),this._updateCameraInVolume(),this._pathTracer.rebuild(),this.reset()}updateMaterials(){let{_bvhData:e,_renderer:t,_shadingModel:r,scene:a}=this,i=r.updateMaterials(a,t);e.updateMaterialIndices(),this._updateEmissiveTriangles(),i&&this._pathTracer.rebuild(),this._updateCameraInVolume(),this.reset()}updateTransforms(){this.scene.updateMatrixWorld(!0),this._bvhData.updateTransforms(),this._updateEmissiveTriangles(),this._updateCameraInVolume(),this.reset()}updateCamera(){let{_cameraRayFnHandle:e,_pathTracer:t}=this;e.update()&&t.rebuild(),this._updateCameraUniforms(),this._updateCameraInVolume(),this.reset()}_updateCameraUniforms(){let{camera:e,_cameraUniforms:t}=this;t.viewMatrix.value.copy(e.matrixWorldInverse),t.worldMatrix.value.copy(e.matrixWorld),t.normalMatrix.value.getNormalMatrix(e.matrixWorldInverse),t.position.value.setFromMatrixPosition(e.matrixWorld),t.projectionMatrix.value.copy(e.projectionMatrix),t.projectionMatrixInverse.value.copy(e.projectionMatrixInverse),t.near.value=e.near??0,t.far.value=e.far??0}_updateEmissiveTriangles(){this._lightsInfo.emissiveTriangles.update(this._bvhData)}_updateCameraInVolume(){let{_cameraRayFnHandle:e,_bvhData:t,_shadingModel:r,_pathTracer:a,scene:i}=this,o=!!e.getRayOriginBounds;o&&e.getRayOriginBounds(Dc.makeEmpty(),_c);let n=!1;i.traverse(s=>{if(n||!s.isMesh)return;(Array.isArray(s.material)?s.material:[s.material]).some(c=>r.isVolumeMaterial(c))&&(n=!o||t.boxIntersectsMesh(Dc,_c,s))}),a.cameraInVolume=n}updateEnvironment(){let{_lightsInfo:e,_backgroundInfo:t,scene:r,_environmentCache:a,_backgroundCache:i}=this,{envInfo:o}=e;if(a.setFromScene(r)){let{texture:n}=a;o.updateFrom(this._renderer,n.isRenderTarget?n.texture:n)}if(i.setFromScene(r)){t.dispose();let{texture:n}=i;t.map=n.isRenderTarget?n.texture:n}hi.makeRotationFromEuler(r.environmentRotation).invert(),o.rotationNode.value.setFromMatrix4(hi),o.intensityNode.value=r.environmentIntensity,hi.makeRotationFromEuler(r.backgroundRotation).invert(),t.rotationNode.value.copy(hi),t.intensity=r.backgroundIntensity,t.blur=r.backgroundBlurriness,this.reset()}updateLights(){let{_lightsInfo:e,_renderer:t,scene:r}=this;e.updateFrom(t,Zn(r)),this.reset()}setSize(e,t){(this._size.x!==e||this._size.y!==t)&&(this._size.set(e,t),this._cameraRayFnHandle?this.updateCamera():this.reset())}reset(){this._pathTracer.reset(),this._denoiser?.reset(),this._resetTime=-1,this._renderTime=0,this._renderedLastCall=!1,this._fadeState=0,this._timer.update(),this._lastSampleCounts={min:0,max:0,avg:0,finished:0,samplesPerSecond:0,renderTime:0,elapsedTime:0},this._lastCompleteCheck=0,this._wasComplete=!1,this.adaptiveFrameBudget&&this._fullFrameBudget!==null&&(this.frameBudget=this._fullFrameBudget),this._fullFrameBudget=null}_setStage(e){this._stage!==e&&(this._stage=e,e===mi?this.dispatchEvent({type:"progress",stage:"building",progress:0}):e===pi?this.dispatchEvent({type:"progress",stage:"compiling",progress:null}):this._dispatchRenderProgress({min:0,max:0,avg:0,finished:0,samplesPerSecond:0,renderTime:0,elapsedTime:0}))}_measureSamples(){let e=this._lastSampleCounts;this.getSampleCountsAsync().then(t=>{if(e===this._lastSampleCounts&&this._stage===gi){let{maxSamples:r}=this;this.adaptiveFrameBudget&&this._fullFrameBudget===null&&r>0&&t.max>=r&&(this._fullFrameBudget=this.frameBudget),this._dispatchRenderProgress(t)}})}_dispatchRenderProgress(e){let{maxSamples:t}=this,r=t>0?Math.min(e.avg/t,1):null;this.dispatchEvent({type:"progress",stage:"rendering",progress:r,samples:e})}_readTiming(){let{timing:e,gpuTimer:t}=this._pathTracer;if(this.adaptiveFrameBudget&&!this._pathTracer.canMeasureFrameTime()&&!this._warnedTimestamps&&(console.warn(t?'WebGPUPathTracer: "adaptiveFrameBudget" needs a device with the "timestamp-query" feature.':'WebGPUPathTracer: "adaptiveFrameBudget" needs timestamp queries. Create the renderer with "trackTimestamp: true" on a device that supports them.'),this._warnedTimestamps=!0),e.count===this._timingCount)return;this._timingCount=e.count;let{frameBudget:r}=e;if(!this.adaptiveFrameBudget||r!==this.frameBudget){this._frameTimeTotal=0,this._frameWorkTotal=0,this._frameTimeCount=0;return}let{targetFrameTime:a}=this;if(this._frameTimeTotal+=e.frameTime,this._frameWorkTotal+=e.frameWork,this._frameTimeCount++,this._frameTimeCount<Rc&&this._frameTimeTotal<Rc*a)return;let i=this._frameTimeTotal/this._frameTimeCount,o=this._frameWorkTotal/this._frameTimeTotal;this._frameTimeTotal=0,this._frameWorkTotal=0,this._frameTimeCount=0;let n=i/a;if(n<Cc&&n>1/Cc)return;let s=o*a,u=ug.clamp(s,r/Fc,r*Fc);this.frameBudget=Math.max(Math.round(u),Fg)}renderSample(){let e=this._renderer,t=this._size,r=this._pathTracer,a=this._lowResTarget,i=this._timer,{renderDelay:o,dynamicLowRes:n,synchronizeRenderSize:s,renderScale:u,minSamples:c,maxSamples:d}=this;if(i.update(),this._renderWatchdog.markCalled(),!this._renderer._initialized)return;this._shadingModel.initialized||(this._shadingModel.init(e),this._shadingModel.initialized=!0),!this.pause&&this._stage>mi&&(r.compileKernels(),this._setStage(r.compiling?pi:gi),this._shadingModel.updateTextures(e));let h=1e3*i.getDelta(),f=this._resetTime===-1;f&&(this._resetTime=0,h=0),this._resetTime+=h;let m=e.getRenderTarget(),g=e.autoClear;if(s){e.getDrawingBufferSize(ve);let B=Math.floor(u*ve.x),He=Math.floor(u*ve.y);this.setSize(B,He)}let{width:p,height:y}=t,S=this._resetTime<o||f&&n&&c!==0;if(S){let B=Math.min(Math.sqrt(r.getPreviewPixelBudget()/(p*y)),1);p=Math.max(1,Math.floor(B*p)),y=Math.max(1,Math.floor(B*y))}if(r.getSize(ve),!S&&r.lowResMode&&n){let{depth:B}=r.outputTarget;a.setSize(ve.x,ve.y,B),Xs.min.set(0,0,0),Xs.max.set(ve.x,ve.y,B),e.copyTextureToTexture(r.outputTarget,a,Xs)}(ve.x!==p||ve.y!==y)&&r.setSize(p,y);let I=this._lastSampleCounts.finished>=1,T=!1;if(!this.pause&&!I&&this._stage===gi&&(!S||S&&n)&&(r.lowResMode=S,r.stableNoise=this.stableNoise,r.update(),this._readTiming(),T=!0),this._renderedLastCall&&(this._renderTime+=h),this._renderedLastCall=T,this._stage<gi){this._resetTime=-1;return}let D=this._denoiser,$=this._upscaler,F=!!D&&!D.complete&&!D.running&&d>0;S||(!I&&this._fadeState<1&&c>0?this._measureSamples():!I&&this._resetTime-this._lastCompleteCheck>=Cg&&(this._lastCompleteCheck=this._resetTime,this._measureSamples()),this._lastSampleCounts.avg>=c&&(this._fadeState+=h/this.fadeDuration,this._fadeState=Math.min(1,this._fadeState)||1)),S||(F&&I&&D.update(this._renderInput(),r.auxTarget),$&&(e.getDrawingBufferSize(fi),this._upscale(fi.x,fi.y),e.setRenderTarget(m))),this.renderToCanvas&&this._drawOutput("beauty"),e.autoClear=g,e.setRenderTarget(m);let ye=this.complete;ye&&!this._wasComplete&&this.dispatchEvent({type:"complete"}),this._wasComplete=ye}renderTo(e=null,t={}){let{output:r="beauty",resize:a=!0}=t,i=this._renderer,o=i.getRenderTarget(),n=r==="beauty"&&this._upscaler;if(e!==null&&a){let s=n?i.getDrawingBufferSize(fi):this._size;e.setSize(s.x,s.y)}else e!==null&&n&&!this.lowResMode&&this._upscale(e.width,e.height);i.setRenderTarget(e),this._drawOutput(r),i.setRenderTarget(o)}_drawOutput(e){let t=this._renderer,r=this._blitQuad,a=r.material,i=t.autoClear,o=e!=="accumulated";if(a.blending=o?bg:Sg,o){let{lowResMode:n,dynamicLowRes:s,minSamples:u}=this,c=n?null:this._upscaler?.texture??this._denoiser?.texture??null,d=n&&s?1:this._fadeState,h=this._fadeState<1||u===0&&this._lastSampleCounts.min<1;t.autoClear=s?!0:d===1,a.transition=s?d:1,a.showPreview=s&&!n&&h,a.opacity=s?1:d,a.texture=c??this._pathTracer.outputTarget}else a.transition=1,a.showPreview=!1,a.opacity=1,a.texture=this._pathTracer.outputTarget;a.nearest=!this.interpolateDisplay,a.fromTexture=this._lowResTarget,a.maxValue=t.getRenderTarget()?.texture.type===Ys?65504:0,a.clampNegative=o,r.render(t),t.autoClear=i}renderDebugBounds(e={}){let{displayTLAS:t=!0,displayBLAS:r=!0,stopAtSurface:a=!1,saturationCount:i=64}=e,o=this._renderer,n=this.camera;if(!o._initialized)return;n.updateMatrixWorld(),(this._debugBoundsQuad===void 0||this._debugBoundsData!==this._bvhData||this._debugBoundsShadingModel!==this._shadingModel)&&this._buildDebugBoundsQuad();let s=this._debugBoundsUniforms;s.cameraToModelMatrix.value.copy(n.matrixWorld),s.inverseProjectionMatrix.value.copy(n.projectionMatrixInverse),s.displayTLAS.value=t?1:0,s.displayBLAS.value=r?1:0,s.stopAtSurface.value=a?1:0,s.saturationCount.value=i;let u=o.getRenderTarget(),c=o.autoClear,d=o.toneMapping;o.setRenderTarget(null),o.autoClear=!0,o.toneMapping=Qs,this._debugBoundsQuad.render(o),o.setRenderTarget(u),o.autoClear=c,o.toneMapping=d}_buildDebugBoundsQuad(){let{_bvhData:e,_shadingModel:t}=this,r=yo(e,t),a=new gg;a.colorNode=r(wg(Tg())).context({bvhData:e,shadingModel:t}),this._debugBoundsQuad===void 0?this._debugBoundsQuad=new mr(a):(this._debugBoundsQuad.material.dispose(),this._debugBoundsQuad.material=a),this._debugBoundsUniforms=r.uniforms,this._debugBoundsData=e,this._debugBoundsShadingModel=t}renderTextureAtlas(e=0){let t=this._renderer;this._atlasDebugQuad||(this._atlasDebugQuad=new mr(new Xa));let r=this._atlasDebugQuad;r.material.texture=this.textureAtlas.texture,r.material.layer=e,t.setRenderTarget(null),r.render(t)}renderSampleDensity(){let e=this._renderer;if(!e._initialized)return;this.getSampleCountsAsync(),this._sampleDensityQuad||(this._sampleDensityQuad=new mr(new Ya));let t=e.toneMapping;e.toneMapping=Qs;let r=this._sampleDensityQuad;r.material.texture=this._pathTracer.sampleCountTarget,r.material.minCount=this._lastSampleCounts.min,r.material.maxCount=this._lastSampleCounts.max,e.setRenderTarget(null),r.render(e),e.toneMapping=t}renderAuxBuffer(e="albedo"){let t=this._renderer,r=this._pathTracer;if(!t._initialized||!r.auxTarget)return;this._auxDebugQuad||(this._auxDebugQuad=new mr(new Za));let a=t.toneMapping;t.toneMapping=Qs;let i=this._auxDebugQuad;i.material.texture=r.auxTarget,i.material.showNormal=e==="normal",t.setRenderTarget(null),i.render(t),t.toneMapping=a}dispose(){this._pathTracer.dispose(),this._bvhData.dispose(),this._lightsInfo.dispose(),this._shadingModel.dispose(),this._environmentCache.dispose(),this._backgroundCache.dispose(),this._lowResTarget.dispose(),this._inputTarget?.dispose(),this._blitQuad.dispose(),this._blitQuad.material.dispose(),this._atlasDebugQuad?.dispose(),this._atlasDebugQuad?.material.dispose(),this._sampleDensityQuad?.dispose(),this._sampleDensityQuad?.material.dispose(),this._auxDebugQuad?.dispose(),this._auxDebugQuad?.material.dispose(),this._debugBoundsQuad!==void 0&&(this._debugBoundsQuad.dispose(),this._debugBoundsQuad.material.dispose()),this._timer.dispose(),this._renderWatchdog.dispose()}getRenderTime(){return this._renderTime}};export{Nc as WebGPUPathTracer};
