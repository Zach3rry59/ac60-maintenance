import test from 'node:test';
import assert from 'node:assert/strict';
import {evidenceRows,payroll,movePaper,selectPassage,available,solved} from '../public/modules/hs-evidence.js';
import {boardState} from '../public/modules/hs-canal-board.js';
import {decideCase} from '../public/modules/hs-canal.js';

const three=()=>({contract:{day:1},day:11,canal:{finished:{verrerie:{},brasserie:{},froid:{}}},wallet:{cash:1234}});
test('Enquête · Inès attend les trois recoupements, quel que soit le point de départ',()=>{
  let s=three();
  assert.equal(decideCase(s,'public'),false);
  assert.equal(boardState(s.canal).stage,'investigation');
  const id='froid';
  assert.equal(selectPassage(s,id,'nom0'),'unavailable');
  movePaper(s,id,'turn');
  assert.equal(selectPassage(s,id,'nom0'),'selected');
  assert.equal(selectPassage(s,id,'date3'),'wrong');
  movePaper(s,id,'hint');
  movePaper(s,id,'hint');
  assert.equal(s.canal.evidence.froid.hint,2);
  assert.equal(selectPassage(s,id,'nom0'),'selected');
  s=structuredClone(s);
  assert.equal(selectPassage(s,id,'date0'),'matched');
  assert.equal(s.wallet.cash,1234);
  assert.equal(solved(s.canal),false);
  for(const [k,a,b] of [['brasserie','retrait','total'],['verrerie','nuit1','embauche']]){
    movePaper(s,k,'turn');
    assert.equal(selectPassage(s,k,a),'selected');
    assert.equal(selectPassage(s,k,b),'matched');
  }
  assert.ok(solved(s.canal));
  assert.equal(boardState(s.canal).stage,'decision');
});
test('Enquête · un bon en cours ne donne accès qu’à sa pièce après essai',()=>{
  const s={canal:{active:'froid',site:'froid'},line:{workOrder:'froid',trial:{passed:false}}};
  assert.equal(available(s,'froid'),false);
  assert.equal(movePaper(s,'froid','turn'),false);
  s.line.trial.passed=true;
  assert.ok(available(s,'froid'));
  assert.equal(available(s,'verrerie'),false);
  assert.equal(available(s,'constructor'),false);
});
test('Enquête · chaque nuit précède la signature, une seule paie de 96 € par personne',()=>{
  const s=three(),rows=evidenceRows(s),pay=payroll(s);
  assert.equal(new Set(rows.map(r=>r.name)).size,12);
  assert.equal(new Set(rows.map(r=>r.date)).size,12);
  assert.equal(pay.total,115200);
  assert.ok(rows.every(r=>r.hours===8&&r.amount===9600));
  const sortable=date=>date.split('/').reverse().join('');
  assert.ok(rows.every(r=>sortable(r.date)<sortable(pay.withdrawn)));
  assert.ok(sortable(pay.withdrawn)<sortable(pay.signed));
  s.day+=10;
  assert.deepEqual(evidenceRows(s),rows);
  assert.deepEqual(payroll(s),pay);
  s.canal.choice='union';
  assert.equal(boardState(s.canal).stage,'epilogue','une ancienne décision reste acquise');
});
