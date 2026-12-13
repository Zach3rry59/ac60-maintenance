import {readyForFinale,shiftsWorked} from './hs-finale.js';
import {euro,summary} from './hs-wallet.js';
import {mountBank} from './hs-bank.js';
import {workGoal,numberOf,message} from './hs-state.js';
import {errandGoal,errandReply,supplyMission} from './hs-errands-state.js';
import {hasPhone,hasBadge} from './hs-personal.js';
import {prepareBelt,beltItem,beltName,miniature} from './hs-belt.js';
import {heldTool} from './hs-toolkit.js';
import {handCount,requestTruck} from './hs-delivery.js';
import {paySummary,rate,premium} from './hs-pay.js';
import {needLevels} from './hs-needs.js';
import {protectedBed,raining} from './hs-shelter-state.js';
import {icon,wallpaper,glass} from './hs-hud-art.js';

const hour=m=>Math.floor(m/60)+' h '+String(Math.floor(m%60)).padStart(2,'0');
const date=s=>'Jour '+s.day+' · '+hour(s.minute);
const unread=s=>Math.max(0,s.messages.length-(s.readMessages||0));
const key=code=>code?.replace(/^(Key|Digit)/,'')||'';
const cashText=n=>(n>0?'+':'')+euro(n);
const names={ines:'Inès',jo:'Jo',bernard:'Bernard',sylvie:'Sylvie',dede:'Dédé',momo:'Momo'};

function make(tag,cls='',...parts){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  node.append(...parts);
  return node;
}
function button(label,fn,cls='',...content){
  const b=make('button',cls,...(content.length?content:[label]));
  b.type='button';
  b.setAttribute('aria-label',label);
  b.onclick=fn;
  return b;
}
function mount(host,cls,options){
  if(!document.getElementById('hs-hud-style')){
    const link=make('link');
    link.id='hs-hud-style';
    link.rel='stylesheet';
    link.href=new URL('./hs-hud.css',import.meta.url).href;
    document.head.append(link);
  }
  const el=make('div','hh '+cls);
  el.classList.toggle('hh-large',!!options.large);
  el.classList.toggle('hh-still',!!options.reduced);
  host.append(el);
  return el;
}
function setText(node,value){
  if(node.textContent!==value)node.textContent=value;
}

const needs=[
  ['food','Satiété','Mon estomac a pointé avant moi.'],
  ['water','Hydratation','Toute cette flotte et rien dans mon verre.'],
  ['energy','Énergie','Si je ferme un œil, l’autre va suivre.'],
  ['hygiene','Hygiène','Je sens la pluie. Celle de la semaine dernière.'],
  ['wc','Confort WC','Pourvu que Bernard ait fini ses mots croisés.']
];
function needBar(){
  const details=make('span','hh-plate hh-readings'),quip=make('em');
  const strip=button('Mes besoins',()=>{
    details.hidden=!details.hidden;
    strip.setAttribute('aria-expanded',String(!details.hidden));
  },'hh-plate hh-needs',details);
  details.hidden=true;
  strip.setAttribute('aria-expanded','false');
  const gauges=needs.map(([name,label,joke])=>{
    const meter=make('i'),value=make('b'),gauge=make('span','hh-gauge',icon(name),meter);
    gauge.dataset.need=name;
    strip.append(gauge);
    details.append(make('span','',label,value));
    return {name,label,joke,meter,value,gauge};
  });
  details.append(quip);
  return {strip,update(s){
    const levels=needLevels(s);
    let urgent=26,line='';
    for(const {name,label,joke,meter,value,gauge} of gauges){
      const n=Math.round(levels[name]);
      if(n<urgent){urgent=n;line=joke;}
      const text=n+' %';
      if(value.textContent===text)continue;
      value.textContent=text;
      gauge.title=label+' · '+text;
      gauge.setAttribute('aria-label',gauge.title);
      gauge.classList.toggle('hh-low',n<=25);
      meter.style.setProperty('--level',n+'%');
    }
    setText(quip,line);
  }};
}

