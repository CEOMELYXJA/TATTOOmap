import * as THREE from 'three';
import { landscapeFrames, landscape } from './woodland-relief.js?v=2';
import { mountainPath } from './mountain-path.js?v=1';
import { timberTruck } from './timber-truck.js?v=1';
import { brig, sails } from './square-rigger.js?v=1';
import { voyageClock, crew } from './voyage-clock.js?v=2';
import { fineSigns, arrowsId, raisedSign } from './sign-relief.js?v=1';
import { sleeveDesigns, sleeve } from './ink-cuffs.js?v=1';
import { etchedDesigns, etchedPiece } from './etched-jewels.js?v=1';
import { fineFlowers, lineDesigns, smokeShape } from './flower-lines.js?v=1';
import { wristDesigns, drawBouquet } from './wrist-bouquets.js?v=1';
import { botanicalStudies, study, danceWings } from './flower-studies.js?v=1';
import { island, bankPlane } from './island-garden.js?v=1';
import { talisman, animateScales } from './winged-lotus.js?v=1';
import { scorpionGarden } from './scorpion-garden.js?v=1';
import { armour, rigCrest } from './bronze-guard.js?v=1';
import { buildTape, ribbon } from './tape-relief.js?v=1';
import { rigFlex, flex } from './relief-motion.js?v=1';
import { buildMotor } from './supercharger.js?v=1';
import { rigBelt, turnBelt } from './timing-gears.js?v=1';
import { mapCompass } from './brass-instruments.js?v=1';
import { mapEye, wedjat, rigLid, blink } from './watchful-eye.js?v=1';
import { skullFrames, buildSkullFrame } from './engraved-skulls.js?v=1';
import { embracingPair, memorialFlowers } from './memorial-flowers.js?v=1';
import { skullTrio, swirlingFire } from './skull-trio.js?v=1';
import { buildReaper, rigRobe } from './hooded-reaper.js?v=1';
import { jackalMask } from './jackal-mask.js?v=1';
import { buildMoose, rigMoose, poseMoose } from './boreal-moose.js?v=1';
import { hasPool, poolAtHome, ripplePools } from './pool-detail.js?v=3';
import { mapSurface, markSurface, swimScales } from './keratin.js?v=1';
import { buildSilverback, poseApe, rigApe } from './silverback.js?v=1';
import { serpent } from './serpents.js?v=1';
import { lionHead, rigLionLids, blinkLion, maneLocks, lionCoat, lionPaw, tailBrush, rigPaw, plantPaw } from './lion-portrait.js?v=3';
import { lionessId, wireId, lionessFace, lionessFlowers, climbingRose, forearmWire } from './animal-bouquets.js?v=2';
import { eagleCrest, birdFace } from './avian-relief.js?v=1';
import { buildSculpturalFlame } from './flame-detail.js?v=organic-2';
import { makeHourglass } from './hourglass.js?v=1';
import { mapPetals, petalFinish } from './petal-light.js?v=2';
import { buildDetailedPlant, addSculpturalDetails } from './botanical-detail.js?v=detail-14';
import { addOrganicBody, addOrganicLimb, addOrganicMane, enhanceAnimal } from './animal-detail.js?v=organic-14';
import { buildInsectSculpture } from './insect-sculptures.js?v=13';
import { buildVeilBetta, swimMaterial, swimVeil } from './veil-betta.js?v=3';
import { addTurtleShellAndFlippers } from './marine-sculpture.js?v=6';
import { buildMarineFish, towline, finWeights } from './marine-relief.js?v=3';
import { buildSculpture } from './sculptures.js?v=organic-35';
import { portraitFrames } from './portrait-relief.js?v=1';
import { build2024 } from './motifs-2024.js?v=organic-28';
import { mapArms } from './cephalopod.js?v=3';
import { animateAnimal, animalRest, animalRun, animalStep } from './animal-behaviors.js?v=animals-15';
import {
  buildPrototypeRose, buildPrototypeSkulls, rainbowHeart, littleBear,
  elbowWebs, floweringSpray, sixPetals
} from './prototype-details.js?v=organic-24';

import { materialFor } from './art-surfaces.js?v=1';
import { flowStreams, textureMotif } from './ink-textures.js?v=27';
import { moveTides } from './tide-skin.js?v=2';
import { fireMaterial } from './firelight.js?v=2';
const tattooFire=fireMaterial(true),curlingFire=fireMaterial(true,true);
import { roundForm, softBox, roundedStem, stroke, packGeometry } from './art-geometry.js?v=3';

// Each stationary body or animated limb stays in one draw.
const unitBox = softBox();
const identity = [0, 0, 0];
const vector = a => new THREE.Vector3(...a);
const ink = '#24232b', ivory = '#fff0ce', amber = '#e3af55';
const leaves = '#406e4a', stem = '#637947';
// Shapes shared by catalogue variants are triangulated only once. The batch
// copies their buffers, so no renderer-owned geometry is shared or mutated.
const shapeCache = new Map();
function sharedShape(key, create) {
  let geometry = shapeCache.get(key);
  if (geometry) return geometry;
  geometry = create();
  if (shapeCache.size >= 512) shapeCache.delete(shapeCache.keys().next().value);
  shapeCache.set(key,geometry);
  return geometry;
}

class Batch {
  constructor(material) { this.spans = []; this.positions = []; this.normals = []; this.colors = []; this.material = material; }
  add(geo, pos, scale, color, rotation = identity, orientation) {
    const q = orientation || new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));
    const matrix = new THREE.Matrix4().compose(vector(pos), q, vector(scale));
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix);
    const p = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color(color);
    const attr=geo.attributes,faces=(attr.petal||attr.keratinFlow||geo.userData.constantTint)?geo.index:null;
    const ix=faces?null:geo.index;
    const count = ix ? ix.count : attr.position.count;
    this.spans.push({start:this.positions.length/3,length:count,index:ix,faces,flow:attr.keratinFlow,vertices:attr.position.count});
    for (let i = 0; i < count; i++) {
      const j = ix ? ix.getX(i) : i;
      p.fromBufferAttribute(attr.position,j).applyMatrix4(matrix);
      n.fromBufferAttribute(attr.normal,j).applyNormalMatrix(normalMatrix);
      this.positions.push(p.x,p.y,p.z); this.normals.push(n.x,n.y,n.z);
      this.colors.push(c.r,c.g,c.b);
    }
  }
  ball(pos, radii, color, rotation) { this.add(roundForm(radii),pos,radii,color,rotation); }
  box(pos, size, color, rotation) { this.add(unitBox,pos,size,color,rotation); }
  rod(a, b, base, tip, color) {
    const dir = vector(b).sub(vector(a)), length = dir.length();
    if (length < .00001) return;
    const orient = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
    const key = `r:${tip.toFixed(4)}:${base.toFixed(4)}:${length.toFixed(4)}`;
    const g = sharedShape(key,()=>roundedStem(base,tip,length));
    this.add(g,vector(a).lerp(vector(b),.5).toArray(),[1,1,1],color,identity,orient);
  }
  path(points, radius, color) {
    this.add(stroke(points,radius),identity,[1,1,1],color);
  }
  poly(points, depth, pos, color, rotation) {
    const bevel = Math.min(.025, Math.max(.002, depth*.12));
    const key = `p:${depth}:`+points.map(([x,y])=>`${x},${y}`).join(';');
    const geo = sharedShape(key,()=>{
      const shape = new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
      return new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:10});
    });
    this.add(geo,pos,[1,1,1],color,rotation);
  }
  ring(pos,radius,tube,color,rotation) {
    const key='ring:'+radius+':'+tube;
    const ring=sharedShape(key,()=>new THREE.TorusGeometry(radius,tube,tube<.02?10:16,radius<.18?36:72));
    this.add(ring,pos,[1,1,1],color,rotation);
  }
  mesh() {
    if (!this.positions.length) return null;
    const geometry=packGeometry(this);
    mapSurface(geometry,this.spans);
    finWeights(geometry,this.spans);
    mapArms(geometry,this.spans);
    if(this.spans.some(span=>span.petal)){
      mapPetals(geometry,this.spans);
      return new THREE.Mesh(geometry,petalFinish(this.material));
    }
    return new THREE.Mesh(geometry,this.material);
  }
}

// Four separate pivots let the animal move its legs without duplicating the body.
function animatedLeg(b,back,color,thickness=.16) {
  addOrganicLimb(back,color,b,{widthScale:thickness/.16});
}

