import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { rigFlex, flex } from './relief-motion.js?v=1';

const ink='#231e2e',slate='#463d56',rib='#786581',edge='#948695',horn='#c5aa91';
const dark=new THREE.Color('#272130'),shell=new THREE.Color('#63546c');
const lerp=THREE.MathUtils.lerp,smooth=THREE.MathUtils.smoothstep;
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const fin=!!globalThis.matchMedia?.('(pointer: coarse)').matches;

// The wrist, five long bones and the folded web all share these splines.
// Their local origin is the moving shoulder of the dragon from 2026-038.
function sail(b,side){
  const s=new Relief(),colour=dark.clone();
  const wrist=[side*.623,.578,.125];
  const fingers=[[1.654,1.052,.163],[1.445,.489,-.255],[1.231,.141,-.526],
    [.931,-.128,-.692],[.456,-.297,-.699],[.019,-.243,-.383]];
  const bone=(k,t)=>{
    const [x,y,z]=fingers[k],arc=Math.sin(Math.PI*t);
    return [lerp(wrist[0],side*x,t)+side*.089*arc,lerp(wrist[1],y,t)+.085*arc,
      lerp(wrist[2],z,t)-.045*arc];
  };
  const web=(i,t,u)=>{
    const a=bone(i,t),b=bone(i+1,t),fold=Math.sin(u*Math.PI);
    const sail=fold*(.156+.013*Math.cos(i*4.5))*t**3;
    const rise=Math.sin(t*Math.PI)*(.106*fold+.013*Math.sin(5*u*Math.PI));
    return [lerp(a[0],b[0],u)-side*sail*.457,lerp(a[1],b[1],u)+sail,lerp(a[2],b[2],u)+rise+sail*.256];
  };
  for(let i=0;i<5;i++){
    s.rows(fin?16:23,fin?10:14,(t,f)=>{
      const u=side>0?f:1-f;
      const glow=.15+.49*Math.sin(u*Math.PI)+.231*Math.sin(t*Math.PI);
      colour.copy(dark).lerp(shell,glow);
      const streak=.096*Math.sin(7.41*u+13*t)+.078*Math.cos(37.3*u-t*3);
      s.point(...web(i,t,u),colour,.665+.389*t+streak);
    },true);
    const lip=[];
    for(let k=0;k<=16;k++)lip.push([...web(i,1,k/16),.0069]);
    s.branch(lip,ink,16,5);
    for(let k=0;k<3;k++){
      const path=[];
      for(let j=0;j<=16;j++){
        const t=.137+.853*j/16,u=.252*(k+1)+.152*Math.sin(3*t+.53*k)*t;
        path.push([...web(i,t,u),.0045-.0033*t]);
      }
      s.branch(path,k===1?rib:slate,16,5);
    }
  }
  for(let i=0;i<6;i++){
    const p=[];
    for(let j=0;j<=18;j++){
      const t=j/18;
      p.push([...bone(i,t),(.042-.037*t)*(i===0?1.24:.841)]);
    }
    s.branch(p,i===0?slate:ink,20,7);
    s.branch(p.map(([x,y,z,r])=>[x+side*r*.217,y,z+.925*r,r*.189]),rib,18,5);
  }
  s.branch([[0,0,0,.119],[side*.218,.277,-.099,.104],[side*.428,.367,.018,.069],
    [...wrist,.071],[side*.706,.733,.168,.028],[side*.669,.834,.207,.001]],slate,26,10);
  s.branch([[side*.591,.559,.154,.031],[side*.633,.663,.222,.029],
    [side*.603,.726,.261,.011],[side*.554,.729,.269,.001]],horn,14,7);
  for(let j=0;j<7;j++){
    const t=j/7;
    s.stud(side*(.165+.419*t),.192+.356*t,.021+.095*t,.049-.015*t,
      .048-.017*t,.031,j%3?slate:rib,8,5);
  }
  s.finish(b);
}

