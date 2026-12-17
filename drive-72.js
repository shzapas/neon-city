/* Continuous arcade driving; simulation in world X/Z coordinates. */
(function(G){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 function allowed(x,z,S,MAX){
  if(x<-29||z<-29||x>MAX+29||z>MAX+29)return false;
  const a=((x%S)+S)%S,b=((z%S)+S)%S;
  return !(a>32&&a<S-32&&b>32&&b<S-32);
 }
 function step(p,dt,steer,S,MAX,drift=false){
  const v=p.v, speed=Math.abs(v),dir=Math.sign(v)||1;
  p.steer=(p.steer||0)+(clamp(steer,-1,1)-(p.steer||0))*(1-Math.exp(-dt*12));
  p.a+=p.steer*dir*Math.min(1,speed/3)*(drift?1.95:1.55)/(1+speed*.018)*dt;
  const desired=p.a,old=p.travelAngle??desired;
  p.travelAngle=old+angle(old,desired)*(1-Math.exp(-dt*(drift?2.8:12)));
  const x=p.x+Math.sin(p.travelAngle)*v*dt,z=p.z+Math.cos(p.travelAngle)*v*dt;
  let hit=false;
  if(allowed(x,z,S,MAX)){p.x=x;p.z=z}
  else {if(allowed(x,p.z,S,MAX))p.x=x;if(allowed(p.x,z,S,MAX))p.z=z;p.v*=Math.exp(-dt*9);hit=true}
  return hit;
 }
 function sync(p,S,N){
  const d=((Math.round(p.a/(Math.PI/2))%4)+4)%4,dirs=[[0,1],[1,0],[0,-1],[-1,0]];
  p.d=d;p.gx=clamp(Math.round(p.x/S),0,N-1);p.gz=clamp(Math.round(p.z/S),0,N-1);
  p.tx=clamp(p.gx+dirs[d][0],0,N-1);p.tz=clamp(p.gz+dirs[d][1],0,N-1);
 }
 G.NeonDrive={step,allowed,sync};
})(globalThis);