// A black-and-grey tiger inspired by the frontal portrait in 2026-035.
// The face is sculpted in relief. The markings follow its volume instead of
// projecting the photograph onto a flat surface.
function tattooTiger(b,part) {
  const fur = '#817f7c', light = '#c6c2bb', shade = '#444443';
  // Torso and four weight-bearing legs, viewed most clearly from the side.
  addOrganicBody('tiger','blackwork',b);
  for (const side of [-1,1]) {
    for (const x of [-.86,.56]) {
      const z=side*.29;
      const limb=part(x<0?'leg-back':'leg-front',(x<0?-1:1)*side,[x,1.12,z]);
      addOrganicLimb(x<0,fur,limb,{footColor:light});
      for(let toe=-1;toe<=1;toe++) limb.path([[.19,-.89,toe*.08],[.25,-.94,toe*.08]],.012,shade);
    }
    // Tapered black stripes follow the curved flank.
    for(let i=0;i<7;i++) {
      const x=-.99+i*.25, span=Math.sqrt(Math.max(.1,1-((x+.27)/1.06)**2));
      const points=[[x,1.42+.55*span,side*.04],[x+.06,1.42+.36*span,side*.35*span],
        [x-.02,1.42+.02*span,side*.46*span],[x-.08,1.42-.23*span,side*.38*span]];
      for(let j=0;j<points.length-1;j++) b.rod(points[j],points[j+1],.065-j*.015,.050-j*.016,ink);
    }
  }
  b.path([[-1.24,1.48,0],[-1.60,1.34,-.02],[-1.84,.89,.03],[-2.15,.91,.05],[-2.28,1.10,.07]],.105,fur);
  for(let i=0;i<5;i++) b.ball([-1.52-i*.15,1.28-i*.065,.035],[.065,.12,.12],ink);

  // An enlarged, rounded forehead, narrowing into a muzzle with cheek ruffs.
  b.ball([1.13,1.92,0],[.32,.38,.40],light);
  for(const side of [-1,1]) {
    const z=side*.32;
    b.ball([.79,2.39,z],[.16,.19,.14],ink);
    b.ball([.87,2.40,z],[.11,.12,.095],fur);
    // Cream markings surround the eyes and fan into the cheeks.
    b.ball([1.25,2.07,side*.23],[.10,.115,.16],light);
    b.ball([1.34,2.08,side*.23],[.028,.050,.075],ink);
    b.ball([1.366,2.09,side*.23],[.012,.023,.031],'#d8d5c5');
    b.ball([1.20,1.77,side*.30],[.19,.18,.19],light);
    // Fine, tapering curved stripes emulate the individual blackwork lines.
    const lines=[
      [[1.20,2.38,side*.02],[1.29,2.29,side*.06],[1.35,2.20,side*.11]],
      [[1.11,2.42,side*.13],[1.21,2.34,side*.18],[1.29,2.22,side*.20]],
      [[1.01,2.38,side*.25],[1.10,2.31,side*.31],[1.18,2.20,side*.36]],
      [[1.03,2.19,side*.43],[1.14,2.15,side*.41],[1.24,2.12,side*.34]],
      [[1.05,2.04,side*.45],[1.16,2.01,side*.43],[1.25,1.99,side*.36]],
      [[1.04,1.92,side*.44],[1.14,1.88,side*.42],[1.24,1.86,side*.35]],
      [[1.05,1.80,side*.39],[1.13,1.75,side*.38],[1.21,1.74,side*.31]],
    ];
    for (const points of lines) {
      b.rod(points[0],points[1],.043,.029,ink);
      b.rod(points[1],points[2],.029,.006,ink);
    }
    b.ball([1.38,1.81,side*.13],[.15,.13,.16],light);
    for(let i=0;i<4;i++) {
      const y=1.83-i*.035;
      b.rod([1.46,y,side*.14],[1.52,y+.025-i*.016,side*(.54+i*.035)],.009,.002,light);
    }
  }
  b.ball([1.48,1.88,0],[.075,.055,.12],ink);
  b.path([[1.49,1.84,0],[1.48,1.76,0],[1.43,1.72,-.12]],.018,ink);
  b.path([[1.48,1.76,0],[1.43,1.72,.12]],.018,ink);
  b.ball([1.25,1.59,0],[.18,.11,.24],light);
}

// A softly tapered, slightly curled ear, reused by all pet variants.
// It is a closed volume rather than an extruded triangular panel.
function petEarGeometry(floppy=false) {
  return sharedShape(floppy?'pet-ear-floppy':'pet-ear-pointed',()=>{
    const geo=new THREE.SphereGeometry(1,24,18), pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++) {
      const y=pos.getY(i), t=(y+1)*.5;
      const taper=1-.54*t;
      const bend=floppy ? .30*t*t : -.16*t*t;
      pos.setXYZ(i,pos.getX(i)*taper+bend,y,pos.getZ(i)*(1-.35*t));
    }
    geo.computeVertexNormals();
    return geo;
  });
}
function petEar(b,position,size,color,inside,side,floppy=false) {
  const geometry=petEarGeometry(floppy);
  b.add(geometry,position,size,color,[0,0,side*(floppy?-.23:.10)]);
  // An inset volume and a fine rim make the ear read from nearby without a flat face.
  b.add(geometry,[position[0]+.025,position[1]+.008,position[2]+side*size[2]*.73],
    [size[0]*.58,size[1]*.72,size[2]*.22],inside,[0,0,side*(floppy?-.23:.10)]);
}

function feline(b,part,code,variant) {
  if (code==='tiger' && variant==='blackwork') return tattooTiger(b,part);
  const stripes = code==='tiger', mane = code==='lion', kitten = code==='cat', cub = code==='cub';
  // The photographed back piece is black and grey, rather than an orange tiger.
  const body = stripes ? (variant==='blackwork' ? '#8c8984' : '#ce8035') : kitten ? (variant==='black' ? '#35323c' : variant==='sleepy' || variant==='cocotte' ? '#898783' : '#9d806a') : mane && variant==='crowned' ? '#89827c' : '#bd965d';
  const headY = 1.99, hx = .91;
  addOrganicBody(code,variant,b);
  const grey=mane&&variant==='crowned';
  if(mane||cub)lionCoat(b,cub,grey);
  for (const s of [-1,1]) {
    for (const [x,back] of [[-.69,true],[.59,false]]) {
      const limb=part(back?'leg-back':'leg-front',(back?-1:1)*s,[x,1.12,s*(back?.28:.26)]);
      animatedLeg(limb,back,body);
      if(mane||cub)lionPaw(limb,back,cub,grey);
    }
  }
  if(mane||cub){
    tailBrush(0,cub,grey).finish(part('lion-tail',1,[0,0,0]));
  }else{
    b.path([[-.9,1.41,0],[-1.29,1.4,-.05],[-1.56,.91,.04],[-1.89,1.0,.12],[-1.96,1.31,.15]],.094,body);
    if(stripes)b.ball([-1.96,1.31,.15],[.12,.19,.12],ink);
  }
  if(mane){
    const root=b.spans.length;
    addOrganicMane(b,variant);
    maneLocks(b,root,variant);
  }
  if(mane||cub)lionHead(b,part,cub,variant);
  if (kitten && variant==='sleepy') {
    for(const z of [-.31,.31]) for(let k=0;k<3;k++) b.path([[-.45+k*.24,1.68,z],[-.32+k*.24,1.52,z*1.1],[-.42+k*.24,1.38,z*1.1]],.025,ink);
  }
  for(const s of [-1,1]){
    const z=s*.27;
    if(kitten) {
      petEar(b,[hx-.12,2.32,z],[.15,.25,.105],body,variant==='black'?'#6d575c':'#b88b8c',s);
    } else if(!mane&&!cub) {
      b.ball([hx-.17,2.31,z],[.14,.18,.11],ink);
      b.ball([hx-.14,2.32,z+s*.07],[.096,.12,.055],body);
    }
    if(mane||cub)continue;
    if (variant==='sleepy') b.path([[hx+.10,2.06,s*.335],[hx+.20,2.025,s*.36],[hx+.30,2.055,s*.33]],.026,ink);
    else {
      b.ball([hx+.20,2.06,s*.318],[.105,.082,.062],ink);
      b.ball([hx+.23,2.075,s*.358],[.05,.052,.03],kitten&&variant==='black'?'#b4b3a7':amber);
      // Layer the iris, pupil and highlight toward the animal's forward view.
      if(kitten){
        b.ball([hx+.305,2.065,s*.318],[.018,.062,.050],variant==='black'?'#aaa9a0':'#b4bd72');
        b.ball([hx+.321,2.065,s*.318],[.010,.042,.021],ink);
        b.ball([hx+.330,2.087,s*.302],[.006,.014,.011],ivory);
        b.ball([hx+.331,2.046,s*.337],[.004,.006,.005],'#ffffff');
        // Delicate upper and lower rims follow the eye's curved surface.
        b.path([[hx+.23,2.125,s*.34],[hx+.28,2.132,s*.36],[hx+.32,2.11,s*.34]],.009,body);
        b.path([[hx+.23,2.015,s*.34],[hx+.28,2.008,s*.36],[hx+.32,2.025,s*.34]],.006,body);
      }
    }
    if(stripes) b.ball([hx+.33,1.9,s*.145],[.19,.15,.18],ivory);
    if(stripes){
      // Curved tapering bands follow the side of the barrel and flank.
      for(let i=0;i<7;i++){
        const x=-.76+i*.23, r=Math.sqrt(Math.max(.08,1-((x+.06)/1.02)**2));
        const ys=[.94,.68,.29,-.04], xs=[0,.035,-.015,-.10];
        const pts=ys.map((y,j)=>[x+xs[j],1.33+.51*r*y,s*(.41*r*Math.sqrt(1-y*y)+.015)]);
        for(let j=0;j<3;j++) b.rod(pts[j],pts[j+1],.058-j*.012,.049-j*.016,ink);
      }
      b.path([[hx-.16,2.26,s*.19],[hx-.04,2.2,s*.34],[hx+.03,2.11,s*.4]],.033,ink);
      b.path([[hx-.13,1.99,s*.4],[hx,1.95,s*.425],[hx+.10,1.92,s*.36]],.031,ink);
    }
    if(kitten) {
      for(let i=0;i<4;i++) {
        const y=1.91-i*.025;
        b.path([[1.24,y,s*.17],[1.29,y+.025-i*.012,s*.32],[1.25,y+.05-i*.025,s*(.52+i*.02)]],.0035,variant==='black'?'#c7c0b7':ivory);
      }
      for(let i=0;i<3;i++) b.ball([1.30,1.91-i*.025,s*(.105+i*.026)],[.006,.007,.006],'#625656');
      b.path([[1.34,1.91,0],[1.35,1.865,s*.035],[1.32,1.855,s*.09]],.006,'#514548');
    }
  }
  if(!mane&&!cub)b.ball([1.34,1.97,0],[.085,.07,.10],ink);
  if(stripes){
    // The source tattoo is a frontal tiger portrait. Define the face in depth,
    // with both eyes, cheek ruffs and dark markings visible from the front.
    for(const s of [-1,1]){
      b.ball([1.27,2.08,s*.20],[.075,.09,.095],ink);
      b.ball([1.33,2.09,s*.20],[.028,.043,.041],variant==='blackwork'?ivory:amber);
      b.ball([1.17,1.87,s*.31],[.20,.19,.17],ivory);
      b.path([[1.22,2.24,s*.035],[1.30,2.19,s*.10],[1.32,2.14,s*.14]],.025,ink);
      b.path([[1.21,2.25,s*.16],[1.27,2.18,s*.23],[1.23,2.14,s*.30]],.032,ink);
      b.path([[1.19,2.03,s*.34],[1.25,1.99,s*.31],[1.28,1.97,s*.25]],.025,ink);
      b.path([[1.14,1.92,s*.36],[1.20,1.89,s*.31],[1.25,1.87,s*.26]],.022,ink);
      b.ball([.84,2.35,s*.30],[.13,.15,.13],ink);
      b.ball([.94,2.36,s*.30],[.055,.085,.075],body);
      for(let i=0;i<3;i++){
        b.rod([1.33,1.89-i*.035,s*.17],[1.43,1.90-i*.045,s*(.47+i*.045)],.012,.004,ivory);
      }
    }
    b.ball([1.32,1.86,0],[.17,.12,.20],ivory);
    b.poly([[-.1,.02],[.1,.02],[0,-.12]],.025,[1.43,1.93,-.01],ink,[0,Math.PI/2,0]);
    b.path([[1.45,1.84,0],[1.44,1.78,-.10],[1.39,1.78,-.16]],.018,ink);
    b.path([[1.45,1.84,0],[1.44,1.78,.10],[1.39,1.78,.16]],.018,ink);
  }
}