const path=[[-.872,1.826,-1.831,.003],[-.66,1.642,-1.839,.031],[-.383,1.586,-1.678,.062],
  [-.096,1.476,-1.257,.087],[.054,1.452,-.848,.109],[.034,1.508,-.511,.159],
  [0,1.566,-.283,.214],[0,1.622,.014,.255],[0,1.696,.219,.276],
  [0,1.771,.409,.184],[0,1.864,.571,.136],[0,1.891,.784,.144],[0,1.834,.904,.134]];
function spine(s){
  const arc=new THREE.CatmullRomCurve3(path.map(a=>v(...a)));
  const pos=v(),along=v(),across=v(),up=v(),vertical=v(0,1,0),out=v();
  let last=-1,radius=0;
  const skin=(t,a,r=0)=>{
    if(t!==last){
      arc.getPoint(t,pos);arc.getTangent(t,along);
      across.crossVectors(vertical,along).normalize();up.crossVectors(along,across);
      const k=t*(path.length-1),i=Math.min(path.length-2,Math.floor(k));
      radius=lerp(path[i][3],path[i+1][3],k-i);last=t;
    }
    out.copy(pos).addScaledVector(across,(radius+r)*Math.cos(a))
      .addScaledVector(up,(radius*1.117+r)*Math.sin(a));
    return out.toArray();
  };
  const c=new THREE.Color(),belly=new THREE.Color('#99838b');
  s.rows(fin?79:108,26,(t,u,a)=>{
    c.copy(slateColour).lerp(belly,.73*smooth(-Math.sin(a),.42,.957));
    s.point(...skin(t,a),c,.834+.166*Math.sin(8*a+t*19));
  });
  // Shingled shields meet the underside of the neck and narrow into the tail.
  for(let j=0;j<22;j++){
    const t=.947-.039*j;
    s.rows(5,8,(q,u,a)=>{
      const r=.006+.019*Math.sin(q*Math.PI);
      const angle=1.5*Math.PI+.859*Math.cos(a)*(.92-.21*q);
      const v=t-.051*q;
      s.point(...skin(v,angle,r+.007*Math.sin(a)),belly,.612+.209*Math.sin(a)+.271*q);
    });
  }
  for(let j=0;j<18;j++){
    const t=.938-.048*j,w=.124-.0054*j;
    const [x,y,z]=skin(t,Math.PI*.5,-.015);
    s.branch([[x,y,z,.40*w],[x,y+.77*w,z-.52*w,.34*w],[x,y+1.27*w,z-1.053*w,.12*w],
      [x,y+1.473*w,z-1.516*w,.001]],j%3?rib:edge,10,7);
  }
  for(const side of [-1,1])for(let j=0;j<18;j++){
    const t=.884-j*.042,w=.079-.00297*j;
    for(let k=0;k<4;k++){
      const angle=(side<0?Math.PI:0)+side*(.858-k*.423);
      s.rows(5,8,(q,u,a)=>{
        const h=Math.sin(q*Math.PI)**.563*(1-.361*q);
        const at=angle+(.271-.024*k)*h*Math.cos(a);
        const r=w*(.109+.217*Math.sin(a)+.116*(1-Math.abs(Math.cos(a))))*h;
        s.point(...skin(t-q*.073,at,r),shell,.522+.171*Math.sin(a)+.301*q);
      });
    }
  }
}
const slateColour=new THREE.Color(slate);

