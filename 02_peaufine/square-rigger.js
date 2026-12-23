import { Relief } from './woodland-relief.js?v=2';
import { hue, line, tau, lerp } from './sculpting.js?v=1';

// The square-rigged vessel in the anglerfish piece has two masts and
// four courses on each. All surfaces share one waterline and deck curve.
const zero=[0,0,0],pitch='#25222b',wood='#695243',light='#ccb699',iron='#49444a';
const square=x=>x*x;
const breadth=t=>.346*(.63+.46*Math.sin(Math.PI*t**.88)-.604*t**4);
const sheer=t=>.556+.085*square(2*t-1)+.029*(1-t)**6;
function hull(t,h,side,lift=0){
  const x=-1.185+2.356*t+(1-h)**2*(.164-.412*t);
  const keel=.085+.053*square(2*t-1)+.14*t**6;
  const width=breadth(t)*(.053+.947*Math.sin(h*1.92)**.73)+lift;
  return [x,lerp(keel,sheer(t),h),side*width];
}

function rope(s,from,to,w,col=pitch,bow=0,n=6){
  const mid=from.map((x,i)=>(x+to[i])/2);
  mid[1]-=bow;
  s.branch([[...from,w],[...mid,w*.94],[...to,w]],col,bow?n:2,6);
}
function strakes(b){
  const c=hue(wood),edge=hue(pitch),oak=hue('#947760'),mid=hue('#5b5147');
  for(const side of [-1,1]){
    // Individual plank bevels follow the sheer all the way to the stem.
    b.rows(52,36,(t,h)=>{
      const j=Math.round(h*36),board=Math.floor(j/4);
      const r=j%4;
      const tone=r===0?edge:r===1?mid:board%3?c:oak;
      const tint=.86+.11*Math.sin(32*t+board*17)+.053*Math.cos(t*51+board);
      b.point(...hull(t,h,side,[0,.006,.008,.007][r]),tone,tint+(r===3?.16:0));
    },true);
    for(const [h,w,col] of [[.3,.011,iron],[.68,.014,pitch],[.74,.006,light],[.979,.021,wood],[1,.009,light]]){
      line(b,t=>[...hull(t,h,side,.015),w],col,43,7);
    }
    for(let j=0;j<10;j++){
      const t=.081+.089*j;
      const [x,y,z]=hull(t,.845,side,.012);
      b.stud(x,y,z,.043,.034,.012,pitch,11,6);
      b.hoop(x,y,z+side*.008,.035,.006,j%3?mid:oak,14,5);
      for(let k=0;k<3;k++){
        const pos=hull(t+.027*k,.59,side,.012);
        b.stud(...pos,.006,.006,.005,mid,6,4);
      }
    }
    // Open rail and belaying posts. A raised stern leaves the side visible.
    const rail=(t,r)=>{const p=hull(t,1,side);p[1]+=r*(.073+.054*(1-t)**6);return p;};
    line(b,t=>[...rail(t,1),.012],wood,44,7);
    line(b,t=>[...rail(t,.61),.005],light,42,5);
    for(let j=0;j<=26;j++){
      const t=j/26;
      rope(b,rail(t,0),rail(t,1),j%4?.006:.012,iron);
    }
  }
  for(const t of [0,1]){
    b.rows(19,14,(h,f)=>b.point(...hull(t,h,2*f-1),h<.55?c:mid,.69+.18*Math.sin(42*h)),true);
  }
  b.rows(44,32,(t,v)=>{
    const [x,y,z]=hull(t,1,2*v-1);
    b.point(x,y+.012*Math.sin(Math.PI*v),z,Math.round(v*32)%2?oak:c,.89+.13*Math.sin(t*42+v*7));
  },true);
  line(b,t=>[...hull(t,0,0),.026],iron,38,7);
  // Glazed stern gallery under a projecting cornice.
  for(let j=-2;j<=2;j++){
    const z=j*.068;
    for(const y of [.509,.583]){
      b.stud(-1.179,y,z,.017,.03,.028,pitch,9,6);
      b.stud(-1.191,y+.006,z,.007,.016,.017,'#ba9e7d',8,5);
    }
  }
  for(const y of [.466,.548,.629]){
    rope(b,[-1.188,y,-.194],[-1.188,y,.194],.009,light);
  }
  rope(b,[.79,.554,0],[1.59,.874,0],.026,wood);
  for(let i=0;i<7;i++){
    const t=.51+i*.064;
    b.stud(.79+.80*t,.554+.32*t,0,.012,.034,.034,i%2?iron:light,8,5);
  }
}

const masts=[
  {x:-.497,tip:2.471,rake:-.046,yaw:.421,levels:[[.789,1.243,1.081],[1.28,1.685,.921],[1.725,2.063,.713],[2.108,2.371,.525]]},
  {x:.467,tip:2.248,rake:-.012,yaw:.514,levels:[[.77,1.164,.973],[1.206,1.569,.812],[1.61,1.902,.619],[1.941,2.174,.433]]}
];
const shoulder=(m,y)=>m.x+(y-.57)*m.rake;
const spar=(m,y,d,z=0)=>[shoulder(m,y)+d*Math.cos(m.yaw),y,d*Math.sin(m.yaw)+z];

