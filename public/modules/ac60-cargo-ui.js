import {atelierIcon,itemIcon} from './ac60-icons.js';
import {condition} from './ac60-cargo.js';

const styles=`
.v2 .v2-world>.v2-panel:has(.cargo){inset:0;margin:auto;box-sizing:border-box;max-height:calc(100% - 14px);width:min(810px,96%);height:fit-content;background:#132638fa;color:#f8eed5;transition:none;animation:none;translate:none;transform:none}
.cargo{display:grid;gap:10px;padding:12px;overflow:auto;overscroll-behavior:contain;font:500 14px/1.35 system-ui;color:#f9f2de;user-select:none;background:#132638}
.cargo p,.cargo h3{margin:0}
.cargo h3{font:800 12px system-ui;letter-spacing:.11em;text-transform:uppercase;color:#b1cccf}
.cargo section{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px}
.cargo header,.cargo footer,.cargo aside{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.cargo header{justify-content:space-between}
.cargo aside{color:#b1cccf}
.cargo footer{border-top:1px solid #3b586b;padding-top:10px}
.cargo footer b{margin-right:auto}
.cargo .cargo-cell,.cargo footer button,.cargo header button,.cargo select{min-width:0;color:inherit;font:650 13px/1.2 system-ui;background:#244154;border:1px solid #547182;border-radius:6px;min-height:40px;padding:7px;touch-action:manipulation}
.cargo .cargo-cell{display:grid;gap:3px;justify-items:center;align-content:center;min-height:75px;padding:6px 2px;position:relative;font-size:12px;cursor:grab}
.cargo .cargo-cell span{max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.cargo:where(:not(.pockets)) .cargo-cell[draggable=false]{border-style:dashed;background:#162e40;color:#95afb9;cursor:pointer}
.cargo .cargo-cell[aria-pressed=true],.cargo footer .take{background:#ffbf4a;color:#142536;border-color:#ffe6ad}
.cargo button:hover,.cargo button.over{outline:2px solid #ffd06e}
.cargo svg{width:24px;height:24px}
.cargo kbd{position:absolute;left:5px;top:3px;font:800 11px system-ui}
.cargo small{font-size:11px;font-weight:650}
.cargo [data-away=true]{color:#a6bbc9;background:#152f41}
.cargo [data-worn=true]{box-shadow:inset 0 -3px #79dbc1}
@media(max-width:670px){.cargo section{grid-template-columns:repeat(4,minmax(0,1fr))}.cargo{font-size:12px;padding:7px;gap:7px}.cargo .cargo-cell{min-height:60px;font-size:11px}.cargo svg{width:20px;height:20px}}
`;
const icon=kind=>atelierIcon(({notes:'book',tablet:'panels',empty:'plus',part:'circuit',brick:'cube',restraint:'clamp',gear:'cube'})[kind]||kind);
const labels={ok:'Vérifiée',hs:'HS',neuf:'Neuve',inconnu:'À contrôler'};

