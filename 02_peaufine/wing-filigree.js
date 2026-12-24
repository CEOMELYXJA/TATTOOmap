import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { rigFlex, flex } from './relief-motion.js?v=1';

// Clockwise contours digitised from the wing shapes in the six photographs.
// Each knot is where a vein meets the edge, in the moving wing's own frame.
const outline={
  portrait:[
    [[.197,.383],[.414,.719],[.721,.981],[.974,1.064],[1.047,.863],[.988,.616],[.878,.381],[.71,.198],[.506,.101],[.284,.041]],
    [[.559,.153],[.768,.102],[.892,-.054],[.859,-.256],[.726,-.463],[.548,-.577],[.354,-.621],[.198,-.54],[.113,-.389]]
  ],
  tiger:[
    [[.169,.433],[.355,.649],[.679,.817],[.956,.908],[1.162,.866],[1.159,.646],[1.011,.414],[.847,.245],[.622,.147],[.312,.064]],
    [[.603,.091],[.868,.036],[1.003,-.166],[.919,-.353],[.765,-.453],[.562,-.516],[.325,-.466],[.16,-.283]]
  ],
  hand:[
    [[.184,.369],[.397,.729],[.72,1.08],[.976,1.164],[1.032,.905],[.93,.625],[.764,.43],[.596,.262],[.389,.155],[.238,.076]],
    [[.472,.145],[.68,.049],[.838,-.128],[.784,-.291],[.593,-.464],[.363,-.535],[.164,-.458],[.09,-.27]]
  ],
  scroll:[
    [[.208,.554],[.442,.763],[.762,.883],[1.017,.856],[1.122,.723],[1.075,.533],[.983,.382],[.762,.215],[.574,.116],[.256,.057]],
    [[.518,.18],[.71,.091],[.908,-.078],[.932,-.275],[.813,-.413],[.632,-.608],[.509,-.778],[.367,-.548],[.189,-.367],[.124,-.21]]
  ],
  lace:[
    [[.213,.338],[.438,.571],[.793,.756],[1.069,.881],[1.166,.702],[1.131,.542],[.978,.363],[.781,.219],[.514,.121],[.239,.069]],
    [[.572,.181],[.868,.081],[.993,-.093],[.923,-.28],[.778,-.401],[.569,-.494],[.357,-.488],[.169,-.336]]
  ],
  dalmatian:[
    [[.157,.346],[.408,.589],[.818,.896],[1.173,1.021],[1.101,.782],[1.023,.497],[.955,.252],[.862,.064],[.584,-.05],[.254,-.086]],
    [[.773,.115],[.945,.063],[1.013,-.097],[1.023,-.318],[1.093,-.581],[.787,-.483],[.552,-.527],[.389,-.596],[.22,-.542],[.09,-.368]]
  ]
};
const names={'2026-070':'portrait','2026-064':'tiger','2024-015':'hand',
  '2025-027':'scroll','2025-041':'lace','2024-038':'dalmatian'};
const mobile=!!globalThis.matchMedia?.('(pointer: coarse)').matches;
const black='#211e29',pearl='#e2dacb',silver='#9f9a9e',tau=Math.PI*2;
const sat=THREE.MathUtils.clamp,smooth=THREE.MathUtils.smoothstep;
function curve(a,b,c,d,t){
  return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-a-3*c+d)));
}

// The right wing of 2024-038 is a portrait, with a much narrower
// silhouette under the jaw and a single petal sweeping out of the neck.
const portraitEdge=[[.659,.162],[.761,.056],[.81,-.139],[.763,-.316],
  [.787,-.476],[.855,-.642],[.597,-.513],[.362,-.494],[.208,-.46],[.088,-.316]];

