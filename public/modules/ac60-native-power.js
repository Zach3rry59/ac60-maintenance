import {motorSafetyFolios} from './ac60-folios-power.js';
// SCAC6000001G, PDF pp. 2–4 et 16–17. Les numéros des folios imprimés
// diffèrent des index du fichier PDF. Chaque ligne décrit un chemin continu ;
// les bornes d'entrée et de sortie d'un organe sont séparées par une flèche.
const n=(id,pin,name='')=>[id,String(pin),name];
const ref=(pin,name)=>n('',pin,name);
const row=(label,points,wires)=>({label,points,wires:wires.map(String)});
const group=(title,rows)=>({title,rows});
const distribution=[
  group('Sectionnement général · quatre pôles', ['N','L1','L2','L3'].map((ph,i)=>{
    const aval=['N','T1','T2','T3'][i], renvoi=['124','125','126','127'][i];
    return row(ph,[ref(ph,'Réseau'),n('Q1',ph+' → '+aval,'Sectionneur 25 A'),
      n('KM1',(2*i+1)+' → '+(2*i+2),'Contacteur général'),n('XR0',ph,'Répartition'),ref('2-1','Renvoi puissance')],
      [101+i,[105,106,107,116][i],renvoi,renvoi]);
  })),
  group('Départs en amont du contacteur KM1',[
    row('Primaire 400 V · L1',[n('Q1','T1'),n('Q2','3 → 4','Fusible 1 A'),n('U1','~ droite','Alimentation 400 V / 24 V CC')],[106,120]),
    row('Primaire 400 V · L2',[n('Q1','T2'),n('Q2','1 → 2','Fusible 1 A'),n('U1','~ gauche','Alimentation 400 V / 24 V CC')],[107,119]),
    row('Prise 230 V · neutre',[n('Q1','N aval'),n('Q3','1 → 2','Protection 6 A, 30 mA'),n('XP1','N','Prise 1P+N+T')],[105,115]),
    row('Prise 230 V · phase',[n('Q1','T3'),n('Q3','3 → 4','Protection 6 A, 30 mA'),n('XP1','phase','Prise 1P+N+T')],[116,118])
  ]),
  group('Distribution continue · automate, réseau et pupitre', [
    ...[['+','111','+','V2+'],['−','112','0 V','V2−']].flatMap(([pin,wire,api,hub])=>[
      row('Alimentation '+pin,[n('U1',pin),n('XR2',wire),ref('2-3','Renvoi distribution')],[wire,wire]),
      row('Alimentation automate',[n('XR2',wire),n('U2',api,'Automate programmable')],[wire]),
      row('Alimentation du hub',[n('XR2',wire),n('MOD5',hub,'Hub Ethernet')],[wire]),
      row('Pupitre opérateur',[n('XR2',wire),n('MOD.2',pin,'Terminal opérateur')],[wire])
    ]),
    row('Pont du hub',[n('MOD5','V2+'),n('MOD5','V1+')],['']),
    row('Autre entrée 0 V du hub',[n('XR2','112'),n('MOD5','V1−')],['112'])
  ]),
  group('Protection et liaison du commun à la terre',[
    row('Arrivée PE',[ref('PE','Réseau'),ref('⏚','Protection de l’armoire')],['PE']),
    row('Liaison 0 V à la terre',[n('U1','−','Négatif de la sortie 24 V'),n('U1','PE','Borne de protection'),ref('⏚','Terre de protection')],['','PE']),
    ...['U2','MOD5','MOD.2'].map(id=>row('Terre de '+id,[n(id,'PE'),ref('⏚','Terre de protection')],['PE']))
  ]),
  group('Verrine de signalisation · câble W29',[
    row('Sous tension',[n('XR2','111'),n('X2','55'),n('H1','X1 → X2','Voyant blanc'),n('X2','58'),n('XR2','112')],['111','111','112','112']),
    row('Arrêt d’urgence',[n('XR2','111'),n('KM1','71 → 72','Contact NF'),n('X2','56'),n('H2','X1 → X2','Voyant rouge'),n('X2','58')],['111','121','121','112']),
    row('Marche',[ref('10-18','Renvoi commande'),n('X2','57'),n('H3','X1 → X2','Voyant vert'),n('X2','58')],['1012','1012','112'])
  ])
];
import {networkGroups} from './ac60-folios-network.js';
import {dogsPneumaticGroups,liftPneumaticGroups} from './ac60-folios-pneumatic.js';
export const powerFolios={2:distribution,...motorSafetyFolios,5:networkGroups,16:dogsPneumaticGroups,17:liftPneumaticGroups};
