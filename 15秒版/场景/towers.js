'use strict';

// Widths and silhouette breakpoints are measured in the supplied reference view.
// Each footprint has front, chamfered side and rear walls at different depths.
const landmarks = [
  [1,365,563,34,[[255,98],[231,88,'honey'],[211,77],[194,65],[178,55,'honey'],[163,45,'honey']]],
  [2,452,558,39,[[281,96],[211,94,'pink'],[181,86,'rose'],[157,72],[132,55,'honey'],[105,40,'glass'],[97,34,'glass']]],
  [3,606,550,35,[[362,83],[318,78,'rose'],[302,68,'rose'],[289,56,'pink'],[275,44,'pink']]],
  [4,995,495,46,[[244,84,'stripe'],[158,75,'stripe']]],
  [5,751,512,24,[[311,33],[304,28]]],
  [6,782,502,23,[[380,36],[337,31,'pink'],[330,20,'pink']]],
  [7,821,505,29,[[333,54],[315,47,'pink'],[302,39,'pink'],[291,30,'honey'],[282,20,'honey'],[278,12,'honey']]],
  [8,720,447,29,[[272,22,'silver']]],
  [9,386,600,24,[[495,71],[478,61],[470,42]]],
  [10,444,592,24,[[447,82],[426,76],[412,65],[392,54]]],
  [11,516,578,29,[[448,70],[434,62],[422,49]]],
  [12,182,553,36,[[409,79],[396,65,'honey'],[390,35]]],
  [13,74,515,24,[[450,60,'honey'],[445,51]]],
  [14,1149,482,25,[[421,49],[397,39],[361,27,'stripe']]]
];
function heroTower(info){
  const [id,cx,base,thickness,tiers]=info;
  const front=-ground(cx,base).z;
  const depth=front+thickness*.43, wallTint=id===5||id===6?'#b9b1c7':'#fff5e7';
  const shape=[[-.38,-.5],[.33,-.5],[.5,-.18],[.49,.32],[.34,.5],[-.35,.5],[-.5,.25],[-.5,-.16]];
  function ring(width,y){
    return shape.map(([a,b])=>{
      const d=depth+b*thickness*Math.min(1,width/tiers[0][1]*1.15);
      return vec((cx+a*width-600)*d/850,y,-d);
    });
  }
  let bottom=streetY;
  reserve(ring(tiers[0][1],bottom));
  tiers.forEach(([py,width,detail],tier)=>{
    const height=110-(py-334)*depth/850,lo=ring(width,bottom),hi=ring(width,height);
    const uvFor=(a,b,c)=>[.125,bottom/101,.125+a.distanceTo(b)/36,bottom/101,.125+a.distanceTo(b)/36,c.y/101,.125,c.y/101];
    shell('landmarks',lo,hi,wallTint,uvFor,id);
    cap(hi,detail==='glass'?'#344957':'#6c6877');
    const rim=detail==='honey'?color('#ffd19c',1.18):detail==='pink'||detail==='rose'?color('#ef92d4',.85):color('#a6a0a2',.77);
    shell('solid',hi.map(p=>atHeight(p,height-.22)),hi,rim);
    for(let k=0;k<lo.length;k++){
      const j=(k+1)%lo.length,len=lo[k].distanceTo(lo[j]);
      const count=Math.max(1,Math.round(len/(detail==='stripe'?4.1:detail==='pink'||detail==='rose'?2.4:4.8)));
      const dir=lo[j].clone().sub(lo[k]).normalize(), out=vec(-dir.z,0,dir.x);
      for(let n=0;n<count;n++){
        const p=lo[k].clone().lerp(lo[j],(n+.12)/count).addScaledVector(out,.09);
        const q=atHeight(p,height);
        let c='#857e82', span=.14;
        if(detail==='stripe'){c=color('#ffdfa9',1.75);span=.32;}
        else if(detail==='pink'||detail==='rose'){c=color(detail==='pink'?'#ff88eb':'#ffafd7',1.05);span=.14;}
        else if(detail==='honey'){c=color('#ffc385',1.3);}
        else if(id<=3){c='#b49e89';span=.19;}
        quad('solid',p,p.clone().addScaledVector(dir,span),q.clone().addScaledVector(dir,span),q,c);
      }
    }
    bottom=height;
  });
  if(id===7){
    const basePoint=ring(1,bottom)[0], top=atHeight(basePoint,bottom+28);
    tube(basePoint,top,.55,.065,color('#ffdfaf',2.3),7);
    tube(atHeight(basePoint,bottom-2),atHeight(basePoint,bottom+7),1.0,.45,color('#fff1cf',2.2),9);
    light(atHeight(basePoint,bottom+6.7),'#ffd9a0',5.2,1.25);
  }
}
function officeBlock(origin,w,d,h,angle,style,shade,roofObjects=true){
  const lo=rectRing(origin,angle,w,d),hi=lo.map(p=>atHeight(p,origin.y+h));
  reserve(lo);
  const shift=rand(),floorPitch=style===0?3.15:3.05;
  shell('office'+style,lo,hi,shade,(a,b)=>{
    const u=b.distanceTo(a)/(style===2?29:18),v=h/(floorPitch*(style===2?6:10));
    return [shift,0,shift+u,0,shift+u,v,shift,v];
  });
  cap(hi,'#5b5d70');
  if(roofObjects){
    const up=atHeight(origin,origin.y+h);
    box(up,w*.50,1.1+Math.min(h*.026,3.6),d*.59,'#626478',angle);
    const mech=basisPoint(up,angle,w*.19,1.8,-d*.12);
    box(mech,Math.min(7,w*.22),2.3,Math.min(6,d*.23),'#877c7d',angle);
  }
}
function urbanFabric(){
  landmarks.forEach(heroTower);
  // The lowest blocks form street walls behind the historic riverfront.
  const infill=[
    [275,570,44,29,19],[311,550,39,33,27],[236,557,29,21,29],
    [270,518,36,27,26],[130,521,25,22,27],[104,501,32,23,19],
    [537,542,21,29,33],[676,512,36,22,29],[709,520,25,22,28],
    [866,509,32,31,45],[904,498,29,28,36],[930,489,26,23,18],
    [1039,483,30,25,64],[1080,478,39,27,26],[1197,477,35,26,63],
    [-12,510,40,38,22],[-65,497,26,34,42],[1225,484,32,19,29]
  ];
  infill.forEach(([x,y,w,d,h],i)=>officeBlock(ground(x,y),w,d,h,(i%3-1)*.16,i%4,'#d8d4d6'));
  for(let row=0;row<3;row++){
    const D=645+row*117,limit=930+row*80;
    for(let x=-limit;x<limit;){
      const w=15+rand()*24,d=17+rand()*27, offset=(rand()-.5)*43;
      let h=9+rand()*26;
      if(row>1)h+=rand()*12;
      const p=vec(x,streetY,-D+offset);
      officeBlock(p,w,d,h,(rand()-.5)*.43,Math.floor(rand()*4),color('#d3cede',.69+rand()*.35),rand()>.23);
      x+=w+14+rand()*25;
    }
  }
  // Low roofs between the hero towers give depth without filling the streets.
  for(let x=-415;x<=396;x+=37){
    for(let d=532;d<=613;d+=39){
      if(rand()<.2)continue;
      officeBlock(vec(x+rand()*9,streetY,-d),21+rand()*10,19+rand()*9,8+rand()*18,(rand()-.5)*.35,Math.floor(rand()*4),'#d8ced2');
    }
  }
  // A vertical distant-city surface keeps straight architectural lines upright
  // during the descent. The nearer roofs in front have independent footprints.
  const bandAt=(u,v)=>{
    const depth=962,px=-64+u*1350,py=267+(1-v)*340;
    return vec((px-600)*depth/850,110-(py-334)*depth/850,-depth);
  };
  for(let i=-4;i<29;i++)for(let j=0;j<16;j++){
    const u=i/24,v=j/16,du=(i+1)/24,dv=(j+1)/16;
    quad('cityscape',bandAt(u,v),bandAt(du,v),bandAt(du,dv),bandAt(u,dv),'#eeeffa',[u,v,du,v,du,dv,u,dv]);
  }
  // Long, low skyline at the limit of visibility, using only distant roof fragments.
  const radius=2150,base=4,top=107,segments=104;
  for(let i=0;i<segments;i++){
    const a=(i/segments-.5)*Math.PI*1.5,b=((i+1)/segments-.5)*Math.PI*1.5;
    const l=vec(Math.sin(a)*radius,base,-Math.cos(a)*radius);
    const r=vec(Math.sin(b)*radius,base,-Math.cos(b)*radius);
    quad('horizon',l,r,atHeight(r,top),atHeight(l,top),'#eee5f0',[i*.073,0,(i+1)*.073,0,(i+1)*.073,1,i*.073,1]);
  }
}
