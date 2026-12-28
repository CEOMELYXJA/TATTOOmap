// Coordinates match the photographed floral arrangements. Model the
// jewellery, stems and negative spaces in the same batch as the blooms.
const tau=Math.PI*2,wire='#393039',silver='#aaa093',graphite='#605961';
function bead(b,x,y,z,r,colour=silver){
  b.ball([x,y,z],[r,r,r*.91],colour);
}
function drop(b,x,y,z,w,h,angle=0){
  const pt=(u,v,d=0)=>[x+w*u*Math.cos(angle)-h*v*Math.sin(angle),
    y+w*u*Math.sin(angle)+h*v*Math.cos(angle),z+d];
  const border=[];
  for(let i=0;i<=20;i++){
    const a=i*tau/20;
    border.push(pt(Math.sin(a)*(.82+.18*Math.cos(a)),Math.cos(a)));
  }
  b.path(border,.012,wire);
  for(const side of [-1,1]){
    b.path([pt(0,.98),pt(side*.715,.36),pt(side*.48,-.28),pt(0,-1)],.007,silver);
  }
  b.path([pt(0,.79),pt(.09,.192),pt(-.106,-.41),pt(0,-.934)],.009,wire);
  bead(b,...pt(0,.22,.014),w*.137);
}

function jewel(b){
  for(const side of [-1,1]){
    // Seven graduated loops on either side of the rose, with a chain
    // suspended below the bloom and a pear-cut drop at the centre.
    for(let i=0;i<7;i++){
      const a=.192+i*.287,rx=Math.sin(a)*side,ry=Math.cos(a),size=.16+.068*Math.cos(i*1.8);
      const p=[];
      for(let j=0;j<=14;j++){
        const v=j*tau/14,r=.62+size*(.5-.5*Math.cos(v)),o=.048*Math.sin(v);
        p.push([r*rx+ry*o,1.592+r*ry-rx*o,-.088]);
      }
      b.path(p,.011,wire);
      bead(b,(.62+size)*rx,1.592+(.62+size)*ry,-.083,.017,graphite);
    }
    for(let i=0;i<11;i++){
      const t=i/10,x=side*.579*t,y=.833+.418*t*t;
      b.ring([x,y,.032],.034-.008*t,.009,wire);
      if(i%3===0&&i!==0)drop(b,x+side*.043,y-.064,.033,.031,.081,side*.72);
    }
    const profile=[[.009,.776],[.209,.57],[.199,.38],[.11,.288],[.039,.309]];
    b.path(profile.map(([x,y])=>[side*x,y,.078]),.016,wire);
    for(let j=0;j<4;j++){
      const x=.11+.045*Math.sin(j*.98);
      bead(b,side*x,.557-j*.069,.084,.018);
    }
  }
  b.ring([0,.829,.072],.078,.015,wire);
  bead(b,0,.831,.092,.047);
  drop(b,0,.388,.064,.157,.358);
  drop(b,0,2.384,-.087,.146,.29);
}

function laceFan(b){
  // The inner arc is stitched behind each openwork panel.
  for(const radius of [.717,.805]){
    const arc=[];
    for(let i=0;i<=30;i++){
      const a=-.51+i*.124;
      arc.push([.101+radius*Math.sin(a),1.258+radius*Math.cos(a),-.15]);
    }
    b.path(arc,.016,graphite);
  }
  for(let j=0;j<=12;j++){
    const a=-.382+j*.285,x=Math.sin(a),y=Math.cos(a);
    const len=.25+.116*(j%2);
    const point=(r,d,z)=>[.101+x*r+y*d,1.258+y*r-x*d,z];
    const stem=point(.531,0,-.143);
    const edge=point(.947+len,0,-.14);
    for(const sign of [-1,1]){
      b.path([stem,point(.868,sign*.132,-.152),point(.997,sign*.116,-.131),edge],.012,wire);
      b.path([point(.783,0,-.141),point(.948,sign*.062,-.126),edge],.007,graphite);
    }
    b.path([stem,point(1,0,-.125),edge],.009,graphite);
    bead(b,...edge,.023,wire);
    if(j%2)bead(b,...point(1.049,0,-.114),.045);
  }
  drop(b,.129,-.038,-.127,.083,.119);
}
function scroll(b,x,y,s,sign=1){
  const p=[];
  for(let i=0;i<=24;i++){
    const t=i/24,a=t*7.41,r=.039+.216*t;
    p.push([x+sign*s*r*Math.cos(a),y+s*r*Math.sin(a),-.017+.026*t]);
  }
  b.path(p,.012,wire);
}
function loopHeart(b,x,y,size){
  const p=[];
  for(let i=0;i<=23;i++){
    const a=i*tau/23;
    p.push([x+size*Math.sin(a)**3,y+size*(.79*Math.cos(a)-.31*Math.cos(2*a)-.14*Math.cos(3*a)),.006]);
  }
  b.path(p,.009,wire);
}

