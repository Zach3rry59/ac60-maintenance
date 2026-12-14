import {locateLot} from './hs-process-view.js';
import {face} from './hs-walk.js';
import {recipes} from './hs-process-catalog.js';
import {enterLine,exitLine,lineGoal,logistics,port,wirePort} from './hs-process-hall.js';
import {spareAt} from './hs-process-spares.js';
import {packagingStock,starvePackaging,vatDevice,status,supply,sendLot,startIncident,command,intervene,testVat,reading,observe,record} from './hs-process-flow.js';
import {faultsFor,faultSites,pins,repairs,poweredAt,deviceStatus} from './hs-process-devices.js';
import {heldTool,placeTool} from './hs-toolkit.js';
import {selfTest} from './hs-meter-motion.js';
import {createProbes} from './hs-probes.js';
import {sheet} from './hs-title.js';

function add(el,tag,text,cls){
  const node=document.createElement(tag);if(cls)node.className=cls;
  if(text!=null)node.textContent=text;el.append(node);return node;
}
function button(el,label,id,action,cls){
  const b=add(el,'button',label,cls);
  b.dataset.line=id;b.onclick=action;return b;
}
const stationName=(r,i)=>'P'+(i+1)+' · '+r.stages[i].name;
const toolNames={power:'Cadenas',tester:'VAT',meter:'Multimètre',driver:'Tournevis',pliers:'Pince'};
const load=p=>p.item?'n° '+p.item.ids.join('/')+' · '+Math.round(100*p.progress)+' %':'—';
const batch=item=>'n° '+item.ids.join('/');
const meterText=p=>['Autotest avant contrôle','VAT · pose les deux pointes','Refais l’autotest','Zone vérifiée'][p.vat];
function safetyText(p){
  if(p.stopped)return 'Déverrouille le bouton rouge avant le réarmement.';
  if(!p.isolated)return p.enabled?'Arrête le poste pour intervenir.':!p.armed?'Isole le départ pour intervenir, ou réarme pour l’essai.':'Départ volontaire requis.';
  if(!p.locked)return 'Pose le cadenas électrique 004.';
  if(!p.safe)return 'Immobilise les organes et dissipe les énergies.';
  if(p.vat!==1)return meterText(p);
  const d=p.devices[vatDevice(p)];
  return meterText(p)+' sur '+d.spec.ref+' · '+pins(d).slice(0,2).map(p=>p.id).join(' et ')+'.';
}
function stationPanel(host,{s,inv,plant,scene,save,sound,close},i){
  const {flow:f,recipe:r}=plant,stage=r.stages[i],p=f.stations[i],h=s.safety;
  const sel=plant.selection={i,k:null};
  const rail=add(host,'section',null,'pl-rail'),top=add(rail,'header'),bottom=add(rail,'footer');
  const msg=add(rail,'output');msg.setAttribute('aria-live','polite');
  const pick=add(rail,'div',null,'pl-pick');
  let dialog,probes,testing,points=[],wire='';
  const tell=text=>{msg.textContent=text;save();};
  const tap=point=>{sound('click');if(point)scene.hands.take(scene.renderer.project(point));};
  function back(){
    if(probes){probes.destroy();probes=null;rail.hidden=false;host.classList.remove('probing');paint();return;}
    if(dialog){dialog.remove();dialog=null;paint();return;}
    if(sel.k!==null){sel.k=null;msg.textContent='';paint();return;}
    close();
  }
  function test(){
    if(testing)return;
    if(heldTool(h)?.kind!=='vat')return tell('Prends le VAT de la trousse.');
    tell('Contact des pointes…');
    testing=selfTest({s,tool:h.held,station:'P'+(i+1),sound,save,notify:tell,onResult(){
      testing=null;tell(testVat(f,i,h));paint();
    }});
  }
  function tools(el){
    const row=add(el,'nav',null,'pl-tools');
    for(const [key,name] of Object.entries(toolNames)){
      const selected=h.held===key;
      button(row,name,key,()=>{
        testing?.destroy();testing=null;
        if(!h.loan)return tell('Emprunte la trousse 004 près de Jo. V · Lieux.');
        if(!placeTool(h,key,'main'))return tell('Indisponible · vérifie la trousse, ta ceinture et les outils déposés.');
        tap();tell(name+' en main.');paint();
      },selected?'selected':'');
    }
    if(h.held==='tester')button(row,'Autotest','self',test,'action');
  }
  function measure(d,k){
    if(d.spec.family==='cylinder')return tell('Orifices pneumatiques · choisis un appareil électrique.');
    if(!['tester','meter'].includes(h.held)||!heldTool(h))return tell('Prends le multimètre ou le VAT.');
    if(testing)return tell('Attends la fin du test.');
    const list=pins(d),ref=d.spec.ref;
    const sockets=list.map((v,j)=>({name:v.id,ref:ref+':'+v.id,point:port(i,k,p.devices.length,j,list.length)}));
    if(h.held==='meter')list.forEach((v,j)=>sockets.push({name:v.expected,ref:ref+':'+v.expected,point:wirePort(i,k,d,p.devices.length,j)}));
    const bench={vat:true,ready:()=>true,pins:sockets,
      read:(red,black)=>reading(f,i,k,red.slice(ref.length+1),black.slice(ref.length+1),h)};
    rail.hidden=true;host.classList.add('probing');
    probes=createProbes({host:scene.canvas.parentElement,s,plant,station:'P'+(i+1),component:ref,
      project:point=>scene.renderer.project(point),save,sound,notify:tell,bench,
      result:result=>{tell(observe(f,i,k,h,result));return false;},done:back});
  }
  function diagram(d){
    if(dialog)return;
    dialog=add(rail,'section',null,'pl-book');
    button(dialog,'Retour à la platine','back-book',back);
    add(dialog,'h2',d.spec.ref+' · '+d.spec.label);
    add(dialog,'p',d.spec.source+' · '+d.spec.link);
    add(dialog,'small','Circuit équivalent du jeu · raccords réels de la partie');
    const list=pins(d),grid=add(dialog,'div',null,'pl-schematic');
    for(const pin of list){
      const row=add(grid,'div',null,pin.cut||!pin.tight||pin.wire!==pin.expected?'deviation':'');
      add(row,'span','Plan '+pin.expected);
      add(row,'strong',pin.wire||'Libre');add(row,'i',pin.cut?'╳':!pin.tight?'○':'');
      add(row,'b',pin.id);
    }
    const parked=Object.keys(d.positions).filter(v=>!d.positions[v]);
    if(parked.length)add(dialog,'p','Garé · '+parked.join(', '));
    const diagnosis=deviceStatus(d,poweredAt(p,d),p.enabled);
    if(d.spec.family!=='cylinder'){
      let node=d;
      const path=[node.spec.ref];
      while(node.spec.upstream&&path.length<p.devices.length){
        node=p.devices.find(v=>v.spec.ref===node.spec.upstream);
        if(!node)break;
        path.unshift(node.spec.ref);
      }
      add(dialog,'strong',path.join(' → ')+' · '+(poweredAt(p,d)?'Départ alimenté':'Départ indisponible'));
    }
    add(dialog,'p',diagnosis.symptom||'Aucun symptôme local.');
    const reveal=button(dialog,'Comparer avec la fiche de Jo','reveal',()=>{
      reveal.remove();add(dialog,'p',diagnosis.detail||'Aucun défaut identifié sur ce repère.');
      record(f,i,'Aide de Jo · '+d.spec.ref);save();
    });
    add(dialog,'p',d.spec.effect);
    add(dialog,'small','Écarts en orange · vis libre ○ · coupure ╳');
  }
  function repair(d,k,op,tool,pin,point){
    tap(point);tell(intervene(f,i,k,h,tool,op,pin,wire,inv));paint();
  }
  function chooseDevice(k){
    tap();sel.k=k;wire='';msg.textContent='';paint();
  }
  function paint(){
    top.replaceChildren();bottom.replaceChildren();pick.replaceChildren();points=[];
    const k=sel.k,d=p.devices[k],head=add(top,'div');
    add(head,'small',stage.machine+'   /   '+stationName(r,i));
    const title=add(head,'b',d?d.spec.ref+' · '+d.spec.label:status(p).symptom||(p.isolated?'Isolé':p.enabled?p.reason:'Arrêt local'));
    add(head,'span',safetyText(p));
    if(d)button(top,'Schéma','drawing',()=>diagram(d));
    button(top,d?'Poste':'Retour','back',back);
    if(!d){
      const actions=add(bottom,'nav');
      for(const [op,label] of [['stop','Arrêt'],['isolate',p.isolated?'Remettre sous tension':'Isoler'],['lock',p.locked?'Retirer le cadenas':'Condamner'],['secure',p.safe?'Libérer':'Sécuriser'],['reset','Réarmer'],['start','Marche'],['estop',p.stopped?'Déverrouiller':'AU']]){
        button(actions,label,op,()=>{
          testing?.destroy();testing=null;tap();tell(command(f,i,op,s,inv));paint();
        },op==='estop'?'danger':op==='start'?'go':'');
      }
      tools(bottom);
      const strip=add(bottom,'nav',null,'pl-devices');
      for(const [j,obj] of p.devices.entries()){
        const b=button(strip,obj.spec.ref,'device-'+j,()=>chooseDevice(j));
        b.title=obj.spec.label;
        const pin=port(i,j,p.devices.length,0,2);
        pin[1]=.53;
        points.push({point:pin,node:button(pick,'','pick-'+j,()=>chooseDevice(j),'pl-hit')});
        points.at(-1).node.ariaLabel=obj.spec.ref;
      }
    }else{
      title.title=d.id;
      const actions=add(bottom,'nav');
      button(actions,'Mesurer','measure',()=>measure(d,k),'action');
      for(const a of repairs(d)){
        if(a.id==='replace'){
          const spare=spareAt(f,i,k,inv);
          button(actions,spare.label,'spare',()=>repair(d,k,'spare',null,null,port(i,k,p.devices.length,0,2)));
          if(!spare.ready)continue;
        }
        button(actions,a.label,a.id,()=>repair(d,k,a.id,a.tool),a.tool===h.held?'ready':'');
      }
      const list=pins(d),parked=Object.keys(d.positions).filter(key=>!d.positions[key]);
      if(!parked.includes(wire))wire=parked[0]||'';
      for(const name of parked)button(actions,'Garé · '+name,name,()=>{wire=name;paint();},wire===name?'selected':'');
      tools(bottom);
      for(const [j,v] of list.entries()){
        const point=port(i,k,p.devices.length,j,list.length);
        const label=v.id+' · '+(v.cut?'× ':v.tight?'':'○ ')+(v.wire||'libre');
        const b=button(pick,label,'pin-'+j,()=>{
          if(['meter','tester'].includes(h.held))return measure(d,k);
          const op=h.held==='driver'?'turn':v.cut?'cut':v.wire?'park':'fit';
          repair(d,k,op,op==='turn'?'driver':'pliers',v.id,point);
        },'pl-pin'+(!v.tight||v.cut||!v.wire?' alert':''));
        points.push({point,node:b,j,count:list.length});
      }
    }
    if(!msg.textContent)msg.textContent=d?d.spec.source+' · '+d.spec.link:'Choisis un repère de la platine.';
  }
  paint();
  return {back,draw(){
    if(probes)return probes.draw();
    if(dialog)return;
    const w=host.clientWidth;
    for(const {node,point,j,count} of points){
      const pos=scene.renderer.project(point);node.hidden=!pos.visible;
      const half=Math.ceil(count/2),n=j<half?half:count-half;
      const x=j==null?pos.x:w/2+(j%half-(n-1)/2)*Math.min(96,(w-14)/n);
      node.style.left=x+'px';node.style.top=pos.y+'px';
      if(j!=null)node.style.setProperty('--pin-offset',(pos.x-x)+'px');
    }
  },destroy(){
    probes?.destroy();testing?.destroy();plant.selection=null;
  }};
}

