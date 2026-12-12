import {grip,rotary,cancelGrip} from './ac60-gestures.js';
import {canTakeTool,kitItem} from './hs-toolkit.js';
import {createLock,fitted,locks,pressure} from './hs-lock-state.js';
import {gauge,needleAngle,padlock,rotor,tag,toolArt,toolLabel,toolName} from './hs-lock-art.js';

const instructions={
  blocked:'Ce geste est indisponible sur le poste A.',
  cut:'Tourne la poignée orange vers la gauche ou touche son 0.',
  retain:'Fais coulisser la retenue vers la droite.',
  valve:'Tourne la vanne bleue vers le 0 à gauche.',
  purge:'Maintiens PURGE et surveille l’aiguille.',
  gauge:'Purge terminée. Touche le cadran pour vérifier la pression.',
  fit:'Glisse chaque cadenas sur son œillet, ou touche les deux à la suite.',
  keep:'Accroche les clés 004 à ta ceinture.',
  tag:'Accroche « Condamné » entre les deux cadenas.',
  untag:'Reprends l’étiquette « Condamné ».',
  insert:'Glisse les clés de ta ceinture sur une serrure.',
  turn:'Tourne la clé pour libérer le cadenas.'
};
const decimal=n=>(n>0?Math.max(.1,n):0).toFixed(1).replace('.',',');

