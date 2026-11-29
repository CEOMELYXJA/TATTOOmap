import * as THREE from 'three';
import { addOrganicPortrait } from './portrait-detail.js?v=organic-5';
import { sculptHeart, sculptLips, sculptSails, sculptPlaneWings } from './sculptural-forms.js?v=volume-2';

// Three-dimensional ornaments for tattoos with symbolic, human or object motifs.
// Coordinates are local to a motif, facing +Z. The shared builder batches the pieces.
const brass = 0xc59b54, pale = 0xf1dfb4, ink = 0x303340, silver = 0xa9c6c8;
const coral = 0xb45351, wood = 0x805438;
const tau = Math.PI * 2;
const center = [0, 1, 0];

function heart(b) {
  sculptHeart(b,coral);
}

// Stable proportions give each tattoo its own sculpted face rather than
// cloning one shared portrait. The same work always produces the same model.
function identityFactors(seed) {
  let value=(Number(seed) || 1) >>> 0;
  return () => { value=(Math.imul(value,1664525)+1013904223)>>>0; return value/4294967296; };
}

function skull(b,identitySeed) {
  // Keep the jaw above the dense grass without moving the scenery or changing
  // how this tattoo's animation and selection are attached.
  const target=b, lift=.48, raised=p=>[p[0],p[1]+lift,p[2]];
  b={add:(geo,pos,scale,color,rotation,orientation)=>target.add(geo,raised(pos),scale,color,rotation,orientation),
    ball:(pos,radii,color,rotation)=>target.ball(raised(pos),radii,color,rotation),
    path:(points,radius,color)=>target.path(points.map(raised),radius,color)};
  const rand=identityFactors(identitySeed);
  const width=.57+rand()*.10, height=.73+rand()*.10;
  const jaw=.37+rand()*.065, eyeX=.235+rand()*.035, eyeY=1.38+rand()*.035;
  const eyeW=.17+rand()*.025, eyeH=.155+rand()*.025;
  const depth=.49+rand()*.04, bone='#c8beb0', shadow='#37373b', edge='#8e867e';
  // Cranium, upper palate, zygomatic arches and chin intersect as one bone.
  // The mandible is narrower than the cranial vault, as in the source tattoos.
  const bones=[[0,1.47,-.025,width,height,depth],
    [0,1.06,.15,jaw,.30,.36], [0,.72,.08,jaw*.94,.19,.35],
    [0,.86,.25,jaw*.88,.17,.29]], sockets=[];
  for(const side of [-1,1]) {
    bones.push([side*(jaw*.91),1.13,.19,.14,.20,.25]);
    bones.push([side*(jaw*.86),.83,.15,.10,.23,.19]);
    // Deep sockets are cut into the bone. Dark surfaces sit at the rear of
    // those cavities instead of bulging outward like artificial eyeballs.
    sockets.push([side*eyeX,eyeY,.47,eyeW,eyeH,.31]);
    b.ball([side*eyeX,eyeY,.185],[eyeW*.86,eyeH*.86,.035],shadow);
  }
  // Nasal aperture and temporal hollows are recessed, with rounded edges.
  sockets.push([0,1.09,.46,.105,.155,.29]);
  b.ball([0,1.095,.185],[.083,.125,.035],shadow);
  addOrganicPortrait(b,bones,sockets,bone);
  // Subtle sculpted bone ridges run around sockets and into cheek arches.
  for(const side of [-1,1]) {
    const x=side*eyeX;
    b.path([[x-side*eyeW*.86,eyeY+.075,.405],[x,eyeY+eyeH*.91,.42],
      [x+side*eyeW*.85,eyeY+.07,.365]],.020,edge);
    b.path([[side*.105,1.10,.43],[side*.18,1.01,.41],[side*.31,1.04,.35],
      [side*.39,1.11,.28]],.018,edge);
    b.path([[side*.36,1.03,.30],[side*.40,.88,.29],[side*.32,.70,.35]],.014,edge);
  }
  // Two rows of independently rounded teeth follow the dental arch.
  b.ball([0,.86,.505],[.32,.074,.035],shadow);
  const toothCount=10;
  for(let i=0;i<toothCount;i++) {
    const t=(i-(toothCount-1)/2)/((toothCount-1)/2), x=t*.31;
    const z=.548-.055*t*t, tw=(1-.24*Math.abs(t))*.032;
    const toothTone=i%3===0?'#d5cbbb':'#c8beb0';
    b.ball([x,.895,z],[tw,.072,.038],toothTone,[0,0,-t*.08]);
    b.ball([x,.806,z-.002],[tw*.93,.047,.036],toothTone,[0,0,t*.06]);
    b.path([[x,.85,z+.034],[x,.84,z+.036]],.0045,shadow);
  }
  // Vary fissures and proportions deterministically between different works.
  const side=rand()>.5?1:-1, x=side*(.10+rand()*.16), front=depth*.88;
  b.path([[x,1.99,front*.82],[x+side*.065,1.88,front*.97],
    [x+side*.018,1.78,front*1.03]],.007,edge);
}

