// SCAC6000001G, PDF pp. 16–17. The pneumatic drawing restarts at folio 1.
import {at,box,dot,drawLinks,figure,jump,label,line,linkGroups,part,pin} from './ac60-folios-links.js';

const dogs={
  P2:'Arrivée d’air comprimé · 0,7 MPa','0V11':'Sectionnement manuel 3/2','0Z10':'Filtre-régulateur · 0,6 MPa',
  '0V10':'Vanne de coupure pneumatique 3/2',YV10:'Électropilote de coupure de l’air',
  D1:'Mise en pression progressive · distributeur et dérivation réglable','0V0':'Distributeur 5/2 bistable des taquets',
  '1A1':'Vérin double effet du taquet droit','1A2':'Vérin double effet du taquet gauche',
  '1V1':'Régleur de débit unidirectionnel, fond droit','1V2':'Régleur de débit unidirectionnel, tige droite',
  '1V3':'Régleur de débit unidirectionnel, fond gauche','1V4':'Régleur de débit unidirectionnel, tige gauche',
  YV0:'Électropilote de sortie des taquets',YV1:'Électropilote de retrait des taquets'
};
const lift={
  '0V5':'Distributeur 5/2 bistable du vérin de course 160 mm','0V6':'Distributeur 5/2 bistable du vérin de course 100 mm',
  '0V7':'Distributeur 3/2 de déblocage','2A3':'Vérin de l’élévateur · course 160 mm','3A4':'Vérin de l’élévateur · course 100 mm',
  '2V8':'Blocage piloté du vérin 2A3','3V9':'Blocage piloté du vérin 3A4',
  '2V13':'Régleur de débit unidirectionnel du vérin 2A3','3V14':'Régleur de débit unidirectionnel du vérin 3A4',
  YV2:'Pilote de sortie de 2A3',YV3:'Pilote de rentrée de 2A3',YV4:'Pilote de sortie de 3A4',
  YV5:'Pilote de rentrée de 3A4',YV6:'Électropilote de déblocage'
};
const dogLines=[
  ['P2:arrivée','0V11:2','','M185 676V608'],
  ['0V11:1','0Z10:entrée','','M185 565V528'],
  ['0V11:3','Silencieux de 0V11','','M212 608V621'],
  ['0Z10:sortie','0V10:2','','M185 419V355'],
  ['0Z10:sortie','YV10:1','','M185 385H95V362'],
  ['YV10:2','0V10:pilote','','M95 326V313H119V334H136',null,'pilot'],
  ['0V10:3','Silencieux de 0V10','','M212 355V369'],
  ['0V10:1','D1:2','','M185 312V259'],
  ['D1:1','2-3','101','M185 160V80H427V702H1110',[315,74]],
  ['D1:1','0V0:1','101','M765 702V518',[774,680,'start']],
  ['0V0:5','2-3','102','M751 518V625H1110',[962,620]],
  ['0V0:5','Silencieux du collecteur 102','102','M751 625H460',[567,620]],
  ['0V0:3','2-3','105','M779 518V662H1110',[962,657]],
  ['0V0:3','Silencieux du collecteur 105','105','M779 662H460',[567,657]],
  ['0V0:2','1V1:entrée','103','M779 482V411H555V296',[614,405]],
  ['0V0:2','1V3:entrée','103','M779 411H861V296'],
  ['0V0:4','1V2:entrée','104','M751 482V364H658V296',[694,359]],
  ['0V0:4','1V4:entrée','104','M751 364H964V296',[825,359]],
  ['1V1:sortie','1A1:fond','','M555 236V165'],
  ['1V2:sortie','1A1:tige','','M658 236V165'],
  ['1V3:sortie','1A2:fond','','M861 236V165'],
  ['1V4:sortie','1A2:tige','','M964 236V165']
];
const dogsSpares=['YV10:3','YV10:4','YV10:5','YV10:6','YV0:pilote','YV1:pilote'];
export const dogsPneumaticGroups=linkGroups('Distribution de l’air et taquets',dogs,dogLines,dogsSpares);

