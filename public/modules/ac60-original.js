import {AC60DiagnosticModel} from './ac60-electrical.js';

export const dossier='https://jeu-ac60.atelier-tsmi.pages.dev/assets/multitec/SCAC6000001G.pdf';
let documentPromise,lastSheet;
async function original(){
  if(!documentPromise){
    documentPromise=(async()=>{
      const pdf=await import(new URL('../vendor/pdf.mjs',import.meta.url));
      pdf.GlobalWorkerOptions.workerSrc=new URL('../vendor/pdf.worker.min.mjs',import.meta.url).href;
      return pdf.getDocument({url:dossier,standardFontDataUrl:new URL('../vendor/standard_fonts/',import.meta.url).href,
        isEvalSupported:false,useSystemFonts:true}).promise;
    })().catch(error=>{documentPromise=null;throw error;});
  }
  return documentPromise;
}
export function showOriginal(host,page,{pins=AC60DiagnosticModel.points,onPin,tool=()=>'',selection=()=>({}),command,readState}={}){
  host.innerHTML='<div class="original-tools"><button data-zoom type="button">Agrandir ×2</button><output role="status">Chargement du folio…</output></div><div class="original-scroll"><div class="original-page"><canvas aria-label="Folio constructeur"></canvas><div class="original-pins"></div></div></div>';
  const sheet=host.querySelector('.original-page'),canvas=sheet.querySelector('canvas'),status=host.querySelector('output');
  const layer=sheet.querySelector('.original-pins'),zoom=host.querySelector('[data-zoom]');
  let closed=false,task;
  zoom.onclick=()=>{const big=sheet.classList.toggle('zoom');zoom.textContent=big?'Vue entière':'Agrandir ×2';};
  function refresh(){
    layer.replaceChildren();
    if(tool()==='act'&&command){
      const controls={2:[['Q1','power',109,141]],4:[['S4','estop',277,97],['S6','estop-right',277,248],['S7','estop-left',277,338]],8:[['II · Pneu.','s8-air',261,273],['0 · Élec.','s8-electric',334,246],['I · Hydrau.','s8-hydraulic',412,273]]};
      let selector;
      if(page===8){
        selector=document.createElement('div');selector.className='original-selector';selector.setAttribute('role','group');selector.ariaLabel='S8 · motorisation';
        layer.append(selector);
      }
      for(const [name,action,x,y] of controls[page]||[]){
        const b=document.createElement('button');b.type='button';b.className='original-command';b.textContent=name;
        if(action.startsWith('s8-'))b.setAttribute('aria-pressed',String(readState?.().driveSelector===action.slice(3)));
        b.title='Manœuvrer '+name;b.style.left=x/12+'%';b.style.top=y/8.49+'%';b.onclick=()=>{command(action);refresh();};(selector||layer).append(b);
      }
    }
    for(const pin of pins.filter(p=>p.page===page)){
      const color=selection().red===pin.id?'red':selection().black===pin.id?'black':'';
      if(!['red','black','potential'].includes(tool())&&!color)continue;
      const button=document.createElement('button');button.type='button';button.className='original-pin '+color;
      if(tool()==='potential'&&readState){const v=AC60DiagnosticModel.potential(readState(),pin.id);button.classList.add(v===null?'floating':Math.abs(v)>1?'energized':'low');button.textContent='';button.title=pin.label+' · '+(v===null?'flottant':v+' V');}else button.title=pin.label;button.setAttribute('aria-label',pin.label);button.style.left=pin.x/12+'%';button.style.top=pin.y/8.49+'%';
      button.onclick=()=>{onPin?.(pin);refresh();};layer.append(button);
    }
  }
  (async()=>{
    try{
      const doc=await original();if(closed)return;
      if(lastSheet?.page===page){
        canvas.width=lastSheet.image.width;canvas.height=lastSheet.image.height;
        canvas.getContext('2d').drawImage(lastSheet.image,0,0);
      }else{
      const pdfPage=await doc.getPage(page);if(closed)return;
      const view=pdfPage.getViewport({scale:2200/pdfPage.getViewport({scale:1}).width});
      canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);
      task=pdfPage.render({canvas,canvasContext:canvas.getContext('2d'),viewport:view});
      await task.promise;if(closed)return;
      const image=document.createElement('canvas');image.width=canvas.width;image.height=canvas.height;
      image.getContext('2d').drawImage(canvas,0,0);lastSheet={page,image};
      }
      refresh();status.textContent=page+' / '+doc.numPages;canvas.dataset.ready='true';
    }catch{if(!closed){status.textContent='Chargement interrompu. ';const link=document.createElement('a');link.href=dossier+'#page='+page;link.target='_blank';link.rel='noopener';link.textContent='Ouvrir le PDF';status.append(link);}}
  })();
  const close=()=>{closed=true;task?.cancel();};close.refreshProbes=refresh;return close;
}
