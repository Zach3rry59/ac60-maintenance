import {heldTool,kitItem,placeTool as place,canTakeTool} from './hs-toolkit.js';
import {fitted,locks,toolFor} from './hs-lock-state.js';

// Les crans et les objets bloquent mécaniquement une poignée. Le bilan
// et les remarques de Jo ne conditionnent jamais le sens de rotation.
export function isolation({s,h,plant,save,notify,sound,begin,alert,update,warn,finish}){
  const has=k=>fitted(h,k),slots=[...locks,'powerB'];
  function refresh(){
    h.locked=locks.every(has)&&has('keys');
    h.tagged=has('tag');
    h.air=h.valveClosed&&h.pressure===0;
    update();
  }
  function report(text,kind){
    refresh();
    if(text)notify(text);
    if(kind)warn(kind);
    save();return false;
  }
  function reset(){
    h.proof=0;h.tested=h.authorized=false;
  }
  return function energy(op,key){
    const electrical=op==='power'||op==='powerB';
    if((!h.loan&&!electrical)||h.alert||s.shift!=='active'||!s.facts.dressed||s.line.hands?.length)return false;
    const slot=electrical?op:op==='valve'?'air':key;
    const station=slot==='powerB'||key==='B'?'B':'A';
    const carried=k=>heldTool(h)?.id==='A004/'+k;
    const isolated=k=>k==='powerB'?s.line.isolatedB:k==='power'?h.separated:h.valveClosed;
    const keys=()=>kitItem(h,'keys').place;
    let message,kind;
    h.returning=false;
    if(electrical||op==='valve'){
      if(has(slot))return report('Cadenas en place · vise sa serrure.','lock');
      if(h.bows[slot])return report('Repousse l’anse vers le haut.');
      const restoring=isolated(slot);
      if(slot==='powerB'){
        if(!plant().isolateB(!restoring))return report('Q1 de B · manœuvre interrompue.');
        if(h.checks)delete h.checks.B;
        const m=plant().machines.B;
        sound('click');save();
        notify('Q1 de B · '+(!restoring?'0':!s.line.connectedB?'I · fiche retirée':m.controlPowered?'I · commande alimentée':'I · commande absente'));
        return true;
      }
      // À l’arrêt, le sectionneur peut être manœuvré seul, sans créer
      // artificiellement un deuxième dépannage ni imposer d’emprunt.
      if(!restoring&&h.loan&&(slot==='air'||s.line.running||h.blown))begin();
      if(restoring&&(!h.complete&&!h.cleared||s.cabinets?.A?.open))kind=slot;
      if(slot==='power'){
        const before=s.line.drops||0,previous=plant().machines?.A?.q2?.trips.length||0;
        if(!plant().isolateA(!restoring))return report('Sectionneur A · manœuvre interrompue.');
        if(h.checks)delete h.checks.A;
        h.separated=!!s.line.isolatedA;
        if(restoring){
          reset();
          if(plant().machines?.A?.q2?.trips.length>previous){
            begin();h.trips=(h.trips||0)+1;
            h.cleared=h.identified=false;
            delete h.checkedFuse.A;
            alert('wiring','A');warn('power');save();return true;
          }
          if(h.bent&&s.line.connected&&!h.blown&&plant().damageA(true)){
            begin();h.blown=true;h.trips=(h.trips||0)+1;
            h.accepted=h.cleared=h.identified=false;
            alert('fuse','A');if(kind)warn(kind);save();return true;
          }
        }
        message=restoring?'Q1 de A · I · '+(s.line.connected?'contacts fermés.':'fiche retirée.'):'Q1 de A · 0.';
        if(s.line.drops>before){kind='fall';message='La pile est tombée ! −20 points.';sound('stamp');}
      }else{
        h.valveClosed=!restoring;
        if(restoring)h.pressure=6;
        message=restoring?'Vanne ouverte · 6 bar.':'Vanne fermée · '+h.pressure.toFixed(1)+' bar.';
      }
    }else if(op==='vent'){
      if(!h.valveClosed)return report('La vanne est ouverte · la pression remonte.');
      if(!h.pressure||!(key>0))return report('Manomètre · 0 bar.');
      h.pressure=Math.max(0,h.pressure-3*key);
      if(h.pressure<.005)h.pressure=0;
      if(h.pressure){refresh();save();return true;}
      message='Manomètre · 0 bar.';
    }else if(op==='retain'){
      if(!h.restraint)begin();
      h.restraint=!h.restraint;message=h.restraint?'Retenue engagée.':'Retenue retirée.';
    }else if(op==='bow'&&slots.includes(key)){
      if(has(key))return report('Cadenas en place.','lock');
      if(!isolated(key)&&!h.bows[key])return report('L’anse est masquée par la poignée.');
      if(!h.bows[key]&&station==='A')begin();
      h.bows[key]=!h.bows[key];message=h.bows[key]?'Anse tirée · présente ton cadenas.':'Anse rentrée.';
    }else if(op==='fit'&&slots.includes(key)){
      if(!isolated(key)||has(key)||!h.bows[key])return report('Tire l’anse de la poignée.');
      const tool=toolFor(key);
      if(!carried(tool))return report(has('powerB')&&tool==='power'?'Le cadenas électrique est sur Q1 de B.':
        'Trousse O · prends le cadenas '+(tool==='power'?'électrique.':'air.'));
      if(['trousse','coffret'].includes(keys())&&!canTakeTool(h,'keys'))return report('Rapporte la trousse ou les clés 004.');
      place(h,tool,key==='air'?'air A':'coupure '+station);
      if(['trousse','coffret'].includes(keys()))place(h,'keys','serrure '+station);
      message='Cadenas posé.'+(keys().startsWith('serrure ')?' Clés au crochet de Q1 de '+keys().at(-1)+'.':'');
    }else if(op==='keep'){
      if(keys()!=='serrure '+station&&!carried('keys'))return report('Le trousseau n’est pas ici.');
      if(!place(h,'keys','ceinture'))return report('Barre pleine · I pour ranger');
      message='Clés à ta ceinture.';
    }else if(op==='unlock'&&slots.includes(key)){
      if(!has(key))return false;
      if(keys().startsWith('serrure '))return report('Prends les clés sur Q1 de '+keys().at(-1)+'.');
      if(!has('keys')&&!carried('keys'))return report('Prends le trousseau dans la trousse.');
      if(!place(h,toolFor(key),'coffret'))return report('Rapporte la trousse pour ranger le cadenas.');
      if(h.checks)delete h.checks[station];
      if(!slots.some(has))place(h,'keys','coffret');
      message='Cadenas retiré · repousse l’anse.';
    }else if(op==='tag'||op==='untag'){
      if(op==='tag'&&!carried('tag'))return report('Trousse O · prends l’étiquette Condamné.');
      if(op==='untag'&&!has(station==='B'?'tagB':'tag'))return false;
      if(!place(h,'tag',op==='tag'?'coupure '+station:'coffret'))return report('Rapporte la trousse pour ranger l’étiquette.');
      message=op==='tag'?'Étiquette fixée sur Q1 de '+station+'.':'Étiquette reprise.';
    }else return false;
    refresh();sound('click');
    if(station==='A'&&h.loan&&h.cleared&&!h.notice&&!h.separated&&!h.valveClosed&&!h.tagged&&!h.restraint){
      h.unmarked=true;finish();
    }else notify(message);
    if(kind)warn(kind);
    save();return true;
  };
}