// U crosses a yard from port to starboard. V rises from the foot to
// the head. The seams are sampled from the exact same billowing surface.
function canvas(m,j,u,v,wind=0,lift=0){
  const [bottom,top,width]=m.levels[j],l=2*u-1;
  const full=Math.sin(Math.PI*u),h=Math.sin(v*Math.PI);
  const scoop=full*(1-v)*(.08-.012*j);
  const tilt=(m.x<0?.024:-.026)*l;
  const y=lerp(bottom,top,v)+scoop+tilt*(1-v);
  const warp=lerp(.555,.425,v)+.018*h;
  const along=width*l*warp;
  const fold=.012*Math.sin(13*Math.PI*u+.6*v+j)+.005*Math.sin(27*Math.PI*u+1.8*v);
  const pleat=fold*h*(.46+.54*Math.abs(l))+.006*Math.sin(16*u+2*v)*full*(1-v);
  const billow=width*(.089+.098*h+.044*wind*h)*full*(1-v*v)+pleat;
  const push=billow+.029+lift;
  return [shoulder(m,y)+along*Math.cos(m.yaw)-push*Math.sin(m.yaw),
    y,along*Math.sin(m.yaw)+push*Math.cos(m.yaw)];
}

export function sails(wind=0){
  const cloth=new Relief(),cream=hue('#ebddc8'),shade=hue('#b5a493');
  for(const m of masts)for(let j=0;j<4;j++){
    const at=(u,v,d)=>canvas(m,j,u,v,wind,d);
    cloth.rows(16,28,(v,u)=>{
      const seam=Math.round(28*u)%4===0;
      const shadeAtY=.76+.21*Math.sin(Math.PI*(v*.71+.12))-.137*Math.pow(v,9);
      const tone=shadeAtY+.035*Math.sin(53*u+3*v+j);
      cloth.point(...at(u,v),seam?shade:cream,tone);
    },true);
    for(let k=0;k<=7;k++){
      const w=k===0||k===7?.0056:.00175;
      line(cloth,t=>[...at(k/7,t,.001),w],w>.003?'#6e655d':'#c1ad96',12,5);
    }
    line(cloth,t=>[...at(t,0,.002),.0062],wood,26,6);
    line(cloth,t=>[...at(t,.716,.003),.0032],light,24,5);
    // Short reef ties darken the horizontal reinforced band.
    for(let k=0;k<8;k++){
      const u=(k+.5)/8;
      cloth.branch([[...at(u,.721,.006),.0042],[...at(u+.004,.683,.009),.0035],
        [...at(u+.014,.635,.012),.0007]],iron,3,4);
    }
  }
  return cloth;
}

function rig(s,m){
  const root=[m.x,.55,0],top=spar(m,m.tip,0);
  s.branch([[...root,.032],[...spar(m,1.458,0),.025],[...top,.012]],wood,12,9);
  for(let j=0;j<4;j++){
    const [bottom,y,width]=m.levels[j];
    const end=sign=>spar(m,y+.012,sign*width*.497,.022);
    rope(s,end(-1),end(1),.015-j*.0015,iron);
    for(const side of [-1,1]){
      const hook=canvas(m,j,side<0?0:1,0);
      const stop=j?spar(m,m.levels[j-1][1],side*m.levels[j-1][2]*.488,.02):
        [m.x+.413*side,.625,side*.241];
      rope(s,hook,stop,.005,wood,.014);
      rope(s,end(side),spar(m,Math.min(y+.242,m.tip),0),.004,iron,.013);
      s.stud(...end(side),.023,.018,.019,light,7,5);
    }
    s.stud(...spar(m,y,0),.052,.029,.052,wood,10,6);
  }
  // Nest, doubled shrouds and individual ratlines on both sides.
  const platform=m.levels[1][1]+.033;
  for(let i=0;i<4;i++){
    const y=platform+i*.012;
    s.stud(shoulder(m,y),y,0,.054+i*.017,.013,.054+i*.017,i%2?iron:wood,14,5);
  }
  for(const side of [-1,1]){
    const start=m.x-.165,t=(start+1.185)/2.356;
    const foot=k=>[start+k*.092,sheer(t)+.023,side*(breadth(t)-.017)];
    const shroud=(k,f)=>foot(k).map((v,i)=>lerp(v,spar(m,platform,0)[i],f));
    for(let i=0;i<4;i++){
      rope(s,foot(i),spar(m,platform,0),.0051,iron);
      s.stud(...foot(i),.016,.022,.014,light,7,5);
    }
    for(let j=1;j<=13;j++){
      const f=j*.065;
      rope(s,shroud(0,f),shroud(3,f),.0038,wood);
    }
  }
}

export function brig(b,part){
  const hullMesh=new Relief(),lines=new Relief();
  strakes(hullMesh);
  for(const m of masts)rig(lines,m);
  const [main,fore]=masts;
  for(const v of [1,.786]){
    const p=spar(main,v*main.tip,0),q=spar(fore,v*fore.tip,0);
    rope(lines,p,q,.006,iron,.069,15);
    rope(lines,q,[1.58,.873,0],.006,iron,.032,16);
    rope(lines,[-1.17,.736,-.11],p,.0056,iron,.025,16);
  }
  rope(lines,[1.18,.50,0],[1.552,.849,0],.009,wood,.035);
  hullMesh.finish(b);lines.finish(part('tarred-lines',0,zero,'rope'));
  sails().finish(part('reefed-sail',0,zero,'rope'));
}
