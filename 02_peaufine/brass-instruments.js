import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { hue, lerp, line, smooth, tau } from './sculpting.js?v=1';

const ink='#22222a',mid='#514b4b',bronze='#916c4c',gold='#c09360',light='#e1c592',pearl='#e9d8b3',black='#14151b';
const vellum='#bba577',steel='#6b7170',verdigris='#53776b',zero=[0,0,0];
const v=(...a)=>new THREE.Vector3(...a);

// Cross sections from the back of the bezel to the turned inner edge.
export function bezel(s,x,y,z,r,profile,n=68){
  const colours=profile.map(p=>hue(p[2]));
  s.rows(profile.length-1,n,(t,u,a)=>{
    const k=Math.round(t*(profile.length-1)),[d,h]=profile[k];
    s.point(x+d*r*Math.cos(a),y+d*r*Math.sin(a),z+h*r,colours[k],.93+.063*Math.cos(a*9)+.041*Math.sin(a*3));
  });
}
export function casing(s,x,y,z,r){
  bezel(s,x,y,z,r,[[0,-.128,mid],[.857,-.128,mid],[.973,-.079,bronze],[.99,-.041,light],
    [.998,.014,bronze],[1,.061,mid],[.966,.087,gold],[.948,.114,light],[.917,.128,gold],
    [.896,.123,bronze],[.882,.115,ink],[.873,.087,mid],[.862,.096,light],[.825,.047,bronze],
    [.812,-.018,ink],[.81,-.074,mid]],78);
  for(let i=0;i<78;i++){
    const a=i*tau/78,dx=Math.cos(a),dy=Math.sin(a);
    s.branch([[x+r*.981*dx,y+r*.981*dy,z+r*.015,.005*r],[x+r*.953*dx,y+r*.953*dy,z+r*.089,.007*r]],
      i%2?mid:light,2,4);
  }
}
function graduations(s,x,y,z,r,a0=0,a1=tau){
  for(let i=0;i<96;i++){
    const a=i*tau/96;
    if(a<a0||a>=a1)continue;
    const co=Math.cos(a),si=Math.sin(a),major=i%4===0,end=major?.885:.968;
    s.branch([[x+r*end*co,y+r*end*si,z,r*(major?.008:.004)],
      [x+r*co,y+r*si,z,r*(major?.011:.004)]],major?ink:mid,2,5);
  }
}

export function numerals(s,x,y,z,r,skip=()=>false){
  const numbers=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  for(let j=0;j<numbers.length;j++){
    if(skip(j))continue;
    const a=tau*j/12,dx=Math.sin(a),dy=Math.cos(a);
    const point=(q,d,w=.009)=>[x+(d*dx+q*dy)*r,y+(d*dy-q*dx)*r,z,w*r];
    const label=numbers[j];
    for(let i=0;i<label.length;i++){
      const symbol=label[i],center=(i-(label.length-1)*.5)*.068;
      if(symbol==='I')s.branch([point(center,.706,.012),point(center,.918,.012)],ink,2,6);
      else for(const side of [-1,1])s.branch([point(center+(symbol==='V'?0:-side*.033),.706,.012),
        point(center+side*.033,.918,.012)],ink,2,6);
    }
    for(const d of [.706,.918])s.branch([point(-.034*label.length,d),point(.034*label.length,d)],mid,2,5);
  }
}

export function needle(part,motion,x,y,z,r,colour=bronze){
  const s=new Relief();
  for(const sign of [1,-1]){
    const c=hue(sign===1?colour:light),edge=hue(ink);
    for(let k=0;k<2;k++){
      const tint=k?c:edge;
      s.rows(17,5,(t,u)=>{
        const length=t*r*(sign===1?1:.594),w=r*.096*(1-t)*u*(k?1:-1);
        s.point(w,sign*length,r*.061*(1-t)*(1-u),tint,.738+.258*u);
      },true);
    }
  }
  s.stud(0,0,.038*r,.142*r,.142*r,.063*r,black,16,6);
  s.hoop(0,0,.098*r,.086*r,.017*r,gold,22);
  s.stud(0,0,.109*r,.056*r,.056*r,.019*r,pearl,10,5);
  s.finish(part(motion,0,[x,y,z],'mechanism'));
}

