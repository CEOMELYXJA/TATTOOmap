import * as THREE from 'three';
import { Brush } from './wild-coat.js?v=1';
import { Relief } from './woodland-relief.js?v=2';

const smooth=THREE.MathUtils.smoothstep;
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const sq=x=>x*x,bell=(x,r)=>Math.exp(-sq(x/r));
const tone=c=>new THREE.Color(c);
function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
const palette={
  guardian:['#231b1e','#45302a','#644533','#8e633e','#b68a61','#d8b487'],
  crowned:['#282530','#403d41','#605c61','#766e6c','#968f84','#c1b7ac'],
  windswept:['#331f1e','#593526','#835337','#9e6b45','#b88b57','#dfb378']
};

// The base falls over the shoulder, narrows at the jaw, and parts at the
// crown. Its azimuth is also the comb direction of every lock above it.
export function maneLocks(b,variant){
  const dark=variant==='guardian',royal=variant==='crowned',breeze=variant==='windswept';
  const colors=(palette[variant]||palette.windswept).map(tone);
  const rng=random(royal?55431:dark?535733:8936);
  const compact=globalThis.matchMedia?.('(pointer: coarse)').matches;
  const surface=new Relief(),brush=new Brush(),n=v(),p=v(),q=v(),root=v(),mix=tone(0);
  const cx=.462,cy=1.808;
  function coat(a,u){
    const s=Math.sin(a),c=Math.cos(a),depth=Math.sin(u),x=Math.cos(u);
    const sway=.034*Math.sin(6*a+2*u)+.018*Math.sin(13*a-3*u)+.014*Math.cos(21*a+u);
    const tuft=.047*Math.sin(3*a-.48*u)+.023*Math.cos(5*a+u);
    const ry=(c>0?(royal?.623:dark?.708:.645):dark?.894:.738)+sway;
    const rz=(dark?.73:royal?.763:.632)+tuft;
    const y=cy+ry*c*depth+.065*x;
    root.set(cx+x*(.582+tuft)+.176*c*depth+.045*Math.sin(3*a)*depth,
      y,rz*s*depth+(breeze?.071:0)*c*c*depth);
    n.set(x/.578,c*depth/ry,s*depth/rz).normalize();
  }
  surface.rows(35,69,(t,_,a)=>{
    coat(-a,Math.PI*(.001+.998*t));
    const shine=.156+.51*smooth(root.y,1.13,2.47);
    const grain=.109*Math.cos(16*a+4*t)+.086*Math.sin(49*a-6*t);
    mix.copy(colors[1]).lerp(colors[3],shine);
    surface.point(root.x,root.y,root.z,mix,.833+grain);
  });
  surface.finish(b);

  // Soft, uneven layers of long locks and lighter flyaways. A stable
  // fraction stays at every distance to preserve the shoulder silhouette.
  const dir=v(),left=v(),root2=v();
  const total=compact?1380:2160;
  for(let i=0;i<total;i++){
    const a=i*2.399963+.036*rng(),sign=Math.sin(a)>0?1:-1;
    const u=Math.acos(1-2*(i+.5)/total);
    coat(a,u);
    const {x,y,z}=root;
    if(x>.76&&y>1.686&&Math.abs(z)<.241)continue;
    if(y<1.059&&Math.abs(z)<.23)continue;
    const lift=smooth(y,1.97,2.47),front=smooth(x,.27,.864);
    const wisp=i%4<2,phase=.52*Math.sin(a*4.5+u*2.64);
    const flow=breeze?.83:dark?.426:.287;
    dir.set(-.27-.824*lift+.19*front,-1+1.193*lift,
      sign*(.064+.33*front+.17*lift)+flow*(lift+.21)+phase*.327);
    dir.addScaledVector(n,-.79*dir.dot(n));
    if(dir.lengthSq()<.005)continue;
    dir.normalize();
    left.crossVectors(n,dir).normalize();
    const height=dark?.416:royal?.369:.331;
    const length=height*(.563+.78*rng())*(wisp?1.148:1);
    const width=(wisp?.009:.031)*(1.05+rng()*.92);
    const bend=(.108*phase+.04*Math.sin(6.5*a+u*3.)+.093*(rng()-.51));
    const lighter=.58*lift+.212*front+.183*Math.sin(a*5.9+u*3.31);
    const colour=Math.min(4,Math.max(0,Math.floor(1.38+lighter*2.31+1.53*(rng()-.5))));
    mix.copy(colors[colour]).lerp(colors[colour+1],rng()*.67);
    root.addScaledVector(n,-.011);
    p.copy(root).addScaledVector(dir,.49*length).addScaledVector(n,.092+.071*rng()).addScaledVector(left,bend);
    q.copy(root).addScaledVector(dir,length).addScaledVector(n,.068+.091*rng()).addScaledVector(left,-bend*.79);
    q.y-=(.055+.069*rng())*(1-.68*lift);
    q.z+=flow*.084;
    brush.add(root,p,q,n,width,mix,wisp?3:5,wisp?1+Math.floor(rng()*24):0,.394);
    if(!wisp&&i%3===0){
      root2.copy(root).addScaledVector(left,width*.82);
      p.addScaledVector(n,.022);q.addScaledVector(dir,.056).addScaledVector(left,-.047);
      brush.add(root2,p,q,n,width*.19,colors[colour+1],4,1+i%24);
    }
  }
  // Sweep the front edge out of the eyes and into a fringe under the jaw.
  // The crowned portrait leaves a lower saddle for the metal band.
  for(const s of [-1,1]){
    const count=compact?332:491;
    for(let i=0;i<count;i++){
      const t=(i+rng())/count,side=Math.sin(t*Math.PI),down=smooth(t,.18,.88);
      const a=t*2.72-.022,sg=Math.sin(a),cg=Math.cos(a);
      const rise=breeze?.156:dark?.109:.078;
      const r=.343+.091*rng();
      const h=.411*cg-.085*down;
      const z=r*sg;
      const x=.91+.423*Math.sqrt(Math.max(.029,1-sq(z/.452)-sq(h/.457)));
      root.set(x-.032,1.991+h,s*z);
      n.set(.79,cg*.69,s*sg).normalize();
      const drop=(.103+.142*rng())*down;
      const back=(.161+.155*rng())*(.75+.415*side);
      const drift=.093+.12*rng()+.047*side;
      const flick=.067*Math.sin(7.4*t+.56*s);
      const swept=breeze?.089*(1-down):0;
      p.set(x+.02-.052*down,root.y+(rise+.058*rng())*(1-down)-drop*.25,
        s*(z+drift)+swept*.51);
      q.set(x-back,root.y-drop-.106*side+flick+rise*(1-down),
        s*(z+drift+.112+flick)+swept);
      if(royal&&root.y>2.267&&Math.abs(z)<.297)continue;
      const k=Math.max(1,Math.min(4,Math.floor(4.47-2*down+.746*Math.cos(23*t)+rng()-.43)));
      mix.copy(colors[k]).lerp(colors[k+1],rng()*.47);
      brush.add(root,p,q,n,.009+rng()*.024,mix,5,i%3?1+i%24:0,.312);
    }
  }
  brush.finish(b);
}