function dog(b,part,pug,variant) {
  const small=variant==='small-dog';
  const color=pug?'#c9af86':small?'#ab8365':'#99877e', dark=pug?'#39302e':small?'#624839':'#645c58';
  addOrganicBody(pug?'pug':'dog',variant,b);
  for(const s of [-1,1]) for(const x of [-.54,.51]) {
    const limb=part(x<0?'leg-back':'leg-front',(x<0?-1:1)*s,[x,1.12,s*.27]);
    animatedLeg(limb,x<0,color);
  }
  for(const s of [-1,1]){
    if(small) petEar(b,[.55,2.17,s*.29],[.14,.22,.10],dark,'#98726b',s);
    else petEar(b,[.57,1.94,s*.34],[.18,.26,.105],dark,'#82716b',s,true);
    b.ball([.91,1.90,s*.265],[.086,.096,.066],ink);
    b.ball([1.00,1.905,s*.265],[.013,.052,.043],'#80634a');
    b.ball([1.012,1.905,s*.265],[.008,.036,.023],ink);
    b.ball([1.019,1.925,s*.250],[.005,.012,.010],ivory);
    b.ball([.93,1.925,s*.31],[.025,.024,.016],ivory);
    b.ball([1.020,1.889,s*.283],[.004,.006,.006],'#ffffff');
    b.path([[.94,1.982,s*.282],[.98,1.989,s*.27],[1.01,1.965,s*.25]],.008,color);
    b.path([[.95,1.844,s*.285],[.98,1.84,s*.27],[1.01,1.855,s*.25]],.006,color);
    // Subtle nostrils and the split upper lip sit on the sculpted muzzle.
    const nx=pug?1.20:1.43;
    b.ball([nx,1.828,s*.055],[.008,.009,.016],'#18191b');
    b.path([[nx-.02,1.765,0],[nx-.025,1.74,s*.055],[nx-.06,1.75,s*.105]],.005,'#554b49');
  }
  b.ball([pug?1.15:1.38,1.82,0],[.075,.073,.12],ink);
  b.path(pug?[[-.68,1.40,0],[-.94,1.73,0],[-.74,1.92,.02],[-.61,1.74,.04]]:[[-.66,1.4,0],[-1.07,1.47,.04],[-1.36,1.76,.1]],.092,color);
}

// Closed, rounded feather volume. Its slightly arched spine and tapered edge
// remain three-dimensional from both sides as the articulated wings move.
function flightFeather() {
  return sharedShape('flight-feather-v3',()=>{
    const points=[], faces=[], flow=[], rings=14, sides=10;
    for(let i=0;i<=rings;i++) {
      const t=i/rings, width=Math.max(.008,Math.pow(Math.sin(Math.PI*t),.72)*(1-.28*t));
      for(let j=0;j<=sides;j++) {
        const a=j*Math.PI*2/sides;
        const u=Math.cos(a),bend=.11*t*t;
        points.push(u*width+bend, t, Math.sin(a)*width*.20+.09*Math.sin(Math.PI*t)+.08*t*u);
        flow.push(.5+.486*u,.025+t*.95,.97);
      }
    }
    for(let i=0;i<rings;i++) for(let j=0;j<sides;j++) {
      const a=i*(sides+1)+j,b=a+sides+1;
      faces.push(a,b,a+1,a+1,b,b+1);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    g.setAttribute('keratinFlow',new THREE.Float32BufferAttribute(flow,3));
    g.setIndex(faces);g.computeVertexNormals();return g;
  });
}
function flightPlume(batch,root,tip,width,color,facing=[0,0,1]) {
  // Preserve the full width of each vane as it fans out. A shortest-arc
  // rotation can roll an entire row edge-on along a downward-facing wing.
  const direction=vector(tip).sub(vector(root)), length=direction.length();
  direction.normalize();
  const across=direction.clone().cross(vector(facing));
  if(across.lengthSq()<.001)across.crossVectors(direction,new THREE.Vector3(1,0,0));
  across.normalize();
  const normal=across.clone().cross(direction);
  const orientation=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across,direction,normal));
  batch.add(flightFeather(),root,[width,length,width],color,identity,orientation);
}
function birdBeak(hummingbird) {
  return sharedShape(hummingbird?'hummingbird-beak-v2':'bird-beak-v2',()=>{
    const points=[],faces=[],rings=9,sides=12;
    for(let i=0;i<=rings;i++) {
      const t=i/rings, r=Math.max(.006,Math.pow(1-t,.82));
      for(let j=0;j<=sides;j++) {
        const a=j*Math.PI*2/sides;
        points.push(Math.cos(a)*r,Math.sin(a)*r*.72-(hummingbird?.10:.48)*t*t,t);
      }
    }
    for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
      const a=i*(sides+1)+j,b=a+sides+1;faces.push(a,a+1,b,a+1,b+1,b);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    g.setIndex(faces);g.computeVertexNormals();return g;
  });
}

function flight(b,part,code,variant) {
  if(variant==='heraldic')return eagleCrest(b,part);
  const owl=code==='owl', eagle=code==='raptor', dragon=code==='dragon';
  const body=variant==='raven'?'#292b30':variant==='hummingbird'?'#6e4f89':owl?'#917654':dragon?'#506f7e':eagle?'#755a44':'#5d8495';
  const light=variant==='raven'?'#44464a':variant==='hummingbird'?'#ab91bd':dragon?'#93b3ad':owl?'#dcc39b':eagle?'#f0e5c8':'#c6d7c4';
  addOrganicBody(code,variant,b);
  markSurface(b,dragon?'scales':'plumage');
  for(const s of [-1,1]){
    if(dragon) {
      b.ball([s*.155,1.85,.755],[.066,.071,.05],amber);
      b.ball([s*.155,1.85,.799],[.041,.056,.025],ink);
      b.rod([s*.17,1.96,.41],[s*.26,2.23,.17],.08,.006,ivory);
      b.rod([s*.18,1.56,.31],[s*.31,1.24,.43],.092,.047,body);
    }
    const wing=part('wing',s,[s*.20,1.75,0]);
    if(dragon) {
      const outline=[[0,.16],[s*.71,.65],[s*1.52,.82],[s*1.17,.23],[s*1.06,.36],[s*.79,.01],[s*.62,.17],[s*.25,-.28],[0,-.22]];
      wing.poly(outline,.09,[0,0,0],'#778f9e',[-.42,0,0]);
      for (const [x,y] of [[1.49,.8],[1.10,.28],[.78,.02],[.28,-.16]]) {
        wing.rod([s*.65,.54,-.08],[s*x,y,.055],.04,.014,body);
      }
    } else {
      // A rounded leading edge carries individually tapered secondaries and
      // primaries. Every plume is part of the original moving wing pivot.
      const mid=new THREE.Color(body).lerp(new THREE.Color(light),.18);
      wing.ball([s*.53,.14,-.04],[.59,.16,.17],body,[0,0,s*.19]);
      wing.ball([s*.93,.26,-.12],[.40,.12,.12],mid,[0,0,s*.22]);
      markSurface(wing,'plumage');
      for(let j=0;j<10;j++) {
        const x=.10+j*.095, y=.10+j*.024, length=.42+j*.018;
        const start=[s*x,y,-.025-j*.010], end=[s*(x+.10+j*.016),y-length,-.20-j*.018];
        flightPlume(wing,start,end,.111+j*.003,j%3?body:mid,[0,.43,1]);
      }
      for(let j=0;j<7;j++) {
        const x=.80+j*.069, y=.27+j*.026;
        const start=[s*x,y,-.09-j*.008],end=[s*(x+.25+j*.032),y-.27-j*.027,-.34-j*.022];
        flightPlume(wing,start,end,.104-j*.003,j%3?body:mid,[0,.43,1]);
      }
      // Overlapping coverts soften the transition into the flight feathers.
      for(let j=0;j<8;j++) {
        const x=.18+j*.125,y=.17+j*.029;
        flightPlume(wing,[s*x,y,.055],[s*(x+.12),y-.25,-.07],.098,j%2?mid:body,[0,.34,1]);
      }
    }
  }
  if(dragon) {
    b.ball([0,1.72,.83],[.19,.12,.23],body);
    b.path([[0,1.52,-.54],[.1,1.39,-.98],[.46,1.53,-1.40],[.59,1.77,-1.67]],.09,body);
    for(let j=0;j<6;j++) b.rod([0,1.92-j*.04,.34-j*.17],[0,2.10-j*.055,.25-j*.17],.065,.003,ivory);
  } else {
    const hummingbird=variant==='hummingbird', beakColor=variant==='raven'?ink:'#d9a850';
    if(!owl)b.add(birdBeak(hummingbird),[0,1.75,.765],[hummingbird?.045:.105,hummingbird?.045:.105,hummingbird?.52:.25],beakColor);
    // A fan of separate rounded tail feathers replaces the three oval bars.
    for(let j=-3;j<=3;j++) flightPlume(b,[j*.035,1.47,-.55],[j*.105,1.39,-1.13-Math.abs(j)*.025],.086,body,[0,1,0]);
    birdFace(b,code,variant,flightPlume,body,light);
  }
}

