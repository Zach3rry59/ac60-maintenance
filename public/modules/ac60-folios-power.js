// ERM SCAC6000001G : page PDF 3 / folio 2 et page PDF 4 / folio 3.
import {vectorSheet,t,path,rect,circle,earth,contact} from './ac60-folio-vector.js';
import {ac60Observation,ac60SymbolCommand} from './ac60-workshop-state.js';

function actuator(id,x,y,pressed){
  const cmd=ac60SymbolCommand(id),travel=pressed?3:0;
  const outline=cmd.kind==='push'?path(`M${x-4+travel} ${y-8}v16m0 -8h10`):
    path(`M${x-4+travel} ${y-7}q-9 7 0 14v-14m0 7h10`);
  return `<g role="button" tabindex="0" aria-label="${cmd.label}" data-ac60-act="${cmd.action}" data-ac60-actuate="${id}" data-ac60-pressed="${!!pressed}"><title>${cmd.label}</title>${rect(x-14,y-13,26,26,'dp-ref-area')}${outline}</g>`;
}

function graphicPoles(sheet,id,name,xs,y,kind,on,caption,reference){
  let art=t(xs[0]-27,y+13,id,'dp-id','end');
  if(caption)art+=t(xs[0]-27,y+31,caption,'dp-rating','end');
  if(reference&&!sheet.simple)art+=t(xs[0]-27,y+48,reference,'dp-note','end');
  art+=path(`M${xs[0]-10} ${y+20}H${xs.at(-1)}`,'dp-link');
  xs.forEach((x,i)=>{
    sheet.pin(id,String(2*i+1),x,y,{name});
    sheet.pin(id,String(2*i+2),x,y+40,{name,dy:14});
    if(kind==='fuse'&&on)art+=path(`M${x} ${y}v5l-11 20m11 10v5`);
    else if(kind==='fuse')art+=path(`M${x} ${y}v5l-7 4 9 23 -2 8`)+
      `<g transform="translate(${x-4} ${y+19}) rotate(-22)">${rect(-4,-12,8,24)}</g>`;
    else if(kind==='breaker')art+=path(on?`M${x} ${y}v4m-10 4 10 12v20`:`M${x} ${y}v6l-9 4 9 10v20`)+rect(x-9,y+19,18,14)+t(x,y+30,'I>','dp-pin','middle');
    else art+=contact(x,y,on)+path(`M${x} ${y+35}v5`);
  });
  sheet.group(id,name,art,{active:on});
}
function machineMotor(sheet,id,name,x,y,phases,wireXs,on,legend,network){
  const radius=29, offsets=[-21,0,21];
  let art=circle(x,y,radius,'dp-symbol')+t(x,y-7,'M','dp-icon','middle')+t(x,y+8,'3 ~','dp-rating','middle');
  art+=id==='M1'?path('M'+x+' '+(y+13)+'l-6 10h12z'):path('M'+x+' '+(y+12)+'v6l-7 6m7 -6 7 6');
  phases.forEach((ph,i)=>{
    sheet.pin(id,ph,wireXs[i],y-71,{name,dy:-5});
    art+=path(`M${wireXs[i]} ${y-71}V${y-45}L${x+offsets[i]} ${y-(i===1?radius:21)}`);
  });
  sheet.pin(id,'PE',x-42,y+10,{name,shown:'',dy:0});
  const ground=sheet.placeholder('','⏚',x-55,y-7,'Terre de protection');
  sheet.wire('PE',id+':PE',ground,[[x-55,y+10]]);
  art+=earth(x-55,y-7)+path(`M${x-42} ${y+10}H${x-28}`)+t(x-40,y-23,id,'dp-id','end');
  art+=t(x,y+56,legend,'dp-rating','middle')+t(x,y+75,network,'dp-note','middle');
  if(id==='M1'||id==='M3')art+=t(x,y+96,on?'En mouvement':'À l’arrêt','dp-rating','middle');
  sheet.group(id,name,art,{active:on});
}

