import * as THREE from 'three';
import { lightWoodland, underLeaves, sunbeams } from './woodland-light.js?v=1';
import { mossySoil, stoneGeometry, stoneMaterial, plantFerns } from './forest-floor.js?v=2';
import { basin, gardenPond } from './water-garden.js?v=1';
import { frameArtwork, linkedWork, linkedSubject, rememberWork, needsPose, updateArtworkView,
  indexWorks, subjectName, subjectChoices, selectable } from './artwork-view.js?v=24';
import { GroveVisibility, growTree, varyStands } from './groves.js?v=5';
import { Meadow } from './meadow.js?v=6';
import { poolSites } from './pool-detail.js?v=3';
import { ForestShade } from './forest-shade.js?v=2';
import { plantWildflowers } from './wildflowers.js?v=3';
import { treeKind, treeKinds, treeBranch, treeTrunk, trunkMaterials, leafWindow, leafShape } from './tree-varieties.js?v=3';
import { shrubGeometry, shrubSurfaces } from './understory.js?v=3';
import { createSkyEffects } from './sky-effects.js?v=aurora-1';
import { createCampfire } from './campfire.js?v=campfire-5';
import { worldWorks } from '../assets/world-catalog.js?v=2024-5';
import { animateMotif } from './motifs.js?v=organic-detail-140';
import { beginAnimalVisit, animalVisitSeconds } from './animal-behaviors.js?v=animals-19';
import { createPassages } from './passages.js?v=3';
import { createArtworkStream } from './artwork-stream.js?v=37';

const $ = (s) => document.querySelector(s);
const canvas = $('#world');
const isTouch = matchMedia('(pointer: coarse)').matches;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#091b23');
scene.fog = new THREE.FogExp2('#577270', .0128);
const camera = new THREE.PerspectiveCamera(isTouch ? 100 : 67, innerWidth/innerHeight, 0.1, 760);
camera.rotation.order = 'YXZ';
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.3 : 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.35;
renderer.shadowMap.enabled = false;
const hemi = new THREE.HemisphereLight(0xc9e3d5, 0x303d36, 2.2);scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffddab, 2.45);sun.position.set(45,75,-60);scene.add(sun);
const blue = new THREE.DirectionalLight(0x83b9a7, .75);blue.position.set(-60,24,70);scene.add(blue);
const clock = new THREE.Clock();
let simulationTime=0;
const UP = new THREE.Vector3(0,1,0);
const velocity=new THREE.Vector3();
const palette = { forest: '#638a68', garden: '#8b9b68', night: '#575a78' };
const biomes = [
  {id:'forest',name:'FORÊT DES ENCRES',x:0,z:0,color:'#6a9d7d'},
  {id:'garden',name:'JARDIN BOTANIQUE',x:45,z:8,color:'#c2ab70'},
  {id:'night',name:'CRÉPUSCULE MYSTIQUE',x:-45,z:8,color:'#b3a3d3'}
];
// The year comes from the Wix upload record, not the date the tattoo was made.
// The complete catalogue remains available for future additions.
const works = worldWorks;
const matchWorks=indexWorks(works);
let positions=[], forestExclusions=[],viewTrees=[],lowLeaves=[];
const solidRocks=[];
let yaw=0, pitch=0, locked=false, active=false;
let keys={};
let camX=0,camZ=8, bob=0, mobileF=0,mobileR=0;
let interactionArt=null;
let recentVisit=null,pointedArt=null,pointedPart=0;
function pick(pivot){
  const group=pivot.parent,art=works[group.userData.artIndex];
  const i=group.children.indexOf(pivot);
  pointedPart=i>0&&i<art.models.length&&selectable(art,i)?i:0;
  pointedArt=art;
  return art;
}
let toastTimer=0;
const activeMotifs = new Map();
const ray = new THREE.Raycaster();
ray.params.Points.threshold=.045;
const aim = new THREE.Vector2();
const focus = new THREE.Vector3();
// Fixed world coordinates keep every artwork visible as the visitor moves.
const mapScaleX = (190 - 16) / 180, mapScaleZ = (112 - 16) / 180;
const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let menuOpen = false;

function rng(seed=312031){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}const rand=rng();
// Broad, walkable undulations; every object and the visitor use this same height.
const terrain=(x,z)=> 2.2*Math.sin(x*.008)*Math.cos(z*.009)+.65*Math.sin(x*.026)*Math.cos(z*.020)+.26*Math.sin(z*.049+x*.018);
function biomeAt(x,z){let best=biomes[0],d=Infinity;for(const b of biomes){const v=(x-b.x)**2+(z-b.z)**2;if(v<d){d=v;best=b}}return best;}

