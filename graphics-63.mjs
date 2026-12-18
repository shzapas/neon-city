import * as T from './vendor/three.module.min.js';

export function createGraphics(root, sourceCanvas, worldData) {
  const renderer = new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  const canvas=renderer.domElement;
  canvas.id='realScene'; canvas.setAttribute('aria-hidden','true');
  Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',display:'none'});
  sourceCanvas.insertAdjacentElement('afterend',canvas);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(60,1,.5,1000);
  const rearCamera=new T.PerspectiveCamera(42,256/72,.5,380);
  const rearTarget=new T.WebGLRenderTarget(256,72,{depthBuffer:true});
  rearTarget.texture.colorSpace=T.SRGBColorSpace;
  const rearPixels=new Uint8Array(256*72*4);
  let rearReady=false,lastRear=-1000,rearDisabled=false;
  function rearView(car){
    if(!car||rearDisabled)return;
    const now=performance.now();if(now-lastRear<(quality==='high'?125:250))return;lastRear=now;
    const c=document.getElementById('mirrorCanvas72'),ctx=c?.getContext('2d');if(!ctx)return;
    const x=Math.sin(car.a),z=Math.cos(car.a);rearCamera.position.set(car.x-x*7,4.6,car.z-z*7);rearCamera.lookAt(car.x-x*50,3.8,car.z-z*50);
    const prev=renderer.getRenderTarget(),shadow=renderer.shadowMap.autoUpdate;
    try{renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(rearTarget);sky.position.copy(rearCamera.position);renderer.render(scene,rearCamera);renderer.readRenderTargetPixels(rearTarget,0,0,256,72,rearPixels);
      const img=ctx.createImageData(256,72);for(let y=0;y<72;y++)for(let x=0;x<256;x++){const a=((71-y)*256+(255-x))*4,b=(y*256+x)*4;img.data[b]=rearPixels[a];img.data[b+1]=rearPixels[a+1];img.data[b+2]=rearPixels[a+2];img.data[b+3]=255}ctx.putImageData(img,0,0);rearReady=true;root.dataset.mirror='3d';document.getElementById('mirrorLabel72').textContent='REAR VIEW';
    }catch(e){rearReady=false;rearDisabled=true;console.warn('Rear view fallback',e)}
    finally{renderer.setRenderTarget(prev);renderer.shadowMap.autoUpdate=shadow;sky.position.copy(camera.position)}
  }
  const night=new T.Color('#101a31'), day=new T.Color('#b6d6ee');
  scene.background=night.clone();scene.fog=new T.Fog(scene.background.clone(),100,680);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const hemi=new T.HemisphereLight(0xc9e7ff,0x35405b,1.4);
  const sun=new T.DirectionalLight(0xffe6c6,1.5);
  sun.position.set(-80,120,-45);sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-70,right:70,top:70,bottom:-70,near:1,far:250});
  sun.shadow.bias=-.0002;sun.shadow.normalBias=.25;
  const fill=new T.DirectionalLight(0x71aaff,.65);fill.position.set(45,30,65);
  scene.add(hemi,sun,sun.target,fill);
  let quality='mobile',width=0,height=0,frame=0,lost=false,dead=false;
  const query=new URLSearchParams(location.search);
  const textures=[],materials=[],geometries=[];
  function tex(w,h,paint,repeat=false){
    const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
    if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())}
    textures.push(t);return t;
  }
  let seed=903;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const asphalt=tex(512,512,(g,w,h)=>{
    const data=g.createImageData(w,h);
    for(let i=0;i<data.data.length;i+=4){let n=130+Math.floor(random()*70);data.data[i]=n;data.data[i+1]=n;data.data[i+2]=n+5;data.data[i+3]=255}
    g.putImageData(data,0,0);
    for(let i=0;i<850;i++){g.fillStyle=random()>.5?'rgba(26,32,41,.16)':'rgba(228,232,236,.15)';g.fillRect(random()*w,random()*h,random()*3+1,random()*4+1)}
    for(let i=0;i<24;i++){let x=random()*w,y=random()*h;const a=g.createRadialGradient(x,y,0,x,y,15+random()*45);a.addColorStop(0,'rgba(20,25,32,.19)');a.addColorStop(1,'rgba(20,25,32,0)');g.fillStyle=a;g.fillRect(x-65,y-65,130,130)}
    
  },true);
  const facade=tex(256,256,(g,w,h)=>{
    g.fillStyle='#b4bdc8';g.fillRect(0,0,w,h);
    for(let i=0;i<1500;i++){g.fillStyle=random()>.5?'#c3cad0':'#a2aab4';g.fillRect(random()*w,random()*h,2,2)}
    g.fillStyle='#8794a2';for(let x=0;x<w;x+=64)g.fillRect(x,0,2,h);for(let y=0;y<h;y+=32)g.fillRect(0,y,w,1);
    g.fillStyle='rgba(255,255,255,.2)';for(let x=2;x<w;x+=64)g.fillRect(x,0,2,h);
  },true);
  const env=tex(1024,512,(g,w,h)=>{
    let a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,'#5274a0');a.addColorStop(.42,'#263b5d');a.addColorStop(.5,'#8196b0');a.addColorStop(.64,'#243047');a.addColorStop(1,'#111a2a');g.fillStyle=a;g.fillRect(0,0,w,h);
    for(let i=0;i<28;i++){let x=i*w/28,ht=45+random()*85;g.fillStyle='#172238';g.fillRect(x,h*.51-ht,w/28-3,ht+42);for(let y=h*.51-ht+7;y<h*.58;y+=10){g.fillStyle=i%3?'#8aa9cc':'#e5af7e';g.fillRect(x+4,y,2,4);g.fillRect(x+13,y,3,4)}}
    for(let i=0;i<8;i++){let x=i*w/8+20;g.fillStyle=i%2?'#60d4ec':'#ffa5bd';g.fillRect(x,h*.47,5,45);g.fillStyle='#e7e9ef';g.fillRect(x+15,h*.48,22,3)}
  });
  env.mapping=T.EquirectangularReflectionMapping;
  const pmrem=new T.PMREMGenerator(renderer),envTarget=pmrem.fromEquirectangular(env);
  scene.environment=envTarget.texture;pmrem.dispose();
  const shadowTex=tex(128,128,(g,w,h)=>{let r=g.createRadialGradient(w/2,h/2,1,w/2,h/2,w/2);r.addColorStop(0,'rgba(0,0,0,.68)');r.addColorStop(.48,'rgba(0,0,0,.48)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,w,h)});
  function mat(p,physical=false){let m=physical?new T.MeshPhysicalMaterial(p):new T.MeshStandardMaterial(p);materials.push(m);return m}
  const roadBump=tex(256,256,(g,w,h)=>{const a=g.createImageData(w,h);for(let i=0;i<a.data.length;i+=4){let n=105+Math.floor(random()*45);a.data[i]=a.data[i+1]=a.data[i+2]=n;a.data[i+3]=255}g.putImageData(a,0,0)},true);roadBump.colorSpace=T.NoColorSpace;
  const wetMap=tex(256,256,(g,w,h)=>{g.fillStyle='#b9b9b9';g.fillRect(0,0,w,h);for(let i=0;i<28;i++){let x=random()*w,y=random()*h,r=15+random()*45;const a=g.createRadialGradient(x,y,1,x,y,r);a.addColorStop(0,'#262626');a.addColorStop(1,'rgba(38,38,38,0)');g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2)}},true);wetMap.colorSpace=T.NoColorSpace;
  const streetMat=mat({vertexColors:true,map:asphalt,bumpMap:roadBump,bumpScale:.035,roughness:.65,metalness:.13,envMapIntensity:.35,side:T.DoubleSide});
  const wallMat=mat({vertexColors:true,map:facade,roughness:.76,metalness:.08,envMapIntensity:.22,side:T.DoubleSide});
  const plainMat=mat({vertexColors:true,roughness:.68,side:T.DoubleSide});
  const glowMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});materials.push(glowMat);
  const staticGroups=[[],[],[],[]];
  // Fixed-budget decoration: one instanced draw per prop type, no collision changes.
  const dummy71=new T.Object3D();
  function instances(geo,material,items){geometries.push(geo);const m=new T.InstancedMesh(geo,material,items.length);items.forEach((v,i)=>{dummy71.position.set(v[0],v[1],v[2]);dummy71.rotation.set(0,v[6]||0,0);dummy71.scale.set(v[3],v[4],v[5]);dummy71.updateMatrix();m.setMatrixAt(i,dummy71.matrix)});m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();scene.add(m);return m}
  const trunks=[],crowns=[],planters=[],frames=[],glassPanels=[],awning=[];
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){let x=i*150+75,z=j*150+75;
    for(const side of [-1,1]){for(const t of [-18,18]){let px=x+t,pz=z+side*35;trunks.push([px,3,pz,.48,4.2,.48]);crowns.push([px,6,pz,2.2,2.9,2.2]);planters.push([px,1.35,pz,3.8,.5,3.8])}
      for(let t=-22;t<=22;t+=11){frames.push([x+t,3.6,z+side*31.4,8.5,4.4,.4]);glassPanels.push([x+t,3.6,z+side*31.65,7.8,3.9,.12]);}
      awning.push([x,6.6,z+side*32,49,.35,2.4]);
    }
  }
  const trunkMat=mat({color:0x594638,roughness:.95}),leafMat=mat({color:0x396b50,roughness:.94}),planterMat=mat({color:0x6d7f8d,roughness:.82}),frameMat=mat({color:0x374756,metalness:.7,roughness:.45}),shopMat=mat({color:0x416578,metalness:.5,roughness:.24,emissive:0x184653,emissiveIntensity:.75,envMapIntensity:1.2}),awningMat=mat({color:0x8c9cae,roughness:.48,metalness:.45});
  const props=[instances(new T.CylinderGeometry(.6,1,1,8),trunkMat,trunks),instances(new T.IcosahedronGeometry(1,2),leafMat,crowns),instances(new T.BoxGeometry(1,1,1),planterMat,planters),instances(new T.BoxGeometry(1,1,1),frameMat,frames),instances(new T.BoxGeometry(1,1,1),shopMat,glassPanels),instances(new T.BoxGeometry(1,1,1),awningMat,awning)];
  // Stylized light pools on the pavement, not screen-space reflections.
  const poolTex=tex(128,128,(g,w,h)=>{const a=g.createRadialGradient(w/2,h/2,1,w/2,h/2,w/2);a.addColorStop(0,'rgba(255,255,255,.65)');a.addColorStop(.4,'rgba(255,255,255,.23)');a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.fillRect(0,0,w,h)});
  const poolMat=new T.MeshBasicMaterial({map:poolTex,transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});materials.push(poolMat);
  const poolGeo=new T.PlaneGeometry(1,1);poolGeo.rotateX(-Math.PI/2);const pools=[];
  for(let i=0;i<5;i++)for(let j=0;j<5;j++)for(const a of [-1,1])for(const b of [-1,1])pools.push([i*150+75+a*43,.025,j*150+75+b*43,22,1,32,0]);
  const lightPools=instances(poolGeo,poolMat,pools);
  const poolColors=[0x72d9ff,0xffbb79,0xc0a1ff];for(let i=0;i<pools.length;i++)lightPools.setColorAt(i,new T.Color(poolColors[i%3]));lightPools.instanceColor.needsUpdate=true;
  const skyGeo=new T.SphereGeometry(850,24,16),skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{day:{value:0}},vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;uniform float day;void main(){float h=clamp(normalize(v).y,0.,1.);vec3 n=mix(vec3(.23,.29,.42),vec3(.025,.045,.10),pow(h,.55));vec3 d=mix(vec3(.74,.82,.90),vec3(.24,.48,.76),pow(h,.6));gl_FragColor=vec4(mix(n,d,day),1.); #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }'.replace('; #include',';\n #include')});geometries.push(skyGeo);materials.push(skyMat);const sky=new T.Mesh(skyGeo,skyMat);sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky);
  for(let i=0;i<worldData.length;i+=18){
    const y=[worldData[i+1],worldData[i+7],worldData[i+13]],c=[worldData[i+3],worldData[i+4],worldData[i+5]];
    const horizontal=Math.abs(y[0]-y[1])<.0001&&Math.abs(y[1]-y[2])<.0001;
    const ground=horizontal&&y[0]<=.02;
    const bright=Math.max(...c)>.68&&y.some(v=>v>2);
    const kind=ground?0:bright?3:horizontal?2:1;
    for(let j=0;j<18;j++)staticGroups[kind].push(worldData[i+j]);
  }
  function geometry(data,uvMode){
    const pos=[],colors=[],uv=[];
    for(let i=0;i<data.length;i+=18){
      for(const off of [0,12,6]){let j=i+off,x=data[j],y=data[j+1],z=data[j+2];pos.push(x,y,z);colors.push(data[j+3],data[j+4],data[j+5]);if(uvMode===0)uv.push(x/14,z/14);else if(uvMode===1)uv.push((x+z)/16,y/16)}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));if(uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
  }
  const staticMeshes=staticGroups.map((a,i)=>{let g=geometry(a,i);geometries.push(g);const mesh=new T.Mesh(g,[streetMat,wallMat,plainMat,glowMat][i]);mesh.receiveShadow=i!==3;mesh.castShadow=i===1||i===2;scene.add(mesh);return mesh});
  // Dynamic mission props and pedestrians from the original simulation. Reuse typed buffers.
  const capacity=180000,dynP=new Float32Array(capacity*3),dynC=new Float32Array(capacity*3),dynN=new Float32Array(capacity*3);
  const dynG=new T.BufferGeometry();
  for(const [name,array] of [['position',dynP],['color',dynC],['normal',dynN]])dynG.setAttribute(name,new T.BufferAttribute(array,3).setUsage(T.DynamicDrawUsage));
  dynG.setDrawRange(0,0);geometries.push(dynG);
  const dynMesh=new T.Mesh(dynG,plainMat);dynMesh.frustumCulled=false;dynMesh.receiveShadow=true;scene.add(dynMesh);
  function dynamic(data){
    let n=0;
    for(let i=0;i+17<data.length&&n+3<=capacity;i+=18){
      let ax=data[i],ay=data[i+1],az=data[i+2],bx=data[i+12]-ax,by=data[i+13]-ay,bz=data[i+14]-az,cx=data[i+6]-ax,cy=data[i+7]-ay,cz=data[i+8]-az;
      let nx=by*cz-bz*cy,ny=bz*cx-bx*cz,nz=bx*cy-by*cx,l=Math.hypot(nx,ny,nz)||1;
      for(const off of [0,12,6]){let j=i+off,k=n++*3;dynP[k]=data[j];dynP[k+1]=data[j+1];dynP[k+2]=data[j+2];dynC[k]=data[j+3];dynC[k+1]=data[j+4];dynC[k+2]=data[j+5];dynN[k]=nx/l;dynN[k+1]=ny/l;dynN[k+2]=nz/l}
    }
    for(const a of Object.values(dynG.attributes)){a.clearUpdateRanges();a.addUpdateRange(0,n*3);a.needsUpdate=true}
    dynG.setDrawRange(0,n);
  }
  const glass=mat({color:0x183048,metalness:.7,roughness:.15,envMapIntensity:1.35,clearcoat:1,clearcoatRoughness:.12,side:T.DoubleSide},true);
  const rubber=mat({color:0x15191f,roughness:.92}),alloy=mat({color:0xb1c5d8,metalness:.9,roughness:.27,envMapIntensity:1.15}),dark=mat({color:0x171f29,roughness:.55,metalness:.45});
  const red=mat({color:0xff3048,emissive:0xff142e,emissiveIntensity:2,roughness:.28}),white=mat({color:0xe1f6ff,emissive:0xc9efff,emissiveIntensity:1.8,roughness:.25});
  const blue=mat({color:0x278cff,emissive:0x1675ff,emissiveIntensity:2});
  const shadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});materials.push(shadowMat);
  const gBox=new T.BoxGeometry(1,1,1),gWheel=new T.CylinderGeometry(1.34,1.34,1.35,32,1),gRim=new T.CylinderGeometry(.89,.89,.13,20),gTire=new T.TorusGeometry(1.11,.22,8,24),gShadow=new T.PlaneGeometry(10.8,15.2);
  geometries.push(gBox,gWheel,gRim,gTire,gShadow);
  const paintCache=new Map(),shapeCache=new Map(),actors=new Map();
  function paint(k){const key=k.map(x=>Math.round(x*255)).join(',');if(!paintCache.has(key))paintCache.set(key,mat({color:new T.Color().setRGB(...k,T.SRGBColorSpace),metalness:.72,roughness:.19,clearcoat:1,clearcoatRoughness:.09,envMapIntensity:1.55,side:T.DoubleSide},true));return paintCache.get(key)}
  function loft(sections,steps,base,width,roof=false){
    const pos=[],indices=[];
    for(const [z,w,h] of sections)for(let i=0;i<=steps;i++){let a=Math.PI*i/steps;pos.push(Math.cos(a)*w*width,base+Math.pow(Math.max(0,Math.sin(a)),roof?.72:.55)*(h-base),z)}
    for(let j=0;j<sections.length-1;j++)for(let i=0;i<steps;i++){let a=j*(steps+1)+i,b=a+steps+1;indices.push(a,b,a+1,b,b+1,a+1)}
    // End caps. Shared surface vertices retain averaged normals.
    for(const j of [0,sections.length-1]){let center=pos.length/3;pos.push(0,base,sections[j][0]);for(let i=0;i<steps;i++){let a=j*(steps+1)+i;indices.push(center,j===0?a+1:a,j===0?a:a+1)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals();geometries.push(g);return g;
  }
  function shapeGeometry(shape){
    if(shapeCache.has(shape))return shapeCache.get(shape);
    const suv=shape===2,supercar=shape===1,w=suv?1.12:1,roof=suv?5.25:supercar?3.75:4.35;
    const body=loft([[-6.3,1.8,1.35],[-6.08,2.65,1.7],[-5.65,3.35,2.13],[-4.8,3.92,2.52],[-3.4,3.98,2.72],[-1.4,3.75,2.69],[.8,3.65,2.65],[3.3,3.95,2.62],[4.8,3.7,2.34],[5.8,3.05,1.82],[6.3,1.95,1.4]],28,.82,w);
    const cabin=loft([[-4.1,2.8,2.68],[-3.4,2.87,roof-.55],[-2.25,2.72,roof-.06],[-.7,2.63,roof],[.4,2.65,roof-.06],[1.5,2.76,roof-.48],[3.1,3.02,2.68]],24,2.48,w,true);
    const top=loft([[-2.4,1.67,roof-.05],[-1.9,1.81,roof+.035],[-.5,1.84,roof+.06],[.35,1.64,roof-.025]],18,roof-.24,w,true);
    const v={body,cabin,top,w,roof};shapeCache.set(shape,v);return v;
  }
  function piece(group,geometry,material,x,y,z,sx=1,sy=1,sz=1){let m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);group.add(m);return m}
  const modelTemplates=new Map();let loaderPromise=null;
  function modelTemplate(shape){if(!modelTemplates.has(shape)){const job=(loaderPromise??=import('./vendor/addons/loaders/GLTFLoader.js').then(m=>new m.GLTFLoader())).then(loader=>loader.loadAsync('./assets/car-'+shape+'.gltf')).then(gltf=>{if(dead){gltf.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});return null}gltf.scene.traverse(o=>{if(o.isMesh){geometries.push(o.geometry);materials.push(o.material)}});return gltf.scene}).catch(()=>null);modelTemplates.set(shape,job)}return modelTemplates.get(shape)}
  function makeCar(shape,k,police){
    const q=shapeGeometry(shape),p=paint(k),group=new T.Group();
    const original=[piece(group,q.body,p,0,0,0),piece(group,q.cabin,glass,0,0,0),piece(group,q.top,p,0,0,0)];
    modelTemplate(shape).then(template=>{if(dead||!template||!group.parent)return;const shell=new T.Group();template.traverse(o=>{if(o.isMesh&&['body_paint','glass','roof_paint'].includes(o.name)){const mesh=new T.Mesh(o.geometry,o.name==='glass'?glass:p);mesh.position.copy(o.position);mesh.rotation.copy(o.rotation);mesh.castShadow=true;mesh.receiveShadow=true;shell.add(mesh)}});if(shell.children.length===3){for(const m of original)m.visible=false;group.add(shell);root.dataset.vehicleModel='gltf'}});
    const wheels=[];
    for(const side of [-1,1])for(const z of [-3.65,3.65]){
      let mount=new T.Group(),w=new T.Group();mount.position.set(side*3.67*q.w,1.32,z);mount.rotation.z=Math.PI/2;mount.add(w);group.add(mount);wheels.push(w);
      piece(w,gWheel,rubber,0,0,0);
      piece(w,gRim,alloy,0,-side*.73,0);
      const ring=piece(w,gTire,rubber,0,-side*.55,0);ring.rotation.x=Math.PI/2;
      const spokes=new T.InstancedMesh(gBox,dark,5),dummy=new T.Object3D();for(let j=0;j<5;j++){let a=j*Math.PI*2/5;dummy.position.set(Math.sin(a)*.42,-side*.81,Math.cos(a)*.42);dummy.rotation.y=a;dummy.scale.set(.15,.06,.65);dummy.updateMatrix();spokes.setMatrixAt(j,dummy.matrix)}w.add(spokes);
      piece(w,gRim,dark,0,-side*.83,0,.3,.75,.3);
    }
    for(const side of [-1,1]){
      piece(group,gBox,p,side*3.32*q.w,2.5,1.5,.72,.28,.66);
      piece(group,gBox,white,side*1.72*q.w,1.43,6.08,1.8,.31,.16);
      piece(group,gBox,red,side*1.68*q.w,1.46,-6.08,1.8,.28,.16);
      piece(group,gBox,alloy,side*2.15*q.w,.89,-5.95,.49,.28,.52);
    }
    piece(group,gBox,dark,0,1.03,6.21,2.28,.39,.17);
    piece(group,gBox,dark,0,.92,-6.1,4.3,.22,.38);
    if(shape===1||shape===3){for(const x of [-1.9,1.9])piece(group,gBox,dark,x,2.65,-4.75,.28,.9,.42);piece(group,gBox,p,0,3.12,-4.75,6.3,.17,.85)}
    const shadow=piece(group,gShadow,shadowMat,0,.18,0);shadow.rotation.x=-Math.PI/2;
    let bar=null;if(police){bar=piece(group,gBox,blue,0,q.roof+.18,-1,3.8,.4,.9)}
    group.traverse(o=>{if(o.isMesh&&o!==shadow){o.castShadow=true;o.receiveShadow=true}});
    scene.add(group);return {group,wheels,bar,shape,paint:p,police};
  }
  const headlight=new T.SpotLight(0xe3f4ff,2200,92,Math.PI/6,.7,1.2);
  scene.add(headlight,headlight.target);
  function removeCar(a){scene.remove(a.group);a.group.traverse(o=>{if(o.isInstancedMesh)o.dispose()})}
  function begin(){frame++;for(const a of actors.values())a.seen=false;headlight.intensity=0}
  function car(actor,k,police,t,player,shape,angle,px,pz,daylight){
    let a=actors.get(actor),p=paint(k);
    if(!a||a.shape!==shape||a.paint!==p||a.police!==police){if(a)removeCar(a);a=makeCar(shape,k,police);actors.set(actor,a)}
    a.seen=true;a.group.position.set(px,0,pz);a.group.rotation.y=angle;
    const elapsed=a.lastT==null?0:Math.min(.1,Math.max(0,t-a.lastT));a.lastT=t;a.spin=(a.spin||0)+elapsed*(actor.v||0)/1.34;for(const w of a.wheels)w.rotation.y=a.spin;
    if(a.bar)a.bar.material=Math.sin(t*15)>0?red:blue;
    if(player){const s=Math.sin(angle),c=Math.cos(angle);headlight.position.set(px+s*6,1.65,pz+c*6);headlight.target.position.set(px+s*45,0,pz+c*45);headlight.intensity=2200*(1-daylight)}
  }
  function setQuality(q){quality=q==='high'?'high':'mobile';renderer.shadowMap.enabled=quality==='high';sun.castShadow=quality==='high';sun.shadow.mapSize.set(quality==='high'?2048:1024,quality==='high'?2048:1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}width=0;root.dataset.quality=quality}
  setQuality(query.get('quality')==='high'?'high':'mobile');
  function render(eye,target,wide,daylight,rain,dyn,rear=null){
    if(lost||dead)throw Error('Three.js context lost');
    const w=sourceCanvas.clientWidth,h=sourceCanvas.clientHeight;
    if(w!==width||h!==height){width=w;height=h;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,quality==='high'?1.7:1.15,Math.sqrt((quality==='high'?1800000:550000)/Math.max(1,w*h))));renderer.setSize(Math.max(1,w),Math.max(1,h),false)}
    camera.aspect=Math.max(1,w)/Math.max(1,h);camera.fov=wide?60:72;camera.updateProjectionMatrix();camera.position.fromArray(eye);camera.lookAt(...target);
    scene.background.copy(night).lerp(day,daylight);scene.fog.color.copy(scene.background);sky.position.copy(camera.position);skyMat.uniforms.day.value=daylight;poolMat.opacity=(1-daylight)*(rain?.48:.23);shopMat.emissiveIntensity=.1+(1-daylight)*.75;
    hemi.intensity=.85+daylight*1.0;sun.intensity=.4+daylight*2.0;fill.intensity=.65-daylight*.35;
    const wet=rain?wetMap:null;if(streetMat.roughnessMap!==wet){streetMat.roughnessMap=wet;streetMat.needsUpdate=true}streetMat.roughness=rain?.49:.9;streetMat.metalness=rain?.27:.04;streetMat.envMapIntensity=rain?1.1:.22;streetMat.bumpScale=rain?.025:.065;
    sun.position.set(target[0]-50,95,target[2]-40);sun.target.position.set(target[0],0,target[2]);sun.target.updateMatrixWorld();
    for(const [key,a] of actors)if(!a.seen){removeCar(a);actors.delete(key)}
    dynamic(dyn);
    renderer.render(scene,camera);
    if(canvas.style.display==='none'){canvas.style.display='block';sourceCanvas.style.visibility='hidden';root.dataset.renderer='three';}
    const mainCalls=renderer.info.render.calls;rearView(rear);root.dataset.drawCalls=String(mainCalls);root.dataset.graphicsVersion='7.1';root.dataset.wetRoad=rain?'wet':'dry';root.dataset.decorInstances=String(props.reduce((n,m)=>n+m.count,0));
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});
  function destroy(){if(dead)return;dead=true;for(const a of actors.values())removeCar(a);actors.clear();for(const m of [...props,lightPools])m.dispose();canvas.remove();sourceCanvas.style.visibility='visible';for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();envTarget.dispose();rearTarget.dispose();renderer.dispose();renderer.forceContextLoss();root.dataset.renderer='legacy'}
  return {begin,car,render,destroy,setQuality,get quality(){return quality},get rearReady(){return rearReady}};
}
