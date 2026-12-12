import assert from 'node:assert/strict';
import {siteAction} from '../public/modules/ac60-site-assets.js';

// Fixtures take the actual numbered devices through normal inventory paths.
export function stepWithTools(factory,station,action){
  const inv=factory.inventory;
  if(action==='secure-load'){
    const restraint=inv.object(station.restraintId);
    if(inv.carried(restraint))inv.hold(restraint);
    else assert.ok(siteAction(inv,station,'rack').ok);
    assert.equal(inv.at('main'),restraint);
  }
  if(action==='prove-before')assert.ok(inv.equip('vat'));
  const r=factory.stage(station,action);
  if(action==='prove-after'&&r.ok)inv.stow();
  return r;
}
