import * as THREE from 'three';

// A soft canopy mask baked from the actual stands and a small moving patch
// for contacts. Both are shared by the soil, grass and wildflowers. No shadow
// cameras or extra scene renders are needed.
function mask(size,name){
  const tex=new THREE.DataTexture(new Uint8Array(size*size),size,size,THREE.RedFormat);
  tex.name=name;tex.magFilter=tex.minFilter=THREE.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}
function mark(tex,x,z,rx,rz,strength,angle=0){
  const {data,width:n}=tex.image,r=Math.max(rx,rz),c=Math.cos(angle),s=Math.sin(angle);
  const left=Math.max(0,Math.floor(x-r)),right=Math.min(n-1,Math.ceil(x+r));
  const top=Math.max(0,Math.floor(z-r)),bottom=Math.min(n-1,Math.ceil(z+r));
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
    const u=i+.5-x,v=j+.5-z;
    const d=((c*u-s*v)/rx)**2+((s*u+c*v)/rz)**2;
    if(d>=1)continue;
    const a=strength*(1-d)**2,k=j*n+i;
    data[k]+=Math.round((255-data[k])*a);
  }
}

// Head and torso shadows are broad. The feet need narrower occlusion in
// the grass. Reuse the existing contact mask, including on mobile.
const feet=new WeakMap();
const point=new THREE.Vector3();
const paws=new Set(['dog','pug','cat','tiger','lion','cub']);
function shadePaws(tex,pivot,center,density){
  const piece=pivot.children[0];
  if(!piece)return;
  if(!feet.has(piece)){
    const anchors=[];
    piece.traverse(node=>{
      if(node.isBone&&/^(?:Front|Hind)_Paw_[LR]$/.test(node.name))anchors.push(node);
      else if(/^leg-(front|back)$/.test(node.userData.motion))anchors.push(node);
    });
    feet.set(piece,anchors);
  }
  const width=tex.image.width,half=width*.5;
  const small=pivot.userData.animalCode==='cat';
  for(const foot of feet.get(piece)){
    if(foot.isBone)foot.getWorldPosition(point);
    else{
      // Bend at the same point as the wrist morph. A fixed local point
      // at the toe would swing through the ground as the elbow turns.
      const back=foot.userData.motion==='leg-back';
      const x=back?-.09:-.01,y=back?-.80:-.83,a=foot.rotation.z;
      const dx=.146-x,dy=-1.063-y;
      point.set(x+dx*Math.cos(a)+dy*Math.sin(a),y-dx*Math.sin(a)+dy*Math.cos(a),0);
      foot.localToWorld(point);
    }
    const px=(point.x-center.x)*density+half,pz=(point.z-center.y)*density+half;
    mark(tex,px,pz,(small?.252:.349)*density,(small?.226:.292)*density,.882);
  }
}

export class ForestShade{
  constructor(){
    this.canopy=mask(512,'canopy-shade');
    this.contacts=mask(256,'artwork-contact');
    this.center=new THREE.Vector2();
    this.next=-1;
  }
  bake(stands){
    const tex=this.canopy;
    for(const p of stands){
      const x=256+2*p.x,z=256+2*p.z;
      const span=2*(p.kind===2?4.6:7.9)*p.fullness;
      // Direct light comes over the southern edge of the forest.
      const cx=x-.53*p.sy,cz=z+.71*p.sy;
      mark(tex,x,z,6,6,.67);
      mark(tex,x-.24*p.sy,z+.32*p.sy,2.1,p.sy*.52,.41,.644);
      mark(tex,cx,cz,span*1.5,span*1.9,.37,.644);
      for(let k=0;k<19;k++){
        const a=p.rot+2.4*k,d=span*Math.sqrt((k+1)/19);
        mark(tex,cx+Math.cos(a)*d,cz+Math.sin(a)*d,span*.44,span*.56,.33,a);
      }
    }
    // Cool charcoal and a soft, uneven scorch mark soften the campfire edge.
    mark(tex,256,256,5.7,5.7,.96);
    const a=tex.image.data;
    for(let y=0;y<512;y++)for(let x=0;x<512;x++){
      const k=y*512+x;
      if(a[k])a[k]=Math.round(a[k]*(.84+.16*Math.sin(x*1.37+y*.52)*Math.sin(y*1.89-x*.29)));
    }
    tex.needsUpdate=true;
  }
  update(camera,active,t){
    const {x,z}=camera.position;
    if(t<this.next&&Math.abs(x-this.center.x)<1.5&&Math.abs(z-this.center.y)<1.5)return;
    this.next=t+.055;
    const tex=this.contacts,half=tex.image.width/2,density=half/16;
    this.center.set(Math.round(x*density)/density,Math.round(z*density)/density);
    tex.image.data.fill(0);
    for(const group of active.values()){
      const yaw=group.rotation.y,c=Math.cos(yaw),s=Math.sin(yaw);
      for(const pivot of group.children){
        const p=pivot.position;
        const dx=group.position.x+c*p.x+s*p.z-this.center.x;
        const dz=group.position.z-s*p.x+c*p.z-this.center.y;
        if(Math.abs(dx)>18||Math.abs(dz)>18)continue;
        const px=half+dx*density,pz=half+dz*density;
        const moving=pivot.userData.locomotion;
        const height=pivot.userData.animalBase?.y||0;
        const animal=moving&&height<.3;
        const size=pivot.scale.x*(animal?1.46:1.24)*density/5;
        const yawLocal=yaw+pivot.rotation.y;
        const opacity=height>.32?.24:.52;
        mark(tex,px-.16*density,pz+.22*density,7.3*size,5.7*size,opacity,yawLocal);
        if(height<.3)mark(tex,px,pz,(animal?5.8:3.8)*size,3*size,.59,yawLocal);
        if(animal&&paws.has(pivot.userData.animalCode)&&dx*dx+dz*dz<169){
          shadePaws(tex,pivot,this.center,density);
        }
      }
    }
    tex.needsUpdate=true;
  }
  bind(material,instanced=false){
    const original=material.onBeforeCompile,program=material.customProgramCacheKey();
    const {canopy,contacts,center}=this;
    material.customProgramCacheKey=()=>program+'-canopy1-'+Number(instanced);
    material.onBeforeCompile=function(shader,renderer){
      original.call(this,shader,renderer);
      shader.uniforms.canopyShade={value:canopy};
      shader.uniforms.contactShade={value:contacts};
      shader.uniforms.contactCenter={value:center};
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nvarying vec2 vForestXZ;')
        .replace('#include <project_vertex>',`
          vForestXZ=(modelMatrix*${instanced?'instanceMatrix*':''}vec4(transformed,1.0)).xz;
          #include <project_vertex>`);
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>',`#include <common>
          varying vec2 vForestXZ;
          uniform sampler2D canopyShade,contactShade;
          uniform vec2 contactCenter;`)
        .replace('#include <opaque_fragment>',`
          vec2 canopyUV=vForestXZ/256.0+.5;
          float forest=texture2D(canopyShade,canopyUV).r;
          forest*=1.0-smoothstep(114.0,127.0,max(abs(vForestXZ.x),abs(vForestXZ.y)));
          vec2 localGround=vForestXZ-contactCenter;
          float contact=texture2D(contactShade,localGround/32.0+.5).r;
          contact*=1.0-smoothstep(12.0,15.8,length(localGround));
          outgoingLight*=vec3(1.0)-forest*vec3(.66,.56,.38);
          outgoingLight*=1.0-.81*contact;
          #include <opaque_fragment>`);
    };
  }
}
