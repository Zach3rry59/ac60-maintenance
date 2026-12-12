import {factoryKey,readJson,shiftSummary} from './ac60-shift.js';

export const chapters=[
  {id:'initiation',name:'Première palette',detail:'Tutoriel avec Jo'},
  {id:'voisine',name:'C’est celle d’à côté',detail:'Diagnostic • 2 machines'},
  {id:'km3',name:'Ça ne monte plus',detail:'Levage • 1 machine'},
  {id:'distribution',name:'Le coup de la panne',detail:'Entraînement • Q2'}
];

export function career(profile){
  const prefix=factoryKey(profile)+':',key=prefix+'initiation';
  const save=value=>{try{localStorage.setItem(key,JSON.stringify({...value,savedAt:Date.now()}));return true;}catch{return false;}};
  const saves=new Map(chapters.map(({id})=>[id,readJson(prefix+id,null)]));
  const intro=saves.get('initiation')||{};
  function result(id){
    if(id==='initiation'){
      if(intro.shift?.lesson)return intro.shift.finished&&intro.shift.closed>=1?'done':'active';
      return intro.snapshot?'active':'';
    }
    const shift=saves.get(id)?.shift;
    return !shift?'':!shift.finished?'active':shift.closed>=shift.goal?'done':'';
  }
  const done=chapters.map(c=>result(c.id)==='done');
  // A chapter entered through a direct link is resumable even before the tutorial.
  let pending=-1,last=-1;
  for(const [index,{id}] of chapters.entries()){
    if(result(id)!=='active')continue;
    const time=Number(saves.get(id)?.savedAt)||0;
    if(time>last){pending=index;last=time;}
  }
  const current=pending>=0?pending:done.slice(0,3).indexOf(false);
  return {summary:shiftSummary(readJson(factoryKey(profile),null)),save,intro,result,done,index:current===-1?0:current};
}

// Hand-drawn sign lettering on a common 60 by 80 grid.
const glyphs={
 H:'M0 0H19V29H39V0H58V80H39V47H19V80H0Z',
 O:'M10 0H48L58 10V70L48 80H10L0 70V10ZM20 17V63H38V17Z',
 R:'M0 0H48L57 9V41L46 50L60 80H38L26 52H20V80H0ZM20 16V35H37V16Z',
 S:'M10 0H57V17H20V30L49 34L58 43V70L48 80H0V62H38V50L9 46L0 37V10Z',
 E:'M0 0H54V17H20V31H49V47H20V63H54V80H0Z',
 V:'M0 0H21L32 57L42 0H63L45 80H18Z',
 I:'M0 0H21V80H0Z',
 C:'M10 0H56V18H20V62H56V80H10L0 70V10Z'
};
function word(text,fill,transform){
  let x=0;
  const paths=Array.from(text,char=>{
    const p='<path transform="translate('+x+')" d="'+glyphs[char]+'"/>';
    x+=char==='I'?27:char==='V'?68:64;
    return p;
  }).join('');
  return `<g transform="${transform}" fill-rule="evenodd">
    <g fill="#102032" stroke="#102032" stroke-width="10" stroke-linejoin="round" transform="translate(0 6)">${paths}</g>
    <g fill="${fill}" stroke="#102032" stroke-width="6" paint-order="stroke fill">${paths}</g></g>`;
}
export function marque(){
  return `<svg class="hs-logo" viewBox="-12 -9 462 213" role="img" aria-label="Hors service">
    <g transform="translate(36 2) skewX(-10)">
      ${word('HORS','#fff5d8','scale(1.46 1.16)')}
      ${word('SERVICE','#ffb720','translate(0 94) scale(1.04 1.13)')}
      <path d="M398 2L365 48H388L373 92L429 33H402L425 2Z" fill="#ffb720" stroke="#102032" stroke-width="7" stroke-linejoin="round"/>
    </g></svg>`;
}

export function paintTitle(screen,book,{play,classic,custom}){
  screen.innerHTML=`<div class="hs-front">
    <h1>${marque()}</h1>
    <div class="hs-chapter"><button data-prev aria-label="Mission précédente">‹</button>
    <div aria-live="polite"><small></small><strong></strong></div>
    <button data-next aria-label="Mission suivante">›</button></div>
    <button class="hs-play" data-play><svg width="26" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M5 2L22 12L5 22Z"/></svg><span></span></button>
    <div class="hs-modes"><button data-fps-factory>Quart personnalisé</button>
    <button data-fps-play title="La palette refuse d’entrer" aria-label="La palette refuse d’entrer">Mission bonus</button></div>
    </div><a class="hs-studio" style="pointer-events:auto;color:inherit" href="./">← MENU PRINCIPAL</a>`;
  const q=s=>screen.querySelector(s);
  if(book.summary){
    const summary=document.createElement('span');summary.className='v2-resume';
    summary.textContent=book.summary;q('.hs-front').append(summary);
  }
  let index=book.index;
  function show(n){
    index=(n+chapters.length)%chapters.length;
    const c=chapters[index],state=book.result(c.id);
    q('small').textContent=(c.id==='distribution'?'TP':'0'+(index+1))+'   /   '+c.detail;
    q('strong').textContent=c.name+(state==='done'?'  ✓':'');
    q('[data-play] span').textContent=state==='done'?'Rejouer':state==='active'?'Continuer':index?'Jouer':'Jouer le tutoriel';
    q('[data-play]').onclick=()=>index?location.assign('?parcours='+c.id+(c.id==='distribution'?'&guide=1':'')):play();
  }
  show(new URLSearchParams(location.search).get('parcours')==='initiation'?0:book.index);
  q('[data-prev]').onclick=()=>show(index-1);
  q('[data-next]').onclick=()=>show(index+1);
  q('[data-fps-play]').onclick=classic;
  q('[data-fps-factory]').onclick=custom;
}
