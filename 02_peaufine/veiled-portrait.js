import * as THREE from 'three';
import { Relief } from './woodland-relief.js?v=2';
import { contour, gauss, hue, lerp, line, smooth, tau } from './sculpting.js?v=1';
import { cornea } from './wild-coat.js?v=1';

export const veilId='wix-upload-2024-043';
const ink='#201d27',shade='#39323e',smoke='#665765',ash='#877277',bone='#bba599',light='#efdbc3';
const origin=[0,0,0],unit=[1,1,1];
const compact=globalThis.matchMedia?.('(pointer: coarse)').matches;
const sq=x=>x*x,spow=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e);

// The left cheek, projecting brow, hollow temple and upper jaw share
// one continuous section. The front is +Z before the three-quarter turn.
// Height, width, front-to-back radius, centre depth, horizontal offset.
const sections=[
  [.521,.009,.011,.064,-.073],[.567,.201,.162,.081,-.075],
  [.698,.381,.314,.058,-.066],[.797,.446,.371,.031,-.043],
  [.886,.454,.379,.023,-.022],[.978,.459,.442,.012,.011],
  [1.113,.486,.494,-.009,.021],[1.279,.528,.506,-.014,.018],
  [1.441,.556,.517,-.029,.01],[1.618,.593,.536,-.04,.004],
  [1.819,.564,.487,-.057,.003],[1.958,.467,.421,-.073,0],
  [2.061,.261,.272,-.076,0],[2.102,.014,.013,-.084,0]
];
const shape=[],black=hue('#16121d'),ochre=hue('#9e7771'),ivory=hue('#d8bca5');
const lipColour=hue('#663e45'),cheek=hue('#aa806d'),silver=hue('#d1c0b3');
function details(x,y,z,c){
  const brow=gauss(y-1.617+.16*x,.092)*gauss(x+.243,.221);
  const orbit=gauss(x+.238,.169)*gauss(y-1.462-.11*x,.104);
  const k=(x-.275)+.167*(y-1.44),h=1.473-.087*k-y;
  const bowl=Math.pow(Math.abs(k/.196),2.36)+Math.pow(Math.abs(h/(.182+.121*k)),2.31);
  const pit=1-smooth(bowl,.281,1.17);
  const ridge=gauss(bowl-1.22,.47);
  const zygoma=gauss(x-.406,.141)*gauss(y-1.262-.41*(x-.4),.097);
  const d=x-.06+.20*(y-1.168);
  const nose=gauss(d,.057)*gauss(y-1.168,.135);
  const bridge=gauss(x+.015,.081)*gauss(y-1.296,.254);
  const hollow=gauss(x+.217,.122)*gauss(y-1.024,.221);
  const cheekbone=gauss(y-1.257+.33*(x+.17),.082)*gauss(x+.306,.245);
  const lower=gauss(y-.879-.384*x,.095)*smooth(x,-.229,-.023);
  const crack=gauss(x-.106-.19*Math.sin(4*y+.53),.025)*gauss(y-1.522,.177);
  const lip=gauss(y-.897-.351*x,.054)*gauss(x+.149,.132);
  const bonePlate=smooth(x+.039*Math.cos(13*y),-.197,.094);
  if(c){
    c.copy(cheek).lerp(ivory,bonePlate);
    c.lerp(silver,Math.min(1,.53*cheekbone+.36*ridge+.67*zygoma));
    c.lerp(lipColour,.71*lip);
    c.lerp(black,Math.min(.995,1.368*pit+.93*orbit+.99*nose+1.55*lower+.814*hollow+.491*crack));
    const temple=.798*gauss(y-1.585+.143*x,.173)*gauss(x+.078,.241);
    c.lerp(black,temple);
    c.lerp(black,.361*gauss(y-1.453,.151)*gauss(x+.257,.281));
    c.multiplyScalar(.891+.12*Math.sin(x*21+y*17)*Math.sin(y*19-x*11)+.101*ridge+.21*brow);
  }
  return z+.041*brow-.069*orbit-.193*pit+.039*ridge+.051*zygoma-.146*nose+.112*bridge
    -.079*hollow+.041*cheekbone-.124*lower+.015*lip+.026*bonePlate-.021*crack;
}
function front(x,y){
  const [w,r,z,dx]=contour(sections,y,shape);
  return details(x,y,z+r*Math.sqrt(Math.max(0,1-sq((x-dx)/w))));
}

