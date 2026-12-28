import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { skull } from './bone-study.js?v=2';
import { hue, lerp, line, tau } from './sculpting.js?v=1';

const ivory='#d9c8ae',bone='#bfae96',shadow='#837363',ink='#322e31',ochre='#ad8061';
const v=p=>new THREE.Vector3(...p);

function shaft(s,a,b,r,c,bow=0){
  // Rounded epiphyses and a slender shaft joining the two ends.
  const path=[];
  for(const [t,k] of [[0,.91],[.052,1.21],[.142,.837],[.494,.686],[.858,.793],[.954,1.19],[1,.826]]){
    const p=v(a).lerp(v(b),t);p.x+=Math.sin(t*Math.PI)*bow;
    path.push([p.x,p.y,p.z,r*k]);
  }
  s.branch(path,c,14,8);
  for(const p of [a,b])s.stud(...p,1.17*r,r,r,c,8,6);
}

function torso(s,tall){
  const depth=tall?-.126:.158,scale=tall?1:.817;
  const y0=tall?1.107:.853,y1=tall?2.25:1.948;
  const x0=tall?.161:-.142,x1=tall?.258:-.311;
  const point=(t,x,z)=>[lerp(x0,x1,t)+x*scale+.046*Math.sin(5.1*t),lerp(y0,y1,t),depth+z*scale];
  // Distinct cervical and thoracic vertebrae stay visible between the ribs.
  for(let i=0;i<19;i++){
    const t=i/18,[x,y,z]=point(t,0,-.138+.121*t*t);
    const r=scale*(.079-.031*t);
    s.stud(x,y,z,r,.039,r,shadow,9,5);
    s.stud(x,y+.014,z,r+.012,.028,r,bone,9,5);
    s.stud(x,y+.008,z-.077,.034,.024,.059,ivory,6,4);
  }
  for(let side of [-1,1]){
    for(let i=0;i<8;i++){
      const t=.173+.073*i;
      const w=.249+.076*Math.sin(i*.41)-.057*(i===7);
      const end=i<2?.746:.992;
      const path=Array.from({length:15},(_,k)=>{
        const u=k/14*end,a=Math.PI*u,x=side*(.033+w*Math.sin(a));
        const y=t+.116*Math.sin(a*.795)+.041*Math.cos(a*2.01)-.077*u;
        return [...point(y,x,.059-.214*Math.cos(a)),.016+.008*Math.sin(a)];
      });
      s.branch(path,i%2?bone:ivory,18,7);
    }
    s.branch([[...point(.68,side*.01,.237),.028],[...point(.726,side*.146,.201),.024],
      [...point(.753,side*.312,.045),.044],[...point(.73,side*.344,-.003),.031]],ivory,15,8);
    s.branch([[...point(.76,side*.336,.01),.057],[...point(.703,side*.269,-.079),.063],
      [...point(.506,side*.185,-.147),.027],[...point(.479,side*.131,-.133),.006]],shadow,14,7);
    // Pelvic crest folded into the stems.
    const c=hue(bone);
    s.rows(13,16,(t,u,a)=>{
      const x=side*(.031+.261*t+.071*Math.sin(t*Math.PI)*Math.cos(a));
      const y=-.102+.174*t+.084*Math.cos(a);
      const z=-.089+.229*t+.072*Math.sin(a);
      s.point(...point(y,x,z),c,.71+.23*t+.19*Math.cos(a));
    });
    s.branch([[...point(-.086,.267*side,.078),.043],[...point(-.18,.165*side,.151),.042],
      [...point(-.223,.077*side,.186),.029],[...point(-.19,0,.173),.03]],bone,14);
  }
  s.branch([[...point(.769,0,.247),.033],[...point(.606,0,.271),.054],
    [...point(.431,0,.284),.043],[...point(.284,0,.236),.014]],ivory,17,8);
}

function arm(s,shoulder,elbow,wrist,r,direction,spread){
  shaft(s,shoulder,elbow,r,ivory,-.034);
  s.stud(...shoulder,.054,.058,.062,bone);
  const vec=v(wrist).sub(v(elbow)),n=new THREE.Vector3(-vec.y,vec.x,0).normalize();
  for(let side of [-1,1]){
    const p=v(elbow).addScaledVector(n,side*.022).toArray();
    const q=v(wrist).addScaledVector(n,side*.015).toArray();
    shaft(s,p,q,r*.491,side>0?bone:ivory,.013*side);
  }
  const d=v(direction).normalize(),perp=new THREE.Vector3(-d.y,d.x,0).normalize();
  for(let j=-2;j<=2;j++){
    const p=v(wrist).addScaledVector(perp,j*.014),t=v(wrist).addScaledVector(d,.092-.01*Math.abs(j)).addScaledVector(perp,j*.031);
    s.branch([[...p.toArray(),.012],[...t.toArray(),.011]],bone,4,6);
    for(let k=0;k<3;k++){
      const length=[.058,.036,.026][k]*(1-.129*Math.abs(j));
      const u=t.clone().addScaledVector(d,length).addScaledVector(perp,spread*j*.007);
      u.z-=.009*k;
      s.branch([[...t.toArray(),.009],[...u.toArray(),.008]],ivory,3,6);
      s.stud(...t.toArray(),.012,.012,.013,bone,6,4);
      t.copy(u);
    }
  }
}

