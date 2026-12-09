import {otherEnd} from './ac60-q2.js';
// SCAC6000001G, PDF p. 2, folio électrique imprimé 1/13.
// Les coordonnées placent les symboles ; les conducteurs et leurs extrémités
// viennent des mêmes lignes du folio que la table et l'inspecteur.
import {esc} from './schema-sheet-builder.js';
import {ac60FolioHref} from './ac60-pilot-navigation.js';

const ids=['N','L1','L2','L3'],out=['N','T1','T2','T3'];
const phases=[84,125,166,207];
const label=(x,y,s,cls='',anchor='start')=>
  `<text class="dp-text ${cls}" x="${x}" y="${y}" style="text-anchor:${anchor}">${esc(String(s))}</text>`;
const path=(d,cls='')=>`<path class="${cls}" d="${d}"/>`;
const rect=(x,y,w,h,cls='')=>`<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const translated=(x,y,fragment)=>`<g transform="translate(${x} ${y})">${fragment}</g>`;
const lines=(x,y,values,cls='',anchor='start')=>values.map((s,i)=>label(x,y+i*16,s,cls,anchor)).join('');
const earth=(x,y)=>translated(x,y,path('M0 0v5m-9 0H9m-15 4H6m-9 4h6','dp-earth'));
const terminal=(id,x,y,shape='circle')=>
  `<g data-ac60-pin="${esc(id)}"><title>${esc(id)}</title>${shape==='square'?rect(x-4,y-4,8,8,'dp-terminal'):`<circle class="dp-terminal" cx="${x}" cy="${y}" r="2.7"/>`}<circle cx="${x}" cy="${y}" r="7" fill="transparent" stroke="none"/></g>`;
const junction=(x,y,num)=>`<circle class="dp-junction" data-junction="${num}" cx="${x}" cy="${y}" r="3.8"/>`;

const deviceInfo={
  Q1:'Sectionneur général tétrapolaire · 25 A',
  KM1:'Contacteur général · bobine au renvoi 3-14',
  Q2:'Sectionneur porte-fusibles bipolaire · 1 A · 10 × 38 aM',
  Q3:'Disjoncteur différentiel · 6 A · 30 mA',
  XP1:'Prise 230 V · 1P+N+T',XR0:'Répartiteur de puissance · renvois 2-1',
  U1:'Alimentation · entrée 400 V CA · sortie 24 V CC, 6 A',
  XR2:'Répartition 24 V CC · 111 (+), 112 (0 V) · renvois 2-3',
  U2:'Automate programmable',MOD5:'Hub Ethernet · deux bornes Flt libres','MOD.2':'Pupitre opérateur',
  X2:'Bornier de la verrine · W29, brins 1, 2, 3 et 4',
  H1:'Voyant incolore · sous tension · 24 V',
  H2:'Voyant rouge · arrêt d’urgence · 24 V',
  H3:'Voyant vert · marche · 24 V'
};
export const distributionDeviceInfo=id=>deviceInfo[id]||'';

function apparatus(id,box,content,live=false){
  return `<g class="acn-point dp-device${live?' dp-live':''}" data-schema-part="${id}" data-sheet-symbol="${esc(deviceInfo[id])}" role="button" tabindex="0" aria-label="${esc(id+' · '+deviceInfo[id])}"><title>${esc(id+' · '+deviceInfo[id])}</title>${rect(...box,'acn-hit')}${content}</g>`;
}

function switchPole(id,x,y,top,bottom,closed,simple,kind='contact'){
  const left=closed?0:-14;
  const blade=kind==='fuse'?translated(x,y+16,
    rect(-4,-12,8,24,'dp-symbol')+path(closed?'M0 -16v32':'M0 -16v12m0 8v12','dp-stroke')):
    path(`M${x} ${y+32}l${left} -32`,'dp-stroke');
  return blade+(simple?'':label(x+7,y-4,top,'dp-pin')+label(x+7,y+44,bottom,'dp-pin'))
    +terminal(id+':'+(id==='Q1'&&top==='N'?'N amont':top),x,y)
    +terminal(id+':'+(id==='Q1'&&bottom==='N'?'N aval':bottom),x,y+32);
}

export function drawAc60Distribution(edges,endId,simple,state){
  const index=new Map(edges.map(s=>[endId(s.a,true)+'|'+endId(s.b),s]));
  const design=new Map(edges.filter(e=>e.design).map(e=>[e.design,e]));
  const traces=[],nodes=[],notes=[],junctions=[];
  // Les tracés secondaires partent du point de jonction sur la ligne commune.
  // Ils gardent l'identité électrique de la borne d'origine.
  function wire(a,b,d,pos){
    const q2=state?.q2&&(a.startsWith('Q2:')||b.startsWith('Q2:'));
    const seg=(q2?design:index).get(a+'|'+b);
    if(q2){
      if(!seg)return;
      const before=a.startsWith('Q2:')?a:b;
      a=endId(seg.a,true);b=endId(seg.b);
      const after=a.startsWith('Q2:')?a:b;
      if(before!==after){
        const pin=after.slice(3),x=['1','2'].includes(pin)?525:574,y=['1','3'].includes(pin)?307:339;
        if(a===after){const tx=b.endsWith('gauche')?525:574;d='M'+x+' '+y+'V375H'+tx+'V423';pos=[(x+tx)/2,372];}
        else {const xx=a==='Q1:T1'?125:166,yy=xx===125?204:226;
          d='M'+xx+' '+yy+'H'+(x+12)+'V'+(y+(y===339?15:-15))+'H'+x+'V'+y;pos=[(xx+x)/2,yy-5];}
      }
    }
    if(!seg)throw new Error('Distribution AC60 : liaison absente '+a+' → '+b);
    const n=seg.number,showNumber=pos&&n&&(!simple||n==='106'||n==='111'||n==='112');
    let number='';
    if(showNumber){
      const [x,y,vertical]=pos;
      number=translated(x,y,`<g${vertical?' transform="rotate(-90)"':''}>${label(0,0,n,'dp-wire-no','middle')}</g>`);
    }
    traces.push(`<g class="acn-wire" role="button" tabindex="0" aria-label="${esc([n,a,b].filter(Boolean).join(' · '))}"><path data-ac60-conductor="${esc(n)}" data-from="${esc(a)}" data-to="${esc(b)}" d="${d}"/><path class="acn-hit-line" d="${d}"/>${number}</g>`);
  }
  const joint=(x,y,n)=>junctions.push(junction(x,y,n));
  const section=(x,y,s)=>notes.push(label(x,y,s,'dp-section'));
  const info=(x,y,s)=>{if(!simple)notes.push(label(x,y,s,'dp-note'));};
  const ref=(x,y,s,wireNumber,originColumn,vertical=false,incoming=false)=>{
    const [folio,column]=s.split('-').map(Number);
    const href=ac60FolioHref(folio+1,{wire:wireNumber,column,origin:2,originColumn});
    const arrow=vertical?'M-4 -9L0 0l4 -9':incoming?'M0 0l9 -4v8z':'M-9 -4L0 0l-9 4';
    notes.push(translated(x,y,`<a href="${esc(href)}" aria-label="Suivre le conducteur ${wireNumber}, renvoi ${s}">${rect(vertical?-17:-12,-12,vertical?34:66,vertical?34:28,'dp-ref-area')}${path(arrow,'dp-ref')}${label(vertical?0:12,vertical?17:5,s,'dp-ref-label',vertical?'middle':'start')}</a>`));
  };
  const power=state?.power===true,armed=power&&state?.armed&&!state.estop;
  const dc=power&&state.controlPowered!==false&&(!state.faultIds?.includes('q2-fuse')||!!state.q2);
  section(30,27,'Réseau triphasé · 400 V + N + PE');
  section(752,27,'Signalisation · verrine 24 V');
  const branches=[274,204,226,250],bx=[282,574,525,329];
  phases.forEach((x,i)=>{
    const supply=ids[i],qIn='Q1:'+(i?supply:'N amont'),qOut='Q1:'+(i?out[i]:'N aval');
    const kIn='KM1:'+(i*2+1),kOut='KM1:'+(i*2+2),xr='XR0:'+supply;
    notes.push(label(x,58,supply,'dp-id','middle')+path(`M${x-4} 64h8l-4 7z`,'dp-arrow'));
    wire(supply,qIn,`M${x} 71V107`,[x-6,91,true]);
    wire(qOut,kIn,`M${x} 139V396`,[x-6,352,true]);
    wire(qOut,['Q3:1','Q2:3','Q2:1','Q3:3'][i],
      `M${x} ${branches[i]}H${bx[i]}V307`,[(x+bx[i])/2,branches[i]-5]);
    joint(x,branches[i],[105,106,107,116][i]);
    wire(kOut,xr,`M${x} 428V498`);
    wire(xr,'2-1',`M${x} 498V727`,[x-6,659,true]);ref(x,727,'2-1',[124,125,126,127][i],[1,2,2,3][i],true);
  });
  notes.push(label(255,58,'PE','dp-id','middle')+path('M251 64h8l-4 7z','dp-arrow')+earth(255,105));
  wire('PE','⏚','M255 71V105');
  nodes.push(apparatus('Q1',[17,99,220,53],
    label(19,122,'Q1','dp-id')+label(19,139,'25 A','dp-rating')+
    path('M60 122H207','dp-link')+
    `<g role="button" tabindex="0" data-ac60-actuate="Q1" aria-label="Manœuvrer la poignée de Q1"><title>Manœuvrer la poignée de Q1</title><rect x="42" y="98" width="32" height="48" rx="4" class="ac-command-hit"/>${path(power?'M64 134l-12 -26m-3 5l8 -4':'M64 134l-20 -7m2 -5l-3 9','dp-stroke')}</g>`+
    phases.map((x,i)=>switchPole('Q1',x,107,ids[i],out[i],power,simple)).join(''),power));
  nodes.push(apparatus('KM1',[17,389,220,54],
    label(17,409,'KM1','dp-id')+label(17,427,'3-14','dp-pin')+path('M76 412H207','dp-link')+
    phases.map((x,i)=>switchPole('KM1',x,396,''+(i*2+1),''+(i*2+2),armed,simple)).join(''),armed));
  nodes.push(apparatus('XR0',[19,482,220,30],label(19,504,'XR0','dp-id')+
    phases.map((x,i)=>terminal('XR0:'+ids[i],x,498,'square')+label(x+7,490,ids[i],'dp-pin')).join('')));
  info(233,175,'2,5 mm²');info(28,608,'2,5 mm²');
  section(35,787,'Départs puissance');
  nodes.push(apparatus('Q3',[229,295,136,68],lines(254,318,['Q3','6 A','30 mA'],'dp-rating','end')+
    path('M272 321H329','dp-link')+
    [282,329].map((x,i)=>switchPole('Q3',x,307,''+(2*i+1),''+(2*i+2),false,simple)).join('')+
    '<rect x="274" y="352" width="63" height="8" rx="4" class="dp-outline"/>'));
  wire('Q3:2','XP1:N','M282 339V700',[275,575,true]);
  wire('Q3:4','XP1:phase','M329 339V700',[322,575,true]);info(341,540,'1,5 mm²');
  nodes.push(apparatus('XP1',[242,679,129,76],label(263,719,'XP1','dp-id','end')+
    '<circle cx="305.5" cy="708" r="32" class="dp-outline"/>'+
    terminal('XP1:N',282,700)+terminal('XP1:phase',329,700)+earth(305,711)+
    label(305,756,'1P+N+T','dp-pin','middle')));
  section(252,787,'Prise 230 V');
  nodes.push(apparatus('Q2',[416,290,177,73],
    label(499,307,'Q2','dp-id','end')+lines(500,326,state?.q2?[state.q2.mounted?'10 × 38':'Support déposé',state.q2.fuses.map(f=>f||'vide').join(' / ')]:['1 A','10 × 38 aM'],'dp-rating','end')+
    path('M516 322H574','dp-link')+
    [525,574].map((x,i)=>switchPole('Q2',x,307,''+(2*i+1),''+(2*i+2),state?.q2?!!otherEnd(state.q2,''+(2*i+1)):!(i===1&&state?.faultIds?.includes('q2-fuse')),simple,'fuse')).join('')));
  wire('Q2:2','U1:~ gauche','M525 339V423',[517,387,true]);
  wire('Q2:4','U1:~ droite','M574 339V423',[566,387,true]); info(585,394,'1,5 mm²');
  nodes.push(apparatus('U1',[405,408,216,103],
    label(444,441,'U1','dp-id','end')+lines(444,462,['400 V ~','24 V CC','6 A'],'dp-rating','end')+
    rect(490,423,124,75,'dp-symbol')+path('M490 498l124 -75','dp-stroke')+
    label(523,459,'~','dp-icon')+label(574,483,'=','dp-icon')+
    [[525,423,'~','~ gauche'],[574,423,'~','~ droite'],[525,498,'−','−'],[574,498,'+','+']].map(([x,y,s,p])=>
      `<g data-ac60-pin="U1:${p}">${rect(x-9,y-7,18,14,'dp-symbol')}${label(x,y+4,s,'dp-pin','middle')}</g>`).join('')+
    terminal('U1:PE',490,476,'square')));
  wire('U1:−','U1:PE','M525 498V517H455V476H490');
  wire('U1:PE','⏚','M455 517V530');notes.push(earth(455,530));
  joint(525,517,'0 V');joint(455,517,'PE');
  wire('U1:+','XR2:111','M574 498V552');wire('U1:−','XR2:112','M525 498V552');
  nodes.push(apparatus('XR2',[463,542,131,32],label(508,552,'XR2','dp-id','end')+
    terminal('XR2:111',574,552,'square')+terminal('XR2:112',525,552,'square')+
    label(582,568,'111','dp-pin')+label(518,568,'112','dp-pin','end')));
  info(595,586,'0,75 mm²');

  // Barres +24 V (111) et 0 V (112), avec toutes les dérivations du folio 1.
  wire('XR2:111','2-3','M574 552V610H768V102H1160',[1049,95]);ref(1160,102,'2-3',111,20);
  wire('XR2:112','2-3','M525 552V635H1160',[1080,629]);ref(1160,635,'2-3',112,20);
  wire('XR2:111','U2:+','M574 610H467V698',[459,667,true]);
  wire('XR2:112','U2:0 V','M525 635H420V698',[412,667,true]);
  wire('XR2:111','MOD5:V2+','M682 610V698');
  wire('XR2:112','MOD5:V2−','M639 635V698');
  wire('XR2:112','MOD5:V1−','M812 635V698');
  wire('XR2:111','MOD.2:+','M768 610H947V698',[938,674,true]);
  wire('XR2:112','MOD.2:−','M1000 635V698',[991,674,true]);
  wire('MOD5:V2+','MOD5:V1+','M682 698V668H856V698');
  [[574,610,111],[768,610,111],[682,610,111],[525,635,112],[639,635,112],[812,635,112],[1000,635,112]].forEach(args=>joint(...args));
  notes.push(label(778,603,'111 · +24 V','dp-bus')+label(778,630,'112 · 0 V','dp-bus'));
  const unit=(id,x,y,w,pins,caption)=>{
    const isHub=id==='MOD5',gx=isHub?x+23:x,gy=isHub?y+55:y+30;
    const pinsMarkup=pins.map(([px,tag,printed=tag])=>
      `<g data-ac60-pin="${id}:${tag}">${rect(px-10,y-5,20,10,'dp-symbol')}${label(px,y+(isHub?19:20),printed,'dp-pin','middle')}</g>`).join('');
    nodes.push(apparatus(id,[x-7,y-9,w+14,70],rect(x,y,w,55,'dp-symbol')+pinsMarkup+
      label(x+w/2,y+41,id,'dp-id','middle')+terminal(id+':PE',gx,gy,'square')));
    wire(id+':PE','⏚',isHub?`M${gx} ${gy}v10`:`M${gx} ${gy}h-17v7`);
    notes.push(earth(isHub?gx:gx-17,isHub?gy+10:gy+7));
    section(x+(isHub?51:3),787,caption);
  };
  unit('U2',396,698,112,[[420,'0 V'],[467,'+']],'Automate');
  unit('MOD5',615,698,261,[[639,'V2−'],[682,'V2+'],[726,'Flt'],[768,'3','Flt'],[812,'V1−'],[856,'V1+']],'Hub Ethernet');
  unit('MOD.2',919,698,120,[[947,'+'],[1000,'−']],'Pupitre opérateur');
  // W29 est un câble de quatre brins. Le trait d'enveloppe ne relie pas les bornes.
  notes.push(rect(792,288,390,243,'dp-envelope'));
  const lights=[{id:'H1',x:851,pin:'55',name:'Sous tension',color:'Incolore',lit:dc},
    {id:'H2',x:1000,pin:'56',name:'Arrêt d’urgence',color:'Rouge',lit:dc&&!armed},
    {id:'H3',x:1121,pin:'57',name:'Marche',color:'Vert',lit:dc&&armed&&state?.running}];
  wire('XR2:111','X2:55','M851 102V288',[843,179,true]);
  wire('XR2:111','KM1:71','M1000 102V170');
  const nc=state?!armed:true;
  nodes.push(apparatus('KM1',[917,158,109,66],
    label(966,183,'KM1','dp-id','end')+label(966,201,'3-14','dp-pin','end')+
    switchPole('KM1',1000,170,'71','72',nc,simple)+path('M992 170h16','dp-stroke'),armed));
  wire('KM1:72','X2:56','M1000 202V288',[991,254,true]);
  wire('10-18','X2:57','M1161 202H1121V288',[1113,254,true]);
  ref(1161,202,'10-18',1012,18,false,true);joint(851,102,111);joint(1000,102,111);
  lights.forEach(({id,x,pin,name,color,lit},i)=>{
    notes.push(label(x,65,name,'dp-subtitle','middle'));
    nodes.push(apparatus('X2',[x-26,273,57,35],terminal('X2:'+pin,x,288,'square')+
      label(x-7,283,'X2','dp-pin','end')+label(x+7,302,pin,'dp-pin')));
    wire('X2:'+pin,id+':X1',`M${x} 288V374`);
    if(!simple)notes.push(label(x+7,341,'W29 · '+(i+1),'dp-note'));
    nodes.push(apparatus(id,[x-55,365,108,58],label(x-20,387,id,'dp-id','end')+
      lines(x+14,420,[color,'24 V'],'dp-note')+
      `<circle cx="${x}" cy="389" r="15" class="dp-symbol dp-lamp"/>`+
      path(`M${x-10} 379l20 20m0 -20l-20 20`,'dp-stroke')+
      terminal(id+':X1',x,374)+terminal(id+':X2',x,404)+
      (simple?'':label(x+17,376,'X1','dp-pin')+label(x+17,406,'X2','dp-pin')),lit));
    wire(id+':X2','X2:58',i===1?'M1000 404V512':`M${x} 404V458H1000`);
  });
  joint(1000,458,112);
  nodes.push(apparatus('X2',[967,500,67,30],terminal('X2:58',1000,512,'square')+
    label(990,508,'X2','dp-pin','end')+label(1008,525,'58','dp-pin')));
  wire('X2:58','XR2:112','M1000 512V635',[992,576,true]);info(1010,484,'W29 · 4');
  notes.push(label(808,509,'Lot 90 · Verrine','dp-note'));
  return `<figure class="ts-sheet acn-sheet dp-sheet"><div class="acn-drawing-scroll" tabindex="0" aria-label="Distribution des alimentations, dessin déplaçable avec le zoom"><svg data-ac60-distribution="1" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Distribution des alimentations, folio 1 sur 13" viewBox="0 0 1220 810">${traces.join('')}${junctions.join('')}${notes.join('')}${nodes.join('')}</svg></div></figure>`;
}