function web(b) {
  const point = (i,r) => [Math.cos(i*tau/9)*r,1.15+Math.sin(i*tau/9)*r,.14*(1-r)];
  for(let i=0;i<9;i++) {
    b.rod(point(i,0),point(i,1.1),.024,.018,silver);
    for(const r of [.28,.54,.79,1.02]) b.path([point(i,r),point(i+.5,r*.87),point(i+1,r)],.018,pale);
  }
}

function eye(b) {
  b.path([[-.93,1,0],[-.5,1.42,.1],[.12,1.51,.18],[.63,1.3,.08],[.96,1,0],[.28,.73,.1],[-.36,.74,.1],[-.93,1,0]],.075,brass);
  b.ball([0,1.1,.12],[.29,.33,.18],silver);
  b.ball([0,1.1,.27],[.14,.21,.09],ink);
  b.path([[-.28,.77,.02],[-.31,.34,.08],[-.57,.1,.1]],.07,ink);
  b.path([[.31,.74,0],[.38,.45,.02],[.78,.3,.01],[.87,.5,0]],.055,brass);
}

// Fine tapered filaments are batched instead of creating hundreds of tubes.
function portraitStrands(b,strands,colour) {
  const positions=[];
  for(const [a,m,z,w] of strands) {
    const rings=[a,m,z].map((p,i)=>{
      const r=w*[1,.62,.02][i];
      return [[p[0]-r,p[1],p[2]],[p[0]+r,p[1],p[2]],[p[0],p[1],p[2]+r]];
    });
    for(let j=0;j<2;j++)for(let k=0;k<3;k++) {
      const n=(k+1)%3;
      positions.push(...rings[j][k],...rings[j][n],...rings[j+1][n],
        ...rings[j][k],...rings[j+1][n],...rings[j+1][k]);
    }
  }
  if(!positions.length)return;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.computeVertexNormals();
  b.add(geometry,[0,0,0],[1,1,1],colour);
  geometry.dispose();
}

