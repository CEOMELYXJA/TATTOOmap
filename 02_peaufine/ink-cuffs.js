import { Relief } from './woodland-relief.js?v=2';
import { hue, line, tau, lerp } from './sculpting.js?v=1';
import { colours, strip, stroke } from './carved-lines.js?v=1';

const {jet,ink,slate,smoke,biscuit,porcelain,brass,shell,veil}=colours;
const geometric='wix-upload-2024-012',bands='wix-upload-2025-010';
const hook='wix-upload-2025-009',shoulder='wix-upload-2026-081';
export const sleeveDesigns=new Set([geometric,bands,hook,shoulder]);
const zero=[0,0,0];

// The open seam is at the back. The same parameterization carries the
// beveled inner wall, the diagonal margins and each applied ink pattern.
const sweep=2.723;
function form(angular){
  return (u,v,lift=0)=>{
    const a=sweep*u,h=v-.5;
    const w=(angular?.777:.698)+v*.198+.037*Math.cos(5.6*v)+lift;
    const cut=angular?.171*Math.abs(Math.sin(a*3.5))**1.3*(v**5-(1-v)**5):0;
    return [w*Math.sin(a)+.143*h,.337+2.599*v+.147*Math.sin(a+.711*v)+cut,
      w*.893*Math.cos(a)-.153*h];
  };
}

function baseCuff(s,at){
  const shellTint=hue('#ae8e79'),inner=hue('#5c4c47'),rim=hue('#dbc2a5');
  const section=[[.024,-.118,inner],[.006,-.102,inner],[0,-.064,rim],[.011,-.018,rim],
    [.021,0,shellTint],[.15,0,shellTint],[.3,0,shellTint],[.48,0,shellTint],[.65,0,shellTint],[.801,0,shellTint],
    [.977,0,shellTint],[.994,-.013,rim],[1,-.046,rim],[.997,-.092,inner],[.981,-.118,inner],
    [.833,-.118,inner],[.666,-.118,inner],[.499,-.118,inner],[.332,-.118,inner],[.161,-.118,inner]];
  s.rows(104,section.length,(t,q)=>{
    const [v,d,paint]=section[Math.round(q*section.length)];
    s.point(...at(1-2*t,v,d),paint,.883+.108*Math.sin(4*v+t*5)+.049*Math.cos(11*t+4*v));
  });
  for(const side of [-1,1]){
    s.rows(25,3,(t,u)=>s.point(...at(side,t,-.118*u),inner,.902-.342*u),true);
    for(const depth of [-.089,-.016])
      line(s,t=>[...at(side,t,depth),.014],brass,30,6);
  }
}

function wrap(s,at,lo,hi,tint,offset=.019){
  const face=hue(tint),rim=hue(slate),under=hue(jet);
  const section=[[0,-.02,under],[0,-.003,rim],[.044,.004,face],[.5,.008,face],[.956,.004,face],
    [1,-.003,rim],[1,-.02,under]];
  s.rows(section.length-1,104,(t,u)=>{
    const [q,d,c]=section[Math.round(t*(section.length-1))];
    s.point(...at(2*u-1,lerp(lo,hi,q),offset+d),c,.934+.154*Math.cos(13*u));
  },true);
}

// A triangle on the curved surface is subdivided along both axes, so that
// none of the long, thin tips cut into the underlying shell.
function tooth(s,at,A,B,C,colour,z=.024){
  const paint=hue(colour);
  s.rows(8,4,(t,u)=>{
    const x=lerp(lerp(A[0],B[0],u),C[0],t),y=lerp(lerp(A[1],B[1],u),C[1],t);
    const ridge=Math.min(1,t*9,1-t)*Math.sin(Math.PI*u);
    s.point(...at(x,y,z+.018*ridge),paint,.731+.364*ridge+.134*t);
  },true);
}

function traverseCuff(s,at,A,B,tone=ink,w=.012,lift=.041,n=7){
  line(s,t=>[...at(lerp(A[0],B[0],t),lerp(A[1],B[1],t),lift),w],tone,n,5);
}

