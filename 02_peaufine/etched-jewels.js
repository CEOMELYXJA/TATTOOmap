import { Relief } from './woodland-relief.js?v=2';
import { hue, line, tau, lerp } from './sculpting.js?v=1';
import { colours, cab, diamond, rosette, spiral, stroke, strip } from './carved-lines.js?v=1';

const {jet,ink,slate,gneiss,smoke,brass,shell,biscuit,porcelain,veil}=colours;
const zero=[0,0,0];
const upperId='wix-upload-2024-009',pendantId='wix-upload-2024-026',wheelId='wix-upload-2026-080';
export const etchedDesigns=new Set([upperId,pendantId,wheelId]);

// The two rosettes are independent reliefs sharing one frame. Their open
// rims overlap, but the upper blossom has rounder petals than the lower one.
function mandala(s,pale,part,upper){
  const x=upper?.114:-.131,y=upper?2.563:.949,z=upper?-.073:.118;
  const r=upper?1.022:.953,count=8,shift=upper?.174:.007;
  const local=(a,d,q=0,h=0)=>[x+r*(Math.sin(a)*d+Math.cos(a)*q),
    y+r*(Math.cos(a)*d-Math.sin(a)*q),z+h+.15*(1-d*d)];
  const at=(a,d,q,h,w)=>[...local(a,d,q,h),r*w];
  const tie=(d,radius,col,h)=>s.hoop(x,y,z+.15*(1-d*d)+h,d*r,radius*r,col,64,6);
  for(const [d,k,c] of [[.183,.013,slate],[.437,.019,ink],[.484,.014,brass],[.502,.012,jet]])tie(d,k,c,.028);
  for(let j=0;j<count;j++){
    const a=shift+j*tau/count,offset=tau/count*.5;
    const tall=upper?.993:1,mid=upper?.749:.813;
    // Open lancets and interleaved chevrons trace the two ink borders.
    for(const side of [-1,1]){
      strip(s,[
        at(a,.516,.211*side,.003,.017),
        at(a,.611,.26*side,.014,.045),
        at(a,mid,.219*side,.043,.036),
        at(a,.893,.11*side,.033,.028),
        at(a,tall,0,.025,.005)
      ],jet,slate,22);
      stroke(pale,[at(a,.551,.173*side,.014,.01),at(a,.684,.201*side,.047,.015),
        at(a,.856,.102*side,.046,.009),at(a,.976,.0,.039,.003)],biscuit);
      strip(s,[at(a,.417,0,.072,.01),at(a,.553,.16*side,.065,.026),
        at(a,.681,.092*side,.041,.024),at(a,.802,.001,.039,.006)],ink,smoke,13);
      const b=a+offset;
      const edge=[at(b,.458,.033*side,-.004,.01),at(b,.541,.116*side,-.013,.032),
        at(b,.711,.121*side,-.026,.028),at(b,.829,.0,.009,.004)];
      if(upper)stroke(s,edge,ink,14);
      else strip(s,edge,jet,slate,15);
    }
    const slot=local(a+offset,.898,0,.0);
    if(upper)diamond(s,...slot,.039,.052,slate);
    else cab(pale,...local(a+offset,.722,0,.034),.033,brass,9);
    // Stippling is denser near the centreline, with a clean paper margin.
    for(let j=0;j<14;j++){
      const d=.535+.168*(j%7)/6,q=(j<7?1:-1)*(.023+.04*Math.sin(9.534*j)**2);
      const w=.005+.008*Math.cos(j*2.2)**4;
      s.stud(...local(a,d,q,.049),w,w,w*.615,j%3?ink:gneiss,5,3);
    }
  }
  const core=new Relief(),n=upper?15:12;
  for(let j=0;j<n;j++){
    const a=j*tau/n+.291,dx=Math.cos(a),dy=Math.sin(a),w=upper?.058:.074;
    const pt=(d,v,h,k)=>[r*(dx*d-dy*v),r*(dy*d+dx*v),h,k*r];
    strip(core,[pt(.018,0,.024,.003),pt(.117,.005,.061,w*.433),pt(.304,.018,.074,w),
      pt(.393,.013,.047,w*.46),pt(.457,0,.021,.003)],upper?ink:slate,upper?slate:ink,17);
    stroke(core,[pt(.069,0,.056,.004),pt(.174,.007,.095,.008),pt(.311,.016,.112,.004),pt(.418,0,.068,.001)],shell,14);
    if(!upper)for(const side of [-1,1]){
      stroke(core,[pt(.137,.016*side,.014,.005),pt(.234,.047*side,.066,.009),
        pt(.371,.079*side,.051,.016),pt(.44,.094*side,.047,.003)],ink,11);
    }
  }
  cab(core,0,0,.103,r*.076,upper?brass:veil);
  core.finish(part('mandala-heart',upper?1:-1,[x,y,z+.192],'mechanism'));
  // A turned inner rim gives the open lattice thickness from the side.
  const tone=hue(porcelain);
  pale.rows(9,64,(t,u,a)=>{
    const d=.054+.399*t;
    pale.point(...local(a,d,0,-.027),tone,.592+.256*t+.093*Math.sin(n*a));
  });
  tie(.451,.015,slate,-.031);
}