// All settings stay in the blossom's own frame, including the three drops
// that must remain visible when the red scan replaces the hand-built petals.
function diamond(b,x,y,z,w,h,slant=0){
  const corner=(u,v,d=0)=>[x+u*w+slant*h*v,y+v*h,z+d];
  const outline=[corner(0,1),corner(1,0),corner(0,-1),corner(-1,0)];
  for(let j=0;j<4;j++){
    const p=outline[j],q=outline[(j+1)%4];
    b.rod(p,q,.014,.014,'#8a6f60');
    const m=corner(0,0,-.008);
    b.rod(p,[p[0]*.36+q[0]*.57+m[0]*.07,p[1]*.36+q[1]*.57+m[1]*.07,z+.013],.009,.004,j%2?'#cfbba6':'#f0d6b1');
  }
}
function pendant(b,x,y,z,dir,h,side=0){
  diamond(b,x,y,z,h*.59,h,.125*side);
  for(let j=0;j<3;j++){
    const dx=(1.53+j*.697)*h;
    bead(b,x+side*.131*dx,y+dir*dx,z-.008*j,.018-.0021*j,j%2?wire:'#b99270');
  }
}
export function roseSetting(b){
  pendant(b,-.481,1.729,.456,1,.107,-1);
  pendant(b,-.433,.559,.37,1,.098,-1);
  pendant(b,.473,.461,.348,1,.09,1);
  b.path([[-.239,.367,.236],[-.27,.431,.242],[-.312,.423,.247],[-.285,.384,.243],
    [-.239,.367,.236],[-.209,.397,.235],[-.186,.432,.238],[-.218,.44,.241],[-.239,.367,.236]],.014,'#a68068');
}

