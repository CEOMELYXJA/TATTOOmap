import { Relief, plank } from './woodland-relief.js?v=2';
import { skull } from './bone-study.js?v=2';
import { hue, lerp, line, tau } from './sculpting.js?v=1';
import { memorialRoses } from './botanical-detail.js?v=detail-15';

const ink='#24242b',black='#14141c',smoke='#524e52',iron='#69656a',pewter='#9f9990';
const silver='#d2c7af',brass='#a88461',light='#e1cfab',ivory='#dfccab',zero=[0,0,0];

// Each GLB is authored in a local 3.05 unit frame. Retain that frame for
// fitted ornaments and the carved placeholder during progressive loading.
export const skullFrames={
  'wix-upload-2024-034':{placement:[0,.486,0,.883],kind:'diamond',depth:.179},
  'wix-upload-2025-014':{placement:[-.574,.133,0,.679],kind:'dial',depth:.441},
  'wix-upload-2025-024':{placement:[0,.86,0,.648],kind:'cross',depth:.342},
  'wix-upload-2025-026':{placement:[0,.046,0,.645],kind:'roses',depth:.382}
};

function scroll(s,x,y,z,r,a,side,color,w=.018){
  line(s,t=>{
    const angle=a+side*6.24*t,l=r*(1-t*.917);
    return [x+l*Math.cos(angle),y+l*Math.sin(angle),z+.019*Math.sin(t*Math.PI),lerp(w,w*.237,t)];
  },color,27,6);
}
function lance(s,x,y,z,angle,r,w,c1,c2){
  const cos=Math.cos(angle),sin=Math.sin(angle);
  for(const sign of [-1,1]){
    const color=hue(sign===1?c1:c2);
    s.rows(8,3,(t,u)=>{
      const q=sign*u*w*(1-t),d=r*t;
      s.point(x+cos*d-q*sin,y+sin*d+q*cos,z+.043*(1-u)*(1-t),color,1.03-.135*t);
    },true);
  }
}

function compass(b){
  const s=new Relief(),x=.195,y=1.977,z=1.302;
  // A raised wind rose over the eye socket with alternating dark and
  // bright facets. The long points curve back into the brow.
  for(const r of [.359,.412,.52])s.hoop(x,y,z-.019,r,r>.433?.014:.009,r>.46?ink:brass,48);
  for(let i=0;i<64;i++){
    const a=i*tau/64,r=.521;
    s.branch([[x+r*Math.cos(a),y+r*Math.sin(a),z-.019,.006],
      [x+(r+(i%4===0?.053:.024))*Math.cos(a),y+(r+(i%4===0?.053:.024))*Math.sin(a),z-.022,.005]],ink,2,5);
  }
  for(let i=0;i<8;i++){
    const major=i%2===0,a=i*tau/8+.089;
    const dx=Math.cos(a),dy=Math.sin(a),length=major?(i===2?1.12:i===6?1.207:.896):.739;
    for(const sign of [-1,1]){
      const color=hue(sign>0?silver:ink);
      s.rows(13,4,(t,u)=>{
        const across=sign*(major?.149:.104)*(1-t)*u,d=length*t;
        const bend=Math.max(0,dy)*.453+Math.abs(dx)*.206;
        s.point(x+dx*d-dy*across,y+dy*d+dx*across,z+.068+.075*(1-u)*(1-t)-bend*t*t,color,.962+.226*t);
      },true);
      line(s,t=>{
        const across=sign*(major?.149:.104)*(1-t),d=length*t;
        return [x+dx*d-dy*across,y+dy*d+dx*across,z+.068-(Math.max(0,dy)*.453+Math.abs(dx)*.206)*t*t,lerp(.012,.003,t)];
      },black,15);
    }
  }
  s.hoop(x,y,z+.149,.091,.013,brass);
  s.stud(x,y,z+.16,.073,.073,.032,ink);
  s.stud(x,y,z+.195,.034,.034,.014,silver);
  for(let i=0;i<8;i++){
    const a=tau*i/8+.481;
    const dx=Math.cos(a),dy=Math.sin(a);
    s.stud(x+.436*dx,y+.436*dy,z+.004,.023,.023,.019,brass,8,4);
    s.stud(x+.436*dx,y+.436*dy,z+.022,.009,.009,.008,light,6,4);
  }
  s.finish(b);
}