export function compass(s,b,part,x,y,z,r,turn){
  casing(s,x,y,z,r);
  const card=new Relief();
  bezel(card,x,y,z,r,[[.809,-.011,bronze],[.835,.018,mid],[.799,.019,vellum],
    [.729,.019,pearl],[.329,.019,vellum],[0,.019,light]]);
  card.finish(part('map-card',0,zero,'skull'));
  graduations(s,x,y,z+.027*r,.811*r);
  for(const d of [.239,.447,.641,.812])s.hoop(x,y,z+.031*r,r*d,r*.007,d===.641?ink:bronze,59,5);
  for(let j=0;j<16;j++){
    const a=tau*j/16+turn,dx=Math.cos(a),dy=Math.sin(a);
    const major=j%2===0;
    for(const side of [-1,1]){
      const c=hue(side===1?(major?ink:bronze):pearl);
      s.rows(7,3,(t,u)=>{
        const d=r*(.048+t*(major?.668:.465)),w=side*(major?.105:.092)*r*(1-t)*u;
        s.point(x+dx*d-dy*w,y+dy*d+dx*w,z+r*(.037+.048*(1-u)*(1-t)),c,.852+.131*t);
      },true);
      line(s,t=>{
        const d=r*(.048+t*(major?.668:.465)),w=side*(major?.105:.092)*r*(1-t);
        return [x+dx*d-dy*w,y+dy*d+dx*w,z+r*.041,r*.006];
      },ink,6,5);
    }
  }
  needle(part,'map-pointer',x,y,z+r*.126,r*.831,verdigris);
  s.finish(b);
}

// Latitude, longitude and irregular coastlines lie on the curved paper
// of the globe behind the compass, including the hidden side.
export function graticule(part,x,y,z,r){
  const lines=new Relief(),paper=new Relief();
  const surface=(a,h,d=0)=>{
    const p=v(Math.cos(h)*Math.sin(a),Math.sin(h),Math.cos(h)*Math.cos(a));
    p.applyAxisAngle(v(0,0,1),-.746);
    p.applyAxisAngle(v(1,0,0),.273);
    return [x+p.x*(r+d),y+p.y*(r+d),z+p.z*(.534*r+d)];
  };
  const paper1=hue('#b99472'),paper2=hue('#d0b389'),sea=hue('#66635c'),c=paper1.clone();
  paper.rows(42,81,(t,u,a)=>{
    const h=(t-.5)*Math.PI;
    const wear=.51+.216*Math.sin(7*a+8*t)+.17*Math.sin(12*h-3*a);
    c.copy(paper1).lerp(paper2,wear).lerp(sea,.289+.121*Math.sin(9*h+2*a));
    paper.point(...surface(a,h),c,.751+.206*t);
  });
  for(let m=0;m<17;m++)line(lines,t=>[...surface(tau*m/17,(t-.5)*Math.PI,.006),.006],ink,34,5);
  for(let j=-5;j<=5;j++)line(lines,t=>[...surface(t*tau,j*Math.PI/12,.007),.0055],ink,43,5);
  const coasts=[
    [[-.952,1.023],[-.732,1.031],[-.539,.848],[-.649,.649],[-.455,.581],[-.309,.639],[-.164,.458],
     [-.077,.529],[.013,.431],[-.048,.32],[-.26,.322],[-.314,.209],[-.491,.156],[-.639,.211],[-.683,.38],[-.896,.431],[-1.035,.681],[-1.174,.84],[-.952,1.023]],
    [[-.451,.171],[-.296,.122],[-.162,-.022],[.021,-.107],[.223,-.116],[.209,-.329],
     [.085,-.477],[.023,-.659],[-.114,-.759],[-.129,-.97],[-.223,-1.13],[-.276,-.836],[-.316,-.432],[-.478,-.191],[-.451,.171]],
    [[.749,.387],[.938,.385],[1.174,.061],[1.326,-.149],[1.053,-.296],[.886,-.741],
      [.638,-.523],[.574,-.213],[.456,-.104],[.541,.241],[.749,.387]],
    [[.504,.826],[.763,.901],[.801,1.061],[.943,.912],[1.205,.979],[1.283,.859],[1.464,.719],
      [1.191,.612],[1.31,.427],[1.097,.363],[.973,.528],[.761,.444],[.664,.573],[.346,.575],[.504,.826]]
  ];
  for(const path of coasts)lines.branch(path.map(([a,h])=>[...surface(a,h,.015),.012]),mid,path.length*4,6);
  lines.stud(...surface(0,Math.PI/2,.012),.032,.032,.029,bronze);
  paper.finish(part('globe-paper',0,zero,'skull'));
  lines.finish(part('map-lines',0,zero,'mechanism'));
}

