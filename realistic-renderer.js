import * as T from './vendor/three.module.min.js';

// The simulation is owned by index.html. This module only consumes its meshes
// and camera, and can be removed or disabled without changing saves or controls.
const color=(r,g,b)=>new T.Color().setRGB(r,g,b,T.SRGBColorSpace);
function canvasTexture(size,paint,repeat=false){
  const c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4}
  return t;
}
function asphaltTexture(){
  return canvasTexture(256,(g,s)=>{
    const im=g.createImageData(s,s);let seed=28417;
    for(let i=0;i<im.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=155+(seed>>>24)*.32;im.data[i]=v;im.data[i+1]=v;im.data[i+2]=v;im.data[i+3]=255}
    g.putImageData(im,0,0);
    g.strokeStyle='rgba(25,27,32,.23)';g.lineWidth=.6;
    for(let j=0;j<20;j++){const x=(j*67)%s,y=(j*113)%s;g.beginPath();g.moveTo(x,y);g.lineTo(x+7,y+3);g.lineTo(x+12,y+12);g.stroke()}
  },true);
}
function environment(renderer){
  // Synthetic skyline used as a prefiltered reflection probe, not a live mirror.
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const g=c.getContext('2d'),sky=g.createLinearGradient(0,0,0,256);
  sky.addColorStop(0,'#1b385d');sky.addColorStop(.42,'#507a99');sky.addColorStop(.56,'#cc9a92');sky.addColorStop(.59,'#111a2b');sky.addColorStop(1,'#11151d');
  g.fillStyle=sky;g.fillRect(0,0,512,256);
  for(let i=0;i<40;i++){const x=i*13,h=10+(i*29)%65;g.fillStyle=['#202e43','#27384b','#323345'][i%3];g.fillRect(x,144-h,12,h);g.fillStyle=i%3?'#a1ceec':'#f1aa78';for(let j=0;j<h-5;j+=7)g.fillRect(x+3,148-h+j,3,2)}
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.mapping=T.EquirectangularReflectionMapping;
  const pmrem=new T.PMREMGenerator(renderer);const rt=pmrem.fromEquirectangular(tx);tx.dispose();pmrem.dispose();return rt;
}
function splitWorld(data){
  const road=[],solid=[];
  for(let i=0;i<data.length;i+=18){const y=Math.max(data[i+1],data[i+7],data[i+13]),r=data[i+3],g=data[i+4],b=data[i+5];
    const dest=y>=-.001&&y<=.10&&r<.28&&g<.34&&b<.40?road:solid;
    for(let j=0;j<18;j++)dest.push(data[i+j]);
  }return [road,solid];
}
function attributes(data,capacity){
  const n=data.length/6,p=new Float32Array(capacity*3),c=new Float32Array(capacity*3),norm=new Float32Array(capacity*3),uv=new Float32Array(capacity*2);
  fill(data,p,c,norm,uv);return {p,c,norm,uv,n};
}
function fill(data,p,c,norm,uv){
  for(let i=0,j=0;i<data.length;i+=6,j++){
    const x=data[i],y=data[i+1],z=data[i+2];p[j*3]=x;p[j*3+1]=y;p[j*3+2]=z;
    // Convert vertex sRGB to linear, so PBR lighting does not wash out the palette.
    for(let k=0;k<3;k++){const a=Math.max(0,Math.min(1,data[i+3+k]));c[j*3+k]=a<=.04045?a/12.92:Math.pow((a+.055)/1.055,2.4)}
    uv[j*2]=x/11;uv[j*2+1]=z/11;
  }
  for(let j=0;j<data.length/6;j+=3){const i=j*3,ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2];
    let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;
    for(let k=0;k<3;k++){norm[i+k*3]=x;norm[i+k*3+1]=y;norm[i+k*3+2]=z}
  }
}
function geometry(data,cap=data.length/6,dynamic=false){
  const a=attributes(data,cap),g=new T.BufferGeometry();
  for(const [name,array,size] of [['position',a.p,3],['color',a.c,3],['normal',a.norm,3],['uv',a.uv,2]]){
    const attr=new T.BufferAttribute(array,size);if(dynamic)attr.setUsage(T.DynamicDrawUsage);g.setAttribute(name,attr);
  }g.setDrawRange(0,a.n);return g;
}
function dynamicMesh(material){
  const m=new T.Mesh(geometry([],3072,true),material);m.frustumCulled=false;
  m.updateData=data=>{const n=data.length/6;let g=m.geometry;
    if(n>g.attributes.position.count){const cap=Math.ceil(n/3072)*3072;g.dispose();m.geometry=g=geometry([],cap,true)}
    fill(data,g.attributes.position.array,g.attributes.color.array,g.attributes.normal.array,g.attributes.uv.array);
    g.setDrawRange(0,n);for(const a of Object.values(g.attributes))a.needsUpdate=true;
  };return m;
}
export function createRealisticRenderer(root,legacy,world,onFailure){
  const canvas=document.createElement('canvas');canvas.id='realisticScene';canvas.setAttribute('aria-hidden','true');
  Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',visibility:'hidden'});
  root.insertBefore(canvas,legacy.nextSibling);
  let renderer,probe,disposed=false,scene;
  try{
    renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    scene=new T.Scene();scene.background=new T.Color('#142541');scene.fog=new T.FogExp2('#142541',.0028);
    const camera=new T.PerspectiveCamera(60,1,.5,1000);
    probe=environment(renderer);scene.environment=probe.texture;
    const hemi=new T.HemisphereLight('#a9c9ff','#696071',1.45);scene.add(hemi);
    const sun=new T.DirectionalLight('#fff0d6',2.2);scene.add(sun,sun.target);sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:1,far:300});sun.shadow.bias=-.00015;sun.shadow.normalBias=.12;
    const street=new T.PointLight('#81d7ff',80,70,1.4);scene.add(street);
    const surface=asphaltTexture();
    const roadMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map:surface,roughness:.65,metalness:.18,envMapIntensity:.8});
    const cityMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.74,metalness:.08,envMapIntensity:.58});
    const dynamicMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.68,metalness:.08,envMapIntensity:.72});
    const carMat=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,roughness:.28,metalness:.48,clearcoat:1,clearcoatRoughness:.22,envMapIntensity:1.55});
    const [roadData,cityData]=splitWorld(world),road=new T.Mesh(geometry(roadData),roadMat),city=new T.Mesh(geometry(cityData),cityMat);
    const dynamic=dynamicMesh(dynamicMat),cars=dynamicMesh(carMat);road.receiveShadow=true;city.receiveShadow=true;city.castShadow=true;cars.castShadow=true;cars.receiveShadow=true;scene.add(road,city,dynamic,cars);
    const head=new T.SpotLight('#d4edff',180,66,Math.PI/7,.65,1.4);scene.add(head,head.target);
    const night=color(.045,.075,.15),day=color(.49,.69,.83),skyColor=new T.Color();
    let width=0,height=0,quality='',lastRain=null,active=false;
    const fail=e=>{if(disposed)return;disposed=true;canvas.remove();legacy.style.visibility='visible';try{scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});surface.dispose();probe.dispose();renderer.dispose()}catch(_){}onFailure(e)};
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(new Error('WebGL context lost'))},{once:true});
    return {
      draw({eye,target,wide,objects,vehicles,daylight,rain,player,walking,quality:level}){
        if(disposed)throw Error('Renderer disposed');
        try{
          const w=Math.max(1,legacy.clientWidth),h=Math.max(1,legacy.clientHeight);
          if(w!==width||h!==height||level!==quality){width=w;height=h;quality=level;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,level==='high'?1.65:1.15));renderer.setSize(w,h,false);renderer.shadowMap.enabled=level==='high';sun.castShadow=level==='high';cityMat.needsUpdate=roadMat.needsUpdate=carMat.needsUpdate=true}
          camera.aspect=w/h;camera.fov=wide?60:72;camera.updateProjectionMatrix();camera.position.set(...eye);camera.lookAt(...target);
          skyColor.copy(night).lerp(day,daylight);scene.background.copy(skyColor);scene.fog.color.copy(skyColor);scene.fog.density=rain?.0031:.00235;
          hemi.intensity=.95+daylight*.85;sun.intensity=.32+daylight*2.35;sun.color.set(daylight>.45?'#fff0d6':'#9ebcff');
          sun.position.set(player.x-55,95,player.z-38);sun.target.position.set(player.x,0,player.z);
          street.position.set(player.x+Math.cos(player.a)*20,12,player.z-Math.sin(player.a)*20);street.intensity=(1-daylight)*130;
          head.position.set(player.x,2.4,player.z);head.target.position.set(player.x+Math.sin(player.a)*42,.1,player.z+Math.cos(player.a)*42);head.intensity=walking?0:(1-daylight)*260;
          if(lastRain!==rain){lastRain=rain;roadMat.roughness=rain?.25:.84;roadMat.metalness=rain?.36:.03;roadMat.envMapIntensity=rain?1.4:.35}
          dynamic.updateData(objects);cars.updateData(vehicles);renderer.render(scene,camera);
          if(!active){active=true;canvas.style.visibility='visible';legacy.style.visibility='hidden'}
        }catch(e){fail(e);throw e}
      }
    };
  }catch(e){canvas.remove();if(probe)probe.dispose();if(renderer)renderer.dispose();throw e}
}