const liftLines=[];
// Printed references 1-18 (left) and 2-3 (right on sheet 1) join the
// supply and the two separate exhaust galleries.
for(const [wire,y,port] of [['102',626,5],['105',660,3],['101',696,1]]){
  for(const [i,x] of [[0,236],[1,622],[2,945]]){
    if(i===2&&wire==='105')continue;
    const id=['0V5','0V6','0V7'][i];
    const p=i===2?(wire==='102'?3:1):port;
    const px=x+(i===2?(p===3?76:49):({1:63,3:77,5:49}[p]));
    const driver=i===0?'M98 '+y+'H'+px+'V534':i===1?'M'+(236+({1:63,3:77,5:49}[p]))+' '+y+'H'+px+'V534':
      'M'+(622+(wire==='102'?49:63))+' '+y+'H'+px+'V534';
    liftLines.push(['1-18',id+':'+p,wire,driver,[i===0?169:i===1?476:867,y-5]]);
  }
}
const liftColumns=[
  {valve:'0V5',pilots:['YV2','YV3'],reg:'2V13',lock:'2V8',cyl:'2A3',stroke:160,num:'202',x:236},
  {valve:'0V6',pilots:['YV4','YV5'],reg:'3V14',lock:'3V9',cyl:'3A4',stroke:100,num:'203',x:622}
];
for(const c of liftColumns){
  const x=c.x+49,r=x+100;
  liftLines.push(
    [c.valve+':4',c.reg+':entrée',c.num,`M${x} 498V386`,[x-8,449,'end']],
    [c.reg+':sortie',c.lock+':1','',`M${x} 326V280`],
    [c.lock+':2',c.cyl+':fond','',`M${x} 176V125`],
    [c.cyl+':tige','Silencieux de '+c.cyl,'',`M${r} 125V152`],
    [c.valve+':2','Bouchon de '+c.valve,'',`M${c.x+77} 498V467`],
    ['0V7:2',c.lock+':14','201',c.valve==='0V6'?'M994 498V425H562V203H615':'M562 425H176V203H229',[c.valve==='0V6'?824:391,420]]
  );
}
const liftSpares=['YV2','YV3','YV4','YV5','YV6'].map(id=>id+':pilote');
export const liftPneumaticGroups=linkGroups('Élévateur pneumatique · option KP50',lift,liftLines,liftSpares);