function power(options,state){
  const sh=vectorSheet(3,1460,860,'Puissance · folio électrique 2/13',options);
  const {pin,reference,placeholder,wire,group,add,joint,simple}=sh;
  const mainOn=Boolean(state?.power&&state?.armed&&!state?.estop);
  const sourceMarks=['1-1','1-2','1-2','1-3'];
  const railY=[99,81,63,45],source=sourceMarks.map((mark,i)=>reference(mark,124+i,63,railY[i],{align:'end',column:1}));
  const xs4=[104,143],xs5=[710,750,790],xs6=[966,1006,1046],xs8=[1290,1330,1370];
  const xs3=xs6,xsRev=[1151,1191,1231],fuseY=153;
  add(t(37,25,'Alimentation depuis XR0','dp-section')+t(660,25,'Puissance moteurs · 400 V','dp-section')+
    t(1280,25,'Table de transfert','dp-section'));
  graphicPoles(sh,'Q4','Sectionneur porte-fusibles bipolaire',xs4,fuseY,'fuse',!!state?.appliances?.Q4?.open,'6 A','10 × 38 aM');
  graphicPoles(sh,'Q5','Disjoncteur moteur de pompe',xs5,fuseY,'breaker',!!(state?.appliances?.Q5?.open||state?.appliances?.Q5?.tripped),'1,8–2,5 A','réglage 1,9 A');
  graphicPoles(sh,'Q6','Disjoncteur moteur de levage',xs6,fuseY,'breaker',!!(state?.reverser?.tripped||state?.reverser?.open),state?.reverser?.tripped?'Déclenché':state?.reverser?.open?'Ouvert':'0,75 A','');
  graphicPoles(sh,'Q8','Porte-fusibles, départ optionnel',xs8,fuseY,'fuse',!!state?.appliances?.Q8?.open,'6 A','10 × 38 aM');
  for(let i=0;i<3;i++){
    const net=125+i,y=railY[i+1],pole=String(i*2+1);
    wire(net,source[i+1],'Q8:'+pole,[[xs8[i],y]],{tag:[1200,y-5]});
    for(const [id,x] of [['Q5',xs5[i]],['Q6',xs6[i]]]){
      wire(net,source[i+1],id+':'+pole,[],{start:[x,y],tag:[x-7,119,-90]});joint(x,y,net);
    }
  }
  wire(124,source[0],'Q4:1',[[104,99]],{tag:[97,127,-90]});
  wire(126,source[2],'Q4:3',[],{start:[143,63],tag:[136,127,-90]});joint(143,63,126);
  if(!simple)add(t(204,123,'2,5 mm² en amont','dp-note')+t(642,229,'Aux. 3-12 / 7-12','dp-note')+t(936,229,'Aux. 3-12 / 7-14','dp-note'));

  const vtop=350,vbottom=488;
  group('U3','Variateur de vitesse du convoyeur',rect(44,vtop,555,vbottom-vtop)+t(65,416,'U3','dp-id')+
    t(326,439,'Variateur de vitesse','dp-section','middle')+
    path('M201 350v35h9m8 -3 20 -10v-22m0 22 17 10h13v-32')+
    (simple?'':t(326,462,'Alimentation monophasée · sortie triphasée','dp-note','middle')));
  const up=[['PE réseau',61,'PE'],['N',104],['L1',143],['R1A',201],['R1C',238],['R1B',268],['LO+',302],['LO-',339],['COM',382],['LI1',423],['LI2',466],['LI3',500],['LI4',535],['+24V',574]];
  const low=[['PE moteur',61,'PE'],['U',104],['V',143],['W',182],['PA/+',236],['PC/-',278],['+5V',415],['AI1',465],['COM analogique',511,'COM'],['AO1',572]];
  for(const [points,y,dy] of [[up,vtop,18],[low,vbottom,-8]])for(const [term,x,shown] of points){
    pin('U3',term,x,y,{name:'Variateur de vitesse',shown:shown||term,dx:0,dy,align:'middle'});
  }
  function toEarth(id,groundX,y,x,gy){
    const ground=placeholder('','⏚',groundX,gy,'Terre de protection');
    wire('PE',id,ground,[[x,y],[groundX,y]]);add(earth(groundX,gy));
  }
  toEarth('U3:PE réseau',37,322,61,321);toEarth('U3:PE moteur',47,511,61,515);
  wire(222,'Q4:2','U3:N',[],{tag:[97,283,-90]});wire(202,'Q4:4','U3:L1',[],{tag:[136,283,-90]});
  const v111=reference('1-20',111,210,226,{align:'end',column:3}),v112=reference('1-20',112,210,254,{align:'end',column:3});
  const d111=reference('3-1',111,551,226,{column:6}),d112=reference('3-1',112,551,254,{column:8});
  wire(111,v111,d111,[],{tag:[345,221]});wire(112,v112,d112,[],{tag:[345,249]});
  wire(111,v111,'U3:R1A',[[218,281],[201,281]],{start:[218,226]});
  wire(112,v112,'U3:COM',[],{start:[382,254],tag:[375,304,-90]});joint(382,254,112);joint(218,226,111);
  const health=reference('7-10',225,322,304,{column:4});
  wire(225,'U3:R1C',health,[[238,304]],{tag:[274,299]});
  [908,909].forEach((num,i)=>{const x=[423,466][i],r=reference(['9-15','9-16'][i],num,x,298,{vertical:true,column:7+i});
    wire(num,r,'U3:LI'+(i+1),[],{tag:[x-7,326,-90],keep:true});});
  if(!simple)add(t(31,285,'1,5 mm²','dp-note'));
  const m1xs=[104,143,182];
  machineMotor(sh,'M1','Moteur des rouleaux',143,720,['U','V','W'],m1xs,Boolean(state?.conveyor),'Convoyeur à rouleaux','0,25 kW · 230 V · 1,35 A · triangle');
  ['U','V','W'].forEach((p,i)=>wire([203,219,205][i],'U3:'+p,'M1:'+p,[],{tag:[m1xs[i]-7,536,-90]}));
  add(t(58,573,'W2','dp-id'));
  if(!simple)add(t(63,597,'4G1,5 mm²','dp-note')+t(304,597,'Blindage W5 relié à la terre','dp-note')+
    path('M92 559h104','dp-link')+path('M196 559h18v8')+earth(214,567));
  if(!simple)m1xs.forEach((x,i)=>add(t(x+4,552,i+1,'dp-pin')));
  for(const [term,x,y] of [['BN',415,625],['curseur',465,646],['YE',511,673]])pin('R1',term,x,y,{shown:'',name:'Potentiomètre de consigne'});
  group('R1','Potentiomètre de consigne analogique',t(380,651,'R1','dp-id','end')+rect(409,625,12,42)+
    path('M465 646h-44l6 -4m-6 4 6 4 M415 667v6h96')+t(441,679,'CW','dp-pin'));
  [['+5V','BN',224,415],['AI1','curseur',208,465],['COM analogique','YE',209,511]].forEach(([a,b,num,x],i)=>{
    wire(num,'U3:'+a,'R1:'+b,[],{tag:[x-7,535,-90]});if(!simple)add(t(x+5,565,['BN','GN','YE'][i],'dp-pin'));
  });add(t(367,574,'W5','dp-id'));
  if(!simple)add(path('M400 559h125','dp-link')+path('M525 559h18v8')+earth(543,567));

  graphicPoles(sh,'KM2','Contacteur de pompe (option hydraulique)',xs5,384,'contact',false,'','10-15');
  graphicPoles(sh,'KM3','Contacteur montée',xs3,360,'contact',mainOn&&(state?.reverser?state.reverser.active==='KM3':state?.lift==='up'),'','10-4');
  graphicPoles(sh,'KM4','Contacteur descente',xsRev,360,'contact',mainOn&&(state?.reverser?state.reverser.active==='KM4':state?.lift==='down'),'','10-5');
  add(path('M1039 379h112','dp-link')+path('M1091 377l4 -6 4 6z','dp-arrow'));
  const core=['GY','BK','BN'];
  for(let i=0;i<3;i++){
    const top=String(i*2+1),bottom=String(i*2+2);
    pin('X1',1+i+'',xs5[i],545,{shown:'X1:'+(1+i),square:true,dx:-7,dy:-6,align:'end',name:'Bornier de puissance'});
    pin('X1',4+i+'',xs3[i],545,{shown:'X1:'+(4+i),square:true,dx:-4,dy:-6,align:'end',name:'Bornier de puissance'});
    pin('X1',7+i+'',xs8[i],265,{shown:'X1:'+(7+i),square:true,dx:0,dy:21,align:'middle',name:'Départ table de transfert'});
    wire([201,204,207][i],'Q8:'+bottom,'X1:'+(7+i),[],{tag:[xs8[i]-7,232,-90]});
    wire([210,212,214][i],'Q5:'+bottom,'KM2:'+top,[],{tag:[xs5[i]-7,300,-90]});
    wire([211,213,215][i],'KM2:'+bottom,'X1:'+(1+i),[],{tag:[xs5[i]-7,484,-90]});
    wire(216+i,'Q6:'+bottom,'KM3:'+top,[],{tag:[xs3[i]-7,319,-90]});
    const y=320-i*20;
    wire(216+i,'Q6:'+bottom,'KM4:'+top,[[xsRev[i],y]],{start:[xs3[i],y],tag:[1100,y-5]});joint(xs3[i],y,216+i);
    const lead=[220,221,206][i],opp=2-i,yRet=472-i*19;
    wire(lead,'KM3:'+bottom,'X1:'+(4+i),[],{tag:[xs3[i]-7,505,-90]});
    wire(lead,'KM4:'+(2*opp+2),'X1:'+(4+i),[[xsRev[opp],yRet]],{end:[xs3[i],yRet],tag:[1100,yRet-5]});
    joint(xs3[i],yRet,lead);
    if(!simple)add(t(xs3[i]+3,576,core[i],'dp-pin')+t(xs5[i]+3,576,core[i],'dp-pin'));
  }
  add(t(670,599,'W3 · 4G1,5 mm²','dp-note')+t(924,599,'W4 · 4G1,5 mm²','dp-note'));
  if(!simple)add(t(1254,305,'Départ en 1,5 mm²','dp-note')+t(689,346,'1,5 mm²','dp-note'));
  machineMotor(sh,'M2','Moteur du groupe hydraulique (option)',750,720,['U','V','W'],xs5,false,'Groupe hydraulique','1,1 kW · 400 V · 2,0 A · étoile');
  machineMotor(sh,'M3','Moteur électrique du levage (option)',1006,720,['U1','V1','W1'],xs3,Boolean(state?.lift),'Élévateur électrique','0,18 kW · 400 V · 0,71 A · étoile');
  ['U','V','W'].forEach((p,i)=>{
    wire([211,213,215][i],'X1:'+(i+1),'M2:'+p);wire([220,221,206][i],'X1:'+(i+4),'M3:'+p+'1');
  });
  // The bridge is drawn without an equipment designation in the manufacturer's sheet.
  const bridge=(terminal,x,y)=>placeholder('','Redresseur '+terminal,x,y,'Redresseur du frein · sans repère imprimé');
  const by=610,bx=1290;
  add(rect(bx,by-14,126,150)+t(bx+63,by+106,'Redresseur','dp-rating','middle')+
    t(bx+63,by+125,'sans repère','dp-note','middle')+path('M1370 660v61m-10 -38h20m-10 0 -7 12h14z'));
  [0,1].forEach(i=>{
    const y=by+i*26, num=[221,206][i], x=xs3[i+1];
    const node=bridge('~ '+(i+1),bx,y);
    wire(num,'M3:'+['V1','W1'][i],node,[[x,y]],{start:[x,y],tag:[1195,y-6]});joint(x,y,num);add(t(bx+8,y+5,'~','dp-pin'));
  });
  const p1=bridge('contact haut',bx,by+48),p2=bridge('contact bas',bx,by+65);
  wire('',p1,p2,[[bx-19,by+48],[bx-19,by+65]]);add(t(bx+8,by+61,'contact','dp-pin'));
  const neg=bridge('−',bx,by+82),pos=bridge('+',bx,by+97);
  pin('Y1','1',1170,756,{name:'Frein à manque de tension'});pin('Y1','2',1200,756,{name:'Frein à manque de tension'});
  wire('',neg,'Y1:1',[[1170,by+82]]);wire('',pos,'Y1:2',[[1200,by+97]]);
  add(t(bx+8,by+85,'−','dp-pin')+t(bx+8,by+100,'+','dp-pin'));
  group('Y1','Frein à manque de tension',path('M1170 756h30l8 13h-46z')+t(1185,798,'Y1 · Frein','dp-rating','middle'));
  add(t(42,839,'M1 · attention au couplage','dp-note')+t(902,839,'M3 · couplage étoile sur U2 / V2 / W2','dp-note'));
  return sh.output();
}