// Membrane, forked ribs and the marginal windows all use this
// curved coordinate system. The two sides meet at a narrow rolled hem.
function membrane(family,lower,s){
  const points=lower&&s===1&&family==='dalmatian'?portraitEdge:outline[family][lower?1:0],n=points.length-1;
  const lace=family==='lace',dog=family==='dalmatian',scroll=family==='scroll';
  const hoop=(u,k)=>{
    const i=sat(Math.floor(u),0,n-1);
    return curve(points[Math.max(0,i-1)][k],points[i][k],points[i+1][k],points[Math.min(n,i+2)][k],u-i);
  };
  const at=(t,u,side=1,extra=0)=>{
    const a=u/n,k=Math.sin(Math.PI*t),fan=Math.sin(a*Math.PI);
    const scallop=Math.sin(Math.PI*u)**2*(lace?.036:dog?.008:lower?.023:.013);
    const r=t+scallop*t*t;
    const x=.024+.063*a*(1-t)+r*hoop(u,0)-.083*k*(a-.4);
    const y=(lower?-.008:.022)+r*hoop(u,1)+(lower?-.054:.064)*k*(.56+.66*fan);
    const channel=.008*Math.cos(tau*u)*Math.sin(Math.PI*t*.86);
    const w=.0076+.0058*k-.0037*t;
    const z=(lower?-.036:.012)+.111*k*fan+.067*t*t+channel+.025*Math.sin(6*a+3*t)*t;
    return [s*x,y,z+side*(w+extra)];
  };
  return {at,n,lace,dog,scroll};
}
function ribs(skin,m,side,lower,family){
  const {at,n,lace,dog,scroll}=m,main=family==='portrait'||family==='hand';
  const laceHand=family==='hand',tiger=family==='tiger',portrait=family==='portrait';
  const pale=new THREE.Color(lace?'#9a8994':dog?'#c4b6a9':laceHand?'#aca9b7':tiger?'#e6be94':'#e2d5b8');
  const ink=new THREE.Color(lace?'#261e2d':'#25202b'),tint=ink.clone();
  const rows=mobile?18:28,cols=(mobile?6:9)*n;
  for(const face of [1,-1]){
    skin.rows(rows,cols,(t,v)=>{
      const u=n*(side*face>0?v:1-v),x=u-Math.floor(u);
      const narrow=Math.abs(2*x-1),flare=1-Math.abs(1-2*t);
      const base=dog?.95:scroll?.86:lace?.82:laceHand?.672:portrait?(lower?.817:.745):.933;
      const end=base+.052*Math.sin(u*1.811)+.039*(1-narrow);
      const rim=1-smooth(t,end-.096,end+.027);
      const seam=smooth(1-narrow,.0,laceHand?.412:portrait?.277:.12);
      const cloud=.081*Math.sin(24*t+u*3.2)+.092*Math.sin(33*t-u*8.6)*Math.cos(22*u);
      const fibre=.129*Math.sin(17*t-3*u)+.092*Math.sin(3.17*u+.91*t);
      const level=sat((.54+.24*flare+cloud+fibre)*seam*rim,0,1);
      tint.copy(ink).lerp(pale,level*(lace?.61:dog?.68:1));
      if(laceHand){
        const band=.498+.053*Math.sin(1.436*u);
        tint.multiplyScalar(1-.772*Math.exp(-((t-band)**2)*319));
      }else if(tiger){
        const flash=.58+.08*Math.sin(3.67*u);
        tint.multiplyScalar(.69+.263*flare+.241*Math.exp(-((t-flash)**2)*278));
      }
      if(scroll)tint.multiplyScalar(1-.61*Math.exp(-((t-.68)**2)*260));
      skin.point(...at(t,u,face),tint,.754+.25*t+.069*face);
    },true);
  }
  const line=(path,count,hue)=>{
    const points=[];
    for(let j=0;j<=count;j++)points.push(path(j/count));
    skin.branch(points,hue,count,5);
  };
  // Each vein narrows towards the tip. Branches join a recessed discal cell.
  for(let i=0;i<=n;i++){
    const edge=i===0||i===n;
    const start=edge?.0:.09+.253*Math.sin(i*Math.PI/n);
    line(v=>{
      const t=start+(1-start)*v;
      return [...at(t,i,0),(.018-.011*t)*(edge?1.02:main?1:.766)];
    },mobile?11:16,black);
    if(edge)continue;
    if((!dog&&!tiger)||i%2===1){
      line(v=>[...at(.48+.52*v,i-.04-.502*v**1.8,1,.002),.0049-.0033*v],9,black);
    }
  }
  const ring=v=>(laceHand?.199:tiger?.391:.232)+(tiger?.22:.14)*Math.sin(Math.PI*v)+.024*Math.sin(4*Math.PI*v);
  for(const face of [1,-1])line(v=>[...at(ring(v),n*v,face,.002),.0062],22,black);
  line(v=>[...at(1,n*v,0),.0105-.0042*Math.cos(9*v)],n*6,black);
  if(dog||tiger)return;
  if(laceHand)for(const face of [1,-1]){
    line(v=>[...at(.503+.034*Math.sin(n*v*1.5),n*v,face,.001),.0093],n*4,black);
  }
  // Pigment cells are bevelled shells, embedded just above the dark border.
  const dark=new THREE.Color('#514654'),spot=new THREE.Color(pearl);
  const oval=(t,u,rx,ry,face,c)=>{
    skin.rows(3,9,(v,j,a)=>{
      const x=Math.cos(a)*v,y=Math.sin(a)*v;
      const q=at(t+rx*x,u+ry*y*side*face,face,.0021+.005*(1-v*v));
      skin.point(...q,c,.972-.51*v**4+.116*x);
    });
  };
  for(let j=0;j<n;j++){
    const t=baseLine(j);
    for(const face of [1,-1]){
      const paleCell=scroll?dark:lace?pale:spot;
      if(laceHand){
        oval(t-.086,j+.5,.056,.31,face,paleCell);
        oval(.86+.016*Math.cos(3*j),j+.55,.026,.159,face,paleCell);
      }else if(portrait){
        // Short, broken crescents on the lower lobe and longer pale
        // windows under the pointed upper edge of the portrait.
        const length=lower?.024:.042+.029*Math.sin(2*j)**2;
        oval(t,j+.53,length,lower?.186:.221,face,paleCell);
      }else oval(t,j+.514,.041+.026*Math.sin(j*2)**2,.244,face,paleCell);
      if(!lace&&(scroll||!lower||j%2)){
        oval(.959,j+.341,.016,.105,face,spot);
        oval(.948,j+.657,.013,.097,face,spot);
      }
    }
    if(scroll||lace||laceHand)continue;
    if(j>1&&j<n-1){
      const u=j+.58;
      line(v=>[...at(.567+.101*v,u-.05*v,1,.003),.008*(1-.79*v)],6,pearl);
    }
  }
  function baseLine(i){return .859+.021*Math.sin(i*2.37)+(lower?.021:0);}
}

