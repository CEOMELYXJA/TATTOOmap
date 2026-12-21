import * as THREE from 'three';
import { Relief, pine, fullMoon } from './woodland-relief.js?v=2';

const zero=[0,0,0],ink='#22212a',felt='#38323a',hue=c=>new THREE.Color(c);

// Broken rock faces. Successive angular ridges carry a snow line instead
// of an even cap, and scree falls back behind the foothill spruces.
function ridge(s,x,z,rx,h,rz,seed,rnd){
  const shade=hue('#534e59'),sun=hue('#c0a992'),snow=hue('#f1e4ce'),c=snow.clone();
  const around=37,vertical=27;
  const ledge=Array.from({length:around},()=>.826+.342*rnd());
  const highest=.091+h;
  s.rows(vertical,around,(t,u,a)=>{
    const p=ledge[Math.round(u*around)],r=(1-t);
    const shoulder=1.202-.47*t+.113*Math.sin(19*t+2*a)+.09*Math.cos(31*t+a);
    const gully=.167*Math.sin(6*a+seed+1.41*t)+.101*Math.cos(9*a+1.1*t);
    const w=r*shoulder*(p+gully+.072*rnd());
    const dx=w*Math.cos(a),dz=-w*Math.sin(a);
    const e=t<=.061?0:(.031*rnd()+.051*Math.sin(11*a+6*t)+.038*Math.sin(8*a-t))*r;
    const y=highest-(h-.119)*(r-e);
    const edge=.201+.143*Math.sin(a*7-seed)+.123*Math.cos(5*a+seed);
    const frost=THREE.MathUtils.smoothstep(t+gully*.57+e,.514+edge*.406,.62+edge*.361);
    const shadow=Math.max(0,-.83*Math.sin(a*5+seed)+.149*Math.cos(a*14));
    c.copy(shade).lerp(sun,.18+.532*t).lerp(snow,frost);
    s.point(x+rx*(dx+.24*t**2+.053*r*Math.sin(17*t)),y,z+rz*(dz+.207*t),c,(.715+.322*rnd())*(1-.51*shadow));
  });
}

function cyclistsMoon(b,part){
  const s=new Relief(),cx=-.252,cy=2.916,z=-.721,r=.399;
  fullMoon(part('moonstone',0,zero,'skull'),cx,cy,z,r);
  const path=(points,w,color=ink)=>s.branch(points.map(([x,y])=>[cx+x,cy+y,z+r+.004,w]),color,points.length*2,6);
  for(const x of [-.157,.129]){
    s.hoop(cx+x,cy-.087,z+r,.097,.011,ink,26,6);
    for(let k=0;k<4;k++){
      const a=k*Math.PI/4,dx=Math.cos(a)*.092,dy=Math.sin(a)*.092;
      path([[x-dx,-.087-dy],[x+dx,-.087+dy]],.0025);
    }
  }
  // A tiny bicycle and rider inside the moon on the forearm.
  path([[-.157,-.087],[-.095,.021],[-.046,-.087],[-.157,-.087]],.011);
  path([[-.046,-.087],[.069,.021],[-.095,.021]],.011);
  path([[.129,-.087],[.072,.049],[.11,.089]],.01);
  path([[-.125,.038],[-.06,.037]],.014);
  path([[-.098,.049],[-.067,.108],[-.019,.144]],.046);
  s.stud(cx+.009,cy+.185,z+r,.047,.053,.042,ink);
  path([[-.044,.141],[.006,.076],[.09,.073]],.015);
  path([[-.083,.051],[.001,.008],[-.036,-.071],[.009,-.081]],.019);
  path([[-.089,.037],[-.107,-.043],[-.067,-.111]],.018);
  s.finish(b);
}

