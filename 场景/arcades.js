'use strict';

function dormer(origin,angle,width,h) {
  const p=(x,y,z)=>basisPoint(origin,angle,x,y,z);
  const w=width/2;
  box(origin,width,h,.75,'#bda28d',angle);
  quad('solid',p(-w*.65,.12,.385),p(w*.65,.12,.385),p(w*.65,h-.16,.385),p(-w*.65,h-.16,.385),'#4c5367');
  box(p(0,.18,.410),.075,h-.31,.075,'#dcc6a5',angle);
  box(p(0,h*.53,.41),width*.68,.07,.07,'#e2cfb4',angle);
  tri('solid',p(-w*1.10,h,.43),p(w*1.10,h,.43),p(0,h+.66,.43),'#ebcea5');
  tri('solid',p(-w*.70,h+.07,.44),p(w*.70,h+.07,.44),p(0,h+.47,.44),'#8b7773');
  for(const s of [-1,1])tube(p(0,h+.68,.45),p(s*w*1.14,h-.015,.45),.07,.07,'#c9a88b',5);
}
function streetPalace(a,b,depth,h,style=0){
  const f=a.clone().lerp(b,.5),dx=b.x-a.x,dz=b.z-a.z,w=Math.hypot(dx,dz);
  const angle=Math.atan2(-dz,dx);
  const origin=basisPoint(f,angle,0,0,-depth/2);
  const p=(x,y,z)=>basisPoint(origin,angle,x,y,z);
  const lo=rectRing(origin,angle,w,depth),hi=lo.map(v=>atHeight(v,v.y+h));
  reserve(lo);
  shadeFootprints.push([lo,h]);
  const bayWidth=style===2?3.0:3.65;
  const bayCount=Math.max(2,Math.round(w/bayWidth));
  for(let i=0;i<4;i++){
    const j=(i+1)%4, bays=i%2===0?bayCount:Math.max(2,Math.round(depth/3.4));
    const u0=(style%3)*.2, u1=u0+bays*.1;
    const shade=color(['#fff3cb','#ffe6c5','#f5edf0','#ffdfb4'][style%4],
      (i===0?1.48:i===1?1.02:i===2?.77:1.17));
    quad('arcade',lo[i],lo[j],hi[j],hi[i],shade,[u0,.004,u1,.004,u1,.996,u0,.996]);
  }
  // Solid projecting stone mouldings carry the light and cast real silhouette edges.
  for(const [z,thick,over,c] of [[.20,.15,.13,'#b8a695'],[h*.347,.14,.10,'#e8c39d'],[h-.36,.20,.22,'#e7c7a2'],[h,.20,.38,'#ead1ae']]){
    const s=rectRing(atHeight(origin,origin.y+z),angle,w+over*2,depth+over*2);
    const t=s.map(q=>atHeight(q,q.y+thick));shell('solid',s,t,c);cap(t,c);
  }
  const cream=color('#ffd594',1.70);
  tube(p(-w/2,h+.22,depth/2+.39),p(w/2,h+.22,depth/2+.39),.068,.068,cream,5);
  const base=rectRing(atHeight(origin,origin.y+h+.20),angle,w+.7,depth+.66);
  const rise=style===1?4.75:style===2?3.15:4.05;
  const upper=rectRing(atHeight(origin,origin.y+h+rise),angle,Math.max(2,w-6.0),Math.max(1.3,depth-5.7));
  const ridge=rectRing(atHeight(origin,origin.y+h+rise+1.18),angle,Math.max(1,w-8.6),Math.max(.58,depth*.29));
  for(let i=0;i<4;i++){
    const j=(i+1)%4,L=base[i].distanceTo(base[j]);
    const tint=['#ffded1','#e7c4c2','#d9c7d4','#efc4b7'][i];
    quad('roof',base[i],base[j],upper[j],upper[i],tint,[0,0,L/5.8,0,L/5.8,1.1,0,1.1]);
    quad('roof',upper[i],upper[j],ridge[j],ridge[i],'#d6b8c1',[0,0,L/6.0,0,L/6.0,.52,0,.52]);
    tube(base[i],upper[i],.095,.07,color('#f2ae80',1.12),5);
    tube(upper[i],ridge[i],.07,.055,'#bd9788',5);
  }cap(ridge,'#8b6267','roof',6.0);
  const n=Math.max(1,Math.floor((w-4.4)/5.5));
  for(let i=0;i<n;i++){
    const x=((i+.5)/n-.5)*(w-3.6);
    dormer(p(x,h+.5,depth/2-.83),angle,style===2?1.35:1.76,1.46);
  }
  for(let i=0;i<bayCount;i++){
    const x=((i+.5)/bayCount-.5)*w;
    if(i%2===0){
      practicals.push([p(x,.2,depth/2+1.05),6.8,.72]);
      // Subtle amber pools under individual wall lights are visible at street level.
      pool(p(x,.075,depth/2+1.0),2.05,1.55,color('#ffc47e',.38),angle);
      if(i%4===0)light(p(x,h-.14,depth/2+.42),'#ffc18c',1.35,.58);
    }
  }
  for(let i=0;i<Math.max(1,Math.floor(w/19));i++){
    const x=((i+.5)/Math.max(1,Math.floor(w/19))-.5)*w+1.;
    const foot=p(x,h+rise+.65,-depth*.20);
    box(foot,.75,1.35,.88,'#9c6e65',angle);
    box(atHeight(foot,foot.y+1.32),.95,.17,1.04,'#ab8e83',angle);
  }
  if(style===1 || style===3){
    const width=Math.min(w*.34,9.0),front=depth/2+.28, ent=h*.63;
    for(const k of [-.45,-.31,.31,.45]){
      const q=p(width*k,.08,front+.75);
      tube(q,atHeight(q,q.y+.28),.29,.24,'#edcfaa',8,'dressedStone');
      tube(atHeight(q,q.y+.25),atHeight(q,origin.y+ent-.32),.205,.16,'#fff0cb',9,'dressedStone');
      tube(atHeight(q,origin.y+ent-.34),atHeight(q,origin.y+ent-.06),.22,.32,'#ffe8bf',8,'dressedStone');
    }
    box(p(0,ent-.1,front+.37),width+.55,.38,1.6,'#ebcea7',angle);
    tri('dressedStone',p(-width*.55,ent+.22,front+1.19),p(width*.55,ent+.22,front+1.19),p(0,ent+1.96,front+1.19),'#d5b28d');
    tri('dressedStone',p(-width*.38,ent+.47,front+1.20),p(width*.38,ent+.47,front+1.20),p(0,ent+1.55,front+1.20),'#a8907b');
    for(const k of [-1,1])tube(p(width*.55*k,ent+.24,front+1.22),p(0,ent+2.0,front+1.22),.13,.13,color('#ffdfb2',1.25),6);
  }
}
function clockTower(){
  const c=ground(769,628),angle=.19;
  const p=(x,y,z)=>basisPoint(c,angle,x,y,z);
  const courses=[[0,.48,7.15,'#c6ad90'],[18.58,.28,6.96,'#f4d1a0'],[22.96,.39,6.87,'#e8c797'],[29.52,.31,6.79,'#ebcea1']];
  for(const [y,h,w,col] of courses)box(p(0,y,0),w,h,w,col,angle,'dressedStone');
  const layers=[[.46,18.62,6.35,0,.572],[18.85,22.98,6.18,.572,.765],[23.32,29.55,5.80,.766,1]];
  for(const [yl,yh,w,vl,vh] of layers){
    const lo=rectRing(p(0,yl,0),angle,w,w),hi=rectRing(p(0,yh,0),angle,w,w);
    for(let k=0;k<4;k++){
      const j=(k+1)%4;
      quad('clockWall',lo[k],lo[j],hi[j],hi[k],color('#fff0d6',k===0?1.29:k===1?.99:1.14),[.028,vl,.972,vl,.972,vh,.028,vh]);
    }cap(hi,'#9a8368');
  }
  for(let k=0;k<4;k++){
    const rot=angle+k*Math.PI*.5,q=(x,y,z)=>basisPoint(c,rot,x,y,z);
    for(const u of [-1,1]){
      const l=q(u*2.92,.51,3.19);
      tube(l,atHeight(l,l.y+1.0),.219,.18,'#e6c59c',8,'dressedStone');
      tube(atHeight(l,l.y+.98),atHeight(l,c.y+18.25),.155,.116,'#e9cca2',9,'dressedStone');
      tube(atHeight(l,c.y+18.21),atHeight(l,c.y+18.58),.175,.25,'#f0d2a3',8,'dressedStone');
    }
    tube(q(-3.35,23.23,3.36),q(3.35,23.23,3.36),.052,.052,color('#ffd390',2.10),5);
    practicals.push([q(0,.15,3.7),8.6,.88]);
  }
  const profiles=[[29.82,6.50],[30.31,5.92],[30.58,5.52],[31.80,4.97],[32.64,3.62],[33.28,1.62]];
  for(let j=0;j<profiles.length-1;j++){
    const [y0,w0]=profiles[j],[y1,w1]=profiles[j+1];
    const a=rectRing(p(0,y0,0),angle,w0,w0),b=rectRing(p(0,y1,0),angle,w1,w1);
    shell('dressedStone',a,b,'#aa916c');
    for(let k=0;k<4;k++)tube(a[k],b[k],.065,.055,color('#dfb577',1.24),5);
  }
  box(p(0,33.24,0),1.55,.4,1.55,'#deb877',angle,'dressedStone');
  tube(p(0,33.62,0),p(0,35.20,0),.53,.17,'#bca068',9);
  tube(p(0,35.20,0),p(0,36.40,0),.15,.022,color('#e5be73',1.15),7);
  light(p(0,34.5,0),'#ffd38b',1.9,.82);
}

function buildPalaces(){
  const main=[
    [[148,643],[190,675],16,12.3,1],[[194,678],[268,691],16.3,13.6,0],
    [[271,691],[350,695],17.0,13.4,3],[[352,695],[428,692],16,12.7,0],
    [[453,689],[519,681],13.8,14.0,1],[[521,681],[563,674],14.7,14.9,2],
    [[566,674],[623,660],15.3,13.00,3],
    [[631,661],[758,634],19,16.3,1],[[782,621],[844,609],17,13.1,0],
    [[847,608],[924,587],16,13.0,3],[[926,584],[965,572],12.5,12.3,2],
    [[209,601],[292,607],13,11.4,2],[[297,606],[388,597],13,12.4,1],
    [[431,617],[480,607],13.4,11.8,0],[[483,608],[548,595],14.3,13.1,1],
    [[656,564],[724,554],14.8,10.7,2],[[804,562],[885,545],16.5,11.8,2]
  ];
  for(const [a,b,d,h,s] of main)streetPalace(ground(...a),ground(...b),d,h,s);
  clockTower();
}
