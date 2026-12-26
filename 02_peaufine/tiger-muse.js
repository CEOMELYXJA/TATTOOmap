import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { addSculptedFace } from './portrait-detail.js?v=organic-12';
import { hue, v, pi, tau, noise, lock, stroke, finishLocks, smooth } from './pet-relief.js?v=2';

const umber='#39222a',ink='#211821',ash='#6d4740',cream='#f6dab0';
const compact=globalThis.matchMedia?.('(pointer: coarse)').matches;
export const cameoId='wix-upload-2026-070';

// The face has a human left profile and one tiger eye. Soften the seam
// between them along the hairline, the nose and the corner of the mouth.
function complexion(b){
  const front=addSculptedFace(b,.525,.733,'#cd9578');
  const milk=hue(cream),rose=hue('#b45451'),base=hue(0),gold=hue('#d1904c'),coal=hue('#975b4d');
  const soft=(x,y)=>Math.exp(-x*x-y*y);
  for(let i=0;i<b.positions.length;i+=3){
    const x=b.positions[i],y=b.positions[i+1],z=b.positions[i+2];
    const boundary=.07-.114*smooth(y,1.39,1.84)+.027*Math.cos(12*y)+.016*Math.cos(43*y);
    const warm=smooth(x-boundary,-.085,.065);
    const blush=soft((x+.268)*6.01,(y-1.262)*11);
    const brow=soft((Math.abs(x)-.242)*5.91,(y-1.461)*11);
    const mask=soft((x-.301)*5.1,(y-1.435)*8.19)+soft((x-.309)*4,(y-1.118)*6);
    base.fromArray(b.colors,i);
    base.lerp(rose,.23*blush).lerp(coal,.45*brow);
    base.lerp(gold,.94*warm).lerp(milk,.794*warm*Math.min(1,mask));
    if(z<.05)base.lerp(hue(umber),1-smooth(z,-.369,.058));
    base.multiplyScalar(.893+.161*smooth(z,.04,.359)).toArray(b.colors,i);
  }
  return front;
}

function eyes(front,closed){
  const s=new Relief();
  for(const side of [-1,1]){
    const feline=side>0,w=feline?.146:.137,tilt=feline?.036:.013,cx=feline?.237:.219;
    const high=feline?.061:.056,low=feline?.052:.041;
    function arc(u,k){
      const rim=Math.max(0,1-u*u)**.761,x=side*(cx+u*w);
      const y=1.414+tilt*u+(k<0?low:high)*rim*k*(1-.993*closed)-.029*closed*rim;
      const z=front(x,y)+.011+.038*rim*(1-.982*closed)*Math.max(0,1-k*k);
      return [x,y,z];
    }
    const c=hue(0),iris=hue(feline?'#5fa183':'#498373'),pupil=hue('#171820'),white=hue(feline?'#dab77f':'#ffebd9');
    const rnd=noise(side>0?61:28);
    s.rows(20,48,(t,f)=>{
      const u=(2*f-1)*side,k=2*t-1,[x,y,z]=arc(u,k);
      const dx=(x-side*cx+.009)/(feline?.059:.046),dy=(y-1.419)/(feline?.059:.046);
      const d=Math.hypot(dx,dy),a=Math.atan2(dy,dx),stripe=.167*Math.sin(37*a)+.12*Math.cos(23*a);
      c.copy(iris).multiplyScalar(1.1-.61*k+stripe).lerp(pupil,smooth(d,.74,.969));
      c.lerp(white,smooth(d,1,1.096)).lerp(pupil,1-smooth(Math.hypot(dx*(feline?1.147:1),dy),.374,.536));
      c.lerp(pupil,smooth(Math.abs(k),.719,1)*(k<0?.41:.916));
      s.point(x,y,z,c);
    },true);
    for(const up of [-1,1]){
      const rim=[];
      for(let i=0;i<=22;i++){
        const u=i/11-1,[x,y,z]=arc(u,up);
        const r=(up>0?.0092:feline?.0067:.0032)*(.124+.968*(1-u*u)**.56);
        rim.push([x,y,z+.002,r]);
      }
      s.branch(rim,up<0&&!feline?ash:ink,23,6);
    }
    for(const [dx,dy,r] of [[-.158,.411,.011],[.084,-.32,.0043]]){
      s.stud(...arc(dx*side,dy),r,r*(1-.997*closed),r*.48,'#fffbe1',8,5);
    }
    for(let j=0;j<(feline?9:27);j++){
      const t=j/(feline?9:27),u=-.42+1.354*t;
      const [x,y,z]=arc(u,1),a=.023+.042*t*rnd(),h=.026+.015*rnd();
      s.branch([[x,y,z,.0025],[x+side*a*.29,y+.009*(1-closed),z+.009,.0021],
        [x+side*a*.62,y+h*(1-1.429*closed),z+.028,.0004]],ink,5,4);
    }
  }
  return s;
}

