import * as THREE from 'three';

// A single sun projection for the whole wood. The field is generated once
// from overlapping crowns with gaps between leaf clusters. The projection
// follows the directional light through both a high branch and its shadow.
const tau=2*Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
function pattern(n,seed){
  const data=new Float32Array(n*n),r=random(seed);
  for(let i=0;i<data.length;i++)data[i]=r();
  return (u,v)=>{
    const x=(u-Math.floor(u))*n,y=(v-Math.floor(v))*n;
    const a=Math.floor(x),b=Math.floor(y),i=(a+1)%n,j=(b+1)%n;
    const s=smooth(x-a),t=smooth(y-b);
    return (data[a+n*b]*(1-s)+data[i+n*b]*s)*(1-t)+(data[a+n*j]*(1-s)+data[i+n*j]*s)*t;
  };
}
function atlas(data,n,name){
  const map=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);
  map.name=name;map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;map.needsUpdate=true;return map;
}

function lightGaps(){
  const n=512,mask=n-1,field=new Float32Array(n*n),data=new Uint8Array(n*n*4);
  const cloud=pattern(5,7843),crown=pattern(13,3511),bough=pattern(27,2381),randomLeaf=random(517);
  // Project groups of tapering leaves with a soft penumbra across the
  // edges. Wrap the splats so there is no seam between clearings.
  for(let group=0;group<1653;group++){
    const x=randomLeaf()*n,y=randomLeaf()*n,a=randomLeaf()*tau;
    for(let k=0;k<8;k++){
      const r=4+randomLeaf()*5,q=a+k*2.4,cs=Math.cos(q),sn=Math.sin(q);
      const xx=x+cs*r,yy=y+sn*r,span=2.21+randomLeaf()*4.82;
      const dx=1/span,dz=1/(span*.526),reach=Math.ceil(span);
      for(let j=-reach;j<=reach;j++)for(let i=-reach;i<=reach;i++){
        const u=(cs*i+sn*j)*dx,v=(cs*j-sn*i)*dz;
        const f=1-u*u-v*v*(1+.64*Math.abs(u));
        if(f<=0)continue;
        const idx=((Math.floor(yy)+j)&mask)*n+((Math.floor(xx)+i)&mask);
        field[idx]+=(1-field[idx])*.839*smooth(f*1.67);
      }
    }
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,u=x/n,v=y/n;
    const a=cloud(u,v),b=crown(u,v),c=bough(u,v);
    const windowLight=.518*a+.303*b+.179*c;
    const leaves=field[i];
    data[4*i]=255*smooth((windowLight-.376)*3.27+.168-.37*leaves);
    data[4*i+1]=255*leaves;
    data[4*i+2]=255*smooth((windowLight-.247)*2.04);
    data[4*i+3]=255*c;
  }
  return atlas(data,n,'Sun through the canopy');
}

// A second tile for the ground. R and G carry the slopes of the packed
// earth, B separates the needles and flakes of bark, A is the loam value.
function litter(){
  const n=256,m=n-1,data=new Uint8Array(n*n*4),h=new Float32Array(n*n);
  const stones=pattern(39,273),clay=pattern(8,263),rand=random(45683);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,patch=stones(x/n,y/n),woodGrain=rand();
    const v=clay(x/n,y/n)*.39+patch*.32+woodGrain*.29;
    h[i]=.18*v+.21*woodGrain+.205*smooth((patch-.51)*3.35);
    data[4*i+3]=v*255;
  }
  for(let k=0;k<613;k++){
    const a=tau*rand(),c=Math.cos(a),s=Math.sin(a),r=2+rand()*9;
    const x=rand()*n,y=rand()*n,fat=rand()>.81,shade=rand()*.57+.39;
    for(let j=-Math.ceil(r);j<=r;j++)for(let i=-Math.ceil(r);i<=r;i++){
      const u=(c*i+s*j)/r,v=c*j-s*i+.84*u*u;
      const w=fat?(.62+2.53*(1-u*u)):.746;
      if(Math.abs(u)>1||Math.abs(v)>w)continue;
      const p=((Math.floor(y)+j)&m)*n+((Math.floor(x)+i)&m);
      const f=clamp((1-Math.abs(u))*(1-.91*Math.abs(v/w))*3);
      data[4*p+2]=f*shade*255;
      h[p]+=.281*f;
    }
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x;
    data[4*i]=255*clamp(.5+h[y*n+((x-1)&m)]-h[y*n+((x+1)&m)]);
    data[4*i+1]=255*clamp(.5+h[((y-1)&m)*n+x]-h[((y+1)&m)*n+x]);
  }
  return atlas(data,n,'Needles and earth');
}

