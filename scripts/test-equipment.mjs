// Fixtures enter the same inventory path as the physical drawer.
export function prepareLocks(factory){
  const inv=factory.inventory;
  inv.kit.cart.drawer=1;
  inv.restockLocks();
  for(const item of inv.kit.items){
    if(item.kind==='lock'&&item.place==='tiroir/1'&&inv.locks().length<2)inv.transfer(item.id,'main');
  }
  inv.kit.cart.drawer=0;
}
