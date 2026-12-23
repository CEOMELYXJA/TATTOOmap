import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { Spray, inks } from './floral-spray.js?v=1';
import { hue, line } from './sculpting.js?v=1';

const {night,slate,moss,sepia,berry,blush,rose,ivory,lilac}=inks;
const zero=[0,0,0];

function seedpod(s,x,y,z,a,L,w,colour=berry){
  const dx=Math.cos(a),dy=Math.sin(a),c=hue(colour),d=hue(blush),mix=d.clone();
  const pos=(t,q,h)=>[x+L*t*dx-dy*q,y+L*t*dy+dx*q,z+h+.029*Math.sin(Math.PI*t)];
  s.s.rows(13,10,(t,u,theta)=>{
    const r=w*Math.sin(Math.PI*t)**.691*(.58+.78*t+.16*Math.cos(5*theta));
    s.s.point(...pos(t,r*Math.cos(theta),r*Math.sin(theta)),mix.copy(c).lerp(d,t*.674),.547+.416*Math.sin(theta)+.249*t);
  });
  for(const sign of [-1,1]){
    line(s.s,t=>{
      const f=t*.921;
      return [...pos(f,sign*w*.794*Math.sin(Math.PI*f)**.68,.021),.013*(1-.927*t)];
    },night,13,6);
  }
}

function aries(s){
  const root=[-.273,.728,.014];
  const main=t=>[-.273+.523*t+.134*Math.sin(3.09*t),.728+t*2.273,.016+.102*Math.sin(t*3.776)];
  line(s.s,t=>[...main(t),.022-.013*t],night,21,6);
  for(const [x,y,X,Y,sign] of [[-.089,1.09,-.392,1.701,1],[.116,1.632,.293,2.041,-1],
    [.162,2.117,-.044,2.777,1],[.221,2.501,.013,2.996,1],[.216,2.718,.541,3.059,-1],
    [.017,1.263,.334,1.712,1],[-.018,1.912,-.511,2.236,-1]]){
    s.leaf([x,y,.034],[X,Y,.097],.086,sign*.137,ivory,slate);
  }
  s.stem([root,[.026,1.747,.013],[.513,2.727,-.048],[.731,3.256,-.027]],.02,night);
  s.stem([[-.073,1.239,.049],[-.029,1.824,.038],[-.331,2.37,.002],[-.283,2.98,.01]],.021,slate);
  s.stem([[.044,1.625,.074],[.616,2.007,.013],[.927,2.512,.031]],.017,night);
  for(let j=0;j<9;j++){
    const x=.375+.069*j,y=1.885+.069*j;
    const sign=j%2?-1:1;
    s.leaf([x,y,0],[x+(sign>0?.218:.023),y+(sign>0?.034:.23),.058],.043,sign*.09,moss);
  }
  for(let j=0;j<12;j++){
    const x=.457+.023*j,y=2.619+.055*j,a=j%2?.689:1.663;
    seedpod(s,x,y,.059,a,.159,.042,j%2?slate:lilac);
  }
  for(let j=0;j<6;j++){
    const x=-.302+.037*Math.cos(1.291*j),y=2.299+.119*j;
    s.leaf([x,y,.018],[x+(j%2?.179:-.165),y+.208,.058],.065,j%2?.119:-.11,ivory,slate);
  }
  for(const [x,y,a] of [[-.24,1.892,2.23],[.235,2.976,1.51]]){
    s.pen([[x+.176,y-.202,.011],[x,y,.074]],night,.013);
    seedpod(s,x,y,.079,a,.293,.136,lilac);
    for(const sign of [-1,1])s.leaf([x,y,.119],[x+.202*Math.cos(a+sign*.832),y+.211*Math.sin(a+sign*.832),.199],.041,.118,slate);
  }
  s.flower(.27,1.588,.186,.429,{n:5,turn:.277,tilt:-.193,base:slate,tip:ivory,depth:.113,width:.491,point:.513});
  for(let j=0;j<3;j++)s.star(.076+.174*j,.746+.134*j,.037,j%2?.069:.081);
  for(const sign of [-1,1]){
    s.pen([[-.323,.254,.049,.025],[-.284+.063*sign,.491,.044,.021],
      [-.278+.178*sign,.583,.039,.027],[-.28+.226*sign,.531,.044,.008]],night);
  }
  for(let j=0;j<3;j++)s.s.stud(-.336,.178-.059*j,.049,.014,.014,.014,night,7,5);
}

