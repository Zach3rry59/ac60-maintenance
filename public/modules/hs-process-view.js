// Maquettes en coupe. Toutes les courses, y compris les attentes en bout de
// tapis, sont asservies au lot du moteur. Aucune horloge de fabrication locale.
const Y=1.02,Z=.10,X=[-4.5,-1.5,1.5,4.5];
const ink='17313d',iron='415666',steel='95acb3',chrome='d8e6e5',ivory='fff1cc',gold='f7b02f',
  orange='e76123',ruby='b43138',sea='11899a',ice='87e1e6',mint='58bc91',kraft='c98c54';
const colors={sirop:'087786',grain:'367660',billes:'3865a3',papier:'236f92',savon:'177565',bois:'b43d34'};
const {PI,sin,cos}=Math;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const ramp=(t,a,b)=>ease((t-a)/(b-a));
const pulse=(t,a,b,c,d)=>ramp(t,a,b)-ramp(t,c,d);
const mix=(a,b,t)=>a+(b-a)*t;
const pair=id=>['sirop','grain','billes'].includes(id);
const dockX=i=>7.15-i*.785;
const queueX=(i,j)=>X[i]-1.081-.757*j;

function yCyl(g,x,y,z,r,h,c,n=10){
  g.cyl([x,y,z],[x,y+h,z],r,c,n);
}
function wheel(g,x,y,z,r,w,c,n=12){
  g.cyl([x,y,z-w/2],[x,y,z+w/2],r,c,n);
}
function cone(g,x,y,z,h,r0,r1,c,n=12){
  const at=(i,r,v)=>[x+r*cos(2*i*PI/n),y+v,z+r*sin(2*i*PI/n)];
  for(let i=0;i<n;i++)g.face([at(i,r0,0),at(i,r1,h),at(i+1,r1,h),at(i+1,r0,0)],c,null,.24);
}
function ball(g,x,y,z,r,c){
  cone(g,x,y-r,z,r*.7,r*.3,r,c,6);
  cone(g,x,y-.3*r,z,r*.77,r,r*.91,c,6);
  cone(g,x,y+.47*r,z,r*.53,r*.91,r*.26,c,6);
}

// Une seule géométrie par type de pièce, plusieurs poses dans le même rendu.
// Les opérateurs de pose reçoivent la table de pièces de la scène courante.
function rig(g,id){
  const root=g.group('processLine'),meshes=new Map();
  root.movers=[];root.models=[];
  function model(key,draw){
    const name='process:'+root.models.length,part=g.group(name);
    if(meshes.has(key)){
      const sample=meshes.get(key);
      part.vertices=sample.vertices;part.faces=sample.faces;
    }else{
      draw(g);meshes.set(key,part);
    }
    root.models.push(name);
    return name;
  }
  return {g,id,model,move:fn=>root.movers.push(fn)};
}
function put(parts,name,x,y,z,sx=1,sy=1,sz=1,yaw=0,roll=0){
  const part=parts[name],m=part.matrix??=new Float32Array(16);
  const c=cos(yaw),s=sin(yaw),a=cos(roll),b=sin(roll);
  m[0]=sx*c*a;m[1]=sx*b;m[2]=-sx*s*a;
  m[4]=-sy*c*b;m[5]=sy*a;m[6]=sy*s*b;
  m[8]=sz*s;m[9]=0;m[10]=sz*c;
  m[12]=x;m[13]=y;m[14]=z;m[15]=1;
  part.visible=sx>0&&sy>0&&sz>0;
  return part;
}
function arrow(g,x,y,z,c){
  g.face([[x-.07,y+.045,z],[x-.07,y-.045,z],[x+.024,y,z]],c);
}
function track(r,i){
  const {g,id,model,move}=r,x=X[i],accent=colors[id],{box}=g;
  g.group('conveyor'+i);
  const left=i?x-1.5:-7.52,right=i===3?7.53:x+1.5,l=right-left,m=(right+left)/2;
  box(m,Y-.074,Z,l-.008,.14,.84,ink);
  for(const d of [-1,1]){
    box(m,Y-.102,Z+d*.43,l-.007,.173,.042,steel);
    box(m,Y-.141,Z+d*.453,l-.012,.048,.01,accent);
    for(const k of [-1,1]){
      const u=x+k*.93,v=Z+d*.35;
      box(u,.476,v,.107,.82,.107,iron);
      box(u,.053,v,.162,.09,.15,ink);
      box(u,.294,v,.137,.084,.137,accent);
    }
    box(x,.264,Z+d*.35,1.91,.083,.086,steel);
  }
  // Motoréducteur et carter accessibles visuellement au bord du tapis.
  const motor=x+.93;
  box(motor,.713,Z+.26,.298,.27,.25,iron);
  wheel(g,motor,.72,Z+.405,.131,.13,accent);
  wheel(g,motor,.72,Z+.474,.101,.022,ink);
  for(let k=-2;k<=2;k++)box(motor,.72+k*.031,Z+.487,.16-.012*Math.abs(k),.01,.018,steel);
  box(m,.815,Z,l-.026,.078,.802,iron);
  for(let u=left+.2;u<right-.05;u+=.39)arrow(g,u,Y-.066,Z+.454,ivory);
  // Poste sur piètement réglable, avec embase et îlot de distributeurs.
  box(x,.495,-.672,1.59,.898,.70,accent);
  box(x,.50,-.307,1.492,.735,.056,steel);
  box(x,.50,-.273,.02,.72,.01,iron);
  box(x,.973,-.679,1.683,.079,.76,iron);
  for(let k=0;k<5;k++)box(x-.5,.37+.046*k,-.27,.291,.021,.027,iron);
  if(i!==3||!pair(id))for(const d of [-1,1]){
    const u=x+d*.777;
    box(u,1.665,-.69,.085,1.34,.1,steel);
    box(u,1.738,-.635,.023,1.16,.011,iron);
    box(u,1.071,-.69,.128,.136,.14,ink);
  }
  if(i!==3||!pair(id)){
    box(x,2.322,-.68,1.663,.129,.15,accent);
    box(x,2.24,-.666,1.507,.04,.108,ivory);
  }
  for(let k=0;k<4;k++){
    const u=x-.69+k*.076;
    box(u,1.181,-.518,.067,.219,.12,iron);
    box(u,1.148,-.448,.064,.125,.043,steel);
    box(u,1.247,-.449,.043,.039,.037,orange);
    g.rod([u,1.27,-.468],[u,1.355+k*.028,-.48],.012,sea);
  }
  const cleats=model('cleats'+i,()=>{
    const n=Math.round(l/.29);
    for(let k=0;k<n;k++){
      const u=left+l*k/n;
      box(u,.001,0,.012,.003,.815,'516770');
      box(u+.018,.002,.369,.049,.004,.063,accent);
    }
  });
  move((p,f)=>{
    const s=f.stations[i],pitch=l/Math.round(l/.29);
    const travel=4*(1-ease(s.incoming))+7*ease(s.moving);
    put(p,cleats,(travel%1)*pitch,Y,Z);
  });
}
function ends({g,id}){
  const {box}=g;
  g.group('processEnds');
  for(const x of [-7.21,7.21]){
    for(const z of [-.24,.44]){
      box(x,.465,z,.145,.88,.118,iron);
      box(x,.055,z,.2,.1,.18,ink);
    }
    box(x,.236,Z,.14,.14,.73,steel);
    box(x,.718,Z,.53,.27,.785,colors[id]);
  }
  for(const d of [-1,1]){
    box(6.41,1.052,Z+d*.409,2.234,.061,.039,steel);
    for(const x of [5.51,6.32,7.14])box(x,.98,Z+d*.428,.046,.262,.064,gold);
  }
  box(7.51,1.095,Z,.043,.153,.861,gold);
  // Table de sortie et bacs latéraux de non-conformes.
  for(const x of [4.5,...(['grain','sirop'].includes(id)?[1.5]:[])]){
    const u=x+.99;
    box(u,.394,-.965,.855,.779,.723,ruby);
    box(u,.777,-.975,.818,.023,.68,ink);
    for(const d of [-1,1]){
      box(u+d*.419,.869,-.96,.032,.217,.745,ruby);
      box(u,.845,-.96+d*.36,.82,.17,.029,ruby);
    }
    box(u,.965,-.5,.786,.06,.436,steel);
  }
}
function tag(g,x,y,z,w,c){
  g.box(x,y,z,w,.094,.009,ivory);
  g.box(x-w*.35,y,z+.007,w*.18,.069,.008,c);
  for(let k=0;k<6;k++)g.box(x+w*(.035+k*.069),y,z+.007,k%3?.006:.012,.059,.009,ink);
}