function armband(s,pale){
  const at=form(false);
  baseCuff(pale,at);
  for(const [a,b] of [[.019,.048],[.119,.149],[.318,.362],[.52,.561],[.721,.758],[.888,.919],[.964,.981]]){
    wrap(s,at,a,b,jet);
    line(s,u=>[...at(2*u-1,b+.008,.023),.009],ink,90,5);
  }
  for(const [lo,hi,n] of [[.051,.116,23],[.153,.313,24],[.367,.518,17],[.568,.715,17],[.762,.884,21]]){
    const step=2/n;
    for(let j=0;j<n;j++){
      const a=j*step-1,b=a+step,m=(a+b)*.5;
      const mid=(lo+hi)*.5;
      if(n===24){
        // Long dark teeth alternate with narrow, light returns.
        tooth(s,at,[a,hi],[b-.018,hi],[a+.024,lo],ink);
        traverseCuff(s,at,[a,hi],[a+.024,lo],jet,.008);
        traverseCuff(s,at,[a,mid],[m+.013,mid],slate,.006);
      }else if(n===17){
        const offset=(lo<.5?.31:-.31)*step;
        for(const d of [0,.078*step]){
          traverseCuff(s,at,[m+d,lo],[m+d+offset,mid],jet,.007);
          traverseCuff(s,at,[m+d+offset,mid],[m+d,hi],jet,.007);
        }
        if(j%3===0)tooth(s,at,[m,lo],[m+offset,mid],[m,hi],slate,.014);
      }else if(n===21){
        traverseCuff(s,at,[a,lo],[b,hi],ink,.009);
        traverseCuff(s,at,[a,mid],[m,mid],ink,.006);
        tooth(s,at,[a,hi],[m,hi],[a,mid],slate,.016);
      }else{
        traverseCuff(s,at,[a,lo],[m,hi]);traverseCuff(s,at,[m,hi],[b,lo]);
        if(j%2)tooth(s,at,[a,lo],[m,hi],[b,lo],ink);
      }
    }
  }
  for(let i=0;i<7;i++){
    const x=-.98+i*.279;
    tooth(s,at,[x,.926],[x+.25,.926],[x+.192,.963],jet);
  }
}

function patterned(s,pale){
  const at=form(true);
  baseCuff(pale,at);
  wrap(s,at,.019,.042,ink);
  wrap(s,at,.927,.957,ink);
  const inkLine=(a,b,tint=jet,width=.013)=>traverseCuff(s,at,a,b,tint,width,.044,12);
  for(let j=0;j<6;j++){
    const u=(j-3)/3,d=1/3;
    const outline=[[u,.939],[u+d*.5,.707],[u+d,.939]];
    for(let l=0;l<2;l++){
      const [a,b]=outline.slice(l,l+2);
      inkLine(a,b,ink,.024);
      for(let h=0;h<8;h++){
        const x=lerp(a[0],b[0],h/8),y=lerp(a[1],b[1],h/8);
        const k=l===0?1:-1;
        inkLine([x,y],[x+.024*k,y+.018],ink,.006);
      }
    }
    // Split arrows, echoing the stepped points along the upper edge.
    for(let h=0;h<3;h++){
      const b=u+d*(.23+.18*h),t=.927;
      tooth(s,at,[b-.027,t],[b+.069,t],[b+.018,t-.061],slate);
      inkLine([b-.032,t-.009],[b+.016,t-.092],jet,.011);
      inkLine([b+.016,t-.092],[b+.068,t-.01],jet,.011);
    }
    for(const q of [.183,.206]){
      const x=u+q;
      inkLine([u,.618],[x,.791],ink,.01);
      inkLine([x,.791],[u+d,.637],ink,.01);
    }
  }
  // A flower is inked into the broad front panel and two smaller mirrored
  // panels wrap onto the reverse face.
  for(const x of [-.68,0,.68]){
    const size=x===0?1:.83,base=.448;
    const pos=(a,d,lift=.034)=>at(x+size*.281*d*Math.sin(a),base+.231*size*d*Math.cos(a),lift);
    for(let j=0;j<12;j++){
      const a=j*tau/12;
      const d=j%2?.727:.864;
      const petal=hue(j%2?ink:slate);
      s.rows(13,6,(t,u)=>{
        const q=(2*u-1)*.21*Math.sin(Math.PI*t)**.784;
        s.point(...pos(a+q,t*d,.036+.029*Math.sin(Math.PI*t)*Math.sin(Math.PI*u)),
          petal,.752+.23*t+.117*Math.sin(u*4.2));
      },true);
      line(pale,t=>[...pos(a,.049+.489*t,.066),.006-.004*t],shell,9,5);
      for(let q=0;q<8;q++){
        const w=.004+.006*Math.sin(q*7)**2;
        s.stud(...pos(a+.191*Math.sin(1.997*q),d+.022*q,.046),w,w,w,ink,5,3);
      }
    }
    for(const [r,w] of [[.921,.011],[1,.018],[1.073,.009]]){
      line(s,t=>[...pos(t*tau,r+.082*Math.cos(tau*t*5),.037),w],jet,96,6);
    }
    for(let j=0;j<16;j++){
      const a=j*tau/16;
      const A=[x+size*.331*Math.sin(a),base+.255*size*Math.cos(a)];
      const B=[x+size*.341*Math.sin(a+.291),base+.269*size*Math.cos(a+.291)];
      const C=[x+size*.372*Math.sin(a+.172),base+.313*size*Math.cos(a+.172)];
      tooth(s,at,A,B,C,j%2?slate:ink);
    }
  }
  // A wide sawtooth border with split quills at the lower opening.
  for(let j=0;j<14;j++){
    const a=-1+j/7,b=a+1/7,c=(a+b)*.5;
    tooth(s,at,[a,.062],[b,.062],[c,.211],ink);
    tooth(pale,at,[a+.025,.076],[b-.025,.076],[c,.169],biscuit,.051);
    inkLine([a,.051],[c,.226],jet,.009);
    inkLine([b,.051],[c,.226],jet,.009);
    for(let n=0;n<4;n++){
      const y=.076+n*.023;
      inkLine([c-.021,y],[c+.01,y+.016],slate,.006);
    }
  }
}

