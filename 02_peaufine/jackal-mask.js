import { Relief } from './woodland-relief.js?v=2';
import { contour, gauss, hue, lerp, line, smooth, tau } from './sculpting.js?v=1';

const ink='#191b20',coal='#292b31',shade='#3c4049',grey='#767a7f',silver='#ada99c';
const brass='#ac8862',gold='#d8bb8b',sun='#f1d6a0',zero=[0,0,0];
const head=[
  [.961,.008,.426,.367],[1.025,.184,.683,.27],[1.116,.263,.797,.141],
  [1.239,.286,.882,.023],[1.357,.327,.963,-.099],[1.488,.374,.906,-.168],
  [1.629,.464,.811,-.259],[1.784,.559,.719,-.366],[1.927,.613,.652,-.434],
  [2.143,.647,.591,-.493],[2.344,.588,.518,-.414],[2.521,.469,.387,-.323],
  [2.659,.271,.241,-.202],[2.703,.005,.018,.006]
];
const surface=[];
const eyeY=x=>1.832+.415*(x-.153);
function carving(x,y){
  const q=Math.abs(x),dy=y-eyeY(q);
  return .058*gauss(q,.092)*gauss(y-1.849,.352)
    -.136*gauss(q-.311,.174)*gauss(dy,.104)
    +.075*gauss(q-.328,.218)*gauss(dy-.147,.071)
    +.051*gauss(q-.416,.152)*gauss(dy+.169,.063)
    +.056*gauss(q-.135,.119)*gauss(y-1.332,.12)
    -.043*gauss(y-1.169-.18*q,.029)*gauss(q,.242);
}
function maskPoint(x,y,lift=0){
  const [w,front,back]=contour(head,y,surface);
  const f=Math.sqrt(Math.max(0,1-(x/w)**2));
  return [x,y,lerp(back,front,.5+.5*f)+carving(x,y)*f+lift];
}
function face(s){
  const ivory=hue('#aba798'),light=hue('#797a79'),dark=hue('#282932'),c=light.clone();
  s.rows(94,94,(t,u,a)=>{
    const y=lerp(.961,2.703,t),[w,front,back]=contour(head,y,surface);
    const x=w*Math.sin(a),f=Math.cos(a),q=Math.abs(x),dy=y-eyeY(q);
    const z=lerp(back,front,.5+.5*f)+carving(x,y)*Math.max(0,f);
    const plane=gauss(q-.348,.308)*gauss(dy-.107,.159);
    c.copy(dark).lerp(light,.12+.31*f*f+.38*plane);
    if(f>0){
      c.lerp(ivory,.579*gauss(q-.152,.184)*gauss(y-1.334,.147));
      c.lerp(dark,.99*gauss(dy,.111)*gauss(q-.306,.228));
      c.lerp(ivory,.25*gauss(q,.13)*gauss(y-1.849,.335));
    }
    s.point(x,y,z,c,.85+.19*t+.064*Math.cos(67*a+.8*y));
  });
  line(s,t=>{
    const x=.524*(t-.5);
    return [...maskPoint(x,1.178+.134*Math.abs(x)-.018*Math.cos(x*18),.015),.005+.012*Math.sin(Math.PI*t)];
  },ink,24);
  s.stud(0,1.373,.98,.163,.108,.071,coal,24,15);
  for(const sign of [-1,1]){
    s.stud(sign*.078,1.377,1.039,.049,.031,.014,ink,12,8);
    s.branch([[0,1.213,.883,.009],[sign*.014,1.307,.997,.018],
      [sign*.059,1.379,1.041,.013],[sign*.118,1.395,1.019,.009]],grey,12,6);
    for(let j=0;j<17;j++){
      const x=.086+.038*(j%5),y=1.251+.028*Math.floor(j/5)+.033*Math.sin(x*17);
      s.stud(...maskPoint(x*sign,y,.002),.005,.006,.005,ink,5,3);
    }
  }
}

