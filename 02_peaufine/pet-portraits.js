import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { addOrganicLimb } from './animal-detail.js?v=organic-14';
import { rigFlex, flex } from './relief-motion.js?v=1';
import { pi, tau, hue, v, smooth, noise, lock, stroke, scaleShape, finishLocks } from './pet-relief.js?v=1';

const compact=globalThis.matchMedia?.('(pointer: coarse)').matches;
const black='#19151d',charcoal='#352629',ivory='#fff5da',both=[-1,1];
const portraits={
  'wix-upload-2026-064':{cub:true,r:.622,h:1.793,ochre:'#db903f',gold:'#ffbc6e',dark:'#45271e',milk:'#fff0cf',eye:'#d88921',nose:'#985856'},
  'wix-upload-2026-070':{r:.536,h:1.969,ochre:'#bb6123',gold:'#f7a557',dark:'#251a20',milk:'#ffeac7',eye:'#76c48c',nose:'#955150'},
  'wix-upload-2025-040':{print:true,r:.58,h:1.937,ochre:'#b1a9a6',gold:'#f6f2e6',dark:'#100f17',milk:'#fffdf4',eye:'#aebcca',nose:'#493f45'},
  'wix-upload-2026-069':{dog:true,r:.518,h:1.962,ochre:'#b29b85',gold:'#eedfc5',dark:'#534440',milk:'#fff3d6',eye:'#a76837',nose:'#3f3030'}
};

export function portraitAnimal(id,code){
  const plan=portraits[id];
  return !!plan&&code===(plan.dog?'dog':'tiger');
}

// Local face coordinates use the nose as +X. Share one continuous dome
// between the coat, the ink marks, the eyelids and the temporal tufts.
function skull(p,y,z){
  const hollow=Math.exp(-((Math.abs(z)-.419)**2/.035+(y-.094)**2/.032));
  return Math.sqrt(Math.max(.0002,1-z*z-(y/.934)**2))-(p.cub?.058:.073)*hollow;
}

function cranium(s,p){
  const light=hue(p.gold),base=hue(p.ochre),milk=hue(p.milk),tone=hue(0);
  s.rows(compact?34:46,compact?58:84,(t,u,a)=>{
    const r=Math.sin(t*pi),y=-.934*Math.cos(t*pi),z=-r*Math.sin(a);
    let x=r*Math.cos(a);
    if(x>.12)x=skull(p,y,z);
    const cheeks=smooth(x,-.35,.55)*(1-smooth(y,-.343,.112));
    const ridge=smooth(x,-.1,.82)*(.31+.46*(1-smooth(Math.abs(z),.08,.635)));
    tone.copy(base).lerp(light,ridge).lerp(milk,cheeks);
    s.point(x,y,z,tone,.86+.14*y+.046*Math.cos(a*11+2*y)+.04*Math.sin(a*19-15*y));
  });
}

// Glazed almond-shaped corneas. The pupil, limbal ring, radial iris and
// two reflections lie on the same arc and close together under the lid.
function gaze(p,shut=0){
  const s=new Relief(),dog=p.dog,cub=p.cub;
  const half=cub?.206:dog?.177:p.print?.229:.215,top=cub?.163:dog?.129:p.print?.098:.117,bot=cub?.148:dog?.112:.104;
  const tilt=cub?.023:dog?-.006:p.print?.072:.048,mid=dog?.128:cub?.083:.109;
  const iris=hue(p.eye),pupil=hue('#0c0b13'),umber=hue(p.dark),tint=hue(0);
  for(const side of both){
    function lens(w,q,bias=0){
      const b=Math.sqrt(Math.max(0,1-w*w));
      const z=.411+w*half;
      const y=mid+w*tilt+(q<0?bot:top)*q*b*(1-.986*shut)-.048*shut*b;
      const relief=.047+.076*b*Math.sqrt(Math.max(0,1-q*q))*(1-.97*shut);
      return [skull(p,y,z)+relief+bias,y,z*side];
    }
    s.rows(compact?20:26,compact?36:48,(t,u)=>{
      const w=(1-2*u)*side,q=t*2-1;
      const [x,y,z]=lens(w,q);
      const dx=half*w+.024,dy=.5*(top+bot)*q*Math.sqrt(Math.max(0,1-w*w))+tilt*w+.014;
      const d=Math.hypot(dx,dy)/(cub?.171:dog?.144:.127),a=Math.atan2(dy,dx);
      const streak=.91+.13*Math.cos(23*a+2*d)+.078*Math.cos(43*a-d*3);
      tint.copy(iris).multiplyScalar(streak*(1.21-.69*q));
      tint.lerp(umber,smooth(d,.814,1)).lerp(pupil,smooth(d,1,1.18));
      tint.lerp(pupil,1-smooth(d,cub||dog?.598:.488,cub||dog?.68:.586));
      tint.lerp(pupil,smooth(Math.abs(q),.862,1));
      s.point(x,y,z,tint);
    },true);
    for(const upper of both){
      const path=[];
      for(let j=0;j<=14;j++){
        const w=j/7-1;
        path.push([...lens(w,upper,.004),(.005+(upper===1?.023:.012)*Math.sin(j*pi/14)**.56)*(1+.28*w)]);
      }
      s.branch(path,black,18,5);
    }
    for(const [w,q,r] of [[-.142+.166*side,.342,.035],[-.248-.191*side,-.254,.014]]){
      const c=lens(w,q,.005);
      s.stud(...c,r*(1-.97*shut),r*(1-.98*shut),r,'#fffdf2',9,6);
    }
  }
  return scaleShape(s,p.r);
}

