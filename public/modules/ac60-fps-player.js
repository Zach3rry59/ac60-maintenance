// The learner's figurine, built in its own local frame. Forward is -Z.
const jacket='315d79',dark='193346',band='f0bc55',cloth='284556',glove='d7aa6e',boot='41382e';
const playerParts=['body','head','armL','armR','forearmR','legL','legR','gear','pouch','meter'];
export function buildPlayer({group,box,cyl,face}){
  const start=name=>group('learner-'+name);
  const drum=(y,z,r,h,color)=>cyl([0,y-h/2,z],[0,y+h/2,z],r,color,26,.36);
  function torso(y,h,top,bottom,depth,color){
    const ring=(w,yy)=>[[-w+.035,yy,-depth], [w-.035,yy,-depth],[w,yy,-depth+.035],[w,yy,depth-.035],
      [w-.035,yy,depth],[-w+.035,yy,depth],[-w,yy,depth-.035],[-w,yy,-depth+.035]];
    const a=ring(bottom,y),b=ring(top,y+h);face(b,color);
    for(let i=0;i<8;i++){const j=(i+1)%8;face([a[i],b[i],b[j],a[j]],color,null,.12);}
  }
  start('body');torso(.62,.42,.225,.17,.135,jacket);
  box(0,.70,.14,.275,.16,.018,dark);box(0,.685,.152,.27,.021,.012,'56849b');
  box(0,.96,.138,.37,.045,.016,band);box(0,.933,.147,.38,.012,.014,'f7e1ad');
  box(0,.632,0,.36,.078,.256,boot);box(0,.652,-.132,.059,.044,.014,'b79b70');
  box(-.12,.85,-.137,.10,.079,.014,'6b8c91');box(.095,.88,-.139,.083,.05,.015,'e6d9bb');
  drum(1.064,0,.108,.085,'d7a775');
  start('head');drum(1.218,0,.155,.258,'dcb180');drum(1.106,0,.14,.052,'cd9665');
  drum(1.283,.017,.155,.063,'50392c');drum(1.341,0,.184,.131,'e6a530');
  drum(1.416,0,.157,.046,'f4bb42');drum(1.292,-.028,.208,.032,'fac351');
  box(0,1.411,.012,.045,.034,.26,'f8c35a');box(0,1.294,.158,.19,.037,.026,'a27030');
  for(const s of [-1,1]){
    box(s*.059,1.238,-.144,.029,.026,.015,'372f2d');
    box(s*.058,1.267,-.145,.052,.014,.013,'624738');
  }
  for(const [suffix,side] of [['L',-1],['R',1]]){
    const x=side*.239;start('arm'+suffix);
    cyl([x,.988,0],[side*.266,.808,0],.075,jacket,16);
    cyl([side*.264,.849,0],[side*.27,.807,0],.079,band,16);
    if(side===1)start('forearmR');
    cyl([side*.266,.808,0],[side*.264,.701,-.061],.061,dark,16);
    cyl([side*.264,.704,-.060],[side*.265,.648,-.075],.066,glove,16);
    box(side*.242,.664,-.113,.048,.062,.047,glove);
    start('leg'+suffix);const leg=side*.099;
    box(leg,.408,0,.153,.397,.177,cloth);box(leg,.373,-.091,.109,.126,.024,'355566');
    box(leg,.157,-.012,.158,.19,.179,dark);box(leg,.091,-.045,.174,.132,.248,boot);
    box(leg,.043,-.050,.18,.045,.255,'292b29');box(leg,.205,.087,.143,.024,.016,'c29c60');
  }
  // Open belt cradle, visible behind the tool when it is lifted clear.
  start('gear');box(.221,.704,.072,.109,.088,.054,'745836');
  const mx=.333,my=.689,mz=-.098;
  const block=(dx,dy,dz,w,h,d,color)=>box(mx+dx,my+dy,mz+dz,w,h,d,color);
  start('pouch');
  // The sewn sleeve surrounds the docked instrument on three sides. Its
  // low front lip and rivets remain on the belt when the hand moves away.
  block(0,-.077,-.042,.186,.19,.012,'755736');
  block(0,-.167,.009,.184,.018,.116,'6d5135');
  for(const s of [-1,1]){
    block(s*.088,-.050,.01,.011,.239,.116,'8a6841');
    block(s*.088,.065,.01,.014,.013,.118,'aa8350');
  }
  block(0,-.064,.066,.181,.205,.013,'86633f');
  block(0,.039,.068,.186,.015,.017,'ad8551');
  block(0,-.153,.076,.163,.006,.003,'b88d50');
  for(const x of [-.068,.068])cyl([mx+x,my+.022,mz+.073],[mx+x,my+.022,mz+.078],.006,'d7b76c',8);
  start('meter');
  const front=(dx,dy,z,r,d,col)=>cyl([mx+dx,my+dy,mz+z],[mx+dx,my+dy,mz+z+d],r,col,14,.32);
  function shell(width,height,depth,corner,col){
    const x=width/2,y=height/2;
    const outline=[[-x+corner,-y],[x-corner,-y],[x,-y+corner],[x,y-corner],
      [x-corner,y],[-x+corner,y],[-x,y-corner],[-x,-y+corner]];
    const ring=z=>outline.map(([a,b])=>[mx+a,my+b,mz+z]);
    const back=ring(-depth/2),top=ring(depth/2);
    face(top,col,null,.2);face(back.slice().reverse(),col,null,.2);
    for(let i=0;i<8;i++){const j=(i+1)%8;face([back[i],back[j],top[j],top[i]],col,null,.2);}
  }
  shell(.145,.245,.063,.016,'f4ae29');
  block(0,.006,.034,.121,.211,.012,'293e41');
  block(0,.064,.043,.1,.047,.006,'b4c9a1');
  block(0,.064,.047,.020,.004,.001,'4c614d');
  front(0,-.011,.041,.039,.010,'192d32');front(0,-.011,.052,.025,.008,'68776e');
  block(0,-.0005,.062,.007,.023,.004,'eedf9e');
  for(const [x,color,side] of [[-.028,'252c32',-1],[.028,'be4333',1]]){
    front(x,-.084,.040,.011,.010,color);
    // Both probes are clipped to the sides for carrying; the measuring view
    // takes them out of their clips and connects to the selected terminals.
    const p=(a,b,c)=>[mx+a,my+b,mz+c];
    const wire=[p(x,-.084,.053),p(x,-.129,.052),p(x+side*.013,-.156,.027),
      p(side*.058,-.159,-.008),p(side*.081,-.132,-.016),p(side*.081,-.055,-.015)];
    for(let i=1;i<wire.length;i++)cyl(wire[i-1],wire[i],.0048,color,6);
    const shaft=side*.081;
    cyl(p(shaft,-.059,-.015),p(shaft,.048,-.015),.009,color,12);
    cyl(p(shaft,.040,-.015),p(shaft,.051,-.015),.015,color,12);
    cyl(p(shaft,.051,-.015),p(shaft,.084,-.015),.004,'b8c5c3',8);
  }
}
function matrix(pose,pivotY,angle,stepY=0){
  const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw),a=Math.cos(angle),b=Math.sin(angle);
  // Translate back from the local shoulder/hip pivot after rotating the limb.
  const dy=pivotY*(1-a),dz=-pivotY*b;
  return new Float32Array([c,0,s,0,-s*b,a,c*b,0,-s*a,-b,c*a,0,
    pose.x-s*dz,dy+stepY,pose.z+c*dz,1]);
}
function rotateLimb([x,y,z],pitch,spread=0){
  const a=Math.cos(pitch),b=Math.sin(pitch),c=Math.cos(spread),s=Math.sin(spread);
  return new Float32Array([c,s,0,0,-s*a,c*a,b,0,s*b,-c*b,a,0,
    x-c*x+s*a*y-s*b*z,y-s*x-c*a*y+c*b*z,z-b*y-a*z,1]);
}
function compose(parent,child){
  const out=new Float32Array(16);
  for(let col=0;col<4;col++){
    const i=col*4;
    for(let row=0;row<4;row++){
      out[i+row]=parent[row]*child[i]+parent[4+row]*child[i+1]+parent[8+row]*child[i+2]+parent[12+row]*child[i+3];
    }
  }
  return out;
}
const ease=p=>p*p*(3-2*p);
const shoulder=[.239,.988,0],elbow=[.266,.808,0],wrist=[.266,.672,-.073];
const docked=rotateLimb(shoulder,-.47);
export function animatePlayer(parts,frame){
  const {player,cameraMode,gait=0,motion=0}=frame;if(!player)return;
  const step=Math.sin(gait)*motion,bob=Math.abs(Math.sin(gait))*.024*motion;
  for(const name of playerParts){
    const part=parts['learner-'+name];if(!part)continue;
    part.visible=cameraMode==='third';
    if(!part.visible)continue;
    if(name==='armR'||name==='forearmR'||name==='pouch'||name==='meter')continue;
    let pivot=0,swing=0;
    if(name.startsWith('arm')){pivot=1.00;swing=-.48;}
    if(name.startsWith('leg')){pivot=.61;swing=.59;}
    const side=name.endsWith('L')?1:-1;
    part.matrix=matrix(player,pivot,swing*step*side,bob);
  }
  if(cameraMode!=='third')return;
  const carrying=frame.tool===2;
  const draw=carrying?Math.max(0,Math.min(1,frame.meterDraw??1)):0;
  const reach=ease(Math.min(1,draw/.3)),lift=ease(Math.max(0,(draw-.3)/.7));
  const take=carrying?reach:0;
  const upperAngle=.48*step*(1-take)-.47*take+lift*(.81+.085*step);
  const body=matrix(player,0,0,bob);
  const holster=compose(body,docked);
  const upper=compose(body,rotateLimb(shoulder,upperAngle,.34*lift));
  const lower=compose(upper,rotateLimb(elbow,.69*lift,.07*lift));
  parts['learner-armR'].matrix=upper;
  parts['learner-forearmR'].matrix=lower;
  parts['learner-pouch'].matrix=holster;
  parts['learner-meter'].matrix=draw<.3?holster:
    compose(lower,rotateLimb(wrist,-1.34*lift));
}
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function firstContact(from,to,box){
  let low=0,high=1;
  for(let i=0;i<3;i++){
    const min=box[i*2]-.14,max=box[i*2+1]+.14,d=to[i]-from[i];
    if(Math.abs(d)<1e-6){if(from[i]<min||from[i]>max)return 1;continue;}
    const a=(min-from[i])/d,b=(max-from[i])/d;
    low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b));if(low>high)return 1;
  }
  return high<0?1:clamp(low,0,1);
}
export function chaseCamera(pose,world,aspect=1.6){
  const s=Math.sin(pose.yaw),c=Math.cos(pose.yaw),pitch=clamp(pose.pitch,-1.15,.85);
  const f=[s*Math.cos(pitch),Math.sin(pitch),-c*Math.cos(pitch)];
  const distance=aspect<.9?1.85:2.33,side=aspect<.9?.20:.41;
  const from=[pose.x,1.29,pose.z];
  const to=[pose.x-f[0]*distance+c*side,clamp(1.93-f[1]*distance,.38,3.8),pose.z-f[2]*distance+s*side];
  const [x0,x1,z0,z1]=world.bounds;to[0]=clamp(to[0],x0+.19,x1-.19);to[2]=clamp(to[2],z0+.19,z1-.19);
  let t=1;for(const solid of world.solids)t=Math.min(t,firstContact(from,to,solid.box));
  const eye=from.map((v,i)=>v+(to[i]-v)*Math.max(0,t-.013));
  const look=[pose.x+f[0]*2.05,pose.y+f[1]*2.05,pose.z+f[2]*2.05];
  const dx=look[0]-eye[0],dy=look[1]-eye[1],dz=look[2]-eye[2];
  return {x:eye[0],y:eye[1],z:eye[2],yaw:Math.atan2(dx,-dz),pitch:Math.atan2(dy,Math.hypot(dx,dz))};
}
