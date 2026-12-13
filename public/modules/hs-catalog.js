import {cabinetLocations,connections,device,terminalPosition} from './ac60-hardware.js';
import {cabinetMount} from './ac60-hardware-camera.js';
import {meterTerminals} from './hs-meter-model.js';
import {terminalState} from './hs-wiring.js';

// Sources SCAC6000001G, folios électriques 1, 2, 3, 4, 7 et 10.
// Ce sont les caractéristiques du dessin, jamais une identification de marque par la forme.
const pairNO=['13','14','NO'],pairNF=['21','22','NF'];
const breakerFaults=['contact','trip'],contactorFaults=['coil','stuck','resistive','welded'];
const fuse={family:'fuse',faults:['contact','blown'],mount:'Rail',joint:'Tiroir',format:'10 × 38 mm',parts:['Cartouche aM']};
const motor={family:'breaker',faults:breakerFaults,mount:'Rail',joint:'Commande mécanique',poles:3,auxiliary:[pairNO,pairNF]};
const lift={family:'contactor',faults:[...contactorFaults,'low','short'],mount:'Rail',joint:'Armature',poles:3,auxiliary:[pairNF],coil:['A1','A2'],rating:'24 V CC',parts:['Contacteur 3P + 1 NF']};
const models={
  'sectionneur-4p':{family:'isolator',faults:['pole'],poles:4,contacts:[['N amont','N aval'],['L1','T1'],['L2','T2'],['L3','T3']],
    mount:'Flanc de l’armoire',joint:'Poignée et axe',rating:'25 A',parts:['Cadenas','Étiquette']},
  'am-2p-1':{...fuse,faults:['blown'],poles:2,rating:'1 A aM'},
  'am-2p-6':{...fuse,poles:2,rating:'6 A aM'},
  'am-3p-6':{...fuse,poles:3,rating:'6 A aM'},
  'differentiel-2p':{family:'differential',faults:breakerFaults,joint:'Levier',poles:2,rating:'6 A · 30 mA'},
  'pompe-3p':{...motor,rating:'1,8–2,5 A · 1,9 A'},
  'levage-3p':{...motor,rating:'0,75 A'},
  'securite-deux-canaux':{family:'safety',contacts:[['13','14'],['23','24'],['33','34'],['41','42']],
    rating:'Deux canaux',joint:'Réarmement surveillé'},
  'general-4p':{family:'contactor',faults:contactorFaults,poles:4,coil:['A1','A2'],joint:'Armature',auxiliary:[['53','54','NO'],['61','62','NF'],['71','72','NF']]},
  'pompe-contacteur':{family:'contactor',faults:contactorFaults,poles:3,coil:['A1','A2'],joint:'Armature'},
  'inverseur-3p':lift,
  'alimentation':{family:'supply',rating:'400 V / 24 V CC · 6 A'},
  'automate':{family:'plc',rating:'Modicon M340',mount:'Rack'},
  'variateur':{family:'drive',rating:'Convoyeur'},
  'consigne':{family:'potentiometer',joint:'Molette'},
  'repartiteur-4':{family:'terminal'},'repartiteur-2':{family:'terminal'},
  'prise-service':{family:'terminal',rating:'1P + N + T'},
  'puissance':{family:'terminal'},'commande':{family:'terminal'},
  'embase':{family:'terminal',joint:'Détrompeur',parts:['Bouchon XM1']},
  'bouchon':{family:'terminal',mount:'Embase XF1',joint:'Verrou'},
  'BMXP342020':{family:'module',mount:'Rack',rating:'CPU M340',manufacturer:'Schneider Electric',
    notice:'https://www.se.com/fr/fr/product/BMXP342020/modicon-m340-processeur-1024-e-s-tor-256-e-s-ana-1modbus-1ethernet/'},
  'BMXDDI3202K':{family:'module',mount:'Rack',rating:'32 entrées TOR',manufacturer:'Schneider Electric',
    notice:'https://www.se.com/fr/fr/product/BMXDDI3202K/modicon-x80-module-32-entr%C3%A9es-tor-24vcc/'},
  'BMXDRA1605':{family:'module',mount:'Rack',rating:'16 sorties à relais',manufacturer:'Schneider Electric',
    notice:'https://www.se.com/fr/fr/product/BMXDRA1605/modicon-x80-module-16-sorties-tor-relais-24vcc-24240vca/'},
  'ethernet-5':{family:'module',rating:'5 prises'}
};
const assignments={
  Q1:'sectionneur-4p',Q2:'am-2p-1',Q3:'differentiel-2p',Q4:'am-2p-6',Q5:'pompe-3p',Q6:'levage-3p',Q8:'am-3p-6',
  KM1:'general-4p',KM2:'pompe-contacteur',KM3:'inverseur-3p',KM4:'inverseur-3p',KA1:'securite-deux-canaux',
  U1:'alimentation',U2:'automate',U3:'variateur',R1:'consigne',
  MOD0:'BMXP342020',MOD1:'BMXDDI3202K',MOD3:'BMXDRA1605',MOD5:'ethernet-5',
  XR0:'repartiteur-4',XR2:'repartiteur-2',XP1:'prise-service',X1:'puissance',X2:'commande',XF1:'embase',XM1:'bouchon'
};
const options={Q5:'Pompe hydraulique KH50',KM2:'Pompe hydraulique KH50',Q8:'Table de transfert'};
const freeze=o=>{
  if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const v of Object.values(o))freeze(v);}
  return o;
};
export const cabinetKeys=Object.freeze([...cabinetLocations.keys(),'Q1']);

