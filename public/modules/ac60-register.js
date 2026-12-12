import {devices,sections,connections} from './ac60-hardware.js';
import {ac60ProbeForTerminal,ac60Observation} from './ac60-workshop-state.js';
import {dossier} from './ac60-original.js';
import {createSimulation} from './ac60-simulation.js';
const state=createSimulation().state;
const operations={'0Z10':'Cadran aval gradué de 0 à 8 bar, modèle à deux états, lecture sans purge',KA1:'Contacteur auxiliaire, silhouette distincte des contacteurs tripolaires',KM3:'Déconnexion, déclipsage, examen recto verso, dépose et remplacement sur le rail',KM4:'Déconnexion, fixation et remplacement sur le rail',Q6:'Réarmement après déclenchement dans le parcours Levage',Q1:'Séparer, condamner et remettre sous tension',S2:'Ouvrir ou fermer la porte gauche',S3:'Ouvrir ou fermer la porte droite',S4:'Enclencher ou libérer l’arrêt d’urgence',S5:'Réarmer',S6:'Enclencher ou libérer l’arrêt d’urgence',S7:'Enclencher ou libérer l’arrêt d’urgence',S8:'Tourner sur II pneumatique, 0 électrique ou I hydraulique', '0V11':'Isoler et condamner l’arrivée d’air',Q2:'Ouvrir le tiroir, desserrer les vis, déposer les fils, libérer le clip DIN puis déposer le support'};
const repairs={Q2:'Manipulation libre des deux cartouches, du support bipolaire et des quatre conducteurs',Q4:'Cartouche, séquence guidée',KM3:'Bobine montée et auxiliaire 21–22, séquences guidées',KM4:'Bobine descente et auxiliaire 21–22, séquences guidées',U3:'Conducteurs 908 et 909, séquences guidées',X2:'Conducteurs 1001, 1002, 1004 et 1005, séquences guidées',YV0:'Bobine, séquence guidée',YV1:'Bobine, séquence guidée',S4:'Contact, séquence guidée',S6:'Contact, séquence guidée',S7:'Contact, séquence guidée',S9:'Contact de fin de course, séquence guidée',S11:'Contact de fin de course, séquence guidée'};
const note={Q5:'Départ de pompe hydraulique optionnel',KM2:'Contacteur de pompe hydraulique optionnel',Q8:'Départ optionnel de la table',XF1:'Interface de la table optionnelle et boucle de réarmement',XM1:'Bouchon pour la boucle de réarmement',S1:'Option supervision',YV7:'Emplacement sans commande amont'};
const place=document.querySelector('#items'),input=document.querySelector('#find');
function add(parent,tag,value){const el=document.createElement(tag);el.textContent=value;parent.append(el);return el;}
function fill(card,d){
  const option=['kh','kp'].includes(d.section),stateLabel=ac60Observation(d.id,state,d.pages[0]);
  add(card,'p','Objet 3D · '+d.id+' · '+sections[d.section]);
  add(card,'p','Inspection · repère, bornes ou orifices et suivi des liaisons');
  const contactor=['KM3','KM4'].includes(d.id);
  add(card,'p','Déconnexion · '+(d.id==='Q2'?'4 extrémités libres':contactor?'10 extrémités libres dans le parcours Levage':repairs[d.id]?'Geste dans la séquence guidée':'Aucune déconnexion disponible'));
  add(card,'p',note[d.id]||(option?'Option documentaire':sections[d.section]));
  add(card,'p','Manœuvre · '+(operations[d.id]||'Observation et suivi des liaisons'));
  add(card,'p','Remplacement · '+((contactor?'Contacteur tripolaire, clip DIN, bobine et auxiliaire solidaires dans le parcours Levage':repairs[d.id])||'Aucune intervention de remplacement dans cette version'));
  add(card,'p','Retour de simulation · '+(option?'Consultation du kit optionnel':contactor?'L’état de la bobine commande ensemble les trois pôles et le NF du sens opposé. Le câblage et Q6 conditionnent la réponse du moteur.':stateLabel?'État du poste (exemple au repos : '+stateLabel+')':d.id==='U1'?'Sortie 24 V calculée à partir du câblage de Q2':d.id==='Q2'?'Continuité par pôle, état des cartouches et des serrages':'Repérage et connexions documentaires ou mesure sur les points indiqués'));
  const refs=add(card,'p','Folios constructeur · ');
  for(const n of d.pages){const a=add(refs,'a',n>15?'Pneu. '+(n-15):'Élec. '+(n-1));a.href=dossier+'#page='+n;a.target='_blank';a.rel='noopener';}
  const table=add(card,'table',''),head=table.createTHead().insertRow();for(const t of ['Borne / orifice','Fil ou tube → destination','Multimètre du jeu'])add(head,'th',t);
  const body=table.createTBody();for(const p of d.pins){const row=body.insertRow(),term=/^[IQ]0\./.test(p.name)?p.name:d.id+':'+p.name;
    const dest=[...new Set(connections(d.id,p.name).map(l=>(l.wire||'Liaison sans numéro')+' → '+l.other))];
    for(const v of [p.name,dest.join('  /  ')||'Réserve ou liaison non décrite',!option&&ac60ProbeForTerminal(p.page,term)?'Point de mesure':'—'])add(row,'td',v);
  }
}
function draw(){
  place.replaceChildren();const search=input.value.trim().toLocaleLowerCase('fr');
  for(const [zone,name] of Object.entries(sections)){
    const parts=devices.filter(d=>d.section===zone&&(d.id+' '+d.label).toLocaleLowerCase('fr').includes(search));
    if(!parts.length)continue;add(place,'h2',name);
    for(const d of parts){const card=add(place,'details','');add(card,'summary',d.id+' · '+d.label);card.ontoggle=()=>{if(card.open&&!card.querySelector('table'))fill(card,d);};}
  }
  if(!place.children.length)add(place,'p','Aucun appareil correspondant.');
}
input.oninput=draw;draw();
