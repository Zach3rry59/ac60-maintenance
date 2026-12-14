import {lineMenu} from './hs-process-menu.js';
import {marque,career} from './ac60-career.js';
import {options,settingsKey,loadGame,newGame,newFreeGame,equipment,workGoal} from './hs-state.js';

export function sheet(host,title,text='',choices=[]){
  const card=document.createElement('section');card.className='les-card';
  const add=(tag,txt)=>{const el=document.createElement(tag);el.textContent=txt;card.append(el);return el;};
  add('small','LES ATELIERS     /     0 BIS');add('h2',title);
  if(text)add('p',text);
  for(const [label,action,id] of choices){
    const button=add('button',label);button.onclick=action;if(id)button.dataset.choice=id;
  }
  host.replaceChildren(card);return card;
}

export function preferences(host,opt,back,changed=()=>{}){
  const card=sheet(host,'Options','ZQSD ou WASD pour marcher, Maj pour courir. Tab alterne entre la vue libre et le curseur. Vise et utilise la touche choisie. G suit l’objectif, V choisit un lieu. O ouvre la trousse ou le carton tenu. Le clic gauche teste le VAT en main. Clic droit pour ranger, X pour poser, Maj + X pour une palette.');
  const add=(key,label,type,list)=>{
    const row=document.createElement('label'),field=document.createElement(list?'select':'input');
    row.append(label,field);card.append(row);
    if(list)for(const [v,t] of list)field.add(new Option(t,v));
    else field.type=type;
    if(type==='range')Object.assign(field,{min:key==='sensitivity'?.25:0,max:key==='sensitivity'?2:1,step:.05});
    if(type==='checkbox')field.checked=opt[key];else field.value=opt[key];
    field.oninput=()=>{
      opt[key]=type==='range'?+field.value:type==='checkbox'?field.checked:field.value;
      changed();
      try{localStorage.setItem(settingsKey,JSON.stringify(opt));}catch{card.querySelector('small').textContent='Réglages temporaires · stockage indisponible';}
    };
  };
  add('voice','Voix','range');add('ambient','Ambiance','range');add('sensitivity','Sensibilité','range');
  add('quality','Rendu','',[['auto','Automatique'],['low','Économique'],['medium','Standard'],['high','Détaillé']]);
  add('subtitles','Sous-titres','checkbox');add('large','Texte agrandi','checkbox');add('reduced','Mouvements réduits','checkbox');
  add('phone','Téléphone','',[['KeyT','T'],['KeyP','P'],['KeyY','Y']]);
  add('inventory','Inventaire','',[['KeyI','I'],['KeyB','B']]);
  add('interact','Interagir','',[['KeyE','E'],['KeyR','R']]);
  const b=document.createElement('button');b.textContent='Retour';b.onclick=back;card.append(b);
}

