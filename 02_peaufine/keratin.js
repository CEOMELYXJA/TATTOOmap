import * as THREE from 'three';

// Two tiled relief fields. R/G encode the slopes, B the shadow under the
// overlapping edge and A the polished keratin catching the light.
const tiles=new Map(),tau=Math.PI*2;
const undulation={value:0};
export function swimScales(time){undulation.value=time;}
const sat=x=>Math.min(1,Math.max(0,x));
const sq=x=>x*x;
const frac=x=>x-Math.floor(x);
function vane(u,v){
  const center=.5+.031*Math.sin(tau*v),x=(u-center)*2,a=Math.abs(x);
  const w=1-.74*v;
  const shaft=Math.exp(-sq(a/(.017+.017*w)));
  const edge=Math.exp(-sq((a-.045*w)/.022));
  const barb=v-.23*a+.055*sq(a)+.009*Math.sin(tau*(3*v+.34*x));
  const growth=.5+.5*Math.cos(tau*(barb*8+.018*Math.sin(19*x)));
  const stripe=.5+.5*Math.sin(tau*barb*37);
  const fine=stripe**4*sat(a*14)*(.63+.37*growth);
  const split=Math.exp(-sq((frac(barb*7+.33)-.45)/.041))*sat((a-.35)*1.72);
  const rim=Math.exp(-sq((a-.92)/.12));
  return [.48*shaft+.22*fine-.36*split+.064*growth-.12*edge,
    .51+.32*shaft-.22*edge+.21*fine-.35*split-.15*rim+.08*(growth-.5),
    sat(.20+.46*shaft+.54*fine+.13*growth-.32*split)];
}
function scute(u,v){
  // Find the frontmost overlapping plate. The next row advances half a
  // scale, leaving a recessed crescent where the new lip casts its shadow.
  const y=v*4,row=Math.floor(y),x=u*4;
  let d=0,a=0,b=0,k=0;
  for(let j=0;j<=1;j++){
    k=row-j;
    a=frac(x+.5*k)-.5;
    b=y-k;
    d=b-.83*Math.sqrt(Math.max(0,1-sq(1.92*a)));
    if(d>0||j===1)break;
  }
  const under=Math.exp(-sq((d-.055)/.058));
  const lip=Math.exp(-sq((d-.165)/.054));
  const crown=Math.exp(-sq(a*3.7))*Math.exp(-sq((d-.43)*2.18));
  const rings=Math.cos(tau*(d*8+sq(a)*.94));
  const iris=.5+.5*Math.sin(tau*(Math.floor(x+.5*k)*.75+k*.25));
  return [.34*lip+.36*crown-.44*under+.021*rings,
    sat(.49+.16*crown-.49*under+.32*lip+.021*rings+.087*(iris-.5)),
    sat(.15+.62*lip+.36*crown+.14*iris-.37*under)];
}
function tile(name){
  if(tiles.has(name))return tiles.get(name);
  const size=256,data=new Uint8Array(4*size*size),height=new Float32Array(size*size);
  const sample=name==='vane'?vane:scute;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,[h,c,p]=sample((x+.5)/size,(y+.5)/size);
    height[i]=h;data[4*i+2]=Math.round(255*sat(c));data[4*i+3]=Math.round(255*sat(p));
  }
  const at=(x,y)=>height[((y+size)%size)*size+(x+size)%size];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=4*(y*size+x);
    data[i]=Math.round(255*sat(.5+.87*(at(x+1,y)-at(x-1,y))));
    data[i+1]=Math.round(255*sat(.5+.87*(at(x,y+1)-at(x,y-1))));
  }
  const map=new THREE.DataTexture(data,size,size);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.generateMipmaps=true;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.name=name==='vane'?'Feather vanes':'Overlapping scutes';
  map.needsUpdate=true;tiles.set(name,map);
  return map;
}