// Paint the sculpted skull itself. The dark canthus and warm frontal ridges
// blend into a pale muzzle, with the juvenile's rosettes fading at the sides.
export function faceContour(b,cub,variant){
  const dark=variant==='guardian',grey=variant==='crowned';
  const m=tone(grey?'#49454a':dark?'#53372a':'#86532e');
  const bone=tone(grey?'#dad2c9':'#f2ce92'),velvet=tone(grey?'#615d5f':'#74452c');
  const c=tone(0),p=b.positions;
  for(let j=0;j<p.length;j+=3){
    const x=p[j],y=p[j+1],z=Math.abs(p[j+2]);
    if(x<.462||y<1.58)continue;
    const w=smooth(x,.62,1.12);
    const nose=bell(z,.135)*bell(y-2.084,.208);
    const eye=bell(z-.206,.131)*bell(y-2.086,.091);
    const brow=bell(z-.207,.198)*bell(y-2.128-.224*z,.047);
    const patch=bell(z-.257,.114)*bell(y-1.987,.063);
    const edge=bell(z-.185-.106*Math.cos((y-1.823)*11),.055)*bell(y-1.927,.137);
    const t=bell(z-.106,.055)*bell(y-2.259,.173);
    const channel=bell(z-.066-.523*(y-2.124),.032)*bell(y-2.205,.105);
    const upper=bell(y-2.294+.476*z,.031)*bell(z-.184,.094);
    const mask=bell(z-.227,.204)*bell(y-2.084,.165);
    const temple=bell(z-.267+.68*(y-2.21),.033)*bell(y-2.231,.12);
    c.fromArray(b.colors,j);
    c.lerp(m,Math.min(.922,w*(.818*eye+.712*edge+.27*t+.32*nose+.59*mask+.69*temple+.479*channel+.33*upper+(dark?.186:0))));
    c.lerp(bone,w*(.298*brow+.467*patch));
    const hue=.804+.048*Math.sin(15*y+17*z)+.056*Math.sin(35*z+21*y);
    if(cub){
      const spot=bell(.5-Math.abs((z*11.7+3.73*y)%1-.5),.218)*bell(y-2.259,.116);
      c.lerp(velvet,.83*spot);
    }
    c.multiplyScalar(hue).toArray(b.colors,j);
    p[j]+=(.06*brow-.019*eye+.011*t+.067*nose)*w;
  }
}

