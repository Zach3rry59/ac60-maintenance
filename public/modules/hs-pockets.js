import {beltName,miniature,toolKey,useBelt} from './hs-belt.js';
import {isParcel,contents} from './hs-parcel-state.js';

const labels={belt:'Accès rapides',pocket:'Poches',case:'Trousse 004',back:'Dos'};
const get=(el,tag,txt,cls='')=>{
  const child=document.createElement(tag);child.className=cls;
  if(txt!==undefined)child.textContent=txt;
  el.append(child);return child;
};
const same=(a,b)=>a&&b&&a.zone===b.zone&&a.index===b.index;
const described=o=>o?.lastCheck||o?.knownState||(o?.kind==='fuse'?'À contrôler':'');
export function mountPockets(host,inv,{state:s,change=()=>{},close=()=>{},openKit,openParcel,storage}={}){
  if(!document.getElementById('pockets-css')){
    const link=get(document.head,'link');link.rel='stylesheet';link.id='pockets-css';
    link.href=new URL('./hs-pockets.css',import.meta.url).href;
  }
  host.replaceChildren();
  const panel=get(host,'div','','pockets hs-bag');
  let chosen=null,count=Infinity;
  const load=s.line.hands.length;
  const pile=a=>a&&inv.grid(a.zone)[a.index]||[];
  const save=()=>{change();chosen=null;count=Infinity;draw('Rangement enregistré.');};
  function send(from,to,n=count){
    if(same(from,to))return select(null);
    if(!from?.id||!pile(from).some(o=>o.id===from.id))return select(null);
    if(inv.transferCell(from,to,n))return save();
    draw(inv.reason||'Aucune place disponible.');
  }
  function select(src){
    chosen=src;count=Infinity;draw();
    if(src)panel.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  }
  function drag(b,from,start){
    if(start.button!==0||!start.isPrimary)return;
    const {clientX:x,clientY:y}=start;
    let ghost,over;
    b.setPointerCapture(start.pointerId);
    b.onpointermove=e=>{
      if(!ghost&&Math.hypot(e.clientX-x,e.clientY-y)<6)return;
      if(!ghost){ghost=get(panel,'div','','hs-drag');ghost.append(miniature(from.kind,from.id));}
      ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
      const box=panel.getBoundingClientRect();
      if(e.clientY<box.top+48)panel.scrollTop-=16;
      if(e.clientY>box.bottom-64)panel.scrollTop+=16;
      over?.classList.remove('over');
      over=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-bag-cell]');
      over?.classList.add('over');
    };
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{
      b.onpointerup=b.onpointercancel=b.onlostpointercapture=b.onpointermove=null;
      if(!ghost)return;
      ghost.remove();over?.classList.remove('over');
      const click=b.onclick;b.onclick=null;setTimeout(()=>b.onclick=click,0);
      if(e.type==='pointerup'&&over&&over!==b&&panel.contains(over))send(from,over.cell,same(chosen,from)?count:Infinity);
    };
  }
  function draw(msg){
    const scroll=panel.scrollTop;
    panel.replaceChildren();
    const head=get(panel,'header');
    get(head,'strong','Inventaire');
    get(head,'span',inv.kit.items.filter(o=>o.place==='tenue').map(o=>o.kind==='phone'?'Tél.':'Badge').join(' · '));
    function button(parent,title,fn,cls=''){
      const b=get(parent,'button',title,cls);b.type='button';b.onclick=fn;return b;
    }
    button(head,'Fermer',close);
    const selection=pile(chosen),o=selection[0],held=inv.at('main');
    const info=get(panel,'div','','bag-info');
    const preview=o||held;
    get(info,'b',preview?.ref||(load?'Palettes en mains':'Mains libres'));
    get(info,'span',msg||[preview?.id,described(preview),isParcel(preview)?contents(inv,preview).map(o=>o.ref).join(', '):'',o?'Choisis la destination.':''].filter(Boolean).join(' · ')||'Glisse un objet ou touche deux cases.');
    info.role='status';
    const drawZone=(zone,root)=>{
      const section=get(root,'section'),cells=inv.grid(zone);
      const drawer=zone.startsWith('tiroir/');
      const title=drawer?'Servante · tiroir '+zone.at(-1):labels[zone]||zone.split('/').at(-1);
      const strip=get(section,'h3',title);
      get(strip,'small',cells.filter(p=>p.length).length+' / '+cells.length);
      const row=get(section,'div','','bag-grid');row.dataset.zone=zone;
      if(drawer)row.style.gridTemplateColumns='repeat(3,minmax(0,1fr))';
      for(const [index,stack] of cells.entries()){
        const item=stack[0],id=item?.id||'',kind=item?.kind||'empty',cell={zone,index,id,kind};
        const b=button(row,'',()=>chosen?send(chosen,cell):item&&select(cell),'cargo-cell');
        b.cell=cell;b.dataset.bagCell='';b.dataset.cargo=id;
        b.setAttribute('aria-pressed',String(!!same(chosen,cell)));
        if(zone==='belt'){b.dataset.quick=index+1;get(b,'kbd',index+1);}
        if(zone==='pocket')b.dataset.pouch=index;
        if(zone==='case'&&toolKey(id))b.dataset.tool=toolKey(id);
        b.title=title+' '+(index+1)+' · '+(item?.ref||'Libre')+(described(item)?' · '+described(item):'');
        b.setAttribute('aria-label',b.title);
        if(!item)continue;
        b.dataset.worn=stack.includes(held);b.onpointerdown=e=>drag(b,cell,e);
        const pic=miniature(kind,id);
        if(pic)b.append(pic);
        get(b,'span',beltName(item));
        const total=stack.length>1?stack.length:item.count;
        if(total)get(b,'em','×'+total);
        if(described(item))get(b,'i',described(item));
      }
    };
    drawZone('belt',panel);
    const area=get(panel,'div','','bag-area');
    drawZone('pocket',area);
    if(s.safety?.loan){
      if(inv.caseReachable())drawZone('case',area);
      if(inv.object('A004/case'))drawZone('back',area);
      const other=s.safety.kit.filter(o=>!toolKey(o.id));
      if(other.length){const d=get(area,'details');get(d,'summary','Autres objets du prêt');for(const q of other)get(d,'p',q.ref+' · '+q.place);}
    }
    if(storage&&storage!=='case')drawZone(storage,area);
    const f=get(panel,'footer');
    if(load)get(f,'span','Pose les palettes avant de t’équiper.');
    else if(o){
      if(selection.length>1){
        const n=get(f,'select');n.ariaLabel='Quantité à déplacer';
        n.append(new Option('Toute la pile','Infinity'));
        for(let i=1;i<selection.length;i++)n.append(new Option(i+' sur '+selection.length,String(i)));
        n.value=String(count);n.onchange=()=>{count=Number(n.value);};
        button(f,'1 seul',()=>{count=1;n.value='1';});
      }
      button(f,'Équiper',()=>{
        const ok=chosen.zone==='belt'?useBelt(s,inv,chosen.index+1):inv.pickup(o.id,1);
        if(ok){change();close();}else draw(inv.reason||'Barre pleine · I pour ranger');
      },'take');
      if(inv.carried(o)&&isParcel(o)&&openParcel)button(f,'Ouvrir',()=>openParcel(o));
    }
    if(chosen)button(f,'Annuler',()=>select(null));
    if(!chosen&&s.safety?.loan&&inv.caseReachable()&&openKit){
      button(f,'Ouvrir la trousse 004',openKit).dataset.openKit='';
    }
    if(held&&!load)button(f,'Mains libres',()=>{inv.stow();change();close();});
    panel.scrollTop=scroll;
  }
  panel.onkeydown=e=>{
    if(!chosen||e.repeat||e.target.matches('select'))return;
    const key=e.code.match(/^(?:Digit|Numpad)([1-8])$/);
    if(key){e.preventDefault();send(chosen,{zone:'belt',index:+key[1]-1});}
  };
  panel.oncontextmenu=e=>{e.preventDefault();if(chosen){e.stopPropagation();select(null);}};
  draw();
  return ()=>panel.remove();
}