// Load local, repeatable CC0 textures after the world appears. If an image is
// unavailable, the existing material colours remain visible and usable.
const landscapeLoader=new THREE.TextureLoader(),landscapeMaps=new Map(),foliageJobs=[];
let foliageReady=false;
function applyTexture(material,slot,file,repeat,isColor=false){
  const key=file+'|'+repeat.join(',')+'|'+isColor;
  let pending=landscapeMaps.get(key);
  if(!pending){
    const url=new URL(`../assets/textures/${file}`,import.meta.url).href;
    pending=landscapeLoader.loadAsync(url).then(texture=>{
      texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
      texture.repeat.set(...repeat);
      texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      if(isColor)texture.colorSpace=THREE.SRGBColorSpace;
      return texture;
    }).catch(()=>{landscapeMaps.delete(key);return null;});
    landscapeMaps.set(key,pending);
  }
  pending.then(texture=>{
    if(!texture)return;
    material[slot]=texture;
    material.needsUpdate=true;
  });
}
let skyGroup, updateSkyEffects;
function addSky(){
  skyGroup=new THREE.Group();scene.add(skyGroup);
  const geo=new THREE.SphereGeometry(650,40,24);
  const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{t:{value:0}},vertexShader:`varying vec3 vPos;void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 vPos; void main(){float h=normalize(vPos).y;vec3 top=vec3(.023,.063,.110);vec3 horizon=vec3(.22,.34,.32);vec3 glow=vec3(.49,.36,.27);vec3 col=mix(horizon,top,smoothstep(-.20,.68,h));col=mix(glow,col,smoothstep(-.22,.19,h));gl_FragColor=vec4(col,1.);}`});
  skyGroup.add(new THREE.Mesh(geo,mat));
  const starPositions=[];for(let i=0;i<420;i++){const a=rand()*Math.PI*2,phi=.12+rand()*Math.PI*.48,rr=505;starPositions.push(Math.cos(a)*Math.cos(phi)*rr,Math.sin(phi)*rr,Math.sin(a)*Math.cos(phi)*rr)}
  const starsG=new THREE.BufferGeometry();starsG.setAttribute('position',new THREE.Float32BufferAttribute(starPositions,3));const stars=new THREE.Points(starsG,new THREE.PointsMaterial({color:0xdce7c6,size:1.9,sizeAttenuation:false,transparent:true,opacity:.62,depthWrite:false}));skyGroup.add(stars);
  const moon=new THREE.Mesh(new THREE.SphereGeometry(18,32,20),new THREE.MeshBasicMaterial({color:0xf2e7c3}));moon.position.set(-230,180,-400);skyGroup.add(moon);
  updateSkyEffects=createSkyEffects(skyGroup);
}
function makeGround(){
  const seg=110,size=240;const geo=new THREE.PlaneGeometry(size,size,seg,seg);geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position, colors=[];const c=new THREE.Color();
  // Grass-coloured soil underneath the blades avoids beige gaps at a distance.
  const biomeColors=['#659B43','#84B85C','#659B43'].map(color=>new THREE.Color(color));
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);pos.setY(i,basin(x,z,terrain(x,z)));
    // Blend the three soils instead of drawing hard biome borders.
    c.setRGB(0,0,0);let total=0;
    biomes.forEach((b,j)=>{const weight=1/Math.pow(600+(x-b.x)**2+(z-b.z)**2,2);c.r+=biomeColors[j].r*weight;c.g+=biomeColors[j].g*weight;c.b+=biomeColors[j].b*weight;total+=weight});
    c.multiplyScalar(1/total);const d=Math.sin(x*.13)*Math.sin(z*.19)*.043;c.offsetHSL(0,0,d);colors.push(c.r,c.g,c.b)
  }
  pos.needsUpdate=true;geo.computeVertexNormals();geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const groundMaterial = new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0});
  applyTexture(groundMaterial, 'normalMap', 'ground-normal.jpg', [48,48]);
  groundMaterial.normalScale.set(.42,.42);
  scene.add(new THREE.Mesh(geo,groundMaterial));
  // A low-cost terrain skirt extends under the distant forest. The playable
  // ground stays detailed; this surrounding mesh is never used for navigation.
  const ringPositions=[],ringColors=[],ringUvs=[],ringIndices=[];
  const along=48, across=12, inner=116, outer=350;
  for(let side=0;side<4;side++){
    const start=ringPositions.length/3;
    for(let j=0;j<=across;j++){
      const half=inner+(outer-inner)*j/across;
      for(let i=0;i<=along;i++){
        const edge=(i/along*2-1)*half;
        const x=side===0?half:side===1?-half:edge;
        const z=side===2?half:side===3?-half:edge;
        ringPositions.push(x,terrain(x,z)-.22,z);
        ringUvs.push((x+120)/240,(z+120)/240);
        c.setRGB(0,0,0);let total=0;
        biomes.forEach((b,k)=>{const weight=1/Math.pow(600+(x-b.x)**2+(z-b.z)**2,2);c.r+=biomeColors[k].r*weight;c.g+=biomeColors[k].g*weight;c.b+=biomeColors[k].b*weight;total+=weight});
        c.multiplyScalar(1/total);ringColors.push(c.r,c.g,c.b);
        if(i<along&&j<across){const n=start+j*(along+1)+i;ringIndices.push(n,n+along+1,n+1,n+1,n+along+1,n+along+2)}
      }
    }
  }
  const skirt=new THREE.BufferGeometry();
  skirt.setAttribute('position',new THREE.Float32BufferAttribute(ringPositions,3));
  skirt.setAttribute('color',new THREE.Float32BufferAttribute(ringColors,3));
  skirt.setAttribute('uv',new THREE.Float32BufferAttribute(ringUvs,2));
  skirt.setIndex(ringIndices);skirt.computeVertexNormals();
  // Both orientations are present around the square perimeter.
  const skirtMaterial=groundMaterial.clone();skirtMaterial.side=THREE.DoubleSide;
  // Keep the same texture callbacks as the foreground material.
  applyTexture(skirtMaterial,'normalMap','ground-normal.jpg',[48,48]);
  mossySoil(groundMaterial);
  forestShade.bind(groundMaterial);
  underLeaves(groundMaterial,'soil');
  forestShade.bind(skirtMaterial);
  scene.add(new THREE.Mesh(skirt,skirtMaterial));
}
const groveVisibility=new GroveVisibility();
const forestShade=new ForestShade();
function placeInstanced(geometry,material,count,positionFn){const m=new THREE.InstancedMesh(geometry,material,count);const dummy=new THREE.Object3D();for(let i=0;i<count;i++){const p=positionFn(i);dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.sx||1,p.sy||1,p.sz||1);dummy.rotation.set(p.rx||0,p.rot||0,p.rz||0);if(p.quaternion)dummy.quaternion.copy(p.quaternion);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)}m.instanceMatrix.needsUpdate=true;scene.add(m);return m}

// Select one isolated leaf or pine sprig from each photographic texture atlas.
function foliageGeometry(u0,v0,u1,v1) {
  const geometry = new THREE.PlaneGeometry(1, 1);
  const uv = geometry.attributes.uv;
  for (let i=0; i<uv.count; i++) uv.setXY(i, u0 + uv.getX(i)*(u1-u0), v0 + uv.getY(i)*(v1-v0));
  return geometry;
}

