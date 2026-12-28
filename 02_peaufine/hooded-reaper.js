import { Relief } from './woodland-relief.js?v=2';
import { contour, gauss, hue, lerp, line, smooth, tau } from './sculpting.js?v=1';

const zero=[0,0,0],voidInk='#0e0e14',ink='#22242d',shade='#454451',edge='#827d82';
const bone='#bfb098',light='#dbd2ba',dark='#433d3d',iron='#4c505b',bronze='#988266';

function cloak(cloth){
  const shadow=hue('#22212b'),high=hue('#918788'),c=shadow.clone(),out=[];
  const sections=[
    [0,-.138,.913,.519], [.321,-.103,.801,.446],[.832,-.023,.616,.362],
    [1.211,.013,.537,.343],[1.615,.041,.617,.346],[1.848,.079,.768,.376],
    [1.987,.083,.712,.352],[2.081,.054,.516,.298],[2.151,.029,.349,.268],
    [2.252,.031,.155,.128]
  ];
  const point=(t,a,extra=0)=>{
    const h=t*2.252,[cx,w,r]=contour(sections,h,out);
    const q=Math.sin(a),f=Math.cos(a),flared=1-smooth(t,0,.641);
    const p=12*a+.849*t-.24*Math.sin(3*a+5*t);
    const folds=.068*Math.cos(p)+.046*Math.sin(6*a-1.42*t)+.024*Math.cos(21*a+5.71*t);
    const rip=(1-smooth(t,0,.249))*(.058*Math.cos(8*a)+.047*Math.sin(16*a)+.059*Math.cos(5*a)
      +.137*Math.abs(Math.sin(a*4.5+.73))**4);
    const x=cx+(w+folds*.91)*q+.156*Math.sin(3*t+.21)*flared;
    const y=.06+h+(.087*q+rag(a))*flared+flared*.15+rip*.731;
    const z=-.083-.31*flared+(r+folds*(1+.571*flared)+extra)*f+.068*Math.cos(5*a+3.83*t);
    return [x,y,z];
  };
  const rag=a=>-.108*Math.abs(Math.sin(9*a+.32))**6;
  cloth.rows(52,121,(t,u,a)=>{
    const [x,y,z]=point(t,a),lit=Math.cos(12*a+.849*t-.24*Math.sin(3*a+5*t));
    c.copy(shadow).lerp(high,Math.max(0,.441*lit+.136*Math.cos(5*a))*(.71+.236*t));
    if(Math.cos(a)>.945)c.lerp(shadow,.81);
    cloth.point(x,y,z,c,.76+.22*t+.072*Math.sin(26*a-t*7.7));
  });
  line(cloth,t=>[...point(0,tau*t,.004),.009],shade,152,5);

  // Two crossing falls of fabric curl over the shoulders. The open gap
  // exposes a darker under-robe that extends all the way down to the hem.
  for(const side of [-1,1]){
    const fall=(t,u)=>{
      const width=.258+.126*Math.sin(Math.PI*t)+.123*smooth(t,.729,.925);
      const x=.026+side*(.045+.132*t*t+width*u)+.136*Math.sin(3.86*t+.22*u)-.236*t*t;
      const z=.273+.213*(1-t)-.196*gauss(t,.188)+.074*Math.cos(11*u+3.8*t)
        +.033*Math.sin(23*u-3*t)+.061*Math.cos(4*t+u)-.026*u;
      const y=1.825-1.645*t+t**4*(.062*Math.cos(13*u)+.091*side*u);
      return [x,y,z];
    };
    cloth.rows(47,22,(t,u)=>{
      c.copy(shadow).lerp(high,.113+.431*Math.max(0,Math.cos(11*u+3.8*t)));
      cloth.point(...fall(t,u),c,.819+.16*Math.cos(5*t+u));
    },true);
    line(cloth,t=>[...fall(t,.003),.011+.009*Math.sin(t*Math.PI)],edge,43,6);
    line(cloth,t=>[...fall(t,.063),.007],ink,39,5);
    line(cloth,t=>[...fall(t,1),.012],shade,49,5);
  }
}

