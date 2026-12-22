import * as THREE from 'three';
import { Relief, fullMoon, pine } from './woodland-relief.js?v=2';
import { hue, line, tau } from './sculpting.js?v=1';
import { bezel, casing, compass, numerals, needle } from './brass-instruments.js?v=1';
import { bolt, gear } from './timing-gears.js?v=1';

const ink='#1e1d27',iron='#47434a',silver='#aaaca1',gold='#d2ab6d',bronze='#a37342';
const vellum='#cbb78e',bone='#e5d4ae',pineInk='#2c423c',cedar='#9d6442',walnut='#4b322c',zero=[0,0,0];
const midnight='#202a36',wool='#5e3532';

function rotor(part,x,y,z,w,n,spokes,speed,tint,phase){
  const s=new Relief();
  gear(s,0,0,0,w,n,spokes,tint,tint===iron?silver:gold,phase);
  s.finish(part('clockwork',speed,[x,y,z],'mechanism'));
}

function foldedChart(part,s){
  // A curved, torn chart continues through the space behind both instruments.
  const map=new Relief(),paper=hue(vellum);
  const pos=(u,t,h)=>{
    const curl=Math.max(0,1-6*t);
    const q=(u-.5)*(1.774-.453*(2*t-1)**4+.091*Math.sin(t*9));
    const y=1.214+t*1.721-.176*q+.206*q*q+.118*curl**1.6*(.5+.5*Math.sin(8*q+.401));
    const x=q+.19*(t-.5)+(.038*Math.sin(t*7.15)+.006*Math.sin(41*t))*(1.91*u-1)**6;
    const z=-.136-.305*q*q+.07*Math.cos(u*8+4.18*t)-.141*(2*t-1)**4+.038*Math.sin(27*t)*q**4+.172*curl**2;
    const tear=(.035*Math.sin(39*u)+.022*Math.sin(107*u)+.041*Math.sin(u*18+.9))*(2*t-1)**14;
    return [x,y+tear,z+h];
  };
  map.rows(32,43,(t,u)=>{
    map.point(...pos(u,t,0),paper,.698+.29*t-.328*(2*u-1)**6-.15*(2*t-1)**6+.071*Math.sin(24*u+21*t));
  },true);
  for(let j=0;j<=6;j++){
    line(s,t=>[...pos(j/6,t,.005),j%6===0?.011:.005],j%6===0?bronze:iron,34,5);
    line(s,t=>[...pos(t,j/6,.005),j%6===0?.011:.006],j%6===0?bronze:iron,40,5);
  }
  const shores=[
    [[.027,.404],[.148,.291],[.172,.352],[.214,.348],[.263,.412],[.197,.524],[.18,.598],[.085,.55],[.038,.456],[.027,.404]],
    [[.497,.207],[.599,.264],[.639,.341],[.717,.304],[.788,.321],[.84,.212],[.909,.265],[.959,.131],[.874,.062],[.728,.109],[.679,.082],[.638,.164],[.497,.207]]
  ];
  for(const coast of shores)s.branch(coast.map(([u,t])=>[...pos(u,t,.013),.009]),walnut,coast.length*3,6);
  // Faded rhumb lines and soundings survive along the exposed edges.
  for(const [u,t] of [[.132,.564],[.859,.224]]){
    for(let j=0;j<12;j++){
      const a=tau*j/12,r=j%3===0?.107:.051;
      line(s,k=>[...pos(u+k*r*Math.cos(a),t+k*r*Math.sin(a),.017),.006-.005*k],j%3?bronze:walnut,7,5);
    }
    line(s,k=>[...pos(u+.07*Math.cos(tau*k),t+.07*Math.sin(tau*k),.013),.004],bronze,24,5);
  }
  for(let j=0;j<25;j++){
    const u=.491+j*.019,t=.151+.037*Math.sin(j*.394);
    s.stud(...pos(u,t,.014),.006,.006,.004,iron,5,3);
  }
  map.finish(part('globe-paper',0,zero,'skull'));
}

