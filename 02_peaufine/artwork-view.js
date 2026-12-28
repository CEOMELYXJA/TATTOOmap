import * as THREE from 'three';
import { tuneTufts } from './pet-relief.js?v=2';

// Subject names are also the only accepted secondary targets for direct
// visits. Every result still belongs to one existing artwork and photograph.
const subjects={
  tiger:'Tigre',lion:'Lion',cub:'Lionceau',lioness:'Lionne',pug:'Carlin|Pug',
  dog:'Chien',paw:'Empreinte|Empreintes|Patte|Coussinet|Coussinets',cat:'Chat',gorilla:'Gorille',elk:'Orignal|Élan|Cerf|Wapiti',bear:'Ours|Ourson',
  turtle:'Tortue',snake:'Serpent',frog:'Grenouille',scorpion:'Scorpion',
  bird:'Oiseau|Oiseaux',owl:'Hibou|Chouette',raptor:'Rapace|Aigle',dragon:'Dragon',
  butterfly:'Papillon',moth:'Papillon de nuit|Phalène',insect:'Abeille|Insecte',
  sailboat:'Voilier|Bateau|Brigantin|Navire',seahorse:'Hippocampe',fish:'Poisson',anglerfish:'Poisson abyssal|Baudroie',
  betta:'Betta|Poisson combattant',swordfish:'Espadon',octopus:'Poulpe|Pieuvre',
  jellyfish:'Méduse',rose:'Rose',flower:'Fleur',forest:'Forêt',sunflower:'Tournesol',
  anubis:'Anubis|Chacal|Égypte|Masque',reaper:'Faucheuse|La Faucheuse|Faux|Capuche',
  skull:'Crâne',palm:'Palmier',heart:'Cœur|Coeur'
};
const companions=new Set(['paw','sailboat','cub','turtle','snake','scorpion','bird','butterfly','insect','fish','jellyfish']);
const aliases={
  'wix-upload-2026-035':'Tigre et fleurs|Tigre|Tigre gris|Tigre noir et gris|Félin',
  'wix-upload-2026-064':'Tigreau|Tigre|Petit tigre|Bébé tigre|Félin',
  'wix-upload-2026-068':'Yorkshire|Chien|Yorkie|Terrier|Petit chien',
  'wix-upload-2026-069':'Chien à poil long|Chien|Chien à poils longs|Chien à oreilles tombantes',
  'wix-upload-2026-070':'Tigre aux yeux verts|Tigre|Félin',
  'wix-upload-2026-071':'Cocotte|Chat|Maine coon|Chat tigré|Chat à poil long',
  'wix-upload-2026-073':'Carlin|Pug|Chien|Chien de type carlin',
  'wix-upload-2025-001':'Chat noir|Chat|Chat à la rose',
  'wix-upload-2025-015':'Tigre blanc|Tigre|Félin',
  'wix-upload-2025-023':'Chat endormi|Chat|Chat tigré|Chat qui dort|Chaton|Tabby',
  'wix-upload-2025-040':'Tigre noir et blanc|Tigre|Tête de tigre|Félin|Blackwork',
  'wix-upload-2024-014':'Colibri|Oiseau|Oiseau-mouche|Violet','wix-upload-2024-013':'Corbeau|Oiseau',
  'wix-upload-2024-038':'Papillon de nuit|Phalène|Papillon|Dalmatien|Chien|Pétales',
  'wix-upload-2025-041':'Papillon de nuit|Phalène|Papillon|Ornement|Bijoux|Dentelle|Pendentif',
  'wix-upload-2025-027':'Papillon|Volutes|Arabesques',
  'wix-upload-2025-034':'Hibou|Chouette|Coucher de soleil|Crépuscule',
  'wix-upload-2026-039':'Oiseau|Oiseaux|Oiseau tribal|Tribal|Plumes',
  'wix-upload-2024-046':'Lionne et fleurs|Lionne|Félin|Portrait fleuri',
  'wix-upload-2024-040':'Rose et serpent|Rose|Fil barbelé|Barbelés',
  'wix-upload-2026-036':'Symboles des doigts|Doigts|Soleil|Croissant|Lune|Étoile',
  'wix-upload-2024-036':'Tatouages sur les doigts|Doigts|Signes|Chevrons',
  'wix-upload-2026-063':'Toiles d’araignée|Toiles|Araignée|Fils|Coudes',
  'wix-upload-2026-075':'Flèches et symboles|Signes|Flèches croisées',
  'wix-upload-2024-028':'Lion couronné|Lion|Couronne|Félin',
  'wix-upload-2025-036':'Lion et lionceau|Lion|Lions|Félin',
  'wix-upload-2026-083':'Portrait de lion|Lion|Félin',
  'wix-upload-2024-012':'Manchette géométrique|Rosace|Manche|Triangles',
  'wix-upload-2025-010':'Bandes géométriques|Manchette|Chevrons|Bracelet',
  'wix-upload-2025-009':'Courbes tribales|Tribal|Bras|Crochet',
  'wix-upload-2026-081':'Grand motif tribal|Tribal|Épaule|Manche',
  'wix-upload-2024-009':'Mandala floral|Double mandala|Rosace|Géométrie',
  'wix-upload-2024-026':'Ornement de pied|Chaîne|Perles|Bijou|Volutes',
  'wix-upload-2026-080':'Construction géométrique|Roue|Rayons|Arcs|Rosace',
  'wix-upload-2025-016':'Tige sinueuse|Volutes|Fumée|Fleurs',
  'wix-upload-2025-032':'Rameau de fleurs|Cheville|Marguerites',
  'wix-upload-2026-066':'Branche en lignes fines|Bélier|Lavande|Fleurs|Étoiles',
  'wix-upload-2026-079':'Branche fleurie|Bourgeons|Épaule|Clavicule',
  'wix-upload-2024-017':'Duo floral|Fleurs|Étamines',
  'wix-upload-2024-023':'Bouquet|Fleurs|Rose|Pivoine|Baies',
  'wix-upload-2024-024':'Branche de poignet|Fleurs|Étoiles',
  'wix-upload-2024-031':'Fleurs tenues|Main|Tiges',
  'wix-upload-2024-033':'Bouquet de poignet|Fleurs|Rose|Marguerite',
  'wix-upload-2024-007':'Branche fleurie|Libellule|Fleurs|Bourgeons|Cerisiers',
  'wix-upload-2025-002':'Tournesol|Fleurs|Graines',
  'wix-upload-2026-082':'Fleur rouge|Six pétales|Narcisse',
  'wix-upload-2025-011':'Palmiers|Voyage|Avion|Plage|Surf|Île|Cocotier|Frangipanier',
  'wix-upload-2024-032':'Fleurs|Dahlia|Chrysanthème|Papillon|22:58',
  'wix-upload-2026-077':'Lotus|Lune|Balance|Ailes|Infini|Étoile|Talisman',
  'wix-upload-2025-007':'Cassette|Ruban|Musique|Mike Herrera|Alvéoles|Superman',
  'wix-upload-2025-003':'Casque|Guerrier|Spartiate|Bouclier|Armure|Hoplite',
  'wix-upload-2024-003':'Boussole|Compas|Horloge|Montre|Canot|Voyageurs|Engrenages|Lune|Forêt',
  'wix-upload-2024-021':'Mécanique|Moteur|Mopar|Poulies|Courroie|V8',
  'wix-upload-2024-018':'Boussole|Compas|Globe|Carte|Cadran|Œil|Horloge',
  'wix-upload-2025-004':'Œil égyptien|Œil|Horus|Égypte|Spirale',
  'wix-upload-2024-020':'Aigle|Rapace|Blason|Écu|Armoiries|Couronne','wix-upload-2024-039':'Camion|Véhicule|Forêt|Sapins|Crânes',
  'wix-upload-2024-004':'Moulin à eau|Moulin|Forêt|Canot|Rivière',
  'wix-upload-2024-010':'Rivière|Forêt|Chutes|Lune',
  'wix-upload-2024-030':'Arbre|Forêt|Géométrie|Racines',
  'wix-upload-2024-022':'Squelettes|Crâne|Couple|Fleurs|Étoiles',
  'wix-upload-2024-034':'Crâne|Losange|Arabesques',
  'wix-upload-2025-014':'Crâne|Boussole|Rose des vents|Horloge|Montre',
  'wix-upload-2025-024':'Crâne|Croix|Os|Volutes',
  'wix-upload-2025-026':'Crâne|Roses|Bouquet',
  'wix-upload-2026-065':'Crânes|Crâne|Flammes|Feu|Skull|Œil mécanique'};