function head(s){
  s.stud(0,1.885,.885,.223,.176,.234,slate,26,16);
  s.stud(0,1.814,1.126,.128,.078,.187,ink,22,12);
  s.stud(0,1.865,1.137,.139,.09,.204,slate,24,13);
  for(const d of [-1,1]){
    const p=(x,y,z,r)=>[d*x,y,z,r];
    s.branch([p(.116,1.998,.812,.084),p(.161,2.078,.679,.081),p(.203,2.18,.556,.045),
      p(.226,2.27,.492,.021),p(.249,2.369,.468,.001)],edge,24,11);
    for(let i=0;i<3;i++){
      const f=i/3;
      s.branch([p(.136,1.921-.151*f,.876,.056),p(.231,1.954-.189*f,.827,.057),
        p(.318,1.946-.209*f,.693,.031),p(.381,1.998-.305*f,.621,.002)],
        i%2?rib:slate,15,7);
    }
    s.stud(d*.136,1.931,1.027,.085,.062,.045,ink,16,10);
    s.stud(d*.136,1.927,1.059,.061,.044,.031,'#c699ba',18,13);
    s.stud(d*.135,1.928,1.081,.031,.039,.018,'#a078a4',14,11);
    s.stud(d*.136,1.928,1.094,.009,.039,.008,ink,11,9);
    s.stud(d*.144,1.946,1.102,.009,.01,.004,'#fff0ef',9,6);
    s.branch([p(.053,1.929,1.096,.009),p(.132,1.978,1.059,.023),p(.196,1.984,.976,.029),
      p(.244,2.011,.861,.012),p(.287,2.038,.743,.001)],rib,19,8);
    s.branch([p(.082,1.89,1.077,.007),p(.137,1.882,1.071,.016),p(.191,1.91,1.016,.011),
      p(.206,1.935,.958,.002)],edge,14,6);
    s.stud(d*.058,1.902,1.285,.026,.014,.037,ink,10,6);
    s.branch([p(.036,1.904,1.293,.004),p(.053,1.919,1.274,.009),p(.079,1.91,1.26,.004)],rib,11,6);
    s.branch([p(0,1.815,1.317,.006),p(.097,1.814,1.264,.008),
      p(.133,1.806,1.166,.009),p(.148,1.82,1.03,.005)],ink,18,6);
    for(const fore of [false,true]){
      const y=fore?1.624:1.491,z=fore?.235:-.296,x=fore?.153:.118;
      const sole=fore?.182:-.647;
      s.branch([p(x,y,z,.101),p(.226,y-.139,z-.088,.11),p(.242,y-.211,z-.19,.062),
        p(.206,y-.343,sole,.048)],slate,22,10);
      for(let j=-1;j<=1;j++){
        const w=.213+j*.044;
        s.branch([p(.208,y-.324,sole,.019),p(w,y-.365,sole+.038,.023),
          p(w+j*.012,y-.418,sole+.063,.016)],rib,9,6);
        s.branch([p(w+j*.012,y-.409,sole+.058,.016),p(w+j*.018,y-.456,sole+.044,.009),
          p(w+j*.015,y-.466,sole+.012,.001)],horn,8,6);
      }
    }
  }
}

export function drake(body,part){
  const b=new Relief();
  spine(b);b.finish(body);body.spans[body.spans.length-1].surface='scales';
  const face=new Relief();head(face);face.finish(body);
  for(const d of [-1,1])sail(part('dragon-sail',d,[.16*d,1.711,.097]),d);
}

export function rigSpine(mesh){
  const src=mesh.geometry.attributes.position.array;
  rigFlex(mesh,sign=>{
    const p=src.slice();
    for(let i=0;i<src.length;i+=3){
      const z=src[i+2],bend=smooth(-z,.39,1.84),theta=.394*sign*bend;
      if(bend===0)continue;
      const x=src[i],u=z+.39;
      p[i]=x*Math.cos(theta)-u*Math.sin(theta);
      p[i+2]=u*Math.cos(theta)+x*Math.sin(theta)-.39;
      p[i+1]+=bend*.124*sign;
    }
    return {positions:p};
  });
}
export function wingStroke(obj,side,t){
  const phase=2.455*t+.21*Math.sin(1.137*t);
  const beat=Math.sin(phase);
  const sail=.62+.34*Math.cos(t*.713);
  obj.rotation.z=side*(beat*.461*sail-.119);
  obj.rotation.x=.195*Math.cos(phase-.36)*sail;
  obj.rotation.y=side*(.147+.157*Math.sin(phase-.78));
  flex(obj,-.719*Math.cos(phase)*sail);
}
