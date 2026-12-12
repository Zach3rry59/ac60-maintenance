import {opening,impact,period,filmTitles} from './hs-intro.js';
import {acquirePhone,hasPhone} from './hs-personal.js';
import {raining,protectedBed} from './hs-shelter-state.js';

const clamp=x=>Math.max(0,Math.min(1,x));
function ease(x){x=clamp(x);return x*x*(3-2*x);}
export function blink(t){
  return .34*(ease((t-.97)/.63)-ease((t-1.6)/.33))+ease((t-2.14)/.8)
    -ease((t-3.62)/.12)+ease((t-3.93)/.45);
}

// The two waits are outside the timeline. Holding a key cannot advance either one.
export function createDawn({root,s,inv,opt,audio,speak,save,notify,active}){
  const button=root.querySelector('.les-skip'),cover=root.querySelector('.les-cover'),paper=cover.firstElementChild;
  const eyes=document.createElement('div'),cue=document.createElement('button'),aim=document.createElement('span');
  eyes.className='les-eyes';
  cue.className='les-dawn-use';aim.className='les-dawn-dot';root.append(eyes,cue,aim);
  const resumed=hasPhone(s),intro=s.scene==='intro';
  const start=resumed?9.8:opt.reduced?0:opening;
  const film=intro?filmTitles(root,s,opt,speak,start):null;
  const d={stage:intro?'intro':s.scene==='recap'?'night':'idle',t:intro?start:0,busy:intro,dx:0,dy:0};
  let drag=null,recap,buzz=0,wind=0;
  const lookOK=()=>Math.abs(d.dx)<.133&&Math.abs(d.dy)<.126;
  function eyelids(k){
    eyes.hidden=k>=1;
    const opening=clamp(k);
    eyes.style.background=opening<=.005?'#020305':
      'radial-gradient(ellipse '+(38+60*opening)+'% '+(89*opening)+'% at center,transparent 79%,#020305 100%)';
  }
  eyelids(intro&&!resumed||s.scene==='recap'?0:1);
  cue.hidden=aim.hidden=true;
  button.hidden=!intro;button.textContent='Passer l’intro · Échap';
  function refresh(){
    const phone=d.stage==='phone',poster=d.stage==='poster';
    aim.hidden=!phone;
    cue.hidden=!phone&&!poster;
    if(cue.hidden)return;
    const valid=poster||lookOK();
    cue.dataset.aim=poster?'poster':'phone';
    cue.disabled=!valid;
    aim.classList.toggle('ready',valid);
    cue.textContent=valid?opt.interact.replace(/^Key/,'')+' · '+(poster?'Décoller l’affiche':'Prendre mon téléphone'):'Vise le téléphone';
  }
  function finish(){
    if(s.scene!=='intro')return;
    if(!hasPhone(s))acquirePhone(s,inv);
    const poster=inv.object('poster');
    if(poster.place==='wind'){
      inv.hold(poster);
      if(!inv.kit.slots[3])inv.assign(4,'poster');
    }
    button.hidden=cover.hidden=true;eyelids(1);film.remove();
    d.stage='idle';d.busy=false;s.scene='walk';refresh();
    audio.update(false,false,false,{rain:raining(s)});
    audio.sound('paper');
    if(!s.facts.joFlyer){
      s.facts.joFlyer=true;
      speak('jo','Ah, nickel. Ça fait deux mois qu’on essaie de toucher les gens du quartier.');
    }
    active();save();notify('G pour trouver ton chemin · '+opt.phone.replace(/^Key/,'')+' pour le téléphone.');
  }
  function use(){
    if(d.stage==='phone'&&lookOK()){
      if(!acquirePhone(s,inv)&&!hasPhone(s))return;
      d.stage='intro';d.dx=d.dy=0;audio.sound('phone');save();
    }else if(d.stage==='poster'){
      d.stage='peel';audio.sound('paper');
    }
    refresh();
  }
  button.onclick=finish;cue.onclick=use;
  const view=root.querySelector('.les-view');
  view.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag||!['phone','poster'].includes(d.stage))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:d.dx,b:d.dy,stage:d.stage};
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id||d.stage!=='phone'||opt.reduced)return;
    const scale=1.25/view.clientHeight;
    d.dx=Math.max(-.24,Math.min(.24,drag.a+(e.clientX-drag.x)*scale));
    d.dy=Math.max(-.21,Math.min(.21,drag.b-(e.clientY-drag.y)*scale));
    refresh();
  });
  view.addEventListener('pointerup',e=>{
    if(e.pointerId!==drag?.id)return;
    const p=drag;drag=null;
    if(p.stage!==d.stage||Math.hypot(e.clientX-p.x,e.clientY-p.y)>8)return;
    if(d.stage==='poster')return use();
    const rect=view.getBoundingClientRect();
    const x=(e.clientX-rect.left-rect.width*.5)/rect.height,y=(e.clientY-rect.top)/rect.height-.5;
    if(Math.abs(x+.43*d.dx)<.13&&Math.abs(y-.7*d.dy)<.135){d.dx=d.dy=0;use();}
  });
  view.addEventListener('lostpointercapture',()=>{drag=null;});
  function frame(dt){
    if(!d.busy)return;
    if(d.stage==='bed'){
      d.t+=dt;eyelids(1-ease(d.t/(opt.reduced?.45:1.28)));
      if(!eyes.hidden&&d.t>=(opt.reduced?.45:1.28)){d.stage='night';d.busy=false;recap();}
      return;
    }
    if(d.stage==='morning'){
      d.t+=dt;eyelids(ease(d.t/(opt.reduced?.36:.99)));
      if(d.t>=(opt.reduced?.5:2.9)){d.stage='idle';d.busy=false;active();}
      return;
    }
    const last=d.t;
    if(d.stage==='intro'){
      const limit=hasPhone(s)?17.2:6.25;
      d.t=Math.min(limit,d.t+dt);
      if(d.t===limit){d.stage=hasPhone(s)?'poster':'phone';refresh();}
    }else if(d.stage==='peel')d.t+=dt;
    const t=d.t;
    if(t>=18.85)return finish();
    film.update(last,t);
    for(const [at,key] of [[opening+.12,'truck'],[opening+2.7,'gust'],
      [impact-2*period,'tin'],[impact-period,'tin'],[impact,'tin'],[impact+period,'tin'],
      [3.71,'drip'],[4.8,'phone'],[7.73,'wipe'],[9.29,'paper'],
      [10.49,'step'],[11.15,'step'],[12.17,'click'],[12.68,'click'],[13.42,'gust'],[14.18,'paper'],
      [14.93,'step'],[15.33,'step'],[15.79,'paper'],[16.15,'step'],[18.34,'burp']]){
      if(last<at&&t>=at)audio.sound(key);
    }
    if(d.stage==='phone'&&(buzz+=dt)>2.24){buzz=0;audio.sound('phone');}
    eyelids(opt.reduced?ease((t-.92)/1.2):t<0?1:blink(t));
    const k=ease((t-14.14)/1.6),peel=ease((t-17.2)/1.1);
    cover.hidden=!k||peel===1;
    if(!cover.hidden){
      const size=opt.reduced?1:.4+k*k*.6;
      const sway=opt.reduced?0:Math.sin(k*Math.PI);
      const x=opt.reduced?0:-27*(1-k)+21*sway+peel*37;
      const y=opt.reduced?0:-15*(1-k)-12*sway+peel*78;
      const turn=opt.reduced?-3:-16*(1-k)+44*sway-4+peel*29;
      cover.style.opacity=String((opt.reduced?k:1)*(1-peel*peel));
      paper.style.transform='translate('+x+'%, '+y+'%) scale('+size+') rotate('+turn+'deg)';
      wind+=dt;
      paper.style.setProperty('--fold',(opt.reduced?12:9+4*Math.sin(wind*4.21)+k*5)+'%');
    }
    audio.update(false,t>=0&&t<9.5,false,{muffled:k>.9&&peel<.46,rain:raining(s)});
  }
  return {state:d,get busy(){return d.busy;},get verb(){return cue.hidden?'':cue.textContent;},frame,use,skip:finish,
    sleep(show){
      if(d.busy||s.scene!=='recap')return;
      d.t=0;d.stage='bed';d.busy=true;recap=show;active();
      audio.sound(protectedBed(s)?'paper':'drip');
      audio.update(false,true,false,{rain:raining(s)});
    },
    morning(){d.stage='morning';d.t=0;d.busy=true;eyelids(0);}
  };
}