// Le verre est ouvert côté allée. On lit le niveau directement, sans
// transparence dépendante de l'ordre des maillages ni seconde vue du produit.
const fillHeight=.26,neck=.36,lidHeight=.062;
const radius=id=>id==='grain'?.137:.111;
function flacon(g,id,x,y,z){
  const r=radius(id);
  yCyl(g,x,y,z,r,.026,ice);
  for(const d of [-1,1]){
    g.rod([x+d*r*.94,y+.018,z],[x+d*r*.94,y+.30,z],.011,'b5eeeb');
    g.rod([x+d*r*.94,y+.302,z],[x+d*.078,y+.34,z],.011,chrome);
  }
  const point=(k,h)=>[x+r*cos(k*PI/6),y+h,z-r*sin(k*PI/6)];
  for(let k=0;k<6;k++){
    const wall=[point(k,.022),point(k,.297),point(k+1,.297),point(k+1,.022)];
    g.face(wall,k===2?'72a3b8':'5c99ae',null,.51);
    g.face(wall.slice().reverse(),'618c9a',null,.51);
  }
  yCyl(g,x,y+.292,z,r,.018,ice);
  cone(g,x,y+.31,z,.034,r,.075,ice);
  yCyl(g,x,y+.344,z,.076,.019,chrome);
  yCyl(g,x,y+.363,z,.055,.003,iron);
}
function pellets(g,x,y,z,green=false){
  for(let n=0;n<3;n++)for(let k=0;k<4;k++){
    const a=PI*k/2+n*.64;
    ball(g,x+.06*cos(a),y+.024+.038*n,z+.06*sin(a),.034,
      green?k%2?'59b735':'259453':k%2?ivory:chrome);
  }
}
function filling(g,id,x,y,z,h=1){
  const r=radius(id)-.009;
  if(id==='billes'){
    pellets(g,x,y,z);
    if(h===1)pellets(g,x,y+.125,z,true);
  }else{
    const amber=id==='sirop',level=fillHeight*h;
    yCyl(g,x,y,z,r,level,amber?'eb8124':'da942d');
    yCyl(g,x,y+level-.013,z,r+.001,.017,amber?'ffc145':'f8d265');
    if(amber)g.box(x-.034,y+level*.51,z+r*.951,.014,level*.77,.006,'f8b451');
    else for(let j=0;j<4;j++)for(let k=-1;k<=1;k++){
      const u=x+k*.068+.009*(j%2);
      wheel(g,u,y+(.043+j*.057)*h,z+r*(k?.81:1),.023,.014,(j+k)%2?'ffe085':'c77920',6);
    }
  }
}
function cap(g,id,x,y,z){
  yCyl(g,x,y,z,.092,lidHeight,id==='billes'?'cb3d35':id==='grain'?sea:'c13d34');
  yCyl(g,x,y+.005,z,.094,.012,ivory);
  for(let k=0;k<5;k++){
    const a=(k-2)*.51;
    yCyl(g,x+.09*sin(a),y+.022,z+.09*cos(a),.005,.036,chrome,5);
  }
}
function cradle(g,x,y,z){
  g.box(x,y+.024,z,.511,.048,.329,iron);
  g.box(x,y+.027,z+.166,.477,.02,.012,gold);
  yCyl(g,x-.105,y+.048,z,.128,.018,ink);
  yCyl(g,x+.12,y+.048,z,.094,.018,ink);
}
function carton(g,x,y,z){
  g.box(x,y+.022,z,.694,.044,.424,kraft);
  for(const side of [-1,1]){
    g.box(x+.332*side,y+.226,z,.03,.45,.424,kraft);
    g.box(x+.334*side,y+.078,z+.214,.026,.148,.014,ivory);
  }
  g.box(x,y+.22,z-.2,.666,.44,.03,kraft);
  g.box(x,y+.088,z+.2,.66,.146,.03,'d89f62');
  tag(g,x,y+.091,z+.217,.239,sea);
}
function lid(g,x,y,z){
  g.box(x,y+.02,z,.713,.04,.441,'e8b47a');
  g.box(x,y+.041,z,.07,.009,.438,'bb7a4c');
  for(const d of [-1,1])g.box(x+d*.275,y+.02,z,.033,.049,.446,ivory);
}
function flaw(g,x,y,z){
  for(let i=0;i<2;i++)g.rod([x-.056,y+(i?-.052:.052),z],[x+.056,y+(i?.052:-.052),z],.015,'ee3930');
}
function numberPack(g,id,stage,defect){
  if(stage===4){
    carton(g,0,0,0);
    for(const d of [-.16,.16]){
      flacon(g,id,d,.044,0);filling(g,id,d,.07,0);
      cap(g,id,d,.044+neck,0);
    }
    if(!defect)lid(g,0,.467,0);
    else flaw(g,0,.084,.226);
    return;
  }
  const b=id==='billes',x=b?-.105:0,y=b?.066:0;
  if(b)cradle(g,0,0,0);
  flacon(g,id,x,y,0);
  if(stage>0){
    if(b){
      if(defect!==1)pellets(g,x,y+.026,0);
      if(stage>=2&&defect!==2)pellets(g,x,y+.15,0,true);
    }else filling(g,id,x,y+.026,0,defect===1?.36:1);
  }
  if(stage>=(b?3:2)){
    if(defect!==(b?3:2))cap(g,id,x,y+neck,0);
  }else if(b)cap(g,id,.12,.066,0);
  if(defect===3&&!b)flaw(g,0,.167,.139);
}
const tissue=['f0dfc0','fff2e3','f8f6cd'];
function sheets(g,x,y,z){
  for(let i=0;i<6;i++)g.box(x+.009*(i%3),y+i*.025+.015,z,.552,.024,.395,tissue[i%3]);
}
function shreds(g,x,y,z){
  for(let k=0;k<34;k++){
    const a=k*1.57+k*.26,u=x+.183*cos(a),v=z+.145*sin(a*1.6);
    const q=y+.015+k*.005,w=v+.081*sin(a),h=.031*cos(a);
    const ribbon=[[u-.09,q,v],[u+.093,q+h,w],[u+.093,q+h+.024,w+.026],[u-.09,q+.024,v+.024]];
    g.face(ribbon.slice().reverse(),tissue[(k+1)%3]);g.face(ribbon,tissue[k%3]);
    g.box(u,y+.016+k*.005,v,.171,.011,.036,tissue[k%3]);
  }
}
function brick(g,x,y,z,short){
  g.box(x,y+(short?.067:.104),z,.483,short?.134:.208,.352,'bc9872');
  for(let k=0;k<(short?4:7);k++){
    g.box(x,y+.023+.028*k,z+.177,.475,.008,.01,k%2?'dcc693':'a07a60');
    g.box(x+.012*cos(k),y+(short?.136:.21),z-.124+k*.041,.433,.007,.024,k%2?'ceb082':'dbc09e');
  }
}
function wrap(g,x,y,z,w,h,d){
  for(const side of [-1,1]){
    g.box(x,y+.008,z+side*d/2,w,.016,.018,ice);
    g.box(x,y+h,z+side*d/2,w,.018,.018,'bfefef');
    g.box(x+side*w/2,y+h/2,z,.018,h,d,'86c3ce');
  }
  for(const side of [-1,1]){
    const u=x+side*w*.26;
    g.rod([u-.042,y+.009,z+d/2+.006],[u+.042,y+h,z+d/2+.006],.011,ice);
  }
}
function soap(g,x,y,z,h=.196,w=.431){
  g.box(x,y+h/2,z,w,h,.296,'9de4bc');
  g.box(x,y+h,z,w-.051,.022,.261,'b3ecd3');
}
function stamp(g,x,y,z){
  for(let i=0;i<3;i++)wheel(g,x-.076+i*.074,y+.073+i*.018,z+.151,.026+i*.009,.019,'299b81');
  g.box(x,y+.191,z,.27,.012,.16,'8ad9aa');
  for(let i=-1;i<=1;i++)g.box(x+i*.059,y+.199,z,.026,.012,.09,sea);
}
function paperBand(g,x,y,z){
  g.box(x,y+.103,z,.331,.215,.324,sea);
  g.box(x,y+.212,z,.218,.009,.193,ivory);
  tag(g,x,y+.105,z+.164,.244,mint);
}
function board(g,x,y,z,w=.575,even=true){
  g.box(x,y+.041,z,w,.082,.39,even?'daa469':'b77d49');
  for(const d of [-1,1]){
    g.box(x,y+.041,z+d*.195,w-.048,.014,.006,'8d583c');
    g.box(x,y+.082,z+d*.098,w-.074,.006,.02,'e8b77c');
  }
}
function skid(g,x,y,z){
  for(const u of [-.266,0,.266])g.box(x+u,y+.036,z,.081,.072,.46,'875235');
  g.box(x,y+.083,z,.673,.026,.47,'dfb477');
}
function stack(g,x,y,z,bad){
  skid(g,x,y,z);
  for(let k=0;k<4;k++)board(g,x+(bad===2&&k===3?.092:0),y+.096+k*.084,z,bad===1?.49:.575,k%2===0);
}
function bundled(g,id,stage,bad){
  switch(id){
    case 'papier':
      if(stage===0)return sheets(g,0,0,0);
      if(stage===1)return shreds(g,0,0,0);
      brick(g,0,0,0,bad===1||bad===2);
      if(stage===3||stage===4&&bad)wrap(g,bad===3?.065:0,0,0,.564,.258,.414);
      if(stage===4&&!bad){wrap(g,0,0,0,.49,.221,.371);tag(g,0,.114,.195,.217,sea);}
      break;
    case 'savon':
      if(stage===0){
        for(let i=0;i<20;i++)ball(g,.173*cos(i*2.7),.051+.047*(i%3),.115*sin(i*1.6),.046,i%2?mint:'a2efc7');
      }else{
        soap(g,0,0,0,bad===1?.119:stage>2?.174:.196,stage===1?.645:bad===2?.319:.431);
        if(stage>=3&&bad!==1&&bad!==3)stamp(g,0,0,0);
        if(stage===4&&bad!==4)paperBand(g,bad?.09:0,0,0);
      }
      break;
    case 'bois':
      if(stage<2){
        for(let i=0;i<4;i++)board(g,0,i*.084,0,stage===0?.731:bad===1?.49:.575,i%2===0);
      }
      else stack(g,0,0,0,bad);
      if(stage>=3)wrap(g,0,.098,0,.601,bad===3?.169:.348,.408);
      if(bad===4)g.box(.273,.284,.252,.029,.234,.223,ice);
      if(stage===4&&!bad)tag(g,0,.263,.22,.21,ruby);
      break;
  }
  if(bad&&stage===4)flaw(g,0,.146,.247);
}
// Mise en mémoire des variantes d'un même encours, y compris les manques
// de dose et l'absence de bouchon. Les objets identiques partagent le maillage.
function product({model,id},stage){
  const draw=defect=>model('product'+stage+'_'+defect,g=>{
    if(pair(id))numberPack(g,id,stage,defect);
    else bundled(g,id,stage,defect);
  });
  const healthy=draw(0),bad=[];
  if(stage){
    if(stage<4||!pair(id))for(let i=1;i<=stage;i++)bad.push(draw(i));
  }
  return (p,item,x,y=Y,z=Z,sx=1,sy=1,sz=1,roll=0)=>{
    const defect=item?.bad&&(item.badAt??stage-1)<stage;
    return put(p,defect?(bad[item.badAt]??bad[0]??healthy):healthy,x,y,z,sx,sy,sz,0,roll);
  };
}
const container=(item,j)=>{
  const at=item?.pair?.[j]??(j===0?item?.badAt:-1);
  return {bad:at>=0,badAt:at};
};
const bundleCenter=X[3]+.556;
function slotX(f,i,n){
  const shift=i===3&&pair(f.id)?0:ease(f.stations[i].incoming);
  return queueX(i,n+shift);
}
function inletX(f,i,j=0){
  let x=X[i];
  if(i===3&&pair(f.id))x-=j?(f.id==='billes'?.64:.425):.105;
  if(i===0&&f.id==='savon')x-=.414;
  return mix(queueX(i,j),x,ease(1-f.stations[i].incoming));
}
function travelX(f,i){
  const s=f.stations[i],t=ease(s.moving),from=i===3&&pair(f.id)?bundleCenter:X[i];
  if(s.reject)return mix(from,X[i]+.99,ramp(t,0,.49));
  const next=f.stations[i+1];
  return mix(from,next?slotX(f,i+1,next.queue.length):dockX(f.dock.length),t);
}
const grabX=(b,t)=>mix(X[3]-(b?.4775:.265),bundleCenter,ramp(t,.268,.391));
const carriedX=(b,t,j)=>grabX(b,t)+(j?-1:1)*mix(b?.2675:.16,.16,ramp(t,.144,.264));
const extrusionX=t=>X[0]-.231+.316*ramp(t,.222,.939);