// Dimensions de la représentation et coordonnées relatives à la face, en mètres de jeu.
// La vis intérieure de X2 laisse le marquage intact. Q1 suit ses deux rangées physiques.
function position(key,i,n){
  if(key==='Q1')return [(i%4-1.5)*.04,(i<4?1:-1)*.044,-.003];
  const [x,y,z]=terminalPosition(i,n),k=cabinetMount.scale;
  const strip=key==='X2',direction=strip?(y>0?-1:1):(y>=0?1:-1);
  return [x*k,k*(strip?y+direction*.112:y),k*(strip?.2135:z+(n<=18?.0095:.007))-.048];
}
function role(m,name){
  if(m.coil?.includes(name))return 'Bobine';
  const aux=m.auxiliary.find(v=>v.slice(0,2).includes(name));
  if(aux)return 'Auxiliaire '+aux[2];
  const i=m.contacts.findIndex(pair=>pair.includes(name));
  if(i>=0)return (m.family==='safety'?'Contact ':'Pôle ')+(i+1);
  if(/^I0\./.test(name))return 'Adresse d’entrée';
  if(/^Q0\./.test(name))return 'Adresse de sortie';
  if(/^PE/.test(name))return 'Protection';
  if(m.family==='safety')return /^A/.test(name)?'Alimentation':'Circuit de surveillance';
  if(m.family==='terminal')return 'Raccordement';
  return 'Repère du folio';
}
const cache=new Map();
export function defineVariant(ref,spec,terminals,shape){
  const faults=['safety','supply','plc','drive','module'].includes(spec.family)?['output']:[];
  const m={ref,model:shape,faults,mount:'Platine',rating:'',joint:'Fixe',parts:[],poles:0,auxiliary:[],...spec};
  m.contacts??=Array.from({length:m.poles},(_,i)=>[String(i*2+1),String(i*2+2)]);
  const names=new Set(terminals);
  if(!ref||!m.family||names.size!==terminals.length)throw Error('Variante ou repérage invalide · '+ref);
  for(const pair of [...m.contacts,...m.auxiliary,...(m.coil?[m.coil]:[])])
    if(!names.has(pair[0])||!names.has(pair[1]))throw Error('Borne absente · '+ref+' '+pair.join('/'));
  m.size=shape==='Q1'?[.18,.12,.064]:shape==='X2'?[.81,.22,.056]:[.114,.089,.056];
  m.pins=terminals.map((name,i)=>({name,role:role(m,name),offset:position(shape,i,terminals.length),
    dir:shape==='X2'?(i<25?-1:1):(i<Math.ceil(terminals.length/2)?1:-1)}));
  for(const pin of m.pins)if(!['X2','Q1'].includes(shape))pin.dir=pin.offset[1]>=0?1:-1;
  return freeze(m);
}
const modelsByRef=new Map();
export function variant(key){
  if(cache.has(key))return cache.get(key);
  if(!Object.hasOwn(assignments,key))return;
  const ref=assignments[key],item=device(key);
  const original=key==='Q1'?[0,2,4,6,1,3,5,7].map(i=>item.pins[i]):item.pins;
  if(!modelsByRef.has(ref))modelsByRef.set(ref,defineVariant(ref,models[ref],original.map(p=>p.name),ref==='inverseur-3p'?'KM3':key));
  const definition=modelsByRef.get(ref);
  const nodes=new Map(meterTerminals(key,true).map(p=>[p.name,p.node]));
  const pins=definition.pins.map((p,i)=>{
    if(original[i]?.name!==p.name)throw Error('Brochage différent · '+key);
    return {...p,page:original[i].page,selectable:nodes.has(p.name),node:nodes.get(p.name)};
  });
  const result=freeze({...definition,key,label:item.label,pins,definition,source:'SCAC6000001G',pages:[...item.pages],
    option:options[key]||null,accessory:key==='XM1'});
  cache.set(key,result);
  return result;
}
export function localFace(key){
  if(key==='Q1')return [-.32,1.839,-2.116];
  const [x,y]=cabinetLocations.get(key);
  return [x-cabinetMount.x,y,-2.116];
}

// Une vue liée à la machine. Les sauvegardes ne stockent ni définition ni copie de l’état.
// "read" permet de lire la simulation en cours ou une reprise, même après un nouveau snapshot.
export function bindUnit({station,key,model,position,read,trace,pins=model.pins,inspect,mechanism=read}){
  const origin=Object.freeze([...position]);
  let terminals;
  return Object.freeze({id:station+'/'+key,station,key,definition:model,position:origin,
    get state(){return read();},get history(){return read()?.history||[];},
    get mechanism(){return mechanism();},
    get pins(){
      return terminals??=Object.freeze(pins.map(pin=>Object.freeze({...pin,
        position:Object.freeze(pin.offset.map((v,i)=>origin[i]+v)),
        get state(){return inspect?.(pin.name);},
        get links(){return trace(pin.name);}
      })));
    },
    connections(pin){return trace(pin);}
  });
}
export function cabinetUnit(s,station,key,position=localFace(key),live){
  const spec=variant(key),read=()=>live?live():s?.machines?.[station]?.state;
  if(!spec)throw Error('Repère inconnu · '+key);
  function part(m){
    if(key==='Q2')return m?.q2;
    if(key==='KM3'||key==='KM4')return m?.reverser?.[key];
    return m?.appliances?.[key];
  }
  return bindUnit({station,key,model:spec.definition,position,pins:spec.pins,
    read:()=>part(read()),
    inspect:pin=>terminalState(read(),key,pin),
    mechanism(){
      const m=read();
      if(key==='Q1')return {closed:m?.q1Closed??!s?.line?.['isolated'+station]};
      if(key==='Q6')return m?.reverser;
      if(key==='XF1')return m?.appliances?.XM1;
      return part(m);
    },
    trace(pin){
      const m=read();
      return connections(key,pin,m?.q2,m?.reverser).map(link=>({...link,station}));
    }
  });
}
