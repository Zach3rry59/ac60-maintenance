import {resumeShift,releaseMouse} from './shift-controls.mjs';
import assert from 'node:assert/strict';
import {kmLeads} from '../public/modules/ac60-contactors.js';
export async function playContactor({page,click,act,use,tool,op,port,isolate,trial,pulse,base,inspect}){
 const wait=()=>page.waitForFunction(()=>!document.querySelector('.v2-focus').textContent.includes('Trajet'));
 const all=kmLeads.KM3;
 const detach=async l=>{await tool('driver');await port(l.pin);await tool('pliers');await port(l.pin);};
 const connect=async l=>{await tool('pliers');await op('lead-'+l.id);await port(l.pin);await tool('driver');await port(l.pin);};
 async function sheet(n,wire){
  await page.getByRole('button',{name:'Élec. '+(n-1),exact:true}).click();
  await page.locator('[data-bookmode]').selectOption('native');await page.locator('[data-ac60-native-folio="'+n+'"]').waitFor();
  assert.equal(await page.locator('[data-ac60-conductor="'+wire+'"][data-to^="KM3:"]').count(),0);
  await pulse();await page.locator('[data-sheet-picker]').selectOption('KM3');await click('[data-locate]');
 }
 async function displacedLead(){
  // Move 1003 from the coil lug to a free auxiliary lug, read the installed folio, then undo.
  const source=all.find(l=>l.id==='1003'),aux=all.find(l=>l.pin==='21');
  await detach(source);await detach(aux);await connect({...source,pin:'21'});
  await page.getByRole('button',{name:'Élec. 10',exact:true}).click();
  await page.locator('[data-bookmode]').selectOption('native');
  await page.locator('[data-ac60-conductor="1003"][data-to="KM3:21"],[data-ac60-conductor="1003"][data-from="KM3:21"]').first().waitFor();
  await page.locator('[data-sheet-picker]').selectOption('KM3');await click('[data-locate]');
  await detach({...source,pin:'21'});await connect(source);await connect(aux);
 }
 async function replacement(ref,first){
  for(const l of all){await detach(l);if(first&&l.id==='216'){await sheet(3,'216');}}
  if(first){await sheet(11,'1003');await act('close');await act('home');await resumeShift(page,'km3');await inspect();}
  await tool('driver');await op('latch');await tool('hand');await op('holder');await op('bin');
  await page.getByLabel('Pièce au magasin').selectOption(ref);await op('holder');await tool('driver');await op('latch');
  for(const l of all)await connect(l);await pulse();
 }
 await page.goto(base+'?parcours=km3');await click('.v2-primary');await releaseMouse(page);await act('orders');await click('[data-guide="1"]');await page.waitForTimeout(170);await wait();
 await isolate();
 async function ohms(pattern){await tool('');await page.getByLabel('Calibre du multimètre').selectOption('Ω');
  await page.getByRole('button',{name:'Pointe rouge',exact:true}).click();await port('A1');await page.getByRole('button',{name:'Pointe noire',exact:true}).click();await port('A2');await page.locator('[data-hardware][data-measured=true]').waitFor();
  assert.match(await page.locator('.hw-reading').innerText(),pattern);}
 await ohms(/OL|ouvert/);await displacedLead();await replacement('12 DC',true);await ohms(/60 Ω/);await trial();
 await page.waitForFunction(()=>document.querySelector('[data-goal-line]').textContent.includes('Reprendre'),{},{timeout:90000});await isolate();
 await ohms(/OL|ouvert/);await replacement('24 DC',false);await ohms(/240 Ω/);await trial();
 await page.waitForFunction(()=>document.querySelector('[data-goal-line]').textContent.includes('Mission accomplie'),{},{timeout:90000});
 await act('orders');await click('[data-tablet-app=gmao]');await page.locator('.v2-report summary').first().click();const report=await page.locator('.v2-report').innerText();
 assert.match(report,/12 V coupée/);assert.match(report,/Cycle complet observé/);await pulse();await act('close');
 await act('directions');await act('guide-exit');await click('[data-object=exit]');await act('finish');await pulse();
}