export function mountCargo(host,inv,{change=()=>{},close=()=>{},state,openKit,openParcel,freeHand}={}){
  const element=(parent,tag,text)=>{
    const el=document.createElement(tag);parent.append(el);
    if(text!==undefined)el.textContent=text;
    return el;
  };
  host.replaceChildren();
  const panel=element(host,'div');
  panel.className=state?'cargo pockets':'cargo';
  if(state&&!document.getElementById('pockets-css')){
    const link=document.createElement('link');
    link.rel='stylesheet';link.id='pockets-css';
    link.href=new URL('./ac60-pockets.css',import.meta.url).href;
    document.head.append(link);
  }
  const load=state?.line.hands?.length||0;
  const drawing=kind=>state?itemIcon(kind):icon(kind);
  let selected=null,count=Infinity,dragging=null;
  function refresh(msg='Choisis un objet, puis sa destination. Tu peux aussi le faire glisser.'){
    const previous=panel.scrollTop;
    const focus=document.activeElement?.dataset;
    panel.replaceChildren();
    element(panel,'style',styles);
    if(!host.matches('.v2-panelbody')){
      const header=element(panel,'header');
      element(header,'b',state?'Mes poches':'Inventaire');
      if(load)element(header,'small','En mains · '+load+'/2');
      if(state?.safety?.loan&&openKit){
        const kit=element(header,'button','Ouvrir la trousse 004');
        kit.dataset.openKit='';kit.onclick=openKit;
      }
      element(header,'button','Fermer').onclick=close;
    }
    const status=element(panel,'p',msg);
    status.setAttribute('role','status');
    function select(source){
      selected=source;count=Infinity;refresh(source?'Choisis une poche ou un raccourci.':undefined);
    }
    function send(source,dest){
      if(!source?.id)return select(dest.id?dest:null);
      if(source.slot===dest.slot&&source.cell===dest.cell)return select(null);
      const n=selected?.id===source.id?count:Infinity;
      if(dest.slot){
        if(!inv.assign(dest.slot,source.id))return;
      }else if(!inv.arrange(source.id,dest.cell,n)){
        status.textContent=source.slot?'Seuls les objets sur toi entrent dans tes poches.':'Choisis une case vide ou une pile de même référence et de même état.';
        return;
      }
      selected=null;count=Infinity;change();refresh('Rangement enregistré.');
    }
    function cell(row,entry,title,kind,detail=''){
      const b=element(row,'button');
      b.type='button';b.className='cargo-cell';b.draggable=!!entry.id&&!state;
      b.dataset.cargo=entry.id;
      b.setAttribute('aria-pressed',String(!!selected&&selected.slot===entry.slot&&selected.cell===entry.cell));
      b.innerHTML=drawing(kind);
      if(entry.slot){b.dataset.quick=entry.slot;element(b,'kbd',entry.slot);}
      else b.dataset.pouch=entry.cell;
      element(b,'span',title);
      if(detail)element(b,'small',detail);
      b.title=[title,detail].filter(Boolean).join(' · ');
      if(state)b.setAttribute('aria-label',(entry.slot?'Raccourci '+entry.slot:'Poche '+(entry.cell+1))+' · '+(b.title||'Libre'));
      b.onclick=()=>send(selected,entry);
      if(state){
        if(entry.id)bindDrag(b,entry);
        return b;
      }
      b.ondragstart=e=>{dragging=entry;e.dataTransfer.setData('text/plain',entry.id);e.dataTransfer.effectAllowed='move';};
      b.ondragover=e=>{if(dragging){e.preventDefault();b.classList.add('over');}};
      b.ondragleave=()=>b.classList.remove('over');
      b.ondragend=()=>{dragging=null;};
      b.ondrop=e=>{e.preventDefault();b.classList.remove('over');if(dragging)send(dragging,entry);dragging=null;};
      return b;
    }
    // Le même mouvement du pointeur fonctionne au doigt et à la souris.
    // La sélection au clic ou au clavier reste possible sans glisser.
    function bindDrag(b,entry){
      b.onpointerdown=e=>{
        if(e.button!==0||!e.isPrimary)return;
        const x=e.clientX,y=e.clientY;
        let ghost,target;
        b.setPointerCapture(e.pointerId);
        b.onpointermove=event=>{
          if(!ghost&&Math.hypot(event.clientX-x,event.clientY-y)<7)return;
          if(!ghost){
            ghost=element(panel,'div');
            ghost.className='pocket-ghost';
            ghost.append(b.querySelector('svg').cloneNode(true));
          }
          ghost.style.left=event.clientX+'px';ghost.style.top=event.clientY+'px';
          const box=panel.getBoundingClientRect();
          if(event.clientY<box.top+48)panel.scrollTop-=15;
          if(event.clientY>box.bottom-64)panel.scrollTop+=15;
          target?.classList.remove('over');
          target=document.elementFromPoint(event.clientX,event.clientY)?.closest('.cargo-cell');
          target?.classList.add('over');
        };
        b.onpointerup=b.onpointercancel=b.onlostpointercapture=event=>{
          b.onpointermove=b.onpointerup=b.onpointercancel=b.onlostpointercapture=null;
          if(!ghost)return;
          ghost.remove();
          target?.classList.remove('over');
          // Une dépose suivie d'un click synthétique ne resélectionne pas l'objet.
          const click=b.onclick;
          b.onclick=null;setTimeout(()=>{b.onclick=click;},0);
          if(event.type!=='pointerup'||!target||!panel.contains(target)||target===b)return;
          const {cargo:id,quick,pouch}=target.dataset;
          send(entry,quick?{id,slot:Number(quick)}:{id,cell:Number(pouch)});
        };
      };
    }
    element(panel,'h3',state?'Ceinture · 8 raccourcis':'Accès rapide');
    const strip=element(panel,'section');
    for(let i=1;i<=8;i++){
      const q=inv.quick(i);
      const b=cell(strip,{id:q.id,slot:i},state&&!q.id?'':q.label.split(' · ')[0],q.kind,q.id&&!q.available?'Ailleurs':q.detail);
      b.title=q.label;b.dataset.away=!q.available;b.dataset.worn=q.active;
    }
    element(panel,'h3',state?'Objets sur toi':'Sur toi');
    const grid=element(panel,'section'),carried=inv.kit.items.filter(inv.carried);
    for(const o of carried)if(!Number.isInteger(o.pouch))inv.tidy(o);
    const last=Math.max(-1,...carried.map(o=>o.pouch));
    const cells=Math.max(8,last+1+(state&&inv.freeCell()<=last?0:1));
    for(let i=0;i<cells;i++){
      const bundle=carried.filter(o=>o.pouch===i),held=bundle.find(o=>o.place==='main');
      const o=bundle.find(p=>p.id===selected?.id)||held||bundle[0];
      const detail=held?'En main':o?.kind==='part'?labels[condition(o)]:o?.kind==='lock'?o.id:
        state&&o?.used?'Utilisé':'';
      const b=cell(grid,{id:o?.id||'',cell:i},o?.ref||(state?'':'Libre'),o?.kind||'empty',detail);
      if(bundle.length>1)element(b,'kbd','×'+bundle.length);
      else if(state&&Number.isInteger(o?.count))element(b,'kbd','×'+o.count);
      b.dataset.worn=!!held;
    }
    const id=selected?.id,o=id&&inv.object(id),stack=o?inv.stack(id):[];
    if(o){
      const meta=element(panel,'aside');
      if(state){
        const art=element(meta,'div');
        art.innerHTML=drawing(o.kind);
        const copy=element(meta,'div');
        element(copy,'strong',o.ref);
        const worn=inv.kit.slots.indexOf(o.id)+1;
        element(copy,'small',[o.place==='main'?'En main':inv.carried(o)?'En poche':'Ailleurs',
          worn?'Raccourci '+worn:'',o.kind==='part'?labels[condition(o)]:o.used?'Utilisé':'',
          Number.isInteger(o.count)?o.count+' restantes':'',o.lastCheck].filter(Boolean).join(' · '));
      }else element(meta,'span',[o.id,o.from,o.lastCheck].filter(Boolean).join(' · '));
      if(stack.length>1){
        const units=element(meta,'select');units.ariaLabel='Exemplaire';
        for(const p of stack)units.append(new Option(p.id,p.id));
        units.value=o.id;units.onchange=()=>{selected.id=units.value;refresh('Exemplaire sélectionné.');};
        const amount=element(meta,'select');amount.ariaLabel='Quantité à déplacer';
        amount.append(new Option('Toute la pile','Infinity'));
        for(let i=1;i<stack.length;i++)amount.append(new Option(i+' sur '+stack.length,String(i)));
        amount.value=String(count);amount.onchange=()=>{count=Number(amount.value);};
      }
    }
    if(state?.safety?.loan){
      const kit=element(panel,'details');
      element(kit,'summary','Trousse de prêt · Hors des poches');
      for(const tool of state.safety.kit){
        const row=element(kit,'div');
        row.innerHTML=itemIcon(tool.kind);
        element(row,'span',tool.ref);
        element(row,'small',tool.place);
      }
    }
    const actions=element(panel,'footer');
    element(actions,'b',state?(load?'Pose les palettes avant de t’équiper.':selected?.id==='hand'?'Main libre':''):
      selected?.slot?inv.quick(selected.slot).label:o?.ref||'');
    const action=(label,fn)=>{const b=element(actions,'button',label);b.type='button';b.onclick=fn;return b;};
    if(selected){
      if(openParcel&&['order','parcel'].includes(o?.kind)&&inv.carried(o)&&!load){
        action('Ouvrir le carton',()=>openParcel(o)).className='take';
      }
      action('Annuler',()=>select(null));
      if(selected.slot)action('Délier',()=>{inv.assign(selected.slot,'');change();select(null);});
      if(stack.length>1)action('Séparer',()=>{
        inv.arrange(id,inv.freeCell(),count===Infinity?Math.floor(stack.length/2):count);
        change();select(null);
      });
      if(!load&&(selected.slot?inv.quick(selected.slot).available:inv.carried(o))){
        action('Équiper',()=>{freeHand?.();if(selected.slot?inv.equipSlot(selected.slot):inv.equip(id)){change();close();}}).className='take';
      }
    }
    if(!load)action('Mains libres',()=>{freeHand?.();inv.stow();change();close();});
    panel.scrollTop=previous;
    if(state){
      const selector=focus?.quick?'[data-quick="'+focus.quick+'"]':
        focus?.pouch?'[data-pouch="'+focus.pouch+'"]':'header button';
      panel.querySelector(selector)?.focus({preventScroll:true});
    }
  }
  refresh();
  return ()=>panel.remove();
}
