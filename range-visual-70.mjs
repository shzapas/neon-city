import * as T from './vendor/three.module.min.js';
export function createRangeVisual(pane,overlay){
 const r=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'}),scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.1,80);
 const canvas=r.domElement;canvas.id='rangeThree';Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});overlay.before(canvas);
 r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.15;
 scene.background=new T.Color(0x101b30);scene.fog=new T.Fog(0x101b30,22,55);
 scene.add(new T.HemisphereLight(0xcde6ff,0x263148,1.8));
 const light=new T.PointLight(0x62e8dd,100,35,1.2);light.position.set(0,6,-12);scene.add(light);
 const rim=new T.PointLight(0xf1a9ff,100,35,1.2);rim.position.set(-6,3,-18);scene.add(rim);
 const geos=[],mats=[];function material(p,basic=false){const m=basic?new T.MeshBasicMaterial(p):new T.MeshStandardMaterial(p);mats.push(m);return m}
 const wall=material({color:0x263b50,metalness:.45,roughness:.48}),floor=material({color:0x233141,metalness:.4,roughness:.44}),dark=material({color:0x121c2c,roughness:.75}),strip=material({color:0x6fffe0},true),warm=material({color:0xffc777},true);
 const cube=new T.BoxGeometry(1,1,1);geos.push(cube);
 function box(x,y,z,w,h,d,m){const q=new T.Mesh(cube,m);q.position.set(x,y,z);q.scale.set(w,h,d);scene.add(q);return q}
 box(0,-13,-17,90,.5,34,floor);box(0,16,-17,90,.5,34,wall);box(0,1,-29,90,30,.6,wall);
 for(const side of [-1,1]){box(side*42,1,-17,.5,30,34,wall);for(let z=-5;z>=-28;z-=5){box(side*41.6,1,z,.6,24,.8,dark);box(side*41.2,5,z,.12,.14,3,strip)}}
 for(let i=-6;i<=6;i++){box(i*5,-12.7,-17,.055,.05,30,strip);box(i*5,15.65,-17,.11,.08,27,warm);box(i*5,1,-28.6,.2,14,.4,dark)}
 for(let z=-3;z>=-28;z-=3)box(0,-12.71,z,80,.03,.045,dark);
 const targets=[];
 const disk=new T.CircleGeometry(1,48),ring=new T.TorusGeometry(.8,.055,8,48),inner=new T.TorusGeometry(.36,.055,8,32);geos.push(disk,ring,inner);
 const diskMat=material({color:0x172b3b,side:T.DoubleSide}),live=material({color:0xffc777},true),hit=material({color:0x43736b},true);
 for(let i=0;i<6;i++){const group=new T.Group();const bg=new T.Mesh(disk,diskMat);group.add(bg);const a=new T.Mesh(ring,live),b=new T.Mesh(inner,live);a.position.z=.06;b.position.z=.08;group.add(a,b);scene.add(group);targets.push({group,a,b})}
 let w0=0,h0=0,lost=false,dead=false;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});
 function render(w,h,data,color,t){if(lost||dead)throw Error('Range context lost');if(w!==w0||h!==h0){w0=w;h0=h;r.setPixelRatio(Math.min(devicePixelRatio||1,1.25,Math.sqrt(600000/Math.max(1,w*h))));r.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
 const z=20,half=z*Math.tan(camera.fov*Math.PI/360),scale=2*half/h*Math.min(w,h)*.075;
 data.forEach((v,i)=>{const a=targets[i];a.group.position.set((v.xy[0]*2-1)*half*camera.aspect,(1-v.xy[1]*2)*half,-z);a.group.scale.setScalar(scale);a.a.material=a.b.material=v.hit?hit:live;});
 r.render(scene,camera);
 }
 function destroy(){if(dead)return;dead=true;canvas.remove();for(const m of mats)m.dispose();for(const g of geos)g.dispose();r.dispose();r.forceContextLoss()}
 return {render,destroy};
}
