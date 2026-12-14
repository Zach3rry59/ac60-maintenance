import test from 'node:test';
import assert from 'node:assert/strict';
import {createDevice,pins,measure,service,injectFault,deviceStatus,energize,repairs,faultsFor}
  from '../public/modules/hs-process-devices.js';
import {displayReading,continuity} from '../public/modules/ac60-instruments.js';

const families=['motor','pump','valve','vacuum','cylinder','heater','contactor','breaker','fuse',
  'switch','sensor','camera','robot','controller','drive','supply'];
const create=(family,extra={})=>createDevice({ref:'P1',family,...extra},'ligne/0/0/0');
const reload=d=>JSON.parse(JSON.stringify(d));
const fix=(d,...args)=>assert.equal(service(d,...args).ok,true,d.spec.family+'/'+args.join('/'));

test('Chaque mode dégrade son exemplaire, persiste et répond à son geste spécifique',()=>{
  let count=0;
  for(const family of families){
    const healthy=create(family);
    assert.deepEqual(deviceStatus(healthy),{ok:true,blocked:false,bad:false,active:true,symptom:'',detail:''});
    assert.equal(deviceStatus(healthy,false,true).active,false);
    assert.equal(deviceStatus(healthy,true,false).active,false);
    const faults=faultsFor(healthy);
    assert.equal(new Set(faults.map(f=>f.id)).size,faults.length);
    assert.ok(repairs(healthy).every(a=>['driver','pliers'].includes(a.tool)));
    for(const f of faults){
      const label=family+'/'+f.id;
      let d=createDevice(healthy.spec,'ligne/0/1/0');
      assert.equal(injectFault(d,f.id),true,label);
      const before=reload(d);
      d=reload(d);
      const r=deviceStatus(d);
      assert.equal(r.ok,false,label);
      assert.ok(r.detail&&r.symptom,label);
      assert.equal(r.bad,f.bad,label);
      assert.ok(!(r.bad&&r.blocked),label);
      assert.deepEqual(d,before);
      const [a,b]=pins(d);
      if(f.id==='cut')fix(d,'cut',a.id);
      else if(f.id==='loose')fix(d,'turn',a.id);
      else if(f.id==='parked'){
        fix(d,'fit',a.id,a.expected);fix(d,'turn',a.id);
      }else if(f.id==='swap'){
        for(const p of [a,b]){
          fix(d,'turn',p.id);fix(d,'park',p.id);
        }
        d=reload(d);
        for(const p of [a,b]){
          fix(d,'fit',p.id,p.expected);fix(d,'turn',p.id);
        }
      }else{
        assert.ok(repairs(d).some(a=>a.id===f.repair),label);
        fix(d,f.repair);
      }
      assert.equal(deviceStatus(d).ok,true,label);
      assert.deepEqual(healthy,create(family));
      count++;
    }
  }
  assert.ok(count>=120);
});

test('Les fils conservent leur identité, même sectionnés, déplacés ou garés',()=>{
  const d=create('motor');
  for(const id of ['cut','loose','jam','winding'])assert.ok(injectFault(d,id));
  assert.equal(service(d,'park','V').ok,false);
  fix(d,'release');
  assert.equal(deviceStatus(d).blocked,true);
  assert.equal(measure(d,'U','V','Ω',false).status,'open');
  fix(d,'replace');
  assert.equal(measure(d,'U','V','Ω',false).value,32.2);
  assert.equal(deviceStatus(d).blocked,true);
  fix(d,'park','U');
  fix(d,'turn','V');fix(d,'park','V');
  assert.equal(service(d,'fit','V','inconnu').ok,false);
  fix(d,'fit','V','F1');
  assert.equal(service(d,'fit','U','F1').ok,false);
  assert.equal(pins(reload(d))[1].cut,true);
  fix(d,'cut','V');
  fix(d,'fit','U','F2');fix(d,'turn','U');fix(d,'turn','V');
  assert.match(deviceStatus(d).symptom,/inversé/);
  assert.equal(measure(d,'U','V','VAC',true).value,400);
  assert.equal(deviceStatus(d).blocked,true);
});

