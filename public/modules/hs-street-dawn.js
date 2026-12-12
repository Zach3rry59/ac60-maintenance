import {tin} from './hs-street-home.js';
import {opening,impact,period} from './hs-intro.js';
import {face} from './hs-walk.js';
import {raining,runoff,leaks} from './hs-shelter-state.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const plus=(a,b)=>a.map((v,i)=>v+b[i]);
const times=(a,k)=>a.map(v=>v*k);
const look=(p,q)=>({x:p[0],y:p[1],z:p[2],...face({x:p[0],y:p[1],z:p[2]},q)});
const blend=(a,b,k)=>Object.fromEntries(['x','y','z','yaw','pitch'].map(key=>[key,a[key]+(b[key]-a[key])*k]));
const ceiling=look([-1.61,.595,7.095],[-1.53,1.365,6.873]);
const lamp=look([-2.14,1.55,4.98],[-3.37,1.37,3.55]);
const plate=[-3.682,1.64,3.565];
export const standing={x:-1.8,y:1.62,z:5.65,yaw:0,pitch:-.065};
export const mobile=[-.58,.54,6.065];
export const joStop=[-1.84,0,3.9];

// Position and head direction are shared with the actor rig in the shop scene.
export function joIntro(d={}){
  const t=d.stage==='idle'?19:d.t??0;
  const walk=clamp((t-14.14)/2.14),turn=ease((t-13.55)/.76);
  const x=-3.192+walk*(joStop[0]+3.192),z=3.595+walk*(joStop[2]-3.595);
  const wind=ease((t-13.44)/2.25),staple=t>=11.68&&t<12.93;
  const catchPaper=ease((t-13.67)/.66)*(1-ease((t-14.57)/.81));
  const watch=mix(plate,[-1.76,1.51,5.46],wind);
  return {id:'jo',x,y:0,z,yaw:-Math.PI*.5+turn*2.914-1.36*ease((t-15.93)/.51),
    walk:walk>0&&walk<1?1:0,beer:true,coffee:false,near:t>18.22,
    alarm:catchPaper>.2,
    gesture:catchPaper?'point':staple?'staple':t<13.51?'check':t>18.21?'nod':'idle',
    progress:catchPaper||(staple?ease((t-11.68)/.31)*(.89+.11*Math.cos((t-12.18)*12.56)):t<13.51?.91:1),
    handTarget:catchPaper?watch:staple?plate:null,lookTarget:t>17.31&&t<18.23?[-1.81,.49,6.64]:watch};
}

export function workbenchPose(w=globalThis.innerWidth,h=globalThis.innerHeight){
  const distance=Math.max(2.2,1.66*h/w*(w<h?1.31:1.57));
  return look([-1.8,1.68,6.26-distance],[-1.8,.89,6.77]);
}
// The last beat on the tin cuts to the same leak heard from the pillow.
function arrival(f,t){
  const phase=(t-impact+period*6)%period;
  const fall=(phase-period+.49)/.49;
  f.drop=fall<0?null:[tin[0],1.376-(1.376-tin[1])*fall*fall,tin[2]];
  f.splash=phase;
  if(t< -2){
    const u=(t-opening)/(-2-opening),k=u*(1.55-.55*u);
    const eye=[6.62-8.28*k,3.54-2.48*k,1.28+3.85*k-1.53*Math.sin(Math.PI*k)];
    const glance=ease((u-.04)/.76),tilt=ease((u-.7)/.3);
    const subject=mix([3.56,1.71,6.83],[-1.53,1.02,6.62],glance);
    return look(eye,mix(subject,[-.98,1.07,6.51],tilt));
  }
  const u=clamp((t+2)/2);
  return look(mix([-1.38,.68,5.888],[-1.088,.436,6.143],u),plus(tin,[0,.034+.06*(1-u),0]));
}

export function streetView(f,s,pose){
  f.rain=raining(s);f.minute=s.minute;
  const d=f.dawn;
  if(f.workbench)return workbenchPose();
  if(!d?.busy)return pose;
  const t=d.t;
  if(d.stage==='morning'){
    const wet=runoff(s.home);
    const [x,,z]=leaks[wet];
    f.ripple=t%1.374;
    const view=look([-1.716,.84,7.82],wet==='away'?[-1.741,.9,6.561]:[x,.8,z]);
    if(f.reduced)return pose;
    const up=ease((t-1.36)/1.54);
    return {...blend(view,pose,ease((t-1.2)/1.7)),y:.84+.78*up};
  }
  if(d.stage==='bed'){
    const rest={...pose,y:.66,pitch:-.13};
    return f.reduced?pose:blend(pose,rest,ease(t/1.26));
  }
  if(!f.reduced&&t<0)return arrival(f,t);
  const phone=look([-1.15,.975,6.245],mobile);
  phone.yaw+=d.dx||0;phone.pitch+=d.dy||0;
  if(t>=6.25&&t<=9.62)f.phone=mobile;
  if(f.reduced)return t<4.8?ceiling:t<10.22?phone:t<14.1?lamp:standing;
  if(t<6.25)return blend(ceiling,phone,ease((t-4.42)/1.83));
  if(t<9.78)return phone;
  if(t<11.63)return blend(phone,lamp,ease((t-9.78)/1.85));
  return blend(lamp,standing,ease((t-13.56)/2.38));
}

