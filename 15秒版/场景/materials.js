'use strict';

function officeTexture(style,seed) {
  const r=rng(seed);
  const walls=['#857467','#4d596b','#6c5259','#535971'];
  return canvasMap(512,896,(g,w,h)=>{
    g.fillStyle=walls[style];g.fillRect(0,0,w,h);
    const cellW=32,cellH=32;
    for(let y=0;y<h;y+=cellH){
      const officeOpen=r()>.62;
      for(let x=0;x<w;x+=cellW){
        const heat=r(),winW=style===0?21:27, left=x+(32-winW)/2;
        let hue=213+r()*32,sat=12+r()*24,lum=14+r()*13;
        if(heat>(officeOpen?.54:.85)){hue=24+r()*19;sat=29+r()*42;lum=49+r()*31;}
        else if(heat<.12){hue=208+r()*17;sat=23+r()*28;lum=40+r()*28;}
        g.fillStyle='rgba(31,28,38,.5)';g.fillRect(x,y,32,2);
        g.fillStyle='hsl('+hue+' '+sat+'% '+lum+'%)';g.fillRect(left,y+3,winW,25);
        g.fillStyle='rgba(25,23,38,.25)';g.fillRect(left+2,y+5,winW-4,4+r()*9);
        g.fillStyle='rgba(234,212,179,.28)';g.fillRect(left,y+4,winW,1);
        g.fillStyle='rgba(18,29,44,.58)';g.fillRect(left+winW*.5,y+3,1.3,25);
        if(r()<.54)g.fillRect(left,y+19,winW,.9);
        if(r()<.4){g.fillStyle='rgba(20,28,41,.48)';g.fillRect(left+1+r()*9,y+22,4+r()*7,4);}
        g.fillStyle='rgba(231,211,186,.35)';g.fillRect(x+1,y,style===0?2.5:1,32);
        g.fillStyle='rgba(18,27,43,.42)';g.fillRect(x+30,y,2,32);
      }
    }
  });
}
function streetTexture(kind){
  const r=rng(kind==='roof'?730:kind==='paving'?120:328);
  return canvasMap(512,512,(g,w,h)=>{
    const img=g.createImageData(w,h);
    const base={road:[71,74,84],paving:[155,146,144],roof:[131,64,57],grass:[66,77,53],stone:[117,110,108]}[kind];
    for(let i=0;i<w*h;i++){
      const v=(r()-.5)*(kind==='grass'?45:kind==='roof'?15:25);
      for(let k=0;k<3;k++)img.data[i*4+k]=base[k]+v;
      img.data[i*4+3]=255;
    }g.putImageData(img,0,0);
    if(kind==='road')return;
    if(kind==='grass'){
      for(let j=0;j<2450;j++){g.fillStyle=r()<.5?'#41522d':'#596044';g.fillRect(r()*512,r()*512,1+r()*3,1);}
      return;
    }
    const bh=kind==='roof'?16:kind==='stone'?37:64,bw=kind==='roof'?31:kind==='stone'?79:117;
    for(let y=-bh;y<512;y+=bh)for(let x=-bw;x<512+bw;x+=bw){
      const xx=x+(Math.round(y/bh)%2)*bw/2;
      g.fillStyle='rgba(20,19,32,'+((r()*.12)+.015)+')';g.fillRect(xx,y,bw,bh);
      g.fillStyle='rgba(34,31,39,.56)';g.fillRect(xx,y,bw,kind==='roof'?1.7:1.2);g.fillRect(xx,y,kind==='roof'?1.2:1,bh);
      g.fillStyle='rgba(255,218,182,.27)';g.fillRect(xx+1,y+2,bw-1,1);
      if(kind==='roof'){g.fillStyle='rgba(255,154,99,.17)';g.fillRect(xx+2,y+2,2,bh-3);}
    }
  });
}
async function makeMaterials(){
  const [atlas,mask,horizon,arcade,clockWall,crowd,cityscape,cityWalls,trees]=await Promise.all([
    loadMap(HAIHE_MAPS.towers),loadMap(HAIHE_MAPS.mask,{colorData:false}),
    loadMap(HAIHE_MAPS.horizon,{repeat:true}),loadMap(window.ARCADE_TEXTURE || 'assets/arcade.webp',{repeat:true}),
    ...['clock-tower','pedestrians','city-distance','city-walls','trees'].map(name=>loadMap(window.HARBOR_ASSETS?.[name]||'assets/'+name+'.webp'))
  ]);
  const fallbackWall=officeTexture(0,841);
  materials.solid=basic();
  for(const key of ['paving','road','roof','grass','stone'])materials[key]=basic(streetTexture(key));
  [0,1,2,3].forEach(i=>{
    const tile=canvasMap(256,256,(g)=>g.drawImage(cityWalls.image,i%2*256,(i>>1)*256,256,256,0,0,256,256));
    materials['office'+i]=basic(tile);
  });
  materials.arcade=basic(arcade);
  materials.clockWall=basic(clockWall);
  materials.crowd=basic(crowd,{alphaTest:.42});
  cityscape.wrapS=T.MirroredRepeatWrapping;
  materials.cityscape=basic(cityscape,{alphaTest:.43});
  const physical=(metalness,roughness)=>new T.MeshStandardMaterial({vertexColors:true,metalness,roughness,side:T.DoubleSide,envMapIntensity:1.55});
  materials.paint=physical(.58,.27); materials.glass=physical(.72,.145);materials.chrome=physical(.80,.22);
  materials.shadow=basic(canvasMap(96,96,(g)=>{
    const radial=g.createRadialGradient(48,48,0,48,48,48);
    radial.addColorStop(0,'rgba(8,10,17,.74)');radial.addColorStop(.46,'rgba(8,10,17,.50)');radial.addColorStop(1,'rgba(8,10,17,0)');
    g.fillStyle=radial;g.fillRect(0,0,96,96);
  },false),{transparent:true,depthWrite:false});
  const stone=canvasMap(256,256,(g)=>{
    const im=clockWall.image,w=im.width,h=im.height;
    g.drawImage(im,Math.round(w*.01),Math.round(h*.50),Math.round(w*.08),Math.round(h*.18),0,0,256,256);
  });
  materials.dressedStone=basic(stone);
  horizon.wrapT=T.ClampToEdgeWrapping;
  materials.horizon=basic(horizon,{alphaTest:.43,depthWrite:true});
  for(let i=0;i<2;i++){
    const im=trees.image,half=im.width/2;
    const tree=canvasMap(640,640,g=>g.drawImage(im,i*half,0,half,im.height,0,0,640,640),false);
    materials['tree'+i]=basic(tree,{alphaTest:.34});
  }
  materials.landmarks=new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    uniforms:{uPhoto:{value:atlas},uMask:{value:mask},uWall:{value:fallbackWall},wallSample:{value:[
      [354,310,32,93],[420,289,68,80],[574,371,64,99],[966,205,58,129],
      [741,325,20,117],[770,378,20,90],[799,344,29,116],[712,279,15,114],
      [363,497,39,63],[424,449,38,89],[502,450,34,85],[161,423,39,82],
      [53,455,36,34],[1147,369,15,72]
    ].map(v=>new T.Vector4(...v))}},
    vertexShader:`
      attribute float zone;
      varying vec3 vWorld,vColor;
      varying vec2 vTile;
      varying float vZone,vDist;
      void main(){
        vWorld=(modelMatrix*vec4(position,1.)).xyz;
        vTile=uv;vColor=color;vZone=zone;
        vec4 mv=modelViewMatrix*vec4(position,1.);vDist=-mv.z;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform sampler2D uPhoto,uMask,uWall;
      uniform vec4 wallSample[14];
      varying vec3 vWorld,vColor;
      varying vec2 vTile;
      varying float vZone,vDist;
      void main(){
        vec2 px=vec2(600.+850.*vWorld.x/(-vWorld.z),334.+850.*(110.-vWorld.y)/(-vWorld.z));
        vec2 uvp=vec2(px.x/1200.,1.-px.y/842.);
        vec2 zoneMask=texture2D(uMask,uvp).rg;
        float usePhoto=step(abs(255.*zoneMask.r-16.*vZone),6.)*zoneMask.g;
        vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
        float visible=dot(n,normalize(vec3(0.,110.,0.)-vWorld));
        vec4 repeatZone=wallSample[clamp(int(vZone+.5)-1,0,13)];
        vec2 detailPixel=repeatZone.xy+mod(px-repeatZone.xy,repeatZone.zw);
        vec3 sampleWall=texture2D(uPhoto,vec2(detailPixel.x/1200.,1.-detailPixel.y/842.)).rgb;
        vec3 tiled=mix(sampleWall,texture2D(uWall,vTile).rgb,.06)*vColor;
        vec3 photographic=texture2D(uPhoto,uvp).rgb;
        vec3 result=mix(tiled,photographic,clamp(usePhoto*smoothstep(.016,.20,visible)*.965,0.,1.));
        result=mix(result,vec3(.164,.206,.29),1.-exp(-.000000045*vDist*vDist));
        gl_FragColor=vec4(result,1.);
        #include <colorspace_fragment>
      }`
  });
}