// A cluster is built out of separate textured leaves facing different directions.
// One shared geometry can then be instanced across the whole forest.
function leafClusterGeometry(kind,preferredCount) {
  const random = rng(8675309);
  const sources=[0,1].map(i=>foliageGeometry(...leafWindow(kind,i)));
  const positions=[], normals=[], uvs=[], indices=[], local=[];
  const transform=new THREE.Object3D();
  const leafCount=preferredCount ?? (isTouch?16:22);
  for(let i=0;i<leafCount;i++) {
    const source=sources[i%2];
    const angle=i*2.399963;
    const radius=.18+random()*.7;
    transform.position.set(Math.cos(angle)*radius,(random()-.5)*1.2,Math.sin(angle)*radius);
    transform.rotation.set((random()-.5)*1.3,angle,(random()-.5)*1.5);
    const scale=.59+random()*.45;
    if(kind===2) transform.rotation.x+=.98;
    if(kind===3) transform.rotation.z=Math.PI+transform.rotation.z*.38;
    transform.scale.set(...leafShape(kind,scale,angle));
    transform.updateMatrix();
    const leaf=source.clone();
    // Roll the margins and twist the tip without adding a single triangle.
    // The same four corner normals are interpolated over the photographed leaf.
    if(!preferredCount){
      const {position,normal}=leaf.attributes;
      const roll=kind===2?.16:.49,twist=.22*Math.sin(angle+.7);
      const axis=new THREE.Vector3();
      for(let j=0;j<position.count;j++){
        const x=position.getX(j),y=position.getY(j);
        position.setZ(j,twist*x*y);
        axis.set(-roll*x-twist*y,-.34*y-twist*x,1).normalize();
        normal.setXYZ(j,axis.x,axis.y,axis.z);
      }
    }
    leaf.applyMatrix4(transform.matrix);
    const offset=positions.length/3;
    for(const index of source.index.array) indices.push(offset+index);
    positions.push(...leaf.attributes.position.array);
    normals.push(...leaf.attributes.normal.array);
    uvs.push(...leaf.attributes.uv.array);
    local.push(0,1,1,1,0,0,1,0);
    leaf.dispose();
  }
  for(const source of sources)source.dispose();
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setAttribute('leafLocal',new THREE.Float32BufferAttribute(local,2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}
function foliageMaterial(colorFile,alphaFile,color){
  const material=new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:1,alphaTest:.4});
  const root=new URL('../assets/textures/',import.meta.url);
  // Keep a shaped canopy even on a slow or interrupted connection. The
  // temporary outline uses local leaf coordinates, never a plain rectangle.
  material.onBeforeCompile=shader=>{
    if(material.alphaMap)return;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nattribute vec2 leafLocal;\nvarying vec2 vLeaf;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvLeaf=leafLocal;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec2 vLeaf;')
      .replace('#include <alphatest_fragment>',`
        float blade=1.-abs(2.*vLeaf.y-1.);
        float reach=pow(max(blade,0.),.61)*(.84+.11*sin(vLeaf.y*47.));
        if(abs(2.*vLeaf.x-1.)>reach)discard;
        diffuseColor.rgb*=vec3(.092,.21,.043)*(.41+.72*vLeaf.y);
        #include <alphatest_fragment>`);
  };
  const cover=landscapeLoader.loadAsync(new URL(alphaFile,root).href);
  const tint=landscapeLoader.loadAsync(new URL(colorFile,root).href);
  // Change both slots in one step. This also avoids compiling a separate
  // program for each intermediate combination of diffuse and alpha maps.
  foliageJobs.push(Promise.all([cover,tint]).then(([alpha,map])=>{
    map.colorSpace=THREE.SRGBColorSpace;
    material.map=map;
    material.alphaMap=alpha;
    material.needsUpdate=true;
  }).catch(()=>{}));
  return material;
}
// Partition by species instead of making a separate draw call for each tree.
function plantBatches(trunks,limbs,clusters,wood,leaves,far=false){
  const branch=limbs.length?new THREE.CylinderGeometry(.045,.20,1,7):null;
  // The cut face inside the trunk is always hidden. Keep the outer tip.
  branch?.setDrawRange(0,7*9);
  for(let kind=0;kind<treeKinds.length;kind++){
    const bySpecies=p=>p.kind===kind;
    const stems=trunks.filter(bySpecies),arms=limbs.filter(bySpecies),tufts=clusters.filter(bySpecies);
    if(stems.length)groveVisibility.register(placeInstanced(treeTrunk(kind,far,isTouch),(far?wood.limbs:wood.stems)[kind],stems.length,i=>stems[i]),far?28:16);
    if(arms.length)groveVisibility.register(placeInstanced(branch,wood.limbs[kind],arms.length,i=>arms[i]),17);
    if(!tufts.length)continue;
    const material=kind===2?leaves.needles:leaves.broad;
    const canopy=placeInstanced(leafClusterGeometry(kind,far?11:undefined),material,tufts.length,i=>tufts[i]);
    const tint=new THREE.Color(treeKinds[kind].tone);
    const variation=new THREE.Color();
    for(let i=0;i<tufts.length;i++){
      const p=tufts[i];
      const sunward=Math.sin(p.x*1.7+p.z*.9+p.y);
      variation.copy(tint).multiplyScalar(1.02+.14*sunward);
      variation.r*=1+.075*sunward;variation.b*=1-.078*sunward;
      canopy.setColorAt(i,variation);
    }
    canopy.instanceColor.needsUpdate=true;
    groveVisibility.register(canopy,far?24:13,Infinity,!far);
  }
}
function trees(){
  const treePositions=[];for(let k=0;k<3;k++){const b=biomes[k];const n=k===0?320:260;for(let i=0;i<n;i++){
    const a=rand()*6.283, r=13+Math.sqrt(rand())*54;
    const x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r;
    if (biomeAt(x,z)!==b || Math.abs(x)>90 || Math.abs(z)>85) continue;
    // Reserve each central gallery and arrival point for a clear view.
    if (biomes.some(center => Math.hypot(x-center.x,z-center.z) < 14)) continue;
    if (forestExclusions.some(p => Math.hypot(x-p.x,z-p.z) < 10 || Math.hypot(x-p.entryX,z-p.entryZ) < 8)) continue;
    if(Math.abs(x)<7&&z<40&&z>-70)continue;
    if(Math.abs(x-(b.x+20))<5&&Math.abs(z-(b.z+20))<5)continue;
    treePositions.push({x,y:terrain(x,z),z,biome:k,sx:.9+rand()*.55,sy:24+rand()*14,sz:.9+rand()*.55,rot:rand()*6.28});
  }}
  // Add one neighbour for every existing tree while keeping clearings and paths open.
  const originalTrees=treePositions.slice();
  for (const parent of originalTrees) {
    const b=biomes[parent.biome];
    let added=false;
    for (let attempt=0; attempt<160 && !added; attempt++) {
      const angle=rand()*Math.PI*2;
      const distance=attempt<100 ? 2.5+rand()*3 : .05+rand()*2.45;
      const x=parent.x+Math.cos(angle)*distance, z=parent.z+Math.sin(angle)*distance;
      if (biomeAt(x,z)!==b || Math.abs(x)>90 || Math.abs(z)>85) continue;
      if (biomes.some(center => Math.hypot(x-center.x,z-center.z) < 14)) continue;
      if (forestExclusions.some(p => Math.hypot(x-p.x,z-p.z) < 10 || Math.hypot(x-p.entryX,z-p.entryZ) < 8)) continue;
      if (Math.abs(x)<7 && z<40 && z>-70) continue;
      if (Math.abs(x-(b.x+20))<5 && Math.abs(z-(b.z+20))<5) continue;
      if (treePositions.some(existing => Math.hypot(x-existing.x,z-existing.z) < 1.5)) continue;
      treePositions.push({x,y:terrain(x,z),z,biome:parent.biome,sx:.9+rand()*.55,sy:24+rand()*14,sz:.9+rand()*.55,rot:rand()*6.28});
      added=true;
    }
  }
  const stands=varyStands(treePositions,originalTrees.length,(x,z,k)=>{
    const b=biomes[k];
    return Math.abs(x)<=90 && Math.abs(z)<=85 && biomeAt(x,z)===b &&
      !biomes.some(c=>Math.hypot(x-c.x,z-c.z)<14) &&
      !(Math.abs(x)<7 && z<40 && z>-70) &&
      !(Math.abs(x-b.x-20)<5 && Math.abs(z-b.z-20)<5) &&
      !forestExclusions.some(p=>Math.hypot(x-p.x,z-p.z)<10 || Math.hypot(x-p.entryX,z-p.entryZ)<8);
  },terrain);
  const wood=trunkMaterials(()=>{
    const tmat=new THREE.MeshStandardMaterial({color:0xd8cbb7,roughness:1});
    applyTexture(tmat, 'map', 'bark.jpg', [1,2], true);
    applyTexture(tmat, 'normalMap', 'bark-normal.jpg', [1,2]);
    tmat.normalScale.set(.55,.55);
    return tmat;
  });
  // Each branch supports multiple clusters of distinct leaves, with no solid crown.
  const limbs=[],leafClusters=[], understoryRandom=rng(440591);
  const branchesPerTree=isTouch?12:17;
  // Keep the later meadow, rock and shrub placement stream unchanged.
  // The original canopy used 3 tufts of 4 random values per branch.
  for(let i=0;i<treePositions.length*branchesPerTree*12;i++)rand();
  const foliageRandom=rng(214763);
  for (const p of stands) {
    const kind=treeKind(p.x,p.z);
    growTree(p,kind);
    const [wide,high,deep]=treeKinds[kind].leaf;
    const branches=Math.round(branchesPerTree*p.fullness);
    for(let i=0;i<branches;i++) {
      const {angle,height,direction}=treeBranch(p,i,kind);
      const center=new THREE.Vector3(p.x,p.y+height,p.z).addScaledVector(direction,.5);
      limbs.push({kind,x:center.x,y:center.y,z:center.z,sx:1,sy:direction.length(),sz:1,quaternion:new THREE.Quaternion().setFromUnitVectors(UP,direction.clone().normalize())});
      for(const fraction of [.55,.82,1.04]) {
        const size=(1.35+foliageRandom()*.45)*Math.sqrt(p.fullness);
        leafClusters.push({kind,x:p.x+direction.x*fraction,y:p.y+height+direction.y*fraction,z:p.z+direction.z*fraction,
          sx:size*p.sx*wide,sy:size*high,sz:size*p.sz*deep,rot:angle+foliageRandom()*1.2,rx:(foliageRandom()-.5)*.4,rz:(foliageRandom()-.5)*.4});
      }
      if(kind===3){
        // Hang narrow leaves in curtains under the arched outer branches.
        leafClusters.push({kind,x:p.x+direction.x,y:p.y+height+direction.y-1.66,z:p.z+direction.z,
          sx:1.18,sy:2.6,sz:1.18,rot:angle});
      }else if(kind===2 && i%2===0){
        leafClusters.push({kind,x:p.x+direction.x*.26,y:p.y+height,z:p.z+direction.z*.26,
          sx:1.55,sy:1.35,sz:1.55,rot:angle});
      }
    }
    // Low foliage grows around trunks, but stays outside every artwork and entrance.
    // It fills the forest between the ground and the tall canopy without flat panels.
    for(let i=0;i<4;i++) {
      const angle=p.rot+i*2.399963, distance=1.0+understoryRandom()*2.4;
      const x=p.x+Math.cos(angle)*distance, z=p.z+Math.sin(angle)*distance;
      if (forestExclusions.some(work => Math.hypot(x-work.x,z-work.z)<7.5 || Math.hypot(x-work.entryX,z-work.entryZ)<6)) continue;
      if (Math.abs(x)<7 && z<40 && z>-70) continue;
      const size=1.8+understoryRandom()*.8;
      leafClusters.push({kind,x,y:terrain(x,z)+1.7+i*.95,z,sx:size,sy:size*.9,sz:size,rot:angle});
    }
    // A leafy apex closes the canopy without replacing it with an opaque mass.
    const top=kind===2?1.14:1.8;
    leafClusters.push({kind,x:p.x,y:p.y+p.sy*.97,z:p.z,sx:top*p.sx,sy:kind===2?2.25:1.5,sz:top*p.sz,rot:p.rot});
  }
  for(const material of [...wood.limbs,...wood.stems])underLeaves(material,'bark',true);
  const leaves={
    broad:foliageMaterial('leaves.jpg','leaves-alpha.png',0xc6d9b8),
    needles:foliageMaterial('needles.jpg','needles-alpha.png',0xc3e1cd)
  };
  for(const material of Object.values(leaves))underLeaves(material,'leaves',true);
  horizonForest(wood,leaves,limbs);
  plantBatches(stands,limbs,leafClusters,wood,leaves);
  viewTrees=stands;
  lowLeaves=leafClusters.filter(p=>p.y-p.sy<7.4);
  forestShade.bake(stands);
  const pools=poolSites(works,positions,facesPositiveX);
  meadow=new Meadow(scene,isTouch,terrain,rng,pools);
  forestShade.bind(meadow.primary.mesh.material);
  underLeaves(meadow.primary.mesh.material,'meadow');
  plantWildflowers({pools,biomes,rand,terrain,placeInstanced,visibility:groveVisibility,wind:meadow.time,shade:forestShade,cluster:rng(57221),touch:isTouch});
}
let meadow;
// A deep belt of full-height trees continues beyond the walkable map. Low and
// middle foliage matters here: tall bare trunks alone leave a visible empty horizon.
function horizonForest(wood,leaves,limbs){
  const random=rng(880167), distantTrunks=[], distantLeaves=[];
  for(let row=0;row<4;row++){
    const half=105+row*19, count=54+row*8;
    for(let side=0;side<4;side++) for(let i=0;i<count;i++){
      const p=((i+random())/count*2-1)*half;
      const edge=half+(random()-.5)*8;
      const x=side===0?edge:side===1?-edge:p;
      const z=side===2?edge:side===3?-edge:p;
      const y=terrain(x,z), kind=treeKind(x,z), width=.8+random()*.55;
      const trunk=growTree({x,y,z,sx:width,sz:width,rot:random()*Math.PI*2},kind,true);
      const height=trunk.sy;
      distantTrunks.push(trunk);
      for(let crown=0;crown<4;crown++){
        const angle=crown*2.399963+random()*.5;
        const spread=crown===3?0:(2.0+random())*(kind===2?1-crown*.26:1);
        const size=(3.1+random()*1.2)*(kind===2?1-crown*.15:1);
        distantLeaves.push({kind,x:x+Math.cos(angle)*spread,y:y+height*(.70+crown*.085),z:z+Math.sin(angle)*spread,
          sx:size*width,sy:size*.85,sz:size*width,rot:angle});
      }
      // Stagger clusters from eye level to the crown. Their overlapping leaf
      // geometry blocks the pale horizon while retaining visible depth and gaps.
      for(let layer=0;layer<6;layer++){
        const angle=layer*2.399963+random()*.7;
        const spread=1.4+random()*2.4, size=3.8+random()*1.8;
        const level=2.2+layer*3.0+random()*1.0;
        distantLeaves.push({kind,x:x+Math.cos(angle)*spread,y:y+level,z:z+Math.sin(angle)*spread,
          sx:size*width,sy:size*.82,sz:size*width,rot:angle});
        if(layer%2===1){
          const direction=new THREE.Vector3(Math.cos(angle)*(spread+1),1.4,Math.sin(angle)*(spread+1));
          const center=new THREE.Vector3(x,y+level-1,z).addScaledVector(direction,.5);
          limbs.push({kind,x:center.x,y:center.y,z:center.z,sx:.75,sy:direction.length(),sz:.75,
            quaternion:new THREE.Quaternion().setFromUnitVectors(UP,direction.normalize())});
        }
      }
    }
  }
  plantBatches(distantTrunks,[],distantLeaves,wood,leaves,true);
}
// Quiet paths and clustered understory give the landscapes depth without individual draw calls.
function landscapeDetails(){
  const shrubMaterial=new THREE.MeshStandardMaterial({...shrubSurfaces(),vertexColors:true,side:THREE.DoubleSide,roughness:.78});
  const rockColors=[0x6a7161,0x99917c,0x686578];
  const shrubColors=[0x50815a,0x8ea75e,0x69678a];
  for(let k=0;k<3;k++){
    const b=biomes[k],rocks=[],shrubs=[];
    for(let i=0;i<145;i++){
      const a=rand()*Math.PI*2,r=12+Math.sqrt(rand())*48;
      const x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r;
      if (biomeAt(x,z)!==b || Math.abs(x)>90 || Math.abs(z)>85) continue;
      if (positions.some(p => Math.hypot(x-p.x,z-p.z) < 5 || Math.hypot(x-p.entryX,z-p.entryZ) < 4)) continue;
      const q=.35+rand()*1.15;
      const stone={x,y:terrain(x,z)+q*.20,z,sx:q*(1+rand()),sy:q*.5,sz:q,rot:rand()*6.28};
      rocks.push(stone);
      solidRocks.push(stone);
    }
    for(let i=0;i<245;i++){
      const a=rand()*Math.PI*2,r=12+Math.sqrt(rand())*48;
      const x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r,q=.45+rand()*.8;
      if (biomeAt(x,z)!==b || Math.abs(x)>90 || Math.abs(z)>85) continue;
      if (positions.some(p => Math.hypot(x-p.x,z-p.z) < 5 || Math.hypot(x-p.entryX,z-p.entryZ) < 4)) continue;
      shrubs.push({x,y:terrain(x,z)+q*.55,z,sx:q*1.35,sy:q*.7,sz:q,rot:rand()*6.28});
    }
    if(rocks.length){
      const rock=stoneMaterial(rockColors[k]);
      forestShade.bind(rock,true);
      underLeaves(rock,'bark',true);
      groveVisibility.register(placeInstanced(stoneGeometry(k),rock,rocks.length,i=>rocks[i]),12);
    }
    const foliage=shrubMaterial.clone();
    foliage.color.setHex(shrubColors[k]);
    underLeaves(foliage,'leaves',true);
    if(shrubs.length){
      const batch=placeInstanced(shrubGeometry(rng(534+k),isTouch),foliage,shrubs.length,i=>shrubs[i]);
      const tint=new THREE.Color(),random=rng(786+k);
      for(let j=0;j<shrubs.length;j++){
        const light=.75+random()*.43,hue=random();
        batch.setColorAt(j,tint.setRGB(light*(.64+.57*hue),light,light*(1.15-.5*hue)));
      }
      groveVisibility.register(batch,7,Infinity,true,shrubGeometry(rng(534+k),isTouch,true),isTouch?13:19);
    }
  }
}
const atmosphere={
  forest:{fog:0x577270,sky:0x091b23,sun:0xffddab,hemi:0xc9e3d5,exposure:1.35},
  garden:{fog:0x89927c,sky:0x233b3a,sun:0xffdfa7,hemi:0xf3e7c8,exposure:1.48},
  night:{fog:0x444c6a,sky:0x10172f,sun:0xb4bee7,hemi:0xaab6dc,exposure:1.12}
};
const atmosphereColors={fog:new THREE.Color(),sky:new THREE.Color(),sun:new THREE.Color(),hemi:new THREE.Color()};
function updateAtmosphere(delta){
  const a=atmosphere[biomeAt(camX,camZ).id],blend=1-Math.exp(-delta*.6);
  lightWoodland(meadow.time.value,a===atmosphere.night,delta);
  scene.fog.color.lerp(atmosphereColors.fog.set(a.fog),blend);
  scene.background.lerp(atmosphereColors.sky.set(a.sky),blend);
  sun.color.lerp(atmosphereColors.sun.set(a.sun),blend);
  hemi.color.lerp(atmosphereColors.hemi.set(a.hemi),blend);
  renderer.toneMappingExposure=THREE.MathUtils.lerp(renderer.toneMappingExposure,a.exposure,blend);
}
function landmarks(){
  const shore=gardenPond({scene,terrain,placeInstanced,shade:forestShade,wind:meadow.time,random:rng(4621)});
  const ferns=plantFerns({trees:viewTrees,shore,works:positions,wind:meadow.time,terrain,placeInstanced,
    visibility:groveVisibility,shade:forestShade,touch:isTouch,random:rng(8521)});
  underLeaves(ferns.material,'bark',true);
  // Moonglow under darker sector.
  const lamp=new THREE.PointLight(0x9887bd,70,55);lamp.position.set(-45,15,8);scene.add(lamp);
  const lamp2=new THREE.PointLight(0xd9af84,50,45);lamp2.position.set(45,9,8);scene.add(lamp2);
}

