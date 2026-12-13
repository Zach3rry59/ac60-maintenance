// Un seul exemplaire de chaque cadenas dans le prêt. Les deux Q1 partagent
// le cadenas électrique, mais seul un montage sur A compte pour le chantier A.
import {canTakeTool,heldTool,kitItem,placeTool} from './hs-toolkit.js';

const mounts={power:'coupure A',powerB:'coupure B',air:'air A',tag:'coupure A',tagB:'coupure B',keys:'ceinture'};
export const toolFor=key=>key==='powerB'?'power':key==='tagB'?'tag':key;
export const locks=['power','air'];
export const fitted=(h,key)=>Object.hasOwn(mounts,key)&&kitItem(h,toolFor(key))?.place===mounts[key];
export const pressure=h=>h.pressure??(h.air?0:6);

export function lockStep(h,id){
  if(!h.loan||h.alert)return 'blocked';
  if(id==='cutA')return h.separated?'blocked':'cut';
  if(id==='restraintA')return h.restraint?'blocked':'retain';
  if(id==='airCutA'){
    if(h.air)return 'blocked';
    if(!h.valveClosed)return 'valve';
    return pressure(h)>0?'purge':'gauge';
  }
  if(id!=='lockA')return 'blocked';
  if(h.cleared&&!h.complete){
    if(!h.locked)return 'blocked';
    if(fitted(h,'tag'))return 'untag';
    if(kitItem(h,'keys')?.place==='serrure A')return 'turn';
    return 'insert';
  }
  if(h.locked)return h.tagged?'blocked':'tag';
  return locks.every(key=>fitted(h,key))?'keep':'fit';
}

export function createLock(s,id,onResult,onChange=()=>{}){
  const h=s.safety;
  const step=()=>s.line.hands?.length||
    h.cleared&&!h.complete&&(s.cabinets?.A?.open||s.cabinets?.A?.progress>0)?'blocked':lockStep(h,id);
  const refused=message=>({ok:false,message});
  const done=()=>onResult(id)===false?refused('Le poste reste à l’arrêt. Vérifie le chantier.'):{ok:true,finished:true};
  const ok={ok:true};
  const held=key=>heldTool(h)?.id==='A004/'+key;
  function use(action,key){
    const stage=step();
    if(stage==='blocked')return refused('Geste indisponible sur ce poste.');
    if(stage==='cut'&&action==='cut')return done();
    if(stage==='retain'&&action==='retain')return done();
    if(stage==='valve'&&action==='valve'){onChange();h.valveClosed=true;h.pressure=6;return ok;}
    if(action==='gauge'){
      if(stage==='gauge')return done();
      return refused('Le cadran indique '+pressure(h).toFixed(1).replace('.',',')+' bar.');
    }
    if(action==='take'&&['fit','tag','keep'].includes(stage)){
      if(!(stage==='fit'?locks.includes(key):key===(stage==='keep'?'keys':'tag'))||
          !canTakeTool(h,key))return refused('Objet absent du coffret 004.');
      if(!placeTool(h,key,'main'))return refused('Impossible de prendre cet objet.');
      return ok;
    }
    if(stage==='fit'&&action==='place'&&locks.includes(key)){
      if(fitted(h,key))return refused('Cet œillet est déjà occupé.');
      if(!held(key))return refused('L’anse ne correspond pas à cet œillet.');
      if(key==='power'?!h.separated:!h.valveClosed)
        return refused(key==='power'?'L’œillet est masqué en position marche.':'La vanne ouverte masque l’œillet du cadenas bleu.');
      placeTool(h,key,mounts[key]);
      return ok;
    }
    if((stage==='keep'&&key==='keys'||stage==='tag'&&key==='tag')&&action==='place'){
      if(!held(key))return refused('Prends l’objet dans le coffret 004.');
      placeTool(h,key,mounts[key]);
      const result=done();
      if(!result.ok)placeTool(h,key,'coffret');
      return result;
    }
    if(stage==='untag'&&action==='untag'){
      if(!fitted(h,'keys'))return refused('Les clés 004 ne sont pas à ta ceinture.');
      placeTool(h,'tag','coffret');
      return ok;
    }
    if(stage==='insert'&&action==='insert'){
      if(!fitted(h,'keys'))return refused('Les clés 004 ne sont pas à ta ceinture.');
      if(!locks.includes(key)||!fitted(h,key))return refused('Vise le barillet d’un cadenas posé.');
      placeTool(h,'keys','serrure A');h.keyIn=key;
      return ok;
    }
    if(stage==='turn'&&action==='turn'){
      const lock=h.keyIn;
      if(!locks.includes(lock)||!fitted(h,lock))return refused('Clé hors de la serrure.');
      placeTool(h,lock,'coffret');
      placeTool(h,'keys','ceinture');delete h.keyIn;
      if(locks.some(k=>fitted(h,k)))return ok;
      const result=done();
      if(!result.ok){
        placeTool(h,lock,mounts[lock]);
        placeTool(h,'keys','serrure A');h.keyIn=lock;
      }
      return result;
    }
    return refused('Geste sans effet. Vérifie l’emplacement.');
  }
  function vent(seconds){
    if(step()!=='purge'||!Number.isFinite(seconds)||seconds<=0)return false;
    // Deux secondes à pleine ouverture, progression suspendue au relâchement.
    h.pressure=Math.max(0,pressure(h)-3*seconds);
    if(h.pressure<1e-6)h.pressure=0;
    return true;
  }
  return {step,use,vent};
}
