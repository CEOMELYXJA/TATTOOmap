import * as THREE from 'three';
import { wildFinish } from './wild-coat.js?v=1';
import { underLeaves } from './woodland-light.js?v=1';
import { skinFinish } from './skin-grain.js?v=1';
import { tideFinish } from './tide-skin.js?v=2';
import { flightTile, flightLayer, lightFlight } from './flight-finish.js?v=1';
import { keratinFinish } from './keratin.js?v=1';
import { dressFlight } from './avian-skin.js?v=1';
import { dressPet } from './pet-skin.js?v=2';
import { petFinish } from './pet-finish.js?v=2';
import { fitFace } from './animal-face.js?v=1';
import { animalFinish, dressCoat } from './animal-light.js?v=1';

// A fine second layer, separate from the eight base finishes. A motif inherits
// its own texture, so a rose beside a skull retains the same delicate veins as
// a freestanding flower. Unclassified and future ornaments get stippled ink.
const accents=new Map();
function assign(name,codes) {
  for(const code of codes.split(' ')) accents.set(code,name);
}
assign('cashmere','tiger lion cub lioness cat dog pug gorilla bear elk anubis paw');
assign('barbs','bird owl raptor wings');
assign('veins','rose flower blossom palm sunflower lotus forest');
assign('nacre','seahorse fish betta swordfish anglerfish dragon snake turtle jellyfish');
assign('ivory','reaper');
assign('suture','skull');
assign('chased','compass mechanism scales helmet vehicle plane cassette hourglass');
assign('suede','hand face lips eye greenfigure octopus frog');
assign('silk','insect butterfly moth heart');
assign('chitin','scorpion');
assign('linen','sailboat rope windmill web');

// Distinct batches keep a polished inlay off the cloth that supports it.
const accentsByPart={
  lantern:'honey','planked-hull':'oak','reefed-sail':'canvas','tarred-lines':'linen',
  'octopus-iris':'honey',
  'silk-rims':'spun','inlaid-silver':'argent',
  'lion-crown':'gilt','lion-eyes':'honey','bird-eyes':'honey',
  'obsidian-lines':'obsidian','porcelain-lines':'porcelain',
  'pendant-fall':'obsidian','mandala-heart':'obsidian',
  smoke:'graphite',
  'palm-wood':'coir','island-sand':'sand',
  'flower-ink':'stipple','seed-head':'stipple','spring-bark':'cedar',trumpet:'veins',darner:'chitin','dragonfly-wing':'silk',
  'palm-crown':'veins',banking:'enamel','flight-path':'stipple',driftwood:'cedar','island-tide':'nacre',
  'chain-stones':'opal',cabochons:'opal',starlight:'opal',quills:'barbs',
  'infinity-ribbon':'watered',pan:'chased',yoke:'chased',
  'time-ink':'parchment','leaf-ribs':'veins','garden-wings':'silk',
  'cuirass-plate':'hammered','bronze-inlay':'chased',horsehair:'barbs',cuirass:'twill','shield-wall':'hammered',
  'ink-tiles':'graphite','ink-flecks':'stipple','cassette-label':'parchment','loose-tape':'watered',spool:'turned',
  'belt-base':'rubber','belt-ridges':'rubber','scoop-teeth':'ivory','scoop-tongue':'suede',
  treetops:'veins',voyageurs:'twill',pulley:'turned','polished-alloy':'turned',clockwork:'chased',
  'eye-frame':'chased','inlaid-lines':'patina','upper-lid':'suede',
  'map-card':'parchment','globe-paper':'parchment','map-lines':'stipple','dial-paper':'parchment',
  'map-pointer':'patina','bezel':'patina',
  'rose-setting':'argent','temple-inlay':'chased','watch-case':'chased','tooth-bone':'suture','dial-hour':'chased','dial-minute':'chased',
  'mask-inlay':'chased','striped-cloth':'twill','jackal-eyes':'silk',
  'sleeve-blossoms':'veins',
  'trailing-robe':'damask','mourning-cloth':'damask','bone-grip':'suture','crescent-blade':'watered',
  'moose-eyes':'suede','truck-emblems':'ivory','moose-rack':'antler',
  'ape-face':'suede',canoe:'cedar',moonstone:'granite',riverbed:'granite',current:'nacre'
};