function flower(fan,x,y,z,size,count,tilt){
  const dark=new THREE.Color('#443742'),petal=new THREE.Color('#c0a8a4'),c=dark.clone();
  for(let j=0;j<count;j++){
    const a=tilt+tau*j/count,co=Math.cos(a),si=Math.sin(a);
    fan.rows(8,8,(t,u,b)=>{
      const w=size*.396*Math.sin(Math.PI*t)**.54;
      const v=Math.cos(b)*w,p=t*size*(.877+.108*Math.sin(j*6.93));
      const line=Math.abs(Math.cos(b));
      const h=.363*size*Math.sin(t*2.21)+.078*size*line+.094*w*Math.sin(b);
      c.copy(dark).lerp(petal,.216+.584*t+.13*line);
      fan.point(x+co*p+si*v,y+si*p-co*v,z+h,c,.867+.14*Math.cos(b*3));
    });
  }
  for(let j=0;j<13;j++){
    const a=2.4*j,r=.169*size*Math.sqrt(j/13);
    fan.stud(x+Math.cos(a)*r,y+Math.sin(a)*r,z+.197*size,.057*size,.057*size,.055*size,
      j%4?black:pearl,6,4);
  }
}
function dogFlowers(fan){
  fan.branch([[.543,.259,.141,.018],[.589,.537,.132,.023],[.817,.693,.142,.012],
    [1.074,.911,.116,.003]],black,25,6);
  flower(fan,.647,.504,.177,.28,5,.323);
  flower(fan,.885,.735,.155,.15,5,.557);
}

