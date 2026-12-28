import * as THREE from 'three';
import { hasPool } from './pool-detail.js?v=3';
import { createMotif, prepareMotif, trimTemplates } from './motifs.js?v=organic-detail-139';
import { animalMotionSeed, animalRoamPose } from './animal-behaviors.js?v=animals-19';
import { installPhotographicSkull, installAnimatedCat, updateDetailedAnimations } from './model-assets.js?v=gait-2';
import { installCocotte, updateCocotte } from './cocotte-asset.js?v=gait-1';
import { installSleepyCat, updateSleepyCat } from './sleepy-cat-asset.js?v=gait-1';
import { installAnimatedCrow, updateCrowAnimation } from './crow-asset.js?v=1';
import { installHummingbird, updateHummingbird } from './hummingbird-asset.js?v=3';
import { installAnimatedPug, updatePugAnimation } from './pug-asset.js?v=gait-1';
import { installAnimatedDragon, updateDragonAnimation } from './dragon-asset.js?v=1';
import { installAnimatedOwl, updateOwlAnimation } from './owl-asset.js?v=1';
import { installAnimatedEagle, updateEagleAnimation } from './eagle-asset.js?v=3';
import { installAnimatedButterfly, updateButterflyAnimation } from './butterfly-asset.js?v=2';
import { installAnglerfish, updateAnglerfish } from './anglerfish-asset.js?v=3';
import { installPhotoSeahorse, updatePhotoSeahorse } from './seahorse-photo.js?v=2';
import { installYorkshire, updateYorkshire } from './yorkshire-asset.js?v=7';
import { installAnimatedTiger, updateTigerAnimation } from './tiger-asset.js?v=gait-1';
import { installWhiteTiger, updateWhiteTiger } from './white-tiger-asset.js?v=gait-1';
import { installDetailedRose } from './rose-asset.js?v=4';
import { installUniqueSkull } from './skull-assets.js?v=4';

// Installers still own their individual work-ID checks. Dispatch only the
// relevant families, including secondary models in a mixed composition.
const assets={
  skull:[[installPhotographicSkull],[installUniqueSkull]],
  cat:[[installAnimatedCat,updateDetailedAnimations],[installCocotte,updateCocotte],[installSleepyCat,updateSleepyCat]],
  dog:[[installYorkshire,updateYorkshire]],pug:[[installAnimatedPug,updatePugAnimation]],
  tiger:[[installAnimatedTiger,updateTigerAnimation],[installWhiteTiger,updateWhiteTiger]],
  bird:[[installAnimatedCrow,updateCrowAnimation],[installHummingbird,updateHummingbird]],
  dragon:[[installAnimatedDragon,updateDragonAnimation]],owl:[[installAnimatedOwl,updateOwlAnimation]],
  raptor:[[installAnimatedEagle,updateEagleAnimation]],butterfly:[[installAnimatedButterfly,updateButterflyAnimation]],
  anglerfish:[[installAnglerfish,updateAnglerfish]],seahorse:[[installPhotoSeahorse,updatePhotoSeahorse]],
  rose:[[installDetailedRose]],sunflower:[[installDetailedRose]]
};
function installDetails(group,work){
  const updates=group.userData.updateAssets=[];
  for(const code of new Set(work.models)){
    const methods=assets[code];
    if(!methods)continue;
    for(const [install,update] of methods){
      install(group,work);
      if(update)updates.push(update);
    }
  }
}

function release(group){
  group.removeFromParent();
  for(const entry of Object.values(group.userData)){
    if(!entry?.mixer)continue;
    entry.mixer.stopAllAction();
    entry.mixer.uncacheRoot(entry.mixer.getRoot());
  }
  // SkeletonUtils clones own their bone textures. Their source geometry,
  // material and decoded image data still belong to the asset cache.
  const skeletons=new Set();
  group.traverse(node=>{if(node.isSkinnedMesh)skeletons.add(node.skeleton);});
  for(const skeleton of skeletons)skeleton.dispose();
}