function portrait(b){
  const s=new Relief(),c=hue(0),hair=hue('#4c3b3e');
  s.rows(compact?62:86,compact?88:122,(t,u,a)=>{
    const y=.521+t*1.581,[w,r,z,dx]=contour(sections,y,shape);
    const x=dx+w*Math.sin(a),f=Math.cos(a),depth=z+r*f;
    const mask=smooth(f,0,.531);
    const face=details(x,y,depth,c);
    c.lerp(hair,.84*(1-mask));
    s.point(x,y,lerp(depth,face,mask),c,.66+.39*Math.max(.0,f));
  });
  // The painted brow, beaded scallops and scrolls follow the displaced
  // surface. Their depth is re-evaluated along every curve.
  function trace(f,colour,n=23){
    line(s,t=>{const [x,y,w,h=.004]=f(t);return [x,y,front(x,y)+h,w];},colour,n,6);
  }
  const arch=t=>1.571+.082*Math.sin(2.84*t)-.045*t;
  for(let j=0;j<4;j++)trace(t=>{
    const x=-.066-.372*t,y=arch(t)+(j-1.5)*.011*Math.sin(Math.PI*t);
    return [x,y,.0014+.01*Math.sin(Math.PI*t)**.69,.008];
  },j%2?ink:shade,19);
  for(let j=0;j<31;j++)trace(t=>{
    const u=(j+t*2.12)/33,x=-.065-.374*u;
    return [x,arch(u)+(.05*t-.014)*Math.sin(Math.PI*u),.0047*(1-.93*t),.018];
  },j%4?ink:ash,5);
  trace(t=>[-.079-.365*t,1.354-.055*Math.sin(3.1*t)+.018*t,.003+.009*Math.sin(3.141*t)],ink);
  for(let j=0;j<7;j++){
    const at=t=>(j+t)/7;
    trace(t=>[-.077-.365*at(t),1.354-.055*Math.sin(3.1*at(t))+.018*at(t)-.047*Math.sin(t*3.1416),
      .006+.003*Math.sin(t*3.14),.008],ink,12);
    const x=-.077-.365*at(.5),y=1.354-.055*Math.sin(3.1*at(.5))+.018*at(.5)-.027;
    s.stud(x,y,front(x,y)+.004,.009,.008,.004,light,7,5);
  }
  for(const [cx,cy,r,turn] of [[-.328,1.171,.077,1],[-.383,1.022,.048,-1],[-.282,.761,.071,-1],[-.144,.715,.065,1],[-.039,.691,.047,1]]){
    trace(t=>{
      const a=turn*(t*6.52+1.63);
      return [cx+r*t*Math.cos(a),cy+r*t*Math.sin(a),.001+.008*t,.007];
    },ink,22);
  }
  // Fine branching fissures in the rim of the socket and the forehead.
  for(const [x,y,turn,len] of [[.102,1.584,-.14,.327],[.156,1.627,.831,.232],[.367,1.331,2.833,.137],
      [.083,1.384,3.69,.138],[.25,1.263,3.514,.106],[.399,1.572,.364,.169]]){
    trace(t=>{
      const j=.009*Math.sin(t*18.3)+.004*Math.sin(t*41);
      return [x+Math.sin(turn)*len*t+j,y+Math.cos(turn)*len*t,.001+.006*(1-t),.005];
    },shade,19);
  }
  s.finish(b);
}