const fold=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr').trim();
const mountainTrail=(work,i)=>work.id==='wix-upload-2024-047'&&work.models[i]==='forest';
function names(work,i){
  if(i===3&&work.id==='wix-upload-2026-070')return ['Visage','Femme','Portrait aux yeux verts','Portrait félin'];
  if(mountainTrail(work,i))return ['Forêt','Montagne','Sentier','Famille','Vélo','Lune'];
  if(i===1&&work.id==='wix-upload-2025-028')return ['Oiseau','Oiseaux','Hirondelle'];
  const value=(i===0&&aliases[work.id])||subjects[work.models[i]];
  return value?value.split('|'):[];
}
export function selectable(work,i){
  return i===0||(i===3&&work.id==='wix-upload-2026-070')||mountainTrail(work,i)||companions.has(work.models[i]);
}
export function subjectName(work,i){
  return names(work,i)[0]||'Œuvre';
}
export function subjectChoices(work){
  const items=work.models.map((_,i)=>i).filter(i=>selectable(work,i));
  return items.length>1?items:[];
}
export function indexWorks(works){
  const entries=works.map((work,i)=>{
    const terms=work.models.map((_,j)=>names(work,j).map(fold));
    const fields=[work.title,work.category,work.description,work.year,work.id].map(fold);
    return {work,i,terms,fields};
  });
  return query=>{
    const term=fold(query),hits=[];
    const words=term.split(/\s+/).filter(Boolean);
    for(const {work,i,terms,fields} of entries){
      let index=-1;
      if(term.length>1)index=terms.findIndex(ns=>ns.some(s=>s===term||s+'s'===term));
      if(index<0&&term.length>=3)index=terms.findIndex(ns=>ns.some(s=>s.startsWith(term)));
      if(index<0&&!fields.some(value=>value.includes(term))){
        if(!words.length||!words.every(word=>fields.some(v=>v.includes(word))||
            terms.some(ns=>ns.some(n=>n.startsWith(word)||n+'s'===word))))continue;
      }
      if(index<0&&words.length>1)index=terms.findIndex(ns=>ns.some(s=>words.includes(s)||words.includes(s+'s')));
      const part=index>0&&selectable(work,index)?index:0;
      hits.push({work,i,part});
    }
    return hits;
  };
}
export function linkedSubject(work,search){
  const value=fold(new URLSearchParams(search).get('motif'));
  if(!value||!work)return 0;
  const part=work.models.findIndex((code,i)=>i>0&&selectable(work,i)&&
    (code===value||names(work,i).some(n=>fold(n)===value)));
  return Math.max(0,part);
}

