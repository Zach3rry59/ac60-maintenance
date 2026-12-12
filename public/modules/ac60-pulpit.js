import {selectorModes} from './ac60-selector.js';
import {atelierIcon} from './ac60-icons.js';

// The HMI uses the glazed surface of the KE50 cabinet. Safety and reset
// switches are independent contacts, outside the display.
const keys=[
  ['feed','Amener','in'],['up','Monter','lift-up'],['extend','Sortir taquets','widen'],
  ['eject','Évacuer','out'],['down','Descendre','lift-down'],['retract','Rentrer taquets','narrow']
];
const switches=[
  ['stop','Arrêt',-2.304,1.04,.9],['estop','S4 · arrêt d’urgence',-2.503,1.212,.943],
  ['reset','S5 · réarmer',-2.304,1.212,.866],['power','Q1',-2.08,1.22,.9]
];
export function consoleDistance(canvas){
  const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight),tan=Math.tan((aspect<1?75:65)*Math.PI/360);
  return .862+Math.max(.39/tan,.345/(tan*aspect));
}
export function mountPulpit(parent,machine,training=false){
  const face=document.createElement('div');face.className='ac-display';
  face.innerHTML='<header><b>KE50</b><output></output></header>'+
    keys.map(([cmd,label,icon])=>'<button data-cmd="'+cmd+'">'+atelierIcon(icon)+label+'</button>').join('')+
    '<button data-cmd="start">'+atelierIcon('play')+'Marche cycle</button><button data-do="trial">'+atelierIcon('check')+'Cycle de validation</button>';
  if(training){
    face.classList.add('training-console');
    for(const element of face.querySelectorAll('button')){
      if(!['feed','eject'].includes(element.dataset.cmd))element.remove();
    }
    for(const [mode,label] of selectorModes){
      const key=document.createElement('button');key.dataset.detent=mode;key.textContent=label;face.append(key);
    }
  }
  parent.append(face);
  const status=face.querySelector('output');
  const caps=switches.map(([key,label])=>{
    const cap=document.createElement('button');cap.className='ac-switch';cap.dataset.cmd=key;
    cap.ariaLabel=cap.title=label;cap.textContent=label.split(' · ')[0];parent.append(cap);return cap;
  });
  if(training)for(const button of parent.querySelectorAll('[data-cmd]'))button.dataset.ac60Act=button.dataset.cmd;
  return project=>{
    const a=project([-2.537,1.709,.862]),b=project([-2.033,1.455,.862]);
    Object.assign(face.style,{left:a.x+'px',top:a.y+'px',width:(b.x-a.x)+'px',height:(b.y-a.y)+'px'});
    const state=machine.sim.state;
    const label=state.phaseLabel||'En attente';
    if(status.textContent!==label){status.textContent=label;status.title=label;}
    face.dataset.running=String(!!state.running);
    caps.forEach((cap,i)=>{
      const p=project(switches[i].slice(2));
      cap.style.left=p.x+'px';cap.style.top=p.y+'px';
    });
  };
}