function shoulder(s){
  const branch=t=>[-1.807+3.468*t,1.256+.726*t+.323*Math.sin((t-.466)*6.309),
    .045+.296*Math.sin(t*3.041)];
  line(s.s,t=>[...branch(t),.009+.026*t],night,40,7);
  // A long, low arc follows the collarbone, then turns over the shoulder.
  for(const [f,dx,dy,k] of [[.091,-.384,.463,4],[.198,-.119,.558,3],[.315,-.138,.41,3],
    [.373,.047,-.386,2],[.537,-.431,.376,4],[.637,-.067,-.622,4],[.719,-.239,.383,3],
    [.79,-.008,-.876,5],[.887,-.493,.282,3],[.933,.042,-1.247,5],[1,.121,-1.104,4]]){
    const [x,y,z]=branch(f);
    const at=t=>[x+t*dx+.111*Math.sin(t*Math.PI),y+t*dy+Math.sign(dy)*.108*Math.sin(3.16*t),z+.043*t];
    line(s.s,t=>[...at(t),.014-.009*t],slate,13,6);
    for(let j=0;j<k;j++){
      const t=.239+.657*j/(k-1),[u,v,d]=at(t);
      const a=Math.atan2(dy,dx)+(j%2?-.632:.817);
      if(j===k-1||(dy<0&&j===1)){
        const L=.148+.021*j;
        seedpod(s,u,v,d,a,L,.056,j%2?rose:berry);
      }else s.leaf([u,v,d],[u+.257*Math.cos(a),v+.257*Math.sin(a),d+.059],.046,j%2?.231:-.19,slate,night);
    }
  }
  for(const [f,x,y,z,r] of [[.315,-.81,1.39,.391,.106],[.79,.672,1.474,.421,.118],[.933,1.401,.851,.326,.137]]){
    const [u,v,d]=branch(f);
    s.pen([[u,v,d,.012],[(u+x)/2,(v+y)/2,(d+z)/2,.009],[x,y,z,.006]],slate);
    s.flower(x,y,z,r,{n:5,base:berry,tip:blush,turn:3.11*y,tilt:.466});
  }
}

function ankle(s){
  const vine=t=>[-.983+2.131*t+.131*Math.sin(t*6.441),3.403-t*3.164,-.103+.08*Math.sin(3.13*t)];
  line(s.s,t=>[...vine(t),.031-.023*t],night,34,7);
  s.stem([[.036,1.472,.019],[-.147,2.322,.001],[-.216,2.799,-.043],[-.052,3.377,.053]],.028,slate);
  s.stem([[.163,1.274,-.005],[.736,1.138,.014],[1.202,.799,.063],[1.446,.521,.018]],.024,slate);
  for(let j=0;j<22;j++){
    const t=.029+j*.044;
    if(t>.319&&t<.717)continue;
    const [x,y,z]=vine(t),a=(j%2?.931:2.371)+(t>.37?2.945:0);
    s.leaf([x,y,z],[x+.418*Math.cos(a),y+.393*Math.sin(a),z+.096],.067,
      j%2?.227:-.19,j%3?moss:ivory,slate);
  }
  for(let i=0;i<7;i++){
    const y=2.317+.133*i,x=-.117-.064*Math.cos(i*.746),d=i%2?.239:-.109;
    s.leaf([x,y,.016],[x+d,y+.322,.069],.071,.108,i%2?ivory:moss);
  }
  for(const [x,y,X,Y] of [[.423,1.223,.807,1.596],[.615,1.115,1.134,1.252],[.857,1.033,1.274,.924],
    [.94,.949,.811,.551],[-.209,1.231,-.614,1.029],[-.369,1.642,-.85,1.878]]){
    s.leaf([x,y,.02],[X,Y,.108],.079,.112,moss);
  }
  for(const [x,y,z,r,turn,n] of [[-.362,2.125,.091,.531,.459,8],[.347,1.889,.139,.528,.831,8],
    [-.079,1.164,.351,.617,.18,8]]){
    s.flower(x,y,z,r,{n,turn,tilt:.211*y-.296,width:.284,curl:.073,point:.694,base:sepia,tip:y>1.4?'#e6acb0':blush,depth:.237});
  }
}

