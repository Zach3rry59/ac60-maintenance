import {selectorModes} from './ac60-selector.js';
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
  const detent=()=>48*(selectorModes.findIndex(([mode])=>mode===s.driveSelector)-1);
  let angle=detent(),held=false;
  const preview=a=>{angle=Math.min(48,Math.max(-48,a));hall.dial(angle);};
  function show(){
    const stage=controlStep(s);
    for(const node of [knob,reset,start])node.classList.toggle('expected',node.dataset.key===stage);
    knob.classList.toggle('from-right',s.driveSelector==='hydraulic');
    glass.dataset.ready=String(s.armed);
    get('.hs-glass b').textContent=({rotate:'LEVAGE   /   '+(s.driveSelector==='hydraulic'?'I':'II'),reset:'ATTENTE   /   S5',start:'PRÊT',watch:'EN CYCLE'})[stage]||'';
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
  start.onclick=()=>{
    if(controlStep(s)!=='start')return blocked();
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
      if(controlStep(s)==='rotate'&&['ArrowUp','ArrowRight'].includes(k)){preview(0);snap();}
      else if(k==='KeyE'||k==='Enter'||k==='Space'){
        if(controlStep(s)==='rotate')miss('Glisse le sélecteur vers 0 ou appuie sur la flèche ↑.');
        else if(controlStep(s)==='reset')reset.click();else if(!start.disabled)start.click();
      }
    },
    cancel:()=>cancelGrip(layer),
    close(){cancelGrip(layer);if(held)sim.setControl('reset',false);hall.dial(null);hall.closeInspection();layer.replaceChildren();layer.hidden=true;}
  };
}

// In WebGL the screen must be behind the player's hand. The DOM is retained
// as an accessible hit surface and as the display for the software renderer.
export function lessonDisplay(signs,origin,prefix='lesson-'){
  const frames={};
  for(const [id,title] of Object.entries({air:'LEVAGE   /   II',hydraulic:'LEVAGE   /   I',reset:'ATTENTE   /   S5',start:'PRÊT',watch:'EN CYCLE'})){
    const group=prefix+id,ready=id==='start';
    frames[group]={visible:false};
    signs.push({p:[origin.x-2.285,1.582,origin.z+.867],width:.504,height:.254,visibleGroup:group,
      paint(a,w,h){
        const bg=a.createLinearGradient(0,0,w,h);
        bg.addColorStop(0,'#102635');bg.addColorStop(1,'#224150');
        a.fillStyle=bg;a.fillRect(0,0,w,h);
        a.textAlign='left';a.fillStyle='#ddfbff';a.font='900 33px Arial';a.fillText('KE50',26,106);
        a.font='bold 26px monospace';a.fillText(title,26,154);
        a.fillStyle=ready?'#60f2bc':'#ffb711';a.beginPath();a.arc(130,106,7,0,Math.PI*2);a.fill();
        a.fillStyle=ready?'#22be86':'#40606e';a.strokeStyle=ready?'#95ffcf':'#587581';a.lineWidth=4;
        a.beginPath();a.roundRect(w*.66,h*.22,w*.27,w*.27,13);a.fill();a.stroke();
        a.fillStyle='#fff';a.beginPath();a.moveTo(383,86);a.lineTo(450,125);a.lineTo(383,164);a.fill();
      }});
  }
  return {frames,draw(s,enabled){
    const mode=controlStep(s),id=mode==='rotate'?s.driveSelector:mode==='report'?(s.armed?'start':'reset'):mode;
    for(const [key,frame] of Object.entries(frames))frame.visible=enabled&&key===prefix+id;
  }};
}
