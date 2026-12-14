// npm run build puis node scripts/check-process-catalog.mjs
// Un incident isolé par ligne de la matrice. Contrôle du moteur livré dans
// dist, distinct des parcours navigateur et des essais de défauts simultanés.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {newCanal} from '../dist/modules/hs-process-menu.js';
import {enterSite} from '../dist/modules/hs-canal.js';
import {enterLine} from '../dist/modules/hs-process-hall.js';
import {recipes} from '../dist/modules/hs-process-catalog.js';
import {faultsFor,faultSites,pins,repairs} from '../dist/modules/hs-process-devices.js';
import {command,testVat,reading,observe,startIncident,intervene,status,tickFlow,secured} from '../dist/modules/hs-process-flow.js';
import {equipment,saveGame,loadGame} from '../dist/modules/hs-state.js';
import {placeTool} from '../dist/modules/hs-toolkit.js';
import {intervention} from '../dist/modules/hs-intervention.js';

// Seule la persistance du navigateur est remplacée, dans ce processus Node.
const memory=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  setItem:(key,value)=>memory.set(key,value),getItem:key=>memory.get(key)??null
}});
const noop=()=>{};
function production(recipe){
  const s=newCanal(),inv=equipment(s);
  assert.ok(enterSite(s,inv,recipe.site));
  assert.ok(enterLine(s,recipe.id));
  intervention({s,inv,sound:noop,speak:noop,save:noop,notify:noop,work:noop}).use('borrow004');
  assert.ok(s.safety.loan);
  return s;
}
function until(f,done){
  for(let n=0;n<160&&!done();n++)tickFlow(f,.5);
  assert.ok(done(),f.stations.map(p=>p.reason).join(' / '));
}
function station(s,i){
  const h=s.safety,f=s.line.flows[s.canal.production],p=f.stations[i],inv=equipment(s);
  return {s,f,h,p,inv,act:op=>command(f,i,op,s,inv),take:tool=>assert.ok(placeTool(h,tool,'main'),tool)};
}
function protect({s,f,h,p,act,take},i){
  act('stop');act('isolate');take('power');act('lock');act('secure');
  assert.ok(secured(f,i,h)&&p.safe);
  take('tester');testVat(f,i,h);
  assert.equal(p.vat,1);
  const k=p.devices.findIndex(d=>d.spec.family!=='cylinder');
  const device=p.devices[k],[a,b]=pins(device);
  observe(f,i,k,h,reading(f,i,k,a.id,b.id,h));
  assert.equal(p.vat,2);
  testVat(f,i,h);
  assert.equal(p.vat,3);
  memory.clear();
  assert.ok(saveGame(s));
  const restored=station(loadGame('canal'),i);
  assert.ok(secured(restored.f,i,restored.h)&&restored.p.safe&&restored.p.vat===3);
  assert.deepEqual(restored.p,p);
  return {restored,pair:device.spec.ref+' · '+a.id+' / '+b.id};
}
function repair({f,h,p,take,inv},i,k,fault){
  const d=p.devices[k],list=pins(d),[a,b]=fault.site.map(w=>list.find(t=>t.expected===w)),gestures=[];
  function fix(op,pin){
    const action=repairs(d).find(r=>r.id===op);
    const tool=action?.tool??(op==='turn'?'driver':'pliers');
    const label=action?.label??{
      cut:'Réparer la liaison',turn:pin?.tight?'Desserrer':'Serrer',park:'Déposer',fit:'Raccorder'
    }[op];
    if(op==='replace'){
      const id=p.stock[k][0];
      const handle=()=>intervene(f,i,k,h,null,'spare',null,null,inv);
      handle();assert.equal(inv.at('main')?.id,id);
      handle();assert.equal(inv.object(id).place,'poste/'+f.id+'/'+i+'/'+k+'/plateau');
      gestures.push('Prendre '+id+' et poser sur le plateau');
    }
    take(tool);
    const n=f.repairs,wire=op==='fit'?pin.expected:pin?.wire;
    const message=intervene(f,i,k,h,tool,op,pin?.id,wire,inv);
    assert.equal(f.repairs,n+1,message);
    gestures.push(label+(pin?' '+wire+' sur '+pin.id:'')+(tool==='driver'?' (tournevis)':' (pince)'));
  }
  function reconnect(pin){
    fix('fit',pin);
    fix('turn',pins(d).find(t=>t.id===pin.id));
  }
  switch(fault.id){
    case 'cut':fix('cut',a);break;
    case 'loose':fix('turn',a);break;
    case 'parked':reconnect(a);break;
    case 'swap':
      for(const pin of [a,b]){fix('turn',pin);fix('park',pin);}
      for(const pin of [a,b])reconnect(pin);
      break;
    default:fix(fault.repair);
  }
  assert.ok(status(p).ok);
  return gestures.join(' → ');
}
function resume({f,p,act},original,bad){
  act('secure');act('lock');act('isolate');
  assert.ok(!p.armed&&!p.running&&!p.enabled&&!p.isolated&&!p.safe&&!p.locked);
  const trials=[];
  // Un flacon déjà défectueux peut partir en boîte avec la première pièce
  // neuve. Ce lot doit être rebuté avant de demander un deuxième essai.
  for(let attempt=0;attempt<2;attempt++){
    act('reset');act('start');
    assert.equal(p.trial.result,'en essai');
    until(f,()=>p.trial.result!=='en essai');
    const {result,proof,ids}=p.trial;
    assert.ok(ids.every(id=>!original.includes(id)&&proof.includes(id)));
    trials.push('Lot '+proof.join('/')+' · '+result);
    if(result==='validé')break;
    assert.equal(result,'rebut');
    assert.ok(bad&&original.some(id=>proof.includes(id)));
    act('stop');
  }
  assert.equal(p.trial.result,'validé');
  const products=[...f.dock,...f.delivered];
  assert.ok(products.some(lot=>!lot.bad&&lot.ids.join('/')===p.trial.proof.join('/')));
  assert.ok(products.every(lot=>!lot.bad));
  for(const id of original){
    assert.equal(products.filter(lot=>lot.ids.includes(id)).length,bad?0:1);
    assert.equal(f.scrap.filter(lot=>lot.bad&&lot.ids.includes(id)).length,bad?1:0);
  }
  return trials.join(' → ');
}
const header=['Usine','Produit','Poste','Opération','Machine','Instance initiale','Repère','Appareil',
  'Famille','Folio ou hypothèse','Raccordement','Code panne','Bague ou paire concernée','Panne simulée','Symptôme observé',
  'Effet potentiel de la perte de fonction','Effet observé','Encours','Destination de l’encours',
  'Paire VAT simulée','Rechargement sous consignation','Gestes de réparation simulés',
  'Instance finale','Essai après réarmement et départ'];