// Do not redirect or fetch a value supplied in a URL. A visit is only an
// exact lookup in the existing catalogue. The shorter year-number also works.
export function linkedWork(works,search){
  const value=new URLSearchParams(search).get('oeuvre');
  if(!value)return -1;
  return works.findIndex(w=>w.id===value||w.id==='wix-upload-'+value);
}
export function rememberWork(work,part=0){
  try{
    const link=new URL(location.href);
    if(!/^https?:$/.test(link.protocol))return;
    link.searchParams.set('oeuvre',work.id.replace(/^wix-upload-/,''));
    if(part>0&&selectable(work,part))link.searchParams.set('motif',fold(subjectName(work,part)));
    else link.searchParams.delete('motif');
    history.replaceState(history.state,'',link);
  }catch{
    // A restrictive embedded browser may disallow rewriting its address.
  }
}

const flightCodes=new Set(['bird','owl','raptor','dragon','butterfly','moth']);
const portraits=new Set(['tiger','dog','cat','pug','lion','cub','lioness']);
const brushed=new Set([...portraits,'gorilla']);
const sideways=new Set(['tiger','lion','cub','dog','pug','cat','elk','gorilla','turtle']);
const profile=new Set(['betta','seahorse','anglerfish','swordfish','fish','snake']);
function viewingAngle(group,pivot,code){
  const pose=group.rotation.y+pivot.rotation.y;
  if(code==='gorilla')return pose+1.44;
  if(profile.has(code))return pose-.08;
  const d=group.userData;
  if(pivot===group.children[0]&&d.flightAngle!==undefined){
    const axis=d.detailedEagle?Math.PI:d.hummingbirdClock?-Math.PI/2:0;
    return pose+axis+d.flightAngle;
  }
  if(sideways.has(code)){
    // Three-quarter view of a quadruped. Two imported rigs face -X.
    const sign=d.detailedCocotte||d.yorkshireMotion?-1:1;
    return pose+sign*(portraits.has(code)?1.246:.89);
  }
  return pose;
}
function obstacle(dx,dz,s,c,distance,radius){
  const along=s*dx+c*dz;
  if(along<.1||along>distance+radius)return 0;
  const across=Math.abs(c*dx-s*dz);
  if(across>=radius)return 0;
  return 4+10*(1-across/radius);
}