function tigerEars(s,p,rnd){
  const base=hue(p.ochre),ink=hue(p.dark),shell=hue(p.milk),inside=hue(p.print?'#72676a':'#b57966'),tone=hue(0);
  for(const side of both){
    // The upper pinna rolls backwards. A band of pale fur stands in
    // front of its dark rim and leaves the concha in shadow.
    const tilt=p.cub?.119:.017;
    s.rows(16,32,(t,u,a)=>{
      const r=Math.sin(t*pi),d=-Math.cos(t*pi),y=.625+tilt+d*.349+r*.076*Math.sin(a);
      const z=.723+r*.371*Math.sin(a)+.104*d;
      const f=r*Math.cos(a),dish=smooth(f,.42,.95)*smooth(d,-.94,-.31);
      const x=-.146+.301*f-.055*d-.133*dish;
      tone.copy(base).lerp(ink,smooth(d,-.71,.42)*.992).lerp(shell,.76*smooth(f,.471,.632)).lerp(inside,dish).lerp(ink,dish*(1-smooth(d,-.57,.08)));
      s.point(x,y,z*side,tone,.89+.095*d);
    },false);
    if(side===1)reverseSection(s,16*32*6);
    for(let i=0;i<19;i++){
      const k=i/18,r=.518+k*.337,h=.685+tilt+.112*Math.sin(pi*k);
      lock(s,[-.052,h-.083,side*r],[.052,h+.021,side*(r+.051)],[.028,h+.028+.103*rnd(),side*(r+.104)],.013+.013*rnd(),[1,0,0],i%3?p.milk:p.gold,.27,4);
    }
  }
}
function reverseSection(s,count){
  const ix=s.indices;
  for(let j=ix.length-count;j<ix.length;j+=3)[ix[j],ix[j+1]]=[ix[j+1],ix[j]];
}