export function facialFur(b,cub,variant){
  const grey=variant==='crowned',dark=variant==='guardian',rnd=random(cub?416:grey?413:dark?931:275);
  const palette=(grey?['#5f5d5e','#8e8985','#a5a29d','#dedad1']:dark?
    ['#5e3827','#865435','#ad8051','#dfbf8d']:['#7e5033','#a97842','#d7a364','#efd4a5']).map(tone);
  const brush=new Brush(),p=v(),q=v(),r=v(),n=v(),c=tone(0);
  const reach=cub?-.041:0,baseY=1.705-(dark?.132:grey?.092:0);
  function lock(s,x,y,z,dx,dy,dz,lift,width,light,layer){
    p.set(x,y,z*s);n.set(.92,1.57*(y-2.03),z*s*2.81).normalize();
    q.set(x+.48*dx+lift,y+.42*dy+.007,s*(z+.55*dz));
    r.set(x+dx,y+dy,s*(z+dz));
    c.copy(palette[light]).multiplyScalar(.78+.42*rnd());
    brush.add(p,q,r,n,width,c,3,layer,.197);
  }
  const sparse=globalThis.matchMedia?.('(pointer: coarse)').matches;
  for(const s of [-1,1]){
    // Pale lashes and a fine ridge of swept fur around each orbital arch.
    for(let i=0;i<(sparse?119:183);i++){
      const u=rnd(),z=.083+.249*u,y=2.139+.056*Math.sin(u*2.18)+.034*rnd();
      const x=.91+.449*Math.sqrt(Math.max(.04,1-sq((y-1.99)/.443)-sq(z/.445)));
      lock(s,x-.009,y,z,-.03-.053*u,.01+.036*rnd(),.064+.04*rnd(),.027,
        .0016+.0031*rnd(),i%12===0?3:i%4?1:2,1+i%24);
    }
    for(let i=0;i<(sparse?171:284);i++){
      const a=.61+2.21*rnd(),z=.29+.105*Math.sin(a)*rnd(),y=1.98+.256*Math.cos(a);
      const x=.91+.436*Math.sqrt(Math.max(.079,1-sq((y-1.99)/.449)-sq(z/.431)));
      const t=(a-.56)/2.31;
      lock(s,x,y,z,-.065-.061*rnd(),-.049-.104*t,.071+.065*rnd(),.039,
        .0031+.0051*rnd(),t>.424?i%3+1:i%2+1,i%3?1+i%24:0);
    }
    for(let i=0;i<(sparse?125:208);i++){
      const a=rnd()*1.447,z=.17*Math.sin(a),h=(-.094-.673*rnd())*Math.sqrt(1-sq(z/.198));
      const x=1.267+reach+.224*Math.sqrt(Math.max(.01,1-sq(z/.201)-h*h))+.023*h;
      const y=baseY+.129*h+.015*sq(z/.19);
      const len=(cub?.029:dark?.091:grey?.086:.071)*(.53+rnd()*.88)*(1-.53*z/.17);
      lock(s,x-.003,y,z,-.016-.067*rnd(),-len,.008+.038*rnd()+.25*z,
        cub?.017:.031,.002+.005*rnd(),i%5===0?2:3,i%2?1+i%24:0);
    }
    for(let i=0;i<(sparse?212:324);i++){
      const a=rnd()*1.488,dy=(rnd()-.5)*.165;
      const f=Math.sqrt(1-sq(dy/.118)),z=.115+.159*Math.sin(a)*f;
      const x=1.37+reach+.171*Math.cos(a)*f;
      lock(s,x-.008,1.873+dy,z,-.009-.019*rnd(),(rnd()-.69)*.041,.021+.037*rnd(),.012,
        .0016+.0027*rnd(),i%5?3:2,1+i%24);
    }
  }
  brush.finish(b);
}