// This runs on an explicit visit only. Walking and looking around always
// belong to the visitor. Never change the camera's field of view.
export function frameArtwork(camera,group,point,work,trees,positions,part=0,leaves=[]){
  const pivot=group?.children[part]||group?.children[0];
  const target=pivot?.getWorldPosition(new THREE.Vector3())||new THREE.Vector3(point.x,point.y,point.z);
  const code=work.models[part]||work.models[0];
  let size=group?.userData.viewExtent;
  if(part>0&&pivot){
    // A small companion has its own scale, flight height and trajectory.
    // Compute bounds on the explicit visit only, never in the render loop.
    const bounds=new THREE.Box3().setFromObject(pivot);
    if(!bounds.isEmpty()){
      bounds.getCenter(target);
      size=bounds.getSize(new THREE.Vector3());
    }
  }else target.y+=group?.userData.focusHeight??1.15;
  const flying=flightCodes.has(code),portrait=portraits.has(code);
  const print=code==='paw',cameo=part===3&&work.id==='wix-upload-2026-070';
  if(flying)target.y-=pivot?.userData.locomotion?.lift||0;
  const linkedPair=work.id==='wix-upload-2025-036'&&group?.children.length===2;
  const pair=linkedPair&&part===0;
  let front=pivot?viewingAngle(group,pivot,code):Math.atan2(point.entryX-point.x,point.entryZ-point.z);
  if(linkedPair){
    if(pair){
      // Show the adult and cub together. The cub's explicit search result
      // retains an individual close-up and pauses the same route.
      const cub=group.children[1].getWorldPosition(new THREE.Vector3());
      target.x+=(cub.x-target.x)*.443;
      target.z+=(cub.z-target.z)*.443;
      target.y-=.074;
    }
    front+=pair?.108:.17;
    target.x+=.329*Math.sin(front);target.z+=.329*Math.cos(front);
  }
  const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov*.5));
  const width=sideways.has(code)&&!part?3.05:Math.max(1.3,size?.x??3.25);
  const height=Math.max(1.05,size?.y??3.25),depth=Math.min(3.25,size?.z??1.4);
  const moving=pivot?.userData.locomotion;
  const radius=Math.max(width/(2*tan*camera.aspect*.76),height/(2*tan*.69));
  const walkingDistance=THREE.MathUtils.clamp(radius+.29*depth+(moving ? .38 : 0),part?2.34:moving?3.86:3.09,7.75);
  // On desktop the map and legend occupy the flanks of the screen. Keep
  // the whole stroke in the open middle and leave room for the short glide.
  const space=camera.aspect>1.2?.435:camera.aspect>.87?.6:.802;
  const wingDistance=Math.max(width/(2*tan*camera.aspect*space),height/(2*tan*.588));
  // A three-quarter portrait is much narrower than the full length of a
  // walking animal. Reserve space for the muzzle and its short coast.
  const portraitDistance=THREE.MathUtils.clamp(Math.max(1.013/(tan*camera.aspect*.824),1.51/(tan*.71))+
    .854,3.72,6.41);
  // Keep the knuckles visible over the controls in a full-body visit.
  const ape=code==='gorilla';
  const familyDistance=pair?THREE.MathUtils.clamp(.97+1.748/(tan*camera.aspect*space),4.63,7.48):
    THREE.MathUtils.clamp(.493+.653/(tan*camera.aspect*.794),1.985,3.88);
  const distance=linkedPair?familyDistance:ape?Math.max(walkingDistance,1.36+1.72/(tan*.76)):portrait?portraitDistance:print?1.63:cameo?Math.max(2.42,.99/(tan*camera.aspect*.8)+.71):flying?THREE.MathUtils.clamp(wingDistance+.197*depth+(part?.13:.341),
    part?1.84:3.08,8.6):walkingDistance;

  const nearby=trees.filter(t=>Math.abs(t.x-target.x)<10&&Math.abs(t.z-target.z)<10);
  const others=positions.filter(p=>p!==point&&Math.abs(p.mapX-target.x)<10&&Math.abs(p.mapZ-target.z)<10);
  const thickets=flying||portrait||ape||print||cameo?leaves.filter(t=>Math.abs(t.x-target.x)<12&&Math.abs(t.z-target.z)<12&&
    Math.abs(t.y-target.y)<t.sy+1.92):[];
  const companions=[];
  if(group&&!pair&&work.models.length>1){
    for(let i=0;i<work.models.length;i++){
      const sibling=group.children[i];
      if(i===part||!sibling||(!cameo&&!sibling.userData.locomotion&&!pivot?.userData.locomotion))continue;
      const centre=sibling.getWorldPosition(new THREE.Vector3());
      const cx=centre.x-target.x,cz=centre.z-target.z;
      if(cx*cx+cz*cz<.68||cx*cx+cz*cz>64)continue;
      companions.push({x:cx,z:cz,r:Math.min(1.87,1.35*sibling.scale.x+.47),
        background:portrait&&work.models[i]==='face'});
    }
  }
  let best=Infinity,x=point.entryX,z=point.entryZ;
  for(const offset of [0,.29,-.29,.57,-.57,.95,-.95,1.38,-1.38,2.16,-2.16,Math.PI]){
    const s=Math.sin(front+offset),c=Math.cos(front+offset);
    const cx=target.x+s*distance,cz=target.z+c*distance;
    if(Math.max(Math.abs(cx),Math.abs(cz))>89.9)continue;
    let cost=offset*offset*(pair?5.33:portrait?1.82:1);
    cost+=obstacle(-target.x,-target.z,s,c,distance,1.94);
    for(const t of nearby)cost+=obstacle(t.x-target.x,t.z-target.z,s,c,distance,1.22);
    for(const t of thickets){
      const dx=t.x-target.x,dz=t.z-target.z;
      const axial=dx*s+dz*c;
      // A camera inside a clump can be blocked even if the trunk is behind it.
      const projection=Math.min(distance,Math.max(.01,axial));
      const away=Math.hypot(dx-s*projection,dz-c*projection);
      const radius=.882*Math.max(t.sx,t.sz)+.25;
      if(away>=radius||axial<-.08)continue;
      const y=target.y+((point.y+1.85)-target.y)*(projection/distance);
      const cover=1-Math.min(1,Math.abs(t.y-y)/(t.sy+.52));
      cost+=(1-away/radius)*cover*(axial>distance-.97?2.4:.83);
    }
    for(const p of companions){
      cost+=2.7*obstacle(p.x,p.z,s,c,distance,p.r);
      if(p.background){
        const behind=-s*p.x-c*p.z,side=Math.abs(c*p.x-s*p.z);
        if(behind>0&&behind<4.32)cost+=8.42*Math.max(0,1-side/(p.r+.611));
      }
    }
    for(const p of others)cost+=obstacle(p.mapX-target.x,p.mapZ-target.z,s,c,distance,1.44);
    if(cost<best){best=cost;x=cx;z=cz;}
    if(cost===0)break;
  }
  const clearance=pair?1.816:ape?1.47:portrait?1.331:print?.696:cameo?1.19:flying?THREE.MathUtils.clamp(width*.449,.59,2):0;
  return {target,clearance,x:THREE.MathUtils.clamp(x,-90,90),z:THREE.MathUtils.clamp(z,-90,90)};
}