test('Une erreur de polarité endommage la sortie seulement au retour de tension',()=>{
  let d=create('sensor');
  injectFault(d,'swap');
  assert.equal(measure(d,'+','−','VDC',true).value,-24);
  assert.deepEqual(d.faults,[]);
  assert.ok(energize(d).message);
  assert.equal(energize(d).message,'');
  d=reload(d);
  for(const p of ['+','−']){fix(d,'turn',p);fix(d,'park',p);}
  fix(d,'fit','+','F1');fix(d,'fit','−','F2');
  fix(d,'turn','+');fix(d,'turn','−');
  assert.equal(measure(d,'+','−','VDC',true).value,24);
  assert.equal(measure(d,'S','−','VDC',true).value,0);
  assert.equal(deviceStatus(d).blocked,true);
  fix(d,'replace');
  assert.equal(measure(d,'S','−','VDC',true,true).value,24);
  assert.equal(measure(d,'S','−','VDC',true,false).value,0);
});

test('Une paire au même potentiel ne prouve pas l’absence de tension',()=>{
  const d=create('fuse');
  const same=measure(d,'1','2','VAT',true);
  assert.ok(same.zero);
  assert.equal(measure(d,'1','2','Ω',true).status,'live');
  const contact=measure(d,'1','2','CONT',false);
  assert.ok(continuity(contact));
  assert.equal(displayReading(contact,'CONT'),'0,2 Ω');
  injectFault(d,'blown');
  const cut=measure(d,'1','2','Ω',false);
  assert.equal(displayReading(cut,'Ω'),'OL');
  assert.equal(measure(d,'2','1','VAT',true).value,230);
  assert.ok(measure(d,'1','2','VAT',false).zero);
  injectFault(d,'cut');
  assert.equal(measure(d,'1','2','VAT',true).status,'floating');
  assert.equal(measure(d,'1','1','VAT',false).status,'incomplete');
  assert.equal(measure(d,'1','X','VAC',true).status,'incomplete');
  assert.equal(measure(create('cylinder'),'A','B','VAT',false).status,'unavailable');
});

test('Bobine et pôles suivent la commande commune, sans confondre panne et commande au repos',()=>{
  const d=create('contactor');
  const ac=(a,b,on)=>measure(d,a,b,'VAC',true,on).value;
  assert.equal(measure(d,'A1','1','VDC',true).status,'mixed');
  assert.equal(measure(d,'A1','A2','Ω',false).value,240.2);
  assert.equal(ac('2','4',true),400);
  assert.equal(ac('2','4',false),0);
  injectFault(d,'stuck');
  assert.equal(ac('2','4',true),0);
  assert.equal(measure(d,'A1','A2','VDC',true).value,24);
  fix(d,'release');
  injectFault(d,'low');
  assert.equal(measure(d,'A1','A2','Ω',false).value,60.2);
  energize(d);
  assert.equal(measure(d,'A1','A2','Ω',false).value,60.2);
  fix(d,'replace');
  injectFault(d,'welded');
  assert.ok(continuity(measure(d,'1','2','CONT',false)));
  assert.equal(ac('2','4',false),230);
  const km=create('contactor',{coil:'AC'});
  assert.equal(measure(km,'A1','A2','VAC',true).value,24);
  assert.equal(measure(km,'A1','A2','VDC',true).value,0);
});

test('Le circuit distingue réseau triphasé, monophasé, continu et électronique',()=>{
  for(const [d,mode,value] of [
    [create('motor'),'VAC',400],[create('motor',{volts:230}),'VAC',230],[create('motor',{motor:'dc'}),'VDC',24],
    [create('motor',{motor:'dc',volts:48}),'VDC',48],[create('motor',{motor:'single'}),'VAC',230]
  ]){
    const [a,b]=pins(d);
    assert.equal(measure(d,a.id,b.id,mode,true,true).value,value);
    assert.equal(measure(d,a.id,b.id,mode,true,false).value,0);
    injectFault(d,'winding');
    assert.equal(measure(d,a.id,b.id,'CONT',false).status,'open');
  }
  const d=create('supply');
  assert.equal(measure(d,'L','N','VAT',true).value,230);
  assert.equal(measure(d,'+','−','VDC',true).value,24);
  assert.equal(measure(d,'+','−','Ω',false).status,'electronic');
  injectFault(d,'drop');
  assert.equal(measure(d,'+','−','VDC',true).value,12);
  injectFault(d,'cut');
  assert.equal(measure(d,'+','−','VDC',true).value,0);
});