// The low diagonal train gathers below the forward hand. Cords follow
// the same cloth section as the three raised folds, including its wind rig.
function train(s){
  const dark=hue('#2b2531'),lit=hue('#b7a298'),c=hue(0);
  const gather=(t,u,h=0)=>{
    const w=Math.sin(Math.PI*t)**.571;
    const q=2*u-1;
    const l=.391+.315*w-.619*t;
    const phase=3.203*u+.128*Math.sin(5.72*t+u)+t*.311;
    const ridge=Math.cos(tau*phase)+.214*Math.sin(2*tau*phase);
    return [.761-1.518*t+.28*w*q+.072*Math.sin(5*u)*w-.078*(1-t)**4,
      .941-.787*t-.22*w+.31*w*q+.045*Math.sin(11*u+5*t)*w+.037*t**4,
      .214+.131*t+l*.271+.123*w+.061*w*ridge-.043*q*q+h,ridge];
  };
  s.rows(33,42,(t,u)=>{
    const [x,y,z,f]=gather(t,u);
    c.copy(dark).lerp(lit,.217+.199*f+.172*u);
    s.point(x,y,z,c,.709+.272*u);
  },true);
  for(const q of [0,.028,.936,1]){
    line(s,t=>{
      const [x,y,z]=gather(t,q,.002);
      return [x,y,z,.003+.009*Math.sin(Math.PI*t)];
    },q===0||q===1?ink:edge,40,6);
  }
}

function hood(s,voids){
  const interior=hue('#0a0b10'),lining=hue('#191823'),shadow=hue('#343441'),raised=hue('#827d83'),c=lining.clone();
  function fold(t,a){
    const q=Math.sin(a),h=Math.cos(a),top=Math.max(0,h),base=Math.max(0,-h);
    const f=Math.sin(Math.PI*t),b=1-t;
    const breadth=.267+.059*base-.083*top+.022*Math.sin(a*3);
    const x=.087+.128*h+q*(breadth*b+.301*f+.074*base*b)
        +.017*Math.sin(7*a+5.13*t)*b+.064*t;
    const y=2.264+b*(.326*h-.164*base**4)+.409*f*h+.083*f+.118*t;
    const z=.581-.965*t+.036*Math.cos(a*3+8*t)+.063*top-.037*base
      +.048*Math.cos(11*t+2*a)*f;
    return [x,y,z];
  }
  // An actual recess under a double lip. Its lower edge tapers into the
  // lapels, leaving an uninterrupted black void instead of a round face.
  voids.rows(19,64,(t,u,a)=>{
    const [x,y,z]=fold(0,a);
    const f=Math.sin(t*Math.PI*.5);
    c.copy(interior).lerp(lining,.37*t*t);
    voids.point(.081+(x-.081)*f,2.264+(y-2.264)*f,lerp(.496,z,t),c,.61+.159*t);
  });
  s.rows(34,74,(t,u,a)=>{
    c.copy(shadow).lerp(raised,.275+.167*Math.cos(a*5-8*t)+.12*Math.cos(t*24));
    if(t<.04)c.lerp(lining,.73);
    s.point(...fold(t,a),c,.749+.37*Math.cos(a)+.153*Math.cos(12*t+1.76*a));
  });
  // A rolled edge, held by individual stitches above the hollow.
  for(let i=0;i<36;i++){
    const a=tau*i/36+.019;
    const p=fold(.046,a-.019),q=fold(.08,a+.023);
    const v=[(p[0]+q[0])*.5,(p[1]+q[1])*.5,(p[2]+q[2])*.5+.019];
    s.branch([[...p,.004],[...v,.007],[...q,.004]],i%4?bronze:bone,4,4);
  }
  for(let i=0;i<4;i++){
    const t=[.004,.032,.059,.116][i],w=[.026,.023,.012,.018][i];
    line(s,u=>[...fold(t,tau*u),w],[ink,edge,shade,shade][i],63,7);
  }
}

