import {fuseModel} from './ac60-tool-models.js';
import {ratings} from './ac60-q2.js';

const walls=[[-8.5,-5.42],[-3.58,5.46],[7.54,8.5]];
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
  const bins=ratings.map((ref,i)=>{
    const x=-3.85-i*1.22;
    caption([x,1.035,10.865],.87,.17,ref,'#17354a');
    const t=mark('stock/'+i,[x,1.22,10.827],'Prendre · '+ref,null,.23,2.16);
    t.bin=ref;return t;
  });
  const drops=Array.from({length:12},(_,i)=>{
    const target=mark('ground/'+i,[0,0,0],'Ramasser',null,.12,2.28);
    target.ground='sol/'+i;return target;
  });
  function update(){
    for(const t of drops){
      const o=inventory.at(t.ground);
      t.disabled=!o?.ground;
      if(t.disabled)continue;
      t.p=[o.ground.x,.038,o.ground.z];t.label=o.id+' · '+o.ref;
    }
  }
  function draw(groups,time){
    for(const [i,t] of drops.entries()){
      const mesh=groups['hall:fuse'+i],part=inventory.at(t.ground);
      mesh.visible=!!part?.ground;
      if(!mesh.visible)continue;
      const {x,z,at}=part.ground,c=Math.cos(part.angle),s=Math.sin(part.angle);
      const age=Math.max(0,time-(at??time-1));
      const y=age<.41?.02+.82-4.878*age*age:.02+Math.max(0,.086-4.8*(age-.54)**2);
      mesh.matrix=[c,0,s,0,-s,0,c,0,0,-1,0,0,x,y,z,1];
    }
    for(const [i,t] of bins.entries()){
      const count=inventory.kit.items.filter(o=>o.place==='réserve'&&o.ref===t.bin).length;
      for(let n=0;n<3;n++)groups['hall:box'+i+'-'+n].visible=n<count;
    }
  }
  return {update,draw,use(t){
    if(t.bin){
      const o=inventory.stockFuse(t.bin);
      return o?o.ref+' · '+o.id+' en main. P pour ranger.':'Casier vide.';
    }
    const o=inventory.at(t.ground);
    return o&&inventory.transfer(o.id,'main')?o.ref+' retrouvée.':'Aucune pièce ici.';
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
      if(y===1.03&&(i===1||i===2)){
        g.box(x,1.106,11.22,1.0,.068,.62,'216b97');
        for(const d of [-1,1])g.box(x+d*.504,1.24,11.24,.043,.31,.60,'3389b0');
        g.box(x,1.156,10.918,1.05,.098,.035,'3281a7');
      }else if(y!==2.56){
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
  for(const [i,x] of [-3.85,-5.07].entries()){
    for(let n=0;n<3;n++){
      g.group('hall:box'+i+'-'+n);
      const xx=x+(n-1)*.142;
      g.cyl([xx,1.15,11.04],[xx,1.364,11.04],.045,'f5f2e3',12);
      g.cyl([xx,1.32,11.04],[xx,1.369,11.04],.046,'919da0',12);
    }
  }
  for(let i=0;i<12;i++){g.group('hall:fuse'+i);fuseModel(g);}
}