function portraitHair(b,style) {
  const rand=identityFactors(style==='man'?12345:style==='elder'?9182:style==='tiger'?6531:7329);
  const elder=style==='elder', man=style==='man', groups=[[],[]];
  if(!elder) for(let i=0;i<(man?135:115);i++) {
    const x=(rand()-.5)*.88, edge=Math.abs(x)/.44;
    const y=1.78+rand()*.12, z=.13+rand()*.035;
    const rise=(man?.15:.21)*(1-.42*edge)*(.75+rand()*.5), sweep=man?.07:.03;
    groups[i%2].push([[x,y,z],[x+sweep*.55,y+rise*.6,z+.012],
      [x+sweep,y+rise,z-.05],.002+rand()*.002]);
  }
  if(!man&&!elder)for(let i=0;i<65;i++) {
    const side=i%2?1:-1, x=side*(.43+rand()*.16), y=1.73-rand()*.22;
    const length=.30+rand()*.55;
    groups[i%2].push([[x,y,.045],[x+side*.025,y-length*.5,.075],
      [x+side*(rand()-.25)*.06,y-length,.055],.002+rand()*.002]);
  }
  if(man||elder)for(let i=0;i<(man?170:185);i++) {
    const x=(rand()-.5)*(man?.67:.77), t=Math.abs(x)/(man?.335:.385);
    const y=(man?.88:.82)-rand()*(man?.20:.28)-.08*t;
    const z=(man?.42:.38)-.09*t, length=(man?.035:.10)+rand()*(man?.055:.13);
    groups[i%2].push([[x,y,z],[x+(rand()-.5)*.018,y-length*.5,z+.008],
      [x+(rand()-.5)*.028,y-length,z-.02],.0015+rand()*.002]);
  }
  const shades=elder?['#aaa59d','#77736e']:man?['#514d4b','#68615d']:['#514742','#6a5b52'];
  groups.forEach((strands,i)=>portraitStrands(b,strands,shades[i]));
}

