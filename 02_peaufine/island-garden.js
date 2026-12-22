import { Relief } from './woodland-relief.js?v=2';
import { hue, lerp, line, tau } from './sculpting.js?v=1';
import { FoldedPetals, bloomFrame } from './ink-petals.js?v=1';

const wood='#886448',end='#d5b083',knots='#453534',palm='#275047',pine='#4c6850',leaf='#81a373';
const sand='#e7ca9d',warm='#d89069',cream='#ffe1b0',foam='#c4e4dc',teal='#35787a',iron='#23333d',zero=[0,0,0];

function fronds(s,k,phase){
  const green=hue(palm),tips=hue(leaf),shade=hue('#214039'),mix=green.clone();
  for(let j=0;j<16;j++){
    const a=2.4*j+.239*Math.cos(13*j)+phase,dx=Math.cos(a),dz=Math.sin(a);
    const L=k*(.913+.15*Math.sin(j*19.331))*(j<4?.624:1);
    const rise=j<4?.68-.097*j:j<10?.264-.109*(j-4):-.344-.092*(j-10);
    const curl=.286+.195*Math.cos(12.025*j),width=k*(.154+.036*Math.sin(4.148*j));
    const at=(t,q=0)=>{
      const d=L*t,drift=.148*L*Math.sin(2.415*t+.2*j)*t;
      return [d*dx-dz*(q+drift),k*(rise*t+curl*Math.sin(Math.PI*t))-.47*Math.abs(q),d*dz+dx*(q+drift)];
    };
    line(s,t=>[...at(t),.003+.023*k*(1-t)],j%3?pine:knots,17,6);
    for(const side of [-1,1]){
      for(let i=0;i<19;i++){
        const f=.049+.0476*i+.012*side,L0=width*Math.sin(Math.PI*f)**.69*(.838+.237*Math.cos(i*3.591+4*j));
        const g=.029+.011*Math.sin(i*7.77+j*3.345);
        // A curved midrib and two sloping halves meet the rachis.
        s.rows(4,2,(t,u)=>{
          const v=f+L0*(.841*t+.147*t*t)+(2*u-1)*g*(1-t**3);
          const [x,y,z]=at(v,side*L0*(1.19*t+.081*Math.sin(t*3)));
          mix.copy(green).lerp(i%3?tips:shade,.219+.357*t+.16*Math.cos(i*17.124));
          const fold=.022*Math.abs(u-.5)*k;
          s.point(x,y-k*(.065*t*t+.023*Math.cos(i*14.16)*t)-fold,z,mix,.787+.346*u+.071*Math.cos(j*6.09));
        },true);
      }
    }
  }
}

function palmTree(s,part,side){
  const tall=side===-1,k=tall?1:.76;
  const root=tall?[-.421,.264,-.063]:[-.189,.229,-.188];
  const crown=tall?[-.526,2.547,-.057]:[.689,1.696,-.219];
  const trunk=(t,r,a)=>{
    const x=lerp(root[0],crown[0],t)+.183*Math.sin(t*Math.PI);
    const z=lerp(root[2],crown[2],t)+.09*Math.sin(t*4.12)*Math.sin(t*Math.PI);
    return [x+r*Math.cos(a),lerp(root[1],crown[1],t),z-r*Math.sin(a)];
  };
  const paint=[knots,wood,end,wood].map(hue),rings=tall?24:17;
  s.rows(rings*4,14,(t,u,a)=>{
    const idx=Math.round(t*rings*4)%4;
    const d=k*(.067+.062*(1-t)**2+.01*Math.cos(a*5+t*3.43));
    const h=(.003*Math.sin(3*a+9*t)+.003*Math.cos(9*a-6*t))*Math.sin(Math.PI*t);
    const r=d+[.005,.012,.009,.003][idx];
    s.point(...trunk(t+h,r,a),paint[idx],.681+.231*t+.151*Math.sin(a*3.32));
  });
  for(let j=0;j<8;j++){
    const a=tau*j/8;
    line(s,t=>[...trunk(.079*(1-t),.103+.237*t,a+.356*t),.066*(1-t)+.003],wood,9,6);
  }
  const leaves=new Relief();
  fronds(leaves,k,side*.82);
  for(let j=0;j<8;j++){
    const a=2.4*j;
    leaves.stud(Math.cos(a)*.116*k,(-.068+.082*Math.cos(8*j))*k,.124*k*Math.sin(a),
      .075*k,.101*k,.071*k,j%3?'#94693f':'#c29a56',10,6);
  }
  leaves.finish(part('palm-crown',side,crown,'forest'));
}