const eyepos=(u,t)=>{
  const x=-.239+.145*u,r=Math.pow(Math.max(0,1-u*u),.684);
  const y=1.442-.006*u+r*(.056*t+.008);
  return [x,y,.409+.085*r*Math.sqrt(Math.max(0,1-.59*t*t))+.074*u];
};
function gaze(b,part){
  const lens=part('mourning-eye',0,origin,'eye');
  const rim=new Relief(),sclera=hue('#dbbfa5');
  rim.rows(14,34,(t,u)=>{
    const k=(2*u-1)*.997,f=2*t-1,p=eyepos(k,f);
    rim.point(p[0],p[1],p[2]-.002,sclera,.71-.29*k*k-.31*f);
  },true);
  // Stop at the eye opening, leaving the exposed sclera at both corners.
  cornea(lens,1,(u,t)=>{
    const v=1.103*u,r=Math.sqrt(Math.max(0,1.217-v*v));
    const k=(v*.059+.019)/.145,a=eyepos(k,0),b=eyepos(k,1);
    const f=(1.451-a[1])/(b[1]-a[1]);
    const span=r*.059/(b[1]-a[1]);
    const p=eyepos(k,lerp(Math.max(-1,f-span),Math.min(1,f+span),.5+.5*t));
    return [p[0],p[1],p[2]+.0025,v,(p[1]-1.451)/.059];
  },'#99825e',.485,true);
  for(const edge of [-1,1])line(rim,t=>{
    const p=eyepos(t*1.992-.996,edge);
    return [...p,.003+(edge>0?.007:.004)*Math.sin(Math.PI*t)];
  },ink,24,7);
  line(rim,t=>{
    const [x,y,z]=eyepos(t*1.964-.982,-1);
    return [x,y-.011,z-.009,.006+.012*Math.sin(Math.PI*t)];
  },'#c2917e',24,7);
  // Bridge the lower lid back into the cheek.
  rim.rows(6,34,(t,u)=>{
    const [x,y,z]=eyepos(1.988*u-.994,-1);
    const h=y-.072*(1-t);
    rim.point(x,h,lerp(front(x,h)-.009,z,t),ochre,.69+.29*t);
  },true);
  for(let i=0;i<31;i++){
    const v=-.978+i*.062,[x,y,z]=eyepos(v,1),l=.02+.009*Math.cos(7.68*i)-.018*v;
    rim.branch([[x,y,z+.005,.0033],[x-.009,y+l*.33,z+.017,.0028],
      [x-.019+v*.011,y+l,z+.029,.00037]],ink,5,4);
  }
  rim.finish(b);
  part('mourning-lid',0,origin,'face').add(lid(0),origin,unit,'#ffffff');
}

function lid(closed){
  const p=[],c=[],ix=[],rows=10,cols=34;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=(i/cols*2-1)*.997,t=j/rows;
    const edge=1-2.033*closed*(1-smooth(t,.094,.849));
    const [x,y,z]=eyepos(u,edge);
    const v=y+(.112+.041*closed)*t;
    const depth=lerp(z+.009,front(x,v)-.018,smooth(t,.217,1));
    p.push(x,v,depth);
    const tint=j<2?black:ochre;
    c.push(tint.r*(.63+.27*t),tint.g*(.63+.27*t),tint.b*(.63+.27*t));
    if(i===cols||j===rows)continue;
    const k=j*(cols+1)+i;
    ix.push(k,k+1,k+cols+1,k+cols+1,k+1,k+cols+2);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  g.setIndex(ix);g.computeVertexNormals();g.userData.constantTint=true;
  return g;
}

export function rigVeiledLid(mesh){
  const poses=[lid(0),lid(.5),lid(1)],g=mesh.geometry;
  g.setAttribute('color',poses[0].attributes.color);
  for(const key of ['position','normal'])g.morphAttributes[key]=poses.slice(1).map(a=>a.attributes[key]);
  g.computeBoundingSphere();mesh.updateMorphTargets();
}