const rising=[
  [-.489,.783,.088],[-.349,1.009,.137],[-.397,1.198,.056],[-.204,1.381,.032],
  [-.029,1.46,-.081],[-.262,1.542,-.102],[-.575,1.519,.004],[-.741,1.703,.106],
  [-.638,1.842,.164],[-.318,1.727,.119],[-.248,1.888,.053],[-.046,1.852,.052],
  [.105,2.063,.009],[.021,2.267,.005],[-.344,2.158,.06],[-.591,2.27,.117],
  [-.547,2.558,.062],[-.311,2.523,.014],[-.083,2.412,.053],[.146,2.632,-.049],
  [.067,2.894,.012],[-.058,3.046,.123],[.216,3.081,.188],[.305,3.286,.036],
  [.616,3.419,-.011],[.638,3.149,.011],[.871,3.401,.067],[.903,3.688,.023]
];
export function smokeShape(phase){
  const smoke=new Relief(),deep=hue(slate),mist=hue(ivory);
  for(let j=-1;j<=1;j++){
    const points=rising.map(([x,y,z],i)=>{
      const r=i/(rising.length-1),e=Math.sin(r*Math.PI)*.741+.217*r;
      const dx=j*.051*e+.051*phase*e*Math.sin(i*1.314);
      return new THREE.Vector3(x+dx,y+.051*j*e*Math.sin(i*2.68),z+.036*j+.077*phase*e);
    });
    const curve=new THREE.CatmullRomCurve3(points),p=new THREE.Vector3(),d=new THREE.Vector3();
    smoke.rows(198,8,(t,u,a)=>{
      curve.getPoint(t,p);curve.getTangent(t,d);
      const w=(j===0?.044:.022)*(.077+.916*Math.sin(Math.PI*t)**.519)*(.934+.284*Math.cos(23*t));
      const q=w*Math.cos(a);
      smoke.point(p.x-d.y*q,p.y+d.x*q,p.z+w*Math.sin(a),Math.sin(a)>.458?mist:deep,.673+.21*Math.sin(18*t));
    });
  }
  return smoke;
}

function scroll(s,part){
  s.pen([[-.832,.06,.01,.028],[-.627,.502,.062,.023],[-.489,.783,.086,.021]],night);
  s.pen([[-.813,.06,.024,.013],[-.611,.504,.083,.011],[-.472,.782,.094,.008]],ivory);
  s.s.stud(-.493,.807,.089,.054,.079,.053,sepia,12,7);
  smokeShape(0).finish(part('smoke',0,zero,'rope'));
  s.pen([[-.489,.831,.086,.014],[-.619,1.046,.112,.012],[-.523,1.296,.066,.009],[-.633,1.37,.092,.005]],slate);
  s.pen([[-.063,1.873,.011,.016],[.274,2.128,.016,.021],[.356,2.322,.071,.017],
    [.284,2.404,.133,.017],[.271,2.302,.109,.005]],night);
  s.pen([[-.278,2.277,.035,.016],[-.11,2.471,.106,.018],[-.242,2.883,.118,.011],
    [-.372,2.883,.148,.009],[-.335,2.792,.114,.003]],slate);
  s.pen([[.027,2.978,.071,.018],[-.208,3.119,.076,.015],[-.226,3.318,.063,.003]],night);
  for(const [x,y,r,a,n] of [[-.086,1.401,.224,.226,5],[-.783,1.599,.221,1.782,6],
    [-.609,2.502,.264,.631,6],[.388,2.921,.242,1.4,5],[-.206,3.323,.184,.271,5]]){
    s.flower(x,y,.168,r,{n,turn:a,tilt:-.437,base:slate,tip:ivory,depth:.33,point:.806,width:.396});
  }
  for(let j=0;j<6;j++){
    const a=1.44-j*.498;
    s.leaf([.213,2.132,.015],[.213+.304*Math.cos(a),2.132+.294*Math.sin(a),.117],.061,.164,ivory,slate);
  }
}

export const lineDesigns={
  'wix-upload-2025-016':scroll,'wix-upload-2025-032':ankle,
  'wix-upload-2026-066':aries,'wix-upload-2026-079':shoulder
};

export function fineFlowers(b,part,sketch){
  const s=new Spray();
  sketch(s,part);
  s.finish(b,part,.82);
}