export function arrangeRoses(b,name,rose,leaf){
  const stem=(points,w=.024,colour=graphite)=>b.path(points,w,colour);
  if(name==='garnet'){
    stem([[.026,.031,0],[-.08,.586,.013],[-.032,1.143,-.067],[.051,1.766,-.109],[.012,2.372,-.119]],.043,'#546d3a');
    leaf([-.04,.929,.011],[-.624,1.39,.217],.171,'#4a6938');
    leaf([-.056,.872,-.004],[.612,1.486,.174],.179,'#698746');
    leaf([.047,1.907,-.12],[-.811,2.087,.039],.122,'#5b773f');
    leaf([.047,1.892,-.085],[.767,2.044,.038],.117,'#66873c');
    rose(.025,2.493,.036,1.578,{hue:'#9c162e',tip:'#f77a6c',twist:-.376,cup:1.142,petals:9});
  }else if(name==='blackPetals'){
    const origin=[.021,1.556,-.25];
    for(const [x,y,z,w,tone] of [
      [-1.36,2.529,.13,.291,'#222531'],[-.65,3.04,.09,.207,'#3c3845'],
      [.856,2.988,.161,.251,'#21212a'],[1.428,1.78,.016,.308,'#484754'],
      [.942,.425,.204,.247,'#1d1d24'],[-.458,.018,.104,.268,'#302a36'],
      [-1.326,.243,.285,.286,'#454153'],[-1.531,1.031,-.107,.257,'#21212b']
    ])leaf(origin,[x,y,z],w,tone);
    rose(.024,1.594,-.153,2.561,{hue:'#362d36',tip:'#d6c4b9',twist:.167,cup:.905,petals:8});
  }else if(name==='forearm'){
    // A rose and a closed bud sit above the strip of bare skin. The second
    // material below it belongs to the same tattoo and follows the same pivot.
    const origin=[.018,2.284,-.11];
    for(const [x,y,z,w] of [[-.809,2.778,.057,.096],[-.705,2.94,.044,.113],
      [.591,2.988,.024,.093],[.83,2.446,.105,.127],[-.73,2.014,.046,.111]]){
      leaf(origin,[x,y,z],w,'#444049');
    }
    stem([[.31,2.298,-.132],[.456,2.665,-.102],[.62,2.837,.047]],.012);
    rose(.609,2.799,.072,.433,{hue:'#514145',tip:'#c5b3a4',twist:.563,cup:1.33,petals:7,bud:true});
    rose(-.04,2.271,.071,1.341,{hue:'#48393d',tip:'#d3bdae',twist:.266,cup:.893,petals:11});
    diamond(b,.087,3.046,.104,.051,.084,.371);
    diamond(b,.148,3.19,.029,.038,.062,.371);
    diamond(b,-.04,1.404,.252,.047,.059,.297);
  }else if(name==='double'){
    for(const s of [-1,1]){
      const start=[.034,1.092,-.108];
      for(let j=0;j<4;j++){
        const tip=[s*(j-1.37)*.246+.023,1.074+s*(.857+.203*Math.sin(j*2.164)),.023+.031*j];
        leaf(start,tip,.114+j*.011,j%2?'#1d2029':'#38363d');
      }
    }
    rose(-.418,1.181,.049,1.033,{hue:'#27232a',tip:'#b9a498',petals:7,twist:-.694,cup:1.14,bud:true});
    rose(.491,.849,.075,.865,{hue:'#25222a',tip:'#b5a28d',petals:7,twist:.241,cup:.999,bud:true});
  }else if(name==='hearts'){
    stem([[-.684,.072,.025],[-.571,.66,.013],[-.393,1.22,.054],[.327,1.74,.019]],.026,'#434439');
    leaf([-.237,1.374,0],[.048,1.301,.086],.064,'#465137');
    leaf([.096,1.616,0],[.011,1.972,.028],.079,'#445533');
    rose(.36,1.835,.031,.906,{hue:'#591e26',tip:'#d47963',petals:8,twist:.61,cup:1.25});
  }else if(name==='twig'){
    stem([[-.112,0,-.004],[-.131,.55,.031],[-.013,.89,.019],[.03,1.25,0]],.013,wire);
    for(let i=0;i<13;i++){
      const f=i/13,s=i%2?1:-1,x=-.125+.134*f*f,y=.028+.968*f;
      const end=[x+s*(.191+.037*Math.sin(i*3.82)),y+.137,.046];
      stem([[x,y,.019],[x+s*.092,y+.093,.028],end],.009,wire);
      if(i%3===1)leaf([x,y,.015],end,.039,graphite);
      else bead(b,...end,.014,wire);
    }
    rose(.08,1.364,.04,.994,{hue:'#514750',tip:'#d0b99c',twist:.36,cup:.97});
  }else if(name==='locket'){
    jewel(b);
    rose(0,1.603,.071,1.181,{hue:'#55464b',tip:'#cbc1b4',twist:-.132,cup:1.02,petals:9});
  }else if(name==='fan'){
    laceFan(b);
    leaf([-.256,.464,-.044],[-.347,-.019,.063],.131,graphite);
    leaf([.27,1.807,-.087],[.723,2.275,.061],.13,graphite);
    for(const [x,y,z,r,twist] of [[-.633,.471,.029,.793,-.29],[-.085,1.091,.154,.923,.21],[.027,1.882,.027,1.074,-.342]]){
      rose(x,y,z,r,{hue:'#675355',tip:'#e0c7ae',cup:.77,twist,petals:7});
    }
  }else if(name==='hands'){
    stem([[-.027,0,0],[-.135,.267,.034],[.043,.59,.028],[0,.938,.009]],.036);
    for(const sign of [-1,1]){
      leaf([-.074,.299,0],[sign*.583,.65,.009],.149,'#584c4a');
      leaf([-.049,.126,0],[sign*.416,.293,.094],.091,'#645953');
    }
    rose(0,1.147,.042,1.141,{hue:'#483b3b',tip:'#bea887',twist:-.129,cup:1.1,petals:11});
  }else if(name==='family'){
    // The uploaded photograph shows orange, purple and grey versions
    // of the same vine, each ending in a little string of hearts.
    for(const [x,y,scale,hue,tip,sign] of [[-.78,1.43,.837,'#694052','#e69faa',-1],
      [.71,1.366,.882,'#663351','#e3a2ae',1],[-.062,.77,1.031,'#a23725','#f1aa70',1]]){
      stem([[x+.21*sign,y-.716,0],[x-.331*sign,y-.511,-.056],[x-.41*sign,y-.055,-.039],[x,y,.011]],.015,wire);
      for(let j=0;j<3;j++){
        const u=x+.121*sign-j*.082*sign;
        loopHeart(b,u,y-.698-j*.091,.034+.014*j);
      }
      leaf([x,y,-.063],[x+sign*.416,y+.519,-.036],.118,'#45694d');
      scroll(b,x-.275*sign,y+.33,.694,sign);
      rose(x,y,.098,scale,{hue,tip,twist:.32*sign,cup:.89,petals:8});
    }
  }else return false;
  return true;
}
