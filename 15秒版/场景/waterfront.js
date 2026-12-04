'use strict';

const waterfront = [[-520,474],[-100,498],[6,525],[41,548],[53,574],[51,600],[28,624],[24,650],[35,678],[55,698],[121,728],[218,743],[320,748],[430,742],[545,725],[643,705],[723,687],[809,664],[892,641],[956,618],[992,599],[1007,573],[1023,546],[1051,524],[1073,509],[1087,492],[1081,470],[1069,447],[1054,419]];
const eastBank = [[-530,800],[-260,877],[25,943],[305,930],[585,855],[719,825],[826,793],[940,760],[1039,720],[1108,686],[1153,651],[1176,612],[1178,578],[1166,550],[1166,533],[1183,513],[1220,499],[1248,480],[1272,462],[1290,440],[1325,420]];
function makeBank(pixels,sign){
  const path=new T.CatmullRomCurve3(pixels.map(([x,y])=>ground(x,y)),false,'centripetal');
  path.arcLengthDivisions=1300;path.updateArcLengths();
  return {path,sign,length:path.getLength()};
}
const quay=makeBank(waterfront,1),opposite=makeBank(eastBank,-1);
function along(bank,dist,offset=0,y=streetY){
  const u=clamp(dist/bank.length,.00002,.99998), p=bank.path.getPointAt(u),t=bank.path.getTangentAt(u);
  t.y=0;t.normalize();
  const n=vec(t.z*bank.sign,0,-t.x*bank.sign);
  p.addScaledVector(n,offset); p.y=y;
  return {p,t,n,angle:Math.atan2(-t.z,t.x)};
}
const lightPoints=[];
function light(p,shade,size,gain=1){lightPoints.push([p,color(shade,gain),size]);}
function gardenTree(p,height,variant,turn=0){
  gardenShadows.push([p.clone(),height]);
  const w=height*(variant?1.01:1.11);
  for(let i=0;i<3;i++){
    const a=turn+i*Math.PI/3, d=vec(Math.cos(a)*w*.5,0,Math.sin(a)*w*.5);
    const l=p.clone().sub(d),r=p.clone().add(d);
    quad('tree'+variant,l,r,atHeight(r,p.y+height),atHeight(l,p.y+height),color('#edf2cc',.87+i*.035));
  }
}
function pool(p,rx,rz,shade,angle=0){
  const ring=rectRing(p,angle,rx*2,rz*2);
  quad('pool',...ring,shade);
}
function lamp(p,height,double=false){
  practicals.push([p.clone(),double?12.5:9.9,double?.87:.76]);
  tube(p,atHeight(p,p.y+.43),.19,.125,'#55545b',7);
  tube(atHeight(p,p.y+.40),atHeight(p,p.y+height-.48),.085,.050,'#343a43',6);
  const right=double?.66:0;
  if(double)tube(vec(p.x-right,p.y+height-.52,p.z),vec(p.x+right,p.y+height-.52,p.z),.052,.052,'#544a43',5);
  for(const off of double?[-right,right]:[0]){
    const l=vec(p.x+off,p.y+height-.50,p.z);
    tube(l,atHeight(l,l.y+.35),.095,.178,color('#ffeda8',2.4),5);
    tube(atHeight(l,l.y+.35),atHeight(l,l.y+.52),.208,.035,'#5d5348',5);
    light(atHeight(l,l.y+.18),'#ffbe69',2.0,.82);
  }
  pool(atHeight(p,p.y+.045),2.7,2.2,color('#ffc070',.33));
}
function bench(p,angle){
  const origin=atHeight(p,p.y+.45);
  for(let j=-1;j<=1;j++)box(basisPoint(origin,angle,0,0,j*.14),1.7,.07,.105,'#93694a',angle);
  for(let i of [-.63,.63])box(basisPoint(p,angle,i,.02,0),.08,.46,.43,'#40474a',angle);
  for(let j=0;j<2;j++)box(basisPoint(p,angle,0,.66+j*.12,-.19),1.7,.085,.065,'#926f52',angle);
}
function buildShore(bank){
  const route=bank.path.getSpacedPoints(Math.ceil(bank.length/3.1));
  const n=route.length-1,s=bank.sign;
  if(s===1)polygonTop([...route,vec(1320,0,-3200),vec(-1950,0,-3200)],streetY-.09,'road','#c4bfcd',9);
  else polygonTop([...route,vec(2900,0,-1800),vec(2900,0,600),vec(-1500,0,600)],streetY-.09,'paving','#c1bcc6',10);
  let last=null;
  const stripConfig=[
    [0,.64,.12,'stone','#e2d4bd',4],
    [.64,5.4,.025,'paving','#dcd7d6',5.5],
    [5.4,13.55,.015,'paving','#c7c3c5',7.0],
    [13.55,13.93,.105,'stone','#dacfbe',4],
    [13.93,20.6,0,'road','#b9bec9',6.0],
    [20.6,20.95,.105,'stone','#e1d5bf',5],
    [20.95,26.0,.035,'paving','#c8c5d2',5.5]
  ];
  for(let i=0;i<=n;i++){
    const d=i/n*bank.length, f=along(bank,d);
    const cross=(off,h)=>vec(f.p.x+f.n.x*off,streetY+h,f.p.z+f.n.z*off);
    if(last){
      stripConfig.forEach(([u,v,h,m,col,tile])=>{
        const a=last.cross(u,h),b=cross(u,h),c=cross(v,h),e=last.cross(v,h);
        quad(m,a,b,c,e,col,[last.d/tile,0,d/tile,0,d/tile,(v-u)/tile,last.d/tile,(v-u)/tile]);
      });
      const a=last.cross(0,-3.4),b=cross(0,-3.4),c=cross(0,.05),e=last.cross(0,.05);
      quad('stone',a,b,c,e,'#9b9389',[last.d/9,0,d/9,0,d/9,.4,last.d/9,.4]);
      quad('solid',last.cross(-.026,-.29),cross(-.026,-.29),cross(-.026,-.17),last.cross(-.026,-.17),color(s>0?'#f4c5da':'#ffd197',1.7));
    }
    last={d,cross};
  }
  const railColor='#6b696b';
  let previous=null;
  for(let d=2;d<bank.length-2;d+=3.85){
    const {p,angle}=along(bank,d,.45,streetY+.12);
    box(p,.19,.96,.20,'#aaa194',angle);
    box(atHeight(p,p.y+.94),.245,.10,.25,'#c6bba3',angle);
    if(previous){
      tube(atHeight(previous,p.y+.89),atHeight(p,p.y+.89),.042,.042,railColor,4);
      tube(atHeight(previous,p.y+.53),atHeight(p,p.y+.53),.024,.024,'#747279',4);
    }previous=p;
  }
  for(let d=8;d<bank.length-12;d+=7.4){
    const {p,angle}=along(bank,d,17.25,streetY+.025);
    box(p,2.8,.016,.105,'#ceba94',angle);
  }
  for(let d=12;d<bank.length-15;d+=17.6){
    const {p,angle}=along(bank,d,2.25,streetY+.08);
    lamp(p,3.9);
    if(s===1&&p.x> -245&&p.x<390&&p.z> -610){
      const edge=along(bank,d,-.6,.03).p;
      glitterSources.push([edge,Math.floor(d/17.6)%6===0?'#f0a2bd':'#ffbd68',10+rand()*16,1.5+rand()*1.7]);
    }
    const f=along(bank,d+8,4.6,streetY+.05);
    bench(f.p,angle+(s<0?Math.PI:0));
  }
  for(let d=21;d<bank.length-21;d+=19.6){
    const f=along(bank,d,9.4,streetY+.05);
    if(f.p.x>12&&f.p.x<69&&s>0&&f.p.z> -290)continue;
    const L=14.5+rand()*2,W=5.0;
    box(f.p,L,.24,W,'#c5bdac',f.angle);
    const bed=rectRing(atHeight(f.p,f.p.y+.25),f.angle,L-.35,W-.35);
    cap(bed,'#d3d3b0','grass',4);
    for(const side of [-1,1]){
      const p=basisPoint(f.p,f.angle,L*.28*side,.28,.12);
      gardenTree(p,4.6+rand()*2.1,rand()>.54?1:0,rand()*3);
    }
    if(Math.floor(d/19.6)%3===0)lamp(along(bank,d,12.8,streetY+.05).p,5.1,true);
  }
  // Crosswalks join the promenade, the riverside road and the buildings.
  for(let d=70;d<bank.length-40;d+=93){
    const f=along(bank,d,17.28,streetY+.034);
    for(let k=-3;k<=3;k++)box(basisPoint(f.p,f.angle,k*.59,0,0),.29,.009,5.6,'#c8c2bb',f.angle);
  }
}
function assembleRiverbanks(){
  materials.pool=basic(canvasMap(96,96,(g)=>{
    const r=g.createRadialGradient(48,48,0,48,48,47);
    r.addColorStop(0,'rgba(255,232,178,.92)');r.addColorStop(.30,'rgba(255,224,174,.56)');
    r.addColorStop(.72,'rgba(255,207,154,.12)');r.addColorStop(1,'rgba(255,192,130,0)');
    g.fillStyle=r;g.fillRect(0,0,96,96);
  },false),{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  buildShore(quay);buildShore(opposite);
}

function inlandDistrict(){
  const edges=[quay,opposite].map(bank=>bank.path.getSpacedPoints(490));
  function inside(x,z,polygon){
    let ok=false;
    for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
      const a=polygon[i],b=polygon[j];
      if((a.z>z)!==(b.z>z) && x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)ok=!ok;
    }return ok;
  }
  const mainland=[...edges[0],vec(1320,0,-3200),vec(-1950,0,-3200)];
  const across=[...edges[1],vec(2900,0,-1800),vec(2900,0,600),vec(-1500,0,600)];
  for(let row=0;row<16;row++)for(let col=0;col<34;col++){
    const x=-541+col*32+(row%3)*4.3,z=-258-row*25+Math.sin(col)*3.8;
    const inner=inside(x,z,mainland),outer=!inner&&inside(x,z,across);
    if(!inner&&!outer || outer&&(z> -310||x<130))continue;
    const edge=edges[inner?0:1], near=edge.some(p=>(p.x-x)**2+(p.z-z)**2<38*38);
    if(near)continue;
    const w=14+rand()*8.8,d=10.6+rand()*7,h=5+rand()*13.5;
    if(lots.some(b=>x+w*.55>b[0]&&x-w*.55<b[1]&&z+d*.62>b[2]&&z-d*.62<b[3]))continue;
    const p=vec(x,streetY,z),ang=.07+(row%3)*.08;
    if(rand()<.15){
      const r=rectRing(atHeight(p,streetY+.02),ang,w,d);cap(r,'#c0b393','grass',6);
      for(let k=0;k<4;k++)gardenTree(basisPoint(p,ang,(rand()-.5)*w,0,(rand()-.5)*d),4+rand()*3,k%2,rand()*3);
      continue;
    }
    const pad=rectRing(atHeight(p,streetY+.025),ang,w+3.5,d+3.5);cap(pad,'#d3cad1','paving',7);
    officeBlock(p,w,d,h,ang,Math.floor(rand()*4),'#ebe0de');
    const lo=rectRing(atHeight(p,p.y+.04),ang,w+.07,d+.07),hi=lo.map(v=>atHeight(v,v.y+3.4));
    shell('arcade',lo,hi,color('#ffe7c7',1.14),(a,b)=>[.1,0,.1+b.distanceTo(a)/32,0,.1+b.distanceTo(a)/32,.342,.1,.342]);
    const A=lo[0],B=lo[1];
    if(rand()>.32){
      const C=atHeight(A,p.y+3.55),D=atHeight(B,p.y+3.55);
      tube(C,D,.05,.05,color(rand()>.18?'#ffd28b':'#dc8ca8',1.8),4);
      const lampPt=A.clone().lerp(B,.58);practicals.push([lampPt,9.5,.85]);light(atHeight(lampPt,p.y+3.05),'#ffbd7d',1.65,.65);
    }
  }
  for(let j=54;j<opposite.length-50;j+=20.4){
    const f=along(opposite,j,28.3);
    if(f.p.z> -380&&f.p.x<372){
      gardenTree(f.p,5.5+rand()*1.8,j%3>1?0:1,rand()*4);
      if(Math.floor(j/20)%3===0)lamp(along(opposite,j,26).p,5.7,true);
    }
  }
  const westGarden=[[109,556],[124,567],[139,578],[140,594],[150,606],[172,565],[188,572],[211,560],[253,547],[933,516],[967,510]];
  westGarden.forEach(([x,y],i)=>{
    const c=ground(x,y),angle=i%2?.31:.06;
    if(lots.some(b=>c.x>b[0]-2&&c.x<b[1]+2&&c.z>b[2]-2&&c.z<b[3]+2))return;
    const p=rectRing(atHeight(c,streetY+.06),angle,13,8);cap(p,'#d4d5bf','grass',5);
    for(let k=0;k<3;k++)gardenTree(basisPoint(c,angle,(k-1)*4,.08,(k%2-.5)*3.8),5.6+rand()*1.5,k%2,k*.84);
    lamp(basisPoint(c,angle,5.8,.08,4.4),4.7);
  });
}