// Draw the large tapering strokes first, then turn their shared plane around
// the arm. The width of each cut varies from the shoulder down to the wrist.
function cutwork(s,pale,large){
  const cut=(p,colour=jet,edge=slate,depth=0)=>{
    const path=p.map(([x,y,w,z=0])=>[x,y,depth+z,w]);
    strip(s,path,colour,edge,Math.max(10,(p.length-1)*9));
  };
  const glint=(p,colour=veil)=>{
    stroke(pale,p.map(([x,y,w,d=.067])=>[x,y,d,w]),colour,6*(p.length-1));
  };
  if(!large){
    // Broad hook around the open shoulder, with a second point cut into it.
    cut([[-.994,2.573,.003],[-.902,3.036,.069],[-.678,3.322,.117],
      [-.271,3.526,.123],[.211,3.535,.069],[.756,3.498,.003]]);
    cut([[.557,3.494,.006],[.463,3.353,.055],[.348,3.208,.067],[.196,3.09,.003]]);
    cut([[-.166,3.52,.019],[-.467,3.211,.122],[-.532,2.886,.153],[-.263,2.601,.151],
      [.147,2.525,.142],[.542,2.627,.076],[.769,2.941,.003]],jet,slate,.022);
    cut([[-.588,3.11,.004],[-.654,2.667,.077],[-.76,2.288,.095],[-.832,2.002,.004]]);
    // Keep a hard corner between the two prongs of the central V.
    cut([[-.863,2.002,.008],[-.518,1.849,.083],[-.247,1.633,.115]]);
    cut([[-.252,1.592,.113],[-.102,1.976,.13],[-.034,2.333,.126],[-.013,2.493,.072]]);
    cut([[-.289,2.606,.073],[-.331,2.278,.103],[-.413,2.037,.002]],ink,slate,-.014);
    cut([[.364,2.549,.052],[.309,2.199,.075],[.202,1.872,.092],[.026,1.552,.002]],ink);
    cut([[.89,2.714,.003],[.741,2.279,.067],[.429,1.997,.082],[.134,1.803,.002]]);
    cut([[.397,2.046,.002],[.601,1.947,.057],[.804,1.656,.003]]);
    cut([[-.858,2.001,.005],[-.951,1.493,.058],[-.929,1.117,.083],[-.87,.902,.007]]);
    cut([[-.902,.943,.013],[-.721,1.087,.062],[-.577,1.163,.004]]);
    cut([[-.666,1.972,.002],[-.725,1.509,.049],[-.647,1.174,.01]]);
    cut([[-.431,1.47,.005],[-.304,1.141,.093],[-.234,.758,.111],[-.24,.293,.082],[-.389,.029,.002]]);
    cut([[-.241,.691,.018],[-.054,1.051,.105],[.163,1.288,.072],[.253,1.447,.009]]);
    cut([[.137,1.272,.007],[.314,1.113,.054],[.407,1.063,.012]]);
    cut([[.369,1.071,.041],[.612,1.553,.063],[.819,1.829,.003]]);
    glint([[-.668,3.303,.004],[-.457,3.415,.012],[-.13,3.478,.004]]);
    glint([[-.481,2.888,.002],[-.312,2.71,.009],[-.089,2.641,.004]]);
    glint([[-.074,2.411,.003],[-.136,2.127,.011],[-.21,1.886,.003]]);
  }else{
    // The larger shoulder piece curls inward twice. The negative channels
    // separate the black bands before they divide into three long flame tips.
    cut([[-1.091,2.654,.002],[-.839,3.16,.078],[-.422,3.477,.109],
      [.029,3.642,.097],[.522,3.667,.06],[.89,3.452,.002]]);
    cut([[.474,3.617,.01],[.891,3.463,.118],[.972,3.11,.112],[.799,2.911,.082],
      [.592,2.964,.074],[.526,3.138,.005]],jet,smoke,.017);
    cut([[.009,3.462,.004],[.357,3.537,.088],[.632,3.414,.074],[.667,3.206,.003]]);
    cut([[-.943,2.554,.005],[-.734,2.898,.107],[-.417,3.144,.149],[-.064,3.123,.148],
      [.219,2.929,.131],[.213,2.674,.093],[.022,2.565,.061],[-.113,2.668,.004]],jet,slate,.034);
    cut([[-.546,2.884,.003],[-.386,2.655,.116],[-.054,2.428,.134],
      [.304,2.491,.131],[.511,2.842,.061],[.461,3.031,.003]]);
    cut([[-.424,3.414,.005],[-.027,3.349,.091],[.373,3.114,.094],[.681,2.859,.069],[1.033,2.808,.001]],ink);
    cut([[.598,2.927,.006],[.649,2.614,.094],[.849,2.47,.071],[1.16,2.51,.005]]);
    cut([[.267,2.561,.004],[.567,2.358,.098],[.887,2.334,.067],[1.111,2.469,.003]]);
    cut([[-1.009,2.611,.006],[-.758,2.341,.128],[-.458,2.118,.129]]);
    cut([[-.496,2.083,.116],[-.257,2.261,.117],[-.131,2.388,.031]]);
    cut([[-.934,2.247,.016],[-.702,1.987,.085],[-.312,1.837,.076]]);
    cut([[-.344,1.82,.069],[-.067,1.977,.101],[.178,2.303,.008]]);
    cut([[-.867,2.163,.005],[-.973,1.691,.119],[-.886,1.302,.075],[-.616,1.044,.008]]);
    cut([[.849,2.324,.008],[.528,2.057,.121],[.198,1.801,.164],[-.178,1.481,.113],
      [-.267,1.211,.036],[-.178,.986,.004]]);
    cut([[.262,1.863,.028],[.446,1.578,.087],[.741,1.431,.004]]);
    cut([[.999,2.082,.004],[.816,1.819,.074],[.646,1.737,.082],[.468,1.796,.004]]);
    cut([[-.754,1.691,.002],[-.609,1.481,.087],[-.332,1.306,.006]]);
    cut([[-.792,1.237,.006],[-.611,1.001,.109],[-.463,.646,.115],[-.608,.245,.027],[-.796,.089,.003]]);
    cut([[-.534,1.384,.002],[-.348,.991,.066],[-.102,.688,.114],[.014,.338,.086],[-.077,.063,.004]]);
    cut([[.669,1.489,.006],[.509,1.333,.074],[.187,1.163,.101],[.099,.987,.059],[.328,.77,.006]]);
    cut([[.336,1.218,.002],[.454,.937,.073],[.701,.756,.092],[.768,.532,.059],[.662,.247,.005]]);
    glint([[-.859,2.969,.002],[-.68,3.279,.01],[-.326,3.49,.015],[.173,3.59,.002]],shell);
    glint([[-.47,3.192,.005],[-.118,3.213,.012],[.142,3.053,.007]],brass);
    glint([[.611,2.147,.003],[.293,1.91,.013],[-.089,1.649,.012],[-.254,1.421,.002]],shell);
    glint([[-.717,1.113,.004],[-.539,.893,.012],[-.486,.593,.006]],shell);
    glint([[.701,3.481,.003],[.807,3.273,.012],[.786,3.022,.002]],brass);
  }
  for(const mesh of [s,pale]){
    const p=mesh.positions;
    for(let i=0;i<p.length;i+=3){
      const x=p[i],y=p[i+1],d=p[i+2],a=x*(large?1.224:1.084);
      const radius=.724+.099*y+.086*Math.sin(y*1.985);
      p[i]=(radius+d)*Math.sin(a)+.143*(y-1.87);
      p[i+2]=(radius+d)*Math.cos(a)-radius+.134*Math.sin(1.791*y);
    }
  }
}

export function sleeve(b,part,id){
  const dark=new Relief(),inlay=new Relief();
  if(id===geometric)patterned(dark,inlay);
  else if(id===bands)armband(dark,inlay);
  else cutwork(dark,inlay,id===shoulder);
  dark.finish(b);
  inlay.finish(part('porcelain-lines',0,zero,'skull'));
}