function watch(b,part){
  const s=new Relief(),x=1.002,y=1.558,z=-.162,r=.703;
  s.stud(x,y,z,r,r,.118,smoke,45,17);
  // A recessed sunburst with two apertures for the escapement.
  for(let i=0;i<42;i++){
    const a=tau*i/42,dx=Math.cos(a),dy=Math.sin(a);
    const c=hue(i%2?'#695351':'#322f39');
    s.rows(4,2,(t,u)=>{
      const w=(2*u-1)*.026*(.421+.579*t),rad=.079+.331*t;
      s.point(x+rad*dx-w*dy,y+rad*dy+w*dx,z+.118-.026*t,c,.65+.481*t);
    },true);
  }
  for(const [dx,dy,r] of [[.103,-.208,.114],[-.095,-.142,.087]]){
    s.stud(x+dx,y+dy,z+.126,r,r,.018,black,19,7);
    s.hoop(x+dx,y+dy,z+.147,r,.009,brass,27);
    for(let i=0;i<9;i++){
      const a=tau*i/9;
      s.branch([[x+dx,y+dy,z+.143,.004],[x+dx+Math.cos(a)*r*.723,y+dy+Math.sin(a)*r*.723,z+.146,.012]],i%2?brass:silver,3,4);
    }
    s.stud(x+dx,y+dy,z+.151,.018,.018,.008,light,8,4);
  }
  for(const [d,h,w,c] of [[1,.012,.042,iron],[.963,.048,.015,silver],[.891,.079,.016,brass],
    [.636,.114,.014,iron],[.56,.118,.006,silver],[.276,.124,.013,brass]]){
    s.hoop(x,y,z+h,d*r,w,c,56,7);
  }
  for(let j=0;j<60;j++){
    const a=tau*j/60,dx=Math.cos(a),dy=Math.sin(a),k=j%5===0;
    const p=k?.584:.54;
    s.branch([[x+.511*dx,y+.511*dy,z+.10,.005],[x+p*dx,y+p*dy,z+.102,k?.009:.003]],k?brass:pewter,2,5);
  }
  const roman=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  for(let i=0;i<12;i++){
    const a=tau*i/12,dx=Math.sin(a),dy=Math.cos(a);
    const mark=(q,v)=>[x+v*dx+q*dy,y+v*dy-q*dx,z+.106,.007];
    Array.from(roman[i]).forEach((sign,j)=>{
      const center=(j-(roman[i].length-1)*.5)*.046;
      if(sign==='I')s.branch([mark(center,.453),mark(center,.585)],silver,2,5);
      else for(const side of [-1,1]){
        s.branch([mark(center+(sign==='V'?0:-side*.025),.453),mark(center+side*.024,.585)],silver,2,5);
      }
    });
  }
  for(let i=0;i<23;i++){
    const a=tau*i/23;
    s.stud(x+.656*Math.cos(a),y+.656*Math.sin(a),z+.063,.011,.011,.012,i%2?pewter:brass,6,4);
  }
  for(let k=0;k<13;k++){
    const t=k/12;
    s.hoop(x-.27*t-.172*Math.sin(t*Math.PI),y+.813+.531*t,z+.046*Math.sin(t*7.1),.037,.008,k%2?iron:brass,16,5);
  }
  s.hoop(x,y+.76,z,.079,.017,iron);
  s.stud(x,y+.695,z,.068,.054,.062,brass);
  s.finish(b);
  for(const [key,w,h,depth] of [['dial-hour',.048,.308,.18],['dial-minute',.031,.436,.214]]){
    const needle=new Relief();
    lance(needle,0,0,0,Math.PI/2,h,w,light,brass);
    lance(needle,0,0,0,-Math.PI/2,.096,.024,silver,iron);
    needle.stud(0,0,.013,.032,.032,.024,brass);
    needle.finish(part(key,0,[x,y,z+depth],'mechanism'));
  }
}