const basis=(x,y,z,p)=>[...x,0,...y,0,...z,0,...p,1];
const up=[0,1,0];
function directions({x,y,z,yaw,pitch}){
  const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch);
  const right=[c,0,s],top=[-s*v,u,c*v],forward=[s*u,v,-c*u];
  return {right,top,forward,local:(a,b,d)=>plus(plus([x,y,z],times(right,a)),plus(times(top,b),times(forward,d)))};
}

// The phone and limbs use the same world depth buffer as the crate and the quilt.
export function buildWakeProps({box,cyl,line,group,patch}){
  group('hsRipple');
  for(let i=0;i<16;i++){
    const pt=j=>[.09*Math.cos(j*Math.PI/8),0,.09*Math.sin(j*Math.PI/8)];
    line(pt(i),pt(i+1),i%4?'94beca':'deeeef',.002);
  }
  group('hsSpatter');
  for(let i=0;i<7;i++){
    const a=2*Math.PI*i/7,x=.075*Math.cos(a),z=.075*Math.sin(a),y=.04+.039*Math.sin(5*i);
    cyl([x,y,z],[x,y+.009,z],.005,'d2f3ff',6);
  }
  group('hsBead');
  for(const [y,r,c] of [[0,.008,'e3f7ff'],[.005,.014,'bad8e8'],[.014,.016,'94bcca'],[.021,.014,'90b1c8'],[.029,.01,'72acbe'],[.037,.005,'bddcee']]){
    cyl([0,y,0],[0,y+.008,0],r,c,10);
  }
  group('hsPhoneWet');
  for(const [x,z,r] of [[-.037,-.023,.008],[.033,.055,.006],[-.016,.031,.011],[.045,-.081,.009],[.005,-.05,.006]]){
    cyl([x,.024,z],[x,.026,z],r,'70a5ae',8);
    cyl([x-r*.28,.026,z+r*.35],[x-r*.28,.027,z+r*.35],r*.36,'ebfbfa',6);
  }
  for(const i of [0,1,2,3]){
    for(let n=0;n<7;n++){
      group('hsTime'+i+n);
      const vertical=![0,3,6].includes(n);
      const x=[-.036,-.014,.014,.036][i]+[0,.007,.007,0,-.007,-.007,0][n];
      const z=-.047+[0,.008,.024,.032,.024,.008,.016][n];
      box(x,.02,z,vertical?.0029:.014,.0018,vertical?.015:.0029,'edffe4');
    }
  }
  for(const side of [-1,1]){
    group('hsSleeve'+side);
    const rag='6a5945',light='967653',palm='b67c56';
    cyl([0,-.462,.018],[0,-.018,.006],.066,rag,10);
    for(let i=0;i<5;i++){
      const y=-.041-i*.008;
      cyl([0,y,.006],[0,y+.004,.006],.067,i===3?'564636':light,10);
    }
    for(let i=0;i<7;i++){
      const x=.033*Math.sin(i*2.7),y=-.087-i*.019;
      box(x,y,.068,.018+i*.002,.019,.005,i%2?'40372b':'4f3d37');
    }
    box(0,.01,0,.098,.103,.057,palm);
    for(let i=0;i<4;i++){
      const x=side*(i* .023-.034),y=.108-.014*Math.abs(i-1);
      cyl([x,.024,0],[x,y,-.008],.0125,i===3?'a86e4c':palm,7);
      box(x,y-.014,.002,.011,.014,.004,'dcad7b');
    }
    line([-side*.035,-.003,.021],[-side*.071,.068,.047],'bc8459',.019);
  }
  group('hsFlyer');
  box(0,0,0,.475,.622,.005,'e7c786');
  for(const side of [-1,1]){
    for(let i=0;i<3;i++)box(0,.166-.063*i,.004*side,.412-.049*i,.048,.004,'203541');
    box(0,-.073,.004*side,.329,.046,.004,'ab3d25');
    box(0,-.203,.004*side,.416,.074,.004,'243944');
  }
  group('hsPasted');
  box(-3.688,1.61,3.566,.013,.59,.46,'e4c483');
  group('hsPhonePool');
  patch(mobile[0],.521,mobile[2],[[-.18,0],[-.11,.16],[.09,.135],[.189,.071],[.076,-.131],[-.114,-.143]],'526363');
  for(let i=0;i<5;i++)box(-.74+.06*i,.522,6.09+.119*Math.sin(i),.062,.001,.006,'91b6b9');
}