function safety(options,state){
  const sh=vectorSheet(4,1450,974,'Sécurité · folio électrique 3/13',options);
  const {pin,reference,wire,group,add,joint,simple}=sh;
  const active=ac60Observation('KA1',state,4)==='Réarmé';
  const railIn=reference('2-6',111,70,42,{align:'end',column:1});
  const railOut=reference('5-1',111,1352,42,{column:19});
  const returnIn=reference('2-8',112,69,878,{align:'end',column:1});
  const returnOut=reference('5-1',112,1352,878,{column:19});
  wire(111,railIn,railOut,[],{tag:[525,34]});wire(112,returnIn,returnOut,[],{tag:[536,872]});
  add(t(69,24,'111 · +24 V','dp-bus')+t(69,902,'112 · 0 V','dp-bus'));
  const moduleY=115,moduleBottom=239;
  const terminals={ 'A1+':[108,moduleY], 'A2−':[92,moduleBottom],T1:[186,moduleBottom],IN1:[368,moduleBottom],
    T2:[475,moduleBottom],IN2:[657,moduleBottom],T3:[720,moduleBottom],IN3:[780,moduleBottom],
    T4:[837,moduleBottom],'IN F/S':[973,moduleBottom],13:[1038,moduleY],14:[1038,moduleBottom],
    23:[1134,moduleY],24:[1134,moduleBottom],33:[1224,moduleY],34:[1224,moduleBottom],41:[1303,moduleY],42:[1303,moduleBottom]};
  let relay=rect(69,moduleY,1278,moduleBottom-moduleY)+t(111,164,'KA1','dp-id')+t(165,164,'Relais de sécurité','dp-section')+
    t(111,197,'AUTOSTART / MONITORED START','dp-note')+t(735,164,'LOGIC','dp-id');
  for(const x of [1038,1134,1224]){
    relay+=path(`M${x} 115v19 M${x} 169v11 M${x} 215v24`)+contact(x,134,active)+contact(x,180,active);
  }
  // Les deux contacts de signalisation NF sont en parallèle entre 41 et 42.
  relay+=path('M1303 115v19 M1303 169v70 M1303 127h23v53 M1326 215v12h-23')+
    contact(1303,134,!active,true)+contact(1326,180,!active,true);
  relay+=path('M981 152H1303 M981 198H1326','dp-link');
  group('KA1','Relais de sécurité, deux canaux et réarmement surveillé',relay,{active});
  for(const [name,[x,y]] of Object.entries(terminals))pin('KA1',name,x,y,{name:'Relais de sécurité',dx:7,dy:y===moduleY?15:-6});
  for(const p of ['A1+','13','23']){
    const x=terminals[p][0];wire(111,railIn,'KA1:'+p,[],{start:[x,42],tag:[x-7,83,-90]});joint(x,42,111);
  }
  wire(112,'KA1:A2−',returnOut,[],{end:[92,878]});joint(92,878,112);
  wire(319,'KA1:T3','KA1:IN3',[[720,267],[780,267]],{tag:[750,261]});
  const channels=[
    {x:186,back:368,test:'T1',input:'IN1',offset:300,blocks:[[2,1],[6,5],null,[9,10],[13,14]]},
    {x:475,back:657,test:'T2',input:'IN2',offset:306,blocks:[[4,3],[8,7],null,[12,11],[16,15]]},
  ];
  const doors=['S2','S3','S4','S6','S7'];
  const names=['Porte gauche','Porte droite','Arrêt d’urgence pupitre','A.U. latéral droit','A.U. latéral gauche'];
  const cables=['W22','W25','', 'W27','W28'];
  const mainY=[329,425,521,617,713];
  channels.forEach(({x,back,test,input,offset,blocks},c)=>{
    add(t(x-61,288,'Canal '+(c+1),'dp-section'));
    let tail='KA1:'+test;
    for(let i=0;i<doors.length;i++){
      const id=doors[i],name=names[i],y=mainY[i],block=blocks[i];
      const pair=i<2?['2','1']:['21','22'];
      const unique=k=>k+' (canal '+(c+1)+')';
      const upper=pin(id,unique(pair[0]),x,y,{name,shown:pair[0],dy:6});
      const lower=pin(id,unique(pair[1]),x,y+35,{name,shown:pair[1],dy:-3});
      if(block){
        const bi=pin('X2',String(block[0]),x,y-18,{name:'Bornier sécurité',shown:'X2:'+block[0],square:true,dx:-7,dy:3,align:'end'});
        wire(offset+i+1,tail,bi,[],{tag:[x-9,y-27]});
        wire(offset+i+1,bi,upper);
        const bo=pin('X2',String(block[1]),x,y+52,{name:'Bornier sécurité',shown:'X2:'+block[1],square:true,dx:-7,dy:3,align:'end'});
        wire(offset+i+2,lower,bo);tail=bo;
      }else{
        wire(offset+i+1,tail,upper,[],{tag:[x-11,y-15]});tail=lower;
      }
      const opened=ac60Observation(id,state,4,unique(pair[0]))==='Ouvert';
      let symbol=contact(x,y,!opened,true)+t(x-36,y+26,id,'dp-id','end');
      if(c===0)symbol+=t(x+32,y+14,name,'dp-note');
      if(!simple&&cables[i]){
        const colors=i<2?(c?'GN / YE':'WH / BN'):(c?'GN / YE':'BN / WH');
        symbol+=t(x+32,y+34,cables[i]+' · '+colors,'dp-note');
      }
      symbol+=actuator(id,x-17,y+17,opened);
      group(id,name,symbol,{active:opened});
    }
    wire(offset+6,tail,'KA1:'+input,[[x,799],[back,799]],{tag:[(x+back)/2,793]});
  });
  add(t(150,839,'Deux contacts de porte et trois arrêts d’urgence en série par canal','dp-note'));
  const xf9=pin('XF1','9',837,337,{name:'Connecteur de réarmement',square:true,dx:-7,align:'end',shown:'XF1.9'});
  const xf10=pin('XF1','10',973,337,{name:'Connecteur de réarmement',square:true,dx:7,shown:'XF1.10'});
  const xm9=pin('XM1','9',837,370,{name:'Bouchon XM1',square:true,dx:-7,align:'end',shown:'XM1.9'});
  const xm10=pin('XM1','10',973,370,{name:'Bouchon XM1',square:true,dx:7,shown:'XM1.10'});
  const backX=1025, resetX=851;
  // XF1/XM1 are shown with reciprocal references 3-17 and 3-10 on the same page.
  wire(314,'KA1:T4',xf9,[],{tag:[828,301,-90]});
  wire('',xf9,xm9);wire('',xm10,xf10);
  wire(314,xm9,xm10,[[837,392],[973,392]],{tag:[910,388]});
  add(t(795,315,'Boucle de réarmement','dp-section')+t(898,364,'Bouchon','dp-note','middle'));
  if(!simple)add(t(886,418,'XF1 ↔ XM1 · 3-17 / 3-10','dp-note','middle'));
  const reset=[['S5','13','14','Réarmement bleu',false,ac60Observation('S5',state,4)==='Fermé'],
    ['Q5','13','14','Aux. pompe · 2-11',false,true],['Q6','13','14','Aux. levage · 2-15',false,!state?.reverser?.tripped&&!state?.reverser?.open],
    ['KM1','61','62','Retour contacteur · 3-14',true,!active]];
  let tail=xf10;
  reset.forEach(([id,a,b,name,nc,closed],i)=>{
    const y=467+i*77;
    const pi=pin(id,a,resetX,y,{name,dy:5}),po=pin(id,b,resetX,y+35,{name,dy:-3});
    wire(314+i,tail,pi,i===0?[[backX,337],[backX,439],[resetX,439]]:[],{tag:i===0?[931,433]:[resetX-10,y-10]});
    let symbol=contact(resetX,y,closed,nc)+t(resetX-37,y+21,id,'dp-id','end')+t(resetX+26,y+19,name,'dp-note');
    if(id==='S5')symbol+=actuator('S5',resetX-17,y+17,closed);
    group(id,name,symbol,{active:id==='S5'&&closed});tail=po;
  });
  wire(318,tail,'KA1:IN F/S',[[resetX,799],[backX+18,799],[backX+18,277],[973,277]],{tag:[942,793]});
  const plc=reference('9-2',113,1092,293,{column:13});
  wire(113,'KA1:14',plc,[[1038,293]],{tag:[1060,285]});
  const coilX=1134,solX=1324,yy=633;
  pin('KM1','A1',coilX,yy,{name:'Contacteur d’arrêt d’urgence',dy:-6});
  pin('KM1','A2',coilX,yy+43,{name:'Contacteur d’arrêt d’urgence',dy:15});
  group('KM1','Bobine du contacteur d’arrêt d’urgence',rect(coilX-25,yy+5,50,33)+
    path(`M${coilX} ${yy}v5m0 33v5m0 -43h40v15m0 9v19h-40`)+
    path(`M${coilX+33} ${yy+15}h14m-7 0 -7 11h14z`)+t(coilX,yy+27,'KM1','dp-rating','middle'),{active});
  wire(313,'KA1:24','KM1:A1',[],{tag:[1125,411,-90]});
  wire(112,'KM1:A2',returnOut,[],{end:[coilX,878]});joint(coilX,878,112);
  const top=pin('X2','53',solX,472,{name:'Bornier de coupure pneumatique',square:true,shown:'X2:53'});
  const bottom=pin('X2','54',solX,742,{name:'Bornier de coupure pneumatique',square:true,shown:'X2:54'});
  wire(313,'KA1:24',top,[[solX,409]],{start:[coilX,409],tag:[1243,403]});joint(coilX,409,313);
  pin('YV10','1',solX,590,{name:'Électropilote de coupure pneumatique'});
  pin('YV10','2',solX,638,{name:'Électropilote de coupure pneumatique',dy:12});
  wire(313,top,'YV10:1',[],{tag:[solX-9,532,-90]});
  wire(112,'YV10:2',bottom,[],{tag:[solX-9,694,-90]});
  wire(112,bottom,returnOut,[],{end:[solX,878]});joint(solX,878,112);
  group('YV10','Électropilote de coupure pneumatique',rect(solX-29,596,58,36)+
    path(`M${solX} 590v6m0 36v6m-20 -9 40 -26`)+t(solX-33,617,'YV10','dp-id','end'),{active});
  add(t(1104,338,'Sorties de sécurité','dp-section')+t(1114,773,'Contacteur général','dp-note')+
    t(1256,798,'Coupure pneumatique','dp-note'));
  if(!simple)add(t(1340,525,'W6 · BN','dp-note')+t(1340,690,'W6 · BU','dp-note')+
    t(74,944,'Bornier X2 · Le folio 3 note 21 / 22 sur les deux canaux des arrêts latéraux. Le folio de bornier 12 désigne LIA1 / LIA2 sur le second canal.','dp-note'));
  return sh.output();
}

export const motorSafetyFolios={3:power().groups,4:safety().groups};
export function drawAc60PowerFolio(page,edges,endId,simple,state){
  return (page===3?power:safety)({edges,endId,simple},state).html;
}
