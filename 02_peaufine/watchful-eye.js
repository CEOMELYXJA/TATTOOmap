import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { gauss, hue, lerp, line, smooth, tau } from './sculpting.js?v=1';

const soot='#181922',ink='#292831',smoke='#554e50',shade='#77685e',buff='#bb9e7e',gold='#d8bd8c',cream='#e5d4ad';
const zero=[0,0,0],eyeOfMap={x:.025,y:2.738,z:.016,r:.731},horus={x:-.118,y:2.041,z:.042,r:1.196};

const edge=(x,upper)=>{
  const root=Math.max(0,1-x*x)**.773;
  return -.114*x+.034*x*x+(upper?.457:-.368)*root*(1+Math.sin(4*x+.47)*.061);
};
const level=(x,y)=>.367-.29*x*x-1.036*(y+.103*x)**2;
const at=(p,x,y,z=0)=>[p.x+p.r*x,p.y+p.r*y,p.z+p.r*(level(x,y)+z)];

// Eyeball and irregular iris painted directly on one convex shell.
// The engraved star in the photographed pupil differs from the hand piece.
function cornea(s,p,engraved){
  const white=hue(cream),iris=hue(engraved?'#a46f40':'#8e6f50'),amber=hue(gold);
  const black=hue('#14131a'),grey=hue('#776664'),c=white.clone();
  const radius=engraved?.431:.378;
  function colour(x,y){
    const dx=x+.079,dy=y-.063,dist=Math.hypot(dx,dy)/radius;
    const a=Math.atan2(dy,dx),noise=.413*Math.sin(17*a+2.03*dist)+.216*Math.sin(41*a+.23)+.11*Math.cos(77*a);
    const q=dist+.044*noise;
    const occlusion=smooth(Math.abs(x),.454,.961)+.481*(1-smooth(edge(x,true)-y,0,.176));
    c.copy(white).lerp(grey,Math.min(1,occlusion));
    if(q>1.062)return;
    const strand=.47+.31*Math.sin(a*68+1.63*noise)+.221*Math.cos(a*31+6.51*dist);
    c.copy(iris).lerp(amber,.44*strand+.32*gauss(q-.68,.129));
    c.lerp(grey,.29*Math.abs(Math.cos(14*a+dist)));
    c.lerp(black,smooth(q,.859,.992));
    const star=engraved?.146*Math.cos(13*a+.33*Math.sin(6*a)):.033*Math.cos(31*a);
    const inner=.425+star+.041*noise;
    c.lerp(black,1-smooth(q-inner,0,.143));
    if(engraved)c.lerp(black,.68*gauss(q-.672-.896*star,.046));
  }
  s.rows(128,67,(t,u)=>{
    const x=2*t-1,y=lerp(edge(x,false),edge(x,true),u);
    colour(x,y);
    const gleam=.043*gauss(x+.082,.391)*gauss(y-.061,.29);
    s.point(...at(p,x,y,gleam),c,.805+.183*Math.sin(u*Math.PI)+.032*Math.sin(u*38+x*58));
  },true);
  // The reverse face has a separate volume and a dark peripheral bevel.
  s.rows(38,18,(t,u)=>{
    const x=t*2-1,y=lerp(edge(x,false),edge(x,true),u);
    s.point(...at(p,x,y,-.574*Math.sin(t*Math.PI)**.75*Math.sin(u*Math.PI)**.58),grey,.63+.102*Math.sin(t*7));
  },true);
  const shine=hue('#fff6d1');
  for(const [x,y,d] of [[-.183,.183,.041],[-.112,.211,.017],[.092,-.064,.009]]){
    s.stud(...at(p,x,y,.051),p.r*d,p.r*d*.739,p.r*d*.48,shine,11,6);
  }
  line(s,t=>{
    const a=3.276+.966*t,x=-.079+.327*Math.cos(a),y=.063+.337*Math.sin(a);
    return [...at(p,x,y,.031),p.r*(.002+.004*Math.sin(t*Math.PI))];
  },cream,17,5);
}

function tracedBand(s,points,color,w=1,depth=.053){
  // Sweep a bevelled ribbon with a variable calligraphic width.
  const curve=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)),false,'catmullrom',.47);
  const c=hue(color),p=new THREE.Vector3(),tangent=p.clone();
  s.rows((points.length-1)*8,12,(t,u,a)=>{
    const k=t*(points.length-1),i=Math.min(points.length-2,Math.floor(k));
    const f=k-i,r=w*lerp(points[i][3],points[i+1][3],f);
    curve.getPoint(t,p);curve.getTangent(t,tangent);
    const d=Math.hypot(tangent.x,tangent.y)||1,q=r*Math.cos(a);
    s.point(p.x-q*tangent.y/d,p.y+q*tangent.x/d,p.z+Math.min(r,depth)*Math.sin(a),c,.95+.23*Math.sin(a)+.137*Math.cos(2*a));
  });
}

