import {ratings} from './ac60-q2.js';
import {stock} from './ac60-contactors.js';
import {organize,onPerson as carried,condition,compatible,location} from './ac60-cargo.js';

export const toolNames={hand:'Main',meter:'Multimètre',driver:'Tournevis',pliers:'Pince',vat:'VAT',lock:'Cadenas',book:'Classeur',notes:'Carnet',tablet:'Tablette'};
export const homeCart={x:-1.55,z:3.58,yaw:0};
const pair=(n)=>'C'+String(n).padStart(2,'0');
const slot=(m,id)=>'poste/'+m.id+'/'+id;
export function createInventory(bag,{initial,issue=true}={}){
  const legacy=bag.padlock;
  const kit=bag.kit??={cart:{...homeCart,drawer:0},slots:['hand','meter','driver','pliers'],active:1,items:[],serial:0};
  const defaults=['hand','meter','driver','pliers','vat','lock','',''];
  kit.slots=defaults.map((id,i)=>kit.slots?.[i]??id);
  const items=kit.items;
  function add(id,kind,place,ref='',angle=0){
    if(object(id))return object(id);
    if(place==='main')stow();
    const o={id,kind,place,ref,angle};
    items.push(o);cargo.tidy(o);cargo.sync();return o;
  }
  const at=place=>items.find(o=>o.place===place);
  const object=id=>items.find(o=>o.id===id);
  const locks=()=>items.filter(o=>o.kind==='lock'&&carried(o));
  const cargo=organize(kit,{object,at,locks,equip,stow});
  const move=(o,place,angle=0)=>{
    if(o.place==='tenue')return false;
    if(place==='main'&&at('main')!==o)stow();
    if(o.place==='main'&&place!=='main')bag.tool='hand';
    if(!place.startsWith('tiroir/'))delete o.trayIndex;
    if(!place.startsWith('sol/'))delete o.ground;
    o.place=place;o.angle=angle;
    cargo.tidy(o);cargo.sync();
    return o;
  };
  function stow(){const held=at('main');if(held)move(held,'ceinture');bag.tool='hand';cargo.sync();}
  const hold=o=>{
    if(!move(o,'main'))return false;
    bag.tool=['driver','pliers'].includes(o.kind)?o.kind:o.kind==='part'?'hand':'';
    return o;
  };
  if(!items.length&&!kit.issued&&initial){
    for(const o of initial)items.push({...o});
    kit.issued=true;
  }
  if(!items.length&&!kit.issued){
    for(const key of ['meter','driver','pliers','vat','notes','tablet'])add(key,key,'ceinture',toolNames[key]);
    for(const kind of ['Balise','Signalisation','Tapis','EPI'])add(kind,'gear','tiroir/2',kind);
    for(let n=1;n<=24;n++){
      const id=pair(n);
      add(id,'lock',n<=2?'tiroir/1':'réserve',id);
      add('K'+id,'key','anneau',id);
    }
    if(legacy)hold(object(pair(3)));
    for(const ref of [...ratings,...Object.keys(stock),'holder'])for(let i=0;i<(ref===ratings[0]?5:4);i++)add('R'+(++kit.serial),'part',i?'réserve':'tiroir/3',ref);
  }
  // Finite belt pouches. Removing a cartridge never creates a replacement.
  if(!kit.issued){
    for(const ref of issue?[ratings[0],ratings[0],ratings[1]]:[]){
      const spare=items.find(o=>o.place==='réserve'&&o.ref===ref);
      if(spare)move(spare,'ceinture');
    }
    kit.issued=true;
  }
  for(const o of items)cargo.tidy(o);
  cargo.sync();
  const fuses=()=>items.filter(o=>ratings.includes(o.ref)&&o.kind==='part'&&carried(o));
  function pocket(id){
    const part=fuses().find(o=>o.id===id);
    if(!part)return false;
    if(part.place==='main')stow();else hold(part);
    bag.tool='hand';return true;
  }
  const stockCount=(ref,place='réserve')=>items.filter(o=>o.kind==='part'&&o.ref===ref&&o.place===place).length;
  function withdraw(ref,count=1,place='réserve'){
    if(!Number.isInteger(count)||count<=0||!isBin(place))return false;
    const batch=items.filter(o=>o.kind==='part'&&o.ref===ref&&o.place===place).slice(0,count);
    if(batch.length<count)return false;
    for(const o of batch)hold(o);
    return at('main');
  }
  const stockFuse=ref=>ratings.includes(ref)&&withdraw(ref);
  const isBin=place=>place==='réserve'||place.startsWith('casier/');
  function deposit(id,ref,count=1,place='réserve'){
    const o=object(id);
    if(!isBin(place)||!carried(o)||o.kind!=='part'||o.ref!==ref||o.used||!['neuf','ok'].includes(condition(o)))return false;
    const batch=[o,...cargo.stack(id).filter(p=>p!==o&&compatible(o,p))];
    if(!Number.isInteger(count)||count<1||count>batch.length)return false;
    for(const p of batch.slice(0,count))move(p,place);
    return true;
  }
  function drop(x,z,angle=x*2+z){
    const held=at('main');
    if(!held||![x,z,angle].every(Number.isFinite)||items.some(o=>o.ground&&Math.hypot(x-o.ground.x,z-o.ground.z)<.2))return false;
    const index=Array.from({length:12},(_,i)=>i).find(i=>!at('sol/'+i));
    if(index===undefined)return false;
    held.ground={x,z};move(held,'sol/'+index,angle);return true;
  }
  function ensure(m){
    if(kit['post'+m.id])return;
    kit['post'+m.id]=true;
    for(const [id,locked] of [['Q1',m.safety.state.electricLocked],['0V11',m.safety.state.airLocked]]){
      const lock=items.find(o=>o.kind==='lock'&&o.place==='réserve');
      if(locked&&lock)move(lock,slot(m,id));
    }
    const state=m.sim.state;
    const mount=(name,ref,where)=>add(m.id+'-'+name,'part',where||slot(m,name),ref);
    if(state.q2.mounted)mount('Q2','holder');
    state.q2.fuses.forEach((ref,i)=>{if(ref)mount('Q2/'+i,ref);});
    for(const id of ['KM3','KM4']){
      const p=state.reverser[id];mount(id,p.ref,p.mounted?'':p.inHand?'main':'bac');
    }
  }
  function restockLocks(){
    // There are 24 numbered locks. Refill the drawer only with unused ones.
    const available=items.filter(o=>o.kind==='lock'&&(o.place==='tiroir/1'||o.place.startsWith('plateau/')||carried(o)));
    for(let i=available.length;i<2;i++){
      const spare=items.find(o=>o.kind==='lock'&&o.place==='réserve');
      if(!spare||items.filter(o=>o.place==='tiroir/1').length>=6)break;
      move(spare,'tiroir/1');
    }
  }
  function transfer(id,place,index){
    const o=object(id);
    if(!o||o.place.startsWith('poste/')||o.kind==='key'||isBin(o.place)||o.place==='porté'||o.place==='tenue')return false;
    if(/^tiroir/.test(o.place)&&o.place!=='tiroir/'+kit.cart.drawer)return false;
    if(place==='main'){
      hold(o);return true;
    }
    if(!carried(o))return false;
    if(isBin(place))return deposit(id,o.ref,1,place);
    if(place==='ceinture'){move(o,place);return true;}
    if(/^(plateau\/[0-3]|établi\/[0-2]|étagère\/[0-2])$/.test(place)&&!at(place)){move(o,place);return true;}
    if(['bac','hs','retour','électrique'].includes(place)&&o.kind==='part'||place==='emballages'&&o.kind==='packaging'||place==='déchets'&&o.kind==='waste'){
      move(o,place);return true;
    }
    if(kit.cart.drawer&&place==='tiroir/'+kit.cart.drawer&&items.filter(o=>o.place===place).length<6){
      if(index!==undefined&&(!Number.isInteger(index)||index<0||index>=6||items.some(p=>p.place===place&&p.trayIndex===index)))return false;
      move(o,place);o.trayIndex=index;return true;
    }
    return false;
  }
  function lockOperation(m,action,run){
    const air=['lock-air','air-return'].includes(action),dest=slot(m,air?'0V11':'Q1');
    const placing=['lock-electric','lock-air'].includes(action);
    if(!placing&&!['unlock','air-return'].includes(action))return run();
    const o=placing?(at('main')?.kind==='lock'?at('main'):locks()[0]):at(dest);
    if(!o||object('K'+o.id)?.place!=='anneau')return {ok:false,message:placing?'Prends un cadenas personnel.':'Clé du cadenas absente.'};
    const result=run();
    if(result.ok){
      move(o,placing?dest:'ceinture');
    }
    return result;
  }
  // Validate stock before mutating the electrical model. A failed operation
  // leaves both the part and its carrier untouched.
  function fit(m,id,op,arg,ref,run){
    if(!['holder','bin','fuse'].includes(op))return run();
    const dest=slot(m,id)+(op==='fuse'?'/'+arg:'');
    const existing=at(dest),source=items.find(o=>o.origin===dest&&carried(o));
    const parked=items.find(o=>o.origin===dest&&!carried(o));
    if(parked)return {ok:false,text:'Récupère la pièce '+parked.id+' · '+location(parked)};
    const removing=!!existing&&op!=='bin';
    const selected=at('main');
    if(op==='fuse'&&!removing&&(selected?.kind!=='part'||!ratings.includes(selected.ref)||selected.ref!==ref))
      return {ok:false,text:'Prends une cartouche dans ta poche ou sur la servante.'};
    const spare=op==='fuse'?selected:source||(selected?.kind==='part'&&selected.ref===ref?selected:null)||items.find(o=>o.kind==='part'&&o.ref===ref&&carried(o))||
      items.find(o=>o.kind==='part'&&o.ref===ref&&o.place==='réserve');
    if(!removing&&op!=='bin'&&!spare)return {ok:false,text:'Réserve vide pour cette référence. Vérifie le tiroir de rechanges.'};
    const state=m.sim.state;
    const damaged=op==='fuse'?state.q2.blown[arg]:state.reverser[id]?.damaged;
    const previousFuses=[...state.q2.blown];
    const result=run();
    if(!result.ok)return result;
    if(op==='bin'){
      if(source){delete source.origin;move(source,'bac');}
    }else if(removing){
      existing.damaged=!!damaged;existing.used=true;existing.from=dest;
      existing.checked='inconnu';
      if(op==='fuse'){
        hold(existing);bag.tool='hand';
        result.text='Cartouche '+existing.id+' en main · '+existing.ref;
      }
      else{
        existing.origin=dest;hold(existing);
        if(id==='Q2')for(const o of items)if(o.place.startsWith(dest+'/')){
          o.from=o.place;o.used=true;o.checked='inconnu';o.damaged=!!previousFuses[Number(o.place.split('/').at(-1))];move(o,'bac');
        }
      }
    }else{
      delete spare.origin;move(spare,dest);
      if(op==='fuse'){
        state.q2.blown[arg]=!!spare.damaged;
      }else if(state.reverser[id])state.reverser[id].damaged=!!spare.damaged;
    }
    return result;
  }
  function equip(kind){
    if(kind==='hand'){if(at('main')?.kind!=='part')stow();bag.tool='hand';return true;}
    const o=kind==='lock'?(locks().find(lock=>lock.place!=='main')||locks()[0]):
      kind==='book'?items.find(p=>p.kind==='book'&&carried(p)):object(kind);
    if(!o||!carried(o))return false;
    hold(o);return true;
  }
  Object.defineProperty(bag,'padlock',{configurable:true,enumerable:true,get:()=>locks().length>0});
  return {kit,ensure,at,object,add,pocket,fuses,stockFuse,stockCount,withdraw,deposit,drop,dropFuse:drop,locks,move,hold,stow,transfer,restockLocks,lockOperation,fit,equip,carried,...cargo,
    assign:(i,id)=>object(id)?.place!=='tenue'&&cargo.assign(i,id),
    mounted:(m,name)=>at(slot(m,name)),available:kind=>!!object(kind)&&carried(object(kind))};
}
