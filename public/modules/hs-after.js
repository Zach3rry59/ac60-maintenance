import {post} from './hs-wallet.js';
import {hasBadge} from './hs-personal.js';

// Une R16 déjà conclue avait révélé sa fin. Son joueur peut rejoindre la scène
// immédiatement. Les nouveaux dossiers attendent le réveil au 17.
export const morningChoice=c=>c?.choice&&(!c.morning||c.morning.woke)?c.choice:null;
const state=c=>c.morning??={woke:true,seen:false};
const sms=(s,text,from='Inès')=>s.messages.push({day:s.day,minute:Math.floor(s.minute),from,text});
export function sendCase(s,choice){
  const c=s.canal;
  c.choice=choice;
  c.morning={day:s.day,woke:false,seen:false};
  sms(s,'Dossier 004 reçu. J’ai la signature du destinataire. Va dormir au 17, je te rappelle demain.');
}
export function wakeCase(s){
  const c=s.canal,m=c.morning;
  if(!c.choice||!m||m.woke||s.day<=m.day)return false;
  m.woke=true;
  sms(s,c.choice==='public'?'Chez Nina, le patron de la brasserie a raflé les journaux. Regarde sous le comptoir.':
    'Malik et les autres sont à table au bord de l’eau, côté 17. Ils ont quelque chose à te montrer.');
  return true;
}
export function meetTeam(s,id){
  const c=s.canal,ending=morningChoice(c);
  if(!ending||c.site||s.zone!=='street'||id!==(ending==='public'?'courrier':'malik'))return false;
  const m=state(c);
  if(!m.seen){
    m.seen=true;
    sms(s,'Si une vraie vacation de nuit te tente, retrouve-moi au pont. Cette fois, la pointeuse sait lire.');
  }
  return true;
}

export const nightOpen=c=>!!c?.morning?.night&&c.morning.night!=='done';
export function acceptNight(s){
  const c=s.canal,m=c?.morning;
  if(!morningChoice(c)||c.site||s.zone!=='street'||!m?.seen||m.night||c.active)return false;
  m.night='badge';
  s.minute=1320;
  sms(s,'Froid des Docks · Le double des pointages sort de travers. Passe ton badge à la borne d’accueil. Jo t’attend.');
  return true;
}
const tasks={
  badge:['nightClock','Passe ton badge à la pointeuse de l’accueil.'],
  read:['nightJo','Montre ton reçu à Jo.'],
  open:['nightClock','Ouvre le volet bleu de la pointeuse.'],
  align:['nightGuide','Ramène le guide orange contre la bande du double.'],
  close:['nightClock','Referme le volet bleu.'],
  test:['nightClock','Imprime un double pour vérifier le centrage.']
};
export function nightGoal(s){
  const c=s.canal;
  if(!c?.choice)return;
  const g=(id,text,title='La treizième nuit')=>({id,title,text});
  if(c.site){
    if(c.site!=='froid'||!nightOpen(c)||s.safety.loan)return;
    return g(...tasks[c.morning.night]);
  }
  if(!morningChoice(c))return g('bed','Le dossier est parti. Dors au 17 pour passer au lendemain.','Accusé de réception');
  if(!c.morning?.seen)return c.choice==='public'?
    g('courrier','Chez Nina, un exemplaire dépasse sous le comptoir.','La une du Canal'):
    g('malik','Retrouve Malik à la table, sur le quai du 17.','Les douze enveloppes');
  if(!c.morning.night)return g('ines','Inès a une proposition au pont. La vacation est facultative.');
  if(nightOpen(c))return g('froid','Rejoins Jo à l’accueil de Froid des Docks.');
  if(s.minute>=1320)return g('bed','Vacation payée. Rentre au 17 quand tu veux.');
}
export const nightLabels={
  badge:'Pointeuse · Présenter mon badge',read:'Montrer mon reçu à Jo',open:'Soulever le volet bleu',
  align:'Recentrer le guide orange',close:'Rabattre le volet bleu',test:'Tester le double'
};
export function nightAction(s,id){
  const c=s.canal,m=c?.morning;
  if(c?.site!=='froid'||s.zone!=='plant'||!nightOpen(c)||tasks[m.night][0]!==id)return;
  if(s.line.hands?.length||s.safety.loan)return 'Libère tes mains et restitue la trousse avant le pointage.';
  switch(m.night){
    case 'badge':
      if(!hasBadge(s)||!s.contract)return 'Badge 004 requis.';
      m.receipt={name:s.contract.name,day:s.day,minute:Math.floor(s.minute)};
      m.night='read';
      sms(s,'004 · '+m.receipt.name+' · Entrée à Froid des Docks.','Pointeuse');
      return '004 · '+m.receipt.name+' · Reçu imprimé.';
    case 'read':
      m.night='open';
      return 'Jo · Ah bah ça y est. Pour la première fois, vous êtes arrivés ensemble.';
    case 'open':m.night='align';return 'Le guide a glissé. La bande du double tire de biais.';
    case 'align':m.night='close';return 'Le guide est au cran. La bande est droite.';
    case 'close':m.night='test';return 'Volet fermé. Vérifie le double.';
    case 'test':
      if(!post(s,{id:'canal/nuit13',kind:'wage',amount:1200,label:'Froid des Docks · Vacation de nuit'}))return;
      m.night='done';
      sms(s,'Double reçu, bien centré. Tes 12 € sont versés. Merci pour la nuit !');
      return 'Double centré · Vacation payée, 12 €. Jo a demandé un double de dessert.';
  }
}