function faceInk(s,p){
  for(const side of both){
    const chart=(z,y,h)=>[skull(p,y,z)+h,y,z*side];
    const draw=(pts,tint=p.dark,h=.017)=>stroke(s,chart,pts,tint,h,16,3,side<0);
    const fat=p.print?1.417:p.cub?.687:1;
    const mark=(path,w=1)=>draw(path.map(([z,y,r])=>{
      const sway=side*.014*Math.sin(y*12+z*8);
      return [z+(z>.1?sway:0),y-(p.cub&&y>.26?.037:0),r*fat*w];
    }),p.dark,.027);
    // Pale spectacles, then the dark outer corner, nasolacrimal line,
    // forehead chevrons, temple sweeps and split edges of the ruff.
    draw([[.119,.185,.012],[.251,.316,.097],[.474,.372,.112],[.688,.279,.024]],p.milk,.014);
    draw([[.195,.075,.01],[.382,-.046,.094],[.599,.011,.099],[.766,.176,.017]],p.milk,.013);
    mark([[.218,.049,.005],[.234,-.018,.026],[.335,-.155,.036],[.392,-.273,.002]]);
    mark([[.514,.175,.008],[.604,.213,.044],[.723,.287,.032],[.788,.402,.002]]);
    mark([[.521,.073,.006],[.672,.122,.04],[.765,.248,.003]],.77);
    if(!p.cub)mark([[.004,.863,.005],[.044,.684,.027],[.065,.509,.031],[.021,.368,.002]]);
    if(!p.cub)mark([[.006,.737,.009],[.139,.787,.035],[.293,.737,.037],[.421,.647,.003]]);
    mark([[.021,.642,.004],[.154,.621,.049],[.314,.542,.038],[.467,.456,.002]]);
    if(!p.cub)mark([[.061,.552,.002],[.102,.419,.024],[.205,.317,.021],[.241,.208,.002]],.92);
    mark([[.147,.405,.005],[.241,.446,.02],[.329,.426,.001]],.81);
    mark([[.248,.844,.004],[.4,.757,.034],[.545,.632,.055],[.676,.428,.004]]);
    mark([[.654,.605,.003],[.79,.437,.054],[.862,.218,.047],[.783,.012,.003]]);
    mark([[.93,.186,.003],[.804,.005,.046],[.627,-.104,.039],[.525,-.105,.003]]);
    mark([[.95,-.069,.004],[.844,-.188,.038],[.665,-.218,.022],[.546,-.182,.002]]);
    mark([[.904,-.26,.006],[.78,-.353,.043],[.649,-.36,.002]]);
    if(!p.cub){
      mark([[.745,.514,.002],[.748,.426,.017],[.648,.357,.003]]);
      mark([[.473,.691,.006],[.591,.506,.021],[.592,.414,.002]]);
      mark([[.334,.729,.002],[.297,.686,.014],[.226,.671,.003]]);
      mark([[.882,.306,.002],[.893,.213,.016],[.847,.122,.004]]);
      mark([[.12,.65,.003],[.21,.687,.016],[.309,.656,.002]]);
      mark([[.474,-.157,.003],[.63,-.223,.017],[.736,-.215,.003]]);
    }
    if(p.cub){
      mark([[.041,.798,.002],[.113,.77,.022],[.233,.732,.027],[.294,.66,.004]]);
      mark([[.051,.613,.004],[.014,.531,.031],[.036,.456,.004]]);
      mark([[.308,.713,.003],[.402,.642,.027],[.426,.58,.003]]);
    }
    if(p.print){
      mark([[.763,-.438,.005],[.674,-.51,.05],[.524,-.659,.009]],1.21);
      mark([[.347,.822,.003],[.472,.69,.024],[.549,.646,.003]]);
      mark([[.283,.424,.009],[.358,.397,.026],[.401,.312,.008],[.43,.29,.001]]);
      mark([[.141,.578,.019],[.179,.5,.036],[.268,.389,.002]]);
      mark([[.834,.362,.007],[.866,.174,.056],[.764,-.038,.026],[.671,-.143,.002]]);
      mark([[.951,.134,.002],[.918,-.188,.027],[.831,-.429,.006]]);
    }
  }
}

// Short white undercoat, dark guard hairs and soft, staggered edges. The
// longest hairs turn down by the jaw instead of radiating like a sphere.
function whiskers(s,p,rnd){
  for(const side of both){
    for(let i=0;i<(compact?53:81);i++){
      const h=rnd(),t=-.77+1.11*h,spread=.901+.112*rnd();
      const z=Math.cos(t)*spread,y=.862*Math.sin(t);
      const x=.132+.466*rnd(),k=Math.sqrt(Math.max(.16,1-.89*x*x)),y0=y*k,z0=z*k;
      const width=.039+.05*rnd(),l=(.128+.162*rnd())*(p.cub?.66:p.print?1.27:1);
      const dark=p.print?(i%3===1||t<-.457):t>.118||i%13===1;
      const tint=dark?(p.print||i%3===0?p.dark:p.ochre):i%4?p.milk:p.gold;
      lock(s,[x,y0+.058,side*z0*.911],[x+.032,y0-.051,side*(z0+.084)],
        [x-.082,y0-l,side*(z0+.184+.068*rnd()+t*.08)],width,[.835,0,side*.485],tint,.485,5);
    }
    for(let i=0;i<14;i++){
      const a=i/13,y=.024-.251*a,z=.705+.051*rnd();
      lock(s,[.56,y,side*z],[.716,y-.045,side*(z+.035)],
        [.652,y-.138,side*(z+.159+.063*rnd())],.032,[1,0,side*.32],i%6?p.milk:p.dark,.34,4);
    }
    for(let i=0;i<4;i++){
      const f=i/3;
      s.branch([[.701,.317+.026*f,side*(.45+.085*f),.0044],[.884,.434+.038*f,side*(.519+.108*f),.0033],
        [.914,.566-.103*f,side*(.544+.186*f),.0004]],i%2?p.milk:p.dark,8,4);
    }
  }
}