const circle=(x,y,r)=>`<circle class="dp-symbol" cx="${x}" cy="${y}" r="${r}"/>`;
function arrow(x1,y1,x2,y2){
  const a=Math.atan2(y2-y1,x2-x1),l=7,v=3.1;
  const xb=x2-l*Math.cos(a),yb=y2-l*Math.sin(a);
  return line(`M${x1} ${y1}L${x2} ${y2}`)+`<path fill="#253b46" d="M${x2} ${y2}L${xb-v*Math.sin(a)} ${yb+v*Math.cos(a)}L${xb+v*Math.sin(a)} ${yb-v*Math.cos(a)}Z"/>`;
}
function piloted(id,title,x,y,reverse,live){
  const svg=box(0,0,29,18)+line('M3 16L11 2M17 0v18m1 -16l7 7-7 7');
  return part(id,title,[x,y-24,30,44],label(x+14,y-6,id,'dp-pin','middle')+
    at(x,y,reverse?'<g transform="translate(29 0) scale(-1 1)">'+svg+'</g>':svg),live);
}
function slider(id,devices,x,y,five,model,simple){
  // Two real positions. The numbered ports are on the connected position;
  // the other square shows the alternative paths through the same spool.
  const p5offset={4:[49,0],2:[77,0],5:[49,36],1:[63,36],3:[77,36]};
  const p3offset={2:[49,0],1:[49,36],3:[76,36]};
  const portMap=five?p5offset:p3offset;
  const ports=Object.entries(portMap).map(([p,[dx,dy]])=>
    pin(id+':'+p,x+dx,y+dy)+(simple?'':label(x+dx+3,y+(dy?51:-5),p,'dp-pin'))).join('');
  const lanes=five?
    arrow(20,34,4,2)+arrow(36,2,36,33)+line('M3 35v-4h5')+
    arrow(49,2,49,33)+arrow(63,34,77,2)+line('M75 35v-4h5'):
    arrow(10,34,10,2)+line('M31 35v-4h5')+arrow(49,2,76,34)+line('M47 35v-4h5');
  return part(id,devices[id],[x-3,y-34,91,75],label(x+42,y-22,id,'dp-id','middle')+
    at(x,y,box(0,0,84,36)+line('M42 0v36')+lanes)+ports,model);
}
function exhaust(x,y,side=false){
  const ink=box(-6,0,12,16)+line('M-6 4h4m4 5h4m-12 5h4M-5 17l5 8 5-8z');
  return at(x,y,side?'<g transform="rotate(90)">'+ink+'</g>':ink);
}
function restrictor(x,y){
  return at(x,y,line('M-5 -9q8 9 0 18M5 -9q-8 9 0 18')+arrow(-10,9,10,-10));
}
function check(x,y){
  return at(x,y,circle(0,0,4.6)+line('M-7 1l7 8 7-8'));
}
function rate(id,devices,x,y,simple){
  const inner=box(-23,0,46,60,'dp-envelope')+line('M0 0v10m0 40v10M0 10h-13v16m0 9v15h26V10H0M13 10v12m0 16v12')+
    check(-13,29)+restrictor(13,30)+dot(0,10,'')+dot(0,50,'');
  return part(id,devices[id],[x-28,y-7,79,71],at(x,y,inner)+pin(id+':sortie',x,y)+
    pin(id+':entrée',x,y+60)+label(x+28,y+41,id,simple?'dp-note':'dp-id'));
}
function cylinder(id,devices,x,y,width,pos,simple){
  const piston=Number.isFinite(pos)?18+pos*(width-41):width*.72;
  return part(id,devices[id],[x-6,y-23,width+49,66],
    label(x,y-8,id,'dp-id')+box(x,y,width,34)+line(`M${x+piston} ${y}v34m0 -17h${width*.97}`)+
    arrow(x+piston-7,y+24,x+piston+7,y+8)+
    pin(id+':fond',x+8,y+34)+pin(id+':tige',x+width-8,y+34)+
    (simple?'':label(x+8,y+54,'fond','dp-note','end')+label(x+width-5,y+54,'tige','dp-note')));
}
function pneumaticRefs(page,x,right){
  const other=page===16?17:16,col=right?3:18,orig=right?18:3,printed=right?'2-3':'1-18';
  return [['102',page===16?625:626],['105',page===16?662:660],['101',page===16?702:696]].map(([num,y])=>
    line(right?`M${x-6} ${y-4}l6 4-6 4`:`M${x} ${y}l-9 -4v8z`)+
    jump(page,other,{wire:num,column:col,originColumn:orig},right?x+7:x-14,y+4,printed,right?'start':'end')).join('');
}
function preparation(simple,state){
  const armed=state?.controlPowered&&state.armed&&!state.estop;
  const mainValve=(id,y,manual)=>part(id,dogs[id],[118,y-24,132,72],
    label(122,y-8,id,'dp-id')+box(136,y,84,43)+line(`M178 ${y}v43`)+
    arrow(143,y+40,143,y+3)+arrow(185,y+2,212,y+40)+line(`M183 ${y+42}v-5h5`)+
    (manual?line(`M119 ${y+21}h17m-23 -7v14m-5 -14h5m-5 14h5`):line(`M220 ${y+20}l4 -8 6 16 6 -16 6 16 6 -8`))+
    pin(id+':1',185,y)+pin(id+':2',185,y+43)+pin(id+':3',212,y+43)+
    (simple?'':label(192,y-4,'1','dp-pin')+label(174,y+57,'2','dp-pin','end')+label(218,y+57,'3','dp-pin')),!manual&&armed);
  let ink=part('P2',dogs.P2,[106,662,94,34],line('M177 670l8 6-8 6z')+label(167,680,'P2','dp-id','end')+
    label(187,699,'0,7 MPa','dp-rating','end')+pin('P2:arrivée',185,676));
  ink+=mainValve('0V11',565,true)+exhaust(212,621);
  ink+=part('0Z10',dogs['0Z10'],[89,414,163,120],label(144,442,'0Z10','dp-id','end')+label(142,461,'0,6 MPa','dp-rating','end')+
    box(151,415,82,110,'dp-envelope')+at(185,419,line('M0 0v10M0 41v26M0 103v6M0 67l18 18-18 18-18-18z')+
    line('M-17 85h34','dp-link')+box(-18,10,36,31)+arrow(0,38,0,12)+line('M-18 26l-4 -5-5 11-5-11-4 5')+
    line('M18 26h8V2H0','dp-link')+line('M0 2h-19')+circle(-23,2,4.4)+line('M-25 4l4-4')+dot(0,2,''))+
    pin('0Z10:entrée',185,528)+pin('0Z10:sortie',185,419));
  ink+=mainValve('0V10',312,false)+pin('0V10:pilote',136,334)+exhaust(212,369);
  ink+=part('YV10',dogs.YV10,[9,295,99,82],label(15,309,'YV10','dp-id')+box(33,326,68,36)+
    line('M67 326v36M21 338h12v14H13v-14zm-6 12 11-12M45 361v-5h-5M94 361v-5h5')+
    arrow(62,359,62,329)+arrow(94,328,72,359)+pin('YV10:1',95,362)+pin('YV10:2',95,326)+
    pin('YV10:3',72,362)+pin('YV10:4',45,362)+pin('YV10:5',62,326)+pin('YV10:6',62,362)+
    (simple?'':[[62,322,'5'],[95,322,'2'],[45,378,'4'],[58,378,'6'],[74,378,'3'],[96,378,'1']].map(([x,y,n])=>label(x,y,n,'dp-pin','middle')).join('')),armed);
  ink+=dot(185,385,'');
  ink+=part('D1',dogs.D1,[75,138,246,128],label(105,173,'D1','dp-id')+box(105,185,115,41)+line('M162 185v41M185 160v25m0 41v33M185 193v-8m-7 8h14m-7 24v9m-7-9h14')+
    arrow(134,219,134,188)+line('M220 206l4 -8 6 16 6 -16 6 16 6 -8M185 167h110v82H185M251 167v32m0 12v38')+
    check(251,204)+restrictor(295,206)+line('M185 167H85v39h20m115 6h12v37','dp-link')+
    dot(185,167,'')+dot(185,249,'')+dot(251,167,'')+dot(251,249,'')+
    pin('D1:1',185,160)+pin('D1:2',185,259)+(simple?'':label(191,160,'1','dp-pin')+label(191,260,'2','dp-pin')));
  return ink;
}
function drawDogs(edges,endId,simple,state){
  const out=[label(36,36,'Traitement de l’air','dp-section'),label(545,36,'Taquet droit','dp-section'),
    label(852,36,'Taquet gauche','dp-section'),box(17,117,344,288,'dp-envelope'),box(448,446,723,285,'dp-envelope')];
  out.push(drawLinks(dogLines,edges,endId,simple),preparation(simple,state));
  const travel=Number.isFinite(state?.dogExtension)?1-state.dogExtension:null;
  for(const [id,x] of [['1A1',547],['1A2',853]])out.push(cylinder(id,dogs,x,131,119,travel,simple));
  for(const [i,x] of [555,658,861,964].entries())out.push(rate('1V'+(i+1),dogs,x,236,simple));
  out.push(slider('0V0',dogs,702,482,true,false,simple),piloted('YV0',dogs.YV0,673,499,false,state?.dogs==='extend'),
    piloted('YV1',dogs.YV1,786,499,true,state?.dogs==='retract'),
    label(1108,480,'Îlot pneumatique','dp-note','end'));
  [[779,411,103],[751,364,104],[751,625,102],[779,662,105],[765,702,101]].forEach(args=>out.push(dot(...args)));
  out.push(exhaust(460,625,true),exhaust(460,662,true),pneumaticRefs(16,1110,true));
  out.push(jump(16,4,{part:'YV10'},30,762,'YV10 · commande électrique (3/13)'),
    jump(16,10,{part:'YV0'},535,762,'YV0 · sortie automate (9/13)'),jump(16,10,{part:'YV1'},841,762,'YV1 · sortie automate (9/13)'));
  return figure(16,'Distribution et taquets · folio pneumatique 1/2',1190,790,out.join(''));
}
function lock(c,simple){
  const x=c.x+49;
  const ink=box(x-72,180,118,92,'dp-envelope')+box(x-44,188,77,31)+line(`M${x-6} 188v31M${x} 176v12m0 31v12M${x} 252v28`)+
    arrow(x-24,191,x-24,217)+arrow(x-24,217,x-24,191)+line(`M${x-5} 193h10m-5 -5v5m-5 21h10m-5 0v5M${x} 226h-20v9m0 9v15h20`)+
    check(x-20,240)+restrictor(x,242)+box(x-56,194,12,18)+line(`M${x-53} 196l6 7-6 7`)+
    label(x+48,200,c.lock,'dp-id')+pin(c.lock+':1',x,280)+pin(c.lock+':2',x,176)+pin(c.lock+':14',x-56,203)+
    (simple?'':label(x+8,177,'2','dp-pin')+label(x+8,280,'1','dp-pin')+label(x-61,196,'14','dp-pin','end'));
  return part(c.lock,lift[c.lock],[x-75,169,157,117],ink);
}
function drawLift(edges,endId,simple){
  const out=[label(46,34,'Élévateur pneumatique · option KP50','dp-section'),
    box(50,453,1058,272,'dp-envelope'),label(874,479,'Îlot pneumatique','dp-note','end'),
    drawLinks(liftLines,edges,endId,simple)];
  for(const c of liftColumns){
    const x=c.x+49;
    out.push(label(x-8,57,'Course '+c.stroke+' mm','dp-rating'),cylinder(c.cyl,lift,x-8,91,116,null,simple),
      exhaust(x+100,152),lock(c,simple),rate(c.reg,lift,x,326,simple),
      slider(c.valve,lift,c.x,498,true,false,simple),piloted(c.pilots[0],lift[c.pilots[0]],c.x-29,515,false,false),
      piloted(c.pilots[1],lift[c.pilots[1]],c.x+84,515,true,false),line(`M${c.x+71} 461l12 12m0 -12l-12 12`));
    for(const [port,y,num] of [[49,626,102],[77,660,105],[63,696,101]]){
      if(!(c.valve==='0V6'&&num===105))out.push(dot(c.x+port,y,num));
    }
  }
  out.push(slider('0V7',lift,945,498,false,false,simple),piloted('YV6',lift.YV6,916,515,false,false),
    dot(562,425,201),pneumaticRefs(17,98,false));
  out.push(jump(17,10,{part:'YV2'},50,758,'YV2 à YV6 · sorties automate (9/13)'),
    label(577,758,'Option constructeur · mouvement des vérins KP50 documenté','dp-note'));
  return figure(17,'Élévateur KP50 · folio pneumatique 2/2',1140,785,out.join(''));
}
export function drawAc60Pneumatic(page,edges,endId,simple,state){
  return page===16?drawDogs(edges,endId,simple,state):drawLift(edges,endId,simple);
}