export function createHUD(host,{s,inv,options,action}){
  const el=mount(host,'hh-hud',options);
  const title=make('strong'),task=make('div'),caption=make('b','hh-caption','Mission suivie');
  const goalBox=make('div','hh-plate hh-goal',caption,title,task);
  goalBox.setAttribute('aria-live','polite');
  const day=make('b','hh-caption'),time=make('strong');
  const clock=make('div','hh-plate hh-time',icon(raining(s)?'rain':'clear'),make('div','',day,time));
  const balance=make('strong'),delta=make('div','hh-plate hh-delta');
  delta.setAttribute('role','status');
  const pay=make('small','hh-due');
  const cash=make('div','hh-plate hh-cash',icon('cash'),make('div','',make('b','hh-caption','En poche'),balance),pay,delta);
  const gauges=needBar();
  const held=make('div','hh-plate hh-held');
  const belt=make('div','hh-belt');
  const expand=button('Ceinture',()=>openBelt(!el.classList.contains('hh-expanded')),'hh-plate hh-key hh-expand',icon('chevron'));
  function openBelt(on){
    el.classList.toggle('hh-expanded',on);
    expand.setAttribute('aria-expanded',String(on));
  }
  openBelt(false);
  const slots=inv.kit.slots.map((_,i)=>button('',()=>{openBelt(false);if(!inv.kit.slots[i])action('inventory');else action('slot',i+1);},'hh-plate hh-slot'));
  belt.append(...slots);
  const hotkey=(label,name)=>{
    const b=button(label,()=>action(name),'hh-plate hh-key',icon(name),make('span','',label),make('kbd','',key(options[name])));
    b.title=label+' · '+key(options[name]);
    return b;
  };
  const badge=make('b','hh-count'),phone=hotkey('Téléphone','phone');
  phone.append(badge);
  const aimLabel=make('span');
  const use=button('Interagir',()=>action('use'),'hh-use',make('kbd','',key(options.interact)),aimLabel);
  const dot=make('div','hh-dot');
  const hintBox=make('div','hh-plate hh-hint');
  hintBox.setAttribute('role','status');
  el.append(goalBox,make('div','hh-top',clock,button('Pause',()=>action('pause'),'hh-plate hh-pause',icon('pause'))),
    dot,use,hintBox,gauges.strip,cash,held,belt,make('div','hh-keys',expand,hotkey('Inventaire','inventory'),phone));

  let entryCount=s.wallet.entries.length,timer,lastSlots='';
  function update({goal,hint='',aim='',inspect=false}){
    el.classList.toggle('hh-inspect',inspect);
    el.classList.toggle('hh-large',!!options.large);
    el.classList.toggle('hh-still',!!options.reduced);
    if(s.mode==='free')caption.textContent='Jeu libre';
    const supply=!s.canal&&!s.finale&&supplyMission(s);
    const pin=!s.canal&&!s.finale&&(supply||s.pinned!=='work')&&errandGoal(s,inv,supply?'jo':s.pinned);
    const [main,next]=pin||goal||workGoal(s,inv);
    const unloading=!s.canal&&!pin&&!s.safety?.loan&&!s.safety?.blown&&s.shift==='active'&&s.line.deliveries?.some(o=>o.day===s.day&&o.open&&o.ids.length);
    const stored=unloading?s.line.stock.filter(id=>id.startsWith('in/'+s.day+'/')).length:0;
    caption.classList.toggle('hh-progress',!!unloading);
    setText(caption,unloading?'Aider Jo · '+stored+'/4 au stock':supply?'Mission principale · Jo':s.mode==='free'?'Jeu libre':'Mission suivie');
    setText(title,main);
    setText(task,next);
    setText(day,'Jour '+s.day);
    setText(time,hour(s.minute));
    setText(hintBox,hint||'');
    setText(balance,euro(s.wallet.cash));
    gauges.update(s);
    const due=s.envelopes.reduce((sum,e)=>sum+(e.collected?0:e.amount),0);
    setText(pay,due?'À retirer · '+euro(due):'');
    const {entries}=s.wallet;
    if(entryCount!==entries.length){
      const changes=entries.slice(entryCount).filter(e=>e.kind!=='gift');
      entryCount=entries.length;
      const entry=changes.at(-1);
      if(entry){
        const index=entries.lastIndexOf(entry);
        const change=entry.cash-(entries[index-1]?.cash||0);
        delta.classList.toggle('hh-spent',change<0);
        setText(delta,cashText(change)+' · '+entry.label);
        clearTimeout(timer);
        timer=setTimeout(()=>setText(delta,''),3100);
      }
    }
    const label=aim||'';
    if(aimLabel.textContent!==label){
      setText(aimLabel,label);
      use.setAttribute('aria-label',label||'Interagir');
    }
    if(use.hidden===Boolean(label))use.hidden=!label;
    dot.classList.toggle('hh-target',!!label);
    const available=hasPhone(s);
    phone.classList.toggle('hh-away',!available);
    setText(badge,available&&unread(s)?String(unread(s)):'');
    const hand=heldTool(s.safety)||inv.at('main'),load=handCount(s);
    const showing=load?'pallet':hand?.kind||'';
    const text=load?'En mains · '+load+'/2':hand?.ref||hand?.id||'';
    if(held.textContent!==text||held.dataset.kind!==showing){
      held.dataset.kind=showing;
      held.replaceChildren(...(showing?[icon(showing),make('span','',text)]:[]));
    }
    // L'interface de marche reste montée pendant les lectures et la pause.
    // Les cases reflètent aussi une dépose ou un fractionnement hors de cette vue.
    prepareBelt(s,inv);
    const stamp=[load,s.safety?.loan,s.safety?.held,s.safety?.kit?.map(o=>o.place).join('/'),inv.kit.active].join('|')+'|'+inv.kit.slots.join('|')+'|'+inv.kit.slots.map(id=>{
      const o=inv.object(id);
      return o?[o.place,o.kind,o.ref,o.pouch,o.count,o.checked,o.lastCheck,inv.stack(id).length].join('/'):'';
    }).join('|');
    if(stamp===lastSlots)return;
    lastSlots=stamp;
    expand.replaceChildren(icon(hand?.kind||'hand'),icon('chevron'));
    slots.forEach((b,i)=>{
      const item=beltItem(s,inv,i+1);
      const obj=inv.object(item.id);
      const test=obj?.kind==='fuse'&&obj.lastCheck?(obj.checked==='hs'?'HS':obj.checked==='ok'?'OK':''):'';
      b.dataset.test=test;
      const name=[(i+1)+' · '+item.label,item.detail,test].filter(Boolean).join(' ');
      b.title=name;
      b.setAttribute('aria-label',name);
      b.setAttribute('aria-pressed',String(item.active));
      b.classList.toggle('hh-away',!item.available);
      b.dataset.empty=String(!item.id);
      const label=make('span','hh-label',beltName(item));
      const art=item.id?miniature(item.kind,item.id):make('span','hh-plus','+');
      art.classList.add('hh-preview');
      b.replaceChildren(make('small','',String(i+1)),art,label,make('b','',item.detail));
    });
  }
  update({});
  return {update,destroy(){clearTimeout(timer);el.remove();}};
}