const envelope=new THREE.Sphere(new THREE.Vector3(),5.25);
// Evaluate the moving pivots after locomotion, before bending individual
// wings, fingers and petals. Stay attached near the camera for paw shadows
// and picking. A distant rig can leave the scene graph without being evicted.
export function needsPose(group,view,visitor){
  const data=group.userData,origin=group.position,angle=group.rotation.y;
  const c=Math.cos(angle),s=Math.sin(angle);
  let inView=false,nearby=false;
  for(const pivot of group.children){
    const p=pivot.position;
    envelope.center.set(origin.x+c*p.x+s*p.z,origin.y+p.y+1.4,origin.z-s*p.x+c*p.z);
    const dx=envelope.center.x-visitor.x,dz=envelope.center.z-visitor.z;
    if(dx*dx+dz*dz<19*19)nearby=true;
    if(!view.intersectsSphere(envelope))continue;
    inView=true;
    if(brushed.has(pivot.userData.animalCode)||
        (data.workId==='wix-upload-2026-070'&&pivot.userData.animalCode==='face')){
      tuneTufts(pivot,visitor.distanceTo(envelope.center));
    }
  }
  group.visible=inView;
  return inView||nearby;
}

export function updateArtworkView(group,t){
  const data=group.userData;
  if(!data.updateAssets.length||(!group.visible&&t>=data.lastPose&&t-data.lastPose<.105))return;
  for(const update of data.updateAssets)update(group,t);
  data.lastPose=t;
}
