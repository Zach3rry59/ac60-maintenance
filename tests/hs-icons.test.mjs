import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newGame,equipment} from '../public/modules/hs-state.js';
import {products,stockErrands} from '../public/modules/hs-errands-state.js';
import {atelierIcon,itemIcon} from '../public/modules/ac60-icons.js';

test('La même famille figure sur l’étagère et dans les poches, avec une silhouette distincte',()=>{
  const s=newGame(),inv=equipment(s);
  stockErrands(s,inv);
  const kinds=new Set([...inv.kit.items.map(o=>o.kind),...Object.keys(products),
    'packaging','pallet','beer','bread','smokes','hand','driver','pliers','lock','part','meter','vat',
    'case','proof','key','marker','chain','tag','warning','fuse','cover','contactor']);
  const icons=new Set();
  for(const kind of kinds){
    const svg=itemIcon(kind);
    assert.match(svg,/^<svg.*<path .+<\/svg>$/,kind);
    assert.equal(icons.has(svg),false,kind);
    icons.add(svg);
    if(Object.hasOwn(products,kind))assert.equal(svg,atelierIcon(kind),kind);
  }
  for(const name of ['food','water','energy','hygiene','wc','inventory','rain','phone','cash','messages','contacts','missions']){
    assert.ok(atelierIcon(name),name);
  }
});

test('Le HUD accepte aussi une famille sans dessin après reprise de partie',()=>{
  assert.equal(itemIcon('keys'),itemIcon('key'));
  assert.equal(itemIcon('pièce orpheline'),itemIcon('cube'));
  assert.equal(itemIcon('toString'),itemIcon('cube'));
  assert.equal(atelierIcon('pièce orpheline'),'');
});