// La caméra suit le support tant que la pièce voyage sur palette, puis la
// prise de la pince. Une caisse au quai répond aux deux identifiants.
export function locateLot(flow,id){
  const contains=v=>v?.ids.includes(id);
  const dock=flow.dock.findIndex(contains);
  if(dock>=0)return {x:dockX(dock),i:4};
  for(let i=0;i<flow.stations.length;i++){
    const s=flow.stations[i],waiting=s.queue.findIndex(contains);
    if(waiting>=0)return {x:slotX(flow,i,waiting),i};
    if(!contains(s.item))continue;
    const j=s.item.ids.indexOf(id);
    if(s.moving)return {x:travelX(flow,i),i};
    if(s.incoming)return {x:inletX(flow,i,j),i};
    if(i===3&&pair(flow.id))return {x:carriedX(flow.id==='billes',s.progress,j),i};
    if(i===0&&flow.id==='savon')return {x:s.progress<.222?X[0]-.414:extrusionX(s.progress),i};
    return {x:X[i],i};
  }
  return null;
}
// Files de deux places. Les produits déjà finis gardent leurs propres
// défauts si la machine est réparée ou s'arrête pendant le transfert.
function transit(r,i){
  const packed=pair(r.id)&&i===3;
  const waiting=[product(r,i),product(r,i)],one=product(r,i),two=packed?product(r,i):null;
  const out=product(r,i+1),supply=i===0?product(r,0):null;
  const bay=i===3?[product(r,4),product(r,4),product(r,4)]:null;
  r.move((p,f)=>{
    const s=f.stations[i],item=s.item;
    if(supply&&f.supply>0)supply(p,null,-7.16);
    if(bay)f.dock.forEach((v,n)=>bay[n](p,v,dockX(n)));
    s.queue.forEach((v,n)=>waiting[n](p,v,slotX(f,i,n)));
    if(!item)return;
    if(s.incoming){
      const t=ease(1-s.incoming);
      if(packed){
        one(p,container(item,0),inletX(f,i,0));
        two(p,container(item,1),inletX(f,i,1));
      }else if(!i&&r.id==='savon'){
        one(p,item,inletX(f,i),Y+1.289*t,Z,1,1,1,-.4*t);
      }else one(p,item,inletX(f,i));
    }else if(s.moving>0){
      const t=ease(s.moving);
      if(s.reject){
        if(packed)return; // la pince conserve les deux contenus distincts
        const back=ramp(t,.36,.95),drop=ramp(t,.78,1);
        out(p,item,travelX(f,i),Y-.227*drop,Z-1.09*back,1,1,1,-.23*drop);
      }else{
        out(p,item,travelX(f,i));
      }
    }
  });
}
function frame({g,id},x){
  const {box}=g,c=colors[id];
  for(const d of [-1,1]){
    const u=x+d*.567;
    box(u,1.666,-.353,.083,1.329,.087,steel);
    box(u,1.67,-.306,.025,1.283,.009,iron);
    box(u,2.273,-.018,.113,.099,.797,iron);
    for(const y of [1.052,2.244])box(u,y,-.352,.145,.116,.133,c);
  }
  box(x,2.253,.225,1.298,.122,.161,c);
  for(const d of [-1,1])wheel(g,x+.558*d,2.252,.31,.033,.026,chrome,6);
}
function hopper(g,x,z,color,y=1.79){
  yCyl(g,x,y-.152,z,.054,.168,iron);
  cone(g,x,y,z,.194,.082,.296,steel);
  yCyl(g,x,y+.194,z,.295,.286,color,14);
  for(const h of [.194,.459])yCyl(g,x,y+h,z,.304,.029,chrome,14);
  yCyl(g,x,y+.487,z,.278,.022,color,14);
  g.box(x,y+.339,z+.293,.105,.214,.023,ink);
  for(let i=0;i<4;i++)g.box(x,y+.267+.047*i,z+.306,.079,.025,.014,i===3?steel:ivory);
}
function dose(r,i){
  const {g,id,model}=r,x=X[i],b=id==='billes',liquid=id==='sirop',at=x-(b?.105:0);
  const tint=b?(i?mint:ivory):liquid?'d87928':gold;
  g.group('doser'+i);
  if(b&&i){
    // Fermoir intermédiaire P2 en position haute pour la recette bicolore.
    g.box(x-.93,1.668,-.287,.107,1.268,.176,iron);
    g.box(x-.93,2.153,-.08,.182,.098,.563,sea);
    yCyl(g,x-.93,1.747,Z,.036,.387,chrome);
    yCyl(g,x-.93,1.725,Z,.095,.044,ink);
  }
  hopper(g,at,Z,tint);
  g.box(at,1.891,-.33,.152,.093,.535,steel);
  for(const d of [-1,1]){
    g.box(at+d*.35,1.228,-.285,.111,.111,.238,ink);
    g.box(at+d*.35,1.228,-.161,.062,.054,.016,orange);
  }
  if(liquid){
    const u=x-.52;
    yCyl(g,u,1.355,-.255,.148,.711,'bd782a');
    for(let j=0;j<=5;j++)g.box(u,1.422+j*.106,-.106,j%2?.089:.14,.016,.018,ivory);
    for(const h of [1.283,2.065])yCyl(g,u,h,-.255,.168,.069,iron);
    g.rod([u,2.128,-.255],[u,2.385,-.255],.042,steel);
    g.rod([u,2.385,-.255],[at,2.385,Z],.046,steel);
    g.rod([at,2.385,Z],[at,2.251,Z],.046,steel);
    for(const h of [1.316,2.191])g.box(u+.129,h,-.123,.143,.093,.131,sea);
  }else if(!b){
    yCyl(g,x,Y+.004,Z,.348,.024,steel,14);
    g.box(x+.534,1.277,-.136,.247,.097,.171,ink);
    yCyl(g,x+.534,1.325,-.136,.065,.132,chrome);
    yCyl(g,x+.534,1.452,-.136,.047,.049,steel);
  }
  const empty=product(r,i);
  const level=model('level'+i,()=>b?pellets(g,0,0,0,i===1):filling(g,id,0,0,0));
  const drops=model('fall'+i,()=>{
    if(liquid)yCyl(g,0,0,0,.023,1,tint);
    else for(let j=0;j<(b?2:6);j++)ball(g,.018*sin(j*4),-.036*j,0,b?.031:.016,j%2?tint:i?mint:ivory);
  });
  const rotary=model('rotor'+i,()=>{
    yCyl(g,0,0,0,.114,.093,iron);
    for(let k=0;k<6;k++)yCyl(g,.104*sin(PI*k/3),0,.104*cos(PI*k/3),.015,.096,gold,6);
    yCyl(g,0,-.074,0,.049,.079,chrome);
  });
  const piston=liquid?model('piston',()=>{
    yCyl(g,0,0,0,.164,.042,steel);
    yCyl(g,0,.042,0,.016,.36,chrome);
  }):null;
  r.move((p,f)=>{
    const s=f.stations[i],active=s.item&&!s.incoming&&!s.moving,t=active?s.progress:0;
    const good=s.item?.badAt!==i;
    const dose=ramp(t,.194,.826)*(good?1:liquid||!b?.36:0);
    put(p,rotary,at,1.688-.035*pulse(t,.05,.16,.85,.96),Z,1,1,1,dose*PI*4);
    if(piston)put(p,piston,x-.52,1.392+.393*pulse(t,0,.2,.26,.86),-.255);
    if(!active)return;
    empty(p,s.item,x,Y+(id==='grain'?.025:0));
    if(dose>0)put(p,level,at,Y+(b?.092+i*.124:id==='grain'?.051:.026),Z,1,dose,1);
    if(t>.18&&t<.84&&(!b||good)){
      const fall=((t-.18)*8)%1;
      const jetBottom=Y+.026+dose*fillHeight;
      const jet=put(p,drops,at,liquid?jetBottom:1.55-.24*fall,Z,1,liquid?1.587-jetBottom:1,1);
      if(liquid)jet.glow=.14;
    }
  });
}
function closure(r,i){
  const {g,id,model}=r,x=X[i],b=id==='billes';
  g.group('capMagazine');
  const end=x-(b?.105:0),start=x+(b?.12:.49),axis=(start+end)/2;
  if(!b){
    yCyl(g,start,1.316,Z,.163,.077,iron);
    g.box(start,1.259,-.173,.121,.11,.603,steel);
    for(let j=0;j<7;j++)cap(g,id,start,1.4+j*.071,Z-.358);
    for(const d of [-1,1])yCyl(g,start+d*.105,1.343,Z-.352,.018,.638,chrome);
    yCyl(g,start,1.9,Z-.355,.14,.059,iron);
  }
  g.box(axis,1.826,-.405,.112,.946,.114,steel);
  g.box(axis,2.189,-.144,.874,.128,.585,colors[id]);
  for(const d of [-1,1])g.rod([axis-.42,2.11,Z+d*.085],[axis+.42,2.11,Z+d*.085],.021,chrome);
  const head=model('closer',()=>{
    yCyl(g,0,.027,0,.061,.118,steel);
    yCyl(g,0,.144,0,.028,.678,chrome);
    yCyl(g,0,0,0,.08,.063,iron);
    g.box(0,.034,.08,.015,.057,.013,gold);
  });
  const slide=model('slide',()=>{
    g.box(0,0,0,.204,.132,.254,iron);
    g.box(0,.03,.13,.142,.06,.021,gold);
  });
  const top=model('cap',()=>cap(g,id,0,0,0));
  const bottle=model('bottle',()=>flacon(g,id,0,0,0));
  const full=model('full',()=>filling(g,id,0,0,0));
  const bed=b?model('cradle',()=>cradle(g,0,0,0)):null;
  const low=b?model('white',()=>pellets(g,0,0,0)):null;
  const high=b?model('green',()=>pellets(g,0,0,0,true)):null;
  r.move((p,f)=>{
    const s=f.stations[i],active=s.item&&!s.incoming&&!s.moving,t=active?s.progress:0;
    const pick=b?Y+.066:1.394,rest=Y+neck+(b?.066:0);
    const cross=pulse(t,.32,.52,.86,1),u=mix(start,end,b?cross:(1-cos(cross*PI))/2);
    const reach=Z-(b?0:.243*sin(cross*PI));
    const h=1.803-(1.803-pick)*pulse(t,.027,.169,.226,.337)-(1.803-rest)*pulse(t,.517,.633,.797,.918);
    const turn=b?0:ramp(t,.66,.784)*4*PI;
    put(p,head,u,h+lidHeight,reach,1,1,1,turn);
    put(p,slide,u,2.11,reach);
    if(!active)return;
    const bad=s.item.badAt;
    if(b)put(p,bed,x,Y,Z);
    put(p,bottle,end,Y+(b?.066:0),Z);
    if(bad!==0||!b)put(p,b?low:full,end,Y+(b?.092:.026),Z,1,bad===0?.36:1,1);
    if(b&&bad!==1)put(p,high,end,Y+.216,Z);
    if(bad!==i)put(p,top,t<.17?start:t<.77?u:end,t<.17?pick:t<.77?h:rest,t<.77?reach:Z,1,1,1,turn);
  });
}
function inspection(r){
  const {g,model}=r,x=X[2];
  g.group('vision');
  frame(r,x);
  g.box(x,1.321,-.396,.739,.661,.119,ink);
  const light=model('backlight',()=>g.box(0,0,0,.654,.542,.038,chrome));
  const scan=model('scan',()=>g.box(0,0,0,.453,.013,.024,ice));
  g.box(x+.309,1.896,.168,.248,.199,.23,ink);
  g.cyl([x+.309,1.833,.185],[x+.23,1.691,.158],.081,steel);
  g.cyl([x+.237,1.694,.158],[x+.212,1.651,.152],.066,sea);
  const part=product(r,3);
  g.group('rejectSupport');
  g.box(x+.981,1.012,.539,.283,.294,.122,iron);
  g.box(x+.981,1.11,.569,.305,.137,.084,steel);
  const ejector=model('ejector',()=>g.box(0,0,0,.257,.152,.046,gold));
  const rods=model('rejectRod',()=>{
    for(const d of [-1,1])g.rod([.092*d,0,0],[.092*d,0,1],.019,chrome);
  });
  r.move((p,f)=>{
    const s=f.stations[2],t=s.item&&!s.incoming&&!s.moving?s.progress:0;
    const back=s.reject?pulse(ease(s.moving),.34,.66,.69,.97):0;
    put(p,ejector,x+.981,1.118,.42-back*.619);
    put(p,rods,x+.981,1.118,.42-back*.619,1,1,.084+back*.619);
    const vision=s.devices?.find(d=>d.spec.family==='camera');
    const dark=s.isolated||vision?.faults.includes('dark');
    if(!dark)put(p,light,x,1.321,-.314).glow=t>.18&&t<.72?.9:0;
    if(!dark&&t>.21&&t<.712)put(p,scan,x,1.48-.436*ramp(t,.213,.711),.283).glow=.94;
    if(s.item&&!s.incoming&&!s.moving)part(p,s.item,x);
  });
}