const maps=new Map();
const streamTime={value:0};
export function flowStreams(time){streamTime.value=time;}
const tauInk=2*Math.PI;
const patterns={
  // Brushed oak and bias-cut linen on the double-masted ship.
  oak:(u,v,n)=>{
    const drift=.014*n(u,v,4,8)+.009*Math.sin(tauInk*u*2);
    const pores=n(u,v+drift,5,57);
    const ray=Math.sin(30*tauInk*(v+drift)+2.75*n(u,v,6,14));
    return .27*n(u,v,4,12)+.38*pores+.121*ray-.133*Math.max(0,ray)**7;
  },
  canvas:(u,v,n)=>{
    const cell=n(u,v,16,18);
    const warp=Math.sin(32*tauInk*u+.9*cell),weft=Math.cos(37*tauInk*v+.74*cell);
    return .16*warp*weft+.074*warp+.082*weft+.31*n(u,v,9,11)+.115*n(u,v,47,30);
  },
  spun:(u,v,n)=>{
    const twist=2*Math.PI*(17*u-9*v)+1.63*n(u,v,5,12);
    return .22*Math.cos(twist)*Math.sin(2*Math.PI*(4*u+17*v))+.25*n(u,v,39,5)+.16*n(u,v,13,15);
  },
  argent:(u,v,n)=>{
    const hairline=Math.max(0,Math.cos(2*Math.PI*(9*u+28*v)+2*n(u,v,5,7)))**12;
    return .31*n(u,v,5,57)+.24*n(u,v,12,9)-.19*hairline+.092*n(u,v,44,51);
  },
  // Fine broken tooling on the raised gold and soft striations beneath
  // polished amber. The iris spokes themselves are shaped in the eye frame.
  gilt:(u,v,n)=>{
    const cuts=2*Math.PI*(u*27+v*8)+1.53*n(u,v,9,4);
    const scratch=Math.max(0,Math.cos(cuts))**10;
    return .26*n(u,v,41,13)+.28*n(u,v,9,11)-.19*scratch+.096*n(u,v,39,45);
  },
  honey:(u,v,n)=>{
    const glow=n(u,v,4,6),silk=n(u+.014*glow,v,31,9);
    return .24*glow+.19*silk+.067*n(u,v,45,31);
  },
  // Broken flow bands in the polished dark glass and hairline crazing
  // across the lighter porcelain inlays. Both share the original atlas scale.
  obsidian:(u,v,n)=>{
    const shear=n(u,v,5,8),fold=n(u,v,9,13);
    const band=Math.sin(2*Math.PI*(u*9+v*3)+4.613*shear+1.81*fold);
    return .253*shear+.286*fold+.133*band+.169*Math.max(0,band)**8+.188*n(u,v,44,21);
  },
  porcelain:(u,v,n)=>{
    const glaze=n(u,v,9,14)+.149*n(u,v,18,32);
    const fissure=Math.max(0,1-34*Math.abs(glaze));
    return .177*glaze+.233*n(u,v,57,42)-.271*fissure+.153*n(u,v,5,7);
  },
  // Crosswise scars break the vertical strands of coconut fibre. Fine
  // grains and shallow wind ripples follow the upper surface of the sand.
  coir:(u,v,n)=>{
    const strand=n(u+.016*n(u,v,7,9),v,53,6);
    const ring=Math.cos(12*Math.PI*v+1.9*n(u,v,5,7));
    return .481*strand+.298*n(u,v,16,14)-.19*Math.max(0,ring)**7+.115*n(u,v,56,58);
  },
  sand:(u,v,n)=>{
    const beach=n(u,v,57,53);
    return .514*beach+.242*n(u,v,13,19)+.098*Math.sin(2*Math.PI*(9*v+2*u)+4*n(u,v,3,5));
  },
  // Micropits in the shell and the banded inclusions of the hanging cabochons.
  chitin:(u,v,n)=>{
    const p=n(u,v,39,31),edge=Math.max(0,Math.cos(44*Math.PI*u+7*n(u,v,5,9)))**4;
    return -.41*Math.exp(-152*(p-.237)**2)+.399*p+.168*edge+.16*n(u,v,12,13);
  },
  opal:(u,v,n)=>{
    const a=n(u,v,7,12),b=n(u,v,3,4),streak=Math.cos(6*Math.PI*(u+v)+7*b+3*a);
    return .196*streak+.51*a+.249*b+.13*n(u,v,33,27);
  },
  // Broken graphite grains on the cassette field and planishing marks on bronze.
  graphite:(u,v,n)=>{
    const grain=n(u,v,61,55),shale=n(u,v,12,14);
    return .55*grain+.3*shale-.23*Math.max(0,Math.sin(2*Math.PI*(41*u+37*v)+12*shale))**6;
  },
  hammered:(u,v,n)=>{
    const dents=Math.abs(n(u,v,17,15)),wear=n(u,v,6,7);
    return -.37+1.271*dents+.266*wear+.32*n(u,v,58,56)+.243*Math.exp(-173*(dents-.178)**2);
  },
  // Soft dusty rubber between the tread ribs, fine turning lines on the aluminium.
  rubber:(u,v,n)=>{
    const pore=n(u,v,57,53),rub=n(u,v+.038*n(u,v,5,7),13,41);
    return .46*pore+.286*rub+.167*n(u,v,4,6)-.137*Math.max(0,Math.cos(18*Math.PI*v+8*rub))**6;
  },
  turned:(u,v,n)=>{
    const ring=Math.sin(2*Math.PI*(v*34+u*3+.29*n(u,v,5,7)));
    const scratch=Math.max(0,n(u,v,7,53)-.155);
    return .169*ring+.314*n(u,v,7,51)+.208*n(u,v,15,11)-.62*scratch;
  },
  // Long pressed paper fibres, darker foxing and worn copper alloy.
  parchment:(u,v,n)=>{
    const tide=n(u+.037*n(u,v,7,12),v,4,5);
    const stain=THREE.MathUtils.smoothstep(n(u,v,17,21)+tide*.45,.214,.466);
    const thread=n(u+.021*n(u,v,4,12),v,49,8);
    return .37*tide+.232*thread+.269*n(u,v,7,44)+.334*n(u,v,61,57)-.231*stain;
  },
  patina:(u,v,n)=>{
    const oxide=n(u,v,5,6)+n(u,v,13,16)*.637+n(u,v,28,27)*.306;
    const bloom=THREE.MathUtils.smoothstep(oxide,.145,.547);
    const pits=Math.max(0,n(u,v,44,47))**2;
    return .114+.216*n(u,v,56,51)-.493*bloom-.762*pits;
  },
  // Herringbone twill and watered steel have different directional grain.
  twill:(u,v,n)=>{
    const bend=Math.abs((u*6)%1-.5);
    const weft=Math.cos(2*Math.PI*(27*v-3*bend)+.39*n(u,v,31,24));
    const over=Math.sin(2*Math.PI*(42*u+9*v));
    return .172*weft+.119*over+.26*n(u,v,47,53)+.142*n(u,v,11,12);
  },
  watered:(u,v,n)=>{
    const curl=.121*n(u,v,4,4)+.039*n(u,v,12,7);
    const band=Math.sin(2*Math.PI*(11*(v+curl)+.54*Math.cos(2*Math.PI*(u+v))));
    const core=Math.abs(Math.sin(2*Math.PI*3*(v+curl)));
    return .161*band+.197*Math.cos(4.3*band+.29*core)+.23*n(u,v,53,31)-.19*Math.exp(-42*core*core);
  },
  // Raised, longitudinal channels taper along the palmate antler.
  antler:(u,v,n)=>{
    const warp=u+.024*n(u,v,6,3)+.012*Math.sin(2*Math.PI*v);
    const ridge=Math.sin(2*Math.PI*19*warp);
    const pore=n(warp,v,46,8);
    return .44*pore+.24*n(warp,v,9,3)+.16*ridge-.18*Math.max(0,-ridge)**6;
  },
  // Broken lacquer and fine hairline scratches reveal small flecks of primer.
  enamel:(u,v,n)=>{
    const scratch=Math.cos((23*u-5*v)*2*Math.PI+.12*n(u,v,19,24));
    const chip=n(u,v,34,27)+.58*n(u,v,12,12);
    return .18*n(u,v,60,59)+.156*n(u,v,7,9)
      -.39*THREE.MathUtils.smoothstep(chip,.363,.471)
      +.27*Math.max(0,scratch)**19*THREE.MathUtils.smoothstep(n(u,v,9,11),.064,.21);
  },
  // Sawn planks have continuous growth lines and oval knots, unlike the
  // coarse bark used on standing trees in the surrounding forest.
  cedar:(u,v,n)=>{
    const a=2*Math.PI*u,b=2*Math.PI*v;
    const knot=Math.hypot(.92*Math.sin(a),.49*Math.sin(b))+.033*n(u,v,13,8);
    const twist=.24*Math.exp(-6*knot)*Math.sin(4*b);
    const grain=u+.018*n(u,v,7,4)+.011*Math.sin(b)+twist;
    const ring=Math.cos(2*Math.PI*18*grain);
    return .17*ring-.23*Math.max(0,ring)**8+.39*n(grain,v,49,7)+.17*n(u,v,13,3)-.19*Math.exp(-knot*8);
  },
  granite:(u,v,n)=>{
    const vein=n(u+.065*n(u,v,11,7),v+.106*n(u,v,4,4),4,9);
    const crystal=n(u,v,57,57),grain=n(u,v,22,21);
    return .46*vein+.33*grain+.49*crystal+.29*Math.exp(-760*vein*vein)-.26*Math.max(0,-2*grain)**3;
  },
  cashmere:(u,v,n)=>.72*n(u+.032*n(u,v,6,3),v,56,6)+.28*n(u,v,31,4),
  barbs:(u,v,n)=>.55*n(u,v-.23*Math.abs(Math.sin(3*Math.PI*u)),7,51)+.30*n(u,v,32,17),
  // Pinched folds form narrow secondary veins. The ribs meet at the same
  // height on opposite edges, including the normal and roughness channels.
  crepe:(u,v,n)=>{
    const bow=.028*Math.sin(tauInk*v)+.017*n(u,v,6,3);
    const arc=12*(u+bow)+.251*Math.sin(tauInk*(u*3+v));
    const rib=Math.abs(Math.sin(Math.PI*arc));
    const lattice=.47+.53*n(u,v,5,6);
    const bevel=Math.sin(tauInk*arc);
    const seams=Math.sin(tauInk*(7*v+.431*arc/12-.431*u)+.48*n(u,v,5,5));
    const pores=Math.max(0,n(u,v,52,41))**2;
    return (.391*Math.exp(-rib*rib*8)+.114*bevel-.101)*lattice
      +.091*seams+.129*n(u,v,25,9)+.388*pores-.019;
  },
  veins:(u,v,n)=>{
    const rib=Math.abs(Math.sin(Math.PI*4*u+.28*Math.sin(v*6.283185)));
    const arc=Math.cos(2*Math.PI*(v*15-rib*.64)+n(u,v,6,9));
    return .36*Math.exp(-rib*rib*62)+.28*Math.max(0,arc)**6+.26*n(u,v,33,5)-.10;
  },
  nacre:(u,v,n)=>.24*Math.sin(2*Math.PI*11*v+2.1*Math.cos(u*44*Math.PI)+n(u,v,6,7))+.32*n(u,v,18,11),
  // The seams branch in patches. A light mineral lip borders each
  // depression and tiny pores fill the areas between the branches.
  suture:(u,v,n)=>{
    const fine=n(u,v,33,35),mottle=n(u,v,9,8);
    const x=u+.123*mottle+.028*fine,y=v+.091*n(u,v,7,5)+.014*fine;
    const f=n(x,y,4,3),g=n(x,y,6,8);
    const seam=Math.abs(f+.032*fine),fork=Math.abs(g-.61*f);
    const line=Math.exp(-seam*seam*2137);
    const rim=Math.exp(-((seam-.045)**2)*1497);
    const branch=Math.exp(-fork*fork*1547-seam*seam*61);
    const pit=Math.max(0,.35*n(u,v,53,49)-fine-.238);
    return .037+.287*g+.228*mottle+.284*fine-3.18*pit*pit+
      (.574+.806*g)*(.213*rim-.63*line)-.327*branch;
  },
  // An ogee lattice with alternating directions of the satin floats.
  // The same tile supplies the embossing and the change in roughness.
  damask:(u,v,n)=>{
    const a=2*Math.PI*u,b=2*Math.PI*v;
    const x=Math.cos(2*a+.079*Math.sin(2*b)),y=Math.cos(2*b+.066*Math.sin(2*a));
    const q=Math.abs(x-y),k=x+y;
    const edge=Math.exp(-q*q*68);
    const bud=Math.abs(k)+.43*q-1.297;
    const petal=Math.exp(-bud*bud*31)*(.41+.59*Math.cos(6*a)*Math.cos(6*b));
    const grain=Math.sin(31*a+(x>y?17:-17)*b+.7*Math.sin(4*b));
    return .242*edge+.363*petal+.139*grain+.103*Math.cos(a*4)*Math.cos(6*b)+
      .171*n(u,v,7,41)-.19*Math.exp(-((q-.26)**2)*39);
  },
  ivory:(u,v,n)=>{
    const seam=n(u+.058*n(u,v,6,9),v,7,4);
    return .38*seam-.28*Math.exp(-seam*seam*480)+.31*n(u,v,34,34)+.06;
  },
  chased:(u,v,n)=>.48*n(u,v,52,8)+.16*Math.sin(2*Math.PI*(36*u+.18*Math.sin(8*Math.PI*v)))+.18*n(u,v,33,27),
  suede:(u,v,n)=>.51*n(u,v,46,43)+.30*n(u,v,26,22)-.34*Math.max(0,n(u,v,32,27))**2,
  silk:(u,v,n)=>.21*Math.sin(2*Math.PI*(u*18+v*5)+1.4*Math.sin(v*6*Math.PI))+.38*n(u,v,44,14),
  linen:(u,v,n)=>.16*Math.sin(2*Math.PI*24*u)*Math.cos(2*Math.PI*22*v)+.24*n(u,v,41,7)+.26*n(u,v,6,41),
  stipple:(u,v,n)=>.58*n(u,v,50,50)+.24*n(u,v,10,10)-.24*Math.max(0,n(u,v,25,25))**2
};
function hash(x,y) {
  let h=Math.imul(x,73856093)^Math.imul(y,19349663);
  h=Math.imul(h^(h>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967296-.5;
}
function noise(u,v,w,h){
  const x=(u+1)*w,y=(v+1)*h,i=Math.floor(x),j=Math.floor(y);
  const a=i%w,b=j%h,c=(i+1)%w,d=(j+1)%h;
  const sx=(x-i)**2*(3-2*(x-i)),sy=(y-j)**2*(3-2*(y-j));
  return (1-sy)*((1-sx)*hash(a,b)+sx*hash(c,b))+sy*((1-sx)*hash(a,d)+sx*hash(c,d));
}
function texture(name) {
  if(maps.has(name)) return maps.get(name);
  if(name==='down'||name==='powder'){
    const map=flightTile(name,noise);maps.set(name,map);return map;
  }
  const size=128, data=new Uint8Array(size*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++)
    data[y*size+x]=THREE.MathUtils.clamp(Math.round(128+252*patterns[name](x/size,y/size,noise)),0,255);
  const map=new THREE.DataTexture(data,size,size,THREE.RedFormat);
  map.name='ink-'+name;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;maps.set(name,map);
  return map;
}

// These finishes have their own direction, grooves and edge wear. Lay
// them into the existing three-axis relief tile so that the same mark
// drives pigment, slope and gloss on a face, a bevel or a rounded back.
// Each row holds repeats per unit, groove depth and retained base grain.
const impressions={
  oak:[1.461,.405,.36],canvas:[1.22,.35,.328],
  gilt:[1.59,.29,.77],argent:[1.92,.32,.71],
  hammered:[1.31,.73,.53],watered:[1.61,.35,.62],
  turned:[1.84,.49,.41],rubber:[1.56,.58,.50],
  twill:[1.82,.59,.36],patina:[1.49,.46,.66],
  suture:[.781,.527,.682],damask:[1.197,.641,.334],
  crepe:[1.837,.463,.713]
};
const embossed=new WeakMap();
function pressGrain(base,pattern,recipe){
  let variants=embossed.get(base);
  if(!variants)embossed.set(base,variants=new WeakMap());
  if(variants.has(pattern))return variants.get(pattern);
  const src=base.image.data,h=pattern.image.data,size=pattern.image.width;
  const data=new Uint8Array(src.length);
  const [,depth,keep]=recipe;
  const byte=x=>Math.min(255,Math.max(0,Math.round(x)));
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=x+y*size,j=i*4;
    const dx=h[y*size+(x+1)%size]-h[y*size+(x+size-1)%size];
    const dy=h[x+((y+1)%size)*size]-h[x+((y+size-1)%size)*size];
    const height=h[i]-128;
    data[j]=byte(128+keep*(src[j]-128)+depth*dx);
    data[j+1]=byte(128+keep*(src[j+1]-128)+depth*dy);
    data[j+2]=byte(128+.61*(src[j+2]-128)+1.1*height);
    data[j+3]=byte(128+.76*(src[j+3]-128)-.59*height);
  }
  const map=new THREE.DataTexture(data,size,size);
  map.name=pattern.name+'-relief';
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  variants.set(pattern,map);return map;
}

function stamp(shader,pattern,recipe){
  const base=shader.uniforms.artAtlas?.value,profile=shader.uniforms.artProfile?.value;
  if(!base?.isDataTexture||!profile?.isVector3||!shader.fragmentShader.includes('vec4 artSample ='))return false;
  const {width,height,data}=base.image;
  if(width!==pattern.image.width||width!==height||data.length!==width*height*4)return false;
  const copy=profile.clone();
  copy.x=recipe[0];copy.y=.41;
  shader.uniforms.artAtlas={value:pressGrain(base,pattern,recipe)};
  shader.uniforms.artProfile={value:copy};
  return true;
}

const decorated=new WeakMap();
function finish(base,name,projection,geometry,tide,region,flight) {
  if(/^Whisker|^Pad$|^Nose|^Teeth$|^Tongue$|^Claw$|^Beak$/.test(base?.name||''))return base;
  if(!base || !(base.isMeshStandardMaterial||base.isMeshBasicMaterial)) return base;
  if(!decorated.has(base))decorated.set(base,new Map());
  const fins=!!geometry.attributes.finRipple;
  const variants=decorated.get(base),key=name+':'+projection+':'+tide+':'+region+':'+fins+':'+flight;
  if(variants.has(key))return variants.get(key);
  const mat=base.clone(),atlas=texture(name);
  const previousKey=base.customProgramCacheKey();
  // Preserve authored UVs, animated rivers and rig-specific feather/scale maps.
  const recipe=previousKey==='tattoo-triplanar-1'&&(projection==='local'||projection==='patina')?
    impressions[name]:null;
  mat.userData.inkTexture=name;
  if(name==='oak'){mat.metalness=.027;mat.roughness=.573;mat.clearcoat=.173;}
  if(name==='canvas'){mat.metalness=.008;mat.roughness=.872;mat.clearcoat=0;mat.sheen=.53;mat.sheenRoughness=.824;}
  if(name==='spun'){mat.metalness=.042;mat.roughness=.351;mat.sheen=.69;mat.sheenRoughness=.58;mat.clearcoat=.18;}
  if(name==='argent'){mat.metalness=.652;mat.roughness=.283;mat.clearcoat=.194;}
  if(name==='gilt'){mat.metalness=.613;mat.roughness=.324;mat.clearcoat=.204;}
  if(name==='honey'){mat.metalness=.015;mat.roughness=.211;mat.clearcoat=.61;mat.clearcoatRoughness=.14;mat.sheen=0;}
  if(name==='obsidian'){mat.metalness=.209;mat.roughness=.242;mat.clearcoat=.637;mat.clearcoatRoughness=.174;}
  if(name==='porcelain'){mat.metalness=.044;mat.roughness=.331;mat.clearcoat=.426;mat.clearcoatRoughness=.207;}
  if(name==='coir'||name==='sand'){mat.metalness=0;mat.roughness=name==='sand'?.918:.833;mat.clearcoat=0;}
  if(name==='chitin'){mat.metalness=.125;mat.roughness=.43;mat.clearcoat=.336;mat.clearcoatRoughness=.29;}
  if(name==='opal'){mat.metalness=.082;mat.roughness=.193;mat.clearcoat=.709;mat.iridescence=.414;mat.iridescenceIOR=1.32;}
  if(name==='graphite'){mat.metalness=.035;mat.roughness=.832;mat.clearcoat=0;}
  if(name==='hammered'){mat.metalness=.506;mat.roughness=.39;mat.clearcoat=.154;}
  if(name==='rubber'){mat.metalness=.017;mat.roughness=.807;mat.clearcoat=0;}
  if(name==='turned'){mat.metalness=.642;mat.roughness=.28;mat.clearcoat=.221;}
  if(name==='parchment'){mat.metalness=.012;mat.roughness=.91;mat.clearcoat=0;}
  if(name==='patina'){mat.metalness=.49;mat.roughness=.38;}
  if(name==='suture'){
    mat.roughness=.714;mat.metalness=.017;mat.clearcoat=.043;
  }
  if(name==='crepe'){
    mat.metalness=.006;mat.roughness=.642;
    if(mat.isMeshPhysicalMaterial){
      mat.sheen=.58;mat.sheenColor.setHex(0xb89495);mat.sheenRoughness=.674;
      mat.clearcoat=.036;
    }
    if(geometry.attributes.normal)mat.flatShading=false;
  }
  if(name==='damask'){
    mat.sheen=.693;mat.sheenRoughness=.636;mat.roughness=.782;mat.clearcoat=.014;
    mat.sheenColor?.setHex(0xbd989a);
  }
  if(name==='twill'){mat.sheen=.47;mat.sheenRoughness=.886;mat.roughness=.83;mat.clearcoat=.012;}
  if(name==='watered'){mat.metalness=.571;mat.roughness=.31;mat.clearcoat=.29;}
  if(projection==='mist'){mat.transparent=true;mat.depthWrite=false;mat.opacity=.727;mat.roughness=.754;}
  if(projection==='river'){mat.roughness=.23;mat.metalness=.085;}
  if(projection==='paint'){mat.roughness=.34;mat.metalness=.29;mat.clearcoat=.36;}
  mat.onBeforeCompile=function(shader,renderer){
    // Retain any pre-existing wing animation and artist-authored PBR maps.
    base.onBeforeCompile.call(this,shader,renderer);
    const pressed=recipe&&stamp(shader,atlas,recipe);
    if(!pressed){
      shader.uniforms.inkPattern={value:atlas};
      const uv=flight==='pinion'||flight==='covert'?'keratinFlow.xy':flight==='dust'&&projection==='local'?'position.xy*2.45':
        name==='sand'?'vec2(position.x,position.z)*1.933':projection==='antler'?'vec2(position.y+position.x*.73,abs(position.z))*.92':
        projection==='river'?'vec2(position.x*2.25,position.z-position.y)':projection==='uv'?'uv*3.0':'vec2(position.x+.56*position.z,position.y-.43*position.z)*1.48';
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nvarying vec2 vInkCoord;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvInkCoord='+uv+';');
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>','#include <common>\nvarying vec2 vInkCoord;\nuniform sampler2D inkPattern;')
        .replace('#include <color_fragment>',`#include <color_fragment>
          float inkDetail=texture2D(inkPattern,vInkCoord).r-.5;
          diffuseColor.rgb*=1.0+${base.name==='Fur'?'.13':/^Eye_/.test(base.name)?'.02':'.39'}*inkDetail;`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor-.25*inkDetail,.04,1.0);`);
    }
    if(fins){
      shader.uniforms.finClock=streamTime;
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nuniform float finClock;\nattribute vec2 finRipple;')
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          float finPhase=3.64*finClock+.33*sin(1.52*finClock);
          transformed.z+=dot(finRipple,vec2(sin(finPhase),cos(finPhase)));
        `);
    }
    if(projection==='lure'){
      shader.uniforms.lureClock=streamTime;
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>','#include <common>\nuniform float lureClock;')
        .replace('#include <opaque_fragment>',`
          float pulseLight=.46+.21*sin(lureClock*2.61)+.091*cos(lureClock*5.17);
          outgoingLight+=diffuseColor.rgb*diffuseColor.rgb*pulseLight;
          #include <opaque_fragment>`);
    }
    if(projection==='river'){
      // Small moving crests follow the bed down each fall. The river shares
      // one uniform across the two miniatures and has no separate render loop.
      shader.uniforms.streamTime=streamTime;
      shader.fragmentShader=shader.fragmentShader
        .replace('uniform sampler2D inkPattern;','uniform sampler2D inkPattern;\nuniform float streamTime;')
        .replace('texture2D(inkPattern,vInkCoord)', 'texture2D(inkPattern,vInkCoord-vec2(0.,streamTime*.44))')
        .replace('#include <opaque_fragment>',`
          float flowPhase=(vInkCoord.y-streamTime*.42)*31.+1.3*sin(vInkCoord.x*17.+streamTime*.88);
          float crest=pow(max(0.,sin(flowPhase+inkDetail*4.)),5.);
          outgoingLight+=vec3(.095,.168,.16)*crest;
          #include <opaque_fragment>`);
    }
    if(projection==='patina'){
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        float tarnish=smoothstep(.089,.417,${pressed?'(.5-artSample.b)':'-inkDetail'});
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.049,.142,.112),.714*tarnish);
        #include <roughnessmap_fragment>`);
    }
    if(projection==='paint'){
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        float primer=smoothstep(.19,.455,-inkDetail);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.215,.166),primer*.62);
        #include <roughnessmap_fragment>`);
    }
    // A broad warm bounce keeps forms legible under the cool tree canopy.
    // It fades outside close viewing and preserves dark tattoo pigments.
    if(base.isMeshStandardMaterial){
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <opaque_fragment>',`
          float nearArt=1.0-smoothstep(4.0,11.5,length(vViewPosition));
          float softKey=clamp(dot(normal,vec3(-.487,.57,.66))*.73+.27,0.,1.);
          float rimArt=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          vec3 keyArt=vec3(.42,.295,.218)*softKey*softKey;
          vec3 fillArt=vec3(.08,.125,.16)*rimArt*rimArt;
          outgoingLight+=nearArt*diffuseColor.rgb*(keyArt+fillArt);
          #include <opaque_fragment>`);
    }
  };
  const layerKey=recipe?'pressed':name==='sand'?'sand':base.name==='Fur'?'coat':/^Eye_/.test(base.name)?'eye':'detail';
  mat.customProgramCacheKey=()=>previousKey+'-ink-v4-'+projection+'-'+layerKey+(fins?'-fins':'');
  animalFinish(mat,geometry);
  keratinFinish(mat,name==='down'?'barbs':flight==='hide'||flight==='ridge'?'nacre':name,projection);
  lightFlight(mat,flight);
  tideFinish(mat,tide);
  skinFinish(mat,region);
  variants.set(key,mat);return mat;
}