function family(s){
  const people=[[-.369,.421],[-.134,.664],[.079,.638],[.317,.381]];
  const floor=.163,z=.977;
  const hands=[[-.48,.288],[-.257,.387],[-.029,.431],[.214,.361],[.429,.262]];
  for(let i=0;i<people.length;i++){
    const [x,h]=people[i],k=h/.69,coat=i%2?ink:felt,y=floor+h;
    s.stud(x,y-.054*k,z,.061*k,.075*k,.061*k,coat,10,8);
    const shoulders=y-.184*k,hip=floor+h*.413;
    s.branch([[x,y-.097*k,z,.036*k],[x,shoulders,z,.084*k],
      [x,hip+.086*k,z,.082*k],[x,hip,z,.089*k]],coat,11,9);
    if(i===2)s.stud(x+.017,y-.115*k,z+.037,.053,.09,.052,ink);
    for(const side of [-1,1]){
      const x0=x+.041*k*side,ankle=x+.075*k*side;
      const splay=(i%2?1:-1)*side;
      s.branch([[x0,hip+.064*k,z,.043*k],[x0+.009*splay,hip-.041*k,z,.044*k],
        [x+.071*side*k,floor+.154*k,z-.011*splay,.038*k],[ankle,floor+.029*k,z+.062*splay,.03*k]],coat,10,7);
      s.stud(ankle,floor+.021*k,z-.018+.062*splay,.041*k,.027*k,.061*k,ink);
      const [hx,hy]=hands[side===1?i+1:i];
      s.branch([[x+.043*k*side,shoulders,z,.047*k],[x+.091*k*side,shoulders-.039*k,z,.033*k],
        [(hx+x+.089*k*side)*.5,(hy+shoulders)*.5,z+.016,.026*k],[hx,hy,z,.019*k]],coat,10,6);
      s.stud(hx,hy,z,.022*k,.029*k,.025*k,coat);
    }
  }
}

export function mountainPath(b,part){
  let state=291;
  const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  const rock=new Relief(),trees=new Relief(),road=new Relief();
  for(const m of [[-.51,-1.148,.607,2.018,.391,4],[.097,-1.346,.941,2.332,.467,6],
    [.586,-1.156,.642,1.803,.419,3],[.278,-.998,.71,1.752,.378,7]])ridge(rock,...m,rnd);
  const pathAt=t=>.268*Math.sin(t*9.114-.881);
  const rise=t=>.126+1.033*t*t+.112*THREE.MathUtils.smoothstep(t,.253,.467);
  const zAt=t=>1.217-1.966*t;
  const soil=hue('#534848'),dust=hue('#ae8468'),light=hue('#d6b582'),paint=soil.clone();
  for(const side of [-1,1]){
    rock.rows(26,12,(t,u)=>{
      const mid=pathAt(t),x=mid+side*((.733-.539*t)*(1-u)+1.238*u);
      paint.copy(soil).lerp(dust,.29*rnd()+.264*t);
      const y=rise(t)+u*.137*rnd();
      rock.point(x,y*(1-u**5),zAt(t),paint,.74+.235*rnd());
    },true);
    for(let i=0;i<27;i++){
      const t=(i+rnd())/27,x=pathAt(t)+side*(.786-.44*t+.209*rnd()),y=rise(t),z=zAt(t);
      rock.stone(x,y*.524,z,.115+.119*rnd(),y*.669+.076*rnd(),.08+.105*rnd(),i%3?'#776454':'#45433d',rnd);
    }
  }
  road.rows(48,26,(t,u)=>{
    const q=2*u-1,x=pathAt(t)+q*(.747-.521*t);
    paint.copy(dust).lerp(light,Math.max(0,.21+.44*Math.cos(q*3.8)+.33*t)).lerp(soil,.746*Math.abs(q)**4);
    const y=rise(t)+.008*rnd()-.007*Math.sin(q*7);
    road.point(x,y,zAt(t),paint,.8+.219*rnd());
  },true);
  for(let j=0;j<18;j++){
    const x=.116*j-.988;
    rock.stone(x,.067,1.199,.112,.091,.109,j%3?'#5f5049':'#75604d',rnd);
  }
  for(const tree of [[-1,.067,.629,2.234,.415],[-.743,.312,-.02,1.519,.302],
    [-.931,.329,-.577,1.667,.312],[1.044,.142,.282,1.678,.313],[.871,.472,-.11,1.567,.252],
    [.662,.593,-.407,.99,.216],[.501,.689,-.506,.794,.17]])pine(trees,...tree,rnd,2);
  for(let i=0;i<9;i++){
    const x=-.65+.151*i;
    pine(trees,x,1.21,-.723,.191+.249*rnd(),.096,rnd,1);
  }
  for(let j=0;j<39;j++){
    const t=rnd(),q=(rnd()-.5)*1.644,d=.014+.019*rnd();
    const x=pathAt(t)+q*(.709-.493*t);
    road.stone(x,rise(t)+.005,zAt(t),d,d*.381,d*.716,j%3?'#a67750':'#8d654f',rnd);
  }
  family(road);
  cyclistsMoon(b,part);
  rock.finish(part('riverbed',0,zero,'skull'));
  road.finish(part('trail',0,zero,'skull'));
  trees.finish(b);
}