function answer(s,inv,id){
  if(s.canal){
    if(id==='ines')return workGoal(s,inv)[1];
    if(id==='bernard')return 'Messagerie de Bernard. Boîte pleine.';
    if(id==='jo')return 'J’ai trouvé ton deuxième badge. Le mien ouvre même pas le frigo.';
    return 'On suit ton enquête depuis le 0 bis. Donne-nous des nouvelles !';
  }
  const line=s.line;
  const reply=errandReply(s,inv,id);
  if(reply)return reply;
  switch(id){
    case 'jo':
      if(!s.facts.dressed)return 'Attends, y a un gars à côté de moi qui parle en même temps que toi.';
      if(!line.connected)return 'Je vois les voyants de B depuis ici. Sur A, c’est moins clair.';
      if(!line.incident)return 'Je suis devant A. Regarde, je vais te montrer.';
      if(line.output.length||line.manifest.length)return 'Les deux sont arrivées. Tout ce détour pour un mètre…';
      return line.units?'B attend sa deuxième palette.':'La prochaine, c’est pour A.';
    case 'sylvie':
      s.facts.recallSylvie=true;
      return requestTruck(s);
    case 'bernard':return line.stage==='gone'?'Le camion est parti. Donc j’ai eu raison d’acheter un quai.':
      'Pour la commande '+numberOf(s)+', je veux voir un camion repartir plein.';
    default:return 'Je suis au comptoir.';
  }
}