function fish(part,code,variant){
  if(code==='betta'){
    buildVeilBetta(part('veil-betta',1,[0,0,0]));
    return;
  }
  buildMarineFish(part('fish-body',1,[0,0,0]),part,code,variant);
}

function leaf(b,a,end,color){
  const d=vector(end).sub(vector(a)), length=d.length(), mid=vector(a).lerp(vector(end),.5);
  const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
  b.add(unitSphere,mid.toArray(),[length*.15,length*.52,length*.076],color,identity,q);
}
function bloom(b,x,y,z,scale,code,tint,shape={}) {
  const rose=code==='rose', sunflower=code==='sunflower', lotus=code==='lotus', small=code==='blossom';
  const petals=shape.petals ?? (rose?11:sunflower?16:lotus?10:small?5:6);
  const hue=shape.hue ?? (rose?'#b74455':sunflower?'#df9c2a':lotus?'#df919f':tint);
  const tip=shape.tip ?? (rose?'#dc6572':sunflower?'#f1b942':lotus?'#f1bcca':small?'#edd2cb':'#c98ba0');
  const layers=shape.layers ?? (rose||lotus?3:sunflower?2:1);
  // Petals curl around a gently forward-facing corolla so side views retain depth.
  for(let k=0;k<layers;k++) {
    const n=petals-k*(rose?3:1), radius=(rose?.33:lotus?.33:.36)*scale*(1-k*.25);
    for(let j=0;j<n;j++){
      const a=2*Math.PI*j/n+k*.67;
      const p=[x+Math.sin(a)*radius,y+Math.cos(a)*radius*.81+k*.036*scale,
        z-Math.cos(a)*radius*.44+k*.104*scale];
      const width=(shape.width ?? (rose?.24:lotus?.16:sunflower?.085:small?.18:.23))*scale*(1-k*.17);
      const height=(shape.height ?? (rose?.26:sunflower?.33:.31))*scale*(1-k*.18);
      b.ball(p,[width,height,(rose?.09:.065)*scale],j%4===0?tip:hue,[-.42,rose?.34:0,-a+(rose?.42:.05)]);
    }
  }
  b.ball([x,y+.025*scale,z+.045*scale],[scale*(sunflower?.245:.105),scale*(sunflower?.21:.10),.12*scale],sunflower?'#614333':rose?'#bd4856':amber);
  if (sunflower) for(let j=0;j<14;j++){
    const a=j*2.4,r=.048*Math.sqrt(j)*scale;
    b.ball([x+Math.cos(a)*r,y+Math.sin(a)*r*.84,z+.143*scale],[.025*scale,.022*scale,.018*scale],'#966a38');
  }
}

// Arrangements below follow the visible number and type of flowers in the
// linked tattoo photos. Remaining floral works get their own stable silhouette.
const floralPhotoDesigns={
  'wix-upload-2024-005':{rose:{arrangement:'double',blackwork:true}},
  'wix-upload-2024-007':{flower:{count:4,branch:true,small:true,hue:'#c45b70',tip:'#e39aab'}},
  'wix-upload-2024-008':{rose:{arrangement:'hearts'}},
  'wix-upload-2024-009':{flower:{count:1,petals:12,blackwork:true}},
  'wix-upload-2024-015':{rose:{arrangement:'twig',blackwork:true}},
  'wix-upload-2024-017':{flower:{count:2,petals:5,hue:'#c68f83',tip:'#e3b6a2'}},
  'wix-upload-2024-019':{rose:{arrangement:'locket',blackwork:true}},
  'wix-upload-2024-022':{flower:{count:3,petals:6,hue:'#cd5e87',tip:'#e590ae'}},
  'wix-upload-2024-023':{flower:{count:3,petals:7,hue:'#b77d8b',tip:'#d8a7b0'}},
  'wix-upload-2024-024':{flower:{count:4,branch:true,small:true,blackwork:true}},
  'wix-upload-2024-025':{rose:{arrangement:'fan',blackwork:true}},
  'wix-upload-2024-031':{flower:{count:2,branch:true,petals:5,blackwork:true}},
  'wix-upload-2024-032':{flower:{count:2,petals:13,layers:3,width:.13,hue:'#829a9e',tip:'#b8c5c4'}},
  'wix-upload-2024-033':{flower:{count:3,petals:7,blackwork:true}},
  'wix-upload-2024-040':{rose:{count:1,blackwork:true}},
  'wix-upload-2024-046':{flower:{count:3,petals:5,blackwork:true}},
  'wix-upload-2025-002':{sunflower:{count:1},flower:{count:2,petals:7}},
  'wix-upload-2025-026':{rose:{count:1,blackwork:true}},
  'wix-upload-2025-027':{flower:{count:2,blackwork:true}},
  'wix-upload-2025-008':{rose:{arrangement:'hands',blackwork:true}},
  'wix-upload-2025-028':{rose:{arrangement:'family'}},
  'wix-upload-2025-032':{blossom:{count:5,branch:true}},
  'wix-upload-2025-034':{flower:{count:1,petals:9,hue:'#ca9b8b',tip:'#ecd2bf'}},
  'wix-upload-2025-037':{rose:{count:1,blackwork:true}},
  'wix-upload-2026-078':{rose:{count:2},flower:{count:2}}
};
function floralRandom(seed){let state=seed>>>0;return()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};}
function plant(b,code,variant,identitySeed,design={}){
  if (code==='palm'){
    b.path([[0,0,0],[.09,.88,.03],[-.07,1.65,0],[.08,2.37,0]],.12,'#9d7853');
    for(let j=0;j<9;j++){
      const a=j*2.4, ux=Math.cos(a), uz=Math.sin(a);
      b.path([[.08,2.37,0],[.08+.56*ux,2.65,.56*uz],[.08+1.04*ux,2.29,1.04*uz]],.037,leaves);
      for(let k=1;k<=5;k++){
        const t=k/6, yy=2.37+.26*Math.sin(t*Math.PI)-.1*t;
        for(const s of [-1,1]) leaf(b,[.08+t*ux,yy,t*uz],[.08+t*ux+.18*ux-s*.19*uz,yy-.2,t*uz+.18*uz+s*.19*ux],s>0?'#688b58':leaves);
      }
    }
    return;
  }
  const rand=floralRandom(identitySeed || 1);
  const tint=design.hue || (variant==='plum'?'#955e82':'#cf99ab');
  const shape={...design};
  if(!shape.petals && code==='flower') shape.petals=5+Math.floor(rand()*4);
  const lean=(rand()-.5)*.28, leafLength=.40+rand()*.24;
  if(code==='lotus'){
    b.ball([-.15,.17,.02],[.58,.050,.42],'#78966b');
    b.rod([0,.13,0],[.1,.84,0],.049,.035,stem);
    bloom(b,.1,.86,0,1.32,code,tint,shape); return;
  }
  if(code==='blossom' || design.branch) {
    const count=design.count || (code==='blossom'?4+Math.floor(rand()*3):4);
    const tilt=.31+rand()*.28;
    b.path([[0,0,0],[lean*.6,.70,0],[tilt*.45,1.40,.02],[tilt,2.05,.02]],.045,'#78664f');
    for(let i=0;i<count;i++){
      const y=.52+i*1.44/Math.max(1,count-1), x=tilt*y/2.05, side=i%2?-1:1;
      const reach=(design.small?.23:.31)+rand()*.12;
      b.rod([x,y,0],[x+side*reach,y+.23,.035],.029,.012,'#77634f');
      leaf(b,[x,y,0],[x+side*(reach*.7),y+.25,.04],leaves);
      bloom(b,x+side*reach,y+.26,.04,design.small?.34:.43,'blossom',tint,shape);
    }
    return;
  }
  const count=design.count || 1;
  // Distinct stems, leaves and arrangements preserve the subject's silhouette.
  b.path([[0,0,0],[lean,.62,.03],[lean*.55,1.32,0],[lean,1.73,.03]],code==='sunflower'?.064:.043,stem);
  for(let i=0;i<3;i++){
    const y=.43+i*.32, side=(i%2?-1:1)*(rand()>.5?1:-1), x=lean*y/1.73;
    b.rod([x,y,0],[x+side*.16,y+.12,.055],.023,.015,stem);
    leaf(b,[x+side*.09,y+.06,.02],[x+side*leafLength,y+.27+rand()*.12,.15],leaves);
    if(code==='rose') b.rod([x,y+.18,.02],[x+side*.09,y+.27,.03],.026,.004,'#945e56');
  }
  bloom(b,lean,1.77,.03,code==='sunflower'?1.29:1.05,code,tint,shape);
  for(let i=1;i<count;i++){
    const side=i%2?-1:1, height=1.36-(i-1)*.25, x=lean+side*(.47+(i>2?.13:0));
    b.path([[lean*.4,.48+i*.12,0],[lean+side*.20,height-.22,.03],[x,height,.04]],.032,stem);
    leaf(b,[lean+side*.18,height-.27,.03],[x+side*.15,height-.12,.08],leaves);
    bloom(b,x,height,.06,.70+rand()*.10,code,tint,shape);
  }

}

