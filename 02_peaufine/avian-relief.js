import * as THREE from 'three';

const ink='#231f2d',bone='#e5cd9e',bronze='#b98553',wine='#8a4642',red='#a75947';
const mix=(a,b,t)=>new THREE.Color(a).lerp(new THREE.Color(b),t);
const tau=2*Math.PI;

// A cambered cross section, broad at the shoulder and narrowing into a
// swept point. Texture coordinates follow each individual rachis.
function banner(b,x,y,side,width,length,lean,shade){
  const p=[],ix=[],flow=[],tones=[],rows=14,cols=12;
  for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
    const t=j/rows,a=k*tau/cols,u=Math.cos(a);
    const envelope=(1-.97*t**1.66)**.76;
    const dx=width*u*envelope+lean*t*t+.028*Math.sin(t*Math.PI);
    p.push(side*(x+dx),y-length*t,.07+.079*Math.sin(a)*envelope+.076*Math.sin(t*Math.PI));
    flow.push(.5+.48*u,.018+t*.965,.90);
    const tint=mix(ink,shade,(.29+.68*Math.sin(Math.PI*t)**.73)*(u>.08?.95:.59));
    if(k===3)tint.lerp(new THREE.Color(bone),.13);
    tones.push(tint.r,tint.g,tint.b);
    if(j<rows&&k<cols){
      const h=j*(cols+1)+k,n=h+cols+1;
      if(side>0)ix.push(h,h+1,n,n,h+1,n+1);
      else ix.push(h,n,h+1,n,n+1,h+1);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('keratinFlow',new THREE.Float32BufferAttribute(flow,3));
  g.setIndex(ix);g.computeVertexNormals();
  const start=b.colors.length;
  b.add(g,[0,0,0],[1,1,1],shade);
  for(let i=0;i<tones.length;i++)b.colors[start+i]=tones[i];
  g.dispose();
}

export function eagleCrest(b,part){
  // The four initials, suspended crown, profile beak and fleurons are taken
  // from the artist's chest piece (2024-020).
  const rim=[[-.503,2.00],[-.276,2.046],[0,2.067],[.276,2.046],[.503,2],
    [.456,1.641],[.358,1.388],[.206,1.231],[0,1.115],[-.206,1.231],[-.358,1.388],[-.456,1.641]];
  b.poly(rim,.184,[0,0,.045],bronze);
  b.poly(rim.map(([x,y])=>[x*.922,1.622+(y-1.622)*.914]),.116,[0,0,.149],'#282c38');
  for(const side of [-1,1]){
    b.rod([side*.423,1.967,.29],[-side*.272,1.369,.29],.012,.011,bone);
    for(let i=0;i<3;i++)b.ball([side*(.425-.035*i),1.88-.124*i,.285],[.014,.015,.011],bronze);
  }
  const glyphs=[
    [0,1.879,[[[-.055,-.065],[0,.064],[.057,-.065]],[[-.035,-.018],[.035,-.018]]]],
    [-.252,1.636,[[[.048,.046],[.028,.068],[-.031,.055],[-.055,0],[-.036,-.061],[.031,-.068],[.052,-.041]]]],
    [.247,1.636,[[[.05,.064],[-.046,.064],[-.046,-.064],[.05,-.064]],[[-.044,.002],[.032,.002]]]],
    [0,1.383,[[[-.038,.065],[-.038,-.062],[.046,-.062]]]]
  ];
  for(const [x,y,strokes] of glyphs)for(const line of strokes){
    const pos=([dx,dy])=>[x+dx,y+dy,.303];
    for(let j=1;j<line.length;j++)b.rod(pos(line[j-1]),pos(line[j]),.012,.012,bone);
  }
  for(const s of [-1,1]){
    const wing=part('crest-wing',s,[.417*s,1.903,0]);
    for(let i=0;i<5;i++){
      const f=i/4;
      banner(wing,.136+.268*i,.043+.422*f*f,s,.147,1.081-.357*f,.16+.094*f,i%2?red:wine);
    }
    const edge=[[0,.036],[.401,.097],[.855,.253],[1.185,.462],[1.314,.453],[1.343,.355]];
    wing.path(edge.map(([x,y])=>[s*x,y,.083]),.054,ink);
    wing.path(edge.map(([x,y])=>[s*x,y+.008,.138]),.016,bronze);
    wing.path([[s*.622,.145,.03],[s*.79,.354,.06],[s*.743,.519,.067],[s*.637,.523,.073],
      [s*.628,.44,.076]],.034,wine);
    wing.path([[s*1.076,.398,.018],[s*1.215,.578,.04],[s*1.161,.656,.045],
      [s*1.07,.581,.045]],.036,wine);
    const leg=[[.073,1.288],[.289,1.034],[.542,.87],[.573,.755],[.745,.456]];
    b.path(leg.map(([x,y])=>[s*x,y,.016]),.045,ink);
    b.poly([[s*.184,1.231],[s*.42,1.123],[s*.641,.913],[s*.447,.902],[s*.46,.78],
      [s*.265,.886]],.109,[0,0,.013],wine);
    for(let j=-1;j<=1;j++){
      const x=.73+.135*j;
      b.path([[s*.749,.464,.062],[s*x,.399,.107],[s*(x+.056*j),.317,.126]],.023,bronze);
      b.rod([s*(x+.056*j),.319,.126],[s*(x+.066*j),.26,.133],.026,.001,ink);
    }
    for(let i=0;i<2;i++){
      const y=1.104-i*.368;
      b.path([[0,y,.057],[s*.086,y-.191,.049],[s*.263,y-.297,.013],
        [s*.329,y-.26,.048],[s*.312,y-.186,.063]],.041,i?ink:wine);
    }
  }
  b.poly([[-.215,1.991],[-.107,2.208],[-.038,2.405],[-.149,2.514],[-.045,2.594],
    [.188,2.576],[.262,2.464],[.178,2.399],[.33,2.318],[.262,2.248],[.299,2.081],
    [.15,2.11],[.115,1.976]],.182,[0,0,.011],wine);
  b.ball([.013,2.485,.158],[.193,.141,.11],'#75423d');
  b.poly([[-.083,2.582],[-.238,2.574],[-.363,2.528],[-.389,2.436],[-.319,2.458],[-.166,2.449],
    [-.088,2.426]],.124,[0,0,.097],bronze);
  b.ball([-.077,2.505,.249],[.052,.05,.024],ink);
  b.ball([-.081,2.509,.266],[.029,.029,.018],bone);
  b.ball([-.09,2.509,.278],[.014,.02,.01],ink);
  for(let i=0;i<3;i++){
    const x=.124+i*.016,y=2.57-i*.091;
    b.path([[x,y,.132],[x+.148,y+.039,.142],[x+.226,y+.008,.14],[x+.245,y-.068,.111]],.03,ink);
  }
  b.poly([[-.195,0],[-.22,.109],[-.116,.052],[-.077,.141],[0,.064],[.09,.141],
    [.124,.052],[.21,.11],[.182,0]],.097,[0,2.692,.032],bronze);
  b.rod([-.191,2.699,.133],[.177,2.699,.133],.017,.016,bone);
  b.path([[0,1.161,-.046],[.01,.739,-.038],[-.057,.285,.115],[-.178,.139,.045]],.061,wine);
  b.rod([-.178,.141,.05],[-.144,.038,.09],.063,.002,ink);
}

export function birdFace(b,code,variant,plume,body,light){
  const owl=code==='owl',raven=variant==='raven',hummingbird=variant==='hummingbird';
  const eyebrow=owl?'#503c35':raven?'#1c1924':body;
  const down=owl?'#caa26d':raven?'#5c6672':hummingbird?'#a595db':'#82aba7';
  const size=owl?.101:.061;
  for(const s of [-1,1]){
    if(owl){
      // Paired facial discs, warm irises and the two swept ear tufts.
      b.ball([s*.17,1.835,.753],[.209,.222,.071],'#5d493e');
      for(let i=0;i<25;i++){
        const a=i*tau/25,x=Math.cos(a),y=Math.sin(a);
        const shade=mix('#584638','#e8c390',.57+.32*Math.cos(i*3.72));
        const p=[s*(.173+.117*x),1.844+.117*y,.812];
        const end=[s*(.173+.197*x+.014),1.814+.21*y,.786];
        plume(b,p,end,.025,shade);
      }
      for(let i=0;i<6;i++){
        const f=i/5;
        plume(b,[s*(.055+.039*i),1.971-.054*f,.729],
          [s*(.304+.126*f),2.125+.19*f,.521],.072,mix(body,light,.29*f));
      }
    }
    const x=s*(owl?.171:.154),y=owl?1.856:1.853,z=owl?.842:.795;
    b.ball([x,y,z],[size*1.16,size*1.17,size*.474],ink);
    b.ball([x,y,z+size*.276],[size,size,size*.388],owl?'#e8972f':raven?'#7e8e94':'#c79049');
    b.ball([x,y,z+size*.437],[size*.618,size*.704,size*.308],'#181321');
    b.ball([x-size*.276,y+size*.31,z+size*.705],[size*.17,size*.18,size*.069],'#fff5e4');
    b.ball([x+size*.228,y+size*.11,z+size*.736],[size*.077,size*.077,size*.032],'#d6ebdf');
    for(let i=0;i<(owl?5:2);i++){
      const lead=[x-s*size*.94,y+size*(.39+i*.12),z+.021];
      const trail=[x+s*size*(1.27+i*.146),y+size*(.99+i*.279),z-.004*i];
      plume(b,lead,trail,size*(.255-.016*i),i%2?mix(eyebrow,light,.19):eyebrow);
    }
    for(let i=0;i<5;i++){
      const f=i/4;
      plume(b,[s*(.018+.25*f),1.703,.708-.082*f],[s*(.048+.248*f),1.533-.073*f,.613-.12*f],
        .046,mix(body,down,.43-.06*(i%2)));
    }
  }
  if(owl){
    b.ball([0,1.74,.82],[.068,.069,.081],'#85522d');
    b.path([[0,1.78,.853],[0,1.729,.923],[0,1.66,.956]],.034,'#ab743a');
    b.rod([0,1.66,.956],[0,1.568,.923],.038,.001,ink);
  }
  // Body coverts taper and overlap along the curvature of the chest.
  for(let j=0;j<6;j++)for(let i=0;i<9;i++){
    const u=(i-4+.24*(j%2))*.214,z=.31-j*.121;
    const w=Math.sqrt(Math.max(.04,1-(z/.69)**2));
    const x=.32*w*Math.sin(u*1.38),y=1.62-.348*w*Math.cos(u*1.38);
    const c=mix(body,down,.22+.19*Math.sin(2.71*i+1.69*j));
    plume(b,[x,y,z],[x*1.07,y-.032,z-.181],.058,c,[0,-1,.25]);
  }
}
