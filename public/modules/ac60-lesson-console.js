import {grip,cancelGrip} from './ac60-gestures.js';

export function controlStep(s){
  if(s.cycleComplete)return 'report';
  if(s.running)return 'watch';
  if(s.driveSelector!=='electric')return 'rotate';
  return s.armed?'start':'reset';
}

// Every clickable surface is projected from the cabinet model. The real
// lever rotates continuously in WebGL, only the detent operates the contact.
export function teachConsole(hall,m,layer,{change,miss,sound}){
  layer.innerHTML=`<div class="hs-glass">
      <small>KE50 <span>●</span></small><b></b>
      <button aria-label="Lancer le cycle" data-key="start"><svg viewBox="0 0 32 32"><path d="M7 3L29 16L7 29Z"/></svg></button>
    </div>
    <button data-key="reset" aria-label="Appuyer sur le bouton bleu S5"><i>S5</i></button>
    <button data-key="rotate" aria-label="Tourner S8 vers le haut">
      <i>S8</i><span>0</span><em>II</em><em>I</em>
      <svg viewBox="0 0 120 120"><path d="M8 32Q23 3 55 5M44 -2L56 5L46 15"/></svg>
    </button>`;
  const get=s=>layer.querySelector(s),glass=get('.hs-glass');
  const knob=get('[data-key=rotate]'),reset=get('[data-key=reset]'),start=get('[data-key=start]');
  const sim=m.sim,s=sim.state;
  let angle=-48,held=false;
  const preview=a=>{angle=Math.min(48,Math.max(-48,a));hall.dial(angle);};
  function show(){
    const stage=controlStep(s);
    for(const node of [knob,reset,start])node.disabled=node.dataset.key!==stage;
    glass.dataset.ready=String(s.armed);
    get('.hs-glass b').textContent=({rotate:'LEVAGE   /   II',reset:'ATTENTE   /   S5',start:'PRÊT',watch:'EN CYCLE'})[stage]||'';
    change(stage);
  }
  function snap(){
    if(Math.abs(angle)>25){
      preview(-48);
      miss('Ramène le trait blanc en haut, sur 0. Relâche au centre.');
      return;
    }
    hall.dial(null);
    if(sim.dispatch('s8-electric')){sound.click();show();}
  }
  grip(knob,{
    move(dx,dy,e){
      const r=knob.getBoundingClientRect();
      const x=e.clientX-r.left-r.width/2,y=r.top+r.height/2-e.clientY;
      // A short sweep from the spindle has no useful polar angle.
      // Let the player pull the handle clockwise from that dead zone.
      const pivotStart=Math.hypot(x-dx,y+dy)<r.width*.20;
      if(pivotStart&&dx>0&&Math.abs(dy)<dx*.6)preview(-48+Math.min(48,dx*110/r.width));
      else if(Math.hypot(x,y)>6)preview(Math.atan2(x,y)*180/Math.PI);
    },
    cancel:()=>preview(-48),finish:snap
  });
  knob.onclick=()=>miss('Attrape le bouton noir et glisse vers le haut jusqu’au 0.');
  function press(){
    if(held||controlStep(s)!=='reset')return;
    held=true;
    if(sim.setControl('reset',true))sound.click();
  }
  function release(){
    if(!held)return;
    held=false;sim.setControl('reset',false);show();
  }
  reset.onpointerdown=e=>{
    if(e.button!==0)return;
    reset.setPointerCapture(e.pointerId);press();
  };
  reset.onpointerup=reset.onpointercancel=reset.onlostpointercapture=release;
  reset.onclick=()=>{press();release();};
  start.onclick=()=>{
    if(controlStep(s)!=='start')return;
    if(sim.dispatch('cycle')){sound.positive();show();}
    else miss(s.phaseLabel);
  };
  const set=(el,x,y,w,h=w)=>Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
  function draw(project){
    const a=project([-2.537,1.709,.862]),b=project([-2.033,1.455,.862]);
    set(glass,a.x,a.y,b.x-a.x,b.y-a.y);
    for(const [el,x,y,z,r] of [[knob,-2.53,1.04,.883,.065],[reset,-2.304,1.212,.866,.068]]){
      const p=project([x,y,z]),q=project([x+r,y,z]);
      set(el,p.x,p.y,Math.max(46,2*(q.x-p.x)));
    }
  }
  hall.focus(m,layer,draw,canvas=>{
    const aspect=canvas.clientWidth/canvas.clientHeight,tan=Math.tan((aspect<1?75:65)*Math.PI/360);
    return {x:-6.35,y:1.324,z:.88+Math.max(.58/tan,.355/(tan*aspect)),pitch:0,yaw:0};
  });
  show();
  return {
    key(k){
      if(layer.hidden)return;
      if(!knob.disabled&&['ArrowUp','ArrowRight'].includes(k)){preview(0);snap();}
      else if(k==='KeyE'||k==='Enter'||k==='Space'){
        if(!knob.disabled)miss('Glisse le sélecteur vers 0 ou appuie sur la flèche ↑.');
        else if(!reset.disabled)reset.click();else if(!start.disabled)start.click();
      }
    },
    cancel:()=>cancelGrip(layer),
    close(){cancelGrip(layer);if(held)sim.setControl('reset',false);hall.dial(null);hall.closeInspection();layer.replaceChildren();layer.hidden=true;}
  };
}