// Encapsulate the wet nose in its own material. Recessed nostrils and
// the philtrum remain readable on both the ivory dog and the ink portrait.
function truffle(s,p,x,y,size){
  const shade=hue(p.nose),coal=hue(black),tone=hue(0);
  s.rows(14,28,(t,u,a)=>{
    const r=Math.sin(t*pi),d=-Math.cos(t*pi),z=r*Math.sin(a)*(.93+.412*d),q=r*Math.cos(a);
    tone.copy(coal).lerp(shade,.27+.72*smooth(d,-.623,.617));
    s.point(x+size*(.6*q-.22*d),y+size*(.55*d+.107*Math.abs(z)),size*z,tone,.91+.17*d);
  });
  reverseSection(s,14*28*6);
  for(const side of both){
    s.stud(x+size*.477,y+size*.033,size*.568*side,.146*size,.227*size,.264*size,'#0b090e',12,8);
    s.branch([[.582,.09,.355,.023],[.601,.252,.564,.073],[.479,.257,.798,.056],[.354,.093,.891,.009]].map(([a,b,c,r])=>[x+size*a,y+size*b,side*size*c,size*r]),p.dog?'#65595a':p.print?'#897d78':'#c98177',9,5);
  }
  s.branch([[x+.543*size,y+.216*size,0,.004],[x+.616*size,y-.06*size,0,.008],[x+.371*size,y-.466*size,0,.011]],charcoal,7,5);
}

function muzzle(s,nose,p,rnd){
  const shift=p.cub?-.065:p.print?.025:0;
  s.stud(.823,-.117,0,.32,.414,.25,p.gold,29,19);
  s.stud(.951+shift,-.582,0,.315,.198,.407,p.milk,27,13);
  s.stud(.99+shift,-.507,0,.288,.107,.419,black,28,11);
  for(const side of both){
    const x0=.969+shift;
    s.stud(x0,-.344,.229*side,.354,.261,.346,p.milk,28,17);
    for(let j=0;j<3;j++){
      for(let i=0;i<5-j;i++){
        const y=-.313-.067*j+.02*i,z=.22+.062*i+.023*j;
        const x=x0+.354*Math.sqrt(1-((y+.344)/.261)**2-((z-.229)/.346)**2);
        s.stud(x,y,z*side,.01,.013,.015,p.dark,6,4);
        if(i<2)continue;
        const f=j*.36+(i-1)*.106,q=rnd();
        s.branch([[x,y,z*side,.006],[x+.111,y+.074-.061*f,(z+.255)*side,.0049],
          [x+.164,y+.168-.275*f,(.884+.051*q)*side,.0034],
          [x+.123-.143*f,y+.209-.532*f,(1.174+.213*q)*side,.00045]],(p.print&&i%2)?black:ivory,12,4);
      }
    }
    s.branch([[1.263+shift,-.493,0,.014],[1.242+shift,-.567,side*.123,.016],
      [1.2+shift,-.57,side*.283,.014],[1.167+shift,-.518,side*.449,.003]],p.dark,12,5);
    for(let i=0;i<15;i++){
      const t=i/15,z=.313*t;
      lock(s,[1.067+shift,-.643,z*side],[1.126+shift,-.754,side*z],
        [1.053+shift,-.844+.077*t-.054*rnd(),side*(z+.04)],.042,[1,0,0],i%6||!p.print?p.milk:p.dark,.43,4);
    }
  }
  s.branch([[1.27+shift,-.285,0,.018],[1.244+shift,-.442,0,.015],[1.267+shift,-.494,0,.014]],black,9,6);
  truffle(nose,p,1.234+shift,-.222,p.cub?.205:.235);
}

