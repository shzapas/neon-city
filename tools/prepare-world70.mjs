import {mkdir,cp,copyFile,writeFile} from 'node:fs/promises';
import * as T from 'three';
await mkdir('vendor/rapier',{recursive:true});
await cp('node_modules/@dimforge/rapier3d-compat','vendor/rapier',{recursive:true});
await mkdir('vendor/addons',{recursive:true});
await cp('node_modules/three/examples/jsm/loaders','vendor/addons/loaders',{recursive:true});
await cp('node_modules/three/examples/jsm/utils','vendor/addons/utils',{recursive:true});
await mkdir('assets',{recursive:true});
// Original mesh data, encoded as standard glTF 2.0 with embedded buffers.
function asset(name,parts){
 const buffers=[],views=[],accessors=[],meshes=[],nodes=[],materials=[];let offset=0;
 function add(array,target,type,componentType,min,max){const b=Buffer.from(array.buffer,array.byteOffset,array.byteLength);const v=views.length;views.push({buffer:0,byteOffset:offset,byteLength:b.length,target});buffers.push(b);offset+=b.length;while(offset%4){buffers.push(Buffer.from([0]));offset++}const a={bufferView:v,componentType,count:array.length/(type==='VEC3'?3:1),type};if(min){a.min=min;a.max=max}accessors.push(a);return accessors.length-1}
 for(const p of parts){let g=p.g;if(!g.attributes.normal)g.computeVertexNormals();if(g.index){const old=g;g=g.toNonIndexed();old.dispose()}let pos=g.attributes.position.array,norm=g.attributes.normal.array;g.computeBoundingBox();let a=add(pos,34962,'VEC3',5126,g.boundingBox.min.toArray(),g.boundingBox.max.toArray()),b=add(norm,34962,'VEC3',5126);
 let mat=materials.length;materials.push({name:p.name,pbrMetallicRoughness:{baseColorFactor:[...new T.Color(p.color).toArray(),1],metallicFactor:p.metal??.2,roughnessFactor:p.rough??.5},...(p.emissive?{emissiveFactor:new T.Color(p.color).toArray()}: {})});
 meshes.push({name:p.name,primitives:[{attributes:{POSITION:a,NORMAL:b},material:mat}]});nodes.push({name:p.name,mesh:meshes.length-1,translation:p.xyz||[0,0,0],rotation:p.rot||[0,0,0,1]});g.dispose()}
 const bin=Buffer.concat(buffers);return writeFile('assets/'+name+'.gltf',JSON.stringify({asset:{version:'2.0',generator:'Neon City original geometry'},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,materials,accessors,bufferViews:views,buffers:[{byteLength:bin.length,uri:'data:application/octet-stream;base64,'+bin.toString('base64')}]}));
}
const q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z)).toArray();
function loft(rows,steps=40,base=.6){const p=[],idx=[];for(const [z,w,h] of rows)for(let i=0;i<=steps;i++){let a=Math.PI*2*i/steps;p.push(Math.cos(a)*w,base+(Math.sin(a)>0?Math.pow(Math.sin(a),.66)*(h-base):Math.sin(a)*.25),z)}for(let j=0;j<rows.length-1;j++)for(let i=0;i<steps;i++){let a=j*(steps+1)+i,b=a+steps+1;idx.push(a,a+1,b,b,a+1,b+1)}for(const j of [0,rows.length-1]){const center=p.length/3;p.push(0,base,rows[j][0]);for(let i=0;i<steps;i++){const a=j*(steps+1)+i;idx.push(center,j===0?a+1:a,j===0?a:a+1)}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g}
for(let id=0;id<4;id++){const suv=id===2,w=suv?1.12:1,roof=suv?4.7:id===1?3.5:4.1,paint=['#35e5be','#ff496f','#e9b46b','#9e82ff'][id];const parts=[
{name:'body_paint',g:loft([[-6.2,1.7*w,1.2],[-5.7,3.2*w,1.8],[-4.7,3.9*w,2.4],[-3,3.9*w,2.6],[0,3.5*w,2.5],[3.3,3.9*w,2.5],[5,3.4*w,2.1],[6.2,1.8*w,1.3]]),color:paint,metal:.72,rough:.24},
{name:'glass',g:loft([[-3.9,2.4*w,2.5],[-2.8,2.7*w,roof-.4],[-1.4,2.55*w,roof],[.4,2.5*w,roof-.05],[2.5,2.7*w,2.5]],32,2.35),color:'#21394b',metal:.7,rough:.13},
{name:'roof_paint',g:loft([[-1.9,1.9*w,roof],[-.8,2.05*w,roof+.1],[.3,1.9*w,roof]],28,roof-.22),color:paint,metal:.72,rough:.24}
];for(const x of [-3.6*w,3.6*w])for(const z of [-3.65,3.65]){parts.push({name:'tire',g:new T.TorusGeometry(1.05,.34,12,32),xyz:[x,1.3,z],rot:q(0,Math.PI/2,0),color:'#14191f',rough:.85});parts.push({name:'rim',g:new T.CylinderGeometry(.76,.76,.18,24),xyz:[x,1.3,z],rot:q(0,0,Math.PI/2),color:'#b8c5d4',metal:.9,rough:.3})}
for(const side of [-1,1]){parts.push({name:'headlamp',g:new T.BoxGeometry(1.6,.24,.15),xyz:[side*1.6,1.42,6.1],color:'#e4faff',emissive:true});parts.push({name:'tail',g:new T.BoxGeometry(1.6,.24,.15),xyz:[side*1.6,1.42,-6.1],color:'#ff3158',emissive:true})}if(id===1||id===3)parts.push({name:'spoiler_paint',g:new T.BoxGeometry(6.1,.18,.9),xyz:[0,3.05,-4.8],color:paint,metal:.65,rough:.25});await asset('car-'+id,parts)}
await asset('street-prop',[{name:'planter',g:new T.CylinderGeometry(1.1,.9,.8,24),xyz:[0,.4,0],color:'#6e7989'},{name:'trunk',g:new T.CylinderGeometry(.13,.21,2.4,12),xyz:[0,1.8,0],color:'#76573e'},{name:'crown',g:new T.IcosahedronGeometry(1.8,3),xyz:[0,3.4,0],color:'#337a55',rough:.95}]);
console.log('Prepared Rapier runtime and five original glTF assets');