// Hand-shaped spotted muzzle from 2024-038. Keep it bound to the right
// wing together with the two blossoms and the trailing petal.
function dalmatian(s){
  const first=s.positions.length;
  const porcelain=new THREE.Color('#decdb7'),shadow=new THREE.Color('#887779');
  const blackPatch=new THREE.Color('#302832'),colour=shadow.clone();
  const place=(x,y,z)=>[.452+.963*x+.266*y,.006-.266*x+.963*y,.168+z];
  const skull=(a,b,h=0)=>{
    const c=Math.cos(b),lobe=1+.073*Math.cos(b*3);
    return place((.236+h)*c*Math.sin(a)*lobe,.296*Math.sin(b),
      (.141+h)*Math.cos(a)*c);
  };
  s.rows(31,44,(t,u,a)=>{
    const b=Math.PI*(t-.5);
    colour.copy(shadow).lerp(porcelain,.236+.681*t);
    s.point(...skull(a,b),colour,.848+.125*Math.cos(a)+.049*Math.sin(21*b+a));
  });
  const branch=(points,hue,steps=14,sides=6)=>s.branch(points.map(([x,y,z,r])=>[...place(x,y,z),r]),hue,steps,sides);
  const dot=(x,y,z,rx,ry,rz,tone,k=12)=>s.stud(...place(x,y,z),rx,ry,rz,tone,k,8);
  const spot=(a,b,rx,ry,seed)=>{
    s.rows(4,16,(t,u,theta)=>{
      const wobble=1+.14*Math.cos(3*theta+seed)+.102*Math.sin(5*theta+seed);
      const v=rx*Math.cos(theta)*t*wobble,w=ry*Math.sin(theta)*t*wobble;
      const point=skull(a+v,b-w,.0025+.003*(1-t));
      s.point(...point,blackPatch,.69+.334*Math.sin(theta*3.73)+.153*t);
    });
  };
  const patches=[[-.46,.286,.296,.324],[.468,.192,.206,.237],[.113,.84,.138,.119],
    [.45,.624,.121,.095],[-.057,.408,.074,.064],[-.77,.015,.179,.166],[.988,.472,.151,.128],
    [-.372,-.683,.18,.139],[.243,-.861,.202,.151],[.651,-.473,.115,.112],[1.142,-.16,.108,.14]];
  for(let j=0;j<patches.length;j++)spot(...patches[j],j*1.3);
  for(const side of [-1,1]){
    // Folded, soft ears taper along the cheek.
    s.rows(18,14,(t,v,a)=>{
      const w=.082*Math.sin(Math.PI*t)**.688;
      const x=side*(.167+.092*Math.sin(2.128*t)+.025*Math.cos(6*t)+w*Math.cos(a));
      const y=.235-.417*t+.024*Math.cos(a)*t;
      const z=.017+.044*Math.sin(Math.PI*t)+.038*t+w*.593*Math.sin(a)*side;
      s.point(...place(x,y,z),blackPatch,.68+.15*Math.sin(3*a)+.25*t);
    });
    const x=side*.105;
    dot(x,.066,.141,.05,.043,.021,black);
    dot(x,.064,.159,.035,.03,.014,'#80614c');
    dot(x-.002,.064,.171,.024,.026,.009,'#1b1922');
    dot(x-.013,.078,.18,.009,.008,.004,'#fff7df');
    dot(x+.013,.059,.18,.0037,.0037,.002,pearl);
    branch([[side*.049,.087,.144,.004],[side*.093,.117,.146,.012],
      [side*.136,.108,.128,.011],[side*.166,.073,.116,.002]],black);
    branch([[side*.066,.044,.151,.003],[side*.114,.025,.143,.006],
      [side*.166,.045,.101,.003]],'#77686a');
    dot(side*.062,-.105,.129,.104,.098,.085,'#d4c5b2',18);
    branch([[0,-.117,.215,.007],[side*.049,-.152,.206,.011],[side*.119,-.147,.182,.009],
      [side*.149,-.101,.156,.003]],black);
    branch([[side*.106,-.178,.15,.003],[side*.129,-.144,.162,.012],
      [side*.157,-.092,.133,.023],[side*.173,-.042,.10,.006]],black);
    for(let j=0;j<10;j++){
      const u=side*(.064+.018*(j%4)),v=-.073-.018*Math.floor(j/4)+.008*Math.sin(j);
      const z=.129+.085*Math.sqrt(Math.max(0,1-((Math.abs(u)-.062)/.104)**2-((v+.105)/.098)**2));
      dot(u,v,z,.005+.003*(j%3),.007,.004,j%2?black:'#6b5758',7);
    }
  }
  dot(0,-.175,.116,.101,.073,.061,'#af9183');
  dot(0,-.084,.216,.089,.064,.044,'#362f37',21);
  for(const d of [-1,1]){
    dot(d*.044,-.084,.255,.022,.014,.007,'#181720');
    branch([[d*.011,-.059,.258,.003],[d*.039,-.044,.251,.004],
      [d*.069,-.061,.236,.001]],'#92878b');
  }
  branch([[0,-.124,.243,.006],[0,-.145,.212,.004],[.005,-.159,.199,.002]],black);
  // Keep the eyes and nose rigid together as the wing bends around them.
  for(let i=first;i<s.positions.length;i+=3){
    s.positions[i]=.489+1.289*(s.positions[i]-.452);
    s.positions[i+1]=-.058+1.384*(s.positions[i+1]-.006);
    s.positions[i+2]=.167+1.174*(s.positions[i+2]-.168);
  }
  dogFlowers(s);
}