let gaps,woodBed;
const wind={value:new THREE.Vector2()},twilight={value:0},leafTime={value:0},bound=new WeakSet();
export function lightWoodland(t,night,delta){
  gaps??=lightGaps();
  woodBed??=litter();
  leafTime.value=t;
  wind.value.set(.024*Math.sin(.531*t)+.012*Math.sin(1.131*t),.037*Math.cos(.47*t));
  twilight.value+=(Number(night)-twilight.value)*(1-Math.exp(-delta*.604));
}

// Attach to existing physical materials, after the wind, bark, skin or
// embroidery pass. No shadow camera or full-screen postprocessing pass.
export function underLeaves(material,kind,instanced=false){
  if(!material?.isMeshStandardMaterial||bound.has(material))return material;
  const prop=kind==='art',foliage=kind==='leaves',earth=kind==='soil';
  if(prop&&!gaps)return material;
  bound.add(material);
  const previous=material.onBeforeCompile,cache=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>cache+'-dapple1-'+kind+Number(instanced);
  material.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    // Material variants such as a second guard-hair layer can inherit
    // an already decorated shader from their base. Light it only once.
    if(shader.uniforms.leafLight)return;
    if(foliage)shader.uniforms.leafTime=leafTime;
    shader.uniforms.leafLight={value:gaps};
    shader.uniforms.sunDrift=wind;
    shader.uniforms.coolHour=twilight;
    if(earth)shader.uniforms.woodlandBed={value:woodBed};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vWoodPoint;'+(foliage?'\nuniform float leafTime;':''))
      .replace('#include <project_vertex>',`
        #ifdef USE_INSTANCING
          ${foliage?leafMotion:''}
          vWoodPoint=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;
        #else
          vWoodPoint=(modelMatrix*vec4(transformed,1.0)).xyz;
        #endif
        #include <project_vertex>`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform vec2 sunDrift;
        uniform float coolHour;
        uniform sampler2D leafLight;
        varying vec3 vWoodPoint;
        ${earth?'uniform sampler2D woodlandBed;':''}`)
      .replace('#include <opaque_fragment>',`
        vec2 sunColumn=vWoodPoint.xz-vec2(.6,-.8)*vWoodPoint.y;
        vec4 underLeaf=texture2D(leafLight,(sunColumn+sunDrift)/36.63);
        float woodPool=clamp(.83*underLeaf.r+.27*underLeaf.b-.16*underLeaf.g,0.,1.);
        float sunAmount=woodPool*mix(1.,.46,coolHour);
        vec3 woodCold=mix(vec3(.197,.285,.345),vec3(.156,.247,.409),coolHour);
        vec3 woodLit=mix(vec3(1.24,1.04,.766),vec3(.728,.889,1.132),coolHour);
        vec3 dapple=mix(woodCold,woodLit,sunAmount);
        ${prop?portraitLight:foliage?leafLight:earth?soilLight:kind==='meadow'?meadowLight:barkLight}
        #include <opaque_fragment>`);
  };
  return material;
}