export function createArtworkStream({scene,active,works,positions,terrain,touch,facesPositiveX,counter}){
  const distance=touch?42:55,cacheSize=touch?6:12,limit=(touch?78:140)*1024*1024;
  const parked=new Map(),offstage=new THREE.Group(),queue=[],pose={};
  let waiting=false,lastJob=0,lastCount=-1;
  for(const p of positions){
    const w=works[p.index];
    p.seed=animalMotionSeed(w.id||w.title);
    p.keepHome=hasPool(w);
    p.mapX=p.x;p.mapZ=p.z;
  }
  function count(){
    if(lastCount!==active.size)counter.textContent=lastCount=active.size;
  }
  function park(index,group){
    active.delete(index);
    if(!group.userData.hasAssetFamily){
      group.removeFromParent();
      return;
    }
    // Allow a pending GLB to finish against its own pivot, safely off scene.
    offstage.add(group);
    parked.set(index,group);
    if(parked.size>cacheSize){
      const old=parked.keys().next().value;
      release(parked.get(old));
      parked.delete(old);
    }
  }
  function present(group,needed){
    // A hidden object in the scene would still update the matrices of
    // all its descendants. Both parents use the same world coordinates.
    const parent=needed?scene:offstage;
    if(group.parent!==parent)parent.add(group);
  }
  function mount(point){
    const i=point.index,work=works[i];
    const existing=active.get(i);
    if(existing){
      present(existing,true);
      existing.visible=true;
      return;
    }
    let group=parked.get(i);
    if(group){
      parked.delete(i);
      for(const pivot of group.children)delete pivot.userData.locomotion;
      for(const entry of Object.values(group.userData))if(entry?.mixer)entry.previousTime=null;
    }else{
      group=createMotif(work);
      group.userData.artIndex=i;
      group.userData.campfireCompanion=Boolean(point.campfire);
      group.userData.terrain=terrain;
      group.userData.hasAssetFamily=work.models.some(code=>assets[code]);
      group.position.set(point.x,point.y,point.z);
      group.rotation.y=facesPositiveX.has(work.models[0])?Math.PI-point.angle:-Math.PI/2-point.angle;
      installDetails(group,work);
    }
    group.userData.movers=point.movers;
    group.userData.hasMotion=!point.movers||point.movers.some(Boolean);
    group.visible=true;
    scene.add(group);
    active.set(i,group);
    count();
  }
  function scan(x,z,yaw,time,preferred=null){
    queue.length=0;
    const forwardX=-Math.sin(yaw),forwardZ=-Math.cos(yaw);
    for(const p of positions){
      const work=works[p.index],group=active.get(p.index);
      // A roaming subject leaves nothing at its starting position unless
      // it shares the composition with a pool or a stationary companion.
      // Only keep the expensive meshes resident where they can be seen.
      let dx=p.x-x,dz=p.z-z;
      let best=p.hasStationaryPart===false&&!p.keepHome?Infinity:dx*dx+dz*dz;
      for(let i=0;i<work.models.length;i++){
        const current=p.movers?p.movers[i]:animalRoamPose(work.models[i],p.x,p.z,i,p.seed,time,work.id,pose);
        if(!current)continue;
        const ax=current.x,az=current.z;
        if(i===(p.leader??0)){p.mapX=ax;p.mapZ=az;}
        const d=(ax-x)**2+(az-z)**2;
        if(d<best){best=d;dx=ax-x;dz=az-z;}
      }
      if(p.index===preferred){mount(p);continue;}
      if(group&&best>(distance+8)**2)park(p.index,group);
      else if(!group&&best<distance*distance){
        const behind=dx*forwardX+dz*forwardZ<0;
        p.priority=best+(behind&&best>100?360:0);
        queue.push(p);
      }
    }
    queue.sort((a,b)=>b.priority-a.priority);
    count();
    trimTemplates(active,parked,limit,works[queue[queue.length-1]?.index]);
  }
  function build(deadline){
    waiting=false;
    if(document.hidden||!queue.length)return;
    if(deadline&&!deadline.didTimeout&&deadline.timeRemaining()<3&&performance.now()-lastJob<200)return;
    const p=queue[queue.length-1];
    if(parked.has(p.index)||prepareMotif(works[p.index])){
      queue.pop();
      mount(p);
    }
    lastJob=performance.now();
  }
  function schedule(turning){
    if(waiting||!queue.length)return;
    // Leave a gap between expensive builds, especially while turning.
    if(performance.now()-lastJob<(turning?110:touch?35:20))return;
    waiting=true;
    if(typeof requestIdleCallback==='function')requestIdleCallback(build,{timeout:turning?190:85});
    else setTimeout(build,turning?40:0);
  }
  return {scan,schedule,present};
}