function scrolls(s,side){
  const spiral=(x,y,rad,start,turns)=>{
    const path=[];
    for(let i=0;i<=28;i++){
      const t=i/28,r=rad*(1-.891*t),a=start+t*tau*turns;
      path.push([side*(x+r*Math.cos(a)),y+r*Math.sin(a),.092+.062*t,.032*(1-.925*t)]);
    }
    s.branch(path,black,28,7);
    s.branch(path.map(([x,y,z,w])=>[x-side*.011,y,z+.87*w,w*.34]),silver,28,5);
  };
  spiral(.656,-.797,.142,2.879,1.18);
  s.branch([[side*.344,-.461,.088,.014],[side*.362,-.662,.079,.023],
    [side*.516,-.769,.092,.031]],black,11,7);
}

export function patternedWing(batch,side,id){
  const family=names[id.slice(-8)]||'hand',skin=new Relief();
  for(const lower of [true,false])ribs(skin,membrane(family,lower,side),side,lower,family);
  if(family==='dalmatian'&&side===1)dalmatian(skin);
  if(family==='scroll')scrolls(skin,side);
  skin.finish(batch);
}


// In the portrait, the biggest butterfly has two much smaller companions.
// Each little insect is one mesh. Fold around the thorax, with a slower
// stroke and a different bank on each side of the sitter's face.
function companion(scale,high){
  const s=new Relief(),c=new THREE.Color(black),pale=new THREE.Color(high?'#c9bcb2':'#cfb199');
  s.stud(0,0,0,.05,.236,.047,black,9,7);
  s.stud(0,.179,.012,.056,.057,.052,black,9,6);
  for(let j=0;j<6;j++)s.stud(0,-.059-j*.044,.015,.043-.004*j,.052,.037,black,7,5);
  for(const d of [-1,1]){
    s.branch([[.02*d,.18,.012,.012],[.084*d,.304,.022,.008],
      [.217*d,.407,.077,.005]],black,9,5);
    s.stud(.217*d,.407,.077,.015,.019,.013,pearl);
    for(const lower of [0,1]){
      const n=lower?6:7;
      const at=(t,u,h=0)=>{
        const a=lower?.168-u*1.558:.038+1.204*u;
        const lobe=lower?.57+.162*Math.sin(4.22*u):.713+.412*Math.sin(3.28*u);
        const r=t*(lobe+.025*Math.cos(n*tau*u));
        const x=.025+r*Math.cos(a);
        return [d*x,r*Math.sin(a)+(lower?-.047:.03),
          (lower?-.038:0)+.057*Math.sin(3.14*t)+.046*x*x+h];
      };
      s.rows(10,4*n,(t,v)=>{
        const u=Boolean(lower)===(d>0)?v:1-v;
        const stripes=Math.abs(Math.sin(u*n*Math.PI));
        const colour=.72*(1-smooth(t,.69,.91))*stripes**.58;
        c.set(black).lerp(pale,colour);
        s.point(...at(t,u),c,1-.121*Math.cos(t*13));
      },true);
      for(let j=0;j<=n;j++){
        const v=j/n;
        s.branch([0,.313,.714,1].map(t=>[...at(t,v),.013-.008*t]),black,8,4);
        if(j<n)s.stud(...at(.875,(j+.5)/n,.004),.026,.022,.009,pearl,6,4);
      }
      const rim=[];
      for(let j=0;j<=n*3;j++)rim.push([...at(1,j/(3*n)),.013]);
      s.branch(rim,black,n*3,5);
    }
  }
  for(let i=0;i<s.positions.length;i++)s.positions[i]*=scale;
  return s;
}