// The petiole stays anchored. The same broad wave moves the grass and
// the crowns, with a lighter flutter on the sunlit outer edge of a leaf.
const leafMotion=`
  vec3 treeBase=instanceMatrix[3].xyz;
  float wavePhase=dot(treeBase.xz,vec2(.10,.08));
  float branchWave=sin(leafTime*.75+wavePhase);
  float leafFlutter=sin(leafTime*1.93+wavePhase*3.+position.z*2.9+position.x);
  float sway=(branchWave*.021+leafFlutter*.012)*(.24+.76*uv.y);
  transformed+=vec3(sway,.34*sway,.44*sway);
`;
const leafLight=`
  float crownLift=smoothstep(1.,19.,vWoodPoint.y);
  float throughLeaf=max(0.,dot(-normal,normalize(mat3(viewMatrix)*vec3(.45,.75,-.6))));
  float softness=.46+.387*crownLift+.518*woodPool;
  outgoingLight*=mix(dapple,vec3(1.),.39);
  outgoingLight+=diffuseColor.rgb*(.341+.78*throughLeaf)*softness*mix(vec3(.931,1.024,.756),vec3(.51,.74,.925),coolHour);
  outgoingLight+=vec3(.004,.012,.011)*(.31+.69*crownLift);
`;
const barkLight=`
  outgoingLight*=mix(dapple,vec3(.866,.961,1.),.253);
  outgoingLight+=diffuseColor.rgb*vec3(.049,.087,.091);
`;
const portraitLight=`
  float woodEdge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  float woodBack=clamp(dot(normal,normalize(mat3(viewMatrix)*vec3(-.77,.53,-.31)))+.21,0.,1.);
  vec3 woodBorder=mix(vec3(1.0,.736,.398),vec3(.476,.73,1.),coolHour);
  outgoingLight*=mix(vec3(.932,.972,1.024),dapple,.304);
  outgoingLight+=woodBorder*(.116+.165*woodPool)*woodBack*woodEdge*woodEdge*(.319+diffuseColor.rgb);
`;
const meadowLight=`
  outgoingLight*=dapple*vec3(.79,.848,.831);
  outgoingLight+=vec3(.001,.009,.008)*underLeaf.a;
`;
const soilLight=`
  vec4 woodDebris=texture2D(woodlandBed,vWoodPoint.xz*.428);
  float woodGrain=woodDebris.a-.50;
  float woodMulch=woodDebris.b*(.59+.39*underLeaf.g);
  float woodRing=length(vWoodPoint.xz)+.32*(underLeaf.a-.5)+woodGrain*.651;
  float woodScorched=1.-smoothstep(1.94,3.214,woodRing);
  float woodCarbon=1.-smoothstep(1.13,2.014,woodRing);
  float woodFacet=clamp(1.+.57*(woodDebris.x-woodDebris.y)+.74*woodGrain,.384,1.611);
  vec3 debrisColour=mix(vec3(.121,.061,.024),vec3(.37,.186,.059),woodDebris.b);
  vec3 woodBed=mix(outgoingLight*(.69+.31*woodGrain),debrisColour*woodFacet,woodMulch*.521);
  vec3 woodCharred=mix(vec3(.064,.039,.021),vec3(.015,.011,.009),woodCarbon);
  vec3 woodFireLight=vec3(1.03,.538,.229)*(1.-smoothstep(.986,2.886,woodRing));
  vec3 woodAsh=(woodCharred+woodMulch*debrisColour*.616)*woodFacet;
  float woodHeat=clamp(dot(outgoingLight,vec3(.31,.53,.16)),.18,1.32);
  outgoingLight=mix(woodBed*dapple,woodAsh*(dapple+woodFireLight)*(woodHeat+.652),woodScorched);
`;

// Slanting volumes start on bright gaps in the same canopy tile as the
// grass. Depth testing hides them behind trunks. Their open ends, core and
// sides all taper in opacity, so entering a beam never produces a wall.
export function sunbeams({terrain,placeInstanced,visibility}){
  const seeds=random(52065),shafts=[],n=gaps.image.width,rgba=gaps.image.data;
  const wrap=x=>Math.floor(x/36.63*n)&(n-1);
  for(let i=0;i<760&&shafts.length<182;i++){
    const x=198*seeds()-99,z=198*seeds()-99,y=terrain(x,z);
    const j=4*(wrap(x-.6*y)+wrap(z+.8*y)*n);
    if(rgba[j]<219||x*x+z*z<24||shafts.some(p=>(p.x-x)**2+(p.z-z)**2<33))continue;
    const radius=.64+1.56*seeds(),height=8+14*seeds();
    shafts.push({x,y,z,sx:radius,sy:height,sz:radius,rot:0});
  }
  const shape=new THREE.CylinderGeometry(.71,1,1,12,3,true);
  shape.translate(0,.5,0);
  // The shear is encoded in the mesh transforms. Visibility bounds then
  // include the full slant of each shaft on both sides of the frustum.
  const mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{field:{value:gaps},drift:wind,cool:twilight},
    vertexShader:`
      varying vec3 vAir;
      varying vec2 vThrough;
      void main(){
        vec3 P=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
        vec3 D=cameraPosition-P;
        vec2 side=D.xz-vec2(.6,-.8)*D.y;
        vAir=vec3(dot(normal.xz,side)*inversesqrt(dot(side,side)+.001),position.y,length(D));
        vThrough=P.xz-vec2(.6,-.8)*P.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      varying vec3 vAir;
      varying vec2 vThrough;
      uniform sampler2D field;
      uniform vec2 drift;
      uniform float cool;
      void main(){
        float column=max(0.,vAir.x);
        float air=smoothstep(.0,.29,vAir.y)*(1.-smoothstep(.44,1.,vAir.y));
        air*=smoothstep(3.,11.,vAir.z)*(1.-smoothstep(29.,47.,vAir.z));
        vec4 gap=texture2D(field,(vThrough+drift)/36.63);
        float dust=(.14+.86*gap.r)*(.51+.49*gap.a);
        float opacity=air*column*column*column*dust*(.159-.106*cool);
        gl_FragColor=vec4(mix(vec3(1.,.862,.554),vec3(.446,.724,1.),cool),opacity);
      }`
  });
  const batch=placeInstanced(shape,mat,shafts.length,i=>shafts[i]);
  for(let i=0;i<shafts.length;i++){
    batch.instanceMatrix.array[i*16+4]=shafts[i].sy*.6;
    batch.instanceMatrix.array[i*16+6]=-shafts[i].sy*.8;
  }
  visibility.register(batch,11,48);
}