function brokenClock(s,part){
  const x=-.062,y=.759,z=.041,r=.76;
  const ring=new Relief(),low=2.638,high=5.949;
  const paint=hue(vellum),mat=hue('#63534c');
  const torn=(a,u)=>a+u*.043*Math.sin(18*u)+.057*Math.sin(43*u);
  ring.rows(24,58,(t,u)=>{
    const a=lerp(2.398,6.18,u),w=.706*r*(1+.033*Math.sin(17*a))*t;
    ring.point(x+Math.cos(a)*w,y+Math.sin(a)*w,z-.025-.059*t,mat,.636+.316*t+.117*Math.sin(a*4.65)+.046*Math.cos(19*a));
  },true);
  ring.rows(68,12,(t,u)=>{
    const a=lerp(torn(low,u),torn(high+.086,u),t);
    const w=r*(.661+.332*u+.022*Math.cos(14*a)-.073*Math.max(0,Math.sin(a*18))**12);
    ring.point(x+Math.cos(a)*w,y+Math.sin(a)*w,z+.021*Math.sin(t*1.9),paint,.698+.34*u);
  },true);
  for(const [u,col] of [[0,mat],[.115,bronze],[.928,bronze],[1,mat]])line(s,t=>{
    const a=lerp(torn(low,u),torn(high+.086,u),t);
    const w=r*(.661+.332*u+.022*Math.cos(14*a)-.073*Math.max(0,Math.sin(a*18))**12);
    return [x+Math.cos(a)*w,y+Math.sin(a)*w,z+.028,u===0||u===1?.012:.006];
  },col,82,5);
  numerals(s,x,y,z+.041,r,j=>j<4||j>9);
  for(let j=0;j<5;j++){
    const a=4.832+j*.156;
    const point=(d,angle)=>[x+Math.cos(angle)*d*r,y+Math.sin(angle)*d*r,z+.063,.009];
    s.branch([point(.645,a),point(.72,a+.045),point(.804,a-.01),point(.88,a+.033),point(1.021,a+.007)],ink,12,5);
  }
  for(let j=0;j<16;j++){
    const a=5.234+j*.024,dy=Math.sin(a),dx=Math.cos(a);
    const w=.823+.294*Math.sin(11*j),size=.007+.011*(.5+.5*Math.cos(12.31*j));
    s.stud(x+dx*w*r,y+dy*w*r,z+.051,size,size*.812,size*.511,j%2?ink:mid,5,4);
  }
  ring.finish(part('dial-paper',0,zero,'skull'));
}

export function mapCompass(b,part){
  const s=new Relief();
  graticule(part,0,1.54,-.314,.966);
  brokenClock(s,part);
  compass(s,b,part,-.073,1.357,.29,.686,.08);
}