export function title(host,training,directFree=false){
  const opt=options(),previous=loadGame(),legacy=career('formation');
  host.innerHTML='<article class="les title"><canvas></canvas><div class="les-tint"></div><div class="les-front"><h1>'+marque()+'</h1><p>À DEUX PAS DE CHEZ VOUS</p><nav></nav><aside></aside></div><div class="les-layer" hidden></div></article>';
  const root=host.firstElementChild,nav=root.querySelector('nav'),layer=root.querySelector('.les-layer');
  let stopped=false,animation=null,busy=false;
  const abort=new AbortController();
  const close=()=>{layer.hidden=true;layer.replaceChildren();};
  const dispose=()=>{stopped=true;abort.abort();animation?.();};
  function button(target,text,fn,attr){
    const b=document.createElement('button');b.textContent=text;b.onclick=fn;
    b.setAttribute('data-'+attr,'');target.append(b);return b;
  }
  async function launch(state){
    if(busy)return;busy=true;
    layer.hidden=false;sheet(layer,state.zone==='plant'?'Ouverture de l’atelier…':'Ouverture de la rue…');
    try{
      const {play}=await import('./hs-game.js');
      if(stopped)return;
      dispose();play(host,state,opt,()=>{
        if(new URLSearchParams(location.search).get('parcours')==='canal')history.replaceState(null,'',location.pathname);
        title(host,training);
      });
    }catch(error){
      console.error(error);busy=false;
      if(!root.isConnected)host.replaceChildren(root);
      sheet(layer,'Le quartier n’a pas pu ouvrir.',error.message,[['Retour au menu',()=>{dispose();title(host,training);}]]);
    }
  }
  if(previous){
    const b=button(nav,'Reprendre',()=>launch(previous),'resume-career');
    const info=document.createElement('small');b.append(info);
    const copy=structuredClone(previous);
    info.textContent='Jour '+copy.day+' · '+(copy.canal?'Le Canal':copy.zone==='plant'?'Usine':'Rue')+' · '+(copy.scene==='recap'?'Bilan':workGoal(copy,equipment(copy))[0]);
  }
  button(nav,'Nouvelle partie',()=>{
    if(!previous)return launch(newGame());
    layer.hidden=false;
    sheet(layer,'Repartir du carton ?','Ta carrière du jour '+previous.day+' sera remplacée. Tes quarts libres resteront disponibles.',[
      ['Garder ma carrière',close,'cancel'],['Remplacer la carrière',()=>launch(newGame()),'replace']]);
  },'new-career');
  function exercise(id){if(busy)return;dispose();training(id);}
  function calls(){
    sheet(layer,'Elle ne repart plus','Jo · « Le pupitre A est noir. Je l’ai regardé très fort. Rien. » Chaque numéro permet de rejouer le même appel.',[
      ['Surprends-moi',()=>launch(newFreeGame({call:'random'})),'call-random'],
      ...[1,2,3,4].map(n=>[n===4?'Appel avancé · deux incidents':'Appel '+n,()=>launch(newFreeGame({call:n})),'call-'+n]),
      ['Retour',chooseBench,'back']]);
  }
  function chooseBench(){
    layer.hidden=false;
    sheet(layer,'Jeu libre','Les mêmes machines et les mêmes gestes que dans l’histoire. Ici, pas d’horloge de service.',[
      ['Elle ne repart plus',calls,'calls'],
      ['Dépanner le raccord A',()=>launch(newFreeGame(true)),'fault-a'],
      ['Explorer la ligne en état de marche',()=>launch(newFreeGame()),'line-ready'],
      ['Retour',close,'back']]);
  }
  function openFree(){
    const saved=loadGame('free');
    if(!saved)return chooseBench();
    layer.hidden=false;
    sheet(layer,'Jeu libre','Les deux postes et la trousse sont à toi. Ta carrière reste enregistrée séparément.',[
      ['Reprendre en libre',()=>launch(saved),'resume-free'],
      ['Recommencer le jeu libre',()=>sheet(layer,'Réinitialiser l’atelier libre ?','Seule ta partie libre sera remplacée.',[
        ['Annuler',openFree,'cancel'],['Choisir un nouveau départ',chooseBench,'replace-free']]),'new-free'],
      ['Retour',close,'back']]);
  }
  button(nav,'Jeu libre',openFree,'play-free');
  const showCanal=id=>lineMenu(layer,sheet,launch,close,id);
  button(nav,'Monde 2 · Les usines',()=>showCanal(),'play-canal');
  button(nav,'Options',()=>{layer.hidden=false;preferences(layer,opt,close);},'settings');
  const foot=root.querySelector('aside');
  button(foot,'Entraînements',()=>exercise('entrainements'),'free');
  button(foot,'Quart personnalisé',()=>exercise('factory'),'fps-factory');
  button(foot,'Mission bonus',()=>exercise('play'),'fps-play');
  button(foot,'Registre des postes',()=>window.open(new URL('../registre-postes.html',import.meta.url),'_blank','noopener'),'register');
  if(legacy.summary){const small=document.createElement('small');small.className='v2-resume';small.textContent=legacy.summary;foot.append(small);}
  window.addEventListener('keydown',e=>{
    if(e.code==='Escape'&&!busy)close();
    if(e.code==='Enter'&&layer.hidden&&e.target===document.body)nav.firstElementChild.click();
  },{signal:abort.signal});
  root.oncontextmenu=e=>{e.preventDefault();if(!busy)close();};
  if(new URLSearchParams(location.search).get('parcours')==='canal'){
    const route=new URL(location.href),id=route.searchParams.get('usine');
    showCanal(id);
    if(busy)return;
  }
  if(directFree)return launch(loadGame('free')||newFreeGame());
  import('./hs-scene.js').then(({cover})=>{
    if(!stopped&&!busy)animation=cover(root.querySelector('canvas'),opt);
  }).catch(console.warn);
}