// The mask has almond-shaped catchlights between a raised brow and kohl
// trailing down the cheek. Everything follows the relief of the jackal.
function inlay(s,sign,points,c,n=20){
  const path=[];
  for(let j=1;j<points.length;j++){
    const [x0,y0,r0,h0=.019]=points[j-1],[x1,y1,r1,h1=.019]=points[j];
    const steps=Math.ceil(n/(points.length-1));
    for(let i=j===1?0:1;i<=steps;i++){
      const u=i/steps;
      path.push([...maskPoint(sign*lerp(x0,x1,u),lerp(y0,y1,u),lerp(h0,h1,u)),lerp(r0,r1,u)]);
    }
  }
  s.branch(path,c,Math.max(n,path.length),6);
}

function eye(socket,b,sign){
  const point=(t,q,h=0)=>{
    const x=.132+.361*t,y=eyeY(x)+q*.089*Math.sin(Math.PI*t)**.74;
    return maskPoint(x*sign,y,.055+h+.097*Math.sin(Math.PI*t)*(1-.48*q*q));
  };
  const fresh=hue('#dac08e'),shadow=hue('#655040'),c=fresh.clone();
  socket.rows(24,10,(t,u)=>{
    const q=u*2-1;
    c.copy(shadow).lerp(fresh,.92*Math.sin(Math.PI*t)**.5);
    socket.point(...point(t,q),c,1-.45*q);
  },true);
  for(const edge of [-1,1])line(socket,t=>[...point(t,edge,.002),.006+(edge===1?.024:.014)*Math.sin(t*Math.PI)],ink,21);
  const bands=[[0,.177,ink],[.365,.176,ink],[.4,.173,'#69421c'],[.85,.162,'#cf9145'],[1,.132,ink]];
  const colors=bands.map(b=>hue(b[2]));
  socket.rows(bands.length-1,28,(t,u,a)=>{
    const i=Math.round(t*(bands.length-1)),[r,h]=bands[i];
    const x=.304+.063*r*Math.cos(a),y=eyeY(x)+.069*r*Math.sin(a);
    socket.point(...maskPoint(sign*x,y,h),colors[i],1-.38*Math.sin(a));
  });
  socket.stud(...maskPoint(.29*sign,eyeY(.29)+.028,.188),.013,.015,.013,'#fff5d3');
  inlay(b,sign,[[.087,1.957,.008],[.196,2.032,.037],[.412,2.136,.052],[.514,2.137,.021],[.574,2.063,.003]],ink);
  inlay(b,sign,[[.122,2.024,.003],[.261,2.135,.014],[.437,2.177,.018],[.542,2.16,.003]],brass);
  inlay(b,sign,[[.525,2.061,.006],[.47,1.942,.027],[.33,1.797,.034],[.268,1.724,.031],[.264,1.576,.002]],ink);
  inlay(b,sign,[[.492,1.883,.003],[.403,1.784,.02],[.343,1.666,.015],[.332,1.582,.002]],brass);
  inlay(b,sign,[[.132,1.747,.004],[.213,1.822,.024],[.321,1.792,.003]],coal);
}

function ears(s,orn,side){
  const point=(t,q)=>{
    const x=.391+.206*t+.186*q*(1-t**1.29)+.032*Math.sin(6.1*t);
    return [side*x,2.269+1.017*t,.119+.164*q*q*(1-t)+.08*Math.sin(Math.PI*t)-.227*t*t];
  };
  const black=hue(ink),inner=hue('#846c67'),c=black.clone();
  s.rows(34,32,(t,u,a)=>{
    const q=Math.cos(a),[x,y,z]=point(t,q);
    c.copy(black).lerp(inner,Math.max(0,Math.sin(a))*(.56+.13*Math.sin(t*24+3*q)));
    s.point(x,y,z+(Math.sin(a)<0?.326:.021)*Math.sin(a)*(1-t),c,.73+.31*t);
  });
  for(const edge of [-1,1]){
    line(orn,t=>[...point(t,edge),.031*(1-t)+.005],grey,20);
    line(orn,t=>[...point(t*.921,.723*edge),.013-.008*t],brass,19);
  }
  for(let i=0;i<7;i++){
    const q=i/3-.97;
    line(s,u=>{
      const [x,y,z]=point(.134+.517*u,q*(1-u*.17));
      return [x,y,z+.027,lerp(.028,.003,u)];
    },i%2?shade:grey,9,5);
  }
  // Curved, engraved flame-like terminals rising above the ear tips.
  const cap=[[side*.537,2.743,.17,.024],[side*.601,2.987,.108,.031],
    [side*.571,3.204,-.012,.036],[side*.657,3.367,-.044,.002]];
  orn.branch(cap,brass,18,7);
  for(let k=0;k<3;k++)orn.branch([[side*.578,3.017+k*.069,.076,.012],
    [side*(.665+.008*k),3.119+k*.067,.022,.022],[side*(.698-.021*k),3.187+k*.064,-.022,.002]],grey,10,6);
}

