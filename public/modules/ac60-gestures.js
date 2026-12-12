// Pointer capture isolates the gesture from the camera. Commit only on release.
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export function grip(node,{move,finish,cancel=()=>{}}){
  let start=null,suppress=false;
  node.style.touchAction='none';
  function reset(){
    if(!start)return;
    const id=start.id;start=null;delete node.dataset.gripped;
    if(node.hasPointerCapture(id))node.releasePointerCapture(id);
  }
  node.cancelGrip=()=>{if(start){suppress=true;reset();cancel();}};
  node.addEventListener('pointerdown',e=>{
    if(e.button!==0||start)return;
    e.stopPropagation();
    suppress=false;start={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    node.dataset.gripped='';node.setPointerCapture(e.pointerId);
  });
  node.addEventListener('pointermove',e=>{
    if(start?.id!==e.pointerId)return;
    const x=e.clientX-start.x,y=e.clientY-start.y;
    if(!start.moved&&Math.hypot(x,y)<5)return;
    start.moved=true;move(x,y,e);
  });
  node.addEventListener('pointerup',e=>{
    if(start?.id!==e.pointerId||e.button!==0)return;
    const moved=start.moved;reset();
    suppress=moved;if(moved)finish(e);
  });
  node.addEventListener('pointercancel',node.cancelGrip);
  node.addEventListener('lostpointercapture',node.cancelGrip);
  node.addEventListener('click',e=>{
    if(suppress&&e.detail>0){e.stopImmediatePropagation();e.preventDefault();}
  },true);
}
export function rotary(node,{start,min,max,preview,commit}){
  let value=start;
  const show=n=>{value=clamp(n,min,max);node.style.setProperty('--notch',value+'deg');preview?.(value);};
  node.style.setProperty('--notch',start+'deg');
  grip(node,{move(dx,dy,e){
    const r=node.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    if(Math.hypot(x,y)<9)return;
    // The top half of the dial is a physical stop, not a wraparound.
    show(Math.atan2(x,-y)*180/Math.PI);
  },cancel:()=>show(start),finish:()=>commit(value)});
  node.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    commit(clamp(start+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)*(max-min)/(min<0&&max>0?2:1),min,max));
  };
}
export function cancelGrip(root){
  const node=root.querySelector('[data-gripped]');
  if(!node)return false;
  node.cancelGrip();return true;
}
const el=(tag,cls,label='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=label;return n;};
export const downstreamBar=state=>state.residualAir?6:0;
export function gestureKind(m,key,action){
  if(key==='prover'||key==='vat')return 'tester';
  if(key==='q1'||key==='valve'){
    if(action==='lock-electric'||action==='lock-air')return 'lock';
    if(action==='unlock'||action==='air-return')return 'key';
    return 'rotate';
  }
  return '';
}
export function mountGesture(host,job,{machine,aim,commit,save,click,feedback}){
  const {kind,key}=job,rotation=kind==='rotate',tester=kind==='tester';
  const base=el('div','ac-gesture'),point=el('div','ac-grip-point');
  base.dataset.engage=kind;
  const hint=el('output','ac-manoeuvre');
  base.append(point,hint);host.append(base);
  const title=key==='q1'?'Q1':key==='valve'?'0V11':key==='vat'?'Point de travail':'Unité de contrôle';
  let keys=[],next,closed=false,frame=0,spacing=34,finishTimer=0;
  const alignContacts=[];
  const add=(cls,label,run,text='')=>{
    const b=el('button',cls,text);b.ariaLabel=b.title=label;b.onclick=run;b.type='button';point.append(b);return b;
  };
  function align(){
    if(closed)return;
    const p=aim(),w=base.clientWidth,h=base.clientHeight;
    if(p){
      point.style.left=clamp(p.x,110,w-110)+'px';point.style.top=clamp(p.y,124,h-187)+'px';
      if(p.spacing&&p.spacing!==spacing){
        spacing=p.spacing;alignContacts.forEach(update=>update());
      }
    }
    frame=requestAnimationFrame(align);
  }
  function done(){if(!closed){click(kind);commit();}}
  if(rotation){
    const start=job.start,end=90-start;
    const knob=add('ac-rotor','Tourner '+title,e=>{if(!e.detail||e.target.tagName==='B'&&e.target.textContent===(end?'I':'0'))done();});
    knob.dataset.rotate=key;
    knob.innerHTML='<i></i><b>0</b><b>I</b>';
    if(key==='valve')knob.classList.add('valve');
    knob.style.setProperty('--notch',job.angle+'deg');
    const tip=()=>{hint.textContent=title+'  ·  Tourne vers '+(end?'I ↻':'0 ↶')+(matchMedia('(pointer:coarse)').matches?' · ou touche le repère':'   ·   E pour atteindre le cran');};
    tip();
    rotary(knob,{start:job.angle,min:0,max:90,
      preview:v=>{job.angle=v;},commit:v=>{
        if(Math.abs(v-end)<26)done();
        else{hint.textContent='Cran non atteint · '+title+' reste sur '+(start?'I':'0');save();}
      }});
    next=done;
  }else{
    const n=tester?2:1;
    const label=kind==='lock'?'Cadenas '+job.lock:kind==='key'?'Clé '+job.lock:'VAT';
    const led=el('div','ac-test-led',tester?(key==='prover'?'TEST':'VAT'):'');
    if(tester)point.append(led);
    const update=()=>{
      hint.textContent=tester?'Pose les deux pointes du VAT sur les contacts · '+title:
        label+' · '+(kind==='key'?'Engage la clé dans la serrure':'Aligne l’anse sur l’œillet')+' · '+title;
      if(tester)led.dataset.lit=String(job.pins.length===2);
    };
    for(let i=0;i<n;i++){
      const sign=n===1?0:i?1:-1;
      const apply=()=>{
        if(job.pins.includes(i)||closed)return;
        job.pins.push(i);click('contact');update();seat();save();
        if(job.pins.length===n){
          if(tester){
            led.textContent=key==='prover'?'TEST • 2/2':'VAT • 2/2';
            finishTimer=setTimeout(done,280);
          }else done();
        }
      };
      const target=add('ac-receiver','Contact '+(i+1),apply);
      target.dataset.socket=i;target.style.left=sign*spacing+'px';
      const part=add('ac-grip-part '+kind,label+(tester?' '+(i+1):''),apply,tester?'':job.lock);
      part.dataset.engagePart=i;part.style.left=(sign||1)*82+'px';
      function seat(){
        part.classList.toggle('seated',job.pins.includes(i));
        part.style.translate=job.pins.includes(i)?((sign*spacing-(sign||1)*82)+'px -95px'):'';
        target.dataset.seated=String(job.pins.includes(i));
      }
      grip(part,{move(x,y){part.style.translate=x+'px '+y+'px';},cancel:seat,finish(e){
        const r=target.getBoundingClientRect();
        if(Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)<34)apply();
        else{seat();feedback('Vise le contact cerclé sur '+title+'.');}
      }});
      alignContacts.push(()=>{
        target.style.left=sign*spacing+'px';
        if(job.pins.includes(i))seat();
      });
      seat();keys.push(apply);
    }
    update();if(job.pins.length===n)finishTimer=setTimeout(done,280);next=()=>keys.find((_,i)=>!job.pins.includes(i))?.();
  }
  const leave=el('button','ac-leave','↩');leave.dataset.do='back';leave.ariaLabel='Relâcher';base.append(leave);
  align();
  return {next:()=>next(),destroy(){closed=true;clearTimeout(finishTimer);cancelAnimationFrame(frame);base.remove();}};
}