function logbook(host,{s,plant,save,guide,close,sound},initial='line'){
  const {flow:f,recipe:r}=plant,main=add(host,'section',null,'pl-report');
  let i=0,k=0,id,site=0,info='';
  function show(tab){
    main.replaceChildren();
    const header=add(main,'header'),name=add(header,'div');
    add(name,'small','LE CANAL   /   '+r.name.toUpperCase());
    add(name,'h2',r.product);
    button(header,'Retour','return',()=>close());
    const nav=add(main,'nav');
    for(const [key,text] of [['line','Fabrication'],['faults','Incidents'],['report','Rapport']])
      button(nav,text,key,()=>show(key),key===tab?'selected':'');
    if(tab==='line'){
      const [feed,ship]=logistics(plant.machines);
      add(main,'p',r.material+' · '+f.supply+' en réserve · '+packagingStock(f)+
        (!feed?' · Arrivée bloquée par A':'')+(!ship?' · Quai B indisponible':''));
      const list=add(main,'div',null,'pl-path');
      for(const [index,p] of f.stations.entries()){
        const spec=r.stages[index];
        const node=button(list,'','walk-'+index,()=>guide('process/'+index),!p.enabled||!status(p).ok?'fault':'');
        add(node,'small','0'+(index+1)+'   /   '+spec.machine);
        add(node,'b',spec.input+' → '+spec.output);
        add(node,'span',p.reason+'   '+load(p));
        add(node,'span','File '+p.queue.length+'/2 · '+p.completed+' traité'+(p.completed>1?'s':''));
        if(p.trial)add(node,'strong','Essai · '+p.trial.result);
      }
      add(main,'p','Quai '+f.dock.length+'/3   ·   '+f.sent+' expédiés   ·   '+f.rejected+' rebuts');
      const row=add(main,'nav');
      for(const [key,label] of [['stockLine','Livraison'],['shippingLine','Quai'],[s.safety.loan?'case004':'borrow004','Casier 004'],['returnLine','Sortie']])
        button(row,label,key,()=>guide(key));
      button(row,f.auto?'Suspendre les départs du quai':'Rétablir les départs','auto',()=>{
        f.auto=!f.auto;record(f,3,f.auto?'Départs automatiques':'Expédition suspendue');save();show(tab);
      });
      add(main,'small','Sélectionne un poste pour le rejoindre. La production attend la fermeture du carnet.');
    }else if(tab==='report'){
      add(main,'p','Derniers lots expédiés · '+(f.delivered.slice(-8).map(batch).join('   ')||'aucun'));
      add(main,'p','Rebuts · '+(f.scrap.slice(-8).map(batch).join('   ')||'aucun'));
      for(const [j,p] of f.stations.entries())if(p.trial){
        add(main,'strong','P'+(j+1)+' · '+p.trial.result+' · '+(status(p).ok?'montage conforme':'écart présent')+
          (p.trial.proof?' · n° '+p.trial.proof.join('/'):''));
      }
      const log=add(main,'ol');
      for(const e of [...f.history].reverse())add(log,'li',e.t+' s   ·   P'+(e.i+1)+'   '+e.text);
      if(!f.history.length)add(main,'p','Le prochain geste ou départ sera consigné ici.');
    }else{
      const selector=(label,items,index,change)=>{
        const field=add(main,'label',label),select=add(field,'select');
        items.forEach((v,n)=>select.add(new Option(v,n)));
        select.selectedIndex=index;select.onchange=()=>{change(select.selectedIndex);show(tab);};
      };
      selector('Poste',r.stages.map((v,n)=>stationName(r,n)),i,n=>{i=n;k=0;id=null;site=0;});
      const p=f.stations[i],d=p.devices[k],options=faultsFor(d);
      selector('Appareil',p.devices.map(a=>a.spec.ref+' · '+a.spec.label),k,n=>{k=n;id=null;site=0;});
      const choice=options.find(v=>v.id===id)||options[0];
      selector('Défaillance',options.map(v=>v.label),options.indexOf(choice),n=>{id=options[n].id;site=0;});
      const sites=faultSites(d,choice.id);
      if(sites.length>1){
        const position=w=>w+' ('+(d.positions[w]||'garé')+')';
        selector(choice.id==='swap'?'Paire à permuter':'Raccord',sites.map(list=>list.map(position).join(' ↔ ')),site,n=>site=n);
      }
      add(main,'small',d.spec.source+' · '+d.spec.link);
      add(main,'p',choice.symptom+' Effet possible · '+d.spec.effect);
      function trigger(n,j,code,leads){
        if(!startIncident(f,n,j,code,leads))return 'Incident indisponible ou déjà présent. Vérifie la consignation.';
        save();sound('stamp');return stationName(r,n)+' · '+f.stations[n].reason;
      }
      const row=add(main,'nav');
      button(row,'Déclencher','fault',()=>{info=trigger(i,k,choice.id,sites[site]);show(tab);},'action');
      button(row,'Première panne · vis','loose',()=>close(trigger(0,0,'loose')));
      button(row,'Rupture d’emballage','shortage',()=>{
        close(starvePackaging(f));save();
      });
      button(row,'Double panne surprise','double',()=>{
        const pick=list=>list[Math.floor(Math.random()*list.length)];
        const choices=f.stations.map((station,n)=>{
          if(station.isolated||station.locked)return [];
          return station.devices.flatMap((obj,j)=>{
            const ends=pins(obj),options=[];
            if(ends.some(v=>v.wire&&!v.cut))options.push([n,j,'cut']);
            if(ends.some(v=>v.wire&&v.tight))options.push([n,j,'loose']);
            return options;
          });
        }).filter(list=>list.length);
        if(choices.length<2){info='Deux postes disponibles sont nécessaires. Termine ton intervention.';return show(tab);}
        const first=pick(choices);
        trigger(...pick(first));trigger(...pick(pick(choices.filter(list=>list!==first))));
        close('Jo · Regarde les voyants et vérifie les raccordements.');
      });
      add(main,'p',info||'Les défauts se cumulent. Les gestes de dépannage restent à faire au poste.');
    }
  }
  show(initial);
}
// Le regard suit un identifiant jusqu'à son regroupement, son rejet ou son départ.
// Les mains et la position du joueur restent dans l'allée, sans interaction à distance.
function trackLot(host,plant,close){
  const f=plant.flow,r=plant.recipe,bar=add(host,'section',null,'pl-track');
  const label=add(bar,'small'),step=add(bar,'strong'),detail=add(bar,'span');
  button(bar,'Autre pièce','next-item',()=>choose(id));
  button(bar,'Revenir au poste','exit-track',()=>close());
  let x,id;
  function choose(previous){
    const choices=f.stations.flatMap(p=>[p.item,...p.queue].filter(Boolean).map(v=>v.id));
    if(!choices.length)choices.push(...f.dock.map(v=>v.id));
    id=choices[(choices.indexOf(previous)+1)%choices.length]||f.serial+1;
    x=undefined;
  }
  choose();
  const proof=f.stations.find(p=>p.trial?.result==='en essai'&&p.trial.ids)?.trial.ids[0];
  if(proof)id=proof;
  function tick(dt){
    const loc=locateLot(f,id);
    const target=loc?.x??x??-5.3;
    x=x==null?target:x+(target-x)*(1-Math.exp(-dt*9));
    const portrait=host.clientHeight>host.clientWidth;
    const eye={x:x-.23,y:1.88,z:portrait?2.54:2.08};
    plant.tracking={...eye,...face(eye,[x,1.31,.1])};
    label.textContent=r.name+'   /   N° '+id;
    const spec=r.stages[loc?.i],station=f.stations[loc?.i];
    if(spec){
      const on=station.item?.ids.includes(id);
      step.textContent=spec.machine+' · '+spec.name;
      detail.textContent=on?station.reason+'   '+Math.round(station.progress*100)+' % · '+spec.output:
        'En file · '+spec.input;
    }else{
      const bad=f.scrap.find(v=>v.ids.includes(id));
      step.textContent=loc?'Quai · '+r.product:bad?'Rebut · P'+(bad.badAt+1):id>f.serial?'Attente amont':'Expédié';
      detail.textContent=loc?f.dock.length+' / 3 au quai':bad?'Le lot est écarté.':id>f.serial?'Vérifie le stock et le quai A.':r.product;
    }
  }
  tick(0);
  return {tick,destroy(){plant.tracking=null;}};
}
export function lineControls({s,inv,plant,scene,modal,close,notify,sound,save,help,changeZone,speak,safety}){
  let overlay;
  const guide=id=>{close();help(id);};
  function visit(){
    modal('plants',el=>{
      const choices=recipes.filter(r=>r.site===s.canal.site).map(r=>[r.name+' · '+r.product,()=>{
        if(!enterLine(s,r.id))return close('Dépose ta charge avant de passer en fabrication.');
        changeZone('plant');close('Jo · Regarde le produit, de gauche à droite.');
      },'plant-'+r.id]);
      choices.push(['Retour',()=>close()]);
      sheet(el,'Fabrication','Les deux usines desservies par ce quai.',choices).querySelector('small').textContent='LE CANAL   /   FABRICATION';
    });
  }
  function book(tab){
    modal('line',el=>logbook(el,{s,plant:plant(),save,guide,close,sound},tab));
  }
  function use(id){
    if(id==='fabrication'){visit();return true;}
    const current=plant(),f=current.flow;if(!f)return false;
    const i=Number(id.split('/')[1]);
    if(id.startsWith('process/')){
      modal('rail',el=>stationPanel(el,{s,inv,plant:current,scene:scene(),save,sound,close},i));
    }else if(id.startsWith('stopLine/'))notify(command(f,i,'estop',s,inv));
    else if(id==='borrow004'||id==='case004'){
      if(id==='case004'&&f.stations.some(p=>p.locked))notify('Récupère le cadenas au poste.');
      else safety.use(id);
    }else if(id==='stockLine')notify(supply(f));
    else if(id==='shippingLine')notify(logistics(current.machines)[1]?sendLot(f):'Le quai B est indisponible.');
    else if(id==='returnLine'){
      if(!exitLine(s))notify('Reprends ton cadenas avant de quitter la fabrication.');
      else changeZone('plant');
    }else if(id==='operatorLine'){
      const issue=f.stations.find(p=>p.trial&&p.trial.result!=='validé');
      speak('jo',issue?'Je vois ça au poste '+(1+f.stations.indexOf(issue))+' · '+issue.reason+'. Compare les appareils avec le schéma.':
        'Je veux voir le produit fini. Le chariot peut attendre ! J ouvre mon carnet de ligne.',{name:'Jo',mentor:true});
    }else return false;
    sound('click');save();return true;
  }
  function draw(active,looking,pose){
    const sc=scene();
    if(!plant().flow||!active||looking){
      if(overlay)overlay.hidden=true;return;
    }
    if(!overlay?.isConnected){
      overlay=add(sc.canvas.parentElement,'div',null,'pl-picks');
      for(const target of sc.world.targets.filter(t=>t.process)){
        const b=button(overlay,'',target.id,()=>{
          if(target.hidden||b.hidden)return;
          if(b.dataset.far==='true')return help(target.id);
          sc.hands.take(sc.renderer.project(target.p));use(target.id);
        });
        b.target3d=target;
      }
    }
    overlay.hidden=false;
    for(const b of overlay.children){
      const t=b.target3d,[x,y,z]=t.p;
      const pos=sc.renderer.project(t.p);
      b.hidden=t.hidden||!pos.visible;
      if(b.hidden)continue;
      const far=!pose||Math.hypot(pose.x-x,pose.y-y,pose.z-z)>t.range;
      b.dataset.far=far;b.title=b.ariaLabel=(far?'Rejoindre · ':'')+t.label;
      const side=sc.renderer.project([x+t.r,y,z]);
      const size=Math.max(26,Math.min(t.id.startsWith('process/')?590:180,Math.abs(side.x-pos.x)*(t.id.startsWith('process/')?2.7:1.8)));
      b.style.cssText='left:'+pos.x+'px;top:'+pos.y+'px;width:'+size+'px;height:'+Math.min(195,size*.54+14)+'px';
    }
  }
  return {book,use,draw,track:()=>modal('tracking',host=>trackLot(host,plant(),close)),goal:()=>lineGoal(s)};
}