function shore(s,part){
  const shore=new Relief(),wet=hue('#b19371'),base=hue(sand),shallow=hue(foam),deep=hue(teal),mix=wet.clone();
  const beach=(a,d)=>[1.303*Math.cos(a)*d,.145+.196*(1-d*d)+.058*Math.cos(4*a)*d+.029*Math.sin(13*a)*d*d,
    .769*Math.sin(a)*d+.062*Math.sin(5*a)*d];
  s.rows(13,72,(t,u,a)=>{
    const d=1.008-t;
    s.point(...beach(a,d),mix.copy(wet).lerp(base,.29+.63*t),.927+.061*Math.cos(41*a+23*t));
  });
  s.rows(5,72,(t,u,a)=>{
    const [x,y,z]=beach(a,1);
    s.point(x*(1-t*.19),y*(1-t)+.021*t,z*(1-t*.21),wet,.891-.458*t);
  });
  const surf=(t,u)=>{
    const x=1.591*(t-.5),h=Math.sin(t*Math.PI)**.595;
    return [x-.113,.289+.017*Math.sin(21*t+5*u)+.011*Math.cos(14*u+31*t)-u*.137,
      .28+h*(.293+.347*u+.059*Math.cos(t*11.41))];
  };
  shore.rows(38,10,(t,u)=>{
    shore.point(...surf(t,u),mix.copy(shallow).lerp(deep,.123+.807*u),.969+.132*Math.sin(t*21+u*7.96));
  },true);
  for(let i=0;i<3;i++){
    line(shore,t=>{
      const [x,y,z]=surf(t,.151+.219*i+.058*Math.cos(19.77*t+.14*i));
      return [x,y+.018,z,.002+.015*Math.sin(Math.PI*t)**.61*(.63+.3*Math.cos(t*46+i))];
    },foam,44,6);
  }
  shore.finish(part('island-tide',0,zero,'fish'));
  for(let i=0;i<47;i++){
    const a=i*2.391,d=.463+.501*Math.abs(Math.cos(25*i)),r=.009+.023*Math.sin(i*7.331)**4;
    s.stud(...beach(a,d),r,r*.705,r*.946,i%2?knots:cream,6,4);
  }
}

function signs(s,part){
  const sign=new Relief();
  sign.branch([[-.254,.288,.146,.036],[-.211,.878,.113,.031],[-.196,1.337,.117,.023]],knots,9,7);
  for(let j=0;j<3;j++){
    const a=[-.082,-.295,-.036][j],side=j===1?-1:1;
    const x=-.213+j*.022,y=1.212-.231*j;
    const pos=(u,v,w)=>[x+side*u*Math.cos(a)-v*Math.sin(a),y+side*u*Math.sin(a)+v*Math.cos(a),.206+w];
    const timber=hue(j===1?wood:end),edge=hue(knots),glint=hue(cream);
    const outline=[[-.407,-.072],[-.329,-.08],[-.182,-.073],[.277,-.083],[.284,-.104],
      [.453,0],[.277,.109],[.262,.074],[.074,.082],[-.307,.079],[-.402,.084],[-.367,.029],[-.411,.024]];
    sign.rows(5,outline.length,(t,u)=>{
      const [x,y]=outline[Math.round(u*outline.length)];
      const i=Math.round(t*5),d=[0,.978,1,1,.942,0][i];
      sign.point(...pos(x*d,y*d,[-.06,-.057,-.047,.006,.014,.015][i]),i===3?glint:i<3?edge:timber);
    });
    // Keep the cut grain and iron nails, leaving the tiny names on the photograph.
    for(let i=0;i<6;i++){
      line(sign,t=>[...pos(-.351+t*(.659+.038*Math.cos(11*i)),(i-2.45)*.021+.006*Math.sin(i*2.4+t*12),.017),
        .002+.003*Math.sin(Math.PI*t)**2],i%2?knots:wood,13,5);
    }
    for(const i of [-1,1])sign.stud(...pos(-.027,.048*i,.023),.014,.014,.009,iron,6,4);
  }
  sign.finish(part('driftwood',0,zero,'windmill'));
  const x=-1.021,y=.652,z=.041;
  const base=hue(cream),rim=hue(teal);
  const at=(t,d,f)=>[x-.113*t+d,y+.582*t,z+f];
  s.rows(27,18,(t,u,a)=>{
    const q=2*t-1,r=.144*(.991-.619*q*q)*Math.sin(Math.PI*t)**.312;
    s.point(...at(q,r*Math.cos(a),.27*r*Math.sin(a)),Math.abs(Math.cos(a))>.815?rim:base,.841+.112*Math.sin(a));
  });
  line(s,t=>[...at(-1+2*t,0,.041*Math.sin(Math.PI*t)**.418),.008],wood,26,6);
  for(const h of [.373,.464,.51]){
    line(s,t=>[...at(h-.177*t,(t-.5)*.237,.042*Math.sin(t*Math.PI)**.424),.012],h<.45?warm:teal,15,5);
  }
}