// Deux biellettes rigides, coude vers le haut. La pince suit la même cible
// que les flacons. Le dernier mouvement prend un couvercle sur la tablette.
function packer(r){
  const {g,id,model}=r,b=id==='billes',x=X[3],u=bundleCenter;
  const px=x-.227,py=1.564,pz=-1.067,L=.868,c=b?sea:orange;
  g.group('packer');
  g.box(u,.53,-.889,.769,.933,1.173,iron);
  for(let j=0;j<7;j++){
    const z=-.363-j*.168;
    g.cyl([u-.354,Y-.039,z],[u+.354,Y-.039,z],.035,steel,8);
  }
  g.box(u,1.547,-.73,.776,.046,.528,iron);
  for(const d of [-1,1])g.box(u+d*.37,1.253,-.933,.034,.588,.066,steel);
  yCyl(g,px,.977,pz,.274,.306,iron);
  yCyl(g,px,1.283,pz,.231,.267,c);
  yCyl(g,px,1.51,pz,.246,.052,ink);
  const links=[0,1].map(()=>model('arm',()=>{
    g.box(L/2,0,0,L,.131,.157,c);
    g.box(L/2,0,.082,L*.757,.06,.02,ink);
    g.rod([.092,-.069,-.104],[L-.079,-.069,-.104],.027,ink);
    wheel(g,0,0,0,.121,.203,c);
    for(const d of [-1,1]){
      wheel(g,0,0,d*.104,.074,.021,iron);
      wheel(g,0,0,d*.118,.034,.019,steel,6);
    }
  }));
  function arm(p,tx,ty,tz){
    const dx=tx-px,dy=ty-py,dz=tz-pz;
    const yaw=Math.atan2(-dz,dx),tilt=Math.atan2(dy,Math.hypot(dx,dz));
    const a=Math.acos(clamp(Math.hypot(dx,dy,dz)/(2*L)));
    put(p,links[0],px,py,pz,1,1,1,yaw,tilt+a);
    put(p,links[1],px+cos(yaw)*cos(tilt+a)*L,py+sin(tilt+a)*L,pz-sin(yaw)*cos(tilt+a)*L,1,1,1,yaw,tilt-a);
  }
  const wrist=model('wrist',()=>{
    g.box(0,.086,0,.554,.061,.224,iron);
    yCyl(g,0,.103,0,.079,.129,chrome);
    yCyl(g,0,.18,0,.107,.079,c);
    for(const a of [-1,1])for(const d of [-1,1]){
      yCyl(g,d*.19,.01,a*.067,.023,.078,steel);
      yCyl(g,d*.19,0,a*.067,.047,.021,ink);
    }
  });
  const jaws=[0,1].map(()=>model('grip',()=>{
    for(const d of [-1,1])g.box(d*.16,-.018,0,.121,.199,.025,steel);
    g.box(0,.065,0,.497,.053,.063,c);
  }));
  const floor=model('carton',()=>carton(g,0,0,0)),cover=model('lid',()=>lid(g,0,0,0));
  const pair=[0,1].map(()=>({
    shell:model('bottle',()=>flacon(g,id,0,0,0)),
    full:model('full',()=>filling(g,id,0,0,0)),
    low:b?model('white',()=>pellets(g,0,0,0)):null,
    high:b?model('green',()=>pellets(g,0,0,0,true)):null,
    cap:model('cap',()=>cap(g,id,0,0,0)),pad:b?model('cradle',()=>cradle(g,0,0,0)):null
  }));
  r.move((p,f)=>{
    const s=f.stations[3],active=s.item&&!s.moving,t=active?s.progress:0;
    const eject=s.reject&&s.moving>0;
    const flight=ease(s.moving),drop=ramp(flight,.78,1);
    const dx=eject?travelX(f,3)-u:0,dz=eject?-1.09*ramp(flight,.36,.95):0;
    const dy=eject?-.221*drop:0;
    const rise=pulse(t,.131,.271,.378,.505),toward=ramp(t,.268,.391);
    const dst=grabX(b,t);
    const y=Y+mix(b?.066:0,.044,toward)+rise*.556;
    const table=-.734,pick=Y+.467;
    const coverZ=mix(table,Z,ramp(t,.747,.858));
    const coverY=mix(1.575,pick,ramp(t,.873,.94))+.423*pulse(t,.688,.744,.871,.94);
    const take=pulse(t,.53,.663,.938,1),joining=pulse(t,.536,.616,.936,1);
    const tx=dst-(u-x+(b?.477:.265))*ramp(t,.936,1);
    const ty=mix(y+neck+lidHeight,coverY+.044,take)+.411*(1-ramp(t,0,.077))+
      .313*pulse(t,.525,.585,.605,.667)+.374*ramp(t,.934,1);
    const tz=mix(Z,coverZ,joining);
    arm(p,tx,ty+.221,tz);
    put(p,wrist,tx,ty,tz);
    for(let j=0;j<2;j++)put(p,jaws[j],tx,ty,tz+(j?1:-1)*(.162-.055*pulse(t,.08,.127,.499,.526)),1,take>.36?.31:1,1);
    if(!active&&!eject)return;
    put(p,floor,u+dx,Y+dy,eject?Z+dz:mix(-1.203,Z,ramp(t,0,.215)));
    if(s.item.badAt!==3)put(p,cover,u+dx,eject?pick+dy:coverY,eject?Z+dz:coverZ);
    if(s.incoming)return;
    pair.forEach((v,j)=>{
      const bad=container(s.item,j).badAt;
      const bx=eject?u+dx+(j?-.16:.16):carriedX(b,t,j);
      const by=eject?Y+dy+.044:y,bz=Z+dz;
      if(b&&!eject&&t<.474)put(p,v.pad,x-(j?.64:.105),Y,Z-1.10*ramp(t,.172,.39),1,1-ramp(t,.367,.473),1);
      put(p,v.shell,bx,by,bz);
      if(b){
        if(bad!==0)put(p,v.low,bx,by+.026,bz);
        if(bad!==1)put(p,v.high,bx,by+.15,bz);
      }else put(p,v.full,bx,by+.026,bz,1,bad===0?.36:1,1);
      if(bad!==(b?2:1))put(p,v.cap,bx,by+neck,bz);
    });
  });
}
// Presse commune aux trois ateliers. Le déplacement de l'outil détermine
// la course du vérin et le point de contact avec la matière.
function press(r,i,profile,tool){
  const {g,model}=r,x=X[i];
  g.group('press'+i);
  frame(r,x);
  yCyl(g,x,1.761,Z,.124,.648,iron);
  for(const h of [1.804,2.369])yCyl(g,x,h,Z,.145,.045,steel);
  g.box(x,2.026,Z+.121,.077,.249,.042,sea);
  const ram=model('ram'+i,()=>{
    yCyl(g,0,.052,0,.051,.73,chrome);
    g.box(0,.073,0,.472,.083,.237,iron);
    tool(g);
  });
  r.move((p,f)=>{
    const s=f.stations[i],t=s.item&&!s.incoming&&!s.moving?s.progress:0;
    put(p,ram,x,Y+profile(t),Z);
  });
}
function platen(g){
  g.box(0,.027,0,.517,.058,.413,steel);
  g.box(0,.034,.21,.493,.045,.009,gold);
}
function feedPaper(r){
  const {g,model}=r,x=X[0];
  g.group('mill');
  for(const d of [-1,1]){
    g.box(x+d*.362,1.416,-.146,.279,.757,.237,colors.papier);
    g.box(x+d*.362,1.817,-.142,.272,.048,.253,iron);
  }
  g.box(x,1.758,-.141,.607,.08,.173,chrome);
  const rollers=[0,1].map(()=>model('millWheel',()=>{
    wheel(g,0,0,0,.126,.392,steel);
    for(let k=0;k<8;k++)wheel(g,.111*sin(k*PI/4),.111*cos(k*PI/4),0,.028,.415,ink,6);
    wheel(g,0,0,.211,.047,.04,orange,6);
  }));
  const raw=product(r,0),cut=product(r,1);
  r.move((p,f)=>{
    const s=f.stations[0],active=s.item&&!s.moving&&!s.incoming,t=active?s.progress:0;
    rollers.forEach((v,j)=>put(p,v,x+(j?.144:-.144),Y+.269,Z,1,1,1,0,(j?1:-1)*t*6*PI));
    if(active){
      const amount=ramp(t,.09,.93);
      if(amount<1)raw(p,s.item,x-.198*amount,Y,Z,1-amount,1,1);
      if(amount>0)cut(p,s.item,x+.199*(1-amount),Y,Z,amount,amount,1);
    }
  });
}
function film(r){
  const {g,model}=r,x=X[2];
  g.group('sealer');
  for(const y of [.743,1.704]){
    wheel(g,x-.352,y,Z,.14,.56,ice);
    wheel(g,x-.352,y,Z,.072,.571,ivory);
    wheel(g,x-.352,y,Z,.042,.583,iron);
  }
  g.box(x-.352,1.264,-.237,.084,1.195,.089,steel);
  press(r,2,t=>.438-.391*pulse(t,.441,.636,.769,.937),g=>{
    g.box(.331,.028,0,.057,.058,.529,orange);
    g.box(.21,.081,0,.277,.054,.352,iron);
  });
  const piece=product(r,2),film=model('film',()=>wrap(g,0,0,0,.564,.258,.414));
  const web=model('filmWeb',()=>g.box(0,.5,0,.009,1,.372,'b4f2ee'));
  r.move((p,f)=>{
    const s=f.stations[2],t=s.item&&!s.moving&&!s.incoming?s.progress:0;
    const k=ramp(t,.065,.619);
    put(p,web,x-.331,Y+.31*k,Z,1,.571-.31*k,1);
    if(!s.item||s.moving||s.incoming)return;
    piece(p,s.item,x);
    if(k>0)put(p,film,x-.282*(1-k),Y,Z,k,1,1);
  });
}
function oven(r){
  const {g,model}=r,x=X[3];
  g.group('tunnel');
  g.box(x,1.482,-.246,1.248,.904,.161,iron);
  g.box(x,1.837,.052,1.321,.209,.662,colors.papier);
  for(const d of [-1,1]){
    g.box(x+d*.616,1.583,Z,.077,.301,.649,steel);
    g.box(x+d*.616,1.434,Z,.08,.066,.663,orange);
  }
  const fire=model('heat',()=>{
    for(let i=0;i<5;i++)g.box(0,.075*i,0,1.095,.032,.069,orange);
    g.box(0,.622,.215,1.079,.024,.262,gold);
  });
  const fan=model('fan',()=>{
    wheel(g,0,0,0,.041,.045,chrome);
    for(let j=0;j<6;j++){
      const a=PI*j/3;
      g.rod([0,0,0],[.181*cos(a),.181*sin(a),0],.024,steel);
    }
  });
  const block=product(r,2),film=model('film',()=>wrap(g,0,0,0,.564,.258,.414));
  const label=model('brickLabel',()=>tag(g,0,0,0,.217,sea));
  r.move((p,f)=>{
    const s=f.stations[3],active=s.item&&!s.moving&&!s.incoming,t=active?s.progress:0;
    put(p,fan,x,1.508,-.061,1,1,1,0,s.clock*6);
    put(p,fire,x,1.086,-.116).glow=.71*pulse(t,0,.32,.721,1);
    if(active){
      const k=s.item.bad?0:ramp(t,.165,.784);
      block(p,s.item,x);
      put(p,film,x,Y,Z,1-.131*k,1-.146*k,1-.107*k);
      if(t>.832&&!s.item.bad)put(p,label,x,Y+.114,.295);
    }
  });
}
function paper(r){
  feedPaper(r);
  const pressure=t=>pulse(t,.115,.41,.671,.863);
  press(r,1,t=>.551-.338*pressure(t),platen);
  const loose=product(r,1),solid=product(r,2);
  r.move((p,f)=>{
    const s=f.stations[1],t=s.progress;
    if(s.item&&!s.moving&&!s.incoming){
      if(t<.41)loose(p,s.item,X[1],Y,Z,1-.1*pressure(t),1+1.10*pulse(t,0,.138,.235,.41),1);
      else solid(p,s.item,X[1]);
    }
  });
  film(r);oven(r);
}

