import {mountGlass,manualKeys} from './ac60-pulpit.js';
import {selectorModes} from './ac60-selector.js';
import {grip,cancelGrip} from './ac60-gestures.js';

export function controlStep(s){
  if(s.cycleComplete)return 'report';
  if(s.running&&s.auto!==false)return 'watch';
  if(s.driveSelector!=='electric')return 'rotate';
  return s.armed?'start':'reset';
}

// Every clickable surface is projected from the cabinet model. The real
// lever rotates continuously in WebGL, only the detent operates the contact.
export function teachConsole(hall,m,layer,{change,miss,sound}){
  layer.innerHTML=`    <button data-key="reset" aria-label="Appuyer sur le bouton bleu S5"><i>S5</i></button>
    <button data-key="rotate" aria-label="Tourner S8 vers le haut">
      <i>S8</i><span>0</span><em>II</em><em>I</em>
      <svg viewBox="0 0 120 120"><path d="M8 32Q23 3 55 5M44 -2L56 5L46 15"/></svg>
    </button>`;
  const get=s=>layer.querySelector(s);
  const display=mountGlass(layer,m,{lesson:true,notify:text=>controlStep(s)==='rotate'?blocked():miss(text),action:launch});
  const glass=display.face;
  const knob=get('[data-key=rotate]'),reset=get('[data-key=reset]'),start=get('[data-key=start]');
  const sim=m.sim,s=sim.state;
  const detent=()=>48*(selectorModes.findIndex(([mode])=>mode===s.driveSelector)-1);
  let angle=detent(),held=false;
  const preview=a=>{angle=Math.min(48,Math.max(-48,a));hall.dial(angle);};
  function show(){
    const stage=controlStep(s);
    for(const node of [knob,reset,start])node.classList.toggle('expected',node.dataset.key===stage);
    knob.classList.toggle('from-right',s.driveSelector==='hydraulic');
    glass.dataset.ready=String(s.armed);
    change(stage);
  }
  function blocked(){
    const stage=controlStep(s);
    if(stage==='rotate')miss(s.driveSelector==='hydraulic'?'I = hydraulique. Ce poste est électrique. Tourne S8 sur 0.':'II = pneumatique. Pour le levage électrique, tourne S8 sur 0.');
    else if(stage==='reset')miss('La commande attend le réarmement. Appuie sur S5.');
    else if(stage==='start')miss('Déjà réarmé. Lance le cycle sur l’écran.');
  }
  function snap(){
    const [mode]=selectorModes[Math.round(angle/48)+1];
    hall.dial(null);
    if(sim.dispatch('s8-'+mode)){
      angle=detent();sound.click();show();
      if(mode!=='electric')blocked();
    }
  }
  grip(knob,{
    move(dx,dy,e){
      const r=knob.getBoundingClientRect();
      const x=e.clientX-r.left-r.width/2,y=r.top+r.height/2-e.clientY;
      // A short sweep from the spindle has no useful polar angle.
      // Let the player pull the handle clockwise from that dead zone.
      const pivotStart=Math.hypot(x-dx,y+dy)<r.width*.20;
      if(pivotStart&&Math.abs(dy)<Math.abs(dx)*.6)preview(detent()+Math.sign(dx)*Math.min(48,Math.abs(dx)*110/r.width));
      else if(Math.hypot(x,y)>6)preview(Math.atan2(x,y)*180/Math.PI);
    },
    cancel:()=>{angle=detent();hall.dial(null);},finish:snap
  });
  knob.onclick=()=>controlStep(s)==='rotate'?miss('Attrape le bouton noir et glisse vers le haut jusqu’au 0.'):blocked();
  function press(){
    if(held||controlStep(s)!=='reset')return;
    held=true;hall.press(reset);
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
  reset.onclick=e=>{
    if(controlStep(s)==='reset'){press();release();}
    else if(e.detail===0||controlStep(s)==='rotate')blocked();
  };
  function launch(){
    if(controlStep(s)!=='start')return blocked();
    if(sim.dispatch('cycle')){sound.positive();show();}
    else miss(s.phaseLabel);
  }
  reset.onpointermove=e=>{if(held&&!reset.contains(document.elementFromPoint(e.clientX,e.clientY)))release();};
  window.addEventListener('blur',release);
  const set=(el,x,y,w,h=w)=>Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
  function draw(project){
    display.draw(project);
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
      if(controlStep(s)==='rotate'&&['ArrowUp','ArrowRight'].includes(k)){preview(0);snap();}
      else if(k==='KeyE'||k==='Enter'||k==='Space'){
        if(controlStep(s)==='rotate')miss('Glisse le sélecteur vers 0 ou appuie sur la flèche ↑.');
        else if(controlStep(s)==='reset')reset.click();else if(!start.disabled)start.click();
      }
    },
    cancel(){
      const pressed=held||!!display.held;
      display.release();release();
      return cancelGrip(layer)||pressed;
    },
    close(){window.removeEventListener('blur',release);display.release();cancelGrip(layer);if(held)sim.setControl('reset',false);hall.dial(null);hall.closeInspection();layer.replaceChildren();layer.hidden=true;}
  };
}

// At a distance the renderer uses a low-resolution version of the same
// glass. The live, projected surface takes over when the post is reachable.
export function lessonDisplay(signs,origin,prefix='lesson-'){
  const frames={};
  for(const [id,title] of Object.entries({air:'S8 demandé / II',hydraulic:'S8 demandé / I',reset:'Réarmer avec S5',start:'Prêt',watch:'En cycle',fault:'Défaut'})){
    const group=prefix+id;
    frames[group]={visible:false};
    signs.push({p:[origin.x-2.285,1.582,origin.z+.867],width:.504,height:.254,visibleGroup:group,
      paint(a,w,h){
        a.fillStyle='#102c38';a.fillRect(0,0,w,h);
        a.textAlign='left';a.fillStyle='#e3f7ef';a.font='bold 22px Arial';
        a.fillText('AC60 · KE50 électrique',14,29);
        a.fillStyle='#bae6e0';a.font='bold 19px Arial';
        a.fillText('Conduite     Manuel     État     Défauts',14,69);
        a.fillStyle=id==='start'?'#6defcb':id==='fault'?'#ff9b80':'#ffd170';
        a.font='bold 24px Arial';a.fillText(title,14,112);
        a.textAlign='center';a.font='bold 19px Arial';
        for(const [i,[,label]] of manualKeys.entries()){
          const x=10+i%3*165,y=133+Math.floor(i/3)*53;
          a.fillStyle='#285264';a.fillRect(x,y,160,48);a.fillStyle='#e0f7f6';a.fillText(label,x+80,y+30);
        }
      }});
  }
  return {frames,draw(s,enabled){
    const mode=controlStep(s),id=s.estop||s.blockedCommand||!s.safetyHealthy?'fault':mode==='rotate'?s.driveSelector:mode==='report'?(s.armed?'start':'reset'):mode;
    for(const [key,frame] of Object.entries(frames))frame.visible=enabled&&s.power&&s.controlPowered&&key===prefix+id;
  }};
}