// Reference-specific interpretation of the photographed subject: no 2D photo
// is projected into the scene, and a mask or symbol is never turned into a
// different person just because it uses the catalogue's historical face code.
function photographedFace(b,workId) {
  const paleBone='#c9c3b8', inkLine='#28292b', dark='#373739', light='#c2bcb2';
  if(workId==='wix-upload-2025-029') {
    // The source is a small smiling symbol with crossed-out eyes, not a portrait.
    b.ball([0,1.14,0],[.57,.57,.25],'#b8b3a9');
    b.ring([0,1.14,.19],.52,.035,inkLine);
    for(const side of [-1,1]) {
      const x=side*.21;
      b.path([[x-.09,1.38,.23],[x+.09,1.20,.23]],.035,inkLine);
      b.path([[x-.09,1.20,.23],[x+.09,1.38,.23]],.035,inkLine);
    }
    b.path([[-.29,.98,.24],[-.11,.89,.27],[.12,.90,.27],[.30,1.00,.24]],.028,inkLine);
    return true;
  }
  if(workId==='wix-upload-2026-039') {
    // Sculptural ornamental mask with incised, symmetrical facial markings.
    addOrganicPortrait(b,[[0,1.20,0,.54,.68,.24],[0,.89,.05,.39,.34,.22]],[],dark);
    for(const side of [-1,1]) {
      const paths=[
        [[.06,1.77,.16],[.23,1.69,.22],[.39,1.55,.17]],
        [[.10,1.53,.23],[.26,1.60,.24],[.42,1.50,.15]],
        [[.08,1.37,.25],[.22,1.43,.26],[.37,1.36,.19],[.22,1.31,.25],[.08,1.37,.25]],
        [[.06,1.20,.27],[.29,1.17,.24],[.39,1.04,.15],[.23,.97,.22],[.10,1.04,.25]],
        [[.03,.86,.25],[.21,.81,.22],[.29,.69,.16]]
      ];
      for(const points of paths)b.path(points.map(([x,y,z])=>[side*x,y,z]),.018,light);
      b.ball([side*.22,1.37,.25],[.048,.035,.025],paleBone);
    }
    b.path([[-.22,.88,.25],[0,.95,.27],[.22,.88,.25]],.026,paleBone);
    return true;
  }
  const isMan=workId==='wix-upload-2024-006';
  const isElder=workId==='wix-upload-2024-041';
  const isSkull=workId==='wix-upload-2024-043';
  const isTiger=workId==='wix-upload-2026-070';
  if(!isMan&&!isElder&&!isSkull&&!isTiger)return false;
  const width=isMan?.59:isElder?.58:.54, height=isMan?.75:isElder?.80:.73;
  const skin=isTiger?'#bd947a':isMan?'#aaa39d':'#a8a49e';
  const hair=isTiger?'#443a37':isMan?'#343235':'#292b2e';
  const eyeY=isMan?1.43:isElder?1.41:1.43, eyeX=isMan?.255:.235;
  const cavities=isSkull?[[eyeX,eyeY,.41,.13,.11,.18]]:[];
  // Forehead, bridge and nose are one surface; a softer chin establishes age
  // and silhouette without a collection of floating facial spheres.
  addOrganicPortrait(b,[[0,1.23,.015,width,height,.405],
    [0,1.205,.420,.080,.240,.155], [0,1.09,.485,.072,.072,.070],
    [0,.81,.06,width*.72,.27,.36]],cavities,skin,
    isSkull?{sideColour:paleBone}:isTiger?{sideColour:'#c78c50'}:{});
  if(isElder) {
    b.ball([0,1.36,-.23],[.74,.94,.32],hair);
    for(const side of [-1,1])b.path([[side*.44,1.91,.02],[side*.67,1.61,.03],[side*.61,.75,.09]],.12,hair);
  } else {
    // The male has short, swept-up hair; the others have longer dark hair.
    b.ball([0,1.72,-.17],[width*1.10,.43,.33],hair);
    if(!isMan) for(const side of [-1,1])
      b.path([[side*.42,1.81,-.02],[side*.59,1.46,0],[side*.62,.70,.04]],.10,hair);
  }
  portraitHair(b,isMan?'man':isElder?'elder':isTiger?'tiger':'skull');
  for(const side of [-1,1]) {
    if(isSkull&&side===1) {
      b.ball([eyeX,eyeY,.39],[.112,.095,.10],inkLine);
      b.path([[.10,1.56,.34],[.24,1.59,.32],[.40,1.51,.25]],.020,paleBone);
      continue;
    }
    if(isElder) {
      b.path([[side*(eyeX-.10),eyeY,.40],[side*eyeX,eyeY-.025,.425],[side*(eyeX+.10),eyeY,.39]],.018,inkLine);
    } else {
      b.ball([side*eyeX,eyeY,.37],[.105,.052,.06],'#d5cec0');
      b.ball([side*eyeX,eyeY,.427],[.038,.041,.015],isTiger?'#6b9b78':'#514d48');
      b.ball([side*eyeX,eyeY,.440],[.018,.030,.009],inkLine);
      b.ball([side*(eyeX-.012),eyeY+.016,.449],[.008,.010,.005],'#f1eee3');
    }
    if(!isElder) {
      b.path([[side*(eyeX-.10),eyeY+.012,.407],[side*eyeX,eyeY+.057,.413],
        [side*(eyeX+.10),eyeY+.008,.37]],.009,isTiger?'#846b5d':'#78716b');
      b.path([[side*(eyeX-.085),eyeY-.025,.402],[side*eyeX,eyeY-.050,.41],
        [side*(eyeX+.085),eyeY-.020,.37]],.006,isTiger?'#a27a69':'#8f8780');
    }
    b.path([[side*.09,eyeY+.14,.38],[side*eyeX,eyeY+.18,.36],[side*.40,eyeY+.12,.25]],isMan?.016:.012,hair);
    if(isElder)for(let i=0;i<2;i++)b.path([[side*.13,eyeY-.10-i*.04,.39],[side*.27,eyeY-.12-i*.04,.37],[side*.38,eyeY-.07-i*.04,.28]],.008,'#77736e');
  }
  if(isMan||isElder) {
    // Beard follows the jaw and is textured with short, curved strands.
    const beard=isElder?'#88847e':'#454343', y=isElder?.62:.70;
    b.ball([0,y,.08],[isElder?.49:.43,isElder?.38:.25,.35],beard);
    for(const side of [-1,1])b.path([[side*.035,1.035,.46],[side*.13,1.025,.46],
      [side*.24,1.00,.42]],isElder?.018:.014,beard);
  }
  if(isTiger) for(let i=0;i<5;i++){
    const y=1.83-i*.11;
    b.path([[.08,y,.36],[.22,y-.06,.40],[.37,y-.04,.30]],.022,'#463a32');
  }
  if(isSkull) {
    b.path([[.02,1.12,.48],[.15,1.04,.46],[.30,1.06,.38]],.025,inkLine);
    for(let i=0;i<5;i++)b.box([.05+i*.065,.90,.39],[.045,.10,.07],paleBone);
  } else {
    const smile=isMan?.045:0;
    // The lips and nostrils sit on the outside of the continuous facial
    // surface. Their small sculpted volumes remain visible under scene light.
    b.path([[-.20,.97+smile,.465],[-.11,.956+smile*.4,.515],
      [0,.952+smile*.3,.535],[.11,.956+smile*.4,.515],[.20,.97+smile,.465]],.012,inkLine);
    b.path([[-.14,.927,.49],[0,.918,.525],[.14,.927,.49]],.014,isTiger?'#9b6b62':'#8a7e77');
    for(const side of [-1,1]) {
      b.ball([side*.052,1.075,.552],[.016,.008,.006],'#756c68');
      b.path([[side*.028,1.068,.550],[side*.052,1.060,.545],[side*.075,1.077,.53]],.005,isTiger?'#956a5b':'#817772');
    }
  }
  return true;
}