function gilded(s,stroke,w=1){
  tracedBand(s,stroke,soot,w);
  tracedBand(s,stroke.map(([x,y,z,r])=>[x,y,z+.038,r]),shade,w*.556,.028);
  tracedBand(s,stroke.map(([x,y,z,r])=>[x,y,z+.062,r]),buff,w*.121,.011);
}

function handMark(s,orn){
  const p=horus;
  for(const upper of [true,false]){
    const path=Array.from({length:18},(_,i)=>{
      const x=i/8.5-1,y=edge(x,upper);
      return [...at(p,x,y,.027),(.062+.035*(1-x*x))*(upper?1.097:1)];
    });
    tracedBand(s,path,soot);
    tracedBand(s,path.map(([x,y,z,r])=>[x,y,z+.052,r]),smoke,.478,.026);
  }
  gilded(orn,[[-1.579,2.287,.093,.006],[-1.225,2.475,.167,.047],[-.461,2.767,.196,.082],
    [.144,2.743,.183,.091],[.761,2.371,.107,.102],[1.138,2.087,.084,.069],[1.463,2.018,.037,.002]]);
  tracedBand(s,[[-1.351,2.262,.139,.018],[-1.034,2.478,.186,.031],[-.396,2.797,.189,.021],
    [.274,2.813,.172,.028],[.816,2.445,.067,.003]],ink);
  // The long tear and the curled line at its foot are separate in the tattoo.
  gilded(orn,[[-.957,2.047,.139,.058],[-1.158,1.721,.124,.117],[-1.407,1.367,.088,.125],
    [-1.522,.961,.102,.055],[-1.571,.486,.059,.001]]);
  const coil=[[-.619,1.763,.236,.094],[-.532,1.212,.116,.103],[-.48,.577,.039,.084],
    [-.287,.276,.063,.117],[.121,.196,.083,.091]];
  for(let i=0;i<=17;i++){
    const t=i/17,a=-1.063+t*7.961,r=.422*(1-.89*t);
    coil.push([.021+r*Math.cos(a),.548+r*Math.sin(a),.096+.017*t,.077*(1-t)+.004]);
  }
  gilded(orn,coil);
  gilded(orn,[[.937,1.969,.142,.096],[1.235,1.861,.105,.065],[1.342,1.908,.061,.002]]);
  gilded(orn,[[1.213,1.841,.101,.041],[.997,1.556,.13,.091],[.601,1.367,.179,.057],
    [.494,1.517,.193,.033],[.691,1.583,.167,.002]]);
  tracedBand(s,[[.834,1.773,.152,.051],[.167,1.541,.174,.081],
    [.018,1.455,.151,.051],[.143,1.366,.137,.032],[.579,1.533,.166,.006]],ink);
  // Five distinct stippled blocks fan above the brow. Their edges break up
  // into individual pigment dots instead of a solid rectangular silhouette.
  let state=554;
  const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  for(let k=-2;k<=2;k++){
    const a=k*.419,dx=Math.sin(a),dy=Math.cos(a);
    for(let j=0;j<154;j++){
      const q=(rnd()-.5)*.348,d=1.249+rnd()*(k===0?.456:.38);
      const x=.048+dx*d+dy*q,y=1.806+dy*d-dx*q;
      const w=.006+.016*rnd()*(1-.57*Math.abs(5*q));
      s.stud(x,y,.116+.053*Math.cos(q*7),w,w,w*.717,j%4?ink:smoke,5,3);
    }
  }
  for(let j=0;j<164;j++){
    const a=rnd()*tau,d=1.22+.15*rnd(),w=.004+.005*rnd();
    const x=-.018+Math.cos(a)*d,y=1.982+.573*Math.sin(a)*d;
    s.stud(x,y,.082,w,w,w*.743,smoke,4,3);
  }
}

export function wedjat(b,part){
  const s=new Relief(),orn=new Relief();
  cornea(s,horus,false);
  handMark(s,orn);
  s.finish(b);
  orn.finish(part('inlaid-lines',0,zero,'mechanism'));
}