function lips(s,front){
  const c=hue(0),dark=hue('#792f38'),pink=hue('#ca6862'),soft=hue('#e39c83');
  for(const sign of [-1,1]){
    s.rows(9,36,(t,f)=>{
      const u=(f*2-1)*sign,bulge=Math.pow(Math.max(0,1-u*u),.751);
      const line=.928+.011*u*u-.007*u+.005*Math.cos(2*pi*u);
      const x=u*.183,y=line+sign*bulge*(.009+t*(sign>0?.033+.019*Math.sin(Math.abs(u)*5):.052));
      const z=front(x,y)+.006+bulge*(.038*(1-t)+.026*Math.sin(t*pi));
      c.copy(dark).lerp(pink,Math.sin(t*2.47)*.914).lerp(soft,t*t*.541);
      s.point(x,y,z,c,.863+.126*(1-u*u)+.043*Math.cos(u*69));
    },true);
  }
  const line=[];
  for(let j=0;j<=24;j++){
    const u=j/12-1,x=.184*u,y=.928+.011*u*u-.007*u+.005*Math.cos(2*pi*u);
    line.push([x,y,front(x,y)+.006+.036*(1-u*u),.001+.011*(1-u*u)]);
  }
  s.branch(line,'#562730',25,6);
  for(let j=0;j<8;j++){
    const x=j*.013-.094;
    s.stud(x,.899,front(x,.899)+.051,.004,.002,.002,'#eead99',6,4);
  }
  const nostrils=[[.023,1.077,.001],[.051,1.066,.006],[.079,1.072,.007],[.086,1.092,.001]];
  for(const side of [-1,1]){
    const curve=nostrils.map(([x,y,r])=>[side*x,y,front(side*x,y)+.004,r]);
    s.branch(curve,'#713e37',11,5);
  }
}

function markings(s,front,rnd){
  const chart=(x,y,h)=>[x,y,front(x,y)+h];
  const line=(path,tone=ink,h=.009)=>stroke(s,chart,path,tone,h,21,3,true);
  line([[-.074,1.537,.002],[-.141,1.579,.018],[-.252,1.605,.028],[-.318,1.59,.019],[-.383,1.541,.001]],umber);
  for(let i=0;i<34;i++){
    const t=i/34,x=-.079-.281*t,y=1.548+.054*Math.sin(t*pi);
    line([[x,y-.011,.0004],[x-.018,y+.005,.003],[x-.028,y+.015+rnd()*.013,.0005]],i%4?ash:ink,.012);
  }
  line([[-.09,1.437,.001],[-.157,1.489,.004],[-.265,1.501,.005],[-.371,1.466,.001]],'#8c5248');
  line([[.091,1.488,.003],[.192,1.538,.026],[.313,1.569,.027],[.413,1.54,.002]],cream);
  line([[.082,1.456,.002],[.164,1.544,.02],[.264,1.564,.018],[.343,1.606,.002]]);
  line([[.071,1.853,.002],[.037,1.756,.021],[.084,1.636,.014],[.062,1.514,.001]]);
  line([[.027,1.809,.005],[.108,1.827,.023],[.218,1.779,.031],[.271,1.694,.002]]);
  line([[.039,1.769,.003],[.12,1.728,.027],[.213,1.636,.002]]);
  line([[.102,1.722,.01],[.124,1.606,.012],[.144,1.564,.002]]);
  line([[.174,1.826,.004],[.269,1.737,.021],[.322,1.656,.023],[.408,1.595,.002]]);
  line([[.349,1.643,.006],[.404,1.555,.019],[.413,1.481,.014],[.361,1.446,.002]]);
  line([[.476,1.465,.004],[.439,1.39,.026],[.332,1.349,.02],[.217,1.341,.001]]);
  line([[.151,1.394,.005],[.119,1.371,.017],[.166,1.3,.015],[.186,1.224,.001]]);
  line([[.487,1.352,.004],[.439,1.31,.031],[.332,1.286,.016],[.271,1.218,.002]]);
  line([[.421,1.306,.009],[.378,1.239,.014],[.321,1.21,.002]]);
  line([[.49,1.223,.008],[.423,1.164,.022],[.346,1.143,.002]]);
  line([[.473,1.113,.004],[.414,1.057,.018],[.329,1.076,.001]]);
  for(let j=0;j<17;j++){
    const x=.167+.057*(j%4)+.016*rnd(),y=1.146-.042*Math.floor(j/4)+.019*rnd();
    const z=front(x,y);
    s.stud(x,y,z+.002,.0045,.005,.0044,ash,7,4);
    if(j%3===1)s.branch([[x,y,z,.0026],[x+.096,y+.014,z+.036,.0022],
      [x+.244,y+.044-.007*j,z+.048,.0016],[x+.409,y+.087-.011*j,z+.031,.00025]],cream,15,4);
  }
}

