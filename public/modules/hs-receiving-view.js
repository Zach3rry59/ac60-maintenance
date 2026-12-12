import {packet,inboundTruck,deliveredAt} from './hs-delivery.js';
import {entrance} from './hs-porter.js';

const [x,z]=entrance;
const iron='48585a',steel='b2b5a9',tar='243032',board='bd8e55',yellow='f0b22e',teal='21645e';
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
export function receivingSigns(label){
  return [
    label('ENTRÉE   02',6.9,2.77,z,2.34,.4,teal,'f5eddb',-Math.PI/2),
    label('4 PETITES\nPALETTES',x-.326,1.07,z,.55,.31,'f9edc9','3b3028',-Math.PI/2,'straps'),
    label('4 PETITES\nPALETTES',x,1.07,z+.422,.47,.29,'f9edc9','3b3028',0,'straps'),
    label('ATTENTE',5.81,.59,z,.79,.18,tar,'f5eddb',-Math.PI/2),
    label('CARTONS',5.944,.465,1.69,.67,.16,tar,'f5eddb',-Math.PI/2),
    label('QUAI D’ENTRÉE   →',5.21,2.45,.49,2.25,.36,teal),
    label('DÉPOSE',-3.35,.699,-1.45,.68,.17,teal)
  ];
}