function stars(s,mono){
  for(const [x,y,r] of [[.187,3.332,.119],[.373,3.263,.081],[.011,3.206,.046]]){
    const c=hue(mono?'#e2d0b2':'#bca68a');
    s.rows(7,32,(t,u,a)=>{
      const w=(.157+.843*Math.abs(Math.cos(2*a))**14)*r*Math.sin(t*Math.PI);
      s.point(x+Math.cos(a)*w,y+Math.sin(a)*w*1.289,.19+.019*Math.cos(Math.PI*t),c);
    });
  }
  // Fine star dust curves around the two bright points as in the ink.
  for(let i=0;i<104;i++){
    const a=.35+i*2.551,r=.191+.144*Math.abs(Math.sin(17.41*i));
    const lit=i%7===0||i%5===0;
    const w=lit?.011:.007;
    s.stud(.244+Math.cos(a)*r,3.185+Math.sin(a)*r*.767,.113,w,w,w,lit?ivory:i%3?shadow:ink,5,3);
  }
}

export function embracingPair(b,mono=false){
  const s=new Relief();
  torso(s,true);torso(s,false);
  // One arm wraps the shoulder, one hand cups the cheek and the lower
  // forearms meet in front of both rib cages.
  arm(s,[.531,1.935,-.073],[.549,1.296,.063],[.189,1.04,.336],.045,[-1,-.134,.64],1);
  arm(s,[-.103,1.961,-.116],[-.597,1.855,-.064],[-.586,1.691,.251],.041,[.77,-.373,.4],.656);
  arm(s,[-.604,1.661,.267],[-.403,1.116,.443],[.039,.953,.535],.04,[.898,.26,.064],.41);
  arm(s,[-.051,1.641,.172],[.419,1.613,.297],[.415,2.312,.491],.036,[-.332,.944,.414],.376);
  if(mono){
    skull(s,[-.292,2.032,.323],.472,[.07,.468,.375],'small');
    skull(s,[.219,2.652,.142],.601,[.173,-.376,-.246],'star');
    // The tall upper figure leans into an oval of fine black leaves.
    // The second face and the crossed wrists sit in front of it.
    for(const sign of [-1,1]){
      const stem=t=>[sign*(.104+.606*Math.sin(Math.PI*t)**.655)+.106*t,
        .304+2.639*t,-.186-.244*Math.sin(Math.PI*t)];
      line(s,t=>[...stem(t),.006+.016*Math.sin(t*Math.PI)],'#5e5858',42,6);
      for(let j=0;j<8;j++){
        const k=.076+.098*j,x=sign*(j%2?.126:-.091);
        const c=hue(j%2?'#897969':'#605858');
        s.rows(10,4,(t,u)=>{
          const [a,b,d]=stem(k+.1*t);
          const w=.048*Math.sin(Math.PI*t)**.829;
          s.point(a+x*t+w*(2*u-1),b,d+w*(.73-Math.abs(2*u-1)),c,.572+.54*u);
        },true);
      }
    }
  }else{
    skull(s,[-.248,2.065,.226],.489,[.072,.262,-.447],'small');
    skull(s,[.161,2.647,.269],.532,[.072,-.342,.026],'lover');
  }
  stars(s,mono);
  s.finish(b);
}

function bloom(b,core,x,y,z,r,petals,color,tip,turn,pointed=false){
  const s=new Relief(),tissue=[],from=hue('#422532'),paint=hue(color),lip=hue(tip),c=paint.clone();
  for(let j=0;j<petals;j++){
    const a=j*tau/petals+turn,co=Math.cos(a),si=Math.sin(a);
    const length=r*(.951+.091*Math.sin(2.1*j+turn));
    const wide=length*(pointed?.33:.408);
    s.rows(17,12,(t,u)=>{
      const q=2*u-1,w=Math.sin(Math.PI*(pointed?t**.849:t**1.37))**(pointed?.841:.45);
      const dx=length*(.043+.956*t-.041*q*q*w);
      const dy=wide*q*w+.036*length*Math.sin(7*t+j);
      const h=.246*t*t+.139*w*q*q+.091*Math.cos(a)*t-.051*Math.abs(Math.sin(t*6.31+q))+.02*Math.cos(11*q);
      c.copy(from).lerp(paint,Math.min(1,2.29*t)).lerp(lip,.813*t**2+.122*q*q);
      s.point(x+co*dx-si*dy,y+si*dx+co*dy,z+length*h,c,.91+.13*t+.068*Math.cos(17*q));
      tissue.push(u,t,1);
    },true);
  }
  s.finish(b);
  const span=b.spans[b.spans.length-1];
  span.petal=new THREE.Float32BufferAttribute(tissue,3);
  span.turn=turn/tau;
  core.stud(x,y,z+.067*r,.219*r,.22*r,.173*r,'#4c3340',14,8);
  const count=pointed?38:17;
  for(let i=0;i<count;i++){
    const a=i*2.39,d=.199*r*Math.sqrt((i+.5)/count),w=(i%3?.036:.041)*r;
    const dx=d*Math.cos(a),dy=d*Math.sin(a),height=(.243-.079*d/r)*r;
    core.stud(x+dx,y+dy,z+height,w,w,w*.831,[ivory,ochre,'#9d7258'][i%3],6,4);
  }
}