// Broad interleaved locks sweep from an off-centre part and reunite at
// the nape. Fine longitudinal ridges catch the rim light on the back too.
function hair(s,rnd){
  const dark=hue('#30212b'),mid=hue('#624039'),warm=hue('#966046'),shade=hue(0);
  s.stud(-.013,1.232,-.243,.544,.793,.293,'#3c2930',42,27);
  const count=compact?46:66;
  for(let j=0;j<count;j++){
    const u=j/(count-1),a=-2.159+4.069*u,c=Math.sin(a),d=Math.cos(a),part=-.112;
    const layer=rnd(),side=Math.sign(c),spread=.54+layer*.044;
    const edge=Math.abs(c),end=.102+.316*layer+.103*Math.sin(4*a+.162)+.075*Math.cos(8*a);
    const wave=.092*Math.sin(6*a+.073)+.032*Math.cos(13*a+.746);
    const paths=[
      v(part,1.892,-.065),v(.237*c-.071,2.028+.018*Math.cos(a*7),-.227*d+.032),
      v(.438*c-.026,1.904,-.413*d+.028),v(spread*c,1.574,-.506*d),
      v((spread+.052)*c+.047*d,1.163,-.534*d-.028),
      v((spread+.052*Math.sin(6*a))*c+wave*d,.816,-.511*d-.129-.058*Math.sin(3*a)),
      v((.503+.094*rnd())*c+.082*d,end+.182,-.495*d-.107-.117*wave),
      v((.394+.09*edge)*c+side*wave-.055*d,end,-.427*d-.163+.68*wave)
    ];
    const arc=new THREE.CatmullRomCurve3(paths),tangent=v(),wide=v(),normal=v(),point=v(),q=v();
    const out=v(c,.226,-d).normalize(),base=dark.clone().lerp(mid,.934*rnd());
    const n=compact?24:32,m=10,w=.053+.069*rnd();
    (s.locks??=[]).push({first:s.positions.length/3,steps:n,sides:m});
    s.rows(n,m,(t,f,r)=>{
      if(!f){
        arc.getPoint(t,point);
        arc.getTangent(t,tangent);
        wide.crossVectors(out,tangent).normalize();
        normal.crossVectors(tangent,wide);
      }
      const gain=(.018+Math.sin(t*pi)**.433)*(1-.722*smooth(t,.699,1));
      const x=Math.cos(r),y=Math.sin(r),gloss=.169*Math.cos(21*t+13*a)+.206*y+.079*Math.sin(3*r+tau*t);
      q.copy(point).addScaledVector(wide,w*x*gain).addScaledVector(normal,w*.563*y*gain);
      shade.copy(base).lerp(warm,Math.max(0,gloss)*(.294+.599*t));
      s.point(q.x,q.y,q.z,shade,.702+.351*gain+.17*y);
    });
  }
  // Loose strands curl across the lower waves. They start inside the
  // broad locks, opening out toward the tips instead of a straight cut.
  for(let j=0;j<(compact?48:74);j++){
    const a=-1.824+3.651*rnd(),c=Math.sin(a),d=Math.cos(a),r=.448+rnd()*.102;
    const span=.058+.092*rnd(),jitter=.139*Math.cos(4.57*a);
    lock(s,[r*c,1.513-.41*rnd(),-.393*d-.031],
      [.68*c+span*d,.698,-.692*d-.147],
      [.514*c-.067*d+jitter,.142+.316*rnd(),-.469*d-.153+.149*c],
      .026+.037*rnd(),[c,0,-d],j%4?'#694036':'#98654b',.471,12);
  }
  for(let i=0;i<63;i++){
    const t=i/63,span=.019*rnd();
    lock(s,[-.198+.41*t,1.901,.056],[-.266-.139*t,1.974-.194*t,.287],
      [-.434+.012*t,1.669-.339*t,.19+span],.013+.016*rnd(),[0,.126,1],
      i%4?'#533334':'#73493a',.51,10);
  }
  for(let i=0;i<51;i++){
    const y=1.664-i*.016,x=.458+.041*Math.sin(i*.06);
    lock(s,[x-.044,y,.113],[x+.03,y-.039,.184],[x+.067+.053*rnd(),y-.117-.081*rnd(),.121],
      .018+.042*rnd(),[.572,0,1],i%5?i%3?cream:'#bd8248':ink,.412,5);
  }
}

export function tigerMuse(b,part){
  const s=new Relief(),front=complexion(b),rnd=noise(6921);
  markings(s,front,rnd);
  lips(s,front);hair(s,rnd);finishLocks(s,b);
  const open=eyes(front,0),closed=eyes(front,1);
  const batch=part('muse-eyes',1,[0,0,0]);
  open.finish(batch);
  batch.closed=closed.positions;
}

export function rigMuse(mesh,batch){
  const g=mesh.geometry;
  g.morphAttributes.position=[new THREE.Float32BufferAttribute(batch.closed,3)];
  g.computeBoundingSphere();mesh.updateMorphTargets();
}
export function gazeMuse(mesh,t){
  const phase=(t+1.8)%5.981;
  mesh.morphTargetInfluences[0]=1-smooth(Math.abs(phase-3.61),.018,.156);
}