export function buildReceiving(g){
  const {group,box,cyl}=g;
  group('receiving');
  box(6.96,2.77,z,.1,.49,2.48,iron);
  box(5.21,2.45,.45,2.34,.43,.075,iron);
  for(const d of [-1,1]){
    box(6.89,1.42,z+1.23*d,.19,2.84,.12,yellow);
    box(5.21+d*.98,3.54,.46,.022,2.14,.022,iron);
    box(6.44,.68,z+.49*d,1.25,.161,.075,iron);
    for(const k of [-1,1])box(6.44+k*.47,.304,z+.49*d,.088,.61,.077,iron);
  }
  for(let n=0;n<9;n++)cyl([5.91+n*.123,.713,z-.45],[5.91+n*.123,.713,z+.45],.048,n%2?iron:steel,9);
  box(6.32,.56,z,.962,.216,.96,teal);
  box(6.37,.33,1.7,.84,.665,.67,'737466');
  box(6.37,.68,1.7,.84,.04,.68,steel);
  group('wrappers');
  for(let i=0;i<5;i++)box(6.34+.02*(i%2),.718+.028*i,1.7,.776,.028,.607,i%2?board:'926039');
  for(const d of [-1,1])box(6.35,.844,1.7+.173*d,.747,.013,.043,'714631');
  group('packetCase');
  box(0,.29,0,.628,.543,.827,'b98a53');
  for(const d of [-1,1])box(0,.577,d*.208,.65,.028,.411,board);
  for(const d of [-1,1]){
    box(.273*d,.287,0,.038,.61,.852,teal);
    box(0,.293,.342*d,.652,.603,.037,teal);
  }
  box(0,.596,0,.638,.009,.071,'dcb16b');
  group('straps');
  box(x-.322,1.07,z,.006,.321,.568,'f8e9be');
  box(x,1.07,z+.417,.48,.299,.006,'f8e9be');
  group('waitingPacket');
  box(6.44,.332,z,.769,.407,.81,board);
  for(const d of [-1,1])box(6.44,.337,z+.25*d,.775,.423,.047,teal);

  group('van');
  box(2.31,.657,0,4.59,.171,1.97,iron);
  box(1.81,2.612,0,3.64,.134,2,'d7d0ac');
  for(const d of [-1,1]){
    box(1.78,1.691,.949*d,3.55,1.8,.081,'a24831');
    box(1.81,1.386,.995*d,3.58,.254,.023,'e2d4b8');
    box(.015,1.655,.95*d,.078,1.94,.127,steel);
    box(.013,.75,.891*d,.101,.195,.152,'ed652e');
  }
  box(3.84,1.371,0,.56,1.431,1.85,'a74e35');
  box(4.63,1.024,0,1.39,.963,1.8,'a74e35');
  box(4.488,1.761,0,1.419,.64,1.792,'25414b');
  box(4.55,2.094,0,1.579,.089,1.9,'9b4b37');
  for(const u of [.55,3.2,4.8])for(const d of [-1,1]){
    cyl([u,.395,.712*d],[u,.395,1.019*d],.394,tar,14);
    cyl([u,.395,1.019*d],[u,.395,1.038*d],.178,steel,10);
  }
  group('vanDoor');
  box(-.04,-.5,0,.073,1,1.81,'dcd5bd');
  for(let i=0;i<10;i++)box(-.081,-.054-i*.099,0,.022,.013,1.816,iron);
  // A low trolley travels from the bed to the receiving rollers. The
  // driver's forearms, hands and trolley handles share their displacement.
  group('courier');
  const coat='df7527',skin='a46848';
  box(0,1.59,0,.276,.313,.236,skin);
  box(.008,1.745,0,.294,.102,.267,tar);
  box(-.151,1.706,0,.158,.024,.274,tar);
  box(-.15,1.609,0,.077,.071,.061,skin);
  box(-.145,1.53,0,.022,.041,.087,'754538');
  box(0,1.268,0,.31,.521,.431,coat);
  box(0,1.196,0,.321,.081,.436,'e9dec6');
  box(0,.93,0,.321,.229,.38,tar);
  for(const d of [-1,1]){
    box(-.142,1.638,d*.079,.021,.027,.02,tar);
    cyl([-.02,1.392,d*.24],[-.17,1.149,d*.246],.077,coat,8);
    cyl([-.17,1.149,d*.246],[-.443,1.074,d*.229],.066,tar,8);
    box(-.448,1.083,d*.229,.123,.099,.098,skin);
    cyl([-.45,.695,d*.23],[-.45,1.101,d*.23],.021,steel,7);
    box(-.462,.649,d*.228,.154,.121,.083,iron);
  }
  for(const d of [-1,1]){
    group('courierLeg'+d);
    cyl([0,0,0],[0,-.741,0],.088,tar,8);
    box(-.046,-.748,0,.269,.121,.161,'352d29');
  }
}
export function moveReceiving(parts,l){
  const van=inboundTruck(l),p=packet(l),t=van?.t??0;
  parts.van.visible=!!van&&t>0;
  const truckX=7.04+12*(1-ease(t/5.86)+ease((t-16)/4));
  parts.van.shift=[truckX,0,z];
  const shutter=1.84*(1-ease((t-5.8)/1.44)+ease((t-14.4)/1.56));
  parts.vanDoor.visible=parts.van.visible&&shutter>.01;
  parts.vanDoor.matrix=[1,0,0,0,0,shutter,0,0,0,0,1,0,truckX,2.56,z,1];
  const push=ease((t-7)/5),returning=ease((t-12.4)/3.18);
  const parcelX=x+2.6*(1-push);
  parts.packetCase.visible=!!p&&!p.open||!!van&&t>=5.74&&t<deliveredAt;
  parts.packetCase.shift=[p?x:parcelX,.769,z];
  parts.straps.visible=!!p&&!p.open;
  parts.wrappers.visible=l.wraps>0;
  parts.waitingPacket.visible=l.deliveries.some(d=>d!==p&&d.t>=deliveredAt&&d.ids.length);
  const courier=parts.courier;
  courier.visible=!!van&&t>6.36&&t<15.62;
  const cx=parcelX+.814+2.48*returning;
  courier.shift=[cx,0,z+.64];
  for(const d of [-1,1]){
    const leg=parts['courierLeg'+d];
    leg.visible=courier.visible;
    const a=d*Math.sin((push+returning)*16)*.315,c=Math.cos(a),r=Math.sin(a);
    leg.matrix=[c,r,0,0,-r,c,0,0,0,0,1,0,cx,.807,z+.64+.115*d,1];
  }
}
