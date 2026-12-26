import * as THREE from 'three';

// Granite and moss share a continuous world projection across the bank,
// glacial boulders, floor and fire ring. Bake both small relief fields once.
let granite,moss;
const tau=2*Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=t=>t*t*(3-2*t);
function hash(i,j){
  let a=Math.imul(i,1597334677)^Math.imul(j,3812015801);
  a=Math.imul(a^(a>>>15),2246822519);
  return ((a^(a>>>13))>>>0)/4294967296;
}
function noise(x,y,n){
  const u=(x-Math.floor(x))*n,v=(y-Math.floor(y))*n;
  const i=Math.floor(u),j=Math.floor(v),k=(i+1)%n,l=(j+1)%n;
  const s=smooth(u-i),t=smooth(v-j);
  return (hash(i,j)*(1-s)+hash(k,j)*s)*(1-t)+(hash(i,l)*(1-s)+hash(k,l)*s)*t;
}
function makeTile(lichen){
  const n=192,data=new Uint8Array(n*n*4),height=new Float32Array(n*n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n,id=i+j*n;
    const damp=noise(u+.34,v+.12,4),grain=noise(u,v,63),quartz=hash(i,j);
    if(lichen){
      // Tufts nest in the spaces between the larger soft cushions.
      const root=.51*damp+.31*noise(u,v,9)+.18*noise(u+.1,v,19);
      const sprig=.56*grain+.44*noise(u-.013,v+.023,89);
      const bead=1-Math.abs(2*sprig-1);
      height[id]=root*.6+Math.sqrt(bead)*.24+.16*quartz;
      data[id*4+2]=255*clamp(.53*sprig+.28*bead+.19*quartz);
      data[id*4+3]=255*clamp(1.64*(root-.18)+.19*(sprig-.5));
    }else{
      const strata=Math.abs(Math.sin(tau*(v*4+u+1.16*damp+.23*noise(u,v,11))));
      const seam=Math.exp(-12*strata),fleck=quartz>.93?1:0;
      const crack=clamp(1-17*Math.abs(noise(u+.04*grain,v,6)-.56));
      height[id]=.32*damp+.25*grain+.13*quartz+.12*seam-.24*crack;
      data[4*id+2]=255*clamp(.34*damp+.27*grain+.27*quartz+.22*seam+.17*fleck-.3*crack);
      data[4*id+3]=255*clamp(.26+.55*grain+.23*fleck+.17*seam);
    }
  }
  const sample=(i,j)=>height[(i+n)%n+((j+n)%n)*n];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const id=4*(i+j*n);
    data[id]=Math.round(255*clamp(.5+1.43*(sample(i+1,j)-sample(i-1,j))));
    data[id+1]=Math.round(255*clamp(.5+1.43*(sample(i,j+1)-sample(i,j-1))));
  }
  const t=new THREE.DataTexture(data,n,n);
  t.name=lichen?'Woodland moss':'Veined granite';
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;
  return t;
}
function maps(){
  granite??=makeTile(false);
  moss??=makeTile(true);
}

export function stoneGeometry(kind=0){
  // Smooth, flattened facets along bedding planes. Preserve a broad ledge
  // for moss instead of a perfectly spherical top.
  const g=new THREE.SphereGeometry(1,15,10),p=g.attributes.position;
  const round=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),e=.75+kind*.052;
    const warp=1+.075*Math.sin(4.3*x+3.7*z+kind)*Math.cos(4.6*y+kind*3.3)
      +.047*Math.cos(7*z+3*x-2*y);
    const lip=y>.57?.083*(y-.57):0;
    p.setXYZ(i,round(x,e)*warp+.155*y,
      round(y,.73)*warp+.078*x-.063*z-lip,
      round(z,.8)*warp-.12*x+.064*y);
  }
  g.computeVertexNormals();return g;
}

export function stoneMaterial(colour,kind='field'){
  maps();
  const amount=kind==='fire' ? .04 : kind==='bank' ? .88 : .78;
  const m=new THREE.MeshStandardMaterial({color:colour,roughness:.88});
  m.customProgramCacheKey=()=> 'woodland-rock-1';
  m.onBeforeCompile=shader=>{
    shader.uniforms.mineral={value:granite};shader.uniforms.mossCover={value:moss};
    shader.uniforms.mossAmount={value:amount};
    shader.uniforms.shore={value:kind==='bank'?1:0};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        varying vec3 vStonePos;
        varying vec2 vStoneFace;`)
      .replace('#include <project_vertex>',`
        vStonePos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        vStoneFace=vec2(normal.y,position.y);
        #include <project_vertex>`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 vStonePos;
        varying vec2 vStoneFace;
        uniform sampler2D mineral,mossCover;
        uniform float mossAmount,shore;`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 rockUV=vStonePos.xz+vec2(.36,.81)*vStonePos.y;
        vec4 bed=texture2D(mineral,rockUV*.88);
        vec4 grain=texture2D(mineral,(vStonePos.xy+vec2(.22,-.53)*vStonePos.z)*2.17);
        vec4 sprout=texture2D(mossCover,rockUV*.72);
        float settle=.56*sprout.a+.37*vStoneFace.x+.23*vStoneFace.y+.11*bed.r;
        float coat=mossAmount*smoothstep(.46,.68,settle);
        float wet=shore*(1.-smoothstep(-.33,.57,vStoneFace.y));
        vec3 stone=diffuseColor.rgb*(.56+.79*bed.b+.26*grain.b);
        vec3 cushion=mix(vec3(.045,.087,.026),vec3(.248,.323,.061),sprout.b);
        diffuseColor.rgb=mix(stone,cushion,coat)*(.84+.16*vStoneFace.y)*(1.-.43*wet);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(.92-.34*grain.a-.32*wet,.96,coat);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec2 rockSlope=mix(bed.rg+.31*(grain.rg-.5),sprout.rg,coat)-.5;
        vec3 detail=viewMatrix[0].xyz*rockSlope.x+viewMatrix[2].xyz*rockSlope.y;
        normal=normalize(normal-.56*(detail-normal*dot(normal,detail)));`);
  };
  return m;
}

