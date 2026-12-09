export const selectorModes=[['air','II · Pneu.'],['electric','0 · Élec.'],['hydraulic','I · Hydrau.']];
export const selectorPoint=[-2.53,1.04,.87];

export function buildDriveSelector({group,box,cyl,rod}){
  const [x,y,z]=selectorPoint;
  group('kitS8');box(x,y,z-.048,.165,.128,.037,'b7c5bf');
  cyl([x,y,z-.033],[x,y,z-.010],.051,'a8b7b2',18);
  cyl([x,y,z-.010],[x,y,z],.044,'293c3d',20);
  selectorModes.forEach(([mode],i)=>{
    const a=(i-1)*.84;
    group('kitS8-'+mode);
    rod([x-.018*Math.sin(a),y-.018*Math.cos(a),z+.009],[x+.037*Math.sin(a),y+.037*Math.cos(a),z+.009],.012,'273337');
    rod([x+.013*Math.sin(a),y+.013*Math.cos(a),z+.02],[x+.031*Math.sin(a),y+.031*Math.cos(a),z+.02],.0028,'ebeee4');
  });
}