function face(b,green=false,identitySeed,workId) {
  if(!green && photographedFace(b,workId))return;
  const skin=green?0x769742:0xb98e6e;
  const rand=identityFactors(identitySeed);
  const width=.50+rand()*.16, height=.70+rand()*.17;
  const eyeX=.19+rand()*.09, eyeY=1.38+rand()*.09, mouthY=.91+rand()*.10;
  const hairColor=[0x352f30,0x49403a,0x61524b,0x292a2c][Math.floor(rand()*4)];
  const hairStyle=Math.floor(rand()*4);
  if(!green) {
    // Individual silhouettes and hair parting make portraits distinct from afar.
    b.ball([0,1.56,-.17],[width*1.12,.62,.31],hairColor);
    const hairLength=[.55,.82,1.05,1.32][hairStyle];
    for(const s of [-1,1]) {
      b.path([[s*width*.72,1.78,.01],[s*width*1.04,1.47,.02],[s*(width*1.04+.05),1.78-hairLength,.03]],.09+hairStyle*.012,hairColor);
    }
    b.path([[-width*.75,1.78,.30],[-width*.22,1.98,.27],[width*.42,1.91,.25],[width*.85,1.69,.16]],.10,hairColor);
  }
  const noseWidth=.09+rand()*.06,noseHeight=.17+rand()*.08;
  addOrganicPortrait(b,[[0,1.22,.02,width,height,.41],[0,1.16,.42,noseWidth,noseHeight,.12]],[],skin);
  for(const s of [-1,1]) {
    const eyeWidth=.09+rand()*.035,eyeHeight=.04+rand()*.025;
    b.ball([s*eyeX,eyeY,.37],[eyeWidth,eyeHeight,.06],green?0xe4c874:0xe6d9c8);
    b.path([[s*.07,eyeY+.12,.41],[s*(eyeX+.05),eyeY+.18,.36],[s*(width*.8),eyeY+.14,.22]],.035+rand()*.025,ink);
    b.path([[s*(eyeX-eyeWidth*.92),eyeY,.405],[s*eyeX,eyeY+eyeHeight*.85,.422],[s*(eyeX+eyeWidth*.92),eyeY,.402]],.010,green?0x546b38:0x8c6555);
  }
  const mouth=.22+rand()*.10;
  b.path([[-mouth,mouthY+.04,.34],[-.09,mouthY-.03,.39],[.16,mouthY,.38],[mouth,mouthY+.05,.31]],.027+rand()*.01,ink);
  if(green){
    b.ball([0,.41,-.02],[.69,.43,.43],coral);
    b.rod([0,1.88,0],[-.22,2.43,0],.51,.06,coral);
    b.ball([-.24,2.4,0],[.14,.14,.14],pale);
  }
}