function eyelid(closed){
  const s=new Relief(),p=eyeOfMap;
  const rim=x=>lerp(edge(x,true),edge(x,false)-.024,closed);
  const pale=hue('#b39f87'),fold=hue('#625451'),c=pale.clone();
  s.rows(52,21,(t,u)=>{
    const x=2*t-1,f=Math.max(0,1-x*x)**.7;
    const y=lerp(rim(x),edge(x,true)+.186*f,u);
    c.copy(fold).lerp(pale,.36+.391*Math.sin(Math.PI*u));
    const relief=.074+.079*f+.018*Math.sin(u*7.43);
    s.point(...at(p,x,y,relief),c,.933+.053*Math.cos(43*x+3*u));
  },true);
  line(s,t=>{
    const x=2*t-1;
    return [...at(p,x,rim(x),.143),.008+.029*Math.sin(Math.PI*t)];
  },soot,43);
  const paths=[];
  for(let j=0;j<36;j++){
    const x=-.974+j*.052,y=rim(x);
    const length=(.087+.16*(1-x)*.53)*(.877+.122*Math.cos(j*3.31));
    const curl=-.081+.066*x+.023*Math.cos(4.41*j);
    const [px,py,pz]=at(p,x,y,.144);
    paths.push([[px,py,pz,.013],[px+.461*curl,py+.181*length-closed*.067,pz+.042,.012],
      [px+curl,py+.69*length-closed*.221,pz+.057,.007],[px+1.421*curl,py+length-closed*.312,pz+.046,.0006]]);
  }
  for(const path of paths)s.branch(path,soot,8,5);
  return s;
}

function triangle(s,a,b,c,width,colour){
  for(const [p,q] of [[a,b],[b,c],[c,a]])s.branch([[...p,width],[...q,width]],colour,3,7);
}

export function mapEye(b,part){
  const p=eyeOfMap,s=new Relief(),frame=new Relief();
  cornea(s,p,true);
  line(s,t=>{
    const x=2*t-1;
    return [...at(p,x,edge(x,false),.036),.008+.013*Math.sin(Math.PI*t)];
  },ink,38);
  for(let j=0;j<27;j++){
    const q=j/26,x=-.947+1.775*q;
    const [px,py,pz]=at(p,x,edge(x,false),.049);
    const dx=.148*x-.052,dy=.115+.056*Math.cos(2.23*j);
    s.branch([[px,py,pz,.011],[px+.57*dx,py-.531*dy,pz+.052,.007],
      [px+dx,py-dy,pz+.042,.0003]],j%3?soot:smoke,7,5);
  }
  for(let i=0;i<4;i++){
    line(s,t=>{
      const x=2*t-1,y=edge(x,true)+(.105+i*.068)*(1-x*x);
      return [...at(p,x,y,.031),.002+.011*Math.sin(Math.PI*t)];
    },i%2?smoke:ink,32);
  }
  const outline=[[.093,3.584,-.01],[-.929,2.253,-.01],[.911,2.253,-.01]];
  triangle(frame,...outline,.036,soot);
  triangle(frame,[.093,3.58,.022],[-.93,2.247,.022],[.916,2.247,.022],.011,cream);
  const points=[[.077,3.318],[.262,3.153],[.58,3.194],[.53,2.96],[.799,2.718],
    [.602,2.636],[.687,2.466],[.374,2.413],[.161,2.319],[-.163,2.421],[-.399,2.282]];
  const border=points.map(([x,y],i)=>[x,y,.119+.04*Math.sin(i),.026]);
  frame.branch(border,ink,28,7);
  frame.branch(border.map(([x,y,z])=>[x-.012,y+.015,z+.032,.011]),buff,28);
  frame.finish(part('eye-frame',0,zero,'mechanism'));
  eyelid(0).finish(part('upper-lid',0,zero,'face'));
  s.finish(b);
}

export function rigLid(mesh){
  const g=mesh.geometry,p=g.attributes.position;
  const positions=closed=>{
    const d=new Float32Array(eyelid(closed).positions);
    for(let k=0;k<d.length;k++)d[k]-=p.array[k];
    return new THREE.BufferAttribute(d,3);
  };
  // The halfway shape clears the lens on the way to the lower lid.
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[positions(.5),positions(1)];
  g.computeBoundingSphere();
  mesh.updateMorphTargets();
}

export function blink(mesh,time){
  const t=time%9.746;
  const phase=Math.max(gauss(t-1.74,.129),gauss(t-5.818,.148),.69*gauss(t-6.36,.087));
  mesh.morphTargetInfluences[0]=1-Math.abs(2*phase-1);
  mesh.morphTargetInfluences[1]=Math.max(0,2*phase-1);
}