function crown(s){
  const base=hue('#383942'),edge=hue('#898476'),c=base.clone();
  s.rows(25,52,(t,u,a)=>{
    const r=Math.sin(Math.PI*t)**.737;
    const x=.493*Math.cos(a)*r,z=.062-.232*Math.sin(a)*r;
    c.copy(base).lerp(edge,.34+.212*Math.sin(15*a));
    s.point(x,2.328+.656*t,z,c,.89+.164*Math.cos(8*a));
  });
  // Three overlapping leaves of the crown with a folded centre rib.
  for(let j=-1;j<=1;j++){
    const point=(t,q)=>{
      const w=(.14-.024*Math.abs(j))*Math.sin(t*Math.PI)**.732;
      const x=j*(.097+.228*t)+w*q;
      return [x,2.455+t*(j?.498:.622),.49-.245*t+.072*(1-q*q)*Math.sin(t*Math.PI)-.047*j*j];
    };
    s.rows(23,12,(t,u)=>{
      const q=2*u-1;
      c.copy(base).lerp(edge,.139+.357*Math.abs(q)+.134*Math.cos(10*q));
      s.point(...point(t,q),c,.863+.211*t);
    },true);
    for(let q of [-1,0,1])line(s,t=>[...point(t,q),.007+.009*Math.sin(Math.PI*t)],q===0?brass:silver,23);
    for(let k=0;k<6;k++)for(const side of [-1,1])line(s,t=>[
      ...point(.14+.105*k+.094*t,t*.938*side),.005-.002*t
    ],grey,7,5);
  }
  const disc=(x,y,r,z)=>{
    s.stud(x,y,z,r,.99*r,.043,ink,18,10);
    s.hoop(x,y,z+.018,r,.015,brass);
    s.hoop(x,y,z+.045,r*.66,.009,silver);
    s.stud(x,y,z+.041,r*.48,r*.507,.023,'#95724e');
  };
  disc(0,1.797,.067,maskPoint(0,1.797,.016)[2]);
  disc(0,2.308,.142,maskPoint(0,2.308,.008)[2]);
  for(const side of [-1,1]){
    inlay(s,side,[[.03,2.12,.009],[.148,2.237,.023],[.195,2.376,.025],[.154,2.509,.008]],brass);
    inlay(s,side,[[.105,2.182,.005],[.25,2.269,.022],[.33,2.416,.012],[.398,2.382,.005]],ink);
    inlay(s,side,[[.014,2.126,.005],[.063,2.005,.025],[.028,1.88,.004]],shade);
    inlay(s,side,[[.13,1.895,.005],[.117,1.704,.026],[.174,1.568,.021],[.148,1.51,.004]],ink);
    for(let k=0;k<7;k++){
      const x=(.21+k*.034)*side,y=2.249+.079*Math.sin(k*.631);
      s.stud(...maskPoint(x,y,.016),.017,.017,.015,k%2?silver:brass);
    }
  }
}