// Each tooth is a curved, slightly tapering section. Enamel darkens at
// the neck. The arch rises towards the loose edge of the mask.
function maxilla(b){
  const s=new Relief(),mouth=hue('#18151e'),m=hue(0);
  function arch(u){
    const x=-.125+.604*u,y=.962+.245*u-.024*Math.sin(6*u);
    const z=.509-.205*u*u+.043*Math.sin(3.32*u);
    return [x,y,z];
  }
  // The dark opening rolls behind the row of upper teeth.
  s.rows(16,44,(t,u)=>{
    const [x,y,z]=arch(u);
    const h=.219+.122*Math.sin(Math.PI*u);
    s.point(x+.024*(1-t),y-h*(1-t),z-.042+.024*Math.sin(Math.PI*t),mouth,.49+.31*t);
  },true);
  // Roll the outside of the cavity back into the cheek for side views.
  s.rows(12,14,(t,u)=>{
    const [x,y,z]=arch(1);
    const f=Math.sin(Math.PI*u);
    s.point(lerp(x+.024*(1-t),.326,u)+.097*f,
      y-.219*(1-t)+.011*u,z-.042+.024*Math.sin(Math.PI*t)-.287*u,mouth,.56+.218*f);
  },true);
  for(let j=0;j<10;j++){
    const a=(j+.52)/10,[cx,y,z]=arch(a);
    const h=.116+.026*Math.cos(j*1.9)+.046*Math.pow(Math.sin(Math.PI*a),2);
    const width=(.035-.006*a)*(j===2?.75:1);
    s.rows(13,16,(t,u,angle)=>{
      const f=.36+.57*Math.sin(Math.PI*t)**.359+.102*(1-t);
      const sway=.018*Math.sin(j*2.69);
      const x=width*spow(Math.cos(angle),.633)*f;
      const dz=-.041*spow(Math.sin(angle),.799)*f;
      const tilt=.42+.32*a;
      const dy=h*(t-.52);
      m.copy(ochre).lerp(ivory,1-smooth(t,.45,1));
      s.point(cx+x+dy*tilt+sway*t,y+dy-x*tilt,z+dz-.016*sq(1-t),
        m,.76+.21*Math.sin(t*3.9)+.14*Math.sin(angle*3));
    });
  }
  line(s,t=>{
    const [x,y,z]=arch(t);
    return [x+.018,y+.087,z-.042,.028+.036*Math.sin(t*3.14)];
  },bone,31,9);
  line(s,t=>{
    const [x,y,z]=arch(t);
    return [x+.017,y+.07,z-.012,.004+.009*Math.sin(t*3.14)];
  },light,28,6);
  s.branch([[-.237,.731,.321,.042],[-.084,.674,.424,.068],[.12,.709,.501,.081],
    [.312,.84,.464,.074],[.491,.894,.302,.066],[.539,1.054,.293,.047]],bone,25,10);
  for(let i=0;i<6;i++){
    const x=-.043+i*.053;
    s.stud(x,.764+.369*x,.516-.249*x*x,.026,.032,.023,i%2?bone:light,11,8);
  }
  s.rows(9,28,(t,u)=>{
    const [x,y,z]=arch(u),h=y+.012+t*.15;
    const d=front(x,h)-.009,f=smooth(u,0,.24);
    m.copy(ochre).lerp(ivory,.21+.79*f);
    s.point(x,h,lerp(z-.021,d,t)+.035*Math.sin(Math.PI*t)*f-.051*(1-f),m,
      .66+.128*Math.sin(56*u)*Math.sin(Math.PI*t)+.14*t);
  },true);
  for(const [u,d] of [[0,-1],[1,1]]){
    s.rows(8,9,(t,v)=>{
      const k=d>0?1-v:v,[x,y,z]=arch(u);
      const h=y+.012+t*.15,p=x+d*k*(.108-.071*t);
      const edge=lerp(z-.021,front(x,h)-.009,t)+.035*Math.sin(Math.PI*t)*u-.051*(1-u);
      m.copy(ochre).lerp(ivory,u*.86+.17);
      s.point(p,h-.014*k,lerp(edge,front(p,h)-.039,k),m,.82-.441*k);
    },true);
  }
  // Carved nostril and nasal spine separating the two sides.
  for(const d of [-1,1]){
    line(s,t=>{
      const y=1.102+.32*t,x=.055-.065*t+d*(.058+.031*Math.cos(t*3));
      return [x,y,front(x,y)+.011,.007+.013*Math.sin(t*3.1416)];
    },d>0?ink:ash,22,7);
  }
  s.finish(b);
}

