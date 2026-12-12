import test from 'node:test';
import assert from 'node:assert/strict';
import {fpsAim} from '../public/modules/ac60-fps-controls.js';
import {streetWorld} from '../public/modules/hs-street.js';
import {approach,face} from '../public/modules/hs-walk.js';

const starts={
  carton:streetWorld.spawn,
  accueil:{...streetWorld.spawn,x:.7,z:-4.4,yaw:Math.PI}
};

for(const [start,origin] of Object.entries(starts)){
  test('Le trajet depuis le '+(start==='carton'?'carton':'seuil de l’accueil')+' finit face à chaque cible',()=>{
    for(const target of streetWorld.targets){
      const pose={...origin};
      const walk=approach(streetWorld,pose,target);
      assert.equal(typeof walk,'function',target.id+' sans chemin');
      let frames=0;
      while(walk(1/30)){
        assert.ok(++frames<30*30,target.id+' sans arrivée');
      }
      const hit=fpsAim(pose,streetWorld);
      assert.equal(hit,target,target.id+' masqué par '+(hit?.id??'un obstacle'));
      if(target.id==='bus')assert.ok(pose.z<target.p[2],'L’horaire doit se lire côté banc');
    }
  });
}

test('Impossible de lire l’horaire depuis le dos du panneau',()=>{
  const target=streetWorld.targets.find(t=>t.id==='bus');
  const pose={...streetWorld.spawn,x:target.p[0],z:8.25};
  Object.assign(pose,face(pose,target.p));
  assert.notEqual(fpsAim(pose,streetWorld),target);
});