// The guarding adult has a wider aperture, the royal portrait shows the
// upper teeth above a lower lip, and the cub has a short, closed jaw.
export function lowerJaw(b,cub,variant){
  const grey=variant==='crowned',dark=variant==='guardian',open=grey||dark;
  const silk=grey?'#c6bfb5':cub?'#f5dca2':'#d8b784',lip=grey?'#322e33':'#352327';
  const gum=grey?'#73665f':'#935755',ivory=grey?'#dedacf':'#f6dcb1';
  const reach=cub?-.041:0,drop=dark?.132:grey?.092:0;
  const s=new Relief(),m=tone(silk),mouth=tone('#21171b');
  const low=1.705-drop;
  s.rows(16,38,(t,u,a)=>{
    const h=Math.sin((t-.5)*Math.PI),r=Math.sqrt(1-h*h);
    const x=1.267+reach+.224*r*Math.cos(a)+.023*h;
    const z=-.201*r*Math.sin(a);
    s.point(x,low+.112*h+.022*sq(z/.19)-.038*(1-Math.cos(a))*r,z,m,.697+.23*r+.068*Math.cos(a*4.));
  });
  if(open){
    s.rows(14,32,(t,u,a)=>{
      const h=Math.sin((t-.5)*Math.PI),r=Math.sqrt(1-h*h);
      s.point(1.325+.176*r*Math.cos(a),1.77-.49*drop+.135*h,-.208*r*Math.sin(a),mouth,.81-.21*h);
    });
    s.stud(1.427,low+.104,0,.084,.026,.116,grey?'#8b7b73':'#bc7770',22,7);
    s.branch([[1.506,low+.112,0,.003],[1.488,low+.129,0,.005],[1.421,low+.126,0,.002]],gum,8,5);
    for(const d of [-1,1]){
      s.branch([[1.475,1.813,.121*d,.031],[1.502,1.763,.12*d,.026],
        [1.501,1.744-.481*drop,.114*d,.015],[1.49,1.742-.650*drop,.106*d,.003]],ivory,15,10);
      s.branch([[1.467,low+.092,.135*d,.021],[1.495,low+.124,.145*d,.016],
        [1.486,low+.156,.145*d,.002]],ivory,9,8);
      for(let i=0;i<3;i++){
        const z=d*(.016+i*.029),x=1.504-.012*i;
        s.stud(x,1.789-.011*i,z,.021,.027,.018,ivory,9,6);
        s.stud(x-.014,low+.119,z,.015,.019,.016,ivory,9,5);
      }
      s.branch([[1.492,low+.064,0,.01],[1.478,low+.077,.109*d,.018],
        [1.426,low+.106,.17*d,.015],[1.368,1.809,.237*d,.006]],lip,15,7);
    }
  }else{
    s.stud(1.351+reach,1.783,0,.146,.037,.171,lip,20,8);
  }
  s.finish(b);
}

