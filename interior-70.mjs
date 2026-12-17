import * as T from './vendor/three.module.min.js';
import {createRoomPhysics} from './physics-70.mjs';
let active=null;
const KEY='neon-city-7-inventory-v1';
function read(){try{const d=JSON.parse(localStorage.getItem(KEY)||'null');return {kit:[0,1,2].includes(d?.kit)?d.kit:0,passes:d?.passes===true,tool:d?.tool===true}}catch{return {kit:0,passes:false,tool:false}}}
function save(d){try{localStorage.setItem(KEY,JSON.stringify(d))}catch{}}
export function openInterior(root,kind,api){
 if(active)return;
 const pane=document.createElement('section');pane.id='interior70';pane.innerHTML='<div id="roomView"></div><header><div><small>NEON CITY · DISTRICT 07</small><h2></h2></div><button id="roomClose">ВЫХОД ✕</button></header><aside id="roomActions"></aside><div id="roomStatus"></div>';
 root.append(pane);let closed=false,raf=0,renderer=null,roomPhysics=null,model=null,loader=null,envTarget=null,loadToken=0,angle=.65,pitch=.38,zoom=21,car=api.selected(),inventory=read(),drag=null,previous=performance.now();
 const $=id=>pane.querySelector('#'+id),view=$('roomView'),actions=$('roomActions'),status=$('roomStatus');pane.querySelector('h2').textContent=kind==='garage'?'GARAGE / CUSTOM WORKS':kind==='inventory'?'ИНВЕНТАРЬ':'NEON LOUNGE';
 active=pane;let scene,camera,objects=[],disposables=[];
 function msg(t){status.textContent=t}
 function button(label,fn,disabled=false){const b=document.createElement('button');b.textContent=label;b.disabled=disabled;b.onclick=fn;actions.append(b);return b}
 function refresh(){
   actions.replaceChildren();
   if(kind==='garage'){
    const c=api.car(car);msg(c.name+' · '+(c.owned?'В ГАРАЖЕ':'$'+c.price)+' · БАЛАНС $'+api.bank());
    button('‹',()=>{car=(car+3)%4;refresh();showCar()});button('›',()=>{car=(car+1)%4;refresh();showCar()});
    button(c.owned?'ВЫБРАТЬ':'КУПИТЬ $'+c.price,()=>{if(api.select(car)){refresh();showCar()}},!c.owned&&api.bank()<c.price);
    button('МОТОР '+c.engine+'/3',()=>{api.upgrade(car,'engine');refresh()},!c.owned||c.engine===3||api.bank()<300+250*c.engine);
    button('БРОНЯ '+c.armor+'/3',()=>{api.upgrade(car,'armor');refresh()},!c.owned||c.armor===3||api.bank()<300+250*c.armor);
    button('ЦВЕТ $100',()=>{api.paint(car);refresh();showCar()},!c.owned||api.bank()<100);
   }else if(kind==='inventory'){
    msg('ЭКИПИРОВКА · '+(inventory.tool?'НАБОР ИНСТРУМЕНТОВ · ':'')+(inventory.passes?'КАРТА КЛУБА':'НЕТ КАРТЫ КЛУБА'));
    ['PULSE','NOVA','PRISM'].forEach((name,i)=>{const b=button(name,()=>{inventory.kit=i;save(inventory);refresh()});b.classList.toggle('active',inventory.kit===i)});
    button('ПЕРЕЙТИ В ТИР',()=>{close();api.range()});
   }else{
    msg('ЛАУНЖ · интерактивная зона с физическими объектами');
    button(inventory.passes?'КАРТА КЛУБА ПОЛУЧЕНА':'ВЗЯТЬ КАРТУ КЛУБА',()=>{inventory.passes=true;save(inventory);refresh()},inventory.passes);
    button(inventory.tool?'ИНСТРУМЕНТЫ ПОЛУЧЕНЫ':'ВЗЯТЬ НАБОР ИНСТРУМЕНТОВ',()=>{inventory.tool=true;save(inventory);refresh()},inventory.tool);
    button('ТОЛКНУТЬ КУБЫ',()=>{if(roomPhysics){roomPhysics.push(0);roomPhysics.push(2);msg('ФИЗИКА RAPIER · импульс применён')}else msg('Физический движок пока недоступен')});
   }
 }
 function close(){if(closed)return;closed=true;active=null;++loadToken;cancelAnimationFrame(raf);window.removeEventListener('keydown',key);pane.remove();api.exit();if(roomPhysics)roomPhysics.destroy();if(renderer){const oldRenderer=renderer,oldScene=scene;renderer=null;setTimeout(()=>{oldScene?.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose()}});envTarget?.dispose();oldRenderer.dispose();oldRenderer.forceContextLoss()},0)}}
 function key(e){if(e.key==='Escape'){e.preventDefault();close()}if(kind==='garage'&&e.key==='ArrowRight'){car=(car+1)%4;refresh();showCar()}if(kind==='garage'&&e.key==='ArrowLeft'){car=(car+3)%4;refresh();showCar()}}
 $('roomClose').onclick=close;window.addEventListener('keydown',key);refresh();
 async function showCar(){
   if(!scene||kind!=='garage')return;const token=++loadToken;
   try{if(!loader){const m=await import('./vendor/addons/loaders/GLTFLoader.js');loader=new m.GLTFLoader()}
   const gltf=await loader.loadAsync('./assets/car-'+car+'.gltf');if(closed||token!==loadToken){gltf.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});return}
   if(model){scene.remove(model);model.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})}
   model=gltf.scene;model.traverse(o=>{if(o.isMesh&&o.name.includes('paint')){o.material.color.set('#'+api.car(car).color);o.material.metalness=.72;o.material.roughness=.19;o.material.envMapIntensity=1.5}else if(o.isMesh&&o.name==='glass'){o.material.metalness=.8;o.material.roughness=.12;o.material.envMapIntensity=1.4}});scene.add(model);pane.dataset.model='gltf';
   }catch(e){if(!closed)msg('Модель не загружена · '+api.car(car).name)}
 }
 try{
 if(new URLSearchParams(location.search).has('soft'))throw Error('Software mode selected');renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25,Math.sqrt(600000/Math.max(1,view.clientWidth*view.clientHeight))));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;view.append(renderer.domElement);
 scene=new T.Scene();scene.background=new T.Color('#142338');scene.fog=new T.Fog(0x142338,40,100);camera=new T.PerspectiveCamera(54,1,.1,120);
 const studio=document.createElement('canvas');studio.width=512;studio.height=256;const ctx=studio.getContext('2d');const grad=ctx.createLinearGradient(0,0,0,256);grad.addColorStop(0,'#677e96');grad.addColorStop(.4,'#293849');grad.addColorStop(1,'#111923');ctx.fillStyle=grad;ctx.fillRect(0,0,512,256);for(let i=0;i<5;i++){ctx.fillStyle='#f3f5ff';ctx.fillRect(i*102+18,24,52,15);ctx.fillStyle=i%2?'#a1f3eb':'#ffe6c3';ctx.fillRect(i*102+12,98,12,65)}const studioTex=new T.CanvasTexture(studio);studioTex.colorSpace=T.SRGBColorSpace;studioTex.mapping=T.EquirectangularReflectionMapping;const pm=new T.PMREMGenerator(renderer);envTarget=pm.fromEquirectangular(studioTex);scene.environment=envTarget.texture;studioTex.dispose();pm.dispose();
 scene.add(new T.HemisphereLight(0xdce9ff,0x263344,2));const sun=new T.DirectionalLight(0xffffff,3);sun.position.set(6,12,8);scene.add(sun);
 const rim=new T.PointLight(0x47e9da,220,35,1.3);rim.position.set(-7,5,-7);scene.add(rim);const softbox=new T.DirectionalLight(0xffe6ce,1.7);softbox.position.set(-5,9,5);scene.add(softbox);
 function box(x,y,z,w,h,d,c,metal=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.5,metalness:metal}));m.position.set(x,y,z);scene.add(m);return m}
 box(0,-.3,0,24,.6,24,0x384556,.32);
 function wall(x,z,yaw,color){const m=new T.Mesh(new T.PlaneGeometry(24,8),new T.MeshStandardMaterial({color,roughness:.7,side:T.FrontSide}));m.position.set(x,4,z);m.rotation.y=yaw;scene.add(m);return m}
 const backWall=wall(0,-12,0,0x28364a),leftWall=wall(-12,0,Math.PI/2,0x293d50),rightWall=wall(12,0,-Math.PI/2,0x293d50);
 for(let i=-10;i<=10;i+=4){box(i,.015,0,.055,.025,23,0x91a7bb);box(0,.015,i,23,.025,.055,0x91a7bb);box(i,6,-11.7,2.4,.15,.25,0x75fff1)}
 if(kind==='garage'){box(0,.08,0,10,.16,15,0x566879,.7);for(let x of [-5.1,5.1]){const strip=box(x,.18,0,.12,.06,15,0x83ffeb);strip.material.emissive.set(0x56e5d7);strip.material.emissiveIntensity=1.8}for(let x of [-8,8]){const strip=box(x,6.8,-10.9,.18,.18,2,0xffffff);strip.material.emissive.set(0xffffff);strip.material.emissiveIntensity=2}for(let x of [-9,9]){box(x,1,-7,3,2,4,0x263248);for(let j=0;j<4;j++)box(x,0.5+j*.4,-4.95,2.8,.12,.1,0x91a8ba)}showCar()}
 else{box(0,.65,6,6,1.3,2.5,0x416777);box(0,1.6,7.15,6,1.4,.4,0x416777);box(5,.8,4,2,1.6,2,0x466479);for(let i=0;i<5;i++)objects.push(box(-4+i*1.25,1+i*.7,-4,1,1,1,[0x57ddcc,0xe7b56e,0x9c87ff][i%3],.15));createRoomPhysics().then(p=>{if(closed)p.destroy();else{roomPhysics=p;pane.dataset.physics='rapier'}}).catch(e=>{pane.dataset.physics='fallback';console.warn('Room physics fallback',e)})}
 pane.dataset.renderer='three';pane.dataset.graphicsVersion='7.1';
 view.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY};view.setPointerCapture(e.pointerId)};view.onpointermove=e=>{if(!drag)return;angle-=(e.clientX-drag.x)*.008;pitch=Math.max(.15,Math.min(1.05,pitch+(e.clientY-drag.y)*.006));drag={x:e.clientX,y:e.clientY}};view.onpointerup=view.onpointercancel=view.onlostpointercapture=()=>drag=null;view.onwheel=e=>{e.preventDefault();zoom=Math.max(12,Math.min(28,zoom+e.deltaY*.025))};
 let lastDraw=0,renderW=0,renderH=0;function draw(t){if(closed)return;if(t-lastDraw<32){raf=requestAnimationFrame(draw);return}lastDraw=t;const w=Math.max(1,view.clientWidth),h=Math.max(1,view.clientHeight);if(w!==renderW||h!==renderH){renderW=w;renderH=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}if(!drag)angle+=.00009*Math.min(50,t-previous);camera.position.set(Math.sin(angle)*Math.cos(pitch)*zoom,2+Math.sin(pitch)*zoom,Math.cos(angle)*Math.cos(pitch)*zoom);camera.lookAt(0,2,0);backWall.visible=camera.position.z>-12;leftWall.visible=camera.position.x>-12;rightWall.visible=camera.position.x<12;if(roomPhysics){roomPhysics.step(Math.min(.05,(t-previous)/1000));roomPhysics.bodies.forEach((b,i)=>{let p=b.translation(),q=b.rotation();objects[i].position.set(p.x,p.y,p.z);objects[i].quaternion.set(q.x,q.y,q.z,q.w)})}previous=t;try{renderer.render(scene,camera)}catch(e){pane.dataset.renderer='fallback';view.textContent='3D недоступно · функции интерьера доступны';console.warn('Interior render fallback',e);return}raf=requestAnimationFrame(draw)}
 raf=requestAnimationFrame(draw);
 }catch(e){pane.dataset.renderer='fallback';view.textContent='3D недоступно · функции интерьера доступны';console.warn('Interior renderer fallback',e)}
 return {close};
}