export function openPhone(host,{s,inv,options,done,save,call,sound}){
  if(!hasPhone(s)){done();return;}
  const overlay=mount(host,'hh-modal',options);
  const content=make('div','hh-content');
  const heading=make('strong');
  const previous=button('Retour',back,'hh-back',icon('back'));
  const close=button('Ranger',()=>exit(),'hh-close');
  const phone=make('section','hh-device',
    make('div','hh-status',make('i','hh-bars'),date(s),make('i','hh-battery')),
    make('div','hh-navbar',previous,heading,close),content);
  phone.setAttribute('aria-label','Téléphone');
  phone.insertAdjacentHTML('beforeend',glass);
  overlay.append(phone);
  let onHome,unmountBank,closed=false;
  function destroy(){
    closed=true;
    unmountBank?.();
    overlay.remove();
  }
  function exit(id){
    if(closed)return;
    destroy();
    done(id);
  }
  function back(){
    if(onHome)exit();else home();
  }
  function page(title,isHome=false){
    unmountBank?.();
    unmountBank=null;
    onHome=isHome;
    heading.textContent=title;
    previous.hidden=isHome;
    content.replaceChildren();
    content.scrollTop=0;
    (isHome?close:previous).focus({preventScroll:true});
  }
  function home(){
    page(s.canal?'Le Canal':'Les Ateliers',true);
    const photo=make('div','hh-wallpaper');
    photo.innerHTML=wallpaper;
    const icons=make('div','hh-apps');
    for(const [label,name,fn] of [
      ['Contacts','contacts',contacts],['Messages','messages',messages],
      ['Missions','missions',missions],['Portefeuille','cash',wallet]
    ]){
      const b=button(label,fn,'hh-app hh-'+name,icon(name),label);
      if(name==='messages'&&unread(s))b.append(make('b','hh-count',String(unread(s))));
      icons.append(b);
    }
    content.append(photo,icons);
  }
  function contract(){
    if(!s.contract)return;
    const terms=s.contract.rate===rate?euro(rate)+' par jour travaillé + '+euro(premium)+' par petite palette expédiée.':
      euro(s.contract.rate)+' pour ce service. Avenant applicable au prochain pointage.';
    content.append(button('Photo du contrat',()=>exit('contract'),'hh-photo',
      icon('paper'),make('span','',make('strong','','Contrat 004 · Recto et verso'),make('small','','Signé J'+s.contract.day+' · '+terms))));
  }
  function wallet(){
    page('Portefeuille');
    const bank=make('div');
    content.append(bank);
    unmountBank=mountBank(bank,s,{save,close:home,sound});
    if(s.canal){
      const orders=Object.values(s.canal.finished);
      content.append(make('p','hh-bubble',orders.length+' / 3 rapports · '+euro(orders.reduce((sum,o)=>sum+o.fee,0))+' de primes'));
    }else if(s.contract){
      const bulletin=make('div','hh-bubble hh-pay');
      payLines(bulletin,s);
      bulletin.append(make('p','','À retirer à l’accueil · '+euro(paySummary(s).due)));
      content.append(bulletin);
    }
    contract();
  }
  function contacts(){
    page('Contacts');
    if(!s.contacts.length)content.append(make('p','','Ton répertoire se remplit au fil des rencontres.'));
    for(const id of s.contacts){
      if(!names[id])continue;
      content.append(button('Appeler '+names[id],()=>{
        page(names[id]);
        const text=answer(s,inv,id);
        call?.(id,text);
        message(s,names[id],text);
        save();
        content.append(make('p','hh-bubble',text));
        if(!s.canal&&id==='sylvie')content.append(button('Réserver un dossier gratuit',()=>exit('duplicate')));
        content.append(button('Raccrocher',contacts));
      },'hh-contact',icon('phone'),'Appeler '+names[id]));
    }
  }
  function messages(){
    page('Messages');
    if(unread(s)){s.readMessages=s.messages.length;save();}
    if(!s.canal&&['offered','later'].includes(s.jobs.bernard)){
      content.append(button('Répondre à Bernard',()=>exit('bernardSMS'),'hh-reply'));
    }
    contract();
    const entries=s.messages.map(({day,minute,from,text})=>({day,minute,from,text}));
    for(const book of inv.kit.items){
      if(book.kind!=='book'||!book.lastRead)continue;
      const {day,minute,zone}=book.lastRead;
      entries.push({day,minute:minute??0,from:'Dernière consultation',
        text:book.ref+' · Lu '+(zone==='plant'?'à l’usine':'dans la rue')+'. Position actuelle inconnue.'});
    }
    for(const entry of s.wallet.entries){
      if(['purchase','refund','parcel'].includes(entry.kind))
        entries.push({...entry,from:'Ticket',text:entry.label+' · '+euro(entry.amount)});
    }
    if(!entries.length)content.append(make('p','','Aucun message.'));
    for(const item of entries.sort((a,b)=>b.day-a.day||b.minute-a.minute)){
      content.append(make('div','hh-bubble',make('b','',item.from),make('small','',date(item)),item.text));
    }
  }
  function missions(){
    page('Missions');
    if(s.canal)content.append(button('Examiner les copies du 004',()=>exit('evidence'),'hh-reply'));
    const work=workGoal(s,inv);
    const list=s.canal?[['work',work]]:supplyMission(s)?[['jo',work]]:[['work',work],['jo',errandGoal(s,inv,'jo')],['bernard',errandGoal(s,inv,'bernard')]].filter(([,goal])=>goal);
    const selected=!s.canal&&supplyMission(s)?'jo':list.some(([id])=>s.pinned===id)?s.pinned:'work';
    for(const [id,[title,detail]] of list){
      const row=make('div','hh-bubble',make('b','',title),make('p','',detail));
      const b=button(id===selected?'Suivie':'Épingler',()=>{s.pinned=id;save();missions();});
      b.setAttribute('aria-pressed',String(id===selected));
      row.append(b);
      content.append(row);
    }
    if(s.contract&&(s.shift==='closed'||s.minute>=1020))
      content.append(make('p','hh-bubble',make('b','','Demain · 7 h'),tomorrow(s)));
    const notes=make('textarea');
    notes.setAttribute('aria-label','Notes de mission');
    notes.placeholder='Mes observations';
    notes.maxLength=800;
    notes.value=s.notes?.[selected]||'';
    notes.oninput=()=>{(s.notes??={})[selected]=notes.value;save();};
    notes.onkeydown=e=>{if(e.key!=='Escape')e.stopPropagation();};
    content.append(make('label','hh-notes','Carnet · '+list.find(([id])=>id===selected)[1][0],notes));
  }
  home();
  return {back,destroy,close:()=>exit()};
}