const templates=new Map();
let templateBytes=0;
export const supportedModels = Object.freeze((
  'tiger flower symbols gorilla dragon bird turtle face bear heart rose web snake butterfly skull flame blossom lips dog paw pug betta arrows lotus moon geometry tribal lion cub lettering cat sunflower helmet eye raptor cassette insect palm anglerfish sailboat seahorse fish cross owl music greenfigure swordfish moth scales compass hand plane rope forest mechanism jellyfish octopus frog vehicle wings scorpion reaper lioness elk anubis windmill hourglass'
).split(' '));
const truckId='wix-upload-2024-039',mooseId='wix-upload-2024-047';
const trioId='wix-upload-2026-065';
const memoryId='wix-upload-2024-022';
const islandId='wix-upload-2025-011';
const scorpionId='wix-upload-2024-032',talismanId='wix-upload-2026-077';
const tapeId='wix-upload-2025-007',armourId='wix-upload-2025-003';
const motorId='wix-upload-2024-021',voyageId='wix-upload-2024-003';
const mapId='wix-upload-2024-018',wedjatId='wix-upload-2025-004';
const floralScenes=new Set([...botanicalStudies,...Object.keys(lineDesigns),...Object.keys(wristDesigns)]);
const dioramas=new Set([lionessId,wireId,...sleeveDesigns,...etchedDesigns,...floralScenes,islandId,scorpionId,talismanId,tapeId,armourId,motorId,voyageId,mapId,wedjatId,...landscapeFrames,...Object.keys(skullFrames),truckId,trioId,memoryId]);
const handCarved=new Set(['sailboat','anubis','elk','reaper']);
const stationaryParts=new Set(['planked-hull','tarred-lines','medusa-glass','octopus-iris','inlaid-silver','silk-rims','obsidian-lines','porcelain-lines','flower-ink','palm-wood','island-sand','seed-head','spring-bark','trumpet','darner','flight-path','driftwood','quills','chain-stones','infinity-ribbon','cabochons','starlight','leaf-ribs','garden-wings','time-ink','cuirass-plate','bronze-inlay','cuirass','ink-tiles','ink-flecks','cassette-label','treetops','scoop-teeth','scoop-tongue','belt-base','polished-alloy','bezel','map-card','globe-paper','map-lines','dial-paper','eye-frame','inlaid-lines','temple-inlay','watch-case','tooth-bone','bone-grip','crescent-blade','striped-cloth','mask-inlay','jackal-eyes','riverbed','moonstone','current','truck-emblems','truck-chrome','trail']);

