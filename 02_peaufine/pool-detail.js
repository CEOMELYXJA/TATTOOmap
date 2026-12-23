import * as THREE from 'three';

// A single stationary pool belongs to the artwork, including when a fish is
// a secondary subject. Its outline is shared with the grass placement pass.
const wet=new Set(['fish','seahorse','betta','anglerfish','swordfish','lotus']);
const pools=new Map(),tau=Math.PI*2,clock={value:0};
const color=hex=>new THREE.Color(hex);
// The winged lotus hangs from a chain with the scales. It has no waterline.
export const hasPool=work=>work.id!=='wix-upload-2026-077'&&work.models.some(code=>wet.has(code));
export function ripplePools(time){clock.value=time;}
function pattern(work){
  let v=0;for(const c of work.id)v=(v*31+c.charCodeAt(0))>>>0;
  return v%5;
}
function outline(a,seed){
  return 1+.063*Math.sin(3*a+seed)+.047*Math.sin(5*a-seed*.56)+.017*Math.cos(9*a+.9*seed);
}
function bank(seed){
  return {rx:1.56+.042*(seed%3),rz:1.15+.059*(seed%4),seed};
}
export function poolSites(works,positions,facesPositiveX){
  const sites=[];
  for(const p of positions){
    const work=works[p.index];
    if(!hasPool(work))continue;
    const yaw=facesPositiveX.has(work.models[0])?Math.PI-p.angle:-Math.PI/2-p.angle;
    const {rx,rz,seed}=bank(pattern(work));
    const c=Math.cos(yaw),s=Math.sin(yaw);
    sites.push({x:p.x,z:p.z,contains(x,z){
      const dx=x-p.x,dz=z-p.z;
      if(Math.abs(dx)>2.25||Math.abs(dz)>2.25)return false;
      const u=(c*dx-s*dz)/rx,v=(s*dx+c*dz)/rz;
      const radius=outline(Math.atan2(v,u),seed)+.165;
      return u*u+v*v<radius*radius;
    }});
  }
  return sites;
}

let material;
function finish(){
  if(material)return material;
  material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.87,side:THREE.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.poolTime=clock;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        attribute float waterMask;
        varying vec3 vPool;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vPool=vec3(position.xz,waterMask);`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 vPool;
        uniform float poolTime;
        float raindrop(vec2 p,float t){
          float wave=fract(t);
          float d=length(p)-wave*1.45;
          return sin(73.*d)*exp(-abs(d)*17.)*(1.-wave)*smoothstep(.0,.09,wave);
        }`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.215,vPool.z);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        float spark=0.;
        if(vPool.z>.0){
          vec2 p=vPool.xy;
          float t=poolTime*.87;
          float wakes=raindrop(p-vec2(.43,.03),t*.49)+raindrop(p+vec2(.66,.34),t*.39+.31);
          vec2 wind=vec2(cos(27.*p.x+17.*p.y-t*2.4+sin(7.*p.y+t)),
            sin(44.*p.y+5.*p.x+t*1.72+.89*cos(12.*p.x)));
          normal=normalize(normal+.067*vPool.z*vec3(wind.x+wakes*2.,wind.y,wakes));
          spark=max(0.,.78*wakes+.26*wind.x+.24*wind.y-.23)*vPool.z;
        }`)
      .replace('#include <opaque_fragment>',`float viewEdge=1.-max(0.,dot(normal,normalize(vViewPosition)));
        outgoingLight+=vPool.z*vec3(.054,.133,.149)*viewEdge*viewEdge+
          vec3(.48,.69,.62)*spark;
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=> 'forest-pool-1';
  return material;
}