function tomorrow(s){
  if(readyForFinale(s))return 'Sylvie veut te voir à l’accueil. Bernard a de la visite.';
  if(s.training&&s.safety?.complete&&shiftsWorked(s)>=2&&!s.training.verified)return 'Jo prépare un exercice sur B. Ouvre le carnet 004 avec J et suis G dans l’atelier.';
  if(s.mode!=='free'&&s.safety?.complete&&shiftsWorked(s)===2)return 'Sylvie a mis le deuxième registre de Bernard sous clé.';
  if(s.mode!=='free'&&s.safety?.complete&&shiftsWorked(s)===1)return 'Sur le double de ta fiche de paie, Bernard a ajouté un zéro. Garde-la.';
  if(!s.contract)return 'L’offre tient toujours. Passe à l’accueil.';
  if(!s.facts.dressed)return 'Après le pointage, passe au vestiaire.';
  if(s.line.pickup)return 'Reprends l’enlèvement en cours au poste B.';
  if(s.line.output.length)return 'Lot prêt en sortie. Appelle Sylvie pour le camion.';
  if(s.line.units)return 'Une petite sur B. Il en manque une pour la paire.';
  if(!s.line.incident)return 'Retrouve Jo au poste A.';
  return 'Pointe à 7 h. La livraison t’attend au quai d’entrée.';
}
function line(parent,label,value,cls=''){
  parent.append(make('div','hh-line '+cls,make('span','',label),make('strong','',value)));
}
function payLines(host,s){
  const {base,bonus,total,count}=paySummary(s);
  host.append(make('b','hh-caption','Bulletin · Jour '+s.day));
  line(host,'Fixe',euro(base));
  line(host,'Petites expédiées · '+count+' × '+euro(premium),euro(bonus));
  line(host,'Paie acquise',euro(total),'hh-total');
}