function nemes(s,orn,side){
  const ivory=hue('#b0a797'),night=hue('#2c3139'),c=night.clone(),out=[];
  const panels=[
    [0,.328,.021,.34],[.082,.324,.103,.321],[.27,.363,.146,.306],
    [.755,.484,.192,.215],[1.11,.597,.198,.117],[1.528,.673,.212,.011],
    [2.067,.629,.145,-.065],[2.359,.543,.141,-.058],[2.641,.395,.118,.011],
    [2.784,.177,.032,.041]
  ];
  const point=(t,q,f=1)=>{
    const y=.048+2.736*t,[x,w,z]=contour(panels,y-.048,out);
    const fold=.013*Math.sin(q*11+t*4)+.022*Math.sin(q*5.2-4*t);
    return [side*(x+q*w),y+.052*q-.031*(1-q*q),z+f*(.079+.031*Math.cos(t*5.3)+fold)];
  };
  s.rows(97,29,(t,u,a)=>{
    const q=Math.cos(a),f=Math.sin(a);
    const stripe=t*10.806+.124*Math.sin(q*1.7+4.71*t);
    const band=smooth(Math.cos(stripe*Math.PI),-.16,.12);
    c.copy(ivory).lerp(night,band);
    s.point(...point(t,q,f),c,.75+.143*Math.cos(q*8+2.41*t)+.094*Math.cos(13*stripe));
  });
  for(const q of [-1,1])line(orn,t=>[...point(t,q,0),.009+.011*Math.sin(t*Math.PI)],coal,52);
  for(let i=1;i<10;i++){
    for(const edge of [-1,1])line(orn,u=>{
      const q=u*2-1,k=i-.511;
      const t=(k-.126*Math.sin(q*1.7+4.71*k/10.806)+edge*.037)/10.806;
      const [x,y,z]=point(t,q,Math.sqrt(Math.max(0,1-q*q)));
      return [x,y,z+.005,.005];
    },edge===1?brass:coal,12,5);
  }
}

function collar(s,orn){
  const dark=hue('#34333a'),golden=hue(brass),c=dark.clone();
  s.rows(26,45,(t,u,a)=>{
    const x=Math.cos(a)*(.309+.148*t),r=Math.sin(t*Math.PI);
    const z=-Math.sin(a)*(.177+.149*t);
    c.copy(dark).lerp(golden,.272+.186*Math.sin(t*31.4));
    s.point(x,.44+.928*t-.032*r,z,c,.716+.201*t);
  });
  for(let band=0;band<4;band++){
    const y=.589+.074*band;
    line(orn,t=>{
      const x=2*t-1;
      return [x*.496,y+.226*x*x,.239+.054*band-.162*x*x,band%2?.019:.036];
    },[silver,ink,brass,grey][band],29,7);
  }
  for(let j=-7;j<8;j++){
    const q=j/7;
    orn.stud(q*.429,.761+.163*q*q,.421-.134*q*q,.029,.043,.031,j%2?coal:gold);
  }
  const triangle=(z,r,c,w)=>{
    const p=[[0,.142,z,w],[-.172*r,.143+.391*r,z,w],[.172*r,.143+.391*r,z,w],[0,.142,z,w]];
    for(let j=1;j<p.length;j++)orn.branch([p[j-1],p[j]],c,5,7);
  };
  triangle(.367,1.071,ink,.031);triangle(.393,1.046,brass,.016);
  const c0=hue('#51483e');
  orn.rows(12,8,(t,u)=>orn.point(t*.17*(u*2-1),.142+.412*t,.361+.019*Math.sin(u*Math.PI),c0,.712+.272*t),true);
  orn.hoop(0,.447,.406,.054,.011,silver);
  orn.branch([[-.061,.383,.416,.008],[.059,.383,.416,.008]],gold,4,6);
  orn.branch([[0,.397,.412,.012],[0,.289,.414,.003]],gold,6,6);
  orn.stud(0,.568,.386,.042,.051,.028,brass);
}

export function jackalMask(b,part){
  const skin=new Relief(),eyes=new Relief(),metal=new Relief(),cloth=new Relief();
  face(skin);crown(metal);
  for(const side of [-1,1]){
    eye(eyes,metal,side);ears(skin,metal,side);nemes(cloth,metal,side);
  }
  collar(cloth,metal);
  skin.finish(b);
  metal.finish(part('mask-inlay',0,zero,'mechanism'));
  cloth.finish(part('striped-cloth',0,zero,'rope'));
  eyes.finish(part('jackal-eyes',0,zero,'eye'));
}