function footJewel(s,pale,part){
  // Open heart, paired scrolls and a long beaded fall from the foot piece.
  const knot=2.183;
  for(const side of [-1,1]){
    const v=(x,y,z,r)=>[side*x,y,z-.136*x*x,r];
    const edge=[v(0,1.552,.034,.014),v(.191,1.816,.026,.033),v(.519,1.973,.004,.038),
      v(.843,2.218,-.016,.039),v(.914,2.507,-.031,.021),v(.73,2.613,-.041,.01),
      v(.419,2.733,-.027,.009),v(.172,2.955,.002,.008),v(.033,3.14,.041,.004)];
    stroke(s,edge,ink,53,8);
    const rib=t=>{
      const a=t*1.282,w=.818*Math.sin(a);
      return v(w,1.548+.322*a+.39*a*a,.059,.011);
    };
    line(pale,rib,shell,38,6);
    for(let j=0;j<29;j++){
      const t=.028+.0291*j,[x,y,z]=rib(t),k=.014+.006*Math.cos(j*3.4);
      s.stud(x,y,z+.012,k,k,.012,slate,6,4);
    }
    const inside=[v(.0,1.937,.094,.01),v(.186,2.101,.132,.027),
      v(.41,2.392,.128,.023),v(.449,2.641,.119,.018),v(.294,2.711,.149,.013)];
    stroke(s,inside,jet,28,8);
    spiral(s,side*.31,2.538,.128,.171,1.699,5.711,ink,.021,side);
    const c=v(.847,2.513,-.018);
    rosette(s,...c.slice(0,3),.058,5,ink);
    s.branch([v(.11,1.706,.101,.026),v(.196,1.475,.086,.018),
      v(.346,1.582,.039,.013),v(.349,1.692,.062,.009),v(.305,1.669,.078,.001)],ink,23,6);
    for(let j=0;j<6;j++){
      const p=v(.468+.017*Math.sin(j*.75),1.618+.061*j,.014);
      const k=j===0?.021:.013;
      s.stud(...p.slice(0,3),k,k,k,ink,6,4);
    }
    diamond(s,.471*side,1.496,.017,.019,.067,ink);
    stroke(s,[v(.186,2.171,.136,.011),v(.128,2.463,.127,.023),
      v(.163,2.706,.093,.017),v(.027,2.881,.023,.003)],jet,27,7);
  }
  strip(s,[[0,1.927,.091,.004],[-.021,knot,.132,.034],[.011,2.419,.171,.018],
    [.053,2.553,.13,.005]],slate,ink,19);
  rosette(pale,.012,3.109,.049,.091,7,slate);
  for(let j=0;j<6;j++){
    const k=j===0?.029:.014;
    s.stud(.009*j,3.226+.062*j,.031,k,k,k,ink,6,4);
  }
  rosette(s,0,1.454,.054,.098,8,ink);
  const chain=new Relief();
  for(let j=0;j<5;j++){
    const y=-.085-.152*j;
    chain.stud(0,y,0,.019,.021,.019,ink,6,4);
    if(j===1||j===3)rosette(chain,0,y-.076,.005,.077,6,j===1?jet:slate);
    else cab(chain,0,y-.071,0,.031,ink,7);
  }
  diamond(chain,0,-.932,0,.049,.155,jet);
  for(let j=0;j<6;j++){
    const k=.018-.0018*j;
    chain.stud(0,-1.142-.044*j,.012,k,k,k,ink,7,4);
  }
  chain.finish(part('pendant-fall',0,[0,1.43,.045],'mechanism'));
}