export function openRecap(host,{s,inv,options,done,sound}){
  const el=mount(host,'hh-modal hh-night',options);
  const totals=summary(s);
  const heading=make('div','hh-recap-title',
    make('div','',make('b','hh-caption','0 bis · Les Ateliers'),make('strong','','Soir du jour '+s.day)));
  const sheet=make('div','hh-receipt');
  const sections=[];
  function section(){
    const part=make('div','hh-group');
    sheet.append(part);
    sections.push(part);
    return part;
  }
  if(s.contract)payLines(section(),s);
  const flux=section();
  const credits=[['Salaire encaissé',totals.wage],['Pourboire de Bernard',totals.bonus],
    ['Recyc’Thune',totals.recycle],['Achats et retours',-totals.purchases]];
  for(const [label,n] of credits)if(n)line(flux,label,cashText(n));
  if(!flux.childElementCount)flux.append('Aucun revenu ni achat personnel aujourd’hui.');
  const personal=section();
  for(const [label,n] of [['En poche',totals.cash],['En banque',totals.bank],['Total',totals.cash+totals.bank]]){
    line(personal,label,euro(n),label==='Total'?'hh-total':'');
  }
  const open=paySummary(s).due;
  const left=s.recycler.coins+s.recycler.pending;
  const jo=totals.due||totals.advance||totals.returned||totals.gift||totals.parcel;
  if(jo||open||left){
    const separate=section();
    separate.append(make('b','hh-caption','À part'));
    if(open)line(separate,'Enveloppes à l’accueil',euro(open));
    if(left)line(separate,'À retirer chez Recyc’Thune',euro(left));
    if(jo){
      for(const [label,n] of [['Avance reçue de Jo',totals.advance],['Relais réglé',totals.parcel],
        ['Rendu à Jo',totals.returned],['Offert par Jo',totals.gift]]){
        if(n)line(separate,label,euro(n));
      }
      line(separate,'À rendre à Jo',euro(totals.due));
    }
  }
  const day=section();
  const {units,shipped,diagnosis}=s.today;
  line(day,'Petites palettes produites',String(units));
  line(day,'Grandes palettes expédiées',String(shipped));
  line(day,'0 bis',protectedBed(s)?'Lit protégé':'Lit sous la fuite');
  if(s.training&&s.day>=3&&!s.canal&&!s.training.ticket){
    line(day,'Exercice 106 · B',s.training.verified?'Essai réalisé':'À terminer');
    line(day,'VAT simulé · B',s.training.vat?.after?'Contrôle tracé':'Non évalué');
    line(day,'Repérage · B',s.training.wireOnSheet&&s.training.wireInCabinet?'Schéma et armoire':'Non évalué');
  }
  if(diagnosis){
    line(day,'Dépannage',diagnosis.score+' / 100');
    if(diagnosis.note)day.append(make('p','hh-memory',diagnosis.note));
  }
  if(hasBadge(s))day.append(make('span','hh-stamp','004 · Visiteur'));
  if(inv.available('receipt'))day.append(make('span','hh-stamp','Ticket Dédé'));
  const all=s.wallet.entries.filter(e=>e.day===s.day);
  if(all.length){
    const history=make('details','',make('summary','','Opérations du jour · '+all.length));
    for(const entry of all){
      const sign=['purchase','parcel','return','deposit'].includes(entry.kind)?-1:1;
      const amount=entry.kind==='gift'?'Dette −'+euro(entry.amount):cashText(entry.amount*sign);
      line(history,hour(entry.minute)+' · '+entry.label,amount);
    }
    day.append(history);
  }
  const note=s.recycler.count>=3&&totals.recycle>0?'Tu as gagné plus au recyclage que Bernard n’a investi dans le magasin.':
    s.facts.closet?'Inventaire réalisé. Durée estimée, quatre secondes.':'';
  if(note)day.append(make('p','hh-memory',note));
  day.append(make('p','hh-tomorrow',make('b','','Demain · '),tomorrow(s)));
  const controls=make('div','hh-controls',
    button('Retour au menu',()=>exit('menu')),button(readyForFinale(s)?'Dernier matin':'Jour suivant',()=>exit('morning'),'hh-next'));
  const skip=button('Tout afficher',show);
  heading.append(skip);
  const panel=make('section','hh-pad',heading,sheet,controls);
  el.append(panel);
  const jobs=[];
  let closed=false;
  function show(){
    for(const id of jobs)clearTimeout(id);
    for(const part of sections)part.hidden=false;
    skip.hidden=true;
  }
  function destroy(){
    closed=true;
    show();
    el.remove();
  }
  function exit(choice){
    if(closed)return;
    destroy();
    done(choice);
  }
  if(options.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches)show();
  else sections.forEach((part,i)=>{
    part.hidden=true;
    jobs.push(setTimeout(()=>{
      part.hidden=false;
      if(!document.hidden)sound?.(i===1?'coin':'paper');
      if(i===sections.length-1)skip.hidden=true;
    },i*270));
  });
  return {back:show,destroy};
}