function cross(b,part){
  const ornaments=new Relief();
  const y=1.46,z=-.322;
  plank(b,[0,1.29,z],[.731,4.155,.226],smoke);
  plank(b,[0,y,z],[3.326,.656,.211],smoke);
  // Symmetric cast-metal flares. Curved edges and scrolls are repeated
  // in a rotated coordinate frame so the head and foot are not blocks.
  for(const [a,length] of [[0,1.623],[Math.PI,1.623],[Math.PI/2,2.065],[-Math.PI/2,2.387]]){
    const co=Math.cos(a),si=Math.sin(a);
    const frame=(d,q,depth)=>[co*d-si*q,y+si*d+co*q,z+depth];
    const c=hue(ink),rim=hue(pewter),paint=c.clone();
    const width=t=>.256+.054*t+.186*t**7;
    ornaments.rows(29,14,(t,u)=>{
      const q=2*u-1,d=.046+(length-.123)*t+.126*Math.cos(q*4.319)*t**8;
      const h=.147+.076*(1-Math.abs(q))+.022*Math.cos(q*11);
      paint.copy(c).lerp(rim,.284+.287*Math.cos(q*13));
      ornaments.point(...frame(d,width(t)*q,h),paint,.773+.19*t);
    },true);
    for(const side of [-1,1]){
      for(const [w,r,col] of [[1,.035,ink],[.906,.019,pewter],[.68,.012,brass]]){
        line(ornaments,t=>[...frame(.116+(length-.213)*t,side*w*width(t),.153),r],col,19,6);
      }
      const [x0,y0]=frame(length-.234,.426*side,0);
      scroll(ornaments,x0,y0,z+.192,.149,a-side*1.34,side,iron,.041);
      scroll(ornaments,x0,y0,z+.232,.128,a-side*1.34,side,silver,.013);
      const [x,y0b,dep]=frame(length-.144,side*.457,.185);
      ornaments.stud(x,y0b,dep,.057,.057,.052,brass);
      const curl=[[length-.472,.258],[length-.326,.184],[length-.147,.234],[length-.024,.172],[length+.041,.013]];
      ornaments.branch(curl.map(([d,q],i)=>[...frame(d,q*side,.203),.023+.006*i]),ink,16,7);
      ornaments.branch(curl.map(([d,q])=>[...frame(d,q*side,.242),.009]),pewter,16);
    }
    const [x,yc,zc]=frame(length,.007,.251);
    ornaments.stud(x,yc,zc,.066,.066,.042,brass);
    lance(ornaments,x,yc,zc,a,.149,.057,pewter,ink);
  }
  const bite=new Relief();
  // A short, rounded bone lies across the row of teeth. The small skull
  // on the foot belongs to the cross rather than to the main head.
  bite.branch([[-.729,.741,1.253,.087],[-.544,.702,1.307,.061],
    [-.051,.671,1.347,.052],[.52,.657,1.278,.057],[.728,.624,1.217,.083]],ivory,28,12);
  for(const side of [-1,1])for(let i of [-1,1]){
    bite.stud(.747*side,.683-.057*side+.056*i,1.231,.094,.081,.079,ivory,11,8);
  }
  // Layer the cast rosette below the cameo at the foot of the cross.
  for(let i=0;i<4;i++){
    const angle=.5*Math.PI*i;
    lance(ornaments,0,-.626,.013,angle,.154,.054,light,iron);
  }
  for(const dir of [-1,1]){
    line(ornaments,t=>{
      const a=t*4.711;
      return [dir*(.069+.143*t+.036*Math.cos(a)),-.645-.127*Math.sin(a)*t,.008,.003+.013*t];
    },brass,16,5);
  }
  skull(bite,[0,-.194,.036],.207,[.014,.019,0],'small');
  ornaments.finish(b);
  bite.finish(part('tooth-bone',0,zero,'skull'));
}

