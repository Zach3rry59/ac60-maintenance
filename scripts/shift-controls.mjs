// The click-based workflows also exercise the player's alternate cursor mode.
export async function releaseMouse(page){
  const world=page.locator('.v2-world');
  await world.waitFor();
  if(await world.getAttribute('data-look')==='cursor')return;
  await page.keyboard.press('Tab');
  await page.locator('.v2-world[data-look=cursor]').waitFor();
}
