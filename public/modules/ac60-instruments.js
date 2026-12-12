// The LCD is intentionally separate from diagnostic prose in the report.
import {valueLabel} from './ac60-mission-instruments.js';

export const ranges=['VDC','VAC','Ω','CONT'];
export const isOhms=mode=>mode==='Ω'||mode==='CONT';
export const continuity=r=>r?.status==='value'&&r.unit==='Ω'&&r.value>=0&&r.value<50;
export function displayReading(r,mode){
  if(!r||r.status==='incomplete')return isOhms(mode)?'OL':'— — —';
  if(r.status==='open')return 'OL';
  if(r.status==='live'||r.status==='unsafe')return '⚠';
  if(r.status!=='value')return '— — —';
  if(!isOhms(mode))return valueLabel(r);
  const x=r.value;
  if(x>=60e6||!Number.isFinite(x))return 'OL';
  const factor=x>=1e6?1e6:x>=1000?1000:1;
  return Number((x/factor).toPrecision(4)).toLocaleString('fr-FR')+' '+(factor===1e6?'M':factor===1000?'k':'')+'Ω';
}

// The player's chosen points provide evidence, never authority to release a guard.
// The independent scenario guard checks the entire simulated work area again.
export function workPair(m){
  const id=m.order?.physical;
  if(id==='KM3'||id==='KM4')return [id,'A1','A2'];
  if(m.order?.defects.includes('q4-fuse'))return ['Q4','3','4'];
  return ['Q2','1','3'];
}
export function voltageTester(machine,sample,save,complete,beep){
  const [id,a,b]=workPair(machine);
  const expected=[id+':'+a,id+':'+b];
  const kit=machine.safety.state;
  const pins=kit.tips??={};
  let message='',closing=false;
  function place(color,ref,node){
    if(closing)return;
    const other=color==='red'?'black':'red';
    if(node===pins[other]?.node){message='Choisis deux points différents.';return;}
    pins[color]={ref,node};save();
    if(!pins[other]){message='';return;}
    const r=pins.red,k=pins.black;
    const values=['VAC','VDC'].map(mode=>sample(mode,r.node,k.node));
    const valid=values.every(x=>x.status==='value'&&Number.isFinite(x.value));
    const volts=Math.max(...values.map(x=>Math.abs(x.value)));
    if(!valid)message='Références incompatibles';
    else if(volts>0){message='⚡ Tension détectée';beep(1020);}
    else if(kit.next!==11)message='Aucun voyant de tension · hors séquence';
    else if(!expected.every(ref=>ref===r.ref||ref===k.ref))message='Autre paire · zone à vérifier';
    else{
      message='Point de travail contrôlé';closing=true;
      return true;
    }
  }
  return {place,expected,id,complete,
    contacts:ref=>Object.keys(pins).filter(key=>pins[key]?.ref===ref).join(' '),
    next:()=>!pins.red?'red':!pins.black?'black':!expected.includes(pins.red.ref)?'red':'black',
    missing:()=>expected.find(ref=>![pins.red?.ref,pins.black?.ref].includes(ref)),
    get message(){return message;},get closing(){return closing;}};
}

// Physical reference and circuit node are distinct. Several terminals can be
// wired to one node, but a probe can touch only one screw at a time.
export function probePair(){
  const tips={red:null,black:null};
  let active='red',reported=false;
  const arm=color=>{active=color;};
  function remove(color){
    tips[color]=null;reported=false;arm(color);
  }
  function place(ref,node){
    if(!node)return false;
    const color=tips.red?.ref===ref?'red':tips.black?.ref===ref?'black':null;
    if(color){remove(color);return true;}
    tips[active]={ref,node};
    reported=false;
    arm(active==='red'?'black':'red');
    return true;
  }
  return {
    arm,place,remove,
    clear(){remove('black');remove('red');},
    color:ref=>tips.red?.ref===ref?'red':tips.black?.ref===ref?'black':'',
    get active(){return active;},
    get complete(){return !!(tips.red&&tips.black);},
    get any(){return !!(tips.red||tips.black);},
    get reported(){return reported;},
    suspend(){reported=false;},
    seat(visible,commit){
      if(!visible||reported||!tips.red||!tips.black)return false;
      reported=true;
      commit(tips.red.node,tips.black.node);
      return true;
    }
  };
}
