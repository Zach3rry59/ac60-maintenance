import {leads} from './ac60-q2.js';
import {terminalState} from './hs-wiring.js';

// Only show positions, installed conductors and the same pilot as the desk.
// A closed holder never gives away which cartridge is conducting.
export function readDistribution(s,id){
  const m=s.machines?.[id]?.state,q=m?.q2,l=s.line;
  const connected=id==='A'?!!l.connected:l.connectedB??!l.isolatedB;
  const closed=id==='B'&&l.connectedB==null?true:!l['isolated'+id];
  return {
    connected,closed,
    control:m?.controlPowered,
    inputs:['N amont','L1','L2','L3'].map(pin=>terminalState(m,'Q1',pin).cut),
    outputs:['+','−'].map((pin,i)=>terminalState(m,'U1',pin).cut||terminalState(m,'XR2',String(111+i)).cut),
    holder:!q?'—':!q.mounted?'Déposé':q.closed?'Fermé':'Ouvert',
    wires:leads.map(({id,remote})=>{
      const [ref,pin]=remote.split(':');
      return {id,pin:q?.mounted?q.positions[id]:'',cut:terminalState(m,ref,pin).cut};
    })
  };
}

const ink='#294453',muted='#73888c',green='#126558';
const label=(x,y,t,fill=ink)=>`<text x="${x}" y="${y}" fill="${fill}">${t}</text>`;
const line=(d,stroke=ink)=>`<path d="${d}" stroke="${stroke}" stroke-width="2.2" fill="none"/>`;
const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="3" fill="${ink}"/>`;
const terminals={'3':[204,183],'1':[292,183],'4':[204,234],'2':[292,234]};
const origins={'106':[204,120],'107':[292,120],'120':[204,287],'119':[292,287]};

function conductor({id,pin,cut}){
  const [x,y]=origins[id],fromTop=y===120,dy=fromTop?1:-1;
  const target=terminals[pin];
  const path=target?`L${target[0]} ${target[1]}`:'v'+dy*26;
  return line(`M${x} ${y+dy*(cut?17:0)}${path}`)+label(x+25,y+dy*35+5,id);
}

export function distributionSheet({connected,closed,holder,control,wires,inputs,outputs},id){
  const state=connected?'Branchée':'Retirée',position=closed?'I · Fermé':'0 · Ouvert';
  const power=control==null?'—':control?'Allumé':'Éteint';
  const status=`Fiche ${state.toLowerCase()}. Q1 ${position}. Q2 ${holder}. Pupitre ${power}.`;
  const poles=['N','L1','L2','L3'].map((p,i)=>{
    const x=116+88*i;
    return line(`M${x} 12v12 m0 ${connected?0:12} V${inputs[i]?58:73}`)+dot(x,24)+
      line(`M${x} 120l${closed?0:-20} -47`)+dot(x,73)+dot(x,120)+
      label(x+20,66,p)+label(x+20,132,i?'T'+i:'N')+
      (i===0||i===3?line(`M${x} 120v18`)+label(x,150,'…',muted):'');
  }).join('');
  const fuses=[204,292].map((x,i)=>
    dot(x,183)+dot(x,234)+label(x-15,195,i?1:3)+label(x-15,233,i?2:4)+
    (holder==='Déposé'||holder==='—'?'':`<g transform="rotate(${holder==='Fermé'?0:26} ${x} 234)">
      <rect x="${x-6}" y="193" width="12" height="31" fill="#e1e9e9" stroke="${ink}" stroke-width="2"/>
      ${line('M'+x+' 183v51')}</g>`)
  ).join('');
  return `<svg viewBox="0 0 441 407" role="img" aria-label="Poste ${id}. ${status}" font-family="system-ui,sans-serif" font-size="15" font-weight="550" text-anchor="middle">
    <rect x="88" y="2" width="335" height="44" rx="4" fill="#deeae8"/>
    ${label(42,19,'Fiche')}${label(42,39,state)}
    ${label(41,70,'Amont')}${label(39,93,'Q1')}${label(42,111,position)}${label(41,135,'Aval')}
    <rect x="88" y="73" width="335" height="47" fill="#f3eddd"/>
    ${poles}
    <path d="M${closed?116:106} 96h264" stroke="${muted}" stroke-dasharray="6 4" stroke-width="1.5"/>
    ${label(42,201,'Q2')}${label(42,223,holder)}
    ${wires.map(conductor).join('')}${fuses}
    ${label(42,308,'U1')}${label(42,329,'AC / DC')}
    <rect x="166" y="287" width="164" height="57" fill="#deeae8" stroke="${ink}" stroke-width="2"/>
    ${line('M166 344l164 -57')}${label(203,312,'400 V ~')}${label(293,335,'24 V ⎓')}
    ${outputs.map((cut,i)=>line(`M${204+88*i} 344v${cut?17:32}`)).join('')}${label(171,366,'111 +')}${label(326,366,'112 −')}
    ${label(52,395,'Pupitre')}
    <rect x="166" y="376" width="164" height="29" rx="5" fill="${control?green:ink}"/>
    ${label(248,396,power,'white')}
  </svg>`;
}

export function mountDistribution(area,s,locate){
  area.innerHTML=`<section class="hr-dist">
    <p><b>Commande · Les Ateliers</b> — Chaque fiche dessert son propre Q1. Les tensions indiquées sont nominales. Les mesures se font dans le jeu, pointes en main.</p>
    <div>${['A','B'].map(id=>`<section><div><strong>Poste ${id}</strong><button type="button" data-flank="${id}">Repérer Q1 ${id}</button></div><div data-diagram="${id}"></div></section>`).join('')}</div>
    <p>Extrait du circuit du jeu · Les points de suspension indiquent les autres départs. Le voyant du pupitre ne donne pas l’état individuel des cartouches.</p>
  </section>`;
  for(const button of area.querySelectorAll('[data-flank]'))button.onclick=()=>locate('cut'+button.dataset.flank);
  const diagrams=[...area.querySelectorAll('[data-diagram]')],cache={};
  function update(){
    for(const node of diagrams){
      const id=node.dataset.diagram,branch=readDistribution(s,id),stamp=JSON.stringify(branch);
      if(cache[id]!==stamp){node.innerHTML=distributionSheet(branch,id);cache[id]=stamp;}
    }
  }
  update();
  const timer=setInterval(update,250);
  return ()=>clearInterval(timer);
}
