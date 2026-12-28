import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { contour, gauss, hue, lerp, smooth, tau } from './sculpting.js?v=1';

const ink='#191720',bone='#c2b094',edge='#eddbbb',old='#857360',warm='#be8657';
const dome=[
  [-.55,.046,.511,.408],[-.498,.251,.554,.212],[-.437,.343,.568,.123],
  [-.316,.389,.576,.064],[-.258,.451,.55,-.139],[-.202,.57,.526,-.456],
  [-.14,.625,.535,-.537],[-.053,.616,.532,-.622],[.105,.581,.532,-.685],
  [.226,.59,.548,-.703],[.336,.63,.574,-.724],[.499,.64,.545,-.705],
  [.701,.581,.441,-.609],[.849,.47,.287,-.503],[.97,.234,.106,-.311],[1,.002,-.109,-.113]
];

export function joinRelief(s,out,center,scale,rotation){
  const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));
  const p=new THREE.Vector3(),at=out.positions.length/3;
  for(let i=0;i<s.positions.length;i+=3){
    p.set(s.positions[i]*scale[0],s.positions[i+1]*scale[1],s.positions[i+2]*scale[2]).applyQuaternion(q);
    out.positions.push(p.x+center[0],p.y+center[1],p.z+center[2]);
    out.colors.push(s.colors[i],s.colors[i+1],s.colors[i+2]);
  }
  for(const i of s.indices)out.indices.push(at+i);
}