test('La conformité du schéma et la qualité produit restent indépendantes de la marche',()=>{
  const d=create('heater');
  injectFault(d,'swap');
  const r=deviceStatus(d);
  assert.equal(r.ok,false);
  assert.equal(r.active,true);
  assert.equal(r.bad,false);
  injectFault(d,'deposit');
  assert.equal(deviceStatus(d).bad,true);
  injectFault(d,'open');
  assert.equal(deviceStatus(d).blocked,true);
  assert.equal(deviceStatus(d).bad,false);
  fix(d,'clean');
  assert.equal(deviceStatus(d).blocked,true);
});

test('Les variantes sont distinctes jusque sur les pointes des instruments',()=>{
  for(const dc of [true,false]){
    const f=create('fuse',{dc,volts:24});
    injectFault(f,'blown');
    assert.equal(measure(f,'1','2',dc?'VDC':'VAC',true).value,24);
    assert.equal(measure(f,'1','2',dc?'VAC':'VDC',true).value,0);
  }
  const dc=create('drive',{inputVolts:48,outputDC:39});
  assert.equal(measure(dc,'X1','X2','VAC',true).value,48);
  assert.equal(measure(dc,'+','−','VDC',true).value,39);
  assert.equal(measure(dc,'+','−','VDC',true,false).value,0);
  assert.equal(injectFault(dc,'phase'),false);
  const m=create('drive',{inputVolts:230,outputVolts:230});
  assert.equal(measure(m,'L','N','VAC',true).value,230);
  assert.equal(measure(m,'U','W','VAC',true).value,230);
  injectFault(m,'trip');
  assert.equal(measure(m,'U','W','VAC',true).value,0);
  for(const volts of [12,230,400]){
    const h=create('heater',{volts});
    const [a,b]=pins(h);
    assert.equal(measure(h,a.id,b.id,'VAC',true).value,volts);
    assert.equal(measure(h,a.id,b.id,'Ω',false).value,48.2);
  }
});

test('04Q1 · chaque fil se contrôle depuis son extrémité jusqu’à sa vis, sans valider le VAT',()=>{
  const d=createDevice({family:'breaker',ref:'04Q1'},'sirop/0/0/0');
  injectFault(d,'loose');
  assert.equal(measure(d,'F1','1','Ω',false).status,'open');
  assert.equal(measure(d,'1','F1','CONT',false).status,'open');
  assert.equal(measure(d,'F1','1','CONT',true).status,'live');
  assert.equal(measure(d,'F1','1','Ω').status,'live');
  for(const mode of ['VAC','VDC','VAT']){
    const r=measure(d,'F1','1',mode,false);
    assert.equal(r.status,'unavailable');
    assert.ok(!r.expected&&!r.zero&&!r.ok);
  }
  assert.equal(measure(d,'F99','1','Ω',false).status,'incomplete');
  assert.ok(continuity(measure(d,'F2','3','CONT',false)));
  fix(d,'turn','1');
  assert.equal(measure(d,'F1','1','Ω',false).value,.2);
  assert.ok(continuity(measure(d,'1','F1','CONT',false)));
  injectFault(d,'cut');
  assert.equal(measure(d,'1','F1','CONT',false).status,'open');
  assert.ok(continuity(measure(d,'1','2','CONT',false)));
  fix(d,'cut','1');
  injectFault(d,'swap');
  assert.equal(measure(d,'F1','1','Ω',false).status,'open');
  assert.ok(continuity(measure(reload(d),'F1','3','CONT',false)));
});

test('Le contrôle des liaisons distingue le fil du capteur ou de la bobine',()=>{
  for(const family of families){
    const d=create(family);
    for(const pin of pins(d)){
      const sample=()=>measure(d,pin.id,pin.expected,'CONT',false);
      if(family==='cylinder'){assert.equal(sample().status,'unavailable');continue;}
      assert.ok(continuity(sample()));
      fix(d,'turn',pin.id);
      assert.equal(sample().status,'open');
      fix(d,'park',pin.id);
      assert.equal(sample().status,'open');
      fix(d,'fit',pin.id,pin.expected);
      assert.equal(sample().status,'open');
      fix(d,'turn',pin.id);
      assert.ok(continuity(sample()));
    }
  }
});