// Build the markings into the actual relief and grow the short fur out
// of its displaced surface. Leave the moist rims and whisker pads bare.
export function lionessCoat(b){
  const p=b.positions,c=b.colors,brush=new Brush(),rng=random(89617);
  const ink=tone('#343339'),gesso=tone('#eee5d8'),graphite=tone('#747071');
  const m=tone(0),col=tone(0),r=v(),bend=v(),tip=v(),n=v(),dir=v();
  const sparse=globalThis.matchMedia?.('(pointer: coarse)').matches;
  for(let i=0;i<p.length;i+=3){
    const x=Math.abs(p[i]),y=p[i+1],z=p[i+2],s=p[i]<0?-1:1;
    const orbit=bell(x-.261,.182)*bell(y-1.446,.127);
    const arch=bell(x-.242,.224)*bell(y-1.507-.21*x,.081);
    const nose=bell(x,.115)*bell(y-1.287,.239);
    const temples=bell(x-.39,.165)*bell(y-1.281,.102);
    const blaze=bell(x-.152-.64*sq(1.488-y),.053)*bell(y-1.31,.185);
    const fringe=bell(x-.427+.56*(y-1.598),.076)*bell(y-1.65,.174);
    const inner=bell(x-.092+.182*Math.cos(3.7*y),.039)*bell(y-1.706,.178);
    const side=bell(x-.52,.06)*bell(y-1.44,.326);
    const front=smooth(z,.075,.309),frost=bell(y-.976,.233)*smooth(z,.27,.432);
    const cheek=bell(x-.417+.304*(1.33-y),.084)*bell(y-1.16,.296);
    const streak=bell(x-.32+1.058*(y-1.59),.027)*bell(y-1.716,.076);
    const shadow=front*(.972*orbit+1.12*blaze+1.19*fringe+.72*inner+.85*side+.97*cheek+.71*streak);
    m.fromArray(c,i).lerp(graphite,.33+.17*Math.cos(x*19+y*11));
    m.lerp(ink,Math.min(shadow,.96)).lerp(gesso,Math.min(.796,
      .41*frost+front*(.48*arch+.136*nose+.62*temples)));
    m.multiplyScalar(.704+.107*Math.sin(9.13*y+14.82*x)+.093*Math.cos(27*x-23*y));
    m.toArray(c,i);
    // Narrow the lower jaw at the cheeks, keeping the whisker pads in place.
    const width=(1-.39*(1-smooth(y,.817,1.377))*(1-frost))*(1-.133*smooth(y,1.42,1.962));
    p[i+1]-=.031*(1-smooth(y,.891,1.217));
    p[i]*=width;
    const depth=z+front*(.126*nose+.036*arch-.021*orbit+.062*temples-.032*side);
    p[i+2]=depth;
    if(z<-.14||y<.769||orbit>.26||frost>.26)continue;
    if(rng()>(sparse?.287:.50))continue;
    const a=1-smooth(y,1.204,1.76),edge=smooth(x,.342,.627);
    n.set(s*x*1.67,(y-1.26)*1.36,z*2.39).normalize();
    dir.set(s*(.28+edge*.44),.72-a*1.437-edge*.38,-.28);
    dir.addScaledVector(n,-dir.dot(n)).normalize();
    const u=rng()-.5,w=rng()-.5,z0=rng(),light=.695+.463*z0;
    const length=(.054+edge*.042+.075*a*edge)*(.51+.69*rng());
    r.set(p[i]+.033*u,p[i+1]+.031*w,depth-.009);
    bend.copy(r).addScaledVector(n,.019+.027*rng()).addScaledVector(dir,length*.55);
    bend.y+=.022*edge;
    tip.copy(r).addScaledVector(dir,length).addScaledVector(n,.016+.012*rng());
    tip.x+=.032*w;tip.y+=.045*u-.031*edge;
    col.copy(m).multiplyScalar(light);
    brush.add(r,bend,tip,n,.0036+.0079*rng(),col,3,edge>.642&&z0<.426?0:1+Math.floor(24*rng()),.21);
  }
  brush.finish(b);
}

// Rounded ear tips lean outwards. The front wall rolls into a shaded
// concha, with a paler fold of cartilage and soft tufts along the lip.
export function lionessEar(s,d){
  const outer=tone('#727074'),inside=tone('#29292e'),edge=tone('#b0aba5'),c=tone(0);
  const ear=(t,k)=>{
    const w=.216*Math.sin(Math.PI*t)**.512*(1.254-.664*t),x=.416+.144*t;
    const y=1.547+.583*t;
    const z=.036+.058*k-.022*t+.023*Math.cos(t*5);
    return [d*(x+k*w),y,z];
  };
  s.rows(29,30,(t,u,a)=>{
    const k=Math.cos(a),h=-d*Math.sin(a),p=ear(t,k);
    const lip=smooth(Math.abs(k)+.22*t,.57,1.07),f=Math.sin(Math.PI*t)**.56;
    const hollow=smooth(t,.19,.58)*(1-smooth(t,.843,.997));
    const z=p[2]+f*(.146*h-.144*Math.max(h,0)**2*hollow);
    c.copy(outer).lerp(inside,Math.max(0,h)*hollow).lerp(edge,lip*.58);
    s.point(p[0],p[1],z,c,.81+.18*Math.sin(13*t+6*a));
  });
  for(const side of [-1,1]){
    const path=[];
    for(let i=0;i<=12;i++){
      const t=.195+i*.0666,p=ear(t,side*.831);
      path.push([p[0],p[1],p[2]+.064*Math.sin(t*Math.PI),.012+.019*Math.sin(t*Math.PI)]);
    }
    s.branch(path,side>0?'#595660':'#bcb6ac',17,7);
    for(let j=0;j<46;j++){
      const t=.219+.729*j/46;
      const [x,y,z]=ear(t,side*.793),v=.056+.074*Math.sin(7.55*j)**2;
      const k=v*d*side;
      s.branch([[x,y,z+.058,.006],[x-k*.432,y+.031,z+.07,.008],
        [x-k*.88,y-.026+.047*Math.cos(j*4.76),z+.044,.0003]],
        j%5===0?'#cdcbc6':j%3?'#888487':'#666365',4,4);
    }
  }
}