function compass(b) {
  b.ring(center,.77,.07,brass);
  b.ball(center,[.1,.1,.15],pale);
  for(let i=0;i<8;i++){
    const a=i*tau/8;
    b.poly([[-.12,0],[.12,0],[0,i%2?.50:.79]],.08,[0,1,.03],i%2?silver:coral,[0,0,a]);
  }
}

function glyph(b,index,x=0,y=0,scale=1){
  const shapes=[
    [[-.5,.57],[0,1.3],[.5,.57],[0,.04],[-.5,.57]],
    [[-.46,.98],[.46,.98],[0,.12],[-.46,.98]],
    [[0,.02],[0,1.35],[.36,.97],[0,.68],[-.34,.95]],
  ];
  b.path(shapes[index%3].map(([px,py])=>[x+px*scale,y+py*scale,0]),.06*scale,brass);
}

function tribal(b,seed) {
  const random=identityFactors(seed), arc=.12+random()*.16;
  for(const s of [-1,1]) {
    b.poly([[0,.02],[.53,.65],[.84,1.55],[.39,1.22],[.59,2.1],[.14,1.53],[.04,.92],[.28,1.07]].map(([x,y])=>[x*s,y]),.21,[0,0,0],ink);
  }
  b.poly([[-.1,.5],[0,2.2],[.16,1.32]],.18,[0,0,.1],silver);
  for(const side of [-1,1]) b.path([[side*.12,.38,.22],[side*(.44+arc),.74,.22],[side*(.44+arc*.5),1.08,.22]],.035,ink);
}

function lettering(b) {
  // A free-standing pen stroke, with the long loops of the photographed script.
  b.path([[-1.25,.57,0],[-.85,.87,.08],[-.35,1.88,.12],[-.56,2.04,.15],[-.81,1.8,.18],[-.88,1.02,.19],[-.98,.54,.2],[-.61,.52,.21],[-.23,.74,.23],[0,.94,.2],[.14,.87,.16],[-.06,.69,.18],[.1,.61,.22],[.45,.81,.15],[.53,.64,.19],[.82,.86,.12],[.86,.64,.18],[1.21,.85,0]],.055,brass);
}

function lips(b) {
  sculptLips(b,coral);
  b.path([[-.88,1,.2],[-.39,.99,.22],[0,1.04,.22],[.43,.99,.22],[.86,1,.2]],.035,ink);
}