function extrusion(r){
  const {g,model}=r,x=X[0];
  g.group('screwPress');
  hopper(g,x-.414,Z,mint,1.662);
  g.box(x-.414,1.369,Z,.163,.363,.16,iron);
  g.cyl([x-.705,1.167,Z],[x-.286,1.167,Z],.151,steel);
  g.cyl([x-.83,1.167,Z],[x-.701,1.167,Z],.168,colors.savon);
  g.box(x-.272,1.152,Z,.078,.264,.378,ink);
  g.box(x-.612,1.642,-.276,.12,1.235,.123,steel);
  g.box(x-.451,1.661,-.15,.282,.088,.399,iron);
  const bucket=model('elevator',()=>{
    g.box(0,-.026,0,.492,.052,.372,iron);
    for(const d of [-1,1])g.box(0,.026,d*.181,.49,.079,.031,gold);
  });
  const auger=model('screw',()=>{
    for(let k=0;k<6;k++){
      const a=k*PI/3;
      wheel(g,-.55+.04*k,.041*sin(a),0,.054,.081,mint,6);
    }
  });
  const raw=product(r,0),bar=product(r,1);
  r.move((p,f)=>{
    const s=f.stations[0],t=s.item&&!s.incoming&&!s.moving?s.progress:0;
    put(p,auger,x,1.18,Z+.145,1,1,1,0,.042*sin(t*34));
    if(s.incoming>0){
      const k=ease(1-s.incoming);
      put(p,bucket,inletX(f,0),Y+1.289*k,Z,1,1,1,-.4*k);
    }
    if(s.item&&!s.incoming&&!s.moving){
      const out=ramp(t,.222,.939),drop=ramp(t,0,.264);
      if(drop<1)raw(p,s.item,x-.414,Y+1.289-.162*drop,Z,1-drop,1-drop,1-drop);
      if(out>0)bar(p,s.item,extrusionX(t),Y,Z,out);
    }
  });
}
function ventilation({g,model,move}){
  // La CRA542 dessert le local de conditionnement.
  const x=X[3]+.82,y=1.889,z=-.579;
  g.group('airSupply');
  g.box(x,y,z,.698,.698,.352,iron);
  g.box(x,y+.446,z,.374,.219,.225,steel);
  g.box(x+.381,y+.611,z,1.129,.176,.225,steel);
  wheel(g,x,y,z+.189,.316,.065,steel,16);
  wheel(g,x,y,z+.237,.289,.042,ink,16);
  for(let i=-2;i<=2;i++){
    const side=Math.sqrt(.285**2-(.094*i)**2);
    g.rod([x-side,y+i*.094,z+.368],[x+side,y+i*.094,z+.368],.009,steel);
  }
  const rotor=model('blower',()=>{
    for(let i=0;i<5;i++){
      const a=i*PI/2.5;
      g.rod([0,0,0],[.218*cos(a),.218*sin(a),0],.033,chrome);
    }
    wheel(g,0,0,0,.071,.089,gold,9);
  });
  move((p,f)=>put(p,rotor,x,y,z+.3,1,1,1,0,f.stations[3].clock*9));
}
function soapLine(r){
  extrusion(r);ventilation(r);
  press(r,1,t=>.524-.51*pulse(t,.123,.427,.512,.793),g=>{
    for(const d of [-1,1]){
      g.box(.22*d,.064,0,.031,.13,.413,chrome);
      g.box(.22*d,.137,0,.082,.054,.452,gold);
    }
  });
  const stroke=t=>pulse(t,.109,.388,.621,.866);
  press(r,2,t=>.596-.417*stroke(t),platen);
  press(r,3,t=>.521-.296*pulse(t,.43,.619,.762,.969),platen);
  const raw=product(r,1),cut=product(r,2),imprint=product(r,3),box=product(r,4);
  const sleeve=r.model('sleeve',()=>paperBand(r.g,0,0,0));
  r.move((p,f)=>{
    const [_,a,b,c]=f.stations;
    if(a.item&&!a.moving&&!a.incoming){
      if(a.progress<.43)raw(p,a.item,X[1]);
      else cut(p,a.item,X[1]);
    }
    if(b.item&&!b.moving&&!b.incoming){
      if(b.progress<.532)cut(p,b.item,X[2],Y,Z,1,1-.15*stroke(b.progress));
      else imprint(p,b.item,X[2]);
    }
    if(c.item&&!c.moving&&!c.incoming){
      const t=c.progress;
      if(t>=.59)box(p,c.item,X[3]);
      else{
        imprint(p,c.item,X[3]);
        if(c.item.badAt!==3)put(p,sleeve,X[3],Y,mix(-.51,Z,ramp(t,.055,.59)));
      }
    }
  });
}
function saw(r){
  const {g,model}=r,x=X[0];
  g.group('panelSaw');
  frame(r,x);
  for(const d of [-1,1])g.box(x+d*.302,1.96,.014,.081,.094,.854,iron);
  const blade=[0,1].map(()=>model('saw',()=>{
    g.cyl([-.021,0,0],[.021,0,0],.198,steel,18);
    g.cyl([-.038,0,0],[.038,0,0],.067,ink);
    for(let i=0;i<16;i++){
      const a=i*PI/8;
      g.rod([0,.172*cos(a),.172*sin(a)],[0,.212*cos(a+.07),.212*sin(a+.07)],.014,chrome);
    }
  }));
  const carr=[0,1].map(()=>model('bladeHousing',()=>{
    g.box(0,.134,0,.129,.19,.425,ruby);
    g.box(0,.19,.217,.079,.047,.021,gold);
    g.box(0,.467,0,.085,.582,.098,steel);
    g.box(0,.756,0,.123,.082,.107,ink);
  }));
  const blank=product(r,0),cut=product(r,1);
  r.move((p,f)=>{
    const s=f.stations[0],active=s.item&&!s.incoming&&!s.moving,t=active?s.progress:0;
    for(const d of [-1,1]){
      const z=Z-.426+.843*pulse(t,.11,.668,.801,1);
      const h=1.439-.217*pulse(t,0,.12,.677,.804);
      const m=put(p,blade[d>0?1:0],x+.294*d,h,z).matrix;
      const angle=26*PI*t;
      m[5]=cos(angle);m[6]=sin(angle);m[9]=-m[6];m[10]=m[5];
      put(p,carr[d>0?1:0],x+.294*d,h,z);
    }
    if(active)(t<.67?blank:cut)(p,s.item,x);
  });
}
function stacker(r){
  const {g,model}=r,x=X[1];
  g.group('gantry');frame(r,x);
  for(const z of [-.235,Z])g.rod([x-.535,1.925,z],[x+.57,1.925,z],.028,chrome);
  const base=model('skid',()=>skid(g,0,0,0));
  const beam=model('suction',()=>{
    g.box(0,.099,0,.441,.067,.177,iron);
    yCyl(g,0,.122,0,.042,.663,steel);
    for(const j of [-1,1]){
      yCyl(g,j*.173,.016,0,.033,.059,steel);
      yCyl(g,j*.173,0,0,.059,.022,ink);
    }
  });
  const carriage=model('gripperTravel',()=>g.box(0,0,0,.224,.17,.48,ruby));
  const planks=Array.from({length:4},(_,j)=>model('plank'+j,()=>board(g,0,0,0,.575,j%2===0)));
  r.move((p,f)=>{
    const s=f.stations[1],active=s.item&&!s.incoming&&!s.moving,t=active?s.progress:0;
    // Un lot de quatre panneaux. Le portail dépose le plus haut du paquet
    // entrant en premier. La pile avance au centre après relâchement.
    const arrival=ramp(t,0,.121),leave=ramp(t,.882,1);
    const a=x-.371*arrival,b=x+.355*(1-leave);
    const tick=clamp((t-.121)/.76)*4,j=Math.min(3,Math.floor(tick)),u=tick-j;
    const crossing=pulse(u,.232,.487,.742,.994);
    const tx=mix(a,b,crossing),h0=.084*(4-j),h1=.096+.084*(j+1);
    const ty=Y+.642-(.642-h0)*pulse(u,0,.075,.136,.244)-(.642-h1)*pulse(u,.474,.579,.64,.749);
    put(p,beam,tx,ty,Z);
    put(p,carriage,tx,1.926,-.064);
    if(!active)return;
    put(p,base,b,Y,Z-.787*(1-arrival));
    planks.forEach((v,n)=>{
      const held=n===j&&u>=.085&&u<.606,placed=n<j||n===j&&u>=.606;
      put(p,v,held?tx:placed?b:a,held?ty-.084:Y+(placed?.096+n*.084:(3-n)*.084),Z);
    });
  });
}
function bander(r){
  const {g,model}=r,x=X[2];
  press(r,2,t=>.648-.213*pulse(t,0,.12,.862,.974),platen);
  const crown=model('ring',()=>{
    for(let i=0;i<16;i++){
      const a=i*PI/8;
      g.rod([.481*cos(a),0,.481*sin(a)],[.481*cos(a+PI/8),0,.481*sin(a+PI/8)],.032,ruby);
    }
    yCyl(g,.438,-.467,0,.024,.48,iron);
    yCyl(g,.438,-.46,0,.067,.211,ice);
    yCyl(g,.438,-.47,0,.046,.026,kraft);
    g.box(.438,0,0,.151,.093,.092,iron);
  });
  const goods=product(r,2),film=model('plastic',()=>wrap(g,0,0,0,.601,.348,.408));
  r.move((p,f)=>{
    const s=f.stations[2],t=s.item&&!s.incoming&&!s.moving?s.progress:0;
    const drop=ramp(t,.152,.817)*(s.item?.badAt===2?.485:1);
    put(p,crown,x,Y+1.018-.435*pulse(t,.03,.443,.841,.991),Z,1,1,1,drop*PI*6);
    if(s.item&&!s.incoming&&!s.moving){
      goods(p,s.item,x);
      if(drop>0)put(p,film,x,Y+.098+.348*(s.item.badAt===2?.485-drop:1-drop),Z,1,drop,1);
    }
  });
}
function wood(r){
  saw(r);stacker(r);bander(r);
  const {g,model}=r,x=X[3];
  g.group('hotClamp');frame(r,x);
  g.box(x+.442,1.68,-.286,.104,1.11,.079,iron);
  g.box(x+.442,1.788,-.078,.104,.085,.487,steel);
  const clamp=model('hotJaw',()=>{
    g.box(.062,0,0,.106,.362,.294,ruby);
    g.box(0,0,0,.024,.333,.053,orange);
    g.rod([.103,0,0],[.103,.478,0],.023,chrome);
  });
  const before=product(r,3),after=product(r,4);
  r.move((p,f)=>{
    const s=f.stations[3],active=s.item&&!s.incoming&&!s.moving,t=active?s.progress:0;
    const contact=pulse(t,.158,.363,.677,.929);
    const lower=pulse(t,.036,.145,.912,.997);
    put(p,clamp,x+.459-.151*contact,Y+.661-.393*lower,Z).glow=s.isolated?0:.43*contact;
    if(active)(t<.696?before:after)(p,s.item,x);
  });
}
export function buildLine(g,recipe){
  const r=rig(g,recipe.id);
  X.forEach((x,i)=>{track(r,i);transit(r,i);});
  ends(r);
  switch(recipe.id){
    case 'sirop':case 'grain':dose(r,0);closure(r,1);inspection(r);packer(r);break;
    case 'billes':dose(r,0);dose(r,1);closure(r,2);packer(r);break;
    case 'papier':paper(r);break;
    case 'savon':soapLine(r);break;
    case 'bois':wood(r);break;
  }
}
export function moveLine(parts,recipe,flow){
  const {models,movers}=parts.processLine;
  for(const name of models)parts[name].visible=false;
  for(const move of movers)move(parts,flow);
}