function plumeria(b,part){
  const stems=new Relief();
  const petals=new FoldedPetals();
  for(const [x,y,z,k,start] of [[.938,1.086,.15,.391,.133],[.566,.739,.426,.332,-.61],[.977,.383,.362,.279,.912]]){
    const at=bloomFrame([x,y,z],.106,.074,start);
    for(let i=0;i<5;i++){
      const a=tau*i/5;
      petals.blade(at,{angle:a,length:k,width:k*.396,z:.009*i,rise:.194+.177*Math.cos(4*i),
        tilt:.417,cup:.473,curl:.08,sweep:.34,flare:.72,power:.481,ruffle:.026,outline:.314,
        base:i%2?'#d47e39':'#f9b747',tip:i%3?'#ffdacf':'#fffcdf',steps:17,sides:16});
    }
  }
  for(let j=0;j<8;j++){
    const y=.327+.109*j,a=.497+.633*Math.sin(j*10.63);
    petals.blade(bloomFrame([.717+.09*Math.sin(j*3),y,-.124]),{angle:j<2?2.594+.312*j:a,
      length:.676+.117*Math.cos(5.32*j),width:.112,rise:.092,tilt:.328,base:iron,tip:palm,sweep:.12,cup:.331});
  }
  stems.branch([[.856,.174,.116,.047],[.702,.501,.223,.035],[.824,.833,.181,.029],
    [.938,1.086,.15,.018]],palm,17,7);
  stems.branch([[.713,.53,.203,.026],[.587,.608,.303,.021],[.566,.739,.426,.013]],pine,11,6);
  stems.branch([[.716,.393,.197,.021],[.828,.435,.256,.018],[.977,.383,.362,.015]],pine,11,6);
  for(const [x,y,z] of [[.938,1.086,.15],[.566,.739,.426],[.977,.383,.362]]){
    for(let j=0;j<7;j++){
      const d=.017*Math.sqrt(j/7);
      stems.stud(x+d*Math.sin(2.391*j),y+d*Math.cos(2.391*j),z+.055,.013,.013,.022,j%2?cream:warm,7,4);
    }
  }
  stems.finish(part('leaf-ribs',0,zero,'forest'));
  petals.attach(b,.42);
}

// Miniature airliner seen from below. The profile narrows at the nose and
// tail, with swept wings and two nacelles modelled around the same axis.
function flight(b,part){
  const s=new Relief(),trail=new Relief();
  const jet=hue('#354958'),rim=hue('#91abb4');
  const profile=[[-.437,.013],[-.361,.03],[-.263,.049],[-.154,.057],[.173,.057],[.248,.053],[.312,.039],[.357,.019],[.368,.002]];
  s.rows(profile.length-1,20,(t,u,a)=>{
    const [x,r]=profile[Math.round(t*(profile.length-1))];
    s.point(x,r*Math.cos(a),r*Math.sin(a),jet,.817+.16*Math.sin(a));
  });
  for(const side of [-1,1]){
    for(const [x,w,L] of [[.021,.205,.413],[-.327,.123,.167]]){
      s.rows(13,10,(t,u,a)=>{
        const d=.5*w*(1-.757*t);
        s.point(x-.437*t*L+d*Math.cos(a),side*t*L,.018*Math.sin(a)*(1-.574*t)-.068*t*t,Math.cos(a)>.837?rim:jet);
      });
    }
    s.branch([[-.019,side*.164,.014,.034],[.011,side*.164,.049,.041],[.097,side*.164,.054,.034]],iron,11,10);
    s.stud(.092,side*.164,.055,.019,.032,.032,'#799199',8,6);
    s.stud(.106,side*.164,.056,.01,.022,.022,iron,8,6);
    for(let j=0;j<11;j++)s.stud(-.219+.043*j,.036*side,.043,.008,.007,.007,cream,6,4);
  }
  s.branch([[-.362,.005,-.021,.043],[-.431,.002,-.161,.005]],iron,8,6);
  s.finish(b);
  for(let j=0;j<8;j++){
    const f=t=>[-1.291+t*1.786,1.45+1.465*t+.128*Math.sin(t*6.5),-.46,.012];
    const start=j/8;
    trail.branch([f(start),f(start+.071)],knots,4,5);
  }
  trail.finish(part('flight-path',0,zero,'mechanism'));
}

export function island(b,part,code){
  if(code==='plane'){flight(b,part);return;}
  if(code==='flower'){plumeria(b,part);return;}
  const s=new Relief(),coast=new Relief();
  shore(coast,part);
  coast.finish(part('island-sand',0,zero,'skull'));
  signs(s,part);
  for(const side of [-1,1])palmTree(s,part,side);
  s.finish(b);
}

export function bankPlane(obj,t){
  const v=.137*Math.sin(.703*t);
  obj.position.set(.861+v,3.037+.093*Math.sin(.703*t+.21),-.279+.121*Math.sin(t*.619));
  obj.rotation.set(.246+.231*Math.sin(t*.842),-.164,.468+.092*Math.cos(.703*t));
}