const rows=[],devices=new Set(),cases=new Set(),effects=new Map();
function check(recipe,i,k,fault,baseline){
  const context=station(JSON.parse(baseline),i),{f,p}=context;
  const {spec:d,id}=p.devices[k],stage=recipe.stages[i];
  const original=[...p.item.ids],progress=p.progress;
  assert.ok(startIncident(f,i,k,fault.id,fault.site));
  const report=status(p);
  assert.ok(!report.ok&&report.symptom);
  tickFlow(f,.15);
  assert.equal(p.running,!report.blocked);
  assert.equal(p.progress>progress,!report.blocked);
  assert.equal(p.item.bad,report.bad);
  if(report.bad)assert.equal(p.item.badAt,i);
  const effect=report.blocked?'Blocage':report.bad?'Défaut qualité':'Marche hors conformité';
  const {restored,pair}=protect(context,i);
  const gestures=repair(restored,i,k,fault);
  const trial=resume(restored,original,report.bad);
  effects.set(effect,(effects.get(effect)||0)+1);
  rows.push([recipe.name,recipe.product,i+1,stage.name,stage.machine,id,d.ref,d.label,d.family,d.source,
    d.link,fault.id,fault.site.join(' ↔ ')||'Interne',fault.label,report.symptom,d.effect,effect,'Lot '+original.join('/'),
    report.bad?'Rebut':'Quai',pair,'Validé',gestures,restored.p.devices[k].id,trial]);
}
for(const recipe of recipes){
  const before=rows.length;
  for(const [i] of recipe.stages.entries()){
    const s=production(recipe),{f,p}=station(s,i);
    until(f,()=>p.item&&p.progress>.1&&p.progress<.5);
    assert.ok(status(p).ok&&p.running&&!p.item.bad);
    const baseline=JSON.stringify(s);
    for(const [k,d] of p.devices.entries()){
      assert.ok(!devices.has(d.id)&&faultsFor(d).length>0,d.id);
      devices.add(d.id);
      for(const mode of faultsFor(d))for(const site of faultSites(d,mode.id)){
        const fault={...mode,site};
        const key=d.id+' · '+d.spec.ref+' · '+fault.id+' · '+site.join('/');
        assert.ok(!cases.has(key),key);
        cases.add(key);
        try{check(recipe,i,k,fault,baseline);}
        catch(error){throw new Error(key,{cause:error});}
      }
    }
  }
  console.log(recipe.name,rows.length-before,'cas validés');
}
assert.ok(cases.size>0&&rows.length===cases.size);
function quote(value){
  assert.ok(value!=null&&String(value).trim());
  const text=String(value).replace(/[\r\n]+/g,' ').replace(/"/g,'""');
  return '"'+(/^[=+\-@]/.test(text)?"'":'')+text+'"';
}
const csv='\uFEFF'+[header,...rows].map(row=>{
  assert.equal(row.length,header.length);
  return row.map(quote).join(';');
}).join('\r\n')+'\r\n';
const dir=new URL('../artifacts/',import.meta.url),file=new URL('correspondance-monde2.csv',dir);
await mkdir(dir,{recursive:true});
await writeFile(file,csv);
assert.equal(await readFile(file,'utf8'),csv);
console.log(devices.size,'appareils ·',rows.length,'essais validés',Object.fromEntries(effects));
console.log('artifacts/correspondance-monde2.csv');