const numbers=[63,6,91,79,102,109,125,7,127,111];
export function wakeProps(parts,f,pose){
  const d=f.dawn,active=d?.busy&&['intro','phone','poster','peel'].includes(d.stage);
  const t=active?d.t:0,phone=parts.hsPhone;
  const {right,top,forward,local}=directions(pose);
  const lift=active?ease((t-6.82)/.86):0;
  const wipe=active&&t>=7.72&&t<8.82?Math.sin((t-7.72)*Math.PI/1.1):0;
  const pocket=ease((t-8.99)/.76);
  const vibrating=d?.stage==='phone'&&!f.reduced&&f.t%2.24<.6;
  let p=vibrating?plus(mobile,[.005*Math.sin(f.t*59),0,.005*Math.cos(f.t*53)]):mobile;
  phone.matrix=null;
  if(active&&lift){
    const shift=f.reduced?0:wipe;
    p=mix(mobile,local(.021-.084*shift+.176*pocket,-.023-.38*pocket,.341+.025*shift),lift);
    // Rotate the long edge into the vertical, keeping the display towards the eye.
    const angle=Math.PI*.5*lift,spin=pose.yaw*lift;
    const rx=[Math.cos(spin),0,Math.sin(spin)],front=[-Math.sin(spin),0,Math.cos(spin)];
    const ry=plus(times(up,Math.cos(angle)),times(front,Math.sin(angle)));
    const rz=plus(times(front,Math.cos(angle)),times(up,-Math.sin(angle)));
    phone.matrix=basis(rx,ry,rz,[0,0,0]);
  }
  if(active)phone.shift=p;
  phone.glow=vibrating?.42:.14;
  const screen=parts.hsPhoneWet;
  screen.visible=phone.visible&&t<8.3;screen.shift=phone.shift;screen.matrix=phone.matrix;
  const minute=Math.floor(f.minute??400);
  const digits=[Math.floor(minute/600),Math.floor(minute/60)%10,Math.floor(minute%60/10),minute%10];
  for(let i=0;i<4;i++)for(let n=0;n<7;n++){
    const segment=parts['hsTime'+i+n];
    segment.visible=phone.visible&&!!(numbers[digits[i]]&(1<<n));
    if(segment.visible){segment.glow=.7;segment.matrix=phone.matrix;segment.shift=phone.shift;}
  }
  const rightArm=parts.hsSleeve1,leftArm=parts['hsSleeve-1'];
  rightArm.visible=active&&(t>=6.25&&t<9.78||t>=17.2&&t<18.59);
  leftArm.visible=active&&t>7.72&&t<11.12;
  if(rightArm.visible){
    const pickup=ease((t-6.25)/.57),peel=ease((t-17.2)/1.33);
    const wrist=t>=17.2?local(.12,-.36+.32*Math.sin(Math.PI*peel),.296):
      mix(local(.187,-.368,.31),plus(p,plus(times(right,.06),times(top,-.077))),pickup);
    rightArm.matrix=basis(right,top,times(forward,-1),wrist);
  }
  if(leftArm.visible){
    const prop=ease((t-9.17)/.64)*(1-ease((t-10.45)/.67));
    const wrist=local(-.19+wipe*.147,-.329+wipe*.44,.318-.041*wipe);
    leftArm.matrix=basis(right,top,times(forward,-1),mix(wrist,[-.783,.527,6.189],prop));
  }
  const ring=parts.hsRipple,spray=parts.hsSpatter;
  ring.visible=f.splash<.47;spray.visible=f.splash<.255;
  if(ring.visible){
    const scale=.1+.9*f.splash/.47;
    ring.matrix=basis([scale,0,0],up,[0,0,scale],tin);
    const u=f.splash/.255;
    spray.matrix=basis([u,0,0],up,[0,0,u],plus(tin,[0,.06-.26*(2*u-1)**2,0]));
  }
  const drop=parts.hsBead;
  drop.visible=active&&!f.reduced&&t>2.65&&t<3.725;
  if(drop.visible)drop.shift=[-1.585,1.253-.66*ease((t-3.31)/.429)**2,7.019];
  const flyer=parts.hsFlyer;
  parts.hsPasted.visible=active&&t<13.46;
  flyer.visible=active&&t<14.14;
  if(flyer.visible){
    // A gust lifts the paper clear of Jo's helmet. Match the size and tilt
    // of the readable front as it comes within reach.
    const k=f.reduced?0:ease((t-13.46)/.68),arc=Math.sin(Math.PI*k);
    const angle=(1-k)*Math.PI/2-k*pose.yaw,roll=.349*k-.44*arc;
    const side=[Math.cos(angle),0,-Math.sin(angle)],c=Math.cos(roll),s=Math.sin(roll);
    const middle=plus(mix(plate,local(-.13,.094,1.35),k),[0,.43*arc,.36*arc]);
    flyer.matrix=basis(plus(times(side,c),times(up,s)),plus(times(up,c),times(side,-s)),
      [Math.sin(angle),0,Math.cos(angle)],middle);
  }
}