const staff=y=>[-.621+(3.119-y)*.391+.053*Math.sin(y*2.48),y,.734+.017*Math.sin(3.91*y)];
function sleeve(s,shadow,side,y0){
  const [x0,,z0]=staff(y0),x1=.584*side+.086;
  const c=hue(ink),light=hue('#91868b'),dark=hue('#282633');
  function surface(t,a,f=1){
    const r=(.236+.088*Math.sin(Math.PI*t)-.056*t+.024*Math.sin(a*8+7*t))*f;
    const d=Math.cos(a),down=Math.sin(a);
    const x=lerp(x1,x0+side*.141,t)+side*.149*Math.sin(Math.PI*t)+r*d;
    const y=lerp(1.886,y0-.044,t)-.107*Math.sin(Math.PI*t)
      +r*down*(1+.72*t)-Math.max(0,-down)**4*(.224+.17*t)*f;
    const z=lerp(.04,z0-.064,t)+.096*Math.sin(Math.PI*t)+.057*down-.026*d;
    return [x,y,z];
  }
  s.rows(24,42,(t,u,a)=>{
    c.copy(dark).lerp(light,Math.max(0,.049+.256*Math.cos(a*8+7*t)+.134*Math.sin(12*t+2*a)));
    s.point(...surface(t,a),c,.931+.234*Math.sin(a));
  });
  shadow.rows(6,42,(t,u,a)=>shadow.point(...surface(.78+.22*t,a,t),dark,.242+.298*t));
  for(let i=0;i<3;i++)line(s,t=>[...surface(1-.043*i,t*tau),i===0?.021:.009],i===1?ink:edge,48,6);
  for(let i=0;i<6;i++)line(s,t=>{
    const [x,y,z]=surface(t,1.36+i*.509+.22*Math.cos(t*6.1+i),1.015);
    return [x,y,z,.002+.012*Math.sin(t*Math.PI)];
  },i%3?shade:edge,20,5);
  // Light gathers on the fine thread hem. The underside remains dark.
  // The trailing sleeve falls independently of the central fabric.
  const end=(t,u)=>{
    const a=3.13+.157+u*2.617;
    const [x,y,z]=surface(.987,a);
    return [x+side*(.169+.072*Math.cos(11*u))*t-.266*t*t,
      lerp(y,.183+u*.241+.091*Math.cos(u*9),t),
      z+.098*Math.sin(3.86*t)+.063*Math.cos(u*17+t*2)-.174*t*t];
  };
  s.rows(31,25,(t,u)=>{
    c.copy(dark).lerp(light,.224+.19*Math.cos(u*17+t*2));
    s.point(...end(t,u),c,.883+.151*u);
  },true);
  for(const u of [0,1])line(s,t=>[...end(t,u),.011],edge,29);
}

function grip(s,side,y){
  const [x0,,z0]=staff(y);
  s.branch([[x0+.214*side,y-.031,z0-.172,.073],[x0+.141*side,y-.015,z0-.063,.052],
    [x0+.086*side,y+.021,z0,.064]],dark,10);
  for(let i=0;i<4;i++){
    const level=y+.075-.049*i,[x,,z]=staff(level);
    const shift=(i===0||i===3?.091:.103);
    const knuckle=[x+side*shift,level,z+.041];
    s.branch([[x0+side*.146,y-.016,z0-.044,.017],[x+side*.108,level,z-.012,.016],
      [...knuckle,.019]],bone,8,6);
    s.stud(...knuckle,.023,.024,.026,light);
    s.branch([[...knuckle,.021],[x+side*.032,level+.012,z+.074,.017],
      [x-.036*side,level+.013,z+.063,.015],[x-.057*side,level-.003,z+.027,.012]],bone,12,6);
    s.stud(x+.032*side,level+.012,z+.074,.02,.019,.018,light);
    s.stud(x-.036*side,level+.013,z+.063,.017,.016,.017,light);
  }
  s.branch([[x0+side*.133,y+.018,z0-.036,.024],[x0+.069*side,y+.103,z0-.041,.027],
    [x0-.037*side,y+.109,z0+.009,.021],[x0-.053*side,y+.072,z0+.053,.017]],bone,15,7);
}

