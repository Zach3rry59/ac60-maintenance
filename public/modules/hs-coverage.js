import {cabinetKeys,variant} from './hs-catalog.js';
import {connections,devices} from './ac60-hardware.js';
import {dock} from './hs-quai.js';

// Périmètre du jeu en carrière et en libre. Les exercices spécialisés ont leur propre registre.
// Une possibilité de défaut du modèle n'est pas la promesse d'une mission dédiée.
const drawer='Ouvrir le tiroir commun, extraire et présenter chaque cartouche.';
const cart='Logement vide, cartouche fondue ou calibre différent du folio.';
const levage=['Libérer le clip et déposer le corps une fois les fils garés.','Contacteur tripolaire compatible.','Bobine coupée, résistance faible, armature ou contact défaillant.','Montée et descente partagent le verrouillage. Les spires et les arcs ne sont pas simulés.'];
const breaker=['Manœuvrer la commande et distinguer le déclenchement.','','Déclenchement, contact ouvert.'];
const paired=['Manœuvrer le bouchon solidaire de son attache.','','Boucle de réarmement ouverte.'];
const led='Observer les témoins et les connexions.';
const fault='Défaut de sortie simulé.';
const scope={
  Q1:['Tourner la commande latérale, poser ou reprendre le cadenas et l’étiquette.','','Perte de continuité sur un pôle.','La position de poignée est commune au flanc et au bloc. Pas de cinématique de rupture de l’axe.'],
  Q2:[drawer,'Deux cartouches 10 × 38 mm.',cart+' Fusion sur court-circuit de montage prévu par le jeu.','Pas de courbe de fusion. La dépose du support complet appartient à l’entraînement.'],
  Q3:[...breaker,'Pas de calcul du courant de fuite ou du temps de déclenchement.'],
  Q4:[drawer,'Deux cartouches 10 × 38 mm.',cart+' Défaut du support.','Départ du variateur. Pas de modèle thermique.'],
  Q5:[...breaker,'Le circuit de contrôle est représenté. La pompe hydraulique reste une option.'],
  Q6:[...breaker,'Retour auxiliaire et alimentation du bloc inverseur. Pas de calcul thermique.'],
  Q8:[drawer,'Trois cartouches 10 × 38 mm.',cart+' Défaut du support.','Le bornier aval est représenté. Aucune table industrielle additionnelle.'],
  KM1:['Observer l’armature et la commande.','','Bobine, armature ou contact défectueux.','Le module de protection de la bobine est non linéaire. Pas de mesure en Ω de cette bobine ni de dépose du corps général.'],
  KM2:['Observer le départ de pompe.','','Bobine, armature ou contact défectueux.','Aucun ordre hydraulique en configuration électrique KE50.'],
  KM3:levage,KM4:levage,
  KA1:['Observer le retour de la chaîne de sécurité.','','Sortie indisponible.','Relais de sécurité à deux canaux. Le réarmement dépend de la boucle surveillée. Pas de substitution par le contacteur auxiliaire du banc.'],
  U1:[led,'',fault,'Alimentation simplifiée à valeurs nominales. Pas de redressement ou d’ondulation simulés.'],
  U2:[led,'',fault,'État de l’automate dans la logique du jeu. Aucun programme constructeur exécuté.'],
  U3:[led,'',fault+' Liaisons 908 et 909.','Sens et disponibilité du convoyeur. Pas de forme d’onde moteur.'],
  R1:['Tourner la molette de consigne.','','','Réglage discret, modèle linéaire de 10 kΩ choisi pour le jeu. Aucun étalonnage constructeur.'],
  MOD0:[led,'',fault,'Processeur identifié au folio réseau. Le port seul ne forme pas une paire. Il ne fournit aucune mesure analogique.'],
  MOD1:[led,'',fault,'Les adresses des 32 entrées et les liaisons de câbles du dessin sont des points de jeu. Le connecteur réel n’est pas reproduit broche à broche.'],
  MOD3:[led,'',fault,'16 sorties à relais. Le nombre de repères inclut les adresses et les communs, sans équivalence directe avec le nombre de vis.'],
  MOD5:[led,'',fault,'Cinq ports au dessin, sans simulation du trafic Ethernet. Les deux sorties de défaut Flt ne sont pas transcrites sur la façade.'],
  XR0:['Suivre les départs de puissance.','','','Répartition du neutre et des trois phases. Aucun pont mobile.'],
  XR2:['Suivre les deux potentiels distribués.','','','Répartition sur 111 et 112. Aucun pont mobile.'],
  XP1:['Observer les deux points de jeu.','','','Le symbole de terre figure au dossier. Aucun contrôle du conducteur de protection n’est proposé ici.'],
  X1:['Suivre les trois groupes de départs.','','','Les groupes 1–3 et 7–9 rejoignent des équipements optionnels.'],
  X2:['Lire les bagues et suivre les renvois.','','','73 repères de jeu. Deux vis dessinées par repère, un seul point ciblé. Aucun pont mobile.'],
  XF1:[...paired,'Les positions 9 et 10 concernent la boucle. Le transfert optionnel reste documentaire.'],
  XM1:[...paired,'L’attache reste sur place. Aucun autre bouchon disponible.']
};
const bySection={pulpit:'Pupitre',air:'Air et taquets',field:'Terrain',kp:'Option KP50',kh:'Option KH50'};
const commands={
  Q1:'Poignée et condamnation',Q2:'Tiroir et cartouches',Q3:'Levier',Q4:'Tiroir et cartouches',
  Q5:'Levier',Q6:'Levier',Q8:'Tiroir et cartouches',KM3:'Fixation et corps',KM4:'Fixation et corps',
  R1:'Molette',XM1:'Bouchon',XF1:'Bouchon'
};
const leads=new Set(['Q2','KM3','KM4']);
export function capability(key){
  const [gesture,spare,failure,limit]=scope[key];
  return {control:commands[key]||'',repinnable:leads.has(key),gesture,replaceable:!!spare,spare:spare||'Corps non remplaçable.',failure,limit};
}
export function cabinetRow(station,key){
  const d=variant(key);
  const pins=d.pins.map(p=>({...p,links:connections(key,p.name).map(l=>({...l,station}))}));
  return {station,id:station+'/'+key,key,label:d.label,variant:d,group:d.option?'Départ optionnel':d.accessory?'Accessoire':'Appareil',
    pins,targets:pins.filter(p=>p.selectable).length,points:pins.filter(p=>p.node).length,...capability(key)};
}
export function stationScope(station){
  if(!['A','B'].includes(station))throw Error('Poste inconnu');
  const units=cabinetKeys.map(key=>cabinetRow(station,key));
  const local=station==='B'?dock():null;
  const extensions=(local?.folios||[]).map(f=>({
    page:f.page,title:f.title,links:f.links.map((action,i)=>{
      const [from,to]=f.path.slice(i,i+2).map(key=>local.components.find(c=>c.key===key));
      return {from,to,action};
    })
  }));
  const outside=devices.filter(d=>!cabinetKeys.includes(d.id)).map(d=>({
    key:d.id,id:station+'/'+d.id,label:d.label,group:bySection[d.section],pages:d.pages,
    status:['kp','kh'].includes(d.section)||['S1','YV7'].includes(d.id)?'Option ou réserve':
      ['S4','S5','MOD.2'].includes(d.id)?'Commande du pupitre':
      ['M1','M3','B5','B6','S9','S11','YV0','YV1','1A1','1A2'].includes(d.id)?'Fonction dans le cycle':
      d.id==='0V11'&&station==='A'?'Commande d’air A':'Dossier de référence'
  }));
  return {station,units,extensions,outside,pins:units.reduce((n,r)=>n+r.pins.length,0),targets:units.reduce((n,r)=>n+r.targets,0),points:units.reduce((n,r)=>n+r.points,0)};
}