function makeFireflies(){
  const count=260,positions=new Float32Array(count*3),phase=new Float32Array(count);
  for(let i=0;i<count;i++){
    const b=biomes[i%3],a=rand()*Math.PI*2,r=8+rand()*48;
    const x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r;
    positions[i*3]=x;positions[i*3+1]=terrain(x,z)+2+rand()*7;positions[i*3+2]=z;
    phase[i]=rand()*Math.PI*2;
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geometry.setAttribute('flashPhase',new THREE.BufferAttribute(phase,1));
  geometry.computeBoundingSphere();geometry.boundingSphere.radius+=1.2;
  const material=new THREE.PointsMaterial({color:0xffdf7a,size:.75,transparent:true,
    blending:THREE.AdditiveBlending,depthWrite:false});
  material.onBeforeCompile=shader=>{
    shader.uniforms.flashTime=meadow.time;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        uniform float flashTime;
        attribute float flashPhase;
        varying float vPulse;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        float ph=flashPhase;
        float drift=flashTime*(.55+.13*sin(ph*5.))+ph;
        transformed+=vec3(.58*cos(.63*drift+ph),.38*sin(drift),.47*sin(.78*drift-ph));`)
      .replace('#include <project_vertex>',`#include <project_vertex>
        float blink=.5+.5*cos(flashTime*(2.12+.55*sin(ph*4.))+ph);
        vPulse=(.17+.83*blink*blink*blink)*smoothstep(.85,3.1,-mvPosition.z)
          *(1.-smoothstep(35.,68.,-mvPosition.z));`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying float vPulse;')
      .replace('#include <opaque_fragment>',`
        vec2 spot=gl_PointCoord*2.-1.;
        float r2=dot(spot,spot);
        float core=exp(-35.*r2);
        float glow=.31*exp(-5.8*r2);
        diffuseColor.a*=vPulse*(core+glow)*(1.-smoothstep(.68,1.,r2));
        outgoingLight=mix(vec3(1.,.61,.07),vec3(1.,.95,.62),core);
        #include <opaque_fragment>`);
  };
  scene.add(new THREE.Points(geometry,material));
}
const botanical = new Set(['rose', 'flower', 'flowers', 'blossom', 'blossomBranch', 'floweringBranch', 'lotus', 'sunflower', 'palm', 'branch', 'redRose']);
const aquatic = new Set(['fish', 'betta', 'anglerfish', 'seahorse', 'swordfish']);
const wild = new Set(['tiger', 'lion', 'gorilla', 'cat', 'dog', 'pug', 'bear', 'cub', 'teddy', 'bird', 'raptor', 'eagle', 'owl', 'butterfly', 'moth', 'snake', 'turtle']);
const facesPositiveX = new Set(['tiger', 'lion', 'cat', 'dog', 'pug', 'gorilla', 'snake', 'turtle']);

function habitat(work) {
  const primary = work.models[0];
  if (botanical.has(primary) || aquatic.has(primary)) return biomes[1];
  return wild.has(primary) ? biomes[0] : biomes[2];
}

function createPositions() {
  const counts = new Map();
  const placed = [];
  positions = works.map((work, index) => {
    const biome = habitat(work);
    const ordinal = counts.get(biome.id) || 0;
    counts.set(biome.id, ordinal + 1);
    // Give every work and its approach space, even where the sectors meet.
    for (let attempt = 0; attempt < 600; attempt++) {
      const step = ordinal + attempt;
      const radius = 15 + Math.sqrt(step) * 1.9;
      const angle = step * 2.399963 + biomes.indexOf(biome) * 0.7;
      const x = biome.x + Math.cos(angle) * radius;
      const z = biome.z + Math.sin(angle) * radius;
      const entryX = x - Math.cos(angle) * 6.5;
      const entryZ = z - Math.sin(angle) * 6.5;
      if (biomeAt(x,z) !== biome || Math.abs(x)>80 || Math.abs(z)>80) continue;
      if (placed.some(p => Math.hypot(x-p.x,z-p.z)<9 ||
          Math.hypot(entryX-p.x,entryZ-p.z)<5 ||
          Math.hypot(x-p.entryX,z-p.entryZ)<5)) continue;
      const point = {index, x, z, y:terrain(x,z), biome:biome.id, angle, entryX, entryZ};
      placed.push(point);
      return point;
    }
    throw new Error('Impossible de placer toutes les œuvres dans la carte.');
  });
  forestExclusions=positions.map(point=>({...point}));
  // Position original encounters around the fire while retaining their IDs and photos.
  const companions=['wix-upload-2026-035','wix-upload-2026-037','wix-upload-2026-068','wix-upload-2026-071'];
  companions.forEach((id,i)=>{
    const index=works.findIndex(work=>work.id===id);
    if(index<0) return;
    const point=positions[index],angle=.35+i*Math.PI/2,x=Math.cos(angle)*8,z=Math.sin(angle)*8;
    Object.assign(point,{x,z,y:terrain(x,z),biome:'forest',angle,
      entryX:x+Math.cos(angle)*6.5,entryZ:z+Math.sin(angle)*6.5,campfire:true});
  });
}

let stream;
function refreshMotifs(preferredIndex=null){
  stream.scan(camX,camZ,yaw,prefersReducedMotion.matches?0:simulationTime,preferredIndex);
}

const hitCandidates=[],hits=[],toFocus=new THREE.Vector3();
// Read the visible mesh first, with a small target around openwork and thin stems.
function artworkAt(ndc) {
  ray.setFromCamera(ndc, camera);
  ray.far = 13;
  hitCandidates.length=hits.length=0;
  // A broad phase per pivot also works when an animal has left its home
  // clearing. Only nearby, intersected bounds need a skinned triangle test.
  for(const group of activeMotifs.values())if(group.visible)for(const pivot of group.children){
    focus.setFromMatrixPosition(pivot.matrixWorld);
    const radius=4.1*Math.max(1,pivot.scale.x);
    if(focus.distanceToSquared(camera.position)<(ray.far+radius)**2&&ray.ray.distanceSqToPoint(focus)<radius*radius)
      hitCandidates.push(pivot);
  }
  const hit=ray.intersectObjects(hitCandidates,true,hits)[0];
  if (hit) {
    let node = hit.object;
    while(node?.parent&&node.parent.userData.artIndex===undefined)node=node.parent;
    if(node?.parent)return pick(node);
  }
  let bestDistance = ray.far;
  let found = null;
  for (const pivot of hitCandidates) {
    const group=pivot.parent;
    focus.setFromMatrixPosition(pivot.matrixWorld);
    focus.y+=pivot===group.children[0]?(group.userData.focusHeight||1.15):1.15*pivot.scale.x;
    const distance = camera.position.distanceTo(focus);
    if (distance < bestDistance && toFocus.copy(focus).sub(camera.position).dot(ray.ray.direction) > 0 &&
        ray.ray.distanceSqToPoint(focus) < 0.42 ** 2) {
      bestDistance = distance;
      found = pivot;
    }
  }
  return found?pick(found):null;
}

function getNearest() {
  // An animal (or a flower behind a moving wing) can cross the sight as
  // the visitor arrives. Keep the chosen photo until they look or step away.
  if(recentVisit&&
     Math.hypot(camX-recentVisit.camX,camZ-recentVisit.camZ)<.063&&
     Math.abs(yaw-recentVisit.yaw)+Math.abs(pitch-recentVisit.pitch)<.035){
    const {point,part}=recentVisit;
    const focus=point.movers[part]||point.movers[point.leader];
    // The reticle can fall in the gap between two subjects. Keep the
    // selection as long as the chosen group is still right in front.
    if(simulationTime<recentVisit.until||!focus||
       Math.hypot(focus.x-point.x,focus.z-point.z)<1.65){
      pointedPart=part;
      pointedArt=works[point.index];
      return pointedArt;
    }
  }
  const hit=artworkAt(aim.set(0,0));
  if(hit) return hit;
  if(recentVisit && simulationTime<recentVisit.until && Math.hypot(camX-recentVisit.point.x,camZ-recentVisit.point.z)<14)
  {
    pointedPart=recentVisit.part;
    pointedArt=works[recentVisit.point.index];
    return pointedArt;
  }
  return null;
}

function inspect(art){
  if(!art)return;
  const part=pointedArt===art?pointedPart:0;
  rememberWork(art,part);
  stopMovement();
  document.exitPointerLock?.();
  $('#detailTitle').textContent=art.title;
  $('#detailYear').textContent=art.year||'—';
  $('#detailDescription').textContent=art.description||'Une œuvre de Melisa Fortin.';
  $('#detailCategory').textContent=art.category||'Tatouage';
  $('#detailPhoto').src=art.image;$('#detailPhoto').alt=art.title;
  const nav=$('#detailSubjects'),choices=subjectChoices(art);
  nav.replaceChildren();
  nav.hidden=!choices.length;
  if(choices.length){
    const label=document.createElement('span');
    label.textContent='VOIR EN 3D';
    nav.append(label);
    const point=positions[works.indexOf(art)];
    for(const i of choices){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=subjectName(art,i);
      button.setAttribute('aria-current',String(i===part));
      button.onclick=()=>{
        hideDetails();
        if(isTouch)explorePanel.open=false;
        visitMotif(point,true,i);
        showToast(button.textContent+' · '+art.year);
      };
      nav.append(button);
    }
  }
  $('#details').hidden=false;
  $('#details .detail-sheet').scrollTop=0;
}

function hideDetails(){$('#details').hidden=true}
function hideHelp(){$('#help').hidden=true}
function showToast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3800)}
function visitMotif(point,share=true,part=0) {
  if (!point) return;
  const biome = biomes.find(b => b.id === point.biome);
  const angle = Math.atan2(point.z - biome.z, point.x - biome.x);
  const approach = point.campfire ? 1 : -1;
  const work=works[point.index];
  if(share)rememberWork(work,part);
  const pose=point.movers[part]||point.movers[point.leader];
  camX = (pose?.x ?? point.x) + Math.cos(angle) * 6.5 * approach;
  camZ = (pose?.z ?? point.z) + Math.sin(angle) * 6.5 * approach;
  refreshMotifs(point.index);
  const group = activeMotifs.get(point.index);
  if(group)animateMotif(group,prefersReducedMotion.matches?0:simulationTime,camera.position);
  const {target,x,z,clearance}=frameArtwork(camera,group,point,work,viewTrees,positions,part,lowLeaves);
  const arrival=passages.arrive(x,z,target);
  camX=arrival.x;camZ=arrival.z;
  if(active&&!prefersReducedMotion.matches)beginAnimalVisit(work,part,simulationTime);
  const distance = Math.max(.1,Math.hypot(camX-target.x,camZ-target.z));
  yaw = Math.atan2(camX - target.x, camZ - target.z);
  pitch = Math.atan2(target.y - terrain(camX,camZ) - 1.85, distance);
  camera.position.set(camX, terrain(camX,camZ) + 1.85, camZ);
  recentVisit={part,point:{...point,x:target.x,z:target.z},until:simulationTime+animalVisitSeconds,
    camX,camZ,yaw,pitch};
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  camera.updateMatrixWorld();
  groveVisibility.openSight(camera.position,target,clearance);
  group?.updateMatrixWorld(true);
  interactionArt=active?getNearest():null;
  interaction.hidden=!interactionArt;
  if(interactionArt)nearTitle.textContent=part&&interactionArt===work?
    subjectName(work,part)+' · '+work.title:interactionArt.title;
  updateLocation();
  drawMiniMap();
}