function makeTemplate(code,variant,identitySeed,workId) {
  if(code==='hourglass')return makeHourglass(new Batch(materialFor('mechanism')));
  const floralDesign=floralPhotoDesigns[workId]?.[code] || {};
  const root=new THREE.Group(), body=new Batch(code==='flame'?tattooFire:materialFor(code)), parts=[];
  function part(motion,side,pos,surface=code){
    const batch=new Batch(materialFor(surface));
    parts.push({batch,motion,side,pos});
    return batch;
  }
  const mooseTrail=workId===mooseId&&code==='forest';
  const sceneWork=dioramas.has(workId)||mooseTrail;
  let flameRise;
  if(workId===lionessId){
    if(code==='lioness'){
      addOrganicBody(code,variant,body);
      lionessFace(body,part);
    }else lionessFlowers(body,part);
    root.scale.setScalar(1.412);root.position.y=.1;
  }else if(workId===wireId){
    if(code==='snake')serpent(body,workId);
    else if(code==='symbols')forearmWire(body);
    else climbingRose(body,part);
    root.scale.setScalar(.924);root.position.y=.214;
  }else if(fineSigns.has(workId))raisedSign(body,part,workId,code);
  else if(code==='sailboat')brig(body,part);
  else if(sleeveDesigns.has(workId))sleeve(body,part,workId);
  else if(etchedDesigns.has(workId))etchedPiece(body,part,code,workId);
  else if(lineDesigns[workId])fineFlowers(body,part,lineDesigns[workId]);
  else if(wristDesigns[workId])drawBouquet(body,part,wristDesigns[workId]);
  else if(botanicalStudies.has(workId))study(body,part,code,workId);
  else if(workId===islandId)island(body,part,code);
  else if(workId===talismanId){
    talisman(body,part,code);
    root.scale.setScalar(.837);
  }else if(workId===scorpionId)scorpionGarden(body,part,code);
  else if(workId===armourId)armour(body,part);
  else if(workId===tapeId){
    buildTape(body,part);
    root.scale.setScalar(.784);
  }
  else if(workId===voyageId)voyageClock(body,part,code);
  else if(workId===motorId){
    buildMotor(body,part);
    root.rotation.set(.167,-.663,0,'YXZ');
  }else if(workId===wedjatId)wedjat(body,part);
  else if(workId===mapId){
    if(code==='eye')mapEye(body,part);
    else mapCompass(body,part);
  }else if(skullFrames[workId])buildSkullFrame(body,part,skullFrames[workId],code,identitySeed);
  else if(workId===memoryId){
    if(code==='skull')embracingPair(body);
    else memorialFlowers(body);
  }else if(workId===trioId){
    if(code==='skull')skullTrio(body);
    else{body.material=curlingFire;flameRise=swirlingFire(body);}
  }else if(mooseTrail)mountainPath(body,part);
  else if(workId===truckId){
    timberTruck(body,part,code);
    if(code==='vehicle')root.rotation.y=-.816;
  }else if(sceneWork)landscape(body,part,workId,code);
  else switch(code){
    case 'tiger': case 'lion': case 'cub': case 'cat': feline(body,part,code,variant); break;
    case 'dog': case 'pug': dog(body,part,code==='pug',variant); break;
    case 'reaper': buildReaper(body,part); break;
    case 'anubis': jackalMask(body,part); break;
    case 'elk': buildMoose(body,part); break;
    case 'gorilla': buildSilverback(body,part,materialFor); break;
    case 'bear': littleBear(body); break;
    case 'flame': buildSculpturalFlame(body); break;
    case 'heart':
      if(variant==='rainbow') rainbowHeart(body);
      else buildSculpture(code,body,identitySeed,workId);
      break;
    case 'web':
      if(variant==='elbows') elbowWebs(body);
      else buildSculpture(code,body);
      break;
    case 'bird': case 'owl': case 'raptor': case 'dragon': flight(body,part,code,variant); break;
    case 'butterfly': case 'moth': case 'insect': buildInsectSculpture(body,part,code,variant); break;
    case 'seahorse': case 'fish': case 'betta': case 'anglerfish': case 'swordfish': fish(part,code,variant); break;
    case 'snake': serpent(body,workId); break;
    case 'turtle': addTurtleShellAndFlippers(body,part); break;
    case 'rope':
      if(workId==='wix-upload-2025-035')towline(body);
      else buildSculpture(code,body,identitySeed,workId);
      break;
    case 'rose':
      if (variant === 'prototype') buildPrototypeRose(body);
      else buildDetailedPlant(body,code,variant,identitySeed,floralDesign);
      break;
    case 'skull':
      if (variant === 'prototype') buildPrototypeSkulls(body);
      else buildSculpture(code,body,identitySeed,workId);
      break;
    case 'flower':
      if(variant==='six-petals') sixPetals(body);
      else buildDetailedPlant(body,code,variant,identitySeed,floralDesign);
      break;
    case 'blossom':
      if(variant==='shoulder' || variant==='fine-line') floweringSpray(body,variant==='shoulder');
      else buildDetailedPlant(body,code,variant,identitySeed,floralDesign);
      break;
    case 'palm': case 'sunflower': case 'lotus': buildDetailedPlant(body,code,variant,identitySeed,floralDesign); break;
    default:
      if(!supportedModels.includes(code)) throw new Error('Motif 3D inconnu : '+code);
      if (!build2024(code,body,workId,part) && !buildSculpture(code,body,identitySeed,workId)) throw new Error('Motif sans représentation : '+code);
  }
  // The open rainbow has no solid surface to carry the generic heart glint.
  const posedHands=code==='hand'&&workId==='wix-upload-2025-008';
  if (!sceneWork&&!fineSigns.has(workId)&&!handCarved.has(code)&&!posedHands&&workId!=='wix-upload-2025-035'&&(code!=='heart'||variant!=='rainbow'))addSculpturalDetails(body,code,variant,identitySeed);
  if(!sceneWork&&!fineSigns.has(workId)&&!swimmers.has(code)&&!handCarved.has(code)&&!['face','gorilla','snake','octopus','jellyfish','turtle','bird','raptor','owl','insect'].includes(code)) enhanceAnimal({code,variant,workId,identitySeed,body,part});
  // Keep black-and-grey tattoo interpretations neutral rather than applying
  // the default bright colours used by the garden variants.
  const greyLion=code==='lion'&&variant==='crowned';
  if (variant === 'blackwork' || floralDesign.blackwork || greyLion || workId===lionessId) {
    const neutral=greyLion?parts.filter(({motion})=>motion.startsWith('leg-')||motion==='lion-tail'):parts;
    for (const batch of [body, ...neutral.map(part => part.batch)]) {
      for (let i=0; i<batch.colors.length; i+=3) {
        const value = batch.colors[i]*.2126 + batch.colors[i+1]*.7152 + batch.colors[i+2]*.0722;
        batch.colors[i] = batch.colors[i+1] = batch.colors[i+2] = value;
      }
    }
  }
  const core=body.mesh();
  if(workId==='wix-upload-2025-002'&&code==='sunflower')core.userData.sunflowerSlot=true;
  if(sleeveDesigns.has(workId)||etchedDesigns.has(workId)||fineSigns.has(workId)&&code!=='web')core.userData.motion='obsidian-lines';
  if(workId===islandId&&code==='palm')core.userData.motion='palm-wood';
  if(workId===islandId&&code==='plane'){
    core.userData.motion='banking';
    bankPlane(core,0);
  }
  if(code==='sailboat')core.userData.motion='planked-hull';
  if(workId===armourId)core.userData.motion='cuirass-plate';
  if(workId===lionessId&&code==='lioness')core.userData.motion='lioness-face';
  if(workId===wireId&&code==='symbols')core.userData.motion='inlaid-silver';
  if(skullFrames[workId]&&code==='skull')core.userData.anatomicalSlot=true;
  if(workId===mapId&&code==='compass')core.userData.motion='bezel';
  if(flameRise)core.geometry.setAttribute('flameRise',flameRise);
  if(!core&&!swimmers.has(code)) throw new Error('Motif sans géométrie : '+code);
  if (['tiger','lion','cub','cat','dog','pug'].includes(code)) core.userData.motion='animal-body';
  if(workId==='wix-upload-2025-035'&&code==='rope')core.userData.motion='fish-body';
  if(core)root.add(core);
  for(const {batch,motion,side,pos} of parts){
    const mesh=batch.mesh();
    if(motion==='veil-betta')mesh.material=swimMaterial(mesh.material);
    if(motion==='horsehair')rigCrest(mesh);
    if(motion==='voyageurs')rigFlex(mesh,crew);
    if(motion==='smoke')rigFlex(mesh,smokeShape);
    if(motion==='reefed-sail')rigFlex(mesh,sails);
    if(motion==='loose-tape')rigFlex(mesh,ribbon);
    if(motion==='belt-ridges')rigBelt(mesh);
    if(motion==='upper-lid')rigLid(mesh);
    if((code==='lion'||code==='cub')&&motion.startsWith('leg-'))rigPaw(mesh,motion==='leg-back');
    if(motion==='lion-tail')rigFlex(mesh,sign=>tailBrush(sign,code==='cub',greyLion));
    if(motion==='lion-lids')rigLionLids(mesh,code==='cub',greyLion||code==='lioness',code==='lioness');
    if(motion==='trailing-robe')rigRobe(mesh);
    if(motion.startsWith('moose-'))rigMoose(mesh,motion);
    if(motion.startsWith('ape-'))rigApe(mesh,motion);
    mesh.position.set(...pos); mesh.userData={motion,side};
    // Lion details share the body's height during sit transitions.
    if(motion.startsWith('lion-'))core.add(mesh);
    else root.add(mesh);
  }
  // These portraits span two material batches in the same modelling space.
  // Normalizing their bounds independently would split the face from its frame.
  if(workId===arrowsId){
    root.scale.setScalar(1.57);
    root.position.y=-.182;
    return root;
  }
  if(workId==='wix-upload-2024-029'&&code==='octopus'){
    root.scale.setScalar(.84);
    root.position.y=.61;
    return root;
  }
  if(workId==='wix-upload-2025-035'){
    root.scale.setScalar(1.09);
    return root;
  }
  // Both materials of the snake-and-lips tattoo travel on the same path.
  if(workId==='wix-upload-2026-067'){
    root.position.y=.14;
    root.scale.setScalar(.89);
    return root;
  }
  if(sceneWork||code==='elk')return root;
  const frame=portraitFrames[workId];
  if(frame){
    const scale=3.25/frame.height;
    root.rotation.set(0,frame.yaw,frame.roll);
    root.scale.setScalar(scale);
    root.position.set(0,-frame.base*scale,0);
    return root;
  }
  if(code==='gorilla'){
    root.scale.setScalar(1.011);
    return root;
  }
  const box=new THREE.Box3().setFromObject(root);
  // Keep each existing swimming scale after lifting the water mesh out
  // of the animal, including the imported anglerfish's authored origin.
  if(swimmers.has(code)||code==='lotus'){
    const rx=code==='lotus'?1.2:1.34,rz=code==='lotus'?.8:.70;
    box.expandByPoint(new THREE.Vector3(-rx,0,-rz));
    box.expandByPoint(new THREE.Vector3(rx,.47,rz));
  }
  const size=box.getSize(new THREE.Vector3());
  const centre=box.getCenter(new THREE.Vector3());
  const scale=3.25/Math.max(size.x,size.y,size.z,.1);
  root.position.set(-centre.x*scale,-box.min.y*scale,-centre.z*scale);
  root.scale.setScalar(scale);
  return root;
}

const flora=new Set(['flower','rose','blossom','palm','sunflower','lotus']);
const flying=new Set(['bird','owl','raptor','dragon','insect','butterfly','moth']);
const breathing=new Set(['tiger','lion','cub','cat','pug','dog','gorilla','bear','snake','turtle']);
const swimmers=new Set(['seahorse','fish','betta','anglerfish','swordfish']);
function hash(text) {
  let h=0;
  for(const ch of text) h=(Math.imul(h,31)+ch.charCodeAt(0))>>>0;
  return h;
}
function variantFor(code,work,seed){
  const variants = photoVariants[work.id];
  if(variants && variants[code]) return variants[code];
  if ((code==='rose' && work.id==='wix-upload-2026-062') ||
      (code==='skull' && work.id==='wix-upload-2026-065')) return 'prototype';
  if ((code==='tiger' && work.id==='wix-upload-2026-035') ||
      (code==='butterfly' && ['wix-upload-2025-027','wix-upload-2026-064','wix-upload-2026-070'].includes(work.id))) return 'blackwork';
  if(code==='cat' && /noir/i.test(work.title||'')) return 'black';
  if(code==='flower' && seed%2) return 'plum';
  return '';
}

const photoVariants = {
  'wix-upload-2024-015': {butterfly:'blackwork'},
  'wix-upload-2024-013': {bird:'raven'},
  'wix-upload-2024-014': {bird:'hummingbird'},
  'wix-upload-2024-020': {raptor:'heraldic'},
  'wix-upload-2024-028': {lion:'crowned'},
  'wix-upload-2024-038': {moth:'mothdog'},
  'wix-upload-2024-045': {anglerfish:'spiny'},
  'wix-upload-2025-023': {cat:'sleepy'},
  'wix-upload-2025-041': {moth:'ornamental'},
  'wix-upload-2026-071': {cat:'cocotte'},
  'wix-upload-2025-001': {cat:'black',rose:'blackwork',blossom:'blackwork'},
  'wix-upload-2025-003': {helmet:'bronze'},
  'wix-upload-2025-004': {eye:'blackwork'},
  'wix-upload-2025-005': {raptor:'blackwork'},
  'wix-upload-2025-007': {cassette:'blackwork'},
  'wix-upload-2025-008': {rose:'blackwork',hand:'blackwork',insect:'blackwork'},
  'wix-upload-2025-009': {tribal:'blackwork'},
  'wix-upload-2025-010': {geometry:'blackwork'},
  'wix-upload-2025-012': {anglerfish:'blackwork',sailboat:'blackwork'},
  'wix-upload-2025-013': {anglerfish:'blackwork'},
  'wix-upload-2025-017': {seahorse:'tropical',fish:'tropical'},
  'wix-upload-2025-014': {skull:'blackwork',rose:'blackwork',compass:'blackwork'},
  'wix-upload-2025-015': {tiger:'blackwork'},
  'wix-upload-2025-016': {blossom:'blackwork'},
  'wix-upload-2026-040': {heart:'rainbow'},
  'wix-upload-2026-063': {web:'elbows'},
  'wix-upload-2026-066': {blossom:'fine-line'},
  'wix-upload-2026-068': {dog:'small-dog'},
  'wix-upload-2026-079': {blossom:'shoulder'},
  'wix-upload-2026-082': {flower:'six-petals'}
};