// Replacements arrive asynchronously at the pivot, or underneath the retained
// pond for aquatic works. Listen only on those two roots, never the landscape.
const satinRoses=new Set(['wix-upload-2026-062','wix-upload-2025-037',
  'wix-upload-2026-078','wix-upload-2024-005']);
export function textureMotif(code,pivot,piece) {
  const name=code==='rose'&&satinRoses.has(pivot.parent?.userData.workId)?'crepe':accents.get(code)||'stipple';
  const apply=root=>root.traverse(mesh=>{
    if(mesh.userData.hasCoat)return;
    if(!mesh.isMesh)return;
    fitFace(mesh,code,pivot.parent?.userData.workId);
    const motion=mesh.userData.motion;
    const projection=motion==='lantern'?'lure':motion==='smoke'?'mist':accentsByPart[motion]==='patina'?'patina':motion==='moose-rack'?'antler':code==='vehicle'&&!motion?'paint':
      motion==='current'?'river':mesh.geometry.attributes.keratinFlow?(code==='snake'?'snake':'flow'):
      mesh.geometry.attributes.uv?'uv':'local';
    const tide=mesh.geometry.attributes.tidalArm?'octopus':motion==='medusa-glass'?motion:code==='jellyfish'?'jellyfish':'';
    const finishName=accentsByPart[motion]||(projection==='paint'?'enamel':code==='windmill'?'cedar':
      code==='moon'?'granite':name);
    const region=code==='gorilla'?(mesh.userData.motion==='ape-face'?'ape':mesh.userData.motion?'knuckle':''):
      code==='hand'?'hand':code==='face'||code==='lips'?'portrait':'';
    const decorate=m=>{
      const flight=flightLayer(code,m,projection,motion);
      const pigment=!flight?finishName:['hide','ridge','sail','dust'].includes(flight)?'powder':'down';
      const mat=finish(m,pigment,projection,mesh.geometry,tide,region,flight);
      const decorated=wildFinish(petFinish(mat,mesh.geometry,motion,code),mesh.geometry);
      return underLeaves(decorated,'art');
    };
    mesh.material=Array.isArray(mesh.material)?mesh.material.map(decorate):decorate(mesh.material);
    if(name==='cashmere')dressCoat(mesh,code);
  });
  apply(piece);
  const onAdd=({child})=>{
    // Three reuses the event while the skinned coverts are attached.
    dressFlight(child,code);
    dressPet(child,pivot,code,pivot.parent?.userData.workId);
    apply(child);
  };
  pivot.addEventListener('childadded',onAdd);
  piece.addEventListener('childadded',onAdd);
}