function updateLocation(){
  $('#coords').textContent=`X ${Math.round(camX)} · Z ${Math.round(camZ)}`;
}
const companionMarker=new THREE.Vector3();
let mapVisit=null;
function drawMiniMap(){
  const can=$('#minimap'),ctx=can.getContext('2d'),w=can.width,h=can.height;
  ctx.clearRect(0,0,w,h);ctx.fillStyle='rgba(7,26,24,.65)';ctx.fillRect(0,0,w,h);
  for(let x=0;x<=w;x+=23){ctx.strokeStyle='rgba(183,200,176,.09)';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}
  for(let y=0;y<=h;y+=22){ctx.strokeStyle='rgba(183,200,176,.09)';ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
  const tx=x=>w/2+x*mapScaleX,ty=z=>h/2+z*mapScaleZ;
  for(let i=0;i<positions.length;i++){const p=positions[i],x=tx(p.mapX),y=ty(p.mapZ);if(x<0||x>w||y<0||y>h)continue;ctx.fillStyle='rgba(233,215,164,.82)';ctx.beginPath();ctx.arc(x,y,2.4,0,Math.PI*2);ctx.fill()}
  mapVisit=null;
  if(recentVisit?.part){
    const pivot=activeMotifs.get(recentVisit.point.index)?.children[recentVisit.part];
    if(pivot){
      pivot.getWorldPosition(companionMarker);
      const x=tx(companionMarker.x),y=ty(companionMarker.z);
      ctx.strokeStyle='#fff1cf';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(x,y,4.6,0,Math.PI*2);ctx.stroke();
      ctx.lineWidth=1;mapVisit=recentVisit;
    }
  }
  ctx.save();ctx.translate(tx(camX),ty(camZ));ctx.rotate(-yaw);ctx.fillStyle='#d0efae';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(-5,5);ctx.lineTo(5,5);ctx.closePath();ctx.fill();ctx.restore();
}
function searchResults() {
  const input = $('#search');
  const term = input.value.trim();
  const out = $('#results');
  out.replaceChildren();
  out.hidden = !term && !menuOpen;
  $('#searchCount').textContent = '';
  if (out.hidden) return;
  const matches=matchWorks(term);
  $('#searchCount').textContent = matches.length;
  for (const {work,i,part} of matches) {
    const button = document.createElement('button');
    button.textContent = work.title;
    const small = document.createElement('small');
    small.textContent = part?subjectName(work,part)+' · '+work.year:work.category;
    button.append(small);
    button.onclick = () => {
      visitMotif(positions[i],true,part);
      if(isTouch)explorePanel.open=false;
      input.value = '';
      input.blur();
      menuOpen = false;
      searchResults();
      if(!interactionArt)showToast(part?subjectName(work,part)+' · '+work.title:work.title);
    };
    out.append(button);
  }
  if (!matches.length) out.textContent = 'Aucun tatouage trouvé.';
}

function setupMap() {
  const map = $('#minimap');
  map.onclick = event => {
    const bounds = map.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * map.width / mapScaleX;
    const z = ((event.clientY - bounds.top) / bounds.height - 0.5) * map.height / mapScaleZ;
    if(mapVisit&&Math.hypot((companionMarker.x-x)*mapScaleX,(companionMarker.z-z)*mapScaleZ)<6){
      visitMotif(positions[mapVisit.point.index],true,mapVisit.part);
      if(isTouch)explorePanel.open=false;
      return;
    }
    let target;
    let threshold = 9;
    for (const point of positions) {
      const distance = Math.hypot((point.mapX - x) * mapScaleX, (point.mapZ - z) * mapScaleZ);
      if (distance < threshold) { target = point; threshold = distance; }
    }
    if (target) {
      visitMotif(target);
      if(isTouch)explorePanel.open=false;
      showToast(works[target.index].title);
    }
  };
  $('#catalogBtn').onclick = () => {
    inputCatalog();
  };
  function inputCatalog() {
    document.exitPointerLock?.();
    menuOpen = !menuOpen;
    $('#search').value = '';
    searchResults();
    if (menuOpen) $('#search').focus();
  }
}

let resetTouch=null;
function stopMovement(){
  keys={};
  resetTouch?.();
}
function setupEvents(){
  const lockPointer = () => canvas.requestPointerLock?.()?.catch(() => {});
  $('#enter').disabled = false;
  $('#enter').onclick = () => {
    $('#intro').hidden = true;
    active = true;
    // Reacquire an animal that wandered during the welcome screen.
    visitMotif(startPoint,false,startPart);
    if (!isTouch) lockPointer();
  };
  canvas.addEventListener('click', event => {
    if (!active || !$('#details').hidden || !$('#help').hidden || touchWasDrag) return;
    const bounds = canvas.getBoundingClientRect();
    const ndc = locked ? aim.set(0,0) : aim.set(
      (event.clientX - bounds.left) / bounds.width * 2 - 1,
      1 - (event.clientY - bounds.top) / bounds.height * 2);
    const work = artworkAt(ndc);
    if (work) inspect(work);
    else if (!isTouch && !locked) lockPointer();
  });
  document.addEventListener('pointerlockchange',()=>locked=document.pointerLockElement===canvas);
  document.addEventListener('mousemove',e=>{if(!locked||!active||!$('#details').hidden)return;yaw-=e.movementX*.00225;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.00225,-1.35,1.35)});
  document.addEventListener('keydown',e=>{
    if (e.code === 'Escape') {
      if (document.pointerLockElement) document.exitPointerLock?.();
      hideDetails(); hideHelp(); menuOpen = false; $('#search').value = ''; searchResults(); $('#search').blur();
      return;
    }
    if (!active || !$('#details').hidden || !$('#help').hidden || e.target instanceof HTMLInputElement) return;
    keys[e.code]=true;
    if(e.code==='KeyE'&&active&&$('#details').hidden&&$('#help').hidden)inspect(interactionArt||getNearest());
  });
  document.addEventListener('keyup',e=>{keys[e.code]=false});
  addEventListener('blur',stopMovement);
  addEventListener('pagehide',stopMovement);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMovement()});
  $('#search').addEventListener('input',searchResults);
  $('#fullscreen').onclick=()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.()};
  $('#helpBtn').onclick=()=>{stopMovement();document.exitPointerLock?.();$('#help').hidden=false};
  $('#helpDim').onclick=$('#closeHelp').onclick=$('#helpOkay').onclick=hideHelp;
  $('#closeDetails').onclick=$('#closeDim').onclick=hideDetails;
  $('#mobileInspect').onclick=()=>inspect(interactionArt||getNearest());
  addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,isTouch?1.3:1.75))});
  setupMap();
  if(isTouch)resetTouch=setupTouch();
}
let touchWasDrag = false;
function setupTouch(){
  $('#mobileControls').hidden=false;
  $('#interaction strong').textContent='EXAMINER';
  interaction.setAttribute('role','button');
  interaction.tabIndex=0;
  interaction.onclick=()=>inspect(interactionArt);
  interaction.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();inspect(interactionArt);}
  };
  const joy=$('#joystick'),knob=$('#knob');
  let joyId=null,lookId=null,lastX=0,lastY=0,startX=0,startY=0;
  // Limit native gesture suppression to the controls. In particular the
  // search field, photo sheets and scrolling lists retain normal behaviour.
  const prevent=e=>{if(e.cancelable)e.preventDefault()};
  for(const type of ['selectstart','dragstart','contextmenu']){
    $('#mobileControls').addEventListener(type,prevent);
  }
  // WebKit may still open the callout after a long touch on a non-button.
  // Only the stick needs this fallback. Other buttons still receive clicks.
  joy.addEventListener('touchstart',prevent,{passive:false});
  function centre(){
    joyId=null;
    mobileR=mobileF=0;
    knob.style.transform='translate(0,0)';
  }
  joy.addEventListener('pointerdown',e=>{
    prevent(e);
    if(joyId!==null||!active||!detailsPanel.hidden||!helpPanel.hidden)return;
    if(document.activeElement===searchField)searchField.blur();
    joyId=e.pointerId;
    try{joy.setPointerCapture(joyId)}catch{centre();return}
    joystickMove(e);
  });
  joy.addEventListener('pointermove',e=>{
    if(e.pointerId!==joyId)return;
    prevent(e);
    joystickMove(e);
  });
  const release=e=>{if(e.pointerId===joyId)centre()};
  for(const type of ['pointerup','pointercancel','lostpointercapture'])joy.addEventListener(type,release);
  function joystickMove(e){
    const box=joy.getBoundingClientRect();
    const dx=e.clientX-box.left-box.width/2,dy=e.clientY-box.top-box.height/2;
    const len=Math.max(1,Math.hypot(dx,dy)),travel=Math.min(len,39);
    const speed=Math.max(0,(travel-3)/36);
    mobileR=dx/len*speed;mobileF=-dy/len*speed;
    knob.style.transform=`translate(${dx/len*travel}px,${dy/len*travel}px)`;
  }
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||lookId!==null)return;lookId=e.pointerId;touchWasDrag=false;startX=lastX=e.clientX;startY=lastY=e.clientY;canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{if(e.pointerId!==lookId||!active)return;if(Math.hypot(e.clientX-startX,e.clientY-startY)>8)touchWasDrag=true;yaw-=(e.clientX-lastX)*.006;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-lastY)*.006,-1.35,1.35);lastX=e.clientX;lastY=e.clientY});
  const endLook=e=>{if(e.pointerId===lookId)lookId=null;};
  canvas.addEventListener('pointerup',endLook);
  canvas.addEventListener('pointercancel',endLook);
  canvas.addEventListener('lostpointercapture',endLook);
  $('#mobileLook').onclick=()=>showToast('Glisse sur le paysage pour tourner la caméra.');
  // Interruptions do not always deliver pointerup. Drop both pointer IDs
  // so the next touch works, including after returning from the gallery.
  return ()=>{
    const stick=joyId,look=lookId;
    centre();
    lookId=null;touchWasDrag=false;
    if(stick!==null&&joy.hasPointerCapture(stick))joy.releasePointerCapture(stick);
    if(look!==null&&canvas.hasPointerCapture(look))canvas.releasePointerCapture(look);
  };
}
function poseNeeded(group,visitor){
  const needed=needsPose(group,groveVisibility.view,visitor);
  stream.present(group,needed);
  return needed;
}
function animateDecor(t){
  const animationTime=meadow.time.value=prefersReducedMotion.matches?0:t;
  for(const group of activeMotifs.values()){
    animateMotif(group,animationTime,camera.position,poseNeeded);
    updateArtworkView(group,animationTime);
  }
}
let frameCounter=0,fpsLast=0,worldLast=0,miniLast=0,interactionLast=0;
let lastYaw=0,lastPitch=0,lastScanYaw=0;
const searchField=$('#search'),detailsPanel=$('#details'),helpPanel=$('#help');
const interaction=$('#interaction'),nearTitle=$('#nearTitle'),explorePanel=$('#explorePanel');
const albumDialog=$('#albumDialog');
let lastDraw=-Infinity;
function animate(now=0){
  requestAnimationFrame(animate);
  if(document.hidden||!foliageReady){clock.getDelta();return;}
  const modal=!detailsPanel.hidden||!helpPanel.hidden||albumDialog.open;
  // The forest behind a photo or the introduction can update less often.
  // Resume the full display cadence as soon as navigation is active.
  if(now-lastDraw<(modal?92:active?0:48))return;
  lastDraw=now;
  const elapsed=clock.getDelta();
  const delta=Math.min(elapsed,.065);
  simulationTime+=Math.min(elapsed,.12);
  const t=simulationTime;
  let f=0,r=0;if(active&&!modal&&document.activeElement!==searchField){f=(keys.KeyW||keys.KeyZ||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+mobileF;r=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.KeyQ||keys.ArrowLeft?1:0)+mobileR}
  velocity.set(r,0,-f);
  if(velocity.lengthSq())velocity.clampLength(0,1).applyAxisAngle(UP,yaw).multiplyScalar((keys.ShiftLeft||keys.ShiftRight?12.4:6.2)*delta);
  const observer=passages.step(prefersReducedMotion.matches?0:t,velocity.x,velocity.z,delta);
  const travelled=Math.hypot(observer.x-camX,observer.z-camZ);
  camX=observer.x;camZ=observer.z;
  bob+=travelled>.00001?travelled*1.77:delta*3;
  camera.position.set(camX,terrain(camX,camZ)+1.85+(travelled>.00001?.034*Math.sin(bob):0),camZ);camera.rotation.set(pitch,yaw,0,'YXZ');
  skyGroup.position.copy(camera.position);updateAtmosphere(delta);
  updateSkyEffects(prefersReducedMotion.matches ? 0 : t);
  updateCampfire(prefersReducedMotion.matches ? 0 : t);
  if(groveVisibility.update(camera)||meadow.pixelHeight!==canvas.height){
    meadow.update(camera,groveVisibility.view,canvas.height);
  }
  animateDecor(t);
  forestShade.update(camera,activeMotifs,t);
  renderer.render(scene,camera);
  frameCounter++;if(clock.elapsedTime-fpsLast>1){$('#fps').textContent=String(Math.round(frameCounter/(clock.elapsedTime-fpsLast)));frameCounter=0;fpsLast=clock.elapsedTime}
  const turning=Math.abs(yaw-lastYaw)+Math.abs(pitch-lastPitch)>.055;
  lastYaw=yaw;lastPitch=pitch;
  if(t-worldLast>.36||(t-worldLast>.14&&Math.abs(yaw-lastScanYaw)>.7)){
    refreshMotifs();updateLocation();worldLast=t;lastScanYaw=yaw;
  }
  stream.schedule(turning);
  if(explorePanel.open&&t-miniLast>.26){drawMiniMap();miniLast=t;}
  if(t-interactionLast>(turning?.24:.13)){
    const target=active&&!modal?getNearest():null;
    if(target!==interactionArt||interaction.hidden===Boolean(target)){
      interactionArt=target;
      interaction.hidden=!target;
      if(target)nearTitle.textContent=target.title;
    }
    interactionLast=t;
  }
}
lightWoodland(0,false,0);
createPositions();
stream=createArtworkStream({scene,active:activeMotifs,works,positions,terrain,touch:isTouch,facesPositiveX,counter:$('#visibleCount')});
addSky();
makeGround();
trees();
landscapeDetails();
const passages=createPassages({works,positions,trees:viewTrees,treeKinds,rocks:solidRocks,facesPositiveX});
sunbeams({terrain,placeInstanced,visibility:groveVisibility});
landmarks();
const updateCampfire=createCampfire(scene,terrain,applyTexture);
makeFireflies();
setupEvents();
$('#totalCount').textContent = works.length;
const linkedIndex=linkedWork(works,location.search);
const startPart=linkedSubject(works[linkedIndex],location.search);
const startPoint=positions[linkedIndex] || positions.find(p=>works[p.index].models[0]==='tiger') || positions[0];
if(linkedIndex>=0){
  const work=works[linkedIndex];
  $('#introCopy').textContent=(startPart?subjectName(work,startPart)+' · ':'')+work.title+' · '+work.year+' — Entrez dans la forêt pour découvrir cette œuvre et sa photo originale.';
}
visitMotif(startPoint,false,startPart);
// Allow one short decode window before drawing the first frame. Links,
// navigation and the album stay available while photographs are decoding.
Promise.race([Promise.all(foliageJobs),new Promise(done=>setTimeout(done,460))])
  .then(()=>{foliageReady=true;});
animate();