function build(seed){
  const {rx,rz}=bank(seed);
  let state=14051+seed*119;
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const positions=[],colors=[],mask=[],indices=[];
  const vertex=(x,y,z,c,f=1,w=0)=>{
    positions.push(x,y,z);colors.push(c.r*f,c.g*f,c.b*f);mask.push(w);
  };
  function grid(rows,n,sample,seam=false){
    const start=mask.length,cols=n+(seam?1:0);
    for(let i=0;i<=rows;i++)for(let j=0;j<cols;j++){
      sample(i/rows,j/n,tau*j/n);
      if(i===rows||j===n)continue;
      const k=start+i*cols+j,l=start+i*cols+(j+1)%cols;
      indices.push(k,l,l+cols,k,l+cols,k+cols);
    }
  }
  const deep=color('#143637'),lagoon=color('#276066'),shallows=color('#4e8174');
  const damp=color('#30332c'),moss=color('#62704b'),gravel=color('#6f6652'),c=deep.clone();
  const edge=(a,r)=>[rx*r*outline(a,seed)*Math.cos(a),rz*r*outline(a,seed)*Math.sin(a)];
  grid(11,68,(r,u,a)=>{
    const [x,z]=edge(a,.96*r);
    c.copy(deep).lerp(lagoon,.68*r+.14*Math.sin(x*7+z*12)*Math.cos(x*4-z*7)+.12)
      .lerp(shallows,Math.pow(r,4)*.86);
    vertex(x,.092+.002*Math.cos(5*x+4*z),z,c,.90+.10*rand(),1);
  });
  // The bank descends into the terrain so it stays seated on a slope.
  grid(7,88,(t,u,a)=>{
    const r=.887+.314*t,[x,z]=edge(a,r);
    const high=Math.sin(t*Math.PI);
    const y=.058+.112*high+.028*Math.cos(23*a)*high-.217*Math.pow(t,3);
    c.copy(damp).lerp(gravel,.42*rand()+high*.21).lerp(moss,t*rand());
    vertex(x,y,z,c,.68+.28*rand());
  });
  const stones=['#5c6458','#697068','#68665c','#736d62','#49594b','#63614e'].map(color);
  for(let i=0;i<61;i++){
    const a=tau*(i+rand()*.72)/61,[x,z]=edge(a,.91+rand()*.206);
    const size=.032+.124*rand()**1.58;
    const stone=stones[Math.floor(rand()*stones.length)];
    grid(5,8,(t,u,angle)=>{
      const h=-Math.cos(t*Math.PI),r=Math.sin(t*Math.PI)*(.91+.18*rand());
      const dx=Math.cos(angle)*r,dz=-Math.sin(angle)*r;
      c.copy(stone).lerp(moss,Math.max(0,h)*.41*rand());
      vertex(x+dx*size,.112+size*h*.76,z+dz*size*.93,c,(.73+.18*rand())*(.78+.23*h));
    });
  }
  const blade=color('#91b556'),leaf=color('#457d48');
  for(let i=0;i<6;i++){
    const a=seed*.73+i*2.391,[x,z]=edge(a,.62+.2*rand()),rad=.08+rand()*.14;
    grid(5,23,(r,u)=>{
      const theta=a+.19+(tau-.38)*u;
      const vein=.5+.5*Math.cos(tau*u*11.5);
      const reach=rad*r*(1-.032*vein);
      c.copy(leaf).lerp(blade,.42*r+.17*vein);
      vertex(x+reach*Math.cos(theta),.109+.012*r*r+.004*Math.cos(theta*3)*r,z+reach*Math.sin(theta)*.87,c);
    },true);
  }
  for(let i=0;i<5;i++){
    const angle=seed*.41+i*1.52+rand()*.4,[x,z]=edge(angle,1.033);
    for(let n=0;n<11;n++){
      const a=n*2.379+i,dx=Math.cos(a),dz=Math.sin(a);
      const h=.14+.41*rand(),lean=.09+.173*rand();
      grid(5,4,(t,u,b)=>{
        const bend=lean*(t*t+.13),width=.022*(1-t*t)+.0008;
        c.copy(leaf).lerp(blade,.82*t);
        vertex(x+bend*dx+width*Math.cos(b)*dz,.125+h*t-.084*t*t+width*.36*Math.sin(b),
          z+bend*dz-width*Math.cos(b)*dx,c,.67+.23*rand());
      });
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setAttribute('waterMask',new THREE.Float32BufferAttribute(mask,1));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  return g;
}

// The one anchored vessel needs its own footprint. Convert the water
// surface and the mirrored eye into ship coordinates using the actual
// model transforms. The remaining basins keep their original material.
let harbour;
const intoShip={value:new THREE.Matrix4()},reflectedEye={value:new THREE.Vector3()};
function harbourMaterial(){
  if(harbour)return harbour;
  const water=finish();
  harbour=water.clone();
  harbour.customProgramCacheKey=()=>'pool-brig-1';
  harbour.onBeforeCompile=(shader,renderer)=>{
    water.onBeforeCompile(shader,renderer);
    shader.uniforms.intoShip=intoShip;
    shader.uniforms.reflectedEye=reflectedEye;
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform mat4 intoShip;
        uniform vec3 reflectedEye;

        // Rough water breaks the reflection into shifting panels of light.
        // Intersect the reflected sightline with each rig's own yard plane.
        float reflectedRig(vec3 p,vec3 ray,float mast,float height,vec2 yard,float ripple){
          vec2 across=vec2(-yard.y,yard.x);
          float d=dot(ray.xz,across);
          if(abs(d)<.002)return 0.;
          float t=-dot(p.xz-vec2(mast,0.),across)/d;
          if(t<0.)return 0.;
          vec3 hit=p+ray*t;
          float v=(hit.y-.755)/(height-.755);
          if(v<0.||v>1.)return 0.;
          float beam=abs(dot(hit.xz-vec2(mast,0.),yard)+.05*v+.035*ripple);
          float row=fract(4.*v);
          float w=(.51-.27*v)*(1.-.134*row);
          float cloth=(1.-smoothstep(w-.04,w+.03,beam))*smoothstep(.04,.16,row)*(1.-smoothstep(.86,.975,row));
          return cloth*(.49+.34*row+.17*ripple);
        }`)
      .replace('#include <opaque_fragment>',`
        if(vPool.z>.93){
          vec3 hullPoint=(intoShip*vec4(vPool.x,.092,vPool.y,1.)).xyz;
          vec3 ray=hullPoint-reflectedEye;
          float along=hullPoint.x;
          float sweepHull=abs(along+.055);
          float beam=.215*(1.-.82*smoothstep(.18,1.13,sweepHull));
          float shift=abs(hullPoint.z)-beam;
          float endFade=1.-smoothstep(.86,1.123,sweepHull);
          float shade=endFade*(1.-smoothstep(.0,.34,shift));
          float undulation=sin(26.*along+44.*hullPoint.z+poolTime*1.76);
          float wave=shift+.022*undulation+.012*sin(15.*along-poolTime*2.);
          float ring=1.-smoothstep(.005,.033,abs(wave-.061));
          ring+=.54*(1.-smoothstep(.004,.024,abs(wave-.161-.032*sin(along*7.-poolTime))));
          float ripple=sin(87.*vPool.y+13.*vPool.x+undulation+poolTime*2.4);
          vec3 displaced=hullPoint+vec3(.03*ripple,0.,.022*undulation);
          float sails=reflectedRig(displaced,ray,-.497,2.371,vec2(.913,.409),ripple);
          sails=max(sails,reflectedRig(displaced,ray,.467,2.174,vec2(.871,.492),ripple));
          outgoingLight*=1.-.56*shade;
          outgoingLight+=vec3(.115,.149,.142)*ring*endFade*(.52+.41*undulation);
          outgoingLight+=vec3(.094,.109,.111)*sails*(1.-shade)*(.73+.23*ripple);
        }
        #include <opaque_fragment>`);
  };
  return harbour;
}

function mooring(mesh,ship){
  mesh.material=harbourMaterial();
  const inverseWater=new THREE.Matrix4();
  mesh.onBeforeRender=(renderer,scene,camera)=>{
    intoShip.value.copy(ship.matrixWorld).invert().multiply(mesh.matrixWorld);
    inverseWater.copy(mesh.matrixWorld).invert();
    const eye=reflectedEye.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverseWater);
    eye.y=.184-eye.y;
    eye.applyMatrix4(intoShip.value);
  };
}

export function poolAtHome(work,group){
  const seed=pattern(work);
  if(!pools.has(seed))pools.set(seed,build(seed));
  const mesh=new THREE.Mesh(pools.get(seed),finish());
  mesh.name='Rive et nénuphars';
  const vessel=group?.children.find(o=>o.userData.animalCode==='sailboat')?.children[0];
  if(vessel)mooring(mesh,vessel);
  return mesh;
}