// Model distinct orbital widths, temporal hollows, zygomatic arches,
// nasal apertures and a separate mandible on the same continuous skull.
export function skull(out,center,size,rotation,kind){
  const s=new Relief(),plate=[],drilled=kind==='hole',bruised=kind==='ember',gear=kind==='gear';
  const narrow=bruised||kind==='small';
  const wide=kind==='lover'||kind==='star'||drilled;
  const glow=hue('#b34322'),soot=hue(ink),ivory=hue(gear?'#ae917a':bruised?'#ba8c62':wide?'#d6bd9e':'#cab798');
  const ridge=hue(gear?'#ecd0aa':'#eddabc'),c=ivory.clone(),umber=hue(old);
  const height=gear?.221:narrow?.18:.201,span=wide?.225:.209;
  const eyeAxis=(x,side)=>.079+(x-.324)*(bruised?.398:gear?.326:.199)+side*.014;
  const thickness=drilled?.144:.129;
  const cavity=(x,y)=>{
    const q=Math.abs(x),side=x>0?1:-1;
    const dx=Math.abs((q-.301)/span),dy=(y-eyeAxis(q,side))/height;
    const orbit=(dx**2.66+Math.abs(dy)**2.66)**(1/2.66);
    const nose=Math.hypot((q-.058)/(.044+.063*smooth(-y,.062,.211)),(y+.156)/.193);
    const templePit=gauss(q-.447,.111)*gauss(y+.31,.113);
    const lipPit=gauss(q-.231,.069)*gauss(y+.366,.083);
    const shot=drilled?Math.hypot(x-.224,y-.584)/(thickness*(1+.131*Math.sin(11*Math.atan2(y-.584,x-.224)))):9;
    const pit=1-smooth(orbit,.44,1.016),nostril=1-smooth(nose,.488,1.131);
    const arch=gauss(orbit-1.12,.23),brow=gauss(q-.238,.206)*gauss(dy-1.14,.299);
    const hole=1-smooth(shot,.55,1.092);
    const nasal=gauss(q,.061)*gauss(y-.033,.163);
    const cheek=gauss(q-.469,.142)*gauss(y+.153,.101);
    const temporal=gauss(q-.529,.091)*gauss(y-.172,.262);
    const supra=gauss(q-.311,.184)*gauss(y-.412-.191*q,.113);
    const offset=arch*.058+brow*(gear?.103:.079)+.066*cheek-.112*temporal+.098*nasal+.033*supra
      -.287*pit-.268*nostril-.082*lipPit-.154*templePit-.197*hole+.019*gauss(shot-1.064,.237);
    return [offset,Math.max(pit,nostril,hole,templePit*.294,lipPit*.137),Math.min(1,arch+.59*brow+.69*cheek),temporal];
  };
  const surface=(x,y,lift=0)=>{
    const [w,front,back]=contour(dome,y,plate);
    const f=Math.sqrt(Math.max(0,1-(x/w)**2));
    return [x,y,lerp(back,front,.5+.5*f)+cavity(x,y)[0]*f+lift];
  };
  const small=kind==='small'||kind==='lover'||kind==='star';
  const steps=small?52:67;
  s.rows(steps,steps+11,(t,u,a)=>{
    a-=.412*Math.sin(a);
    const y=lerp(-.55,1,t),[w,front,back]=contour(dome,y,plate);
    const f=Math.cos(a),x=w*Math.sin(a);
    const [depth,pit,arch,temple]=f>0?cavity(x,y):[0,0,0,0];
    const noise=Math.cos(37*x+19*y+9*Math.sin(5*y+x))*Math.cos(26*y+14*x+4*Math.sin(11*x));
    const z=lerp(back,front,.5+.5*f)+Math.max(0,f)*depth;
    c.copy(ivory).lerp(umber,.154+.34*(1-t)+.21*temple).lerp(ridge,.59*arch);
    const outline=gauss(pit-.16,.166);
    const recess=(gauss(x,.11)*gauss(y+.236,.189)+gauss(Math.abs(x)-.433,.131)*gauss(y+.294,.153));
    c.lerp(umber,.39*outline+.342*recess);
    c.lerp(soot,smooth(pit,.024,.436));
    c.lerp(soot,.224*(1-t)+.224*temple);
    if(kind==='small'||kind==='star')c.lerp(soot,.151+.051*noise);
    if(kind==='star')c.lerp(ridge,.417*arch);
    if(bruised)c.lerp(umber,.151+.139*Math.sin(x*19+y*3.74));
    if(gear||bruised||drilled){
      // A copper bounce in the temple and underneath the cheekbone.
      const near=(bruised?x:-x)*.69+.32-.27*f;
      c.lerp(glow,Math.max(0,near)*.639*(1-pit));
    }
    s.point(x,y,z,c,.835+.163*t+.043*noise+.031*Math.sin(41*z+21*x+9*Math.cos(7*y)));
  });
  // Thin irregular rims catch the light on the edges of both sockets.
  for(const side of [-1,1]){
    const path=[];
    for(let i=0;i<=34;i++){
      const a=tau*i/34,x=.301+span*.986*Math.cos(a);
      const y=eyeAxis(x,side)+height*Math.sin(a);
      path.push([...surface(x*side,y,.004),.005+.009*Math.max(0,Math.sin(a))]);
    }
    s.branch(path,old,36,5);
    // An interrupted brow ridge and a stained undercut leave a clean
    // highlight at the top of the recess, never a circular eye ring.
    const ridgePath=path.slice(1,16).map(([x,y,z,w],j)=>[x,y+.006,z+.008,w*(.16+.653*Math.sin(j*.223))]);
    s.branch(ridgePath,edge,18,5);
    for(let j=0;j<5;j++){
      const a=.548+j*.136,x=.301+span*1.04*Math.cos(a),y=eyeAxis(x,side)+height*Math.sin(a);
      const [px,py,pz]=surface(x*side,y,.009);
      s.stud(px,py,pz,.006,.007,.006,old,5,3);
    }
    const cheek=[[.512,-.048,.005],[.534,-.122,.031],[.464,-.201,.032],[.368,-.282,.017],[.342,-.364,.003]];
    s.branch(cheek.map(([x,y,r])=>[...surface(x*side,y,.003),r]),bone,14,7);
    s.branch([[side*.576,-.119,.213,.046],[side*.59,-.165,.012,.057],
      [side*.531,-.211,-.153,.043],[side*.402,-.168,-.302,.019]],old,12,7);
    // Deep masseter notch and ramus on each side.
    s.branch([[side*.46,-.164,-.134,.055],[side*.442,-.344,-.134,.089],[side*.439,-.627,-.12,.076],
      [side*.382,-.699,.094,.089],[side*.297,-.741,.292,.086],[side*.159,-.786,.408,.095],
      [0,-.797,.45,.093]],bone,28,11);
    s.branch([[side*.429,-.625,.014,.089],[side*.417,-.506,.111,.079],
      [side*.446,-.374,.08,.037],[side*.443,-.283,.041,.013]],old,11,8);
  }
  s.stud(0,-.792,.429,.185,.117,.113,bone,18,8);
  for(const side of [-1,1]){
    const nostril=[[.036,-.006,.007],[.081,-.034,.019],[.138,-.161,.029],[.158,-.253,.021],[.104,-.29,.017],[.026,-.249,.005]];
    s.branch(nostril.map(([x,y,r])=>[...surface(x*side,y,.003),r]),bone,19,6);
    s.stud(.126*side,-.799,.508,.021,.017,.012,old);
    // Alveolar roots disappear into a shallow ridge below the teeth.
    for(let j=0;j<4;j++){
      const x=.042+.078*j;
      s.branch([[x*side,-.476,.547-.46*x*x,.025],[x*.907*side,-.407,.547-.47*x*x,.024],
        [x*.79*side,-.338,.524-.48*x*x,.002]],bone,6,5);
    }
  }
  s.stud(0,-.528,.33,.371,.161,.168,ink,22,10);
  s.branch([[-.317,-.513,.371,.021],[-.204,-.566,.479,.038],[0,-.574,.519,.048],
    [.2,-.567,.478,.041],[.326,-.518,.371,.021]],'#4a322b',15,7);
  // Crown and root taper independently. Neighbouring incisors do not
  // share a perfectly uniform angle, and the canines overhang the jaw.
  for(let i=0;i<12;i++){
    const a=(i-5.5)*.246,central=Math.abs(a)<.3,canine=Math.abs(Math.abs(a)-.613)<.058;
    const tone=hue(i%3?'#e3d0b8':'#c4b6a1');
    const sin=Math.sin(a),cos=Math.cos(a),width=central?.051:canine?.045:.046;
    for(const bottom of [false,true]){
      const x=sin*(bottom?.367:.389),y=-.586+.082*sin*sin+(bottom?-.033:.019)+.006*Math.sin(17*i);
      const h=(bottom?.135:canine?.19:.147)+.009*Math.sin(5.31*i),z=(bottom?.511:.549)-.362*(1-cos);
      s.rows(6,10,(t,u,q)=>{
        const r=[0,.929,1,.983,.896,.718,.171][Math.round(t*6)];
        const cx=Math.cos(q),cz=Math.sin(q);
        const dx=width*r*Math.sign(cx)*Math.abs(cx)**.577,dz=.059*r*Math.sign(cz)*Math.abs(cz)**.66;
        s.point(x+dx*cos+dz*sin,y+(bottom?-1:1)*(h*t-.039-(canine&&!bottom?.013:0)),z-dx*sin+dz*cos,tone,(1.097-.504*t+.083*Math.sin(q))*(.714+.286*Math.abs(cz)));
      });
    }
  }
  function crack(points,w=.009){
    const path=[];
    for(let j=1;j<points.length;j++)for(let k=j===1?0:1;k<=4;k++){
      const [xa,ya]=points[j-1],[xb,yb]=points[j],q=k/4;
      path.push([...surface(lerp(xa,xb,q),lerp(ya,yb,q),.006),w*(1-.76*(j-1+q)/(points.length-1))]);
    }
    s.branch(path,ink,path.length,5);
  }
  if(drilled)for(let i=0;i<9;i++){
    const a=i*tau/9,r=.214+.068*Math.sin(i*5.1);
    crack([[.224+.116*Math.cos(a),.584+.115*Math.sin(a)],
      [.224+(r-.046)*Math.cos(a+.081),.584+(r-.045)*Math.sin(a+.081)],
      [.224+r*Math.cos(a),.584+r*Math.sin(a)]],.014);
  }
  if(gear){
    crack([[.066,.946],[.058,.835],[.128,.803],[.069,.692],[.134,.615],[.042,.505],[.062,.416],[.014,.263]],.024);
    crack([[.134,.615],[.251,.635],[.286,.571],[.416,.634],[.446,.611]],.017);
    crack([[.051,.466],[-.03,.487],[-.096,.396],[-.204,.382]],.009);
    const x=.302,y=eyeAxis(.302,1);
    s.stud(x,y,.377,.207,.196,.111,ink,17,10);
    for(const [r,w,c] of [[.155,.022,old],[.117,.017,warm],[.079,.017,'#7a3728']])s.hoop(x,y,.466,r,w,c,29);
    for(let i=0;i<14;i++)s.stud(x+.146*Math.cos(tau*i/14),y+.145*Math.sin(tau*i/14),.483,.013,.013,.012,edge,5,3);
    s.stud(x,y,.491,.048,.046,.025,'#d16c32');
  }else if(kind==='star'){
    crack([[.068,.346],[.131,.445],[.084,.508],[.191,.583],[.153,.668],[.184,.701]],.009);
    const x=.298,y=eyeAxis(.298,1);
    const silver=hue('#ffefd0');
    s.rows(7,32,(t,u,a)=>{
      const w=.171*(.168+.832*Math.abs(Math.cos(2*a+.306))**12)*Math.sin(Math.PI*t);
      s.point(x+Math.cos(a)*w,y+Math.sin(a)*1.227*w,.411-.054*Math.cos(t*Math.PI),silver,.677+.442*t);
    });
    s.stud(x,y,.462,.027,.029,.024,edge,9,6);
  }else if(kind==='lover'){
    crack([[.282,.301],[.242,.417],[.288,.469],[.187,.583],[.243,.645]],.011);
  }else if(kind==='small'){
    crack([[-.366,.588],[-.21,.627],[-.101,.586],[.03,.701],[.09,.68]],.011);
  }
  joinRelief(s,out,center,[size*(narrow?.891:wide?1.033:1),size,size*.89],rotation);
}
