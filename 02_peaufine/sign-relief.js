import { Relief } from './woodland-relief.js?v=2';
import { line, tau, lerp } from './sculpting.js?v=1';
import { colours, strip, stroke, cab, diamond } from './carved-lines.js?v=1';

const web='wix-upload-2026-063',sky='wix-upload-2026-036',digits='wix-upload-2024-036';
export const arrowsId='wix-upload-2026-075';
export const fineSigns=new Set([web,sky,digits,arrowsId]);
const {jet,ink,slate,smoke,veil,biscuit}=colours;
const pewter='#a29891',polish='#ded1c3',worn='#645e63';

// The two elbow tattoos have independent hubs. Calculate the colour,
// ridge, knot and reflected thread along the very same curved strand.
function silk(b,glints){
  function fan(x,y,scale,turn,side){
    const angles=Array.from({length:8},(_,i)=>.12+i*.40+turn+.027*Math.sin(2.71*i+side));
    function at(a,r,lift=0){
      const u=r*Math.cos(a),v=r*Math.sin(a);
      return [x+scale*u,y+scale*v,side*.091+scale*(.238*(1-r*r)-.164*u*u+.075*side*u)+lift];
    }
    for(let i=0;i<angles.length;i++){
      const a=angles[i],reach=1+.033*Math.sin(i*5.02);
      line(b,t=>[...at(a,t*reach),.006+.012*(1-t*t)],ink,20,7);
      line(glints,t=>{
        const r=.06+.902*t,w=.006+.012*(1-(r/reach)**2);
        return [...at(a,r,.915*w),.0038*Math.sin(Math.PI*t)+.0008];
      },pewter,17,5);
      if(i===7)continue;
      const next=angles[i+1];
      for(const r of [.22,.37,.53,.70,.87]){
        const bow=.12+.019*Math.sin(i+8*r);
        function cross(t,h=0){
          const sag=Math.sin(t*Math.PI);
          return at(lerp(a,next,t),r*(1-bow*sag),h-.018*r*sag);
        }
        const length=6+Math.round(r*5),twist=Math.sin(i*2+r*19);
        line(b,t=>[...cross(t),.008+.0034*Math.abs(2*t-1)],twist>.1?smoke:slate,length,6);
        if(twist>-.38)line(glints,t=>[...cross(.06+.88*t,.007),.0008+.0029*Math.sin(Math.PI*t)],polish,length,5);
        if(twist>.4){
          const [u,v,d]=at(a,r,.008);
          glints.stud(u,v,d,.015,.014,.013,pewter,7,4);
        }
      }
    }
    const [cx,cy,cz]=at(0,0);
    b.stud(cx,cy,cz,.037,.035,.029,jet,10,5);
  }
  fan(-.32,.27,1.05,.36,1);
  fan(.54,.51,.78,-.90,-1);
}

function emblem(b,bright){
  // Open sun, crescent and two interwoven triangles from the 2026 fingers.
  const x=0,y=1.40;
  b.hoop(x,y,0,.243,.027,ink,56,9);
  bright.hoop(x,y,.023,.243,.005,pewter,56,5);
  for(let i=0;i<12;i++){
    const a=tau*i/12,c=Math.cos(a),s=Math.sin(a);
    const ray=(r,d,w)=>[r*c,y+r*s,d,w];
    const end=.417+(i%2?-.015:.019);
    strip(b,[ray(.252,0,.011),ray(.294,.017,.025),ray(.355,.025,.014),ray(end,.013,.001)],slate,pewter);
    stroke(bright,[ray(.272,.026,.002),ray(.302,.033,.006),ray(end-.008,.02,.001)],polish);
    const h=a+tau/24;
    bright.stud(.242*Math.cos(h),y+.242*Math.sin(h),.027,.012,.012,.007,biscuit,7,4);
  }
  const moon=(t,z=0)=>{
    const a=Math.PI*(.851+1.298*t),r=.229+.016*Math.sin(Math.PI*t);
    return [-.53+r*Math.cos(a),.734+r*Math.sin(a),.059+.041*Math.sin(Math.PI*t)+z];
  };
  strip(b,Array.from({length:15},(_,i)=>{
    const t=i/14;
    return [...moon(t),.002+.081*Math.sin(Math.PI*t)**1.42];
  }),ink,veil,52);
  line(bright,t=>[...moon(t,.006+.039*Math.sin(Math.PI*t)**1.42),.001+.006*Math.sin(Math.PI*t)],polish,35,6);
  line(b,t=>{
    const a=.797*tau*t+.352*tau;
    return [-.53+.211*Math.cos(a),.60+.211*Math.sin(a),.021,.009];
  },slate,36,7);
  // Adjacent crossings swap depth twice per side, keeping six open points.
  for(let k=0;k<2;k++){
    const corner=i=>[.48+.257*Math.sin(i*tau/6),.64+.257*Math.cos(i*tau/6)];
    for(let j=0;j<3;j++){
      const [x1,y1]=corner(k+2*j),[x2,y2]=corner(k+2*j+2);
      const edge=(t,d)=>[lerp(x1,x2,t),lerp(y1,y2,t),.057+.032*Math.sin(t*tau)+d];
      strip(b,Array.from({length:9},(_,i)=>[...edge(i/8,0),.019]),jet,pewter,20);
      line(bright,t=>[...edge(t,.013),.004],polish,20,5);
      cab(bright,x1,y1,.065,.019,pewter,7);
    }
  }
}

