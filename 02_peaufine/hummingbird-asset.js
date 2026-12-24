import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';

// Put the raised corneas over the two painted irises, in the normalized
// coordinates of the decoded violet hummingbird from 2024-014.
function hummingbirdEyes(body){
  const r=new Relief();
  for(const d of [-1,1]){
    const y=.66,z=.181;
    r.stud(.133*d,y,z,.022,.048,.050,'#2b2037',19,12);
    r.stud(.141*d,y+.002,z+.002,.019,.042,.043,'#e4bb78',21,12);
    r.stud(.149*d,y+.004,z+.003,.016,.034,.035,'#4e3344',21,12);
    r.stud(.158*d,y+.005,z+.004,.012,.027,.029,'#1b1929',20,12);
    r.stud(.168*d,y+.019,z+.015,.003,.007,.007,'#fff8ed',10,6);
    r.stud(.17*d,y+.008,z+.019,.002,.003,.003,'#e0e0f0',8,5);
    r.branch([[.122*d,.680,.221,.002],[.124*d,.695,.199,.006],
      [.131*d,.697,.161,.005],[.129*d,.681,.119,.003],[.111*d,.673,.071,.0006]],'#d7b3cb',21,6);
    for(let i=0;i<5;i++){
      r.branch([[.136*d,.644-.005*i,.142,.0021],[.138*d,.636-.006*i,.124,.0044],
        [.137*d,.632-.007*i,.096,.0032],[.125*d,.628-.008*i,.059,.0004]],
        i%2?'#ac89ab':'#614c78',12,5);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(r.positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(r.colors,3));
  g.setIndex(r.indices);g.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.23});
  m.name='Hummingbird iris';
  const eyes=new THREE.Mesh(g,m);eyes.userData.motion='bird-eyes';
  body.add(eyes);
}