function diamond(b){
  const s=new Relief(),cx=-.263;
  const zOnBone=(x,y,offset=0)=>1.068-.547*x*x-.718*Math.max(0,y-2.221)**2+offset;
  const onSkin=(x,y,r,h=.014)=>[x,y,zOnBone(x,y,h),r];
  const shape=[[cx,2.964],[cx-.296,2.649],[cx,2.316],[cx+.271,2.668],[cx,2.964]];
  for(let k=1;k<shape.length;k++){
    const [x,y]=shape[k-1],[xx,yy]=shape[k];
    line(s,t=>onSkin(lerp(x,xx,t),lerp(y,yy,t),.032),black,9);
    line(s,t=>onSkin(lerp(x,xx,t),lerp(y,yy,t),.009,.05),silver,9);
  }
  for(const side of [-1,1]){
    const color=hue(side>0?smoke:iron);
    s.rows(20,6,(t,u)=>{
      const x=cx+.169*side*Math.sin(t*Math.PI)*u,y=2.398+.469*t;
      s.point(x,y,zOnBone(x,y,.067+.056*(1-u)),color,1.24-.319*u);
    },true);
    s.branch([onSkin(cx+.153*side,2.806,.014),onSkin(cx+.277*side,2.852,.032),
      onSkin(cx+.439*side,2.843,.052),onSkin(cx+.513*side,2.76,.006)],ink,16);
    for(let j=0;j<5;j++){
      const x=cx+side*(.144+.066*j),y=2.886+.023*Math.cos(3*j);
      s.stud(x,y,zOnBone(x,y,.036),.024,.024,.022,iron);
    }
  }
  s.branch([onSkin(cx,2.353,.024),onSkin(cx+.031,2.261,.059),onSkin(cx+.082,2.13,.003)],ink,13);
  // Dark flourishes wrap the left orbit and taper above the cheekbone.
  const strokes=[
    [[-.146,1.626,1.096],[-.261,1.512,1.061],[-.556,1.501,.909],[-.77,1.561,.694],[-.891,1.661,.412]],
    [[-.155,1.531,1.074],[-.371,1.442,.992],[-.653,1.451,.867],[-.881,1.551,.683],[-1.034,1.696,.408]],
    [[-.203,1.412,1.062],[-.38,1.364,.934],[-.641,1.337,.82],[-.906,1.426,.685],[-1.15,1.688,.483]],
    [[-.274,1.337,.961],[-.387,1.289,.889],[-.585,1.276,.813],[-.827,1.306,.611],[-1.163,1.443,.446]],
    [[-.232,1.289,.987],[-.403,1.225,.851],[-.626,1.218,.705],[-.883,1.216,.538],[-1.084,1.284,.425]]
  ];
  strokes.forEach((path,i)=>{
    const radii=[.004,.028,.046,.018,.001];
    s.branch(path.map((p,j)=>[...p,radii[j]*(i%2===0?.77:1)]),i%2?ink:smoke,25,7);
    s.branch(path.map(([x,y,z],j)=>[x,y+.011,z+.77*radii[j],radii[j]*.207]),i%2?iron:pewter,20,5);
    for(let k=0;k<3;k++){
      const [x,y,z]=path[2];
      s.branch([[x,y,z,.009],[x-.136,y+.031*k,z-.113,.006],[x-.287-.033*k,y+.031+.058*k,z-.272,.001]],ink,10,5);
    }
  });
  // Taper the dark sweep along the cheek. A fan of fine barbs links
  // the ink to the socket and fades into an asymmetric outer point.
  const graphite=hue('#262330'),reflection=hue('#655b61'),shade=graphite.clone();
  const sweep=(t,q)=>{
    const spread=.152*Math.sin(Math.PI*t)**.749;
    const x=-.184-.864*t-.083*spread*q;
    const y=1.487+.082*t-.114*Math.sin(3.19*t)+q*spread+.131*t**3;
    const z=1.103-.182*t-.515*t*t+.049*Math.sin(Math.PI*t)-.026*q*q;
    return [x,y,z];
  };
  s.rows(30,8,(t,u)=>{
    const q=2*u-1;
    shade.copy(graphite).lerp(reflection,.36+.345*Math.cos(24*t+3*q));
    s.point(...sweep(t,q),shade,.717+.19*u);
  },true);
  for(const side of [-1,1])for(let j=0;j<17;j++){
    const k=.029+j*.044;
    line(s,t=>{
      const [x,y,z]=sweep(k+(.156+.044*Math.sin(11*j))*t,side*t);
      return [x,y,z+.011,.001+(.007+.002*Math.cos(j))*(1-t)];
    },j%5?iron:pewter,7,4);
  }
  for(const side of [-1,1]){
    s.branch([[side*.55,.539,.877,.01],[side*.439,.352,.912,.047],[side*.211,.268,.861,.038],
      [side*.137,.171,.801,.021],[0,.074,.737,.009]],ink,21,7);
    scroll(s,side*.194,.181,.917,.153,side<0?Math.PI:0,side,smoke,.039);
  }
  scroll(s,-.239,.043,.782,.216,.137,1,ink,.029);
  s.branch([[-.022,.078,.769,.034],[.297,-.016,.696,.027],[.364,-.184,.718,.014],[.231,-.257,.751,.002]],ink,17,7);
  for(let i=0;i<6;i++){
    const a=-.514+i*.491,r=.344+.109*Math.cos(i*3.1);
    const c=hue(i%2?iron:smoke);
    s.rows(14,8,(t,u)=>{
      const w=.107*Math.sin(t*Math.PI)**.827*(2*u-1);
      s.point(.327+Math.cos(a)*r*t-Math.sin(a)*w,-.069+Math.sin(a)*r*t+Math.cos(a)*w,.764+.065*Math.sin(t*Math.PI)-.443*Math.abs(w),c,.717+.282*t);
    },true);
    line(s,t=>[.327+Math.cos(a)*r*t,-.069+Math.sin(a)*r*t,.767+.065*Math.sin(t*Math.PI),.009*(1-t)+.001],pewter,14,5);
  }
  s.stud(.331,-.066,.814,.095,.083,.047,ink,14,8);
  for(let i=0;i<27;i++){
    const a=i*2.39,d=.086*Math.sqrt(i/27);
    s.stud(.328+d*Math.cos(a),-.068+d*Math.sin(a),.851-.18*d,.011,.012,.01,i%2?brass:pewter,6,4);
  }
  s.finish(b);
}

export function buildSkullFrame(b,part,spec,code,seed){
  if(code==='skull'){
    // Only this mesh is exchanged by the detailed loader. Nothing else
    // reparents, rescales or loses its surface when the model arrives.
    const base=new Relief();
    skull(base,[0,1.601,spec.depth],1.604,[0,0,0],spec.kind);
    base.finish(b);
    if(spec.kind==='diamond')diamond(part('temple-inlay',0,zero,'mechanism'));
  }else if(code==='cross')cross(b,part);
  else if(code==='compass')compass(b);
  else if(code==='rose'){
    memorialRoses(b,spec.kind,seed);
    if(spec.kind==='dial')watch(part('watch-case',0,zero,'mechanism'),part);
  }
}