function shoulder(b,part){
  const s=new Relief();
  foldedChart(part,s);
  const x=-.408,y=2.888,z=.024;
  bezel(s,x,y,z,.526,[[0,-.288,iron],[.884,-.278,bronze],[.865,-.253,gold],[.821,-.173,iron],
    [.77,-.122,ink],[0,-.126,midnight]]);
  for(let j=0;j<2;j++)s.hoop(x,y,z-.027,.469+j*.036,.011,j?gold:iron,48,6);
  rotor(part,x,y,z+.044,.474,24,7,-.088,bronze,.09);
  rotor(part,.208,3.169,z+.043,.251,13,5,.088*24/13,iron,.146);
  rotor(part,.556,3.047,z+.048,.151,8,4,-.088*3,bronze,.438);
  // The face obscures only the lower edge of the escapement.
  for(let j=0;j<2;j++)s.hoop(.334,2.397,.037,.641+j*.031,.013,j?bronze:gold,62,7);
  s.branch([[-.558,2.619,.019,.028],[-.763,2.411,.046,.02],[-.627,2.158,.069,.019],
    [-.398,2.085,.088,.023],[-.316,1.805,.093,.018]],bronze,26,7);
  compass(s,b,part,.334,2.393,.208,.636,-.34);
}

function pocketWatch(s,part){
  const x=-.277,y=1.549,z=.421,r=.563;
  casing(s,x,y,z,r);
  const dial=new Relief();
  bezel(dial,x,y,z,r,[[.837,-.012,iron],[.834,.032,bronze],[.801,.048,vellum],[.742,.053,bone],
    [.585,.053,vellum],[.547,.043,bronze],[.535,-.011,iron],[.496,-.034,ink],[0,-.036,midnight]]);
  dial.finish(part('dial-paper',0,zero,'skull'));
  for(const d of [.541,.56,.8,.83])s.hoop(x,y,z+.055*r,r*d,.005,d<.56?ink:bronze,52,6);
  numerals(s,x,y,z+.067*r,r*.861);
  for(let i=0;i<60;i++){
    const a=tau*i/60,pt=d=>[x+r*d*Math.cos(a),y+r*d*Math.sin(a),z+r*.059,.0032];
    s.branch([pt(i%5===0?.778:.794),pt(.821)],ink,2,5);
  }
  for(const [u,v,w,n,sign] of [[-.193,.167,.231,18,1],[.183,.249,.169,13,-1],[.172,-.146,.245,19,1],[-.216,-.218,.172,13,-1]]){
    rotor(part,x+r*u,y+r*v,z+.021,w*r,n,5,sign*5/n,sign===1?bronze:iron,n*.062);
  }
  // Pierced bridges spanning the movement and a fluted crown.
  for(const sign of [-1,1]){
    s.branch([[x-.278,y+.079*sign,z+.042,.024],[x-.087,y+.114*sign,z+.046,.019],
      [x+.018,y+.029*sign,z+.049,.015],[x+.108,y-.103*sign,z+.045,.018],[x+.25,y-.118*sign,z+.043,.023]],gold,19,7);
    bolt(s,x-.264,y+.083*sign,z+.052,.023);
    bolt(s,x+.25,y-.118*sign,z+.051,.024);
  }
  const dx=.99,dy=.141;
  s.branch([[x+.536*dx,y+.536*dy,z,.066],[x+.579*dx,y+.579*dy,z,.062],
    [x+.622*dx,y+.622*dy,z,.091],[x+.684*dx,y+.684*dy,z,.069]],bronze,13,16);
  s.hoop(x+.752*dx,y+.752*dy,z,.133,.019,gold,36,9);
  for(let j=0;j<12;j++){
    const a=tau*j/12,pt=(d,w)=>[x+d*dx-w*dy*Math.cos(a),y+d*dy+w*dx*Math.cos(a),z+w*Math.sin(a),.008];
    s.branch([pt(.581,.068),pt(.622,.094),pt(.66,.085)],gold,7,5);
  }
  needle(part,'dial-hour',x,y,z+.087,r*.558,iron);
  needle(part,'dial-minute',x,y,z+.116,r*.779,ink);
}

