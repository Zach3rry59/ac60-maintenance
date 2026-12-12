import {atelierIcon,itemIcon} from './ac60-icons.js';
import {assignBelt,beltItem,beltName,miniature,prepareBelt,takeTool,toolKey,useBelt} from './hs-belt.js';
import {canTakeTool,heldTool,kitItem} from './hs-toolkit.js';
import {contents,isParcel} from './hs-parcel-state.js';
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
  const h=state?.safety;
  if(state)prepareBelt(state,inv);
  const quick=i=>state?beltItem(state,inv,i):inv.quick(i);
  const assign=(i,id)=>state?assignBelt(state,inv,i,id):inv.assign(i,id);
  const tip='Glisse un objet sur une touche ou sélectionne-le puis clique sur sa destination.';
  let selected=null,count=Infinity,dragging=null;
  function refresh(msg=tip){
    const previous=panel.scrollTop;
    const offsets=Array.from(panel.querySelectorAll('.pocket-storage section'),e=>e.scrollTop);
    const open=panel.querySelector('details')?.open;
    const focus=document.activeElement?.dataset;
    panel.replaceChildren();
    element(panel,'style',styles);
    if(!host.matches('.v2-panelbody')){
      const header=element(panel,'header');
      element(header,'b','Inventaire');
      if(state){
        const outfit=element(header,'div');outfit.className='pocket-outfit';
        for(const o of inv.kit.items.filter(o=>o.place==='tenue')){
          const tag=element(outfit,'span');
          tag.innerHTML=itemIcon(o.kind);
          tag.append(o.kind==='phone'?'Téléphone':'Badge 004');
          tag.title=o.ref+' · Sur la tenue';
        }
      }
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
      selected=source;count=Infinity;
      const hint=source?.tool?'Équipe l’outil ou appuie sur une touche de 1 à 8 pour lui attribuer un raccourci.':
        state?'Équipe cet objet, déplace-le ou appuie sur une touche de 1 à 8.':'Choisis une poche ou un raccourci.';
      refresh(source?hint:undefined);
    }
    function send(source,dest){
      if(!source?.id)return select(dest.id?dest:null);
      if(source.slot===dest.slot&&source.cell===dest.cell)return select(null);
      const n=selected?.id===source.id?count:Infinity;
      if(dest.slot){
        if(!assign(dest.slot,source.id))return;
      }else if(dest.tool){
        return select(dest);
      }else if(!inv.arrange(source.id,dest.cell,n)){
        status.textContent=source.tool?'Les outils prêtés restent dans la trousse. Choisis une touche de la ceinture.':source.slot?'Seuls les objets sur toi entrent dans tes poches.':'Choisis une case vide ou une pile de même référence et de même état.';
        return;
      }
      selected=null;count=Infinity;change();refresh('Rangement enregistré.');
    }
    if(state)panel.onkeydown=e=>{
      if(!selected||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select'))return;
      const match=e.code.match(/^(?:Digit|Numpad)([1-8])$/);
      if(!match)return;
      e.preventDefault();
      const slot=Number(match[1]);
      send(selected,{slot,id:quick(slot).id});
    };
    function cell(row,entry,title,kind,detail=''){
      const b=element(row,'button');
      b.type='button';b.className='cargo-cell';b.draggable=!!entry.id&&!state;
      if(entry.tool)b.dataset.tool=entry.tool;
      else b.dataset.cargo=entry.id;
      b.setAttribute('aria-pressed',String(!!selected&&selected.tool===entry.tool&&selected.slot===entry.slot&&selected.cell===entry.cell));
      if(state)b.append(miniature(kind,entry.id));
      else b.innerHTML=icon(kind);
      if(entry.slot){b.dataset.quick=entry.slot;element(b,'kbd',entry.slot);}
      else if(!entry.tool)b.dataset.pouch=entry.cell;
      element(b,'span',title);
      if(detail)element(b,'small',detail);
      b.title=[title,detail].filter(Boolean).join(' · ');
      if(state)b.setAttribute('aria-label',(entry.tool?'Trousse':entry.slot?'Raccourci '+entry.slot:'Poche '+(entry.cell+1))+' · '+(b.title||'Libre'));
      b.onclick=()=>entry.tool?select(entry.tool===selected?.tool?null:entry):send(selected,entry);
      if(state){
        if(entry.id)bindDrag(b,{...entry,kind});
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
            ghost.append(miniature(entry.kind,entry.id));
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
          if(event.type!=='pointerup'||!target||!panel.contains(target)||target===b||target.dataset.tool)return;
          const {cargo:id,quick,pouch}=target.dataset;
          send(entry,quick?{id,slot:Number(quick)}:{id,cell:Number(pouch)});
        };
      };
    }
    element(panel,'h3',state?'Ceinture  /  1 – 8':'Accès rapide');
    const strip=element(panel,'section');
    for(let i=1;i<=8;i++){
      const q=quick(i);
      const b=cell(strip,{id:q.id,slot:i},state?beltName(q):q.label.split(' · ')[0],q.kind,q.id&&!q.available?'Ailleurs':q.detail);
      b.title=q.label;b.dataset.away=!q.available;b.dataset.worn=q.active;
    }
    const storage=state?element(panel,'div'):panel;
    if(state)storage.className='pocket-storage';
    const pouch=state?element(storage,'div'):panel;
    const carried=inv.kit.items.filter(inv.carried);
    element(pouch,'h3',state?'Mes poches  /  '+carried.length:'Sur toi');
    const grid=element(pouch,'section');
    for(const o of carried)if(!Number.isInteger(o.pouch))inv.tidy(o);
    const last=Math.max(-1,...carried.map(o=>o.pouch));
    const cells=Math.max(8,last+1+(state&&inv.freeCell()<=last?0:1));
    for(let i=0;i<cells;i++){
      const bundle=carried.filter(o=>o.pouch===i),held=bundle.find(o=>o.place==='main');
      const o=bundle.find(p=>p.id===selected?.id)||held||bundle[0];
      const detail=held?'En main':o?.kind==='part'?labels[condition(o)]:o?.kind==='lock'?o.id:
        state&&o?.used?'Utilisé':'';
      const b=cell(grid,{id:o?.id||'',cell:i},state&&o?beltName(o):o?.ref||(state?'':'Libre'),o?.kind||'empty',detail);
      if(bundle.length>1)element(b,'kbd','×'+bundle.length);
      else if(state&&Number.isInteger(o?.count))element(b,'kbd','×'+o.count);
      b.dataset.worn=!!held;
      if(state&&o){
        b.title=o.ref;
        const slot=inv.kit.slots.indexOf(o.id)+1;
        if(slot)element(b,'em',slot);
        if(isParcel(o))element(b,'kbd','×'+contents(inv,o).length);
      }
    }
    if(h?.loan){
      const kit=element(storage,'details');
      kit.open=open??h.kit.some(tool=>toolKey(tool.id));
      element(kit,'summary','Trousse de prêt  /  A-004');
      const shelf=element(kit,'section');
      for(const tool of h.kit){
        if(tool.kind==='case')continue;
        const key=toolKey(tool.id),worn=tool===heldTool(h);
        if(!key){element(shelf,'span',tool.ref);continue;}
        const usable=canTakeTool(h,key);
        const b=cell(shelf,{id:tool.id,tool:key},beltName(tool),tool.kind,
          worn?'En main':usable?'':tool.place);
        b.title=tool.ref+' · '+tool.place;
        b.dataset.worn=worn;b.dataset.away=!usable;
        const slot=inv.kit.slots.indexOf(tool.id)+1;
        if(slot)element(b,'em',slot);
      }
    }
    const id=selected?.id,key=toolKey(id),o=key?kitItem(h,key):id&&inv.object(id);
    const stack=o&&!key?inv.stack(id):[];
    const preview=o||(!selected&&state&&(heldTool(h)||inv.at('main')));
    if(state||o){
      const meta=element(panel,'aside');
      if(state){
        const worn=inv.kit.slots.indexOf(preview?.id||'hand')+1;
        meta.append(miniature(load&&!preview?'pallet':preview?.kind||'hand',preview?.id));
        const copy=element(meta,'div');
        element(copy,'strong',preview?.ref||(load?'Palettes en mains':'Mains libres'));
        const loan=toolKey(preview?.id);
        element(copy,'small',[preview?.place==='main'?'En main':loan?preview.place:preview?inv.carried(preview)?'En poche':'Ailleurs':'',
          loan?'Prêt A-004':'',worn&&(!load||preview)?'Raccourci '+worn:'',
          preview?.kind==='part'?labels[condition(preview)]:preview?.used?'Utilisé':'',
          isParcel(preview)?contents(inv,preview).map(p=>p.ref).join(', '):'',
          Number.isInteger(preview?.count)?preview.count+' restantes':'',preview?.lastCheck].filter(Boolean).join(' · '));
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
    const actions=element(panel,'footer');
    element(actions,'b',state?(load?'Pose les palettes avant de t’équiper.':''):
      selected?.slot?inv.quick(selected.slot).label:o?.ref||'');
    const action=(label,fn)=>{const b=element(actions,'button',label);b.type='button';b.onclick=fn;return b;};
    if(openParcel&&isParcel(preview)&&inv.carried(preview)&&!load){
      action('Ouvrir le carton',()=>openParcel(preview)).className='take';
    }
    if(selected){
      action('Annuler',()=>select(null));
      if(selected.slot)action('Délier',()=>{assign(selected.slot,'');change();select(null);});
      if(stack.length>1)action('Séparer',()=>{
        inv.arrange(id,inv.freeCell(),count===Infinity?Math.floor(stack.length/2):count);
        change();select(null);
      });
      if(!load&&(!state||selected.id!=='hand')&&(selected.slot?quick(selected.slot).available:key?canTakeTool(h,key):inv.carried(o))){
        action('Équiper',()=>{
          freeHand?.();
          const done=selected.slot?(state?useBelt(state,inv,selected.slot):inv.equipSlot(selected.slot)):
            key?takeTool(state,inv,key):inv.equip(id);
          if(done){change();close();}
        }).className='take';
      }
    }
    if(!load&&(!state||selected||preview))action('Mains libres',()=>{freeHand?.();inv.stow();change();close();});
    panel.scrollTop=previous;
    panel.querySelectorAll('.pocket-storage section').forEach((el,i)=>el.scrollTop=offsets[i]||0);
    if(state){
      const selector=focus?.tool?'[data-tool="'+focus.tool+'"]':focus?.quick?'[data-quick="'+focus.quick+'"]':
        focus?.pouch?'[data-pouch="'+focus.pouch+'"]':'header button';
      panel.querySelector(selector)?.focus({preventScroll:true});
    }
  }
  refresh();
  return ()=>panel.remove();
}