export function mossySoil(material){
  maps();
  material.customProgramCacheKey=()=> 'moss-ground-1';
  material.onBeforeCompile=shader=>{
    shader.uniforms.mossGround={value:moss};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec2 vSoil;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvSoil=position.xz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec2 vSoil;\nuniform sampler2D mossGround;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec4 turf=texture2D(mossGround,vSoil*.66);
        float turfField=texture2D(mossGround,vSoil.yx*.081).a;
        float roots=clamp(.23+.51*turf.a+.19*turf.b+.18*turfField,0.,1.);
        diffuseColor.rgb*=vec3(.51,.59,.49)+roots*vec3(.45,.38,.41);
        diffuseColor.rgb+=vec3(.020,.023,.003)*smoothstep(.69,.89,turf.b)*turfField;`);
  };
}

// Folded pairs of leaflets on bent stems, shared by woodland and shore.
// Roots sit inside the soil and the breeze reaches only the outer fronds.
function fernGeometry(touch){
  const p=[],ix=[],c=[],tone=new THREE.Color();
  const top=new THREE.Color('#98ba5e'),dark=new THREE.Color('#315333');
  function vertex(x,y,z,f){
    tone.copy(dark).lerp(top,THREE.MathUtils.clamp(f,0,1));
    c.push(tone.r,tone.g,tone.b);p.push(x,y,z);return p.length/3-1;
  }
  const stems=touch?6:8,hooks=touch?6:8;
  for(let i=0;i<stems;i++){
    const angle=i*2.39996,s=Math.sin(angle),d=Math.cos(angle),rise=.71+.21*Math.sin(3.34*i);
    const reach=.42+.37*(1.08-rise);
    const at=(t,side,h,lit)=>{
      const u=t*reach+.14*t*t;
      return vertex(u*d-side*s,.04+rise*(1.71*t-.96*t*t)+h,u*s+side*d,lit);
    };
    let last;
    for(let j=0;j<=hooks;j++){
      const t=j/hooks,w=.015*(1-.76*t);
      const a=at(t,-w,0,.33+.45*t),b=at(t,w,0,.38+.54*t);
      if(j>0)ix.push(last,a,b,b,last+1,last);
      last=a;
      if(!j)continue;
      for(const sign of [-1,1]){
        const length=sign*(.023+.155*Math.sin(Math.PI*t)**.83);
        const mid=t+.077*(1-t),tip=t+.132;
        const root=at(t,0,0,.19+.31*t),lead=at(mid-.072,length*.52,.025,.29+.32*t);
        const crest=at(mid,length*.52,.054,.34+.51*t),edge=at(mid+.065,length*.54,.025,.39+.37*t);
        const end=at(tip,length,.064-.028*t,.48+.35*t);
        ix.push(root,lead,crest,lead,end,crest,crest,end,edge,edge,root,crest);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);
  g.computeVertexNormals();return g;
}

export function plantFerns({trees,shore,works,wind,terrain,placeInstanced,visibility,shade,touch,random}){
  const ferns=shore.slice();
  for(let i=0;i<trees.length;i+=3){
    const a=random()*Math.PI*2,r=.89+random()*.75,tree=trees[i];
    const x=tree.x+Math.cos(a)*r,z=tree.z+Math.sin(a)*r;
    if(Math.abs(x)>90||Math.abs(z)>90||x*x+z*z<16||Math.hypot((x-56)/8.6,(z-30)/4.8)<1)continue;
    if(works.some(p=>(p.x-x)**2+(p.z-z)**2<12))continue;
    const q=.67+random()*.87;
    ferns.push({x,z,y:terrain(x,z)-.045,sx:q,sy:.86*q+.13*random(),sz:q,rot:a});
  }
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.76,side:THREE.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.fernTime=wind;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nuniform float fernTime;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vec2 root=instanceMatrix[3].xz;
        float gust=.082*sin(fernTime*.75+dot(root,vec2(.1,.08)))+.026*sin(1.12*fernTime+.56*position.z);
        float shape=1.-smoothstep(23.,31.,distance(cameraPosition.xz,root));
        transformed.xz+=vec2(1.,.42)*gust*position.y*position.y;
        transformed.y=mix(-.4,transformed.y,shape);`);
  };
  shade.bind(material,true);
  const mesh=placeInstanced(fernGeometry(touch),material,ferns.length,i=>ferns[i]);
  visibility.register(mesh,8,32);
  return mesh;
}
