import {ratings} from './ac60-q2.js';
import {stock} from './ac60-contactors.js';

const walls=[[-8.5,-5.42],[-3.58,5.46],[7.54,8.5]];
const bins=[
  ['bac','À TESTER',-6.57,.96,6.41,.49,'226789'],
  ['hs','HS',-7.15,.96,6.41,.49,'aa4530'],
  ['retour','RETOURS',-6.29,1.08,11.02,.91,'26826e'],
  ['déchets','DÉCHETS',3.08,.72,4.99,.5,'465658'],
  ['emballages','EMBALLAGES',7.72,.8,10.38,.88,'b28123'],
  ['électrique','ÉLECTRIQUE',6.73,.8,10.38,.88,'385989']
];
const references=[...ratings,...Object.keys(stock),'holder'];
const binX=i=>i<2?-3.85-i*1.22:-2.63-(i-2)*1.22;

function floorPoint(p,world,inventory){
  if(!p||p.pitch>-.67)return;
  const d=-p.y/Math.tan(p.pitch);
  if(d<.25||d>1.8)return;
  const x=p.x+Math.sin(p.yaw)*d,z=p.z-Math.cos(p.yaw)*d;
  const [l,r,b,f]=world.bounds;
  if(x<l+.16||x>r-.16||z<b+.16||z>f-.16)return;
  if(world.solids.some(({box:[a,b,,,c,e]})=>x>a-.17&&x<b+.17&&z>c-.17&&z<e+.17))return;
  if(inventory.kit.items.some(o=>o.ground&&Math.hypot(x-o.ground.x,z-o.ground.z)<.31))return;
  return [x,.024,z];
}
export function annex(world,signs,mark,inventory){
  world.bounds[3]=11.64;
  const solid=(a,b,c,d,h=3)=>world.solids.push({box:[a,b,0,h,c,d]});
  for(const [a,b] of walls)solid(a,b,6.92,7.08,5.4);
  solid(-8.5,-7.3,7,11.8);solid(-1.6,4.7,7,11.8);
  solid(-7.3,-1.6,10.94,11.8,2.4);solid(4.7,8.5,10.73,11.8,1.12);
  solid(3.61,4.39,4.66,5.3,1.74);
  solid(4.42,5.24,4.44,5.31,1.31);
  const caption=(p,width,height,text,bg,sub='')=>signs.push({p,width,height,text,bg,sub,yaw:Math.PI,fg:'#fff9e8'});
  caption([-4.5,2.88,6.89],2.08,.44,'MAGASIN','#14435a','PIÈCES DE RECHANGE');
  caption([6.5,2.89,6.89],1.84,.43,'COUR','#385767','PAUSE  /  FUMOIR');
  caption([-4.45,2.39,11.08],2.95,.36,'01    ÉLECTRICITÉ','#14566c','CARTOUCHES    10 × 38');
  const racks=references.map((ref,i)=>{
    const x=binX(i),y=i<2?1.22:.43;
    caption([x,y-.185,10.865],.87,.17,ref==='holder'?'SUPPORT Q2':ref,'#17354a');
    const t=mark('stock/'+i,[x,y,10.827],'Prendre · '+ref,null,.14,2.36);
    t.bin=ref;
    const returns=['1','pile'].map((n,j)=>{
      const r=mark('return/'+i+'/'+n,[x+(j?.35:-.35),y,10.827],'Rendre',null,.11,2.36);
      r.bin=ref;r.all=!!j;r.returning=true;r.caption=j?'↑↑':'↑';return r;
    });
    return {t,returns};
  });
  const drops=Array.from({length:12},(_,i)=>{
    const target=mark('ground/'+i,[0,0,0],'Ramasser',null,.12,2.28);
    target.ground='sol/'+i;return target;
  });
  const surfaces=[];
  function surface(place,p,label,bin=false){
    const t=mark('surface/'+place,p,label,null,.104,2.5);
    t.ground=place;t.name=label;t.container=bin;surfaces.push(t);
  }
  solid(-7.48,-5.47,6.11,6.78,.93);
  caption([-6.45,1.54,6.8],1.85,.29,'ÉTABLI','#254857');
  caption([-2.63,1.02,10.862],.96,.14,'DÉPÔT OUTILS','#224b62');
  for(let i=0;i<3;i++){
    surface('établi/'+i,[-6.13+i*.258,.98,6.39],'Établi');
    surface('étagère/'+i,[-2.96+i*.332,1.12,10.86],'Étagère');
  }
  for(const [key,title,x,y,z,w,color] of bins){
    const binHeight=y<.9?.19:.125;
    caption([x,y+binHeight*.32,z-.235],w*.98,.109,title,'#'+color);
    if(y<.9)solid(x-w/2,x+w/2,z-.21,z+.21,y);
    surface(key,[x,y+binHeight,z-.069],title,true);
  }
  const floor=mark('surface/floor',[0,0,0],'Poser ici',null,.09,2.48);
  floor.ground='sol';floor.caption='+';
  world.cargo=[...drops,...surfaces];
  let preview=null;
  function update(p,aim){
    const held=inventory.at('main');
    const point=held&&floorPoint(p,world,inventory);
    floor.disabled=!point;
    if(point){floor.p=point;floor.angle=p.yaw;floor.label='Poser · '+held.ref;}
    for(const {t,returns} of racks){
      const n=inventory.stockCount(t.bin);
      t.label=(n?'Prendre · ':'Casier vide · ')+t.bin+' × '+n;
      t.caption=n?String(n):'0';
      for(const r of returns){
        r.disabled=held?.ref!==r.bin||r.all&&inventory.stack(held.id).length<2;
        r.label=(r.all?'Rendre la pile · ':'Rendre une unité · ')+r.bin;
      }
    }
    for(const t of surfaces){
      const members=inventory.kit.items.filter(o=>o.place===t.ground);
      const item=members.at(-1),taking=item&&(!t.container||!held);
      t.item=item?.id;t.disabled=!item&&!held;
      t.caption=taking?'↗':'+';
      t.label=(taking?'Prendre · '+item.ref:'Poser · '+(held?.ref||''))+' · '+t.name+(t.container?' ('+members.length+')':'');
    }
    for(const t of drops){
      const o=inventory.at(t.ground);
      t.item=o?.id;
      t.disabled=!o?.ground;
      if(t.disabled)continue;
      t.p=[o.ground.x,.038,o.ground.z];t.label=o.id+' · '+o.ref;t.angle=o.angle;t.caption='↗';
    }
    preview=held&&aim&&!aim.hidden&&!aim.disabled&&!aim.item&&(aim.place||aim.ground)?aim:null;
  }
  function draw(groups,time){
    const ghost=groups['hall:pose'];
    ghost.visible=!!preview;
    if(preview){
      const a=preview.cart?inventory.kit.cart.yaw:preview.angle||0,c=Math.cos(a),s=Math.sin(a);
      ghost.matrix=[c,0,-s,0,0,1,0,0,s,0,c,0,...preview.p,1];
    }
    for(const t of drops)if(t.item){
      const part=inventory.object(t.item);
      if(!part?.ground)continue;
      const {x,z,at}=part.ground,age=time-at;
      const y=age>=0&&age<.41?.038+.82-4.878*age*age:.038;
      t.drawAt=[x,y,z];
    }
    for(const [i,{t}] of racks.entries()){
      const count=inventory.stockCount(t.bin);
      for(let n=0;n<5;n++)groups['hall:box'+i+'-'+n].visible=n<count;
    }
  }
  return {update,draw,use(t){
    const held=inventory.at('main');
    if(t.disabled)return 'Vise un emplacement accessible.';
    if(t.bin){
      if(t.returning){
        const n=t.all?inventory.stack(held?.id).length:1;
        return held&&inventory.deposit(held.id,t.bin,n)?n+' au casier · '+t.bin:'Pièce déjà utilisée ou non vérifiée. Utilise les retours.';
      }
      const o=inventory.withdraw(t.bin);
      return o?o.ref+' · '+o.id+' en main. P pour ranger.':'Casier vide.';
    }
    if(t===floor)return inventory.drop(t.p[0],t.p[2],t.angle)?'Objet posé au sol.':'Emplacement occupé.';
    if(held&&(t.container||!t.item)){
      return inventory.transfer(held.id,t.ground)?held.ref+' · '+t.name:'Ce bac ne reçoit pas cet objet.';
    }
    const o=inventory.object(t.item);
    return o&&o.place===t.ground&&inventory.transfer(o.id,'main')?o.ref+' en main.':'Aucun objet ici.';
  }};
}

