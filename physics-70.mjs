let promise;
export function getRapier(){
 return promise??=import('./vendor/rapier/rapier.mjs').then(async m=>{const R=m.default;await R.init();return R});
}
export async function createCityPhysics(){
 const R=await getRapier(),world=new R.World({x:0,y:-9.81,z:0});
 for(let x=0;x<6;x++)for(let z=0;z<6;z++)world.createCollider(R.ColliderDesc.cuboid(35,30,35).setTranslation(x*150+75,30,z*150+75));
 const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,2.4,0));
 const collider=world.createCollider(R.ColliderDesc.capsule(1.5,.9),body),controller=world.createCharacterController(.08);
 world.step();
 return {destroy(){world.removeCharacterController(controller);world.free()},walk(q,dx,dz){body.setTranslation({x:q.x,y:2.4,z:q.z},true);world.step();controller.computeColliderMovement(collider,{x:dx,y:0,z:dz});let m=controller.computedMovement();return {x:q.x+m.x,z:q.z+m.z}}};
}
export async function createRoomPhysics(){
 const R=await getRapier(),world=new R.World({x:0,y:-9.81,z:0});
 world.createCollider(R.ColliderDesc.cuboid(12,.25,12).setTranslation(0,-.25,0));
 for(const side of [-1,1]){world.createCollider(R.ColliderDesc.cuboid(.2,3,12).setTranslation(side*12,3,0));world.createCollider(R.ColliderDesc.cuboid(12,3,.2).setTranslation(0,3,side*12))}
 const bodies=Array.from({length:5},(_,i)=>{let b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(-4+i*1.25,1+i*.7,-4));world.createCollider(R.ColliderDesc.cuboid(.5,.5,.5).setRestitution(.25),b);return b});
 let accumulator=0;return {bodies,step(dt){accumulator=Math.min(.1,accumulator+dt);while(accumulator>=1/60){world.timestep=1/60;world.step();accumulator-=1/60}},push(i){bodies[i]?.applyImpulse({x:1.8,y:2.4,z:-2.7},true)},destroy(){world.free()}};
}