function cloth(b){
  const s=new Relief(),thread=hue('#5d4b55'),velvet=hue('#252331'),c=hue(0);
  s.stud(0,1.652,-.183,.654,.543,.446,ink,44,22);
  s.stud(-.061,.678,-.106,.648,.735,.345,ink,34,16);
  s.stud(.346,1.112,.056,.231,.326,.209,ink,25,17);
  // A folded mantle under the chin, widening at the shoulder and
  // converging again behind the head.
  s.rows(47,86,(t,u,a)=>{
    const left=Math.cos(a),forward=Math.sin(a);
    const wave=4.32*t+.249*Math.sin(a)+.117*Math.cos(5*a-4*t);
    const ripple=.046*Math.sin(tau*wave)+.012*Math.sin(2*tau*wave);
    const r=.49+.285*Math.sin(3.142*t)+ripple;
    const x=-.074+r*left-.094*(1-t);
    const y=-.393+1.48*t+.17*left-.118*Math.sin(a*2)+.177*t*t;
    const z=-.107-.047*t-(r*.673)*forward;
    const fold=.5+.5*Math.cos(tau*wave-1.567);
    c.copy(velvet).lerp(thread,fold*.56);
    s.point(x,y,z,c,.676+.452*fold);
  });
  // Deep overlapping flutes run from a common crown to different hems.
  for(const d of [-1,1]){
    const arc=new THREE.CatmullRomCurve3([
      [0,2.142,-.019],[.294*d,2.106,.16],[.547*d,1.939,.257],
      [.613*d,1.682,.157],[.676*d,1.362,.042],[.616*d,1.119,.076],
      [.59*d,.913,.079],[.711*d,.717,.188],[.763*d,.406,.064],
      [.688*d,.089,.108],[.723*d,-.123,-.058]
    ].map(p=>new THREE.Vector3(...p)));
    function flap(t,q){
      const p=arc.getPoint(t),phase=t*7.25+q*21.6+.77*Math.sin(t*8+q*3.47);
      const radius=.110+.103*t+.058*Math.cos(phase)+.021*Math.sin(phase*2.081);
      const right=smooth(t,.017,.254);
      const h=(.26+.74*smooth(t,.078,.59))*Math.sin(3.14159*q);
      return [p.x+d*(radius*right*h+.147*q*t),p.y+radius*(1-right)*h-.085*q*q*t,
        p.z-.74*q+.024*Math.cos(phase)+.084*(1-t)];
    }
    s.rows(56,24,(t,u)=>{
      const q=d===1?u:1-u;
      const alpha=.5+.5*Math.cos(t*7.53+q*21.6+.76*Math.sin(t*8+q*3.4));
      c.copy(velvet).lerp(thread,alpha*.76);
      s.point(...flap(t,q),c,.53+.511*alpha);
    },true);
    for(const [q,w,colour] of [[.062,.077,ink],[0,.045,shade],[.003,.012,'#ab9480'],[.16,.016,smoke],[.25,.021,shade]]){
      line(s,t=>{
        const p=flap(t,q);
        return [p[0],p[1],p[2]+(w<.015?.05:0),w*(.67+.43*Math.sin(t*3.04))];
      },colour,37,w>.04?9:5);
    }
    // Soft locks of hair between the head and hood. The parting is
    // asymmetric and trails over the temple, clear of the painted eye.
    for(let i=0;i<41;i++){
      const f=i/41,j=.016*Math.cos(7.7*i);
      const path=[[.078-.201*f,2.101-.061*f,.091+.038*f,.018],
        [d*(.211+j),1.982+.069*f,.332-.158*f,.034],
        [d*(.39+.142*f),1.801+.09*f,.362-.137*f,.022],
        [d*(.486+.068*f),1.58+.09*f,.233-.069*f,.017],
        [d*(.51+.082*f),1.33,.132+.041*f,.011],
        [d*(.421+.086*f),.951+.226*f,.166-.021*f,.001]];
      s.branch(path,i%7===0?smoke:i%3===0?shade:ink,17,5);
    }
  }
  s.finish(b);
}

