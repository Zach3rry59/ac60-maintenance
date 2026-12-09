export const tabletApps=[
  ['ordre','Ordre de travail','panels'],['carnet','Carnet','book'],['gmao','GMAO','circuit'],
  ['ressources','Ressources','cube'],['reglages','Réglages','sliders']
];
export function tabletShell(){
  const shell=document.createElement('section');shell.className='fps-tablet';
  shell.innerHTML='<div class="fps-tablet-screen"><div class="fps-tablet-top"><span>Atelier TSMI</span><span class="fps-tablet-status"></span></div><div class="fps-tablet-home"><div class="fps-tablet-banner"><span></span><strong>Multitec AC60</strong></div><nav aria-label="Applications de la tablette" class="fps-tablet-apps"></nav></div><div class="fps-tablet-app"><header><button type="button" class="fps-tablet-back" aria-label="Revenir à l’accueil de la tablette">‹ Accueil</button><h3></h3></header><div class="fps-tablet-page"></div></div></div><button type="button" class="fps-tablet-home-key" aria-label="Accueil de la tablette"></button>';
  return shell;
}
