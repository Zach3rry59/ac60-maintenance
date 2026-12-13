import {openEvidence} from './hs-evidence-view.js';
import {practiceGoal} from './hs-training.js';
import {canalGoal} from './hs-canal.js';
import {selectBook} from './hs-quai.js';
import {requestTruck,lineGoal} from './hs-delivery.js';
import {safetyGoal} from './hs-intervention.js';
import {errandStep,inspectCabinet,supplyMission,takeWrap,giveBeer,pickupMomo,hasWine} from './hs-errands-state.js';
import {openParcel} from './hs-parcel-view.js';
import {takeSpare} from './hs-fuse-shift.js';
import {attachBadge,hasPhone,hasBadge} from './hs-personal.js';
import {paySummary} from './hs-pay.js';
import {printBook} from './hs-errands-state.js';
import {sheet} from './hs-title.js';
import {signContract,rate,message,clockIn,finish,collect,sleep,numberOf} from './hs-state.js';
import {openTalk,joGreeting} from './hs-talk.js';
import {openErrand,offerBernard} from './hs-errands.js';
import {openPhone} from './hs-hud.js';
import {euro} from './hs-wallet.js';

export function encounters({s,inv,options,voices,sound,speak,save,notify,modal,close,changeZone,plant,rain,recap,aim,help,present}){
  const f=s.facts,contact=id=>{if(!s.contacts.includes(id))s.contacts.push(id);};
  const held=()=>inv.at('main');
  function choose(title,text,choices){
    modal('choice',host=>{sheet(host,title,text,[...choices,['Retour',()=>close(),'back']]);});
  }
  function errand(id){
    if(id.startsWith('momo'))contact('momo');
    if(id==='parcel' || id.startsWith('dede'))contact('dede');
    modal(id,host=>openErrand(host,{s,inv,id,save,speak,sound,rain:rain(),done:msg=>close(msg)}));
  }
  function talk(id){
    if(['bernard','sylvie','jo'].includes(id))contact(id);
    modal('talk',host=>openTalk(host,{s,inv,id,options,rate,voices,sound,save,
      wine:hasWine(s,inv),
      onAnswer(answer){f.answer=answer;save();},
      done(result){
        if(result.answer)f.answer=result.answer;
        if(id==='sylvie'&&result.action==='finish'){
          f.welcome=true;
          if(!inv.object('application'))inv.add('application','paper','ceinture','Préinscription · Embauché');
        }
        if(id==='bernard'&&result.action==='sign'&&signContract(s,inv,result.name)){
          contact('jo');message(s,'Bernard','La ligne ne démarre pas. Va voir Jo.');
          return close('Contrat signé · Prends ton badge sur le bureau.');
        }
        if(id==='invitation'){
          if(result.action==='finish')f.invited=s.day;close();return;
        }
        close(result.action==='defer'?'Le contrat reste au bureau.':null);
      }}));
  }
  function wage(e){
    if(!collect(s,e.day))return close();
    sound('coin');close('Jour '+e.day+' · +'+euro(e.amount)+' en poche');
    speak('bernard','Vous me la rendez demain, l’enveloppe.');
  }
  function unpaid(){
    return s.envelopes.filter(e=>!e.collected).map(e=>['Prendre l’enveloppe · J'+e.day+' · '+euro(e.amount),()=>wage(e),'pay']);
  }
  function duplicate(remote=false){
    choose(remote?'Réserver chez Sylvie':'Exemplaire de consultation',
      remote?'Prêt gratuit. Passe chercher ton dossier à l’accueil.':'Prêt gratuit de Sylvie. Ton dossier d’origine reste là où tu l’as laissé.',
      [1,2].map(n=>[(remote?'Réserver':f.loanRequest===n?'Retirer ma réservation':'Emprunter')+' · Dossier '+(n===1?'A':'B'),()=>{
        if(remote){
          f.loanRequest=n;
          message(s,'Sylvie','Le dossier '+(n===1?'A':'B')+' t’attend au comptoir. Prêt gratuit.');
          return close('Réservation enregistrée · Retrait à l’accueil.');
        }
        printBook(s,inv,n,true);
        close('C pour consulter le dossier.');
      },'loan'+n]));
  }
  function reception(){
    if(!f.welcome)return talk('sylvie');
    const choices=[...unpaid(),[f.loanRequest?'Retirer ma réservation':'Emprunter un dossier',()=>duplicate(),'duplicate']];
    if(s.contract){
      if(s.shift==='active')choices.unshift(['J’ai fini · Appeler le camion',()=>{
        const reply=requestTruck(s);s.facts.recallSylvie=true;
        close(reply);speak('sylvie',reply);
      },'truck']);
      choices.push(['Voir mon contrat',()=>talk('copy'),'contract']);
    }
    choose('Accueil · Sylvie',s.contract?'Je peux vous renseigner ?':'Bernard vous attend au bureau.',choices);
  }
  function clock(){
    if(!s.contract)return notify('Il faut un contrat signé. Parle à Sylvie.');
    if(s.shift==='closed'||s.minute>=1020)return reception();
    if(s.shift==='off'){
      if(!hasBadge(s))return notify('Le badge 004 est sur le bureau.');
      if(!clockIn(s,inv))return notify('Pointage impossible.');
      if(held()?.id==='poster')inv.stow();
      present('Entrée · 5 € + 1 € par petite expédiée');
      sound('stamp');speak('jo',s.day>=3&&s.training&&!s.training.verified&&s.safety.complete?'Le fil 106, c’est ton dernier exercice. J pour le carnet, G pour me suivre. Et après, direction le Canal !':joGreeting(s));return;
    }
    const due=paySummary(s);
    if(!finish(s))return;
    if(!f.departed){f.departed=s.day;if(inv.carried(inv.object('poster')))inv.object('poster').ref='Affiche · Demain, 7 h';}
    save();sound('stamp');present('Sortie · '+euro(due.total));
    if(!due.total)return notify('Fin du service. Aucun travail enregistré.');
    speak('bernard','Notre force, c’est votre implication. Sylvie, comptez les palettes.');
    choose('La paie de Bernard','Travail · '+euro(due.base)+'   /   Expédition · '+due.count+' petites · '+euro(due.bonus)+
      '\n'+euro(due.total)+' de salaire. Les courses restent à part. Tu peux laisser ton enveloppe à l’accueil.',unpaid());
  }
  function phone(){
    if(!hasPhone(s))return notify('Récupère ton téléphone au 0 bis.');
    modal('phone',host=>openPhone(host,{s,inv,options,save,sound,call(id,text){sound('phone');speak(id,text);},
      done(action){
        if(action==='evidence')return modal('evidence',host=>openEvidence(host,{s,save,sound,close:phone}));
        if(action==='contract')return talk('copy');
        if(action==='duplicate')return duplicate(true);
        if(action==='bernardSMS')return errand(action);
        close();
      }}));
  }
  function reader(){
    const book=selectBook(inv,aim()?.id);
    if(!book)return notify('Dossiers dans les pochettes extérieures de A et B. Sylvie peut prêter une copie.');
    book.station??=book.id==='document/2'?2:1;
    book.lastRead={day:s.day,minute:Math.floor(s.minute),zone:s.zone};
    modal('book',host=>{
      const reader={};
      import('./hs-reader.js').then(({openReader})=>{
        if(host.isConnected)Object.assign(reader,openReader(host,{s,inv,book,save,done:id=>{close();if(id)help(id);}}));
      }).catch(e=>{console.error(e);if(host.isConnected)close('Impossible d’ouvrir ce dossier.');});
      return reader;
    });
  }
  function useItem(){
    const o=held();
    if(!o)return notify('Équipe un objet dans l’inventaire.');
    if(o.kind==='book')return reader();
    if(o.id==='phone')return phone();
    if(o.id==='copy')return talk('copy');
    if(o.id==='badge')return notify(o.ref+' · Présente-le à la pointeuse.');
    if(o.id==='poster')return choose('La maintenance industrielle recrute','On prend aussi les débutants.\n'+o.ref,[]);
    errand('use');
  }
  function interact(id){
    if(id.startsWith('floorLoad/'))return plant().use(id);
    if(id==='cupboard'){
      if(s.mode==='free'){
        s.facts.closet=!s.facts.closet;
        sound('click');save();
        return notify(s.facts.closet?'Vise le rechange sur l’étagère.':'Magasin fermé.');
      }
      const spare=takeSpare(s,inv);
      if(spare){sound('click');save();return notify(spare);}
      const clue=inspectCabinet(s);
      if(clue){
        sound('click');save();
        notify(f.joFuses?'Rayon Q2 vide · Jo te confie 20 €.':clue);
        speak('jo',clue,{mentor:!!f.joFuses});
        return;
      }
      if(supplyMission(s)&&s.jobs.jo==='paid'&&!f.fusesStored){
        const box=inv.object('parcel');
        if(!inv.carried(box))return notify(errandStep(s,inv,'jo').hint);
        return modal('parcel',host=>openParcel(host,{s,inv,box,shelf:true,save,sound,done(text){
          close(text);
          if(f.fusesStored)speak('jo','Les deux au rayon Q2, c’est bon ? Ramène-moi les bières et les clopes. C’est pour ce soir.');
        }}));
      }
      return errand('cupboard');
    }
    if(id==='wrap')return notify(takeWrap(s,inv)?'Carton récupéré · Rapporte-le au 0 bis.':'Libère tes mains avant de récupérer le carton.');
    if(id==='momoYard')return notify(pickupMomo(s,inv));
    if(id==='door')return changeZone('plant');
    if(id==='exit'){
      if(s.line.passed&&s.jobs.bernard==='off')offerBernard(s,inv);
      return changeZone('street');
    }
    if(id==='sylvie')reception();
    else if(id==='bernard'){
      if(!f.welcome)return notify('La sonnette de Sylvie est à l’accueil.');
      if(!s.contract)talk('bernard');
      else if(s.shift!=='active'&&unpaid().length)reception();
      else if(s.line.passed||s.jobs.bernard!=='off')errand('bernard');
      else speak('bernard','Le badge est sur le bureau. La pointeuse marche même sans le patron.');
    }else if(id==='jo'){
      contact('jo');
      const gift=giveBeer(s,inv);
      if(gift)return notify(gift);
      if(s.zone==='street')talk('jo');
      else if(s.line.passed||s.jobs.jo!=='off')errand('jo');
      else speak('jo',s.line.connected?'Regarde le pupitre de A.':'La ligne ne démarre pas. Hier elle marchait.');
    }else if(id==='badge'){
      const b=inv.object('badge');if(!s.contract||b.place!=='desk')return notify('Demande ton badge à Bernard.');
      if(attachBadge(s,inv)){sound('click');present('Badge attaché à la tenue');notify('Badge 004 · Rejoins la pointeuse.');}
    }else if(id==='clock')clock();
    else if(id==='locker'){
      if(!s.contract||s.shift!=='active')return notify('Pointe d’abord ton entrée.');
      f.dressed=true;sound('paper');notify('Tenue enfilée. Les deux postes sont dans le hall.');
    }else if(id==='bed'){
      if(sleep(s)){save();recap();}
    }else if(id==='roof'){
      modal('roof',host=>{
        let bench;
        import('./hs-shelter.js').then(({openShelter})=>{
          if(host.isConnected)bench=openShelter(host,{s,inv,save,speak,sound,close});
        }).catch(e=>{console.error(e);if(host.isConnected)close('Impossible d’ouvrir le chantier.');});
        return {key:e=>bench?.key?.(e),tick:dt=>bench?.tick?.(dt),destroy:()=>bench?.destroy?.(),back:()=>bench?.back?bench.back():close()};
      });
    }else if(id==='bus')choose('Ligne 4 · Les Ateliers','Vers Le Canal et Ville voisine\n06 h 42     12 h 12     17 h 06     18 h 42\n\nUne partie du tableau manque.',[]);
    else if(id==='poster')errand('board');
    else if(s.zone==='street'||id==='coffee')errand(id);
    else plant().use(id);
  }
  return {interact,phone,reader,useItem,talk};
}

export function nextTarget(s,inv){
  if(s.line.call&&s.safety.complete&&s.zone==='plant')return 'startA';
  if(s.canal)return canalGoal(s).id;
  const f=s.facts,guide=safetyGoal(s,inv);
  if(supplyMission(s))return errandStep(s,inv,'jo').target;
  const trial=practiceGoal(s,inv);
  if(trial)return trial.id;
  if(s.safety?.loan&&guide)return guide.id;
  const mission=errandStep(s,inv);
  if(mission)return mission.target;
  const closed=s.shift==='closed'||s.minute>=1020,unpaid=s.envelopes.some(e=>!e.collected);
  if(s.zone==='street')return closed&&!unpaid?'bed':'door';
  if(closed)return unpaid?'sylvie':'exit';
  if(!f.welcome)return 'sylvie';
  if(!s.contract)return 'bernard';
  if(!hasBadge(s))return 'badge';
  if(s.shift==='off')return 'clock';
  if(!f.dressed)return 'locker';
  return guide?.id||lineGoal(s,inv)?.id||'startA';
}
