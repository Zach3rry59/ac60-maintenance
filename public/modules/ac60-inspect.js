// The original folios specify the electrical connections. The open cabinet
// arranges their real device identifiers on DIN rails for inspection.
const rows=[
  ['Q2','Q3','Q4','Q5','Q6','Q8'],
  ['U1','U2','U3','KA1','KM1'],
  ['KM2','KM3','KM4','MOD5','R1'],
  ['API0','API1','MOD1','MOD3'],
  ['X1','X2','XF1']
];
const families={Q:'Protection',U:'Alimentation ou variateur',KA:'Relais',KM:'Contacteur',MOD:'Module',API:'Automate',R:'Réglage',X:'Bornier',XF:'Connecteur'};
export const cabinetParts=rows.flatMap((ids,row)=>ids.map((id,i)=>({
  id,family:id.match(/^[A-Z]+/)[0],p:[-2.285+(i-(ids.length-1)/2)*.145,1.67-row*.203,.733],
})));
const parts=new Map(cabinetParts.map(p=>[p.id,p]));
export function insideDevice(id){
  if(parts.has(id))return parts.get(id);
  if(/^I0\.|^Q0\.|^Y\d+$/.test(id))return parts.get(id.startsWith('I')?'MOD1':'MOD3');
  if(/^XF1\./.test(id))return parts.get('XF1');
  if(/^WS\d+|^H07/.test(id))return parts.get('X2');
  return null;
}
const taquetR=[-1.34,1.59,.66],taquetL=[-.23,1.59,-.66];
const external={
  Q1:['Sectionneur du pupitre',[-2.08,1.21,.93]],S4:['Arrêt d’urgence du pupitre',[-2.50,1.21,.94]],S5:['Réarmement du pupitre',[-2.30,1.21,.87]],
  H1:['Voyant blanc',[-2.52,2.38,.255]],H2:['Voyant rouge',[-2.52,2.28,.255]],H3:['Voyant vert',[-2.52,2.20,.255]],
  'MOD.2':['Terminal opérateur du pupitre',[-2.26,1.36,.91]],
  B1:['Détecteur du taquet gauche sorti',[-.23,1.62,-.74]],B2:['Détecteur du taquet droit sorti',[-1.34,1.62,.74]],
  B3:['Détecteur du taquet gauche escamoté',[-.23,1.62,-.63]],B4:['Détecteur du taquet droit escamoté',[-1.34,1.62,.63]],
  B5:['Présence sous l’élévateur',[-.76,1.14,-.877]],B6:['Présence en sortie de convoyeur',[2.55,1.14,-.877]],
  M1:['Motoréducteur du convoyeur',[1.71,.66,.97]],M2:['Zone du groupe hydraulique optionnel',[-.27,.64,-.58]],M3:['Entraînement de l’élévateur électrique',[-.8,.92,.35]],Y1:['Frein du moteur de levage',[-.8,.90,.35]],
  '1A1':['Vérin du taquet droit',taquetR],'1A2':['Vérin du taquet gauche',taquetL],
  '2A3':['Vérin élévateur optionnel (course 160 mm)',[-1.42,.80,.45]],'3A4':['Vérin élévateur optionnel (course 100 mm)',[-.16,.73,.45]],
  '4A5':['Zone de l’élévateur hydraulique optionnel',[-.27,1.01,-.58]],
  S1:['Sélecteur de l’option supervision, zone du pupitre',[-2.29,1.27,.80]],
  S2:['Contact de la porte gauche',[-1.74,1.94,.83]],S3:['Contact de la porte droite',[.115,1.91,.854]],
  S6:['Arrêt d’urgence droit, zone de la machine',[.19,1.53,.84]],S7:['Arrêt d’urgence gauche, zone de la machine',[-1.73,1.53,.84]],
  S8:['Commutateur de version de motorisation, zone du pupitre',[-2.29,1.27,.80]],
  S9:['Position haute de l’élévateur',[-.22,2.67,-.58]],S10:['Position intermédiaire de l’élévateur',[-.22,1.62,-.58]],S11:['Position basse de l’élévateur',[-.22,.71,-.58]],
  YV10:['Électropilote de mise en pression',[-.98,.82,.92]],
  YV8:['Pilote du groupe hydraulique optionnel',[-.49,.62,-.43]],YV9:['Pilote du groupe hydraulique optionnel',[-.19,.62,-.43]],
  YV0:['Pilote de sortie des taquets',[-.78,.74,1.03]],YV1:['Pilote de retrait des taquets',[-.54,.74,1.03]],
};
export function sourceTargets(marks,additional,page){
  const present=new Set(marks.map(m=>m.id));
  const targets=new Map(additional.filter(row=>present.has(row[0])).map(row=>[row[0],row]));
  for(const {id,label} of marks){
    if(targets.has(id))continue;
    let owner;
    if(page===2&&/^T[123]$/.test(id))owner='Q1';
    if(page===2&&/^V[12]$/.test(id))owner='MOD5';
    if(page===3&&/^[UVW]2$/.test(id))owner='M3';
    if(page===4&&/^T[1-4]$/.test(id))owner='KA1';
    if(owner){targets.set(id,[id,'Borne '+id+' de '+owner,parts.get(owner)?.p||external[owner][1],owner]);continue;}
    const component=insideDevice(id);
    if(component){
      const name=id===component.id?families[component.family]+' en armoire':id.match(/^WS|^H07/)?'Liaison du faisceau ; zone de raccordement':
        /^XF1\./.test(id)?'Broche du connecteur XF1':'Voie du module '+component.id;
      targets.set(id,[id,name,component.p]);
    }else if(external[id])targets.set(id,[id,...external[id]]);
    else if(/^YV[2-9]$/.test(id)){
      const i=Number(id.slice(2))-2;
      targets.set(id,[id,'Électropilote de l’option raccordée',[-1.34+.31*Math.floor(i/2)+(i%2?.085:-.085),.49,.99]]);
    }else if(/^B(?:7|8|9|10)$/.test(id)){
      const x=Number(id.slice(1))<=8?-1.42:-.16;
      targets.set(id,[id,'Détecteur du vérin optionnel',[x,Number(id.slice(1))%2?.86:.64,.45]]);
    }else if(/^S[123]$/.test(id))targets.set(id,[id,'Organe de commande ou de sécurité du folio ; zone opérateur',[-2.29,1.25,.84]]);
    else {
      // The folio identifies its terminal, not a measured XYZ for this
      // accessory or connector. Inspect the containing zone only.
      const owner=id==='XM1'?'XF1':page===2&&/^XR/.test(id)?'X1':'X2';
      targets.set(id,[id,(label||id)+' · zone de raccordement en armoire (implantation non cotée)',parts.get(owner).p,owner]);
    }
  }
  return [...targets.values()].map(row=>{
    const item=insideDevice(row[3]||row[0]);return item?[row[0],row[1],item.p,row[3]]:row;
  });
}