export function portraitFlight(part){
  companion(.476,true).finish(part('portrait-flight',1,[1.494,2.074,-.034]));
  companion(.367,false).finish(part('portrait-flight',-1,[.768,.431,.156]));
}
export function rigCompanion(mesh){
  const p=mesh.geometry.attributes.position.array;
  rigFlex(mesh,sign=>{
    const positions=p.slice();
    for(let i=0;i<p.length;i+=3){
      const x=p[i],z=p[i+2],t=Math.max(0,Math.abs(x)-.033);
      const angle=sign<0?-.089:.916+.253*t;
      const cs=Math.cos(angle),sn=Math.sin(angle);
      if(!t)continue;
      positions[i]=Math.sign(x)*(.033+t*cs-z*sn);
      positions[i+2]=t*sn+z*cs;
    }
    return {positions};
  });
}
export function companionBeat(obj,side,t,baseY){
  const a=(side>0?5.31:7.178)*t+.68*side+.173*Math.sin(1.12*t);
  obj.position.y=baseY+.047*Math.sin(1.566*t+side);
  obj.rotation.y=side*.369+.091*Math.cos(a);
  obj.rotation.z=side*.38+.096*Math.sin(a*.43);
  flex(obj,.29+.68*Math.sin(a));
}

// A single signed target curls the trailing edge on the recovery stroke.
// Raised veins, spots, beads and the membrane stay in the same mesh.
export function rigFlutter(mesh,portrait){
  const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal;
  const d=new Float32Array(p.count*3),u=new Float32Array(d.length);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=Math.sign(x);
    const t=Math.max(0,Math.abs(x)-(portrait&&side>0?.936:.124));
    const lift=.172-.071*y,w=t*t*lift;
    d[3*i+2]=w;
    d[3*i]=-side*.27*w*z;
    const dx=side*2*t*lift,dy=-.071*t*t;
    const a=n.getX(i)-dx*n.getZ(i),b=n.getY(i)-dy*n.getZ(i),c=n.getZ(i);
    const inv=1/Math.max(.0001,Math.hypot(a,b,c));
    u[3*i]=a*inv-n.getX(i);u[3*i+1]=b*inv-n.getY(i);u[3*i+2]=c*inv-n.getZ(i);
  }
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[new THREE.BufferAttribute(d,3)];
  g.morphAttributes.normal=[new THREE.BufferAttribute(u,3)];
  g.computeBoundingSphere();mesh.updateMorphTargets();
}

export function flutter(obj,side,code,t,proximity,workId){
  const moth=code==='moth',folded=workId==='wix-upload-2026-064',hand=workId==='wix-upload-2024-015';
  const phase=t*(moth?3.77:folded?5.21:hand?7.531:6.82)+.317*Math.sin(t*1.33);
  const wave=Math.sin(phase),lift=.785+.17*Math.cos(.94*t);
  const amount=moth?.366:folded?.386:hand?.493:.602;
  obj.rotation.y=side*((moth?.313:folded?.72:hand?.566:.423)+amount*wave*lift*(1+.109*proximity));
  obj.rotation.x=.077*Math.cos(phase+.57);
  obj.rotation.z=(folded?-.299:hand?.134:0)+side*.058*Math.cos(phase-.32);
  obj.morphTargetInfluences[0]=Math.cos(phase-.31)*lift;
}