// The sculpt belongs to the purple hummingbird tattoo only. It loads nearby;
// if its textures or geometry cannot be loaded the original bird is retained.
let promise;
function hummingbirdTemplate(){
  if(!promise){
    promise=Promise.all([
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/loaders/GLTFLoader.js'),
      import('https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/libs/meshopt_decoder.module.js')
    ]).then(async ([{GLTFLoader},{MeshoptDecoder}])=>{
      const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
      const {scene}=await loader.loadAsync(new URL('../assets/models/hummingbird.glb',import.meta.url).href);
      const maps=new Map();
      scene.traverse(object=>{
        if(!object.isMesh || !object.material)return;
        const tint=base=>{
          const material=base.clone();
          if(material.map && material.map.image){
            let map=maps.get(material.map);
            if(!map){
              const original=material.map,image=original.image,canvas=document.createElement('canvas');
              canvas.width=image.width;canvas.height=image.height;
              const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0);
              const pixels=context.getImageData(0,0,canvas.width,canvas.height),data=pixels.data;
              for(let i=0;i<data.length;i+=4){
                const r=data[i],g=data[i+1],b=data[i+2];
                if(g>r*1.06 && g>b*.82){data[i]=Math.min(255,.60*r+.35*g);data[i+1]=g*.46;data[i+2]=Math.min(255,.48*b+.65*g);}
              }
              context.putImageData(pixels,0,0);map=original.clone();map.image=canvas;map.needsUpdate=true;maps.set(original,map);
            }
            material.map=map;
          }
          // The source's very dark base factor and coloured specular map made
          // the bird almost black in the forest. Keep feather detail visible
          // and favour the violet tones of the photographed tattoo.
          material.color.setRGB(1,.72,1);
          if('specularColorMap' in material)material.specularColorMap=null;
          if('specularIntensityMap' in material)material.specularIntensityMap=null;
          if('specularIntensity' in material)material.specularIntensity=.25;
          material.roughness=Math.max(.65,material.roughness);
          material.emissive.setRGB(.03,.014,.045);material.emissiveIntensity=.7;
          return material;
        };
        object.material=Array.isArray(object.material)?object.material.map(tint):tint(object.material);
      });
      const bounds=new THREE.Box3().setFromObject(scene),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
      if(bounds.isEmpty()||!Number.isFinite(size.length())||size.lengthSq()===0)throw new Error('Empty hummingbird');
      const body=scene.getObjectByName('BODY_BODY_0');
      if(body)hummingbirdEyes(body);
      const scale=3.25/Math.max(size.x,size.y,size.z),model=new THREE.Group();
      model.scale.setScalar(scale);model.position.set(-center.x*scale,.35-bounds.min.y*scale,-center.z*scale);model.add(scene);return model;
    }).catch(error=>{console.warn('Detailed hummingbird unavailable; retaining current sculpture.',error);promise=undefined;return null;});
  }
  return promise;
}
export function installHummingbird(group,work){
  if(work.id!=='wix-upload-2024-014')return;
  const pivot=group.children.find(child=>child.userData.animalCode==='bird');
  if(!pivot||pivot.userData.hummingbirdRequested)return;
  const original=pivot.children[0];if(!original)return;
  pivot.userData.hummingbirdRequested=true;
  hummingbirdTemplate().then(template=>{
    if(!template||original.parent!==pivot||!group.parent)return;
    const model=template.clone(true),clock={value:0};
    model.traverse(object=>{
      if(!object.isMesh || object.name!=='BODY_WINGS_0')return;
      const animate=base=>{
        const material=base.clone();
        material.onBeforeCompile=shader=>{
          shader.uniforms.hummingbirdTime=clock;
          // The embedded mesh contains both the tail and two swept wings.
          // Its coordinates are normalized signed shorts in the rest pose.
          // Rotate the normals in exactly the same frame as the feathers.
          shader.vertexShader=shader.vertexShader
            .replace('#include <common>',`#include <common>
              uniform float hummingbirdTime;
              vec3 shoulderOf(vec3 p){
                return vec3(sign(p.x)*.203,.346,.576);
              }
              mat2 turnFeather(float a){
                float c=cos(a),s=sin(a);
                return mat2(c,s,-s,c);
              }
              vec3 hummingStroke(vec3 v,vec3 p){
                float span=length(p-shoulderOf(p));
                float mask=smoothstep(.158,.276,p.y)*smoothstep(.095,.361,span);
                float cycle=hummingbirdTime*15.43-.36*span;
                float beat=.5+.5*sin(cycle);
                float arm=mask*sign(p.x);
                v.xz=turnFeather(arm*(.075+.783*beat))*v.xz;
                v.xy=turnFeather(-arm*(.094+.746*beat))*v.xy;
                v.yz=turnFeather(.144*mask*sin(2.*cycle-.473))*v.yz;
                float rudder=1.-smoothstep(-.94,-.036,p.y);
                v.xz=turnFeather(.069*rudder*sin(hummingbirdTime*2.07))*v.xz;
                return v;
              }`)
            .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
              objectNormal=hummingStroke(objectNormal,position);
              #ifdef USE_TANGENT
                objectTangent=hummingStroke(objectTangent,position);
              #endif`)
            .replace('#include <begin_vertex>',`#include <begin_vertex>
              vec3 joint=position.y<.15?vec3(0.,0.,.298):shoulderOf(position);
              transformed=joint+hummingStroke(position-joint,position);`);
        };
        material.customProgramCacheKey=()=> 'tattoomap-hummingbird-flap-2';return material;
      };
      object.material=Array.isArray(object.material)?object.material.map(animate):animate(object.material);
    });
    group.userData.animatedParts=group.userData.animatedParts.filter(part=>part.object.parent!==original);
    pivot.remove(original);pivot.add(model);group.userData.hummingbirdClock=clock;
  });
}
export function updateHummingbird(group,time){
  if(group.userData.hummingbirdClock)group.userData.hummingbirdClock.value=Number.isFinite(time)?time:0;
}
