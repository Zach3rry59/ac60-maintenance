import {actualTerminal,pairIds} from './ac60-contactors.js';
import {ac60NativeDevices,ac60OriginalLinks} from './ac60-native-sheet.js';

export const sections={
  cabinet:'Armoire électrique',pulpit:'Pupitre et signalisation',field:'Convoyeur et élévateur KE50',
  air:'Air comprimé et taquets',kp:'Option pneumatique KP50',kh:'Option hydraulique KH50'
};
export {selectorModes} from './ac60-selector.js';
function section(id){
  if(/^(M2|YV[89])$/.test(id))return 'kh';
  if(/^(0V[567]|[23][VA]|B(7|8|9|10)$|YV[2-6]$)/.test(id))return 'kp';
  if(/^(P2|D1|0[ZV]|1[AV]|YV(0|1|7|10)$)/.test(id))return 'air';
  if(/^(Q1|S[1458]|H[123]|MOD\.2)$/.test(id))return 'pulpit';
  if(/^(M[13]|Y1|B[1-6]|S(2|3|6|7|9|10|11))$/.test(id))return 'field';
  return 'cabinet';
}
const map=new Map();
export const links=[];
for(let page=2;page<=17;page++){
  links.push(...ac60OriginalLinks(page).map(link=>({...link,page})));
  for(const item of ac60NativeDevices(page)){
    const io=/^[IQ]0\./.test(item.id),id=io?(item.id[0]==='I'?'MOD1':'MOD3'):item.id;
    if(!map.has(id))map.set(id,{id,label:id,section:section(id),pages:[],pins:[]});
    const part=map.get(id);
    if(!io&&part.label===id&&item.label!==id)part.label=item.label;
    if(!part.pages.includes(page))part.pages.push(page);
    const pins=io?[item.id]:item.terminals.flatMap(term=>id==='Q1'&&term==='N → N'?['N amont','N aval']:term.split(/\s*→\s*/));
    for(const name of pins)if(!part.pins.some(pin=>pin.name===name))part.pins.push({name,page});
  }
}
map.get('Q2').pins.sort((a,b)=>['1','3','2','4'].indexOf(a.name)-['1','3','2','4'].indexOf(b.name));
for(const id of pairIds){const order=['1','3','5','21','A1','2','4','6','22','A2'];map.get(id).pins.sort((a,b)=>order.indexOf(a.name)-order.indexOf(b.name));}
map.get('Q2').label='Sectionneur porte-fusibles bipolaire · 10 × 38 aM';
map.get('YV7').label='Emplacement de pilote sans fil amont';
map.get('S8').label='Sélecteur de motorisation';
const names={
  XR2:'Répartition du 24 V',X1:'Bornier de puissance',X2:'Bornier de commande et de sécurité',M3:'Moteur de levage KE50',XF1:'Connecteur de table et boucle de réarmement',
  B1:'Détection taquet gauche sorti',B2:'Détection taquet droit sorti',B3:'Détection taquet gauche escamoté',B4:'Détection taquet droit escamoté',B5:'Présence palette sous élévateur',B6:'Présence palette en sortie',
  B7:'Détection 2A3 sorti',B8:'Détection 2A3 rentré',B9:'Détection 3A4 sorti',B10:'Détection 3A4 rentré',
  S9:'Fin de course haute',S10:'Position intermédiaire',S11:'Fin de course basse',YV0:'Pilote de sortie des taquets',YV1:'Pilote d’escamotage des taquets',
  YV2:'Sortie de 2A3',YV3:'Rentrée de 2A3',YV4:'Sortie de 3A4',YV5:'Rentrée de 3A4',YV6:'Déblocage des vérins',YV8:'Sortie de 4A5',YV9:'Rentrée de 4A5'
};
for(const [id,name] of Object.entries(names))map.get(id).label=name;
export const devices=[...map.values()],device=id=>map.get(id);
const referenceConnections=new Map();
export function connections(id,pin,q2,pair){
  const key=/^[IQ]0\./.test(pin)?pin:id+':'+pin;
  const matches=end=>end===key||end.startsWith(key+':')||end===key+' amont'||end===key+' aval';
  if(!q2&&!pair&&referenceConnections.has(key))return referenceConnections.get(key);
  const source=q2?links.flatMap(l=>{
    if(l.page!==2||!l.a.startsWith('Q2:')&&!l.b.startsWith('Q2:'))return [l];
    const dest=q2.positions[l.wire];if(!dest)return [];
    return [{...l,[l.a.startsWith('Q2:')?'a':'b']:'Q2:'+dest}];
  }):links;
  const actual=pair?source.map(l=>({...l,a:actualTerminal(pair,l.wire,l.a),b:actualTerminal(pair,l.wire,l.b)})).filter(l=>l.a&&l.b):source;
  const result=actual.filter(l=>matches(l.a)||matches(l.b)).map(l=>({...l,other:matches(l.a)?l.b:l.a}));
  if(!q2&&!pair)referenceConnections.set(key,result);return result;
}
export function terminalPosition(i,n){
  const cols=Math.min(8,Math.ceil(n/2)),rows=Math.ceil(n/cols);
  return [((i%cols+.5)/cols-.5)*.81,rows===1?.26:.27-Math.floor(i/cols)*.53/(rows-1),.213];
}
// Local front is +Z. One set of geometry is used for the fitted backplate and the inspection camera.
export function hardwareShape(g,item,x,y,z,scale=1,openable=false){
  const b=(dx,dy,dz,w,h,d,c)=>g.box(x+dx*scale,y+dy*scale,z+dz*scale,w*scale,h*scale,d*scale,c);
  const c=(a,e,r,col,n=12)=>g.cyl(a.map((v,i)=>[x,y,z][i]+v*scale),e.map((v,i)=>[x,y,z][i]+v*scale),r*scale,col,n);
  const disk=(dx,dy,dz,r,col,n=12)=>c([dx,dy,dz-.034],[dx,dy,dz],r,col,n);
  const id=item.id,base='d9ddd0',dark='263e42',metal='98aaaa',blue='285b79';
  if(id==='YV7'){
    b(0,0,.03,.60,.37,.16,dark);b(0,0,.125,.47,.29,.04,metal);
  }else if(id==='Q1'){
    b(0,0,.032,.7,.64,.14,'e8bc43');disk(0,0,.16,.205,'a2382d',20);if(!openable)b(0,.045,.20,.116,.37,.09,'b74836');
  }else if(id==='S8'){
    b(0,0,.01,.9,.72,.12,'b8c5ba');disk(0,0,.14,.245,metal,24);disk(0,0,.19,.207,dark,24);
    b(0,0,-.17,.54,.43,.27,'333f40');
    for(const dx of [-.14,.14]){b(dx,0,-.33,.23,.47,.14,'5f806c');b(dx,0,-.405,.15,.12,.02,base);}
    for(const a of [-.85,0,.85])disk(.31*Math.sin(a),.31*Math.cos(a),.083,.022,'242e32');
  }else if(id==='MOD.2'){
    b(0,0,.03,.87,.61,.12,dark);b(0,.01,.101,.72,.44,.03,'456b71');b(0,.12,.124,.63,.08,.008,'9db9a5');
    for(let i=0;i<4;i++)b(-.23+i*.15,-.09,.124,.12,.071,.008,i===0?'88bf9d':'719799');
  }else if(id==='P2'){
    c([-.38,0,0],[-.12,0,0],.07,'417b99');
    for(const [a,end,r,color] of [[-.17,-.08,.115,metal],[-.08,.15,.13,'b89450'],[.15,.23,.10,metal],[.23,.38,.073,'b89450']])
      c([a,0,0],[end,0,0],r,color,12);
  }else if(id==='0Z10'){
    b(0,.1,0,.61,.29,.26,metal);c([-.15,-.33,0],[-.15,.02,0],.115,'8ab6b8');c([-.15,-.39,0],[-.15,-.29,0],.065,dark);
    c([0,.2,0],[0,.4,0],.14,dark,16);disk(.22,-.075,.18,.16,dark,22);disk(.22,-.075,.215,.132,'f6efdb',22);for(let i=0;i<9;i++){
      const a=-2+i*.5;c([.22+.101*Math.sin(a),-.075+.101*Math.cos(a),.219],[.22+.122*Math.sin(a),-.075+.122*Math.cos(a),.219],.004,dark,5);
    }
    for(const dx of [-.245,-.065])b(dx,-.16,.104,.018,.25,.016,metal);
  }else if(/^\dA/.test(id)||/^M[123]$/.test(id)){
    const motor=id[0]==='M';c([-.34,0,0],[.22,0,0],motor?.22:.14,motor?blue:metal,16);
    for(const dx of [-.33,-.24,-.15,-.06,.04,.16])c([dx,0,0],[dx+.022,0,0],motor?.25:.151,motor?blue:base);
    c([.18,0,0],[.45,0,0],.066,metal);b(-.04,-.23,0,.64,.06,.32,dark);
  }else if((item.section==='air'||item.section==='kp'||item.section==='kh')&&!/^B/.test(id)||/^YV/.test(id)){
    b(0,0,0,.69,.32,.28,metal);b(-.31,.02,.02,.16,.37,.31,dark);b(.31,.02,.02,.16,.37,.31,blue);
    for(const dx of [-.20,.06,.23]){c([dx,-.14,0],[dx,-.26,0],.055,'bf9355',6);c([dx,-.25,0],[dx,-.34,0],.033,'428bb7');}
    if(id==='0V11'&&!openable)b(0,.225,.02,.50,.09,.13,'c74e39');
  }else if(/^H\d|^S[14567]$/.test(id)){
    disk(0,0,.12,.25,dark,18);
    if(/^S[467]$/.test(id)){
      disk(0,0,.13,.31,'f0b438',26);disk(0,0,.16,.154,'832c25',24);
      disk(0,0,.19,.155,'77251e',24);disk(0,0,.22,.266,'982819',24);
      disk(0,0,.25,.246,'d94226',24);
    }else disk(0,0,.20,.205,id==='S5'?'3485bd':id==='H3'?'49a76f':id==='H1'?base:'d85b47',22);
  }else if(/^B\d|^S(2|3|9|10|11)$/.test(id)){
    b(0,0,.04,.53,.42,.26,dark);c([-.30,.05,.04],[.18,.05,.04],.13,metal);disk(.10,.09,.18,.044,'d6ba52');
  }else{
    const strip=/^X/.test(id),fuse=/^Q/.test(id),relay=/^K/.test(id),plc=/^(MOD|U2)/.test(id);
    b(0,0,-.015,.85,.66,.24,strip?'8b9b8e':base);b(0,0,.11,.80,.55,.105,relay?dark:strip?'a8afa1':base);
    if(id==='Q2'){
      // Recesses for the separate cartridge carriers share the same hinge.
      for(const side of [-1,1]){
        const mid=side*.178;
        b(mid,0,.165,.347,.40,.05,'9ca99e');
        b(mid,.008,.191,.295,.33,.021,'293940');
        b(mid,.176,.212,.31,.032,.02,'f1ebd8');
        b(mid,-.158,.213,.31,.029,.03,'84928c');
        b(mid+.11,.176,.226,.039,.018,.012,'537f75');
        if(!openable)b(mid,.038,.232,.271,.139,.068,'426882');
        for(const sy of [-1,1])b(side*.375,sy*.18,.18,.043,.19,.04,'edf0de');
      }
      b(0,0,.196,.021,.4,.037,'d9ddcc');
      b(0,-.214,.196,.18,.032,.031,'5c6e71');
    }else if(id==='KM3'||id==='KM4'){
      b(0,0,.165,.775,.423,.04,'293d47');
      b(-.052,0,.191,.576,.351,.041,'c8d1c7');
      b(-.052,.013,.21,.492,.223,.029,'546761');
      b(-.10,.024,.219,.31,.144,.024,'273c43');
      b(-.10,-.005,.229,.226,.043,.021,'a5b3aa');
      b(.284,.006,.192,.124,.353,.054,'719485');
      b(.284,.113,.223,.104,.066,.015,'e6e9db');
      for(const y of [-.09,-.055,-.02,.015])b(.284,y,.224,.082,.015,.013,'40584f');
      for(const dx of [-.36,-.175,.005,.185,.365])for(const dy of [-.19,.19])
        b(dx,dy,.199,.018,.062,.032,'697f7e');
      for(const dy of [-.123,.125])b(-.052,dy,.23,.47,.018,.026,'f5f0d7');
    }else if(id==='KA1'){
      b(0,0,.178,.773,.45,.054,'202d34');
      b(0,0,.219,.474,.325,.043,'708581');
      b(0,0,.247,.322,.235,.026,'263c42');
      b(0,.008,.271,.194,.042,.037,'d9e3d3');
      for(const d of [-1,1]){
        for(let i=0;i<6;i++)b(d*.312,i*.05-.128,.211,.098,.019,.016,'4a5e61');
        b(0,d*.187,.211,.507,.035,.021,'e7e4c9');
      }
    }else if(strip){for(let i=0;i<8;i++){const dx=(i-3.5)*.1;b(dx,0,.15,.014,.61,.1,'64756e');}}
    else if(fuse){b(0,.03,.175,.55,.29,.09,dark);if(!openable)b(0,.055,.23,.47,.105,.08,'397598');}
    else if(relay){b(-.12,.025,.173,.35,.19,.05,'516765');b(-.12,.035,.206,.17,.08,.04,'c5d3c3');b(.22,.015,.176,.16,.23,.045,'709f8c');}
    else if(plc){b(0,.01,.17,.65,.31,.05,dark);for(let i=0;i<8;i++)disk(-.26+i*.074,.06,.212,.018,i%3?'759383':'72ce94',6);}
    else{b(-.13,.025,.175,.36,.19,.05,blue);for(let i=0;i<5;i++)b(.13+i*.04,0,.17,.014,.24,.055,dark);}
  }
  for(const [i,pin] of item.pins.entries()){
    const [dx,dy,dz]=terminalPosition(i,item.pins.length),r=item.pins.length>22?.022:.033;
    if(id==='S8'){disk(dx*.72,dy*.78,-.412,r,'cac4a7',8);continue;}
    if(['KM3','KM4','Q2','KA1'].includes(id)){
      disk(dx,dy,dz-.012,.053,'334447');
      disk(dx,dy,dz-.006,.042,'6e7774');
    }
    disk(dx,dy,dz,r,metal,8);b(dx,dy,dz+.004,r*1.25,.009,.006,dark);
  }
}

const inspectionRows={
  cabinet:[['Q2','Q3','Q4','Q5','Q6','Q8'],['U1','U3','KA1','KM1','KM2','KM3','KM4'],['U2','MOD0','MOD1','MOD3','MOD5','R1'],['XR0','XR2','XP1','X1','X2','XF1','XM1']],
  air:[['P2','0V11','0Z10','0V10','YV10','D1'],['YV0','0V0','YV1'],['1V1','1V2','1A1','1V3','1V4','1A2']],
  pulpit:[['H1','H2','H3'],['MOD.2','S1','S8'],['S4','S5','Q1']]
};
export function layoutRows(zone){
  const items=devices.filter(item=>item.section===zone);
  const rows=(inspectionRows[zone]||[]).map(row=>row.filter(id=>items.some(d=>d.id===id)));
  const extra=items.filter(item=>!rows.some(row=>row.includes(item.id)));
  for(let i=0;i<extra.length;i+=5)rows.push(extra.slice(i,i+5).map(d=>d.id));
  return rows;
}
export const cabinetLocations=new Map(layoutRows('cabinet').flatMap((row,r)=>row.map((id,i)=>
  [id,[-2.285+(i-(row.length-1)/2)*.128,1.67-r*.206,.733]])));