// The upturned stem and stern belong to one hollow hull. The same curve
// locates the seats, passengers and lashings on the gunwales.
function keel(t,h=0,d=0){
  return [t*1.209,.371+.112*t+.282*t**4+h,.425-.124*t+d*.234*(1-t*t)];
}
function birchCanoe(part){
  const s=new Relief();
  const profile=[[0,-.07,walnut],[.638,-.053,walnut],[.901,.047,cedar],[1,.123,walnut],[1.008,.149,gold],
    [1,.172,walnut],[.933,.177,cedar],[.904,.149,iron],[.841,.045,walnut],[.57,.001,walnut],
    [0,-.012,iron]];
  const paint=profile.map(e=>hue(e[2]));
  s.rows(52,2*(profile.length-1),(t,u)=>{
    const q=2*t-1,k=Math.round(u*2*(profile.length-1)),i=Math.min(k,2*(profile.length-1)-k);
    const [d,h]=profile[i],arch=1-q**6;
    s.point(...keel(q,h*arch+.188*(1-arch),d*(u<.5?1:-1)),paint[i],.92-.23*Math.cos(Math.PI*t));
  },true);
  for(const sign of [-1,1]){
    line(s,t=>[...keel(t*2-1,.176,sign),.013],gold,44,6);
    line(s,t=>{const q=t*2-1;return [...keel(q,.097+.096*q**6,sign*.965),.006];},ink,44,5);
    for(let j=0;j<17;j++){
      const q=j/9-.889;
      s.branch([[...keel(q-.013,.137,sign*1.016),.007],[...keel(q,.18,sign*1.012),.007],
        [...keel(q+.018,.16,sign*.91),.007]],bone,5,5);
    }
    line(s,t=>[...keel((.872+.119*t)*sign,.174+.064*t*t,0),.041-.029*t],walnut,12,7);
  }
  for(let i=-2;i<3;i++)s.branch([[...keel(.29*i,.119,-.92),.028],[...keel(.29*i,.119,.92),.028]],cedar,4,7);
  s.finish(part('canoe',0,zero,'rope'));
}