// [x, ground offset, z, scale] arranges companion motifs around the subject.
const compositions = {
  'wix-upload-2024-047': {forest:[0,0,0,1]},
  'wix-upload-2024-008': {heart:[-.17,.19,.094,.58]},
  'wix-upload-2024-015': {rose:[.15,0,0,.91],butterfly:[-.637,2.453,.36,.343]},
  'wix-upload-2025-028': {bird:[.693,2.31,.11,.35]},
  'wix-upload-2025-001': {rose:[-.96,0,.32,.54],blossom:[.87,0,-.26,.43]},
  'wix-upload-2025-008': {rose:[-.157,0,0,.626],hand:[.093,1.477,.113,.616],insect:[.669,2.566,.136,.31]},
  'wix-upload-2025-012': {sailboat:[-.421,.018,.326,.60]},
  'wix-upload-2025-015': {flower:[-.98,0,.45,.56]},
  'wix-upload-2026-039': {bird:[.08,1.46,-.14,.75],face:[0,.80,0,.54],turtle:[-.10,0,.22,.49]},
  'wix-upload-2026-040': {bear:[0,.57,.24,.60],heart:[0,0,-.31,1.13]},
  'wix-upload-2026-064': {snake:[-1.05,0,.35,.59],butterfly:[.93,1.67,-.03,.34],flower:[1.03,0,.52,.49]},
  'wix-upload-2026-067': {lips:[0,0,0,1]},
  'wix-upload-2025-035': {rope:[0,0,0,1]},
  'wix-upload-2024-029': {skull:[-.047,.388,.289,.307]},
  'wix-upload-2026-068': {paw:[-.96,0,.40,.29]},
  'wix-upload-2026-070': {butterfly:[-.91,1.64,-.12,.34],rose:[1.23,0,.42,.46],face:[.65,1.36,-.31,.55]},
  [arrowsId]: {symbols:[0,0,0,1]},
  'wix-upload-2026-078': {flower:[-.70,.25,.25,.63]}
};

const plans=new WeakMap();
function planFor(work){
  if(plans.has(work))return plans.get(work);
  const seed=hash(String(work.id||work.title));
  const recipes=work.models.map((code,i)=>{
    const variant=variantFor(code,work,seed);
    // Retain work-specific sculptures where the builder uses the artwork's
    // identity; otherwise reuse geometry for smoother navigation.
    const individual=fineSigns.has(work.id) || dioramas.has(work.id) || work.id===mooseId || code==='snake' || code==='compass' || code==='face' || code==='skull' || code==='symbols' || code==='geometry' || code==='tribal' || code==='heart' || code==='hand' || code==='rope' || code==='octopus' || code==='mechanism' || flora.has(code);
    const identity=String(work.id || work.title)+':'+code+':'+i;
    const identitySeed=individual?hash(identity):0;
    const key=code+':'+variant+(individual?':'+identity:'');
    return {code,variant,identitySeed,key,id:work.id};
  });
  plans.set(work,recipes);
  return recipes;
}
function templateFor(recipe){
  const {key,code,variant,identitySeed,id}=recipe;
  if(templates.has(key))return templates.get(key).root;
  const root=makeTemplate(code,variant,identitySeed,id);
  let bytes=0;
  root.traverse(node=>{
    const g=node.geometry;
    if(!g)return;
    for(const a of Object.values(g.attributes))bytes+=a.array.byteLength;
    bytes+=g.index?.array.byteLength||0;
  });
  templateBytes+=bytes;
  templates.set(key,{root,bytes});
  return root;
}

// Evict only unique, packed geometry whose last active and parked clone is
// gone. Materials, textures and imported rigs have separate shared owners.
export function trimTemplates(active,parked,limit,pending){
  if(templateBytes<=limit)return;
  const keep=new Set();
  if(pending)for(const recipe of planFor(pending))keep.add(recipe.key);
  for(const pool of [active,parked])for(const group of pool.values()){
    for(const key of group.userData.recipeKeys)keep.add(key);
  }
  for(const [key,{root,bytes}] of templates){
    if(keep.has(key)||key.startsWith('hourglass:'))continue;
    root.traverse(node=>node.geometry?.dispose());
    templates.delete(key);
    templateBytes-=bytes;
    if(templateBytes<=limit)break;
  }
}

// Prepare no more than one missing sculpture per turn. A direct visit can
// always finish the same recipe synchronously for immediate inspection.
export function prepareMotif(work){
  for(const recipe of planFor(work)){
    if(templates.has(recipe.key))continue;
    templateFor(recipe);
    return false;
  }
  return true;
}

export function createMotif(work){
  const group=new THREE.Group(), animated=[];
  const seed=hash(String(work.id || work.title));
  const models=work.models;
  group.userData.workId=work.id;
  const portrait=portraitFrames[work.id],sceneWork=dioramas.has(work.id);
  const framed=!!portrait||work.id===arrowsId||work.id==='wix-upload-2026-040'||work.id==='wix-upload-2024-008';
  const bouquet=['wix-upload-2025-008','wix-upload-2024-015','wix-upload-2025-028'].includes(work.id);
  if(!Array.isArray(models)||!models.length) throw new Error('Cette œuvre demande au moins un motif.');
  const recipes=planFor(work);
  group.userData.recipeKeys=recipes.map(recipe=>recipe.key);
  models.forEach((code,i)=>{
    const piece=templateFor(recipes[i]).clone(),pivot=new THREE.Group();
    pivot.add(piece); group.add(pivot);
    textureMotif(code,pivot,piece);
    if(i>0&&!portrait&&!sceneWork){
      const angle=(i-1)*2.40+.47;
      pivot.position.set(Math.cos(angle)*1.62,0,Math.sin(angle)*1.0+.45);
      pivot.scale.setScalar(i===1?.53:.39);
    }
    const layout=skullFrames[work.id]&&code!=='rose'?skullFrames[work.id].placement:compositions[work.id]?.[code];
    if(layout) {
      pivot.position.set(layout[0],layout[1],layout[2]); pivot.scale.setScalar(layout[3]);
    } else if(flying.has(code)) pivot.position.y=.66;
    if(work.id==='wix-upload-2024-029'&&code==='skull')pivot.rotation.z=-.36;
    const hover=pivot.position.y;
    pivot.userData.animalCode=code;
    pivot.userData.animalBase={x:pivot.position.x,y:pivot.position.y,z:pivot.position.z};
    const backdrop=sceneWork||work.id===mooseId&&code==='forest';
    const yaw=framed||bouquet||backdrop?0:.2*(i%2?-1:1);
    pivot.rotation.y=yaw;
    const motion=code==='sailboat'?'moored':backdrop?'landscape':(framed||bouquet&&!flying.has(code))?'framed':flora.has(code)||code==='flame'||code==='web'?'sway':flying.has(code)?'hover':breathing.has(code)?'breathe':swimmers.has(code)?'swim':'suspend';
    if(sleeveDesigns.has(work.id))animated.push({object:pivot,motion:'turn-cuff',phase:(seed%997)*.016,
      side:code==='geometry'?.356:.112});
    if(floralScenes.has(work.id))animated.push({object:pivot,motion:'floral-wind',phase:(seed%997)*.016});
    if(!backdrop)animated.push({object:pivot,motion,baseY:hover,baseYaw:yaw,phase:(seed%997)*.016+(framed||bouquet?0:i)});
    for(const mesh of piece.children){
      if(mesh.userData.motion&&!stationaryParts.has(mesh.userData.motion)) animated.push({object:mesh,motion:mesh.userData.motion,side:mesh.userData.side,phase:(seed%997)*.016+(code==='rope'?0:i),restPhase:(seed%997)*.016+i*1.7,code,baseX:mesh.position.x,baseY:mesh.position.y});
    }
  });
  if(hasPool(work))group.add(poolAtHome(work,group));
  const primaryBounds=new THREE.Box3().setFromObject(portrait||bouquet||sceneWork?group:group.children[0]);
  group.userData.motionSeed=(seed%997)*.016;
  // The animated pivot already includes any flight height. Keep the aim
  // point relative to that pivot so a hovering bird is not counted twice.
  group.userData.focusHeight=primaryBounds.getCenter(new THREE.Vector3()).y-group.children[0].position.y;
  if(models[0]==='gorilla')group.userData.focusHeight=1.889;
  if(models[0]==='elk')group.userData.focusHeight=1.846;
  const framing=framed?new THREE.Box3().setFromObject(group):primaryBounds;
  group.userData.viewExtent=framing.getSize(new THREE.Vector3());
  group.userData.animatedParts=animated;
  return group;
}