// Only selected spans receive coordinates. Eyes, claws, teeth, and the
// pond in the same artwork keep their original materials. No extra draw.
export function markSurface(batch,kind,start=0){
  for(let i=start;i<batch.spans.length;i++)batch.spans[i].surface=kind;
}
export function mapSurface(geometry,spans){
  if(!spans.some(s=>s.flow||s.surface))return;
  const p=geometry.attributes.position,out=new Float32Array(p.count*3);
  for(let i=0;i<spans.length;i++){
    const {packedStart:start,flow,surface}=spans[i];
    if(flow){
      out.set(flow.array,start*3);continue;
    }
    if(!surface)continue;
    const end=spans[i+1]?.packedStart??p.count;
    for(let k=start;k<end;k++){
      const x=p.getX(k),y=p.getY(k),z=p.getZ(k);
      if(surface==='plumage'){
        out[3*k]=x*5.1+z*3.13;out[3*k+1]=-y*3.3+z*1.01;out[3*k+2]=.54;
      }else if(surface==='shell'){
        out[3*k]=x*1.65-y*.65;out[3*k+1]=z*1.62+y*.74;out[3*k+2]=.59;
      }else{
        out[3*k]=y*2.98+z*1.07;out[3*k+1]=-x*2.42+z*.66;
        out[3*k+2]=surface==='betta'?.39:.81;
      }
    }
  }
  geometry.setAttribute('keratinFlow',new THREE.BufferAttribute(out,3));
}

const rigUV={
  Plumage:'vec3(uv * vec2(28., 17.), .49)',
  Feather:'vec3(uv * vec2(18., 4.), .69)',
  BODY:'vec3(uv * vec2(24., 13.), .75)',
  WINGS:'vec3(uv * vec2(13., 4.), .6)',
  Scales:'vec3(uv * vec2(12., 18.), .67)',
  Plates:'vec3(uv * vec2(8., 12.), .49)',
  aiStandardSurface1:'vec3(uv * vec2(7., 9.), .52)'
};
export function keratinFinish(mat,accent,projection){
  if(!mat.isMeshStandardMaterial||!['barbs','nacre'].includes(accent))return;
  const snake=projection==='snake';
  const local=snake||projection==='flow';
  const coord=local?'keratinFlow':projection==='uv'?rigUV[mat.name]:null;
  if(!coord)return;
  const wing=accent==='barbs',name=wing?'vane':'scute';
  const lift=mat.name==='BODY'?'1.62':wing?'.77':'1.03';
  const before=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-keratin1-'+name+'-'+(local?projection:mat.name);
  mat.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer);
    shader.uniforms.keratinMap={value:tile(name)};
    if(snake)shader.uniforms.serpentTime=undulation;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        ${local?'attribute vec3 keratinFlow;':''}
        ${snake?'uniform float serpentTime;':''}
        varying vec3 vKeratin;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vKeratin=${coord};
        ${snake?`
          float along=keratinFlow.z-1.;
          float ripple=smoothstep(.0,.17,along)*(1.-smoothstep(.73,.88,along));
          transformed.x+=ripple*.046*sin(serpentTime*2.35+along*13.);
          transformed.z+=ripple*.031*sin(serpentTime*1.85+along*15.);
        `:''}`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 vKeratin;
        uniform sampler2D keratinMap;`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec4 scaleData=texture2D(keratinMap,vKeratin.xy);
        float coverage=min(1.,vKeratin.z);
        diffuseColor.rgb*=1.0+coverage*(scaleData.b-.52)*1.24;`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,clamp(roughnessFactor+.057-.39*scaleData.a,.24,.97),coverage);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        // Rebuild the texture axes in view space, so glints follow skinning,
        // wing flexion and mirrored UVs, even on the procedural bodies.
        vec3 kdx=dFdx(-vViewPosition),kdy=dFdy(-vViewPosition);
        vec2 kU=dFdx(vKeratin.xy),kV=dFdy(vKeratin.xy);
        vec3 kT=kdx*kV.y-kdy*kU.y,kB=kdy*kU.x-kdx*kV.x;
        float kInv=inversesqrt(max(1.e-16,max(dot(kT,kT),dot(kB,kB))));
        float kHand=sign(kU.x*kV.y-kU.y*kV.x);
        vec2 kSlope=(scaleData.rg-.5)*coverage*kHand;
        normal=normalize(normal-.84*kInv*(kSlope.x*kT+kSlope.y*kB));`)
      .replace('#include <opaque_fragment>',`
        vec3 kView=normalize(vViewPosition);
        float kGrazing=1.0-clamp(dot(normal,kView),0.0,1.0);
        float kEdge=coverage*scaleData.a*(.057+.37*kGrazing*kGrazing)*${lift};
        vec3 kLight=${wing?'mix(vec3(.39,.62,.61),vec3(.55,.42,.71),kGrazing)':
          'mix(vec3(.51,.76,.67),vec3(.81,.55,.34),kGrazing)'};
        outgoingLight+=kLight*kEdge*(.32+sqrt(max(diffuseColor.rgb,vec3(0.))));
        #include <opaque_fragment>`);
  };
}
