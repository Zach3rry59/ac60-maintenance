// Le temps du dénouement est sauvegardé par la carrière. Le trajet dépend
// uniquement de cette horloge, même après une reprise au milieu du cortège.
export const escortIds=['agent1','agent2'];
export const finalScene=s=>['escort','exit','bus','aboard','end'].includes(s.finale?.stage);
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const mix=(from,to,u)=>from+(to-from)*u;
function walk(a,x,z,t,start,end){
  const u=clamp((t-start)/(end-start));
  // Court départ, pas régulier, ralentissement à l'arrivée.
  const d=(u<.1?5*u*u:u>.9?.9-5*(1-u)**2:u-.05)/.9;
  a.x=mix(a.x,x,d);a.z=mix(a.z,z,d);
}
function turn(a,t,start,yaw){
  const delta=yaw-a.yaw;
  a.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*ease((t-start)/.62);
}
function pose(a,t,start,end,gesture){
  if(t>=start&&t<end){
    a.gesture=gesture;a.progress=ease((t-start)/.35)*ease((end-t)/.33);
  }
}
const head=(a,y=1.6)=>[a.x,y,a.z];
export function escortCast(finale){
  const t=finale.stage==='escort'?finale.elapsed||0:12;
  const boss={id:'bernard',x:-.64,z:7.99,yaw:-1.19};
  const officer={id:'agent1',x:-1.52,z:10.01,yaw:2.28};
  const guide={id:'agent2',x:-2.42,z:10.01,yaw:2.19};
  const jo={id:'jo',x:-3.24,z:7.61,yaw:1.04,atControl:true};
  const sylvie={id:'sylvie',x:-2.18,z:7.74,yaw:1.11};
  walk(officer,.035,8.68,t,0,2.52);
  walk(guide,-1.23,9.43,t,.36,2.21);
  turn(officer,t,2.15,-2.14);
  turn(guide,t,1.98,2.61);
  turn(boss,t,1.23,.37);
  turn(boss,t,4.7,-.85);
  pose(officer,t,2.44,4.41,'stop');
  pose(officer,t,5.63,7.44,'nod');
  pose(guide,t,3.8,5.15,'inspect');
  pose(guide,t,5.7,7.16,'point');
  pose(boss,t,0,2.5,'tie');
  pose(boss,t,3.48,5.34,'shrug');
  pose(boss,t,5.55,6.65,'watch');
  pose(boss,t,6.7,11.3,'clasp');
  pose(sylvie,t,0,2.1,'inspect');
  pose(sylvie,t,2.18,4.68,'search');
  pose(sylvie,t,6.26,7.18,'nod');
  pose(jo,t,2.92,4.28,'inspect');
  pose(jo,t,8.13,9.99,'wave');
  // L'agent ouvre la marche, le second laisse passer Bernard et le suit.
  turn(guide,t,6.52,-.72);
  turn(boss,t,6.94,-.49);
  turn(officer,t,7.83,-.75);
  walk(guide,-2.36,10.67,t,7.06,9.23);
  walk(boss,-2.01,10.67,t,7.56,10.92);
  walk(officer,-1.71,10.67,t,8.53,11.91);
  const door=[-2,1.47,10.35];
  guide.lookTarget=t<6.55?head(boss):door;
  officer.lookTarget=t<10.56?head(boss):door;
  boss.lookTarget=t<1.38?head(sylvie,1.45):t<4.7?head(officer):t<5.55?head(jo):
    t<6.65?head(boss,1.12):t<7.57?head(guide):[-2.15,1.23,10.82];
  const focus=t<2.7?head(officer):t<10.54?head(boss):door;
  sylvie.lookTarget=focus;jo.lookTarget=focus;
  turn(jo,t,7.83,.51);turn(sylvie,t,7.1,.04);
  if(t>=11.4){jo.lookTarget=head(sylvie,1.41);sylvie.lookTarget=head(jo);turn(sylvie,t,11.4,-1.26);}
  return [sylvie,jo,boss,officer,guide].filter(a=>a.z<10.56);
}

export function buildEscortDoor({group,box}){
  group('escortThreshold');
  box(-2,1.155,10.317,1.87,2.31,.026,'192d36');
  box(-2,.024,10.24,1.94,.04,.235,'648188');
  for(let i=0;i<2;i++){
    const x=-2+(i?1:-1)*.47;
    group('escortDoor'+i);
    box(x,1.151,10.216,.934,2.302,.067,'256560');
    box(x,1.545,10.176,.762,1.156,.027,'91b5bd');
    box(x,.88,10.125,.714,.055,.091,'efbd4c');
    box(x,.88,10.178,.746,.104,.032,'2b4549');
  }
}
export function animateEscortDoor(parts,finale){
  const show=finale?.stage==='escort',t=finale?.elapsed||0;
  const open=1-ease((t-1.11)/.93)+ease((t-6.64)/.85)-ease((t-11.71)/.29);
  parts.escortThreshold.visible=show;
  for(let i=0;i<2;i++){
    const panel=parts['escortDoor'+i];
    panel.visible=show;
    if(show)panel.shift=[(i?1:-1)*.93*open,0,0];
  }
}