function dogMuzzle(s,nose,p,rnd){
  s.stud(1.068,-.577,0,.512,.298,.422,p.dark,30,17);
  s.stud(1.249,-.517,0,.379,.187,.418,'#26191e',30,16);
  s.stud(1.491,-.621,0,.196,.079,.246,'#a55761',24,10);
  s.branch([[1.685,-.614,0,.004],[1.659,-.58,0,.009],[1.566,-.546,0,.001]],'#763842',8,5);
  s.stud(1.006,-.16,0,.528,.341,.332,p.gold,31,19);
  for(const side of both){
    s.stud(1.147,-.294,.228*side,.409,.244,.288,p.milk,26,14);
    s.branch([[1.519,-.441,.112*side,.016],[1.478,-.486,.26*side,.023],[1.302,-.456,.412*side,.019],
        [1.012,-.361,.47*side,.004]],'#211820',14,6);
    for(let i=0;i<33;i++){
      const a=rnd(),w=.15+.264*a,x=1.411-.199*a+.073*rnd(),y=-.156-.187*rnd();
      lock(s,[x,y,side*w],[x+.089-.041*a,y-.135,side*(w+.098)],
        [x+.01-.202*a,y-.256-.117*rnd(),side*(w+.187)],.035+.042*rnd(),
        [.86,0,side*.54],i%4?p.milk:p.ochre,.322,5);
    }
    for(let i=0;i<18;i++){
      const t=i/18,z=.364*t;
      lock(s,[1.318,-.713,side*z],[1.442,-.787,side*(z+.017)],
        [1.323,-.948+.104*t-.118*rnd(),side*(z+.063)],.04+.024*rnd(),[1,0,0],i%3?p.milk:p.ochre,.41,5);
    }
  }
  truffle(nose,p,1.498,-.138,.288);
}

function silkyHead(s,p,rnd){
  for(let j=0;j<34;j++){
    const z=rnd()*.385-.192,y=.679+rnd()*.208,x=skull(p,y,z);
    const curl=rnd()*.179;
    lock(s,[x-.086,y,z],[x+.207,y+.063,z+.079],
      [.931,y-.211-.171*rnd(),z+.161-curl],.044+.053*rnd(),[1,.212,0],j%3?p.gold:p.milk,.441,5);
  }
  for(const side of both){
    // Floppy ears: dark lining, broad washed highlights and silver tips.
    s.stud(-.11,-.049,.879*side,.434,.802,.331,'#77645a',21,17);
    for(let i=0;i<(compact?52:74);i++){
      const a=tau*rnd(),y=.307+.417*rnd(),z=.812+.311*Math.sin(a);
      const x=-.088+.398*Math.cos(a),l=.921+.62*rnd()+.087*Math.sin(a);
      const tint=[p.dark,'#9e8776','#d0bca7','#dac9b5','#af9581','#ccb5a0'][i%6];
      lock(s,[x*.69,y,side*z*.87],[x+.19,y-.373,side*(z+.266)],
        [x-.03-.211*rnd(),y-l,side*(z+.142*rnd())],.091+.062*rnd(),[Math.cos(a),0,side*Math.sin(a)],tint,.46,7);
    }
    for(let i=0;i<(compact?67:106);i++){
      const t=i/(compact?67:106),y=.835-1.108*t,z=.424+.409*Math.sin(pi*t*.77);
      const x=skull(p,y,z*.832),l=.187+.34*rnd()+.291*t;
      lock(s,[x-.12,y,side*z*.762],[x+.056,y-.124,side*(z+.044)],
        [x-.147*rnd(),y-l,side*(z+.182+.088*rnd())],.05+.054*rnd(),[1,0,side*.419],i%5===0?p.ochre:i%2?p.gold:p.milk,.35,5);
    }
    for(let i=0;i<37;i++){
      const t=i/37,z=-.041+t*.406,y=.902-.182*t-.112*rnd();
      const x=skull(p,y,z);
      lock(s,[x-.056,y,side*z],[x+.333,y+.023,side*(z+.17)],
        [x+.348,y-.236-.231*rnd(),side*(z+.294+.14*rnd())],.067+.039*rnd(),[1,.32,0],
        i%6===0?p.ochre:i%4?p.gold:p.milk,.55,6);
    }
    for(let i=0;i<23;i++){
      const t=i/23,z=.041+t*.414,y=.457+.051*Math.sin(pi*t)+.098*rnd();
      const x=skull(p,y,z);
      lock(s,[x-.037,y,side*z],[x+.151,y-.002,side*(z+.091)],
        [x+.092,y-.151-.156*rnd(),side*(z+.192)],.045,[1,.202,0],i%4?p.milk:p.ochre,.48,5);
    }
  }
}