export function animateMotif(group,time,visitorPosition){
  animateAnimal(group,time,visitorPosition);
  // Each component remains selectable in its own pivot. Their modelling
  // frames coincide, so one animal supplies the complete moving pose.
  const workId=group.userData.workId;
  if(workId===wireId||workId===lionessId){
    const code=workId===wireId?'snake':'lioness';
    const leader=group.children.find(p=>p.userData.animalCode===code);
    if(leader)for(const piece of group.children){
      if(piece===leader||!piece.userData.animalBase)continue;
      piece.position.copy(leader.position);
      piece.quaternion.copy(leader.quaternion);
    }
  }
  swimScales(time);
  moveTides(time);
  ripplePools(time);
  flowStreams(time);
  // The visitor's approach adds a subtle reaction; idle motion stays active at a distance.
  const proximity=visitorPosition ? Math.max(0,1-group.position.distanceTo(visitorPosition)/6) : 0;
  for(const p of group.userData.animatedParts){
    const t=time+p.phase, obj=p.object;
    if(group.userData.workId==='wix-upload-2024-029'&&obj.userData.animalCode==='skull'){
      const animal=group.children[0],base=obj.userData.animalBase;
      obj.position.set(base.x,base.y,base.z).applyQuaternion(animal.quaternion).add(animal.position);
      obj.quaternion.copy(animal.quaternion);obj.rotateZ(-.36);
      continue;
    }
    if((group.userData.workId==='wix-upload-2026-067'&&obj.userData.animalCode==='lips')||
       (group.userData.workId==='wix-upload-2025-035'&&obj.userData.animalCode==='rope')){
      const leader=group.children[0];
      obj.position.copy(leader.position);obj.quaternion.copy(leader.quaternion);
      continue;
    }
    if(obj.userData.locomotion){
      if(p.motion==='breathe')obj.rotation.z=.008*Math.sin(t*1.85);
      continue;
    }
    switch(p.motion){
      case 'belt-ridges': turnBelt(obj,time);break;
      case 'floral-wind':
        obj.rotation.z=.021*Math.sin(t*.932)+.009*Math.sin(t*1.638);
        obj.rotation.y=.056*Math.sin(t*.713);
        break;
      case 'dragonfly-wing': danceWings(obj,p.side,t);break;
      case 'palm-crown':
        obj.rotation.x=.052*Math.sin(t*1.072+p.side*.263);
        obj.rotation.z=.063*Math.cos(t*.917+p.side*.572)+.019*Math.sin(t*2.113);
        break;
      case 'banking': bankPlane(obj,t);break;
      case 'island-tide': obj.position.y=.012+.019*Math.sin(t*1.462);obj.position.z=.021*Math.sin(t*1.462);break;
      case 'yoke': case 'pan': animateScales(obj,p.side,t);break;
      case 'turn-cuff': obj.rotation.y=p.side*Math.sin(.393*t);break;
      case 'mandala-heart': obj.rotation.z=p.side*(.064*Math.sin(t*.409)+.026*Math.sin(t*.918));break;
      case 'pendant-fall': obj.rotation.z=.073*Math.sin(1.451*t)+.016*Math.sin(2.478*t);break;
      case 'pincer': obj.rotation.z=.116*Math.sin(t*1.348+.731*p.side)-.021;break;
      case 'sting': obj.rotation.z=.113*Math.sin(t*1.56)+.033*Math.sin(t*3.266);break;
      case 'horsehair': flex(obj,.683*Math.sin(1.583*t)+.303*Math.sin(t*3.074));break;
      case 'shield-wall':
        obj.rotation.y=.029*Math.sin(t*.803);
        obj.position.y=p.baseY+.013*Math.sin(t*1.64);
        break;
      case 'smoke': flex(obj,.793*Math.sin(t*1.196)+.2*Math.cos(t*1.932));break;
      case 'moored':
        obj.position.y=p.baseY+.014*Math.sin(t*1.26);
        obj.rotation.z=.021*Math.sin(t*1.26+.7);
        obj.rotation.x=.039*Math.sin(t*.93);
        obj.rotation.y=p.baseYaw+.059*Math.sin(.576*t);
        break;
      case 'reefed-sail': flex(obj,.716*Math.sin(t*1.26+.28)+.271*Math.sin(t*2.74));break;
      case 'loose-tape': flex(obj,Math.sin(t*1.623)*.785+.215*Math.sin(2.41*t));break;
      case 'spool': case 'pulley': case 'clockwork': obj.rotation.z=time*p.side;break;
      case 'map-pointer': obj.rotation.z=1.361+.091*Math.sin(.95*t)+.023*Math.sin(2.043*t);break;
      case 'upper-lid': blink(obj,t);break;
      case 'dial-hour': obj.rotation.z=.907-time*.003;break;
      case 'dial-minute': obj.rotation.z=-1.191-time*.036;break;
      case 'trailing-robe': obj.morphTargetInfluences[0]=.69*Math.sin(.877*t)+.31*Math.cos(1.419*t);break;
      case 'mill-wheel': obj.rotation.z=-t*.43;break;
      case 'voyageurs': case 'canoe':
        if(p.motion==='voyageurs')flex(obj,Math.sin(t*2.106));
        obj.position.y=p.baseY+.009*Math.sin(t*1.94);
        obj.rotation.z=.012*Math.sin(t*1.31);
        break;
      case 'leg-front': case 'leg-back': {
        let pivot=obj;while(pivot.parent&&pivot.parent!==group)pivot=pivot.parent;
        const motion=pivot.userData.locomotion;
        const rest=motion?.rest ?? animalRest(p.code,time,p.restPhase);
        const run=motion?.run ?? animalRun(p.code,time,p.restPhase);
        const step=motion?.step ?? animalStep(time,p.restPhase,run);
        const swing=p.side*Math.cos(step);
        const lift=Math.max(0,swing)*(.048+.073*run)*(1-rest),back=p.motion==='leg-back';
        obj.rotation.z=(back?-.83:.77)*rest+p.side*Math.sin(step)*(.28+run*.17)*(1-rest);
        if(p.code==='lion'||p.code==='cub')plantPaw(obj,back,p.baseY,lift);
        else obj.position.y=p.baseY-.29*rest+lift;
        break;
      }
      case 'lioness-face':
        for(const child of obj.children)if(child.userData.motion==='lion-lids')blinkLion(child,t);
        break;
      case 'animal-body': {
        let pivot=obj;
        while(pivot.parent&&pivot.parent!==group)pivot=pivot.parent;
        obj.position.y=-.29*(pivot.userData.locomotion?.rest ?? animalRest(p.code,time,p.restPhase));
        if(p.code==='lion'||p.code==='cub'){
          for(const child of obj.children){
            if(child.userData.motion==='lion-lids')blinkLion(child,t);
            if(child.userData.motion==='lion-tail'){
              const tempo=p.code==='cub'?1.827:1.28;
              flex(child,.695*Math.sin(tempo*t)+.294*Math.sin(2.52*t+.637));
            }
          }
        }
        break;
      }
      case 'veil-betta': swimVeil(time);obj.position.y=.065*Math.sin(t*1.34);break;
      case 'falling-sand': obj.material.uniforms.time.value=time; break;
      case 'fish-body': obj.position.x=.12*Math.sin(t*1.1); obj.position.y=.07*Math.sin(t*1.5); break;
      case 'crest-wing': obj.rotation.z=p.side*Math.sin(t*1.67)*.058;break;
      case 'moose-head':case 'moose-eyes':case 'moose-rack':case 'moose-front':case 'moose-hind':
        poseMoose(obj,p.motion,p.side,t,obj.parent.parent.userData.locomotion);
        break;
      case 'ape-arm':case 'ape-leg':case 'ape-face':
        poseApe(obj,p.motion,p.side,t,obj.parent.parent.userData.locomotion);
        break;
      case 'fore-paddle':
        obj.rotation.x=p.side*(.036+.179*Math.sin(2.04*t));
        obj.rotation.y=p.side*(.11+.123*Math.cos(2.04*t));break;
      case 'hind-paddle':
        obj.rotation.x=p.side*(.05+.10*Math.sin(2.04*t-1.2));
        obj.rotation.y=-p.side*(.12+.104*Math.cos(2.04*t-1.2));break;
      case 'wing': obj.rotation.z=p.side*Math.sin(t*2.65)*.32; break;
      case 'flutter': obj.rotation.y=p.side*(.38+.42*Math.sin(t*(5.8+proximity*2))); break;
      case 'lantern': case 'dorsal-fin': case 'tail':
        obj.position.x=p.baseX+.12*Math.sin(t*1.1);
        obj.position.y=p.baseY+.07*Math.sin(t*1.5);
        if(p.motion==='tail')obj.rotation.y=Math.sin(t*2.8)*.24;
        else if(p.motion==='dorsal-fin')obj.rotation.y=.31*Math.sin(7.52*t);
        else obj.rotation.z=.22*Math.sin(t*2.6)+.10*Math.sin(t*3.1);
        break;
      case 'hover': obj.position.y=p.baseY+(.12+proximity*.16)*Math.sin(t*1.4); obj.rotation.y=p.baseYaw+(.09+proximity*.12)*Math.sin(t*.83); break;
      case 'sway': obj.rotation.z=(.036+proximity*.055)*Math.sin(t*1.4); break;
      case 'breathe': obj.rotation.y=p.baseYaw+(.057+proximity*.08)*Math.sin(t*.86); obj.rotation.z=.008*Math.sin(t*1.85); break;
      case 'swim': obj.rotation.y=p.baseYaw+.048*Math.sin(t*1.18); break;
      case 'framed':
        obj.position.y=p.baseY+.04*Math.sin(t*1.13);
        obj.rotation.y=(.045+proximity*.055)*Math.sin(t*.81);
        obj.rotation.z=.008*Math.sin(t*1.85);
        break;
      case 'suspend':
        obj.position.y=p.baseY+.04+.04*Math.sin(t*1.13);
        obj.rotation.y=p.baseYaw+(.035+proximity*.09)*Math.sin(t*.81);
        break;
    }
  }
}