export function storeGeometry(g){
  g.group('hall:annex');
  for(const [a,b] of walls)g.box((a+b)/2,2.7,7,b-a,5.4,.16,'357481');
  for(const x of [-4.5,6.5]){
    g.box(x,4,7,2.1,2.8,.16,'357481');
    for(const d of [-1,1]){
      g.box(x+d*(x<0?.94:1.04),1.33,7,.096,2.67,.24,'284456');
      g.box(x+d*(x<0?.94:1.04),.47,6.96,.14,.95,.32,'f2b037');
    }
    g.box(x,2.63,7,2.20,.12,.27,'24475b');
    g.box(x,.01,7,2.04,.015,.25,'dda64f');
  }
  const rack='304958',beam='ee8936';
  g.box(-4.45,-.08,9.42,5.91,.16,4.95,'788c92');
  g.box(-4.45,1.73,11.8,5.93,3.54,.18,'e0d5bd');
  g.box(-4.45,3.51,9.42,5.93,.12,5,'586974');
  for(const x of [-7.36,-1.54])g.box(x,1.72,9.4,.12,3.52,4.84,'b1c3bd');
  for(const x of [-6.9,-5.68,-4.46,-3.24,-2.02]){
    for(const z of [11,11.66])g.box(x,1.31,z,.073,2.62,.08,rack);
    for(let i=0;i<16;i++)g.box(x,.12+i*.15,10.951,.024,.054,.01,'192e39');
  }
  for(const y of [.23,1.03,1.76,2.56]){
    g.box(-4.46,y,11.29,4.96,.075,.73,rack);g.box(-4.46,y,10.917,4.96,.095,.028,beam);
    for(let i=0;i<4;i++){
      const x=-6.29+1.22*i;
      if(y===.23||y===1.03&&(i===1||i===2)){
        g.box(x,y+.076,11.22,1.0,.068,.62,'216b97');
        for(const d of [-1,1])g.box(x+d*.504,y+.21,11.24,.043,.31,.60,'3389b0');
        g.box(x,y+.126,10.918,1.05,.098,.035,'3281a7');
      }else if(y===1.76){
        for(const side of [-1,1]){
          const xx=x+side*.26,top=.25+((i+(side>0?1:0))%3)*.07;
          g.box(xx,y+top,11.29,.49,top*1.68,.56,'be8958');
          g.box(xx,y+top,11.005,.09,top*1.68,.022,'deac6f');
          g.box(xx+.118,y+top,10.988,.141,.129,.012,'f5edda');
          for(let n=0;n<6;n++)g.box(xx+.073+n*.017,y+top,10.98,n%2?.011:.006,.073,.006,rack);
        }
      }
    }
  }
  for(const x of [-5.8,-3.1]){
    g.box(x,3.38,9.36,1.75,.12,.36,'455966');
    g.box(x,3.31,9.36,1.67,.055,.32,'fff8de');
  }
  for(const x of [-5.28,-3.72])g.box(x,.002,8.48,.06,.008,2.83,'fbc339');
  g.group('hall:yard');
  g.box(6.6,-.089,9.94,3.96,.176,6.1,'899391');
  for(const x of [4.72,8.39]){
    g.box(x,1.36,9.35,.105,2.75,4.72,'54747c');
    g.box(x,1.4,8.94,.13,.115,4.12,'acc2be');
  }
  for(let i=0;i<10;i++)g.box(4.8+.39*i,.53,10.94,.032,1.06,.037,rack);
  g.box(6.58,1.06,10.94,3.72,.071,.061,beam);
  g.box(6.64,2.81,8.82,3.96,.121,3.66,'597884');
  g.cyl([5.26,0,9.22],[5.26,.79,9.22],.149,'424e58');
  g.cyl([5.26,.76,9.22],[5.26,.83,9.22],.168,'afb9b5');
  g.cyl([5.26,.825,9.22],[5.26,.835,9.22],.122,'383f45');
  g.box(3,-.17,17,42,.22,18,'616e77');
  g.box(3,3.9,25,42,8,.35,'8b9b9e');
  for(let i=0;i<12;i++)g.box(-14+i*3.1,3.17,24.8,2.8,1.15,.151,'9fced5');
  // A parked lorry gives the yard a destination before the logistics simulation.
  g.box(6,1.94,16.3,5.9,2.36,2.3,'dadfda');g.box(6,1.27,15.14,5.91,.16,.022,'268696');
  g.box(10.03,1.56,16.3,1.96,2.1,2.3,'d56c33');g.box(10.19,2,15.13,1.37,.68,.054,'28465d');
  g.box(6.99,.744,16.3,7.89,.36,1.86,'283643');
  for(let i=0;i<12;i++)g.box(3.17+i*.508,1.94,15.123,.042,2.29,.041,'c3cdd1');
  for(const x of [4.2,5.2,8.6,10.45]){
    g.cyl([x,.46,15],[x,.46,17.4],.46,'26343d',20);
    g.cyl([x,.46,14.95],[x,.46,15.08],.287,'abb7b5',16);
    g.cyl([x,.46,14.9],[x,.46,15.03],.169,'506063',12);
  }
  g.group('hall:sorting');
  for(const x of [-7.36,-5.57])for(const z of [6.16,6.68])g.box(x,.46,z,.084,.92,.084,rack);
  g.box(-6.48,.897,6.42,2.02,.086,.693,'bf8f63');
  g.box(-2.63,1.047,10.888,1.1,.048,.4,rack);
  for(const [, ,x,y,z,w,color] of bins){
    const h=y<.9?.19:.125;
    if(y<.9)g.box(x,y/2,z,w,y,.42,color);
    g.box(x,y,z,w,.03,.44,'25364a');
    for(const d of [-1,1]){
      g.box(x+d*(w-.027)/2,y+h/2,z,.028,h,.44,color);
      g.box(x,y+h/2,z+d*.209,w,.65*h,.024,color);
    }
  }
  g.group('hall:pose').castsShadow=false;
  for(const d of [-1,1]){
    g.box(d*.064,0,0,.009,.006,.234,'89ffe0');
    g.box(0,0,d*.117,.136,.006,.009,'89ffe0');
  }
  for(const [i] of references.entries()){
    const x=binX(i);
    for(let n=0;n<5;n++){
      g.group('hall:box'+i+'-'+n);
      const xx=x+(n-2)*.164;
      if(i<2){
        g.cyl([xx,1.15,11.04],[xx,1.364,11.04],.045,'f5f2e3',12);
        g.cyl([xx,1.32,11.04],[xx,1.369,11.04],.046,'919da0',12);
      }else{
        g.box(xx,.436,11.06,.124,.193,.156,'324457');
        g.box(xx,.476,10.978,.093,.076,.014,'f2edd9');
      }
    }
  }
}