// The panel is attached to the existing workshop layer. All world changes
// happen on the same kit objects used by the first-person view.
export function openLock(host,{s,id,inv,save,close,sound,onResult,onChange}){
  const h=s.safety,logic=createLock(s,id,onResult,onChange);
  const panel=document.createElement('section'),abort=new AbortController();
  panel.className='hs-lock';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-label','Platine des énergies du poste A');
  host.classList.add('hl-focus');
  host.append(panel);
  const one=selector=>panel.querySelector(selector);
  const control=key=>one('[data-lock="'+key+'"]');
  let selected=h.held,frame=0,last=0,stamp=0,hiss=0,finished=false,pending=0;
  const watch=(target,event,fn)=>target.addEventListener(event,fn,{signal:abort.signal});
  // A touch captured by the grip can end on the button instead of its
  // printed mark. Some browsers omit the synthetic click in that case.
  let touch=null;
  panel.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'||!e.isPrimary)return;
    const node=e.target.closest('button:enabled');
    if(node)touch={node,id:e.pointerId,x:e.clientX,y:e.clientY};
  },true);
  panel.addEventListener('pointermove',e=>{
    if(touch?.id===e.pointerId&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>=5)touch=null;
  },true);
  panel.addEventListener('pointercancel',()=>{touch=null;});
  panel.addEventListener('pointerup',e=>{
    if(touch?.id!==e.pointerId)return;
    const {node}=touch;touch=null;
    if(!finished&&!pending&&node.dataset.lock!=='purge'&&panel.contains(node))node.onclick?.(e);
  });
  panel.addEventListener('touchstart',e=>{
    if(e.cancelable&&e.target.closest('button:enabled'))e.preventDefault();
  },{passive:false});
  panel.addEventListener('contextmenu',e=>{
    if(e.pointerType==='touch'||frame&&e.button!==2){e.preventDefault();e.stopPropagation();}
  });
  function note(text,error=false){
    const node=one('output');
    node.textContent=text;node.classList.toggle('hl-error',error);
  }
  function commit(action,key){
    if(finished||pending)return;
    const result=logic.use(action,key);
    if(!result.ok){
      if(action!=='gauge'){selected=h.held;draw();}
      note(result.message,true);return;
    }
    if(result.finished){finished=true;return;}
    sound(action==='place'||action==='turn'?'tin':action==='untag'?'paper':'click');
    save();selected=h.held;draw();
  }
  function settle(node,action,key){
    if(pending||finished)return;
    node.classList.add('hl-settle');
    sound(action==='place'&&key==='tag'?'paper':'click');
    pending=setTimeout(()=>{pending=0;commit(action,key);},220);
  }
  function dial(key){
    const button=control(key);
    if(button.disabled)return;
    const finish=value=>{
      if(value<=-64)settle(button,key);
      else{
        button.style.setProperty('--notch','0deg');
        note('Cran non atteint. Vise le 0 à gauche.',true);
      }
    };
    rotary(button,{start:0,min:-90,max:0,commit:finish});
    button.onclick=e=>{
      // grip captures clicks on the rotor, even over the printed detent.
      const r=button.querySelector('[data-zero]').getBoundingClientRect();
      if(e.type==='click'&&!e.detail||e.clientX<=r.right+5&&e.clientY>=r.top-5&&e.clientY<=r.bottom+5){
        button.style.setProperty('--notch','-90deg');
        finish(-90);
      }else note('Fais pivoter la poignée ou touche son 0.');
    };
  }
  function retain(){
    const button=control('retain'),slide=button.querySelector('i');
    let amount=0;
    const reset=()=>{amount=0;slide.style.translate='';};
    const reach=()=>{slide.style.translate='100% 0';settle(button,'retain');};
    grip(button,{
      move(x){amount=Math.min(1,Math.max(0,x/slide.offsetWidth));slide.style.translate=100*amount+'% 0';},
      finish(){if(amount>.64)reach();else reset();},cancel:reset
    });
    button.onclick=reach;
  }
  function read(){
    const bar=pressure(h);
    one('.hl-needle').setAttribute('transform','rotate('+needleAngle(bar)+')');
    one('.hl-reading').textContent=decimal(bar)+' bar';
    control('gauge').ariaLabel='Manomètre · '+decimal(bar)+' bar';
  }
  function stop(){
    if(!frame)return;
    cancelAnimationFrame(frame);frame=0;
    control('purge').classList.remove('hl-pressed');
    save();
  }
  function drain(now){
    if(!frame)return;
    if(document.hidden||logic.step()!=='purge'){stop();return;}
    logic.vent(Math.min(.25,(now-last)/1000));
    last=now;read();
    if(pressure(h)===0){stop();sound('click');draw();return;}
    if(now-stamp>275){stamp=now;save();}
    if(now-hiss>520){hiss=now;sound('wipe');}
    frame=requestAnimationFrame(drain);
  }
  function purge(){
    const button=control('purge');
    let pointer=null;
    function start(){
      if(frame||finished||logic.step()!=='purge')return;
      last=stamp=hiss=performance.now();
      button.classList.add('hl-pressed');
      sound('wipe');
      frame=requestAnimationFrame(drain);
    }
    button.onpointerdown=e=>{
      if(e.button!==0||pointer!==null)return;
      pointer=e.pointerId;
      button.setPointerCapture(pointer);
      start();
    };
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
      if(e.pointerId===pointer){pointer=null;stop();}
    };
    button.onkeydown=e=>{
      if(['Space','Enter'].includes(e.code)){e.preventDefault();if(!e.repeat)start();}
    };
    button.onkeyup=e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();stop();}};
    button.onblur=stop;
    button.onclick=e=>{
      // Assistive devices can issue an activation without a pointer or a key.
      if(!e.detail&&!frame&&logic.vent(.25)){sound('wipe');save();draw();}
    };
  }
  watch(document,'visibilitychange',stop);watch(window,'blur',stop);

  function take(key){
    if(pending||finished)return false;
    if(inv?.at('main'))inv.stow();
    if(inv?.at('main')){note('Range ce que tu portes avant de prendre un outil.',true);return false;}
    if(logic.step()==='insert'){
      if(!fitted(h,'keys'))return false;
      selected='keys';
    }else{
      const result=logic.use('take',key);
      if(!result.ok){note(result.message,true);return false;}
      selected=key;save();
    }
    return true;
  }
  function fit(slot){
    if(!selected){note('Prends d’abord l’objet en bas de la platine.',true);return;}
    const dest=slot.dataset.slot,insert=logic.step()==='insert';
    if(insert?selected!=='keys':selected!==dest){note('Ce n’est pas le bon emplacement.',true);return;}
    const source=[...panel.querySelectorAll('[data-tool]')].find(button=>button.dataset.tool===selected);
    if(source){
      const part=source.querySelector('.hl-carry');
      const a=part.getBoundingClientRect(),b=slot.getBoundingClientRect();
      source.classList.add('hl-deliver');
      part.style.translate=b.x+b.width/2-a.x-a.width/2+'px '+(b.y+b.height/2-a.y-a.height/2)+'px';
    }
    settle(slot,insert?'insert':'place',dest);
  }
  function tool(button){
    const key=button.dataset.tool,part=button.querySelector('.hl-carry');
    const slots=[...panel.querySelectorAll('[data-slot]')];
    function near(e){
      return slots.find(slot=>{
        const r=slot.getBoundingClientRect();
        return e.clientX>=r.left-3&&e.clientX<=r.right+3&&e.clientY>=r.top-4&&e.clientY<=r.bottom+4;
      });
    }
    function reset(){
      part.style.translate='';
      for(const slot of slots)slot.classList.remove('hl-over');
    }
    let took=false;
    grip(button,{
      move(dx,dy,e){
        if(!took)took=take(key);
        if(!took)return;
        part.style.translate=dx+'px '+dy+'px';
        const target=near(e);
        for(const slot of slots)slot.classList.toggle('hl-over',slot===target);
      },
      finish(e){
        const target=near(e);reset();took=false;
        if(target&&selected===key)fit(target);
        else{draw();note('Garde l’objet en main et vise le bon emplacement.',true);}
      },
      cancel(){reset();took=false;}
    });
    button.onclick=()=>{if(take(key)){sound('click');draw();}};
  }
  function bay(key,stage){
    const placed=fitted(h,key),turn=stage==='turn'&&h.keyIn===key;
    const active=stage==='fit'&&!placed||stage==='insert'&&placed;
    const label=(placed?'Serrure ':'Œillet ')+toolLabel[key];
    const attrs=turn?'data-lock="turn" aria-label="Tourner la clé"':active?
      'data-slot="'+key+'" aria-label="'+label+'"':'disabled';
    const art=placed?padlock(key,true):'<i class="hl-eye"></i>';
    return '<button class="hl-bay" '+attrs+'>'+art+(turn?'<span class="hl-inserted">'+toolArt('keys')+'</span>':'')+'</button>';
  }
  function bridge(stage){
    if(stage==='keep')return '<button data-slot="keys" class="hl-belt">Ceinture<i></i></button>';
    if(stage==='tag')return '<button data-slot="tag" class="hl-hook" aria-label="Accrocher l’étiquette"><i></i></button>';
    if(fitted(h,'tag'))return '<button data-lock="untag" aria-label="Décrocher l’étiquette">'+tag()+'</button>';
    return '<span class="hl-brace">004</span>';
  }
  function tray(stage){
    const release=stage==='insert';
    const tools=stage==='fit'?locks.filter(k=>!fitted(h,k)):stage==='tag'?['tag']:stage==='keep'||release?['keys']:[];
    if(!tools.length)return '';
    const buttons=tools.map(key=>{
      const ready=release?fitted(h,key):canTakeTool(h,key);
      return '<button data-tool="'+key+'" aria-label="'+toolName(key)+'" aria-pressed="'+(selected===key)+'" '+(ready?'':'disabled')+'>'+
        '<span class="hl-carry">'+toolArt(key)+'</span><span class="hl-caption"></span></button>';
    }).join('');
    return '<div class="hl-kit"><b>'+(release?'Ceinture':'Trousse')+'<br>004</b>'+buttons+'</div>';
  }
  function draw(){
    if(finished)return;
    const stage=logic.step();
    panel.dataset.step=stage;
    const disabled=key=>stage===key?'':'disabled';
    const knob=(key,off,label)=>'<div class="hl-knob"><b>'+label+'</b><button data-lock="'+key+'" aria-label="Tourner · '+label+'" '+
      disabled(key)+' style="--notch:'+(off?-90:0)+'deg">'+rotor(key==='valve')+'</button></div>';
    panel.innerHTML='<header><b>A</b><strong>ÉNERGIES</strong><button data-lock="back">Retour</button></header>'+
      '<output role="status"></output><div class="hl-panel">'+
      '<div class="hl-rotors">'+knob('cut',h.separated,'Puissance')+knob('valve',h.valveClosed,'Air')+'</div>'+
      '<div class="hl-mounts">'+bay('power',stage)+bridge(stage)+bay('air',stage)+'</div>'+
      '<div class="hl-air">'+
        '<button data-lock="retain" '+disabled('retain')+' aria-pressed="'+!!h.restraint+'"><b>Retenue</b><span><i></i></span></button>'+
        '<button data-lock="gauge">'+gauge()+'<strong class="hl-reading"></strong></button>'+
        '<button data-lock="purge" '+disabled('purge')+'><b>Purge</b><i></i></button>'+
      '</div></div>'+tray(stage);
    read();
    control('back').onclick=back;
    control('gauge').onclick=()=>commit('gauge');
    if(stage==='cut'||stage==='valve')dial(stage);
    if(stage==='retain')retain();
    if(stage==='purge')purge();
    if(stage==='untag'||stage==='turn'){
      const node=control(stage);
      node.onclick=()=>settle(node,stage);
    }
    for(const slot of panel.querySelectorAll('[data-slot]'))slot.onclick=()=>fit(slot);
    for(const button of panel.querySelectorAll('[data-tool]')){
      const key=button.dataset.tool;
      button.querySelector('.hl-caption').textContent=button.disabled?
        kitItem(h,key)?.place||'Absent':selected===key?'En main':toolLabel[key];
      tool(button);
    }
    const active=control(stage)||[...panel.querySelectorAll('[data-slot]')].find(el=>el.dataset.slot===selected)||one('[data-tool]:enabled');
    if(active)active.classList.add('hl-active');
    const target=stage==='fit'&&locks.includes(selected)&&!fitted(h,selected);
    note(target?'Vise l’œillet '+toolLabel[selected]+'.':instructions[stage]);
    if(stage==='fit'&&!h.separated&&!h.valveClosed)note('Les poignées ouvertes masquent les œillets. Reviens à la platine.');
    if(stage==='fit'&&fitted(h,'air')&&!h.separated)note('Cadenas air posé. L’œillet orange est encore masqué.');
    if(stage==='fit'&&fitted(h,'power')&&!h.valveClosed)note('Cadenas électrique posé. L’œillet bleu est encore masqué.');
    if(stage==='blocked'&&s.line.hands?.length)note('Pose ta charge avant de travailler.',true);
    if(active)active.focus({preventScroll:true});
  }
  function back(){
    if(cancelGrip(panel))return;
    destroy();close();
  }
  function destroy(){
    finished=true;
    clearTimeout(pending);stop();abort.abort();
  }
  draw();
  return {back,close:back,destroy};
}
