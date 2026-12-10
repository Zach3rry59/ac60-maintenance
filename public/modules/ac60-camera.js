export function blendCamera(start,end,t){
  const u=t*t*(3-2*t);
  const mix=(a,b)=>a+(b-a)*u;
  const turn=Math.atan2(Math.sin(end.yaw-start.yaw),Math.cos(end.yaw-start.yaw));
  return {x:mix(start.x,end.x),y:mix(start.y,end.y),z:mix(start.z,end.z),
    pitch:mix(start.pitch,end.pitch),yaw:start.yaw+turn*u};
}
