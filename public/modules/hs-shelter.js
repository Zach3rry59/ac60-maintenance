import {fpsProjection} from './ac60-fps-renderer.js';
import {workbenchPose} from './hs-street-dawn.js';
import {prepareShelter,runoff,lay,adjust,collecting,capacity,supports,raining,tickShelter} from './hs-shelter-state.js';

const spots={cover:'Dessus du lit',floor:'Sol',wall:'Paroi',roof:'Bâche',drip:'Seau'};
const names={board:'Déplier le carton',tarp:'Tendre la bâche',bucket:'Poser le seau'};
const anchors={cover:1.415,floor:.143,wall:.793,roof:1.723,drip:.46};
const verb={rotate:'Tourner',staple:'Agrafer · 8 mm',release:'Reprendre',empty:'Vider'};
const slots=['cover','wall','floor'];
const pos=(spot,shift)=>[-1.8+.51*shift,anchors[spot],6.35];

// Handles are projected from the same camera as the shelter. No second scene
// or copy of the inventory is created while the player edits the roof.
export function openShelter(host,{s,inv,save,sound,close}){
  const h=prepareShelter(s,inv),pieces=h.pieces;
  let dragging=null,lastWidth=0,lastHeight=0,elapsed=0;
  host.innerHTML='<header><b>0 bis</b><output></output><button data-back>Retour</button></header>'+
    '<div class="hs-grips"></div><footer><p></p><nav></nav></footer>';
  const get=sel=>host.querySelector(sel);
  const target=get('.hs-grips'),tools=get('nav'),hint=get('p'),wet=get('output');
  const current=()=>Object.values(pieces).find(piece=>piece.id===h.edit);
  function wetness(){
    const where=runoff(h),taking=collecting(h);
    const msg=!raining(s)?'Temps sec':where==='away'?'L’eau tombe dehors':taking?'Ploc !':
      where==='pillow'?'L’eau tombe sur l’oreiller':'La couette prend l’eau';
    wet.textContent=msg+(!pieces.drip?'':h.water>=capacity?' · Seau plein':' · Seau '+Math.round((h.water||0)/capacity*100)+' %');
  }
  function button(parent,label,action,key,title=label){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.gesture=key;
    b.setAttribute('aria-label',title);b.title=title;b.onclick=action;parent.append(b);return b;
  }
  function project(p){
    return fpsProjection(workbenchPose(lastWidth,lastHeight),lastWidth,lastHeight).project(p);
  }
  function handle(text,key,p,action,title){
    const b=button(target,text,action,key,title);
    const {x,y}=project(p);
    b.style.left=x+'px';b.style.top=y+'px';
    return b;
  }
  function render(note){
    wetness();lastWidth=host.clientWidth;lastHeight=host.clientHeight;
    target.replaceChildren();tools.replaceChildren();
    const piece=current(),o=piece&&inv.object(piece.id),spot=o?.place;
    const available=inv.kit.items.filter(o=>supports[o.kind]&&inv.carried(o));
    if(!piece){
      for(const [key,other] of Object.entries(pieces)){
        const anchor=pos(key,other.shift);
        if(key==='roof')anchor[1]+=.14;
        if(key==='drip')anchor[0]+=.796*(!other.shift?1:-other.shift);
        handle(spots[key],key,anchor,()=>{h.edit=other.id;save();render();});
      }
      hint.textContent=note||(available.length?'Choisis un matériau.':Object.keys(pieces).length?'Touche une pièce pour la déplacer.':
        'Carton gratuit au quai après la livraison. Le seau est au magasin de Bernard.');
      for(const kind of Object.keys(names)){
        const item=available.find(o=>o.kind===kind&&o.place==='main')||available.find(o=>o.kind===kind);
        if(!item)continue;
        const label=item.number&&!item.used?'Déplier · fin du retour complet':names[kind];
        button(tools,label,()=>{
          const spot=supports[kind].find(k=>!pieces[k]);
          if(!spot)return render('Défais une pièce avant de la remplacer.');
          if(!lay(s,inv,item.id,spot))return render(kind==='bucket'?'Vide le seau de ses emballages.':'Matériau absent.');
          sound('paper');save();render();
        },kind);
      }
      return;
    }
    const movable=!piece.pins,bucket=spot==='drip';
    const misplaced=(spot==='cover'||spot==='roof')&&(piece.turn||piece.shift);
    hint.textContent=note||(bucket?'Glisse le seau sous les gouttes.':
      piece.pins===3?(misplaced?'Détache les coins et '+(piece.turn?'tourne la pièce.':'recentre la pièce.'):
      piece.seam?'Pli renforcé.':'Détache les deux coins pour déplacer la pièce.'):
      movable?'Glisse la pièce puis cale les deux coins.':'Fixe l’autre coin.');
    const compact=piece.shift&&lastWidth<580;
    const grip=handle(compact?'✥':(movable?'✥ ':'')+spots[spot],'grip',pos(spot,piece.shift),()=>{},'Déplacer · '+spots[spot]);
    grip.className=movable?'movable':'fixed';
    if(movable&&o.kind==='board'){
      for(const key of slots){
        if(pieces[key])continue;
        handle(spots[key],key,pos(key,0),()=>move(key,0)).className='landing';
      }
    }
    if(!bucket)for(const side of [-1,1]){
      const key=side<0?'first':'second',fixed=piece.pins&(side<0?1:2);
      const label=(fixed?'Défaire':'Fixer')+' le coin '+(side<0?'gauche':'droit');
      handle(fixed?'✓':'+',key,[-1.8+side*1.11,anchors[spot],6.35],()=>act(key),label).className=fixed?'fastened':'pin';
    }
    if(!bucket&&movable)button(tools,verb.rotate,()=>act('rotate'),'rotate');
    if(bucket&&h.water)button(tools,verb.empty,()=>act('empty'),'empty');
    if(o.kind==='board'&&piece.pins===3&&!piece.seam)button(tools,verb.staple,()=>act('staple'),'staple');
    button(tools,verb.release,()=>act('release'),'release');
    button(tools,'Terminer',()=>{delete h.edit;save();render();},'finish');
  }
  function move(spot,shift){
    const currentItem=inv.object(h.edit),piece=current();
    if(!piece||piece.pins||spot===currentItem.place&&shift===piece.shift)return;
    if(!lay(s,inv,h.edit,spot,shift))return;
    save();render();
  }
  function act(key){
    if(!adjust(s,inv,h.edit,key))return render(key==='staple'?'Apporte des agrafes de 8 mm.':'Coin déjà pris.');
    sound(key==='empty'?'wash':key==='rotate'||key==='release'?'paper':'click');
    save();render();
  }
  host.addEventListener('pointerdown',e=>{
    if(e.button!==0||dragging||e.target.dataset.gesture!=='grip'||current()?.pins)return;
    e.preventDefault();host.setPointerCapture(e.pointerId);
    dragging={id:e.pointerId,item:inv.object(h.edit)};
  });
  host.addEventListener('pointermove',e=>{
    if(dragging?.id!==e.pointerId)return;
    const rect=host.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
    const available=supports[dragging.item.kind].filter(spot=>!pieces[spot]||pieces[spot].id===h.edit);
    const distance=slot=>Math.abs(project(pos(slot,0)).y-y);
    const spot=available.sort((a,b)=>distance(a)-distance(b))[0];
    const center=project(pos(spot,0)).x,step=project(pos(spot,1)).x-center;
    move(spot,Math.max(-1,Math.min(1,Math.round((x-center)/step))));
  });
  host.addEventListener('lostpointercapture',()=>{dragging=null;});
  host.addEventListener('wheel',e=>{
    if(current()?.pins===0&&inv.object(h.edit).kind!=='bucket'){e.preventDefault();act('rotate');}
  },{passive:false});
  function key(e){
    if(!current()||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyR'].includes(e.code))return false;
    e.preventDefault();e.stopImmediatePropagation();
    if(e.repeat)return true;
    const item=inv.object(h.edit),piece=current();
    if(e.code==='KeyR'){if(item.kind!=='bucket'&&!piece.pins)act('rotate');return true;}
    const i=slots.indexOf(item.place);
    const spot=i<0?item.place:slots[i+Number(e.code==='ArrowDown')-Number(e.code==='ArrowUp')];
    if(spot)move(spot,Math.max(-1,Math.min(1,piece.shift+Number(e.code==='ArrowLeft')-Number(e.code==='ArrowRight'))));
    return true;
  }
  const done=()=>{save();close();};
  get('[data-back]').onclick=done;render();
  return {key,back:done,tick(dt){
    const before=h.water;
    tickShelter(s,dt,sound,{x:-1.8,z:6.25});
    elapsed+=dt;
    if(elapsed>1.3){save();elapsed=0;}
    if(host.clientWidth!==lastWidth||host.clientHeight!==lastHeight||(!before&&h.water))render();
    else if(before!==h.water)wetness();
  }};
}
