import {createHall} from './ac60-hall.js';
import {createFactory} from './ac60-factory.js';
import {blendCamera} from './ac60-camera.js';
import {bindBack} from './ac60-play-input.js';
import {career,paintTitle} from './ac60-career.js';
import {soundstage} from './ac60-soundstage.js';
import {teachConsole} from './ac60-lesson-console.js';
import {wayfinder} from './ac60-wayfinder.js';

const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
const introSteps={
  meet:['Va voir Jo','Jo'],
  walk:['Rejoins le pupitre','Pupitre'],
  rotate:['Tourne S8 sur 0','Glisse le trait blanc vers le haut, puis relâche.'],
  reset:['Appuie sur le bouton bleu','S5 réarme la machine. Elle attendra ton ordre.'],
  start:['Lance le cycle','Appuie sur le triangle vert de l’écran.'],
  watch:['Suis la palette',''],
  report:['Retourne voir Jo','Jo']
};
const stages=Object.keys(introSteps);
const spawn={x:-3.55,z:5.72,yaw:0,pitch:-.076};
const speech='La palette fait grève. Quelqu’un a tourné S8 sur « pneu ». Ici le levage est électrique. Tu me le remets sur 0 ?';
export function mountInduction(host,options,open){
  const book=career(options.profile),sound=soundstage(),factory=createFactory();
  factory.configure(1,{scenario:'induction',goal:1,limit:1});
  const m=factory.machines[0],s=m.sim.state;
  const controller=new AbortController(),{signal}=controller;
  const touch=matchMedia('(pointer:coarse)').matches,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  host.innerHTML=`<article class="hs" data-step="title">
    <div class="hs-stage">
      <canvas tabindex="0" aria-label="Atelier de maintenance en 3D"></canvas>
      <div class="v2-picks" hidden></div><div class="v2-focus" hidden></div>
      <div class="v2-stick"><i></i></div><div class="hs-dot"></div>
      <div class="hs-surface" hidden></div>
    </div>
    <div class="hs-title"></div>
    <div class="hs-goal" hidden><small></small><strong></strong><div></div></div>
    <div class="hs-actions" hidden>
      <button data-release aria-label="Reculer d’une action">↩</button>
      <button data-audio aria-label="Couper le son"><svg viewBox="0 0 24 24"><path d="M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19"/></svg></button>
      <button data-pause aria-label="Pause">Ⅱ</button>
    </div>
    <div class="hs-caption" hidden><b>JO</b><span></span></div>
    <div class="hs-hints" hidden><button data-action></button><span></span></div>
    <output class="hs-note" hidden></output>
    <div class="hs-overlay" hidden></div>
  </article>`;
  const root=host.firstElementChild,q=sel=>root.querySelector(sel);
  const stage=q('.hs-stage'),title=q('.hs-title'),goal=q('.hs-goal'),hints=q('.hs-hints');
  const action=q('[data-action]'),tip=hints.lastElementChild,caption=q('.hs-caption'),overlay=q('.hs-overlay'),note=q('output');
  const pin=wayfinder(stage),canvas=q('canvas');
  let active='title',met=false,paused=false,ready=false,bench=null,time=0,painted=0,last=0,raf,transition=null;
  let noticeEnd=0,lastStep=0,closed=false,tracking=true,wasMoving=false;
  const hall=createHall(stage,factory,{saved:spawn,onUse:()=>{},onTool:()=>{},report:notify});
  const walking=()=>['meet','walk','report'].includes(active);

  function notify(text){note.hidden=false;note.textContent=text;noticeEnd=time+3.4;}
  function save(){
    if(active==='title'||active==='win')return;
    if(!book.save({snapshot:m.sim.snapshot(),met,pose:{...hall.pose},done:!!book.intro.done}))
      notify('Sauvegarde locale indisponible.');
  }
  function prompt(label,detail=''){
    const text=label?(touch?'': 'E   ')+label:'';
    if(action.dataset.label!==text){
      action.dataset.label=text;
      if(touch||!label)action.textContent=label;
      else{
        const key=document.createElement('kbd');key.textContent='E';
        action.replaceChildren(key,document.createTextNode(label));
      }
    }
    action.hidden=!label;
    if(tip.textContent!==detail)tip.textContent=detail;
    tip.hidden=!detail;
  }
  function setStep(next){
    active=next;root.dataset.step=next;ready=false;
    pin.hide();note.hidden=true;goal.hidden=paused||!introSteps[active];
    caption.hidden=active!=='talk';
    q('.hs-actions').hidden=active==='title'||active==='win';
    q('[data-release]').hidden=walking()||active==='watch';
    hints.hidden=active==='title'||active==='win';
    stage.classList.toggle('hs-walk',walking());
    if(!goal.hidden){
      goal.firstElementChild.textContent='01   /   Première palette';
      goal.children[1].textContent=introSteps[active][0];
      goal.lastElementChild.innerHTML=stages.map((k,i)=>'<i class="'+(i<=stages.indexOf(active)?'lit':'')+'"></i>').join('');
    }
    prompt('');save();
  }
  function pan(to,duration=.48){
    transition={from:hall.eye,to,start:time,duration:reduced?.001:duration};
  }
  function walk(next,animate=false){
    if(animate)pan(()=>hall.pose);
    else{transition=null;hall.shot(null);}
    setStep(next);hall.setActive(true);waypoint();
  }
  function play(){
    sound.start();sound.positive();title.hidden=true;
    const saved=book.intro;
    if(saved.snapshot&&m.sim.restore(saved.snapshot)){
      met=!!saved.met;
      if(saved.pose&&['x','z','yaw','pitch'].every(k=>Number.isFinite(saved.pose[k]))&&Math.abs(saved.pose.x)<8.1&&saved.pose.z>=-3&&saved.pose.z<=6.62){
        for(const k of ['x','z','yaw','pitch'])hall.pose[k]=saved.pose[k];
      }
    }
    if(s.running||s.cycleComplete)m.meetingPoint[0]=-6.86;
    if(s.running)watch();
    else walk(s.cycleComplete?'report':met?'walk':'meet',true);
  }
  function talk(){
    hall.setActive(false);setStep('talk');
    pan(()=>({x:-3.4,y:1.52,z:2.86,yaw:-.13,pitch:-.13,wave:.23}));
    caption.lastElementChild.textContent=speech;
    prompt('Je m’en occupe');sound.positive();
  }
  function operate(){
    transition=null;hall.shot(null);hall.setActive(false);
    bench=teachConsole(hall,m,q('.hs-surface'),{
      sound,miss:notify,change(step){
        if(step==='watch'){bench.close();bench=null;watch();return;}
        setStep(step);prompt('',introSteps[step][1]);
      }
    });
  }
  function watchPose(){
    const t=clamp(s.position,0,1.08);
    return {x:-5.39+t*2.4,y:2.02,z:canvas.clientWidth<canvas.clientHeight?4.28:3.65,yaw:.17+t*.10,pitch:-.21};
  }
  function watch(){
    hall.setActive(false);setStep('watch');tracking=true;
    pan(watchPose,.7);
  }
  function win(){
    if(!s.cycleComplete||!met)return;
    m.meetingPoint[0]=-3.55;sound.win();hall.setActive(false);setStep('win');transition=null;
    const saved=book.save({done:true});
    overlay.hidden=false;
    overlay.innerHTML=`<section class="hs-award">
      <small>✓   MISSION 01   /   TERMINÉE</small>
      <h2>Ça roule !</h2>
      <p>« Une palette de sortie, et c’est même pas la pause. Tu vas nous donner une réputation. »</p>
      <strong>JO   /   ÉQUIPE DU MATIN</strong>
      <div class="hs-earned">S8 sur 0 <b>✓</b>   S5 réarmé <b>✓</b>   1 cycle <b>✓</b></div>
      <a class="hs-play" href="?parcours=distribution&amp;guide=1">Mission 02   ›   Distribution</a>
      <a class="hs-link" href="?">Retour au dépôt</a>
      ${saved?'':'<p>Sauvegarde locale indisponible.</p>'}
    </section>`;
  }
  function waypoint(){
    const person=active!=='walk';
    const point=hall.waypoint(1,person?'operator':'test');
    if(!point)return;
    ready=point.reachable&&point.visible&&!hall.moving;
    if(root.dataset.ready!==String(ready))root.dataset.ready=String(ready);
    if(root.dataset.moving!==String(hall.moving))root.dataset.moving=String(hall.moving);
    pin.point(point,introSteps[active][1],person?clamp(canvas.clientHeight*.455/point.distance,24,canvas.clientHeight*.32):32);
    if(wasMoving&&!hall.moving)sound.click();
    wasMoving=hall.moving;
    if(hall.moving)prompt('',touch?'Trajet en cours':'Trajet en cours   •   Clic droit pour t’arrêter');
    else if(ready)prompt(person?'Parler à Jo':'Prendre les commandes',touch?'':'ou clic gauche');
    else prompt(person?'Aller voir Jo':'Aller au pupitre',touch?'Ou marche avec le stick à gauche':active==='meet'?'Ou avance avec Z / W   •   Regarde avec la souris':'Ou déplace-toi avec ZQSD / WASD');
  }
  function act(){
    if(paused)return;
    if(active==='talk'){
      met=true;hall.pose.yaw=Math.atan2(-6.3-hall.pose.x,hall.pose.z-.88);
      walk('walk',true);return;
    }
    if(!walking()||hall.moving)return;
    if(!ready){transition=null;hall.shot(null);hall.guide(1,active==='walk'?'test':'operator');sound.click();return;}
    if(active==='meet')talk();
    else if(active==='walk')operate();
    else win();
  }
  function back(){
    if(paused){pause();return;}
    if(bench){
      if(bench.cancel())return;
      bench.close();bench=null;walk('walk');return;
    }
    if(active==='talk'){walk('meet',true);return;}
    if(active==='watch'){
      tracking=!tracking;hall.setActive(!tracking);
      if(tracking)pan(watchPose,.42);
      else{
        const {x,z,yaw,pitch}=watchPose();Object.assign(hall.pose,{x,z,yaw,pitch});
        pan(()=>hall.pose,.24);
      }
      return;
    }
    if(walking()&&!hall.back()){
      hall.toggleCursor();
      if(stage.dataset.look==='cursor')notify('Curseur libre. Clique dans l’atelier pour reprendre la caméra.');
    }
  }
  function pause(){
    if(['title','win'].includes(active))return;
    paused=!paused;sound.pause(paused);
    root.classList.toggle('hs-paused',paused);
    overlay.hidden=!paused;
    if(paused){
      save();bench?.cancel();hall.setActive(false);
      overlay.innerHTML=`<section><small>ATELIER 01</small><h2>Pause</h2>
        <button class="hs-play" data-resume>Reprendre</button>
        <a class="hs-link" href="?">Sauvegarder et quitter</a></section>`;
      q('[data-resume]').onclick=pause;
    }else if(walking()||active==='watch'&&!tracking)hall.setActive(true);
  }
  q('[data-release]').onclick=back;
  q('[data-pause]').onclick=pause;
  q('[data-audio]').onclick=e=>{
    const mute=sound.toggle();e.currentTarget.classList.toggle('hs-muted',mute);
    e.currentTarget.ariaLabel=mute?'Rétablir le son':'Couper le son';canvas.focus();
  };
  action.onclick=()=>active==='watch'?back():act();
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.pointerType==='touch'||paused)return;
    if(active==='talk'||walking()&&stage.dataset.look!=='cursor'){
      e.stopImmediatePropagation();e.preventDefault();act();
    }
  },{capture:true,signal});
  bindBack(root,()=>active!=='title',back,signal);
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||active==='win')return;
    if(active==='title'){
      if(e.target.closest?.('button'))return;
      if(e.code==='Enter'||e.code==='Space'){e.preventDefault();q('[data-play]').click();}
      return;
    }
    const key=e.code;
    if(!['Escape','KeyE','Enter','Space','Tab','ArrowUp','ArrowRight','Backspace'].includes(key))return;
    if(!bench&&key.startsWith('Arrow'))return;
    if(key==='Tab'&&!walking())return;
    if(paused&&key!=='Escape')return;
    if(['Enter','Space'].includes(key)&&e.target.closest?.('.hs-actions'))return;
    e.stopImmediatePropagation();e.preventDefault();
    if(key==='Escape')pause();
    else if(!paused){
      if(key==='Backspace')back();
      else if(bench)bench.key(key);
      else if(key==='Tab')hall.toggleCursor();
      else if(active==='watch')back();
      else act();
    }
  },{signal,capture:true});
  window.addEventListener('pagehide',save,{signal});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&!paused)pause();
  },{signal});
  function coverPose(){
    const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight),mobile=aspect<1;
    const sway=reduced?0:Math.sin(time*.49)*.045;
    const x=-3.04+sway,z=mobile?3.39:2.87+sway;
    return {x,y:mobile?1.52:1.43,z,pitch:mobile?-.405:-.042,
      yaw:Math.atan2(-3.55-x,z-1.9)-Math.atan((mobile?.14:.30)*aspect),wave:.24};
  }
  function update(now){
    if(closed)return;
    const dt=last?clamp((now-last)/1000,0,.18):0;last=now;
    raf=requestAnimationFrame(update);
    if(document.hidden||paused)return;
    time+=dt;
    const titleView=active==='title'||active==='win';
    if(titleView&&now-painted<(reduced?300:33))return;
    painted=now;
    if(titleView)hall.shot(coverPose());
    if(active==='watch'){
      factory.advance(dt);sound.machine(s);
      // Jo steps back along the service aisle, clear of the discharge end.
      m.meetingPoint[0]=Math.max(-6.86,m.meetingPoint[0]-dt*1.35);
      if(tracking)hall.shot(watchPose());
      if(s.cycleComplete){
        Object.assign(hall.pose,{x:-4.53,z:3.57,pitch:-.13,yaw:-.89});
        sound.positive();walk('report',true);
      }else{
        const motion=s.conveyor?'La palette sort':s.dogs?'Les taquets bougent':s.lift==='up'?'Le plateau monte':'Le plateau descend';
        if(goal.children[1].textContent!==motion)goal.children[1].textContent=motion;
        prompt(tracking?'Regarder librement':'Suivre la palette');
      }
    }
    if(transition){
      const t=clamp((time-transition.start)/transition.duration,0,1);
      const target=transition.to();
      hall.shot(blendCamera(transition.from,target,t));
      if(t>=1){transition=null;if(walking()||active==='watch'&&!tracking)hall.shot(null);}
    }
    if(walking()){
      const p=hall.pose;
      lastStep+=Math.hypot(p.x-(update.x??p.x),p.z-(update.z??p.z));
      if(lastStep>.82){sound.step();lastStep=0;}
      update.x=p.x;update.z=p.z;
    }
    hall.tick(dt,time,true);
    if(walking())waypoint();
    if(!note.hidden&&time>noticeEnd)note.hidden=true;
  }
  function destroy(){
    if(closed)return;closed=true;cancelAnimationFrame(raf);
    controller.abort();bench?.close();sound.destroy();hall.destroy();factory.destroy();root.remove();
  }
  function leave(id){destroy();open(id);}
  paintTitle(title,book,{play,classic:()=>leave('play'),custom:()=>leave('factory')});
  raf=requestAnimationFrame(update);
  return destroy;
}