const sculptures = {
  heart, skull, web, eye, compass, lettering, lips, tribal,
  face: (b,seed,workId)=>face(b,false,seed,workId), greenfigure: b=>face(b,true),
  symbols(b,seed) {
    const random=identityFactors(seed), count=4+Math.floor(random()*3);
    for(let i=0;i<count;i++) {
      const x=(i-(count-1)/2)*.29, y=.35+(i%2)*.23;
      glyph(b,Math.floor(random()*3),x,y,.34+random()*.15);
    }
  },
  geometry(b,seed,workId) {
    if(workId==='wix-upload-2024-026') {
      // Fine, curved ornament in the reference, with a pendant.
      b.path([[0,.08,0],[-.34,.46,0],[-.44,.94,0],[-.15,1.30,0],[0,1.70,0],[.20,1.37,0],[.42,.98,0],[.29,.55,0],[0,.30,0]],.035,ink);
      for(const side of [-1,1]) b.path([[0,1.25,.03],[side*.44,1.56,.03],[side*.64,1.31,.03],[side*.40,1.09,.03]],.025,ink);
      for(let j=0;j<5;j++)b.ball([0,.16+j*.22,.08],[.05,.05,.05],brass);
    } else if(workId==='wix-upload-2025-010' || workId==='wix-upload-2024-012') {
      // The two photographs depict different geometric armbands.
      const number=workId==='wix-upload-2025-010'?4:3;
      for(let row=0;row<number;row++) {
        const y=.24+row*.40;
        b.path([[-.88,y,0],[0,y+.05,.04],[.88,y,0]],.04,ink);
        for(let j=0;j<5;j++) {
          const x=-.72+j*.36, flip=(j+row+(number===3?1:0))%2?1:-1;
          b.poly([[-.14,0],[0,flip*.20],[.14,0]],.04,[x,y+.12,.04],ink);
        }
      }
    } else {
      glyph(b,0,0,0,1.35);b.ring([0,1,0],.56,.035,silver);glyph(b,1,0,.58,.75);
    }
  },
  arrows(b) {
    b.rod([0,.05,0],[0,1.93,0],.045,.035,brass);
    b.poly([[-.19,0],[0,.44],[.19,0],[0,.12]],.08,[0,1.82,0],silver);
    for (const h of [.2,.4,.6]) for(const s of [-1,1]) b.rod([0,h,0],[s*.26,h+.21,0],.035,.018,pale);
  },
  flame(b){
    for(const [x,y,s] of [[-.46,.03,.65],[.39,0,.74],[0,0,1]]) b.poly([[-.39,0],[-.48,.48],[-.25,.92],[-.3,1.35],[.02,1.13],[.2,1.99],[.37,1.42],[.27,.91],[.48,.55],[.36,.13],[0,-.02]].map(([u,v])=>[u*s,v*s]),.18,[x,y,x===0?.18:0],x===0?0xf8a450:0xb85136);
  },
  moon(b) {
    // A sculpted crescent, cut from a rounded body rather than an extruded panel.
    addOrganicPortrait(b,[[0,1.03,0,1,1,.24]],[[.75,1.19,0,.88,.90,.50]],pale);
  },
  paw(b) {
    b.ball([0,.77,0],[.5,.38,.15],ink);
    for(let i=0;i<4;i++){const a=(i-1.5)*.48;b.ball([Math.sin(a)*.78,.91+Math.cos(a)*.56,0],[.16,.21,.13],ink,[0,0,-a]);}
  },
  helmet(b) {
    b.ball([0,1.23,0],[.63,.64,.51],0x947353);
    b.ball([0,1.14,.41],[.48,.31,.16],ink);
    b.path([[-.55,1.28,.31],[-.27,1.4,.55],[0,1.31,.6],[.29,1.4,.55],[.55,1.28,.31]],.065,brass);
    b.rod([0,1.4,.55],[0,.86,.55],.085,.04,brass);
    for (const side of [-1,1]) b.poly([[-.16,.2],[.16,.25],[.14,-.4],[-.1,-.56]],.11,[side*.47,1,.31],brass,[0,side*.32,side*-.15]);
    b.poly([[-.61,-.12],[-.41,.41],[0,.6],[.48,.34],[.62,-.23],[.15,.1],[-.32,.1]],.15,[0,1.74,0],coral,[0,Math.PI/2,0]);
  },
  cassette(b) {
    b.box(center,[1.98,1.18,.42],ink);
    b.box([0,1.17,.23],[1.57,.50,.06],silver);
    for(const x of [-.49,.49]) {b.ring([x,1.17,.31],.18,.045,pale); b.ball([x,1.17,.27],[.12,.12,.025],ink);}
    b.path([[-.62,.45,0],[-.79,.23,.08],[-.33,.09,.19],[.31,.26,.09],[.81,.03,.04]],.04,wood);
  },
  sailboat(b) {
    b.poly([[-1,.03],[-.72,-.32],[.56,-.36],[1.02,.08]],.43,[0,.42,0],wood);
    b.rod([0,.44,0],[0,2.14,0],.038,.022,brass);
    sculptSails(b,pale,coral);
  },
  cross(b) {b.box([0,1,0],[.24,1.95,.24],brass);b.box([0,1.35,0],[1.12,.24,.24],brass);},
  music(b) {
    for(const [x,y] of [[-.5,.36],[.52,.56]]){
      b.ball([x-.17,y,0],[.25,.17,.14],ink,[0,0,.28]);
      b.rod([x,y,0],[x,y+1.22,0],.055,.055,brass);
    }
    b.rod([-.5,1.58,0],[.52,1.78,0],.10,.10,brass);
  },
  scales(b) {
    b.rod([0,0,0],[0,1.95,0],.075,.04,brass); b.rod([-.82,1.76,0],[.82,1.76,0],.045,.045,brass);
    for(const s of [-1,1]){const x=s*.75; for(const d of [-.27,.27])b.rod([x,1.73,0],[x+d,.89,0],.018,.018,pale);b.ball([x,.87,0],[.36,.095,.29],brass);}
  },
  hand(b,identitySeed,workId){
    // Connected implicit skin: palm, tapered wrist, five tapered digits and
    // thumb pad blend into one surface rather than stacked cylinders.
    const forms=[
      [0,.70,0,.34,.31,.115], [0,.43,0,.175,.22,.095],
      [-.22,.78,0,.13,.22,.105],[-.30,.91,0,.12,.11,.09],
      [-.40,1.00,0,.15,.075,.075],[-.50,1.04,0,.09,.058,.06]
    ];
    const fingers=[[-.255,1.39,.29],[-.085,1.48,.37],[.09,1.45,.34],[.26,1.34,.25]];
    for(const [x,tip,half] of fingers) {
      forms.push([x,tip-half,0,.058,half+.055,.078]);
      forms.push([x+(x<0?-.016:.016),tip-.026,.006,.052,.072,.068]);
    }
    function addHand(x,y,z,scale,angle){
      const cos=Math.cos(angle),sin=Math.sin(angle);
      const at=(p)=>[x+scale*(p[0]*cos-p[1]*sin),y+scale*(p[0]*sin+p[1]*cos),z+scale*p[2]];
      const batch={colors:b.colors,add:(g,pos,size,color)=>b.add(g,[x,y,z],[scale,scale,scale],color,[0,0,angle])};
      addOrganicPortrait(batch,forms,[],pale);
      // Fine rounded nails and palm creases add scale without hard joints.
      const nail='#d2bfb2',crease='#a9968d';
      for(const [fx,tip] of fingers) {
        const c=at([fx+(fx<0?-.016:.016),tip-.040,.073]);
        b.ball(c,[scale*.039,scale*.050,scale*.009],nail,[0,0,angle]);
        for(const yy of [tip-.17,tip-.27]) {
          const pts=[at([fx-.033,yy,.075]),at([fx,yy-.005,.082]),at([fx+.033,yy,.075])];
          b.path(pts,scale*.004,crease);
        }
      }
      b.path([at([-.20,.69,.110]),at([-.10,.62,.12]),at([.05,.63,.12]),at([.18,.70,.105])],scale*.007,crease);
      b.path([at([-.18,.84,.10]),at([-.03,.79,.12]),at([.17,.83,.10])],scale*.006,crease);
    }
    if(workId==='wix-upload-2025-008') {
      // The source tattoo depicts two hands reaching towards one another.
      addHand(-.24,.12,0,.68,-.25);
      addHand(.30,1.89,0,.68,Math.PI-.25);
    } else addHand(0,.18,0,1,0);
  },
  plane(b){
    b.ball(center,[.14,.13,.82],silver);
    sculptPlaneWings(b,silver);
    b.box([0,1.18,-.6],[.055,.35,.33],coral);
  },
  rope(b){b.path(Array.from({length:46},(_,i)=>{const a=i/45*tau*2;return [.66*Math.cos(a),.2+i/45*1.25,.66*Math.sin(a)]}),.07,wood);}
};

export function buildSculpture(code, builder, identitySeed, workId) {
  const make = sculptures[code];
  if (!make) return false;
  make(builder,identitySeed,workId);
  return true;
}