function crew(beat){
  const s=new Relief();
  for(let j=0;j<5;j++){
    const t=-.606+j*.304,side=j%2?-1:1,steering=j===4;
    const [x,y,z]=keel(t,.119,side*.217);
    const forward=(.116+.086*beat)*(.806+.112*j);
    const coat=[midnight,pineInk,wool,iron,'#58463e'][j],cap=[wool,midnight,walnut,wool,ink][j];
    const top=steering?.346:.253;
    const at=(q,f,d,r)=>[x+q-forward*f,y+top*f,z+side*d,r];
    // Bent knee, jacket, turned collar, face and folded cap.
    s.branch([at(-.073,-.24,.02,.038),at(-.169,.137,.033,.057),at(.023,.042,0,.063)],iron,8,7);
    s.branch([at(.01,0,0,.069),at(.004,.268,.009,.079),at(-.011,.661,.003,.091),at(.011,.81,0,.039)],coat,12,10);
    s.branch([at(.004,.186,0,.078),at(.002,.247,0,.079)],j%2?bronze:wool,3,9);
    s.branch([at(-.018,.759,0,.067),at(-.013,.83,0,.044)],j%2?wool:iron,4,9);
    s.branch([at(.009,.302,0,.077),at(.006,.334,0,.082)],j%2?bone:wool,3,8);
    s.branch([at(-.006,.747,0,.068),at(-.044,.676,.04,.038),at(-.103,.707,.059,.005)],j%2?wool:gold,8,6);
    const [a,b,c]=at(-.036,.965,0,0);
    s.stud(a,b,c,.061,.072,.058,'#ac8063',11,7);
    s.stud(a-.056,b-.004,c,.018,.016,.015,'#c59775',6,4);
    s.stud(a-.023,b-.043,c,.055,.042,.052,walnut,9,6);
    s.stud(a+.013,b+.046,c,.076,.051,.07,cap,10,6);
    s.branch([[a-.051,b+.037,c-.039,.017],[a-.057,b+.031,c+.039,.014],[a+.004,b+.022,c+.067,.016],
      [a+.068,b+.029,c+.021,.02]],j%2?iron:bronze,12,6);
    s.branch([[a+.021,b+.071,c,.027],[a+.074,b+.067,c+.007,.025],[a+.114,b+.024,c+.024,.003]],cap,8,6);
    // Both hands are constrained to the same shaft through the stroke.
    const oar=(u,r)=>[x-.093-.024*beat+u*(.092+.231*beat),y+top*.922-u*.549,z+side*(.078+.451*u),r];
    for(const k of [-1,1]){
      const grip=oar(k===-1?.031:.428,.027);
      s.branch([at(.017,.659,k*.048,.047),at(-.055,.75-.288*k,k*.063+.079,.044),grip],coat,11,7);
      s.stud(grip[0],grip[1],grip[2],.031,.027,.024,'#ad7e57',6,4);
    }
    s.branch([oar(-.029,.013),oar(.658,.012),oar(1,.009)],bronze,9,6);
    const warm=hue(cedar);
    s.rows(9,7,(v,u,theta)=>{
      const [x,y,z]=oar(.717+.298*v);
      const w=.04*(.33+.67*Math.sin(Math.PI*v**1.6));
      s.point(x+w*Math.cos(theta),y+.009*Math.sin(theta),z+.008*Math.sin(theta),warm,.83+.31*Math.cos(theta));
    });
  }
  return s;
}

function treeline(s,part){
  let seed=176;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  fullMoon(part('moonstone',0,zero,'skull'),-.764,1.023,.011,.256);
  const trees=new Relief();
  for(let j=0;j<21;j++){
    const t=j/20,w=.473+.533*rnd();
    pine(trees,(t-.5)*2.123,.041+.064*Math.sin(6.13*t),-.066+rnd()*.177,
      (.608+.249*Math.cos(5.91*t)+.147*t)*w,.165+.085*rnd(),rnd,j%3);
  }
  trees.finish(part('treetops',0,zero,'forest'));
  // A shallow crescent of dark stone roots the silhouettes below the hull.
  for(let j=0;j<12;j++){
    const t=j/11;
    s.stone((t-.5)*2.13,.055+.063*Math.sin(6.13*t),.004,.193,.087,.113,iron,rnd);
  }
}

export function voyageClock(b,part,code){
  if(code==='compass'){shoulder(b,part);return;}
  const s=new Relief();
  pocketWatch(s,part);
  treeline(s,part);
  birchCanoe(part);
  crew(0).finish(part('voyageurs',0,zero,'rope'));
  s.finish(b);
}

export function rigCrew(mesh){
  const g=mesh.geometry,p=g.attributes.position.array;
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[-1,1].map(sign=>{
    const d=new Float32Array(crew(sign).positions);
    for(let k=0;k<d.length;k++)d[k]-=p[k];
    return new THREE.BufferAttribute(d,3);
  });
  g.computeBoundingSphere();
  mesh.updateMorphTargets();
}

export function paddleStroke(mesh,time){
  const beat=Math.sin(time*2.106);
  mesh.morphTargetInfluences[0]=Math.max(0,-beat);
  mesh.morphTargetInfluences[1]=Math.max(0,beat);
}