// The monochrome sleeve keeps the two five-petal blossoms over the wrists.
export function sleeveFlowers(b){
  const stems=new Relief();
  const dark=hue('#302e35'),vein=hue('#8d8380'),c=dark.clone();
  for(const [x,y,angle,r] of [[-.37,.42,2.08,.67],[-.236,.394,2.62,.618],
    [.302,.521,.76,.605],[.375,.863,.974,.64],[.33,.786,.359,.478],
    [.031,.436,-.44,.626],[-.146,.448,1.304,.656],[-.346,.272,3.014,.381]]){
    const dir=Math.cos(angle),up=Math.sin(angle);
    const at=(t,q)=>{
      const w=Math.sin(t*Math.PI)**.788;
      const u=(.153*q+.068)*w;
      return [x+r*(dir*t-up*u),y+r*(up*t+dir*u),.483+.169*w-.092*q*q*w];
    };
    stems.rows(14,8,(t,u)=>{
      c.copy(dark).lerp(vein,.822*t+.166*u);
      stems.point(...at(t,2*u-1),c,.896+.315*Math.abs(u-.5));
    },true);
    line(stems,t=>[...at(t,0),.002+.007*(1-t)],bone,13,5);
    for(let j=0;j<4;j++)for(const side of [-1,1])
      line(stems,t=>[...at(.12+j*.14+.146*t,t*side),.002+.002*(1-t)],'#a5957f',5,4);
  }
  bloom(b,stems,-.349,.369,.741,.344,5,'#676168','#e0cdb8',.077,true);
  bloom(b,stems,.193,.627,.753,.461,5,'#7c6c70','#efe0c8',.635);
  bloom(b,stems,.576,1.011,.622,.178,5,'#544e54','#cabdac',.36,true);
  stems.finish(b);
}

export function memorialFlowers(b){
  const stems=new Relief();
  const green=hue('#496449'),dark=hue('#1f3937'),light=hue('#93ac68'),c=green.clone();
  // Narrow folded foliage runs along the edge of the forearm.
  const leaves=[[-.214,.303,-.769,.011,.166],[-.228,.253,-.515,.964,.103],
    [-.369,.448,-.87,1.139,.143],[-.63,.626,-.768,1.619,.114],
    [-.63,1.03,-.814,1.972,.105],[.124,.245,.659,.093,.098],[.283,.432,.794,.927,.127],
    [.479,.636,.725,1.423,.117],[.499,.551,.569,1.221,.096],[.002,.298,.163,.994,.099]];
  for(const [x,y,x1,y1,w] of leaves){
    const length=Math.hypot(x1-x,y1-y);
    const at=(t,q)=>{
      const fold=w*Math.sin(Math.PI*t)**.811;
      return [lerp(x,x1,t)+fold*q*(y1-y)/length+.052*Math.sin(t*3.17),
        lerp(y,y1,t)-fold*q*(x1-x)/length,.391+.073*t+.078*Math.sin(t*5)-.055*Math.abs(q)];
    };
    stems.rows(14,8,(t,u)=>{
      const q=u*2-1;
      c.copy(dark).lerp(green,.68+.248*q).lerp(light,.44*t);
      stems.point(...at(t,q),c,.896+.29*Math.abs(q));
    },true);
    const path=Array.from({length:11},(_,i)=>[...at(i/10,0),.008*(1-i/10)+.001]);
    stems.branch(path,'#a5ac69',12,5);
  }
  const blue=['#447d99','#9cd2d9'],pink=['#af2960','#f86e9e'],white=['#b09f84','#f8dfb5'];
  bloom(b,stems,-.144,.405,.757,.427,5,...pink,.32,true);
  bloom(b,stems,.385,.834,.552,.363,5,'#62408d','#c194cf',.45,true);
  bloom(b,stems,.307,.333,.686,.165,5,...blue,.81);
  bloom(b,stems,-.518,.196,.639,.176,5,...blue,.391);
  bloom(b,stems,-.585,1.023,.515,.245,5,...pink,.971,true);
  bloom(b,stems,-.666,1.464,.516,.159,5,...blue,.264);
  for(const [x,y] of [[.221,.612],[-.632,.671],[-.568,1.267],[.44,.486],[-.295,.737]])
    bloom(b,stems,x,y,.627,.079,5,...white,.146);
  stems.finish(b);
}
