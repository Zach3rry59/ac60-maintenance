import {ratings} from './ac60-q2.js';
import {stock} from './ac60-contactors.js';

export const toolNames={hand:'Main',meter:'Multimètre',driver:'Tournevis',pliers:'Pince',vat:'VAT',lock:'Cadenas',book:'Classeur',notes:'Carnet',tablet:'Tablette'};
export const homeCart={x:-1.55,z:3.58,yaw:0};
const pair=(n)=>'C'+String(n).padStart(2,'0');
const slot=(m,id)=>'poste/'+m.id+'/'+id;
const carried=o=>o.place==='main'||o.place==='ceinture';
export function createInventory(bag){
  const legacy=bag.padlock;
  const kit=bag.kit??={cart:{...homeCart,drawer:0},slots:['hand','meter','driver','pliers'],active:1,items:[],serial:0};
  // The four custom shortcuts survive migration. The two safety tools stay put.
  kit.slots.splice(4,Infinity,'vat','lock');
  const items=kit.items;
  const add=(id,kind,place,ref='',angle=0)=>{const o={id,kind,place,ref,angle};items.push(o);return o;};
  const at=place=>items.find(o=>o.place===place);
  const object=id=>items.find(o=>o.id===id);
  const locks=()=>items.filter(o=>o.kind==='lock'&&carried(o));
  const move=(o,place,angle=0)=>{o.place=place;o.angle=angle;return o;};
  const stow=()=>{const held=at('main');if(held)move(held,'ceinture');kit.active=1;};
  const hold=o=>{
    stow();
    const slot=kit.slots.indexOf(o.kind);
    kit.active=slot>=0?slot+1:1;
    return move(o,'main');
  };
  if(!items.length){
    for(const key of ['meter','driver','pliers','vat','notes','book','tablet'])add(key,key,'ceinture',toolNames[key]);
    for(const kind of ['Balise','Signalisation','Tapis','EPI'])add(kind,'gear','tiroir/2',kind);
    for(let n=1;n<=24;n++){
      const id=pair(n);
      add(id,'lock',n<=2?'tiroir/1':'réserve',id);
      add('K'+id,'key','anneau',id);
    }
    if(legacy)hold(object(pair(3)));
    for(const ref of [...ratings,...Object.keys(stock),'holder'])for(let i=0;i<4;i++)add('R'+(++kit.serial),'part',i?'réserve':'tiroir/3',ref);
  }
  // Finite belt pouches. Removing a cartridge never creates a replacement.
  if(!kit.issued){
    for(const ref of [ratings[0],ratings[0],ratings[1]]){
      const spare=items.find(o=>o.place==='réserve'&&o.ref===ref);
      if(spare)move(spare,'ceinture');
    }
    kit.issued=true;
  }
  const fuses=()=>items.filter(o=>ratings.includes(o.ref)&&o.kind==='part'&&carried(o));
  function pocket(id){
    const part=fuses().find(o=>o.id===id);
    if(!part)return false;
    if(part.place==='main')stow();else hold(part);
    bag.tool='hand';return true;
  }
  function stockFuse(ref){
    if(!ratings.includes(ref))return false;
    const o=items.find(o=>o.ref===ref&&o.place==='réserve');
    if(!o)return false;
    hold(o);bag.tool='hand';return o;
  }
  function dropFuse(x,z){
    const held=at('main');
    if(!fuses().includes(held))return false;
    const index=Array.from({length:12},(_,i)=>i).find(i=>!at('sol/'+i));
    if(index===undefined)return false;
    held.ground={x,z};move(held,'sol/'+index,x*2+z);
    kit.active=1;return true;
  }
  function ensure(m){
    if(kit['post'+m.id])return;
    kit['post'+m.id]=true;
    for(const [id,locked] of [['Q1',m.safety.state.electricLocked],['0V11',m.safety.state.airLocked]]){
      if(locked)move(items.find(o=>o.kind==='lock'&&o.place==='réserve'),slot(m,id));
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
      if(!spare)break;
      move(spare,'tiroir/1');
    }
  }
  function transfer(id,place){
    const o=object(id);
    if(!o||o.place.startsWith('poste/')||o.kind==='key'||o.place==='réserve')return false;
    if(/^tiroir/.test(o.place)&&o.place!=='tiroir/'+kit.cart.drawer)return false;
    if(place==='main'){
      delete o.trayIndex;hold(o);bag.tool=['driver','pliers'].includes(o.kind)?o.kind:o.kind==='part'?'hand':'';return true;
    }
    if(!carried(o))return false;
    if(place.startsWith('plateau/')&&at(place))return false;
    if(/^plateau\/[0-3]$/.test(place)&&!at(place)){move(o,place,o.angle);if(bag.tool===o.kind)bag.tool='';if(!at('main'))kit.active=1;return true;}
    if(kit.cart.drawer&&place==='tiroir/'+kit.cart.drawer&&items.filter(o=>o.place===place).length<6){
      move(o,place);return true;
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
      if(o.place==='main')kit.active=1;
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
    if(parked)return {ok:false,text:'Récupère la pièce '+parked.id+' sur la servante avant de poursuivre.'};
    const removing=!!existing&&op!=='bin';
    const selected=at('main');
    if(op==='fuse'&&!removing&&(selected?.kind!=='part'||!ratings.includes(selected.ref)||selected.ref!==ref))
      return {ok:false,text:'Prends une cartouche dans ta poche ou sur la servante.'};
    const spare=op==='fuse'?selected:source||items.find(o=>o.kind==='part'&&o.ref===ref&&carried(o))||
      items.find(o=>o.kind==='part'&&o.ref===ref&&o.place==='réserve');
    if(!removing&&op!=='bin'&&!spare)return {ok:false,text:'Réserve vide pour cette référence. Vérifie le tiroir de rechanges.'};
    const state=m.sim.state;
    const damaged=op==='fuse'?state.q2.blown[arg]:state.reverser[id]?.damaged;
    const result=run();
    if(!result.ok)return result;
    if(op==='bin'){
      if(source){delete source.origin;move(source,'bac');}
    }else if(removing){
      existing.damaged=!!damaged;
      if(op==='fuse'){
        existing.used=true;hold(existing);bag.tool='hand';
        result.text='Cartouche '+existing.id+' en main · '+existing.ref;
      }
      else{
        existing.origin=dest;hold(existing);
        if(id==='Q2')for(const o of items)if(o.place.startsWith(dest+'/'))move(o,'bac');
      }
    }else{
      delete spare.origin;move(spare,dest);
      if(op==='fuse'){
        state.q2.blown[arg]=!!spare.damaged;
        kit.active=1;
      }
      if(spare.id.startsWith('R')&&!items.some(o=>o.ref===ref&&o.place==='réserve')){
        // Infinite factory stores, finite individual parts. Refill only on depletion.
        add('R'+(++kit.serial),'part','réserve',ref);
      }
    }
    return result;
  }
  function equip(kind){
    if(kind==='hand'){if(at('main')?.kind!=='part')stow();bag.tool='hand';return true;}
    const o=kind==='lock'?(locks().find(lock=>lock.place!=='main')||locks()[0]):object(kind);
    if(!o||!carried(o))return false;
    hold(o);bag.tool=['driver','pliers'].includes(kind)?kind:'';return true;
  }
  Object.defineProperty(bag,'padlock',{configurable:true,enumerable:true,get:()=>locks().length>0});
  return {kit,ensure,at,object,pocket,fuses,stockFuse,dropFuse,locks,move,hold,stow,transfer,restockLocks,lockOperation,fit,equip,carried,
    mounted:(m,name)=>at(slot(m,name)),available:kind=>!!object(kind)&&carried(object(kind))};
}