function trunk(s,p,rnd){
  // From rump to throat. The second profile controls width and depth
  // separately, including the tuck ahead of the hind legs.
  const spine=new THREE.CatmullRomCurve3([
    v(-1.142,1.43,0),v(-1.055,1.409,0),v(-.731,1.391,0),v(-.271,1.42,0),
    v(.255,1.375,0),v(.617,1.41,0),v(.82,1.483,0),v(.949,1.583,0),v(.979,1.635,0)
  ],false,'catmullrom');
  const shape=new THREE.CatmullRomCurve3([
    v(.006,.005,0),v(.267,.323,0),v(.457,.504,0),v(.402,.416,0),
    v(.435,.516,0),v(.479,.552,0),v(.38,.428,0),v(.212,.271,0),v(.004,.005,0)
  ],false,'catmullrom');
  const a=v(),b=v(),tone=hue(0),light=hue(p.milk),shade=hue(p.ochre);
  function point(t,angle,h){
    spine.getPoint(t,a);shape.getPoint(t,b);
    return [a.x,a.y+Math.cos(angle)*(b.y+h),Math.sin(angle)*(b.x+h)];
  }
  s.rows(51,42,(t,u,r)=>{
    const [x,y,z]=point(t,r,0);
    tone.copy(shade).lerp(light,.91*(1-smooth(y,1.073,1.388)));
    s.point(x,y,z,tone,.901+.139*Math.cos(r)+.081*Math.sin(33*t-2*y));
  });
  s.stud(.681,1.743,0,.414,.513,.414,p.ochre,26,16);
  for(const side of both){
    if(!p.dog){
      const skin=(x,r,h)=>point(r,x*side,h);
      for(let i=0;i<10;i++){
        const k=.071+.071*i+.0035*side;
        const long=i%3!==1,bend=.027*Math.cos(i*1.13),w=(i%2?.017:.024)*(p.print?1.186:1);
        const end=(long?2.184:1.218)+.413*rnd();
        stroke(s,skin,[[-.085,k,w*.889],[.42,k+.019,w],[.892,k+bend,w*.87],
          [.631*end+.323,k-.043+bend,w*.75],[end,k-.014+bend,.0003]],p.dark,.006,21,3,side>0);
        if(long)stroke(s,skin,[[.992,k+bend-.008,.003],[1.284,k+bend+.014,.007],[1.62,k+bend+.006,.0003]],p.dark,.008,10,2,side>0);
      }
    }else{
      for(let i=0;i<(compact?124:191);i++){
        const t=.119+.641*rnd(),angle=side*(.119+2.024*rnd()),l=.119+.184*rnd();
        const [x,y,z]=point(t,angle,-.017);
        lock(s,[x,y,z],[x-.137,y+.024,side*(Math.abs(z)+.066)],
          [x-.171-.17*rnd(),y-l,side*(Math.abs(z)+.004)],.055+.045*rnd(),[0,Math.cos(angle),Math.sin(angle)],
          [p.gold,p.ochre,'#cebaa1','#c5b19c','#e2ceb6'][i%5],.431,5);
      }
    }
    if(!p.dog){
      for(let i=0;i<63;i++){
        const a=rnd()*1.535+.114,b=rnd()*1.49-.862;
        const x=.681+.414*Math.cos(b)*Math.cos(a+1.12),z=.414*Math.cos(b)*Math.sin(a+1.12),y=1.731+.507*Math.sin(b);
        lock(s,[x+.022,y,.91*z*side],[x-.066,y+.028,side*(z+.078)],
          [x-.125-rnd()*.167,y-.061-.148*rnd(),side*(z+.084)],.045+.066*rnd(),
          [-.42,.142,.72*side],Math.sin(37*x-14*y)>.37?p.dark:p.ochre,.45,5);
      }
    }
    for(let i=0;i<51;i++){
      const t=rnd(),z=t*.39,y=1.631-.285*rnd(),x=.618+Math.sqrt(.187-z*z);
      lock(s,[x-.146,y,z*side],[x+.064,y-.071,(z+.018)*side],[x+.008-.136*rnd(),y-(p.dog?.213:.112)-.204*rnd(),(z+.056)*side],
        .038+.039*rnd(),[1,0,z*side],i%4?p.milk:p.gold,.331,5);
    }
  }
}

