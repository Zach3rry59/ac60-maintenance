const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
export const opening=-7,impact=-.34,period=1.374;
const lines=[
  [10.78,13.43,'Allez. Celle-là, elle tient.'],
  [13.88,15.7,'Hé ! Reviens !']
];

// Use the game clock for the sound, the facial animation and the subtitles.
// No timers survive a skip or continue behind the pause menu.
export function filmTitles(root,s,opt,speak,start){
  const film=document.createElement('div');
  film.className='les-intro';
  film.innerHTML='<header><small></small>Les Ateliers</header><p aria-live="polite"><b>JO</b> <span></span></p>';
  const title=film.firstElementChild,caption=film.lastElementChild;
  const pad=x=>String(Math.floor(x)).padStart(2,'0');
  title.firstElementChild.textContent=pad(s.minute/60)+' H '+pad(s.minute%60)+'   /   LIGNE 4';
  root.append(film);
  function update(last,t){
    const arrived=ease((t-opening)/.46),hit=ease((t-impact-.09)/.25);
    const black=opt.reduced?0:Math.max(1-arrived,hit*(1-ease((t-.7)/.24)));
    const bars=opt.reduced?0:1-ease((t-4.4)/1.85)+ease((t-9.78)/1.62)-ease((t-14.05)/1.62);
    film.style.setProperty('--bars',(bars*11.4).toFixed(2)+'%');
    film.style.setProperty('--black',String(black));
    title.hidden=t>=-2.8;
    if(!title.hidden){
      title.style.opacity=String(ease((t-opening-.39)/.65)*(1-ease((t+3.65)/.85)));
      title.style.transform='translateY('+((1-ease((t-opening)/2))*18)+'px)';
    }
    const line=lines.find(([a,b])=>t>=a&&t<b);
    if(line&&last<line[0]){
      caption.lastElementChild.textContent=line[2];
      speak('jo',line[2]);
    }
    caption.hidden=!opt.subtitles||!line;
    if(!caption.hidden)caption.style.opacity=String(ease((t-line[0])/.12)*ease((line[1]-t)/.23));
  }
  update(start,start);
  return {update,remove:()=>film.remove()};
}