function lowerRelief(b){
  const s=new Relief();
  // Bone, knuckles and a light-catching inset at the wrist.
  const radius=[[.028,-.272,.151,.116],[.14,-.065,.291,.106],
    [.298,.247,.391,.069],[.441,.478,.422,.092],[.489,.606,.438,.089]];
  s.branch(radius,'#a48d83',22,11);
  s.branch(radius.map(([x,y,z,w])=>[x+.12,y-.034,z-.042,w*.68]),bone,22,9);
  s.stud(.492,.658,.476,.154,.186,.075,bone,20,10);
  for(let i=0;i<4;i++){
    const dx=.073*i,h=.049*i;
    s.branch([[.382+dx,.61,.501,.031],[.413+dx,.75+h,.516,.039],
      [.388+dx,.842+h,.572,.044],[.277+dx,.873+h,.59,.038],
      [.222+dx,.855+h,.548,.017]],i%2?'#b39b89':bone,19,9);
    s.branch([[.446+dx,.787+h,.524,.012],[.393+dx,.824+h,.538,.015],
      [.314+dx,.84+h,.56,.008]],shade,9,5);
    s.stud(.255+dx,.872+h,.59,.031,.016,.009,light,9,5);
  }
  s.branch([[.361,.594,.488,.054],[.271,.641,.527,.052],[.22,.701,.546,.05],
    [.153,.729,.565,.034],[.135,.721,.541,.009]],bone,17,9);
  // Ink-dark folds interleave with the pale edges of the ribs.
  for(let i=0;i<4;i++){
    const y=.517-.173*i;
    const path=[[-.52,y+.145,.146,.049],[-.648,y+.011,.252,.057],[-.511,y-.113,.335,.055],
      [-.242,y-.196,.391,.042],[.041,y-.203,.371,.034],[.326,y-.132,.329,.018]];
    s.branch(path,i%2?'#8d776b':ash,19,8);
    s.branch(path.map(([x,y,z,w])=>[x,y+.025,z+.034,w*.27]),bone,19,5);
    s.branch(path.map(([x,y,z,w])=>[x,y-.059,z-.004,w*.48]),ink,19,6);
  }
  // Compressed knuckles follow the inside of each finger curled over
  // the exposed jaw. A thin tonal crease separates adjacent joints.
  for(let i=0;i<4;i++){
    const x=.073*i,h=.049*i;
    s.stud(.39+x,.823+h,.579,.037,.033,.038,'#b59882',11,7);
    s.branch([[.345+x,.821+h,.603,.004],[.355+x,.853+h,.619,.005],
      [.377+x,.875+h,.601,.002]],'#604955',8,4);
    s.branch([[.411+x,.737+h,.541,.008],[.407+x,.78+h,.576,.007],
      [.39+x,.82+h,.594,.002]],light,9,5);
  }
  // Small drop earring beneath the veil.
  line(s,t=>[-.549+.047*Math.cos(t*tau),1.061+.072*Math.sin(t*tau),.32,.011],'#b69971',21,6);
  s.stud(-.547,1.149,.319,.025,.033,.021,light,10,6);
  s.finish(b);
}

// Two wisps spiral around the jaw. Keep a dense ridge and a finer
// following edge on the same curved section, animated together.
export function spectralFolds(pose=0){
  const s=new Relief();
  const paths=[
    [[-.362,.057,.416],[-.606,.148,.491],[-.713,.439,.47],[-.55,.633,.456],[-.392,.702,.492],
     [-.443,.86,.47],[-.646,1.044,.384],[-.639,1.37,.394],[-.734,1.533,.209]],
    [[.115,.261,.524],[-.038,.332,.573],[-.059,.484,.56],[.13,.573,.601],[.348,.643,.622],
     [.567,.883,.583],[.74,1.002,.483],[.826,1.166,.338],[.762,1.345,.219]]
  ];
  for(const [j,path] of paths.entries()){
    const curve=new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(...p)));
    const n=new THREE.Vector3(),f=new THREE.Vector3(),at=new THREE.Vector3(),c=hue(0);
    for(const side of [-1,1])s.rows(46,7,(t,u,a)=>{
      curve.getPoint(t,at);curve.getTangent(t,f);
      const h=Math.sin(t*Math.PI)**.64,r=(.021+.009*Math.cos(13.51*t)+.014*h)*h;
      n.set(f.y,-f.x,0).normalize();
      const w=side>0?1:.31;
      const shift=side>0?0:1.97*r;
      at.addScaledVector(n,shift+Math.cos(a)*w*r+.048*h*Math.sin(j+7.34*t)*pose);
      at.z+=.563*w*r*Math.sin(a)+.018*h*Math.cos(7.5*t)*pose;
      c.copy(black).lerp(silver,.39+.28*Math.cos(7*t+2*a)+.21*Math.sin(17*t));
      s.point(at.x,at.y,at.z,c,.596+.391*Math.cos(a));
    });
  }
  return s;
}

export function veiledPortrait(b,part,code){
  if(code==='face'){
    portrait(b);
    gaze(b,part);
  }else{
    cloth(part('mourning-cloth',0,origin,'reaper'));
    lowerRelief(b);
    maxilla(b);
    spectralFolds().finish(part('spectral-folds',0,origin,'smoke'));
  }
}