function paw(limb,p,back,side,rnd){
  const f=p.cub?1.14:p.dog?.933:1.024;
  addOrganicLimb(back,p.ochre,limb,{footColor:p.milk,widthScale:f});
  const tone=hue(0),ink=hue(p.dark);
  for(let i=0;i<limb.positions.length;i+=3){
    const x=limb.positions[i],y=limb.positions[i+1],z=limb.positions[i+2]*side;
    tone.fromArray(limb.colors,i);
    if(!p.dog){
      const curl=19.06*y+12*x+3.29*Math.sin(7*z)+.16*side;
      const band=smooth(Math.cos(curl),.22,.989)*smooth(y,-.836,-.549)*smooth(z,-.095,.054);
      tone.lerp(ink,.948*band);
    }
    tone.multiplyScalar(.934+.069*Math.cos(3.13*x+5.024*y)).toArray(limb.colors,i);
  }
  const s=new Relief();
  for(let i=0;i<4;i++){
    const z=(i-1.5)*.076*f,x=(.241-Math.abs(z)*.291)*f;
    s.stud(x,-1.006,z,.096*f,.081,.053*f,p.milk,11,8);
    s.stud(x+.015,-1.071,z,.049*f,.02,.032*f,p.dark,8,5);
    if(p.dog)s.branch([[x+.077,-1.016,z,.016],[x+.104,-1.031,z,.012],[x+.112,-1.064,z,.001]],p.dark,5,5);
    if(i<3)s.branch([[x+.081,-1.045,z+.039*f,.002],[x+.074,-.987,z+.039*f,.006],
      [x+.013,-.943,z+.039*f,.001]],p.print?black:'#85654e',7,4);
  }
  if(p.dog)for(let i=0;i<32;i++){
    const a=tau*rnd(),y=-.25-.505*rnd(),x=back?-.132:0;
    lock(s,[x+.106*Math.cos(a),y,.109*Math.sin(a)],[x+.209*Math.cos(a),y-.081,.208*Math.sin(a)],
      [x-.058+.163*Math.cos(a),y-.137-.139*rnd(),.167*Math.sin(a)],.047,[Math.cos(a),0,Math.sin(a)],i%4?p.gold:p.ochre,.43,4);
  }
  finishLocks(s,limb);
}

function tail(p,turn){
  const s=new Relief(),rnd=noise(813),dog=p.dog,cub=p.cub;
  const path=dog?[[0,0,0,.119],[-.284,.105,0,.109],[-.482,.35,turn*.197,.109],[-.666,.632,turn*.407,.074],[-.94,.686,turn*.55,.007]]:
    [[0,0,0,.103],[-.348,-.059,.016,.089],[-.564,-.356,.076+turn*.138,.078],
      [-.724,-.665,.203+turn*.327,.072],[-.928,-.557,.294+turn*.456,.069],
      [-.968,-.282+.086*turn,.231+turn*.591,.061],[-.89,-.208+.081*turn,.172+turn*.604,.004]];
  if(cub)for(const c of path){c[0]*=.802;c[1]*=.838;}
  s.branch(path,p.ochre,88,13);
  if(dog){
    for(let i=0;i<48;i++){
      const t=rnd(),x=-.238-.511*t,y=.108+.564*t,z=turn*.451*t,a=tau*rnd();
      lock(s,[x,y,z],[x-.126,y+.137*Math.cos(a),z+.21*Math.sin(a)],
        [x-.253,y-.175+.059*Math.cos(a),z+.136*Math.sin(a)],.07,[0,Math.cos(a),Math.sin(a)],i%3?p.milk:p.ochre,.51,5);
    }
  }else{
    const light=hue(p.gold),base=hue(p.ochre),dark=hue(p.dark),c=hue(0);
    for(let i=0;i<s.colors.length;i+=3){
      const t=Math.floor(i/39)/88;
      c.copy(base).lerp(light,t).lerp(dark,t>.886?1:smooth(Math.cos(15*pi*t),-.235,.423)).toArray(s.colors,i);
    }
  }
  return s;
}