function scythe(s){
  const [cx,cy,cz]=staff(3.104);
  line(s,t=>[...staff(.152+3.084*t),.026+.009*t],dark,61,10);
  for(let i=0;i<5;i++)line(s,t=>{
    const [x,y,z]=staff(.157+3.07*t),a=i*1.31+2.19*t;
    return [x+Math.cos(a)*.029,y,z+Math.sin(a)*.029,.003+.002*Math.sin(Math.PI*t)];
  },i%2?iron:bronze,34,4);
  for(const y of [.174,1.122,1.416,1.885,2.154,2.987,3.049,3.204]){
    const [x,,z]=staff(y);
    s.stud(x,y,z,.046,.021,.046,bronze,12,5);
  }
  // The bevel is a pair of meeting surfaces, with a heavier spine and a
  // sharpened, narrowing inner edge. The hook curves down past the cowl.
  const point=(t,u)=>{
    const w=.207*(1-t**2.66)**.732+.016*(1-t);
    const heel=.056*gauss(t-.075,.048);
    const x=cx+1.944*t,y=cy+.079+.115*Math.sin(Math.PI*t*1.295)-.499*t**3-.531*heel;
    return [x,y-u*w-.015*Math.sin(3.44*t),cz-.138*t+.046*Math.sin(t*5.2)];
  };
  const swatches=[ink,iron,'#836b71','#65535e','#bda59b','#f1e3cb'].map(hue);
  for(const side of [-1,1])s.rows(5,58,(t,u)=>{
    const k=Math.round(t*5),[x,y,z]=point(u,[0,.096,.25,.689,.879,1][k]);
    const thick=[.008,.026,.032,.029,.017,0][k];
    s.point(x,y,z+thick*side*(1-u*u),swatches[k],.893+.13*Math.cos(12*u+t*.6));
  },true);
  line(s,t=>[...point(t,0),.013*(1-t)+.002],ink,51);
  for(const u of [.173,.823])line(s,t=>{
    const [x,y,z]=point(t,u);
    return [x,y,z+.03*(1-t*t),.005*(1-t)+.001];
  },u>.5?light:shade,49,5);
  // The lighter hammered vein tapers well before the narrow tip.
  for(const side of [-1,1]){
    for(const sign of [-1,1]){
      line(s,t=>{
        const u=.086+t*.667;
        const [x,y,z]=point(u,.452+sign*.132*Math.sin(5.5*Math.PI*t));
        return [x,y,z+side*.032*(1-u*u),.001+.004*Math.sin(Math.PI*t)];
      },sign>0?bronze:ink,48,4);
    }
    for(let i=0;i<5;i++){
      const u=.145+i*.126,[x,y,z]=point(u,.46);
      s.stud(x,y,z+side*.03*(1-u*u),.012,.012,.005,light,7,4);
    }
  }
  for (const k of [.016,.057,.115]){
    const [x,y,z]=point(k,.38);
    s.stud(x,y,z+.031,.019,.019,.008,bronze);
  }
}

export function buildReaper(body,part){
  const s=new Relief(),shadow=new Relief(),bones=new Relief(),metal=new Relief();
  cloak(s);hood(s,shadow);train(s);
  for(const side of [-1,1]){
    const y=side===1?1.257:2.012;
    sleeve(s,shadow,side,y);grip(bones,side,y);
  }
  scythe(metal);
  shadow.finish(body);
  s.finish(part('trailing-robe',0,zero,'rope'));
  bones.finish(part('bone-grip',0,zero,'skull'));
  metal.finish(part('crescent-blade',0,zero,'mechanism'));
}

export function rigRobe(mesh){
  const g=mesh.geometry,p=g.attributes.position,d=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=1-smooth(y,.016,1.392);
    d[3*i]=r*(.072+.059*Math.sin(x*4+z*5));
    d[3*i+1]=r*.026*Math.sin(6*x+5*z);
    d[3*i+2]=r*.048*Math.sin(5.34*x+6*z-3*y);
  }
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[new p.constructor(d,3)];
  g.computeBoundingSphere();
  mesh.updateMorphTargets();
}