function radial(s,pale,part){
  const y=2.644,star=new Relief();
  const local=(a,d,q,h)=>[Math.sin(a)*d+q*Math.cos(a),y+Math.cos(a)*d-q*Math.sin(a),h-.181*d*d];
  for(let i=0;i<8;i++){
    const a=.182+i*tau/8;
    const rod=(d,q,w)=>[...local(a,d,q,.083),w];
    const h=i%2?.877:.972;
    stroke(s,[rod(.116,0,.023),rod(.514,0,.016),rod(h,0,.004)],ink,16,6);
    for(const sign of [-1,1]){
      stroke(s,[rod(.331,.075*sign,.01),rod(h-.067,.062*sign,.005)],ink,5,6);
    }
    for(const [j,d] of [.321,.477,.541,.59].entries()){
      const w=.127+.039*Math.cos(i*2.1+j*1.73);
      stroke(s,[rod(d,-w,.01),rod(d,w,.011)],jet,3,6);
    }
    for(const side of [-1,1]){
      const [x,y,z]=local(a,.397,.139*side,.105);
      cab(s,x,y,z,.021,slate,7);
    }
    const c=hue(slate);
    star.rows(7,7,(t,u,b)=>{
      const w=.036*(1-t)*Math.cos(b),d=.141+.339*t;
      star.point(Math.sin(a)*d+w*Math.cos(a),Math.cos(a)*d-w*Math.sin(a),
        Math.sin(b)*.031*(1-t),c,.654+.286*u);
    });
  }
  for(let j=0;j<69;j++){
    const a=tau*j/69,k=.004+.011*Math.sin(j*13.281)**4;
    s.stud(...local(a,.641,0,.042),k,k,k,ink,5,4);
  }
  for(let j=0;j<3;j++){
    const d=.657+.052*j;
    line(s,t=>{
      const a=lerp(1.593+j*.12,4.739-j*.13,t);
      return [...local(a,d,0,.073),.006+.011*Math.sin(t*Math.PI)];
    },j===1?jet:slate,43,6);
  }
  star.hoop(0,0,.009,.124,.018,ink,30,8);
  star.finish(part('mandala-heart',.72,[0,y,.151],'mechanism'));
  for(let j=-2;j<=2;j++){
    const d=j*.052;
    s.branch([[d,2.339,-.067,.006],[d-.016,1.869,.021,.012],
      [d+.041,1.547,.046,.013],[d+.017,1.201,.069,.005]],j===0?slate:ink,13,6);
  }
  // Crossed arcs and stacked open diamonds below the radial figure.
  for(const side of [-1,1]){
    line(s,t=>[lerp(-.873,.873,t),1.397+side*(.347*Math.sin((t-.5)*3.181)+.067*Math.sin(t*6.151)),.101-.157*(2*t-1)**2,
      .009+.014*Math.sin(t*Math.PI)],ink,34,7);
    for(let j=0;j<7;j++){
      const t=j*.108+.121,x=(t-.5)*1.746,h=1.397+side*(.347*Math.sin((t-.5)*3.181)+.067*Math.sin(t*6.151));
      s.branch([[x-.031,h-.073,.066,.006],[x+.04,h+.096,.076,.009]],slate,3,5);
    }
    const shape=[[0,1.221],[side*.278,.94],[0,.67],[-side*.18,.877],[0,1.029]];
    for(let j=1;j<shape.length;j++)stroke(s,[shape[j-1],shape[j]],ink,.017,3);
    for(let j=0;j<4;j++)stroke(s,[[.317*side,.671+.101*j,.075],[.071*side,.48+.101*j,.075]],jet,.014,4);
  }
  s.hoop(0,.368,.037,.157,.016,ink,36,7);
  line(s,t=>[.116*Math.cos(Math.PI*t),.371+.111*Math.sin(Math.PI*t),.062,.047],ink,23,8);
  diamond(s,0,.248,.069,.034,.232,jet);
  cab(pale,0,y,.131,.101,biscuit);
  for(let j=0;j<16;j++){
    const a=tau*j/16;
    pale.stud(...local(a,.523,0,.014),.024,.023,.019,j%2?brass:veil,7,5);
  }
}

export function etchedPiece(b,part,code,id){
  const s=new Relief(),pale=new Relief();
  if(id===upperId)mandala(s,pale,part,code==='flower');
  else if(id===pendantId)footJewel(s,pale,part);
  else if(id===wheelId)radial(s,pale,part);
  s.finish(b);
  pale.finish(part('porcelain-lines',0,zero,'skull'));
}