export function caninePrint(body){
  const s=new Relief(),tone=hue(0),light=hue('#967371'),ink=hue('#332532');
  for(const [x0,y0,r,h,angle] of [[0,.474,.908,.614,0],[-.864,1.248,.257,.352,.303],
    [-.338,1.603,.294,.433,.139],[.322,1.652,.289,.419,-.117],[.861,1.287,.256,.36,-.333]]){
    const main=x0===0;
    s.rows(20,44,(t,u,a)=>{
      const b=Math.sin(pi*t),y=b*Math.sin(a),x=b*Math.cos(a),z=-Math.cos(pi*t);
      const xx=r*x*(main?1-.365*y:1-.169*y);
      const yy=h*(y+(main?.21*Math.cos(2.13*pi*x)*Math.max(-y,0)-.213*Math.exp(-27*x*x)*Math.max(y,0):0));
      tone.copy(ink).lerp(light,.47*smooth(z,-.451,.83)+.31*smooth(y,.124,.958));
      s.point(x0+xx*Math.cos(angle)-yy*Math.sin(angle),y0+yy*Math.cos(angle)+xx*Math.sin(angle),
        z*(main?.212:.167),tone,.91+.18*z);
    });
  }
  s.finish(body);
}

export function buildPet(body,part,id){
  const p=portraits[id],rnd=noise(p.dog?3325:p.print?642:p.cub?958:633);
  const torso=new Relief(),head=new Relief(),nose=new Relief();
  trunk(torso,p,rnd);finishLocks(torso,body);
  for(const side of both)for(const back of [false,true]){
    const limb=part(back?'leg-back':'leg-front',back?-side:side,[back?-.69:.59,1.12,side*(back?.28:.26)]);
    paw(limb,p,back,side,rnd);
  }
  const origin=[p.cub?.92:.947,p.h,0];
  cranium(head,p);
  if(p.dog){
    silkyHead(head,p,rnd);
    dogMuzzle(head,nose,p,rnd);
  }else{
    tigerEars(head,p,rnd);
    faceInk(head,p);
    whiskers(head,p,rnd);
    muzzle(head,nose,p,rnd);
  }
  finishLocks(scaleShape(head,p.r),part('pet-head',1,origin));
  scaleShape(nose,p.r).finish(part('pet-nose',1,origin));
  gaze(p).finish(part('pet-eyes',1,origin));
  finishLocks(tail(p,0),part('pet-tail',1,[-.988,1.51,0]));
}

export function rigPet(mesh,motion,id){
  const p=portraits[id];
  if(motion==='pet-tail')rigFlex(mesh,k=>tail(p,k));
  if(motion==='pet-eyes'){
    const g=mesh.geometry;
    g.morphAttributes.position=[new THREE.Float32BufferAttribute(gaze(p,1).positions,3)];
    g.computeBoundingSphere();mesh.updateMorphTargets();
  }
}

export function posePet(body,id,time,rest){
  const p=portraits[id],turn=.134*Math.sin(time*.768)+.069*Math.sin(time*1.147);
  const blink=(time+18.7)%5.397;
  for(const child of body.children){
    if(child.userData.motion==='pet-tail'){
      const wave=p.dog?4.87:p.cub?2.574:1.51;
      flex(child,.737*Math.sin(time*wave)+.259*Math.sin(time*wave*.564));
    }else if(child.userData.motion?.startsWith('pet-')){
      child.rotation.set(turn*(p.dog?.86:.318),turn,.026*Math.sin(time*1.8)-.063*rest,'YXZ');
      if(child.userData.motion==='pet-eyes'){
        child.morphTargetInfluences[0]=1-smooth(Math.min(Math.abs(blink-1.19),Math.abs(blink-4.53)),.021,.118);
      }
    }
  }
}