// Keep straight corners on the four marks. Each fold has its own bevel,
// and the engraved line stops before it reaches the end of a stroke.
function mark(b,bright,points,w){
  for(let j=0;j<points.length-1;j++){
    const p=points[j],q=points[j+1];
    const at=(t,d,r)=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t),lerp(p[2],q[2],t)+d,r];
    strip(b,[at(0,0,j===0?.48*w:w),at(.46,.003,w),at(1,0,j+2===points.length?.52*w:w)],ink,smoke,6);
    stroke(bright,[at(.09,.48*w+.004,.001),at(.45,.52*w+.006,w*.19),at(.89,.48*w+.004,.001)],pewter,.003,6,5);
    if(j>0)b.stud(...p,w*.92,w*.93,w*.5,slate,8,4);
  }
}
function digitsArc(b,bright){
  // A shallow arc shows all four silhouettes at once from the path.
  const at=(a,y,lift=0)=>[(.945+lift)*Math.sin(a),y,(.945+lift)*Math.cos(a)-.86];
  line(b,t=>[...at((t-.5)*1.92,.391),.018],slate,42,7);
  line(bright,t=>[...at((t-.5)*1.92,.398,.016),.005],polish,42,5);
  for(let i=0;i<4;i++){
    const a=(i-1.5)*.474;
    const place=pts=>pts.map(([x,y])=>at(a+x,y,.054*Math.sin(4*y-.35)));
    mark(b,bright,place([[-.13,.66],[0,.48],[.13,.66]]),.022);
    const sign=i%2?[[-.13,.91],[.13,.91],[-.13,.64],[.13,.64]]:[[-.13,.75],[0,.946],[.13,.75]];
    mark(b,bright,place(sign),.021);
    stroke(b,[at(a,.391),at(a,.431,.027),at(a,.489,.055)],slate,.009,7);
    cab(bright,...at(a,.704,.052),.031,polish,8);
  }
}

// Both parts of this tattoo stay in one coordinate system. Preserve
// the two rows of six original strokes without substituting new letters.
function signs(b,bright){
  const strokes=[
    [[0,0],[.10,.04],[.10,.18],[0,.21]],
    [[0,.20],[.10,.20],[.05,0],[0,.20]],
    [[.09,.20],[.02,.20],[0,.15],[0,.05],[.07,0]],
    [[0,0],[0,.20],[.10,.11],[0,.11]],
    [[0,.20],[.09,.20],[.09,0],[0,0]],
    [[0,.20],[.05,0],[.10,.20]]
  ];
  for(let row=0;row<2;row++)for(let i=0;i<6;i++){
    const x=(i-2.5)*.217-.052+(i<3?-.034:.034),y=.566+row*.695;
    const path=strokes[(i+row*2)%strokes.length];
    mark(b,bright,path.map(([u,v])=>[x+u,y+v,-.016-.155*(x+u)**2]),.016);
  }
}
function arrows(b,bright){
  // A sharp spine divides the two planes of each arrowhead.
  function tip(x,y,dx,dy,size){
    const point=(u,v,d,w)=>[x+size*(v*dx+u*dy),y+size*(v*dy-u*dx),d,w];
    strip(b,[point(0,0,0,.104*size),point(0,.057,.009,.085*size),
      point(0,.136,.005,.035*size),point(0,.196,0,.001)],jet,veil,13);
    stroke(bright,[point(0,0,.056*size+.003,.006),point(0,.062,.046*size+.014,.008),point(0,.14,.018*size+.009,.005),
      point(0,.194,.003,.001)],polish,.005,11);
  }
  strip(b,[[0,.221,0,.024],[0,.97,0,.031],[0,1.92,0,.024]],slate,pewter,28);
  strip(b,[[-.715,1.052,-.014,.019],[0,1.052,-.027,.028],[.715,1.052,-.014,.019]],slate,pewter,26);
  stroke(bright,[[0,.255,.016],[0,1,.022],[0,1.925,.016]],polish,.005,22);
  for(const side of [-1,1]){
    tip(side*.707,1.052,side,0,1);
    stroke(bright,[[.182*side,1.052,.007],[.687*side,1.052,.001]],polish,.0045,11);
    mark(b,bright,[[.139*side,1.564,0],[.139*side,1.79,0]],.022);
  }
  tip(0,1.901,0,1,1);
  for(let i=-1;i<=1;i++)tip(i*.139,.316,0,-1,.63);
  b.hoop(0,1.052,.042,.169,.023,ink,44,9);
  bright.hoop(0,1.052,.061,.169,.007,polish,44,6);
  for(let i=0;i<24;i++){
    const a=tau*i/24;
    bright.stud(.169*Math.cos(a),1.052+.169*Math.sin(a),.065,.007,.007,.005,biscuit,6,4);
  }
  diamond(b,0,1.052,.025,.075,.081,slate);
  cab(bright,0,1.052,.056,.046,pewter,10);
}

export function raisedSign(b,part,id,code){
  const body=new Relief(),light=new Relief();
  if(id===web)silk(body,light);
  else if(id===sky)emblem(body,light);
  else if(id===digits)digitsArc(body,light);
  else if(code==='symbols')signs(body,light);
  else arrows(body,light);
  body.finish(b);
  light.finish(part(id===web?'silk-rims':'inlaid-silver',0,[0,0,0],'mechanism'));
}
