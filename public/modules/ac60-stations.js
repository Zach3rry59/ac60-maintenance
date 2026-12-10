import {AC60DiagnosticModel as circuit} from './ac60-electrical.js';

const parts=[
  ['feed-wire','Fil 908','FEED_OUT','LI1','wire'],['eject-wire','Fil 909','EJECT_OUT','LI2','wire'],
  ['up-wire','Fil 1002','U_LIMIT_OUT','U_LOCK_IN','wire'],['down-wire','Fil 1005','D_LIMIT_OUT','D_LOCK_IN','wire'],
  ['up-coil','Bobine KM3','U_A1','U_A2','coil'],['down-coil','Bobine KM4','D_A1','D_A2','coil'],
  ['extend-coil','Électrovanne YV0','YV0_A','YV0_B','coil'],['retract-coil','Électrovanne YV1','YV1_A','YV1_B','coil'],
  ['q2-fuse','Fusible Q2','Q2_IN','Q2_OUT','fuse'],['q4-fuse','Fusible Q4','Q4_IN','Q4_OUT','fuse'],
  ['s4-contact','Contact S4','S4_IN','S4_OUT','contact'],['s6-contact','Contact S6','S6_IN','S6_OUT','contact'],
  ['s7-contact','Contact S7','S6_OUT','KA1_IN1','contact'],
  ['up-supply-wire','Fil 1001','U_OUT','U_LIMIT_IN','wire'],['down-supply-wire','Fil 1004','D_OUT','D_LIMIT_IN','wire'],
  ['up-interlock','Auxiliaire KM4 21–22','U_LOCK_IN','U_A1','contact'],['down-interlock','Auxiliaire KM3 21–22','D_LOCK_IN','D_A1','contact'],
  ['up-limit','Fin de course S9','U_LIMIT_IN','U_LIMIT_OUT','contact'],['down-limit','Fin de course S11','D_LIMIT_IN','D_LIMIT_OUT','contact']
];
export const equipment=parts.map(([id,name,a,b,type])=>({id,name,a,b,type,...circuit.fault(id)}));
export const operators=['Jo','Inès','Malik','Léa','Sam','Nora','Hugo','Maya','Luis','Zoé'];
export const machineName=id=>'AC60-'+String(id).padStart(2,'0');
export const coffeeAt=90;
export const operatorLocation=m=>m.coffee>=.999?'Au café':m.coffee>.001?(m.order?'Vers le café':'Retour au poste'):'Au pupitre';
const lines={
  normal:['La prochaine palette est prête.','Regarde les rouleaux, la cadence est régulière.','Je surveille la sortie.','Le magasin a encore de la place.','Un cycle propre, ça fait plaisir.','Je te fais signe au prochain arrêt.'],
  symptom:['Ça s’est produit en plein cycle.','Je te montre où elle s’est arrêtée.','J’ai laissé les commandes comme elles étaient.','Écoute, elle ne fait plus son bruit habituel.','Le dernier cycle est allé au bout.','Je te laisse vérifier, je reste à côté.'],
  wait:['Le quai attend nos palettes. Tu as une piste ?','Toujours arrêté ici. Je garde la zone libre.','Je préviens l’expédition qu’on prend du retard.','J’ai laissé la palette comme elle était.','La pile en amont commence à monter.','Tu veux que je reste pour l’essai ?'],
  coffee:['Je vais au café. Préviens-moi quand ça repart.','Je passe au distributeur, je reste à portée de voix.','J’ai coupé ma pause en deux. Je prends enfin mon café.','On se retrouve ici pour le premier cycle.','Je vais chercher un gobelet. Tu sais où me trouver.','Je garde la tablette sur moi au coin café.'],
  test:['Je regarde la sortie pendant ton essai.','On la suit jusqu’au bout, cette palette.','Je reprends la production après ce cycle.','La voie est libre pour l’essai.']
};
export function reply(m,kind){
  if(kind==='symptom'&&m.order?.reaction)return m.order.reaction;
  const pool=lines[kind];m.chat=(m.chat??m.id)+1;return pool[m.chat%pool.length];
}
