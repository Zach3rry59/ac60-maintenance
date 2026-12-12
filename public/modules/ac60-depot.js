// The site identity is painted onto real walls, beams and sign plates.
function stencil(title,subtitle,bg,fg){
  return (ctx,w,h)=>{
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    ctx.fillStyle=fg;ctx.textBaseline='middle';ctx.textAlign='left';
    ctx.save();ctx.translate(w*.08,h*.4);ctx.transform(1,0,-.10,1,0,0);
    ctx.font='900 '+h*.68+'px Arial Black,Arial,sans-serif';
    ctx.fillText(title,0,0,w*.84);ctx.restore();
    ctx.font='bold '+h*.143+'px Arial,sans-serif';
    ctx.fillText(subtitle,w*.08,h*.84,w*.84);
    ctx.fillStyle='#ffae22';ctx.fillRect(0,0,w*.035,h);
  };
}
export function depotSigns(depth){
  const paint=stencil('01','LIGNE  /  EMBALLAGE','#14505d','#f6e5bb');
  return [
    {p:[-.19,2.93,-depth+.35],width:1.22,height:1.82,paint},
    {p:[-8.135,1.22,3.8],yaw:Math.PI/2,width:2.7,height:1.28,paint:stencil('ATELIER','ÉQUIPE  DU  MATIN','#154653','#f9d38a')},
    {p:[3.28,2.28,-depth+.42],width:2.81,height:.46,text:'EXPÉDITION     02',bg:'#192e41',fg:'#ffbe39'},
    {p:[5.6,3.5,6.84],yaw:Math.PI,width:4.85,height:1.92,paint:stencil('6 H 00','ON  COMPTE  SUR  TOI.','#df502e','#ffefd9')},
    {p:[-4.1,2.45,6.84],yaw:Math.PI,width:3.3,height:1.74,paint:stencil('TSMI','MAINTENANCE  •  DÉPÔT  60','#134556','#fff0bc')},
    {p:[-4.52,4.35,1.93],width:1.38,height:.36,text:'2,5 t     ///',bg:'#f6af18',fg:'#293440'}
  ];
}
export function outfitDepot(g,depth){
  const steel='26394c',sun='ffb61d',red='d84524';
  const lit=g.group('hall:lights');lit.glow=.9;lit.castsShadow=false;
  for(let z=4;z>-depth;z-=5.5){
    for(const x of [-4,0,4])g.box(x,4.85,z,2,.051,.23,'ffedc9');
    for(const x of [-8.29,8.29])g.box(x,2.42,z,.055,.054,3.95,'ffd382');
  }
  g.group('hall:frame').castsShadow=false;
  for(let z=4;z>-depth;z-=5.5){
    for(const x of [-8.17,8.17]){
      g.box(x,2.71,z-2.33,.29,5.43,.30,steel);
      g.box(x,.65,z-2.33,.32,1.30,.32,sun);
      for(let j=0;j<3;j++)g.box(x,.22+j*.38,z-2.33,.33,.15,.33,steel);
      for(const h of [2.26,4.57])g.box(x,h,z,.23,.09,5.49,steel);
    }
    for(let i=0;i<6;i++)g.box(0,5.39,z-2.32+i*.91,16.9,.13,.09,'526475');
    for(const x of [-2,1.8,2.04]){
      g.box(x,5.16,z,.13,.13,5.51,x<0?'ff6741':steel);
      g.box(x,5.16,z-.35,.16,.16,.11,'afc2c3');
    }
  }
  // Travelling bridge, end stops, trolley, cable and hook.
  for(const z of [1.01,1.69]){
    g.box(-.05,4.35,z,16.25,.39,.39,'ed8b0a');
    for(const y of [4.151,4.55])g.box(-.05,y,z,16.25,.055,.47,sun);
    for(let j=-7.6;j<8;j+=.91)g.box(j,4.36,z,.052,.39,.446,'ef9e15');
  }
  for(const x of [-7.35,6.57]){
    for(let i=0;i<6;i++)g.rod([x+i*.14,4.19,1.93],[x+i*.14+.14,4.51,1.93],.044,steel);
  }
  g.box(3.46,4.07,1.34,.83,.31,1.12,steel);
  g.box(3.46,4,1.89,.65,.24,.14,red);
  for(const x of [3.39,3.53])g.rod([x,4,1.49],[x,3.51,1.49],.012,steel);
  g.box(3.46,3.51,1.49,.22,.21,.17,sun);
  for(let i=0;i<7;i++){
    const pt=t=>[3.46+.085*Math.sin(t*.66),3.32+.086*Math.cos(t*.66),1.49];
    g.rod(pt(i),pt(i+1),.023,steel);
  }
  g.group('hall:stock');
  // Distant end of the loading bay. Keep scenery out of service aisles.
  for(const x of [-7.43,6.09,7.36]){
    const z=-depth+.58;
    for(let j=0;j<3;j++)g.box(x-.435+j*.435,.07,z,.125,.139,.96,'966446');
    g.box(x,.157,z,1.14,.052,1.02,'e2a76c');
    for(let j=0;j<(x===6.09?2:3);j++){
      const y=.43+j*.515;
      g.box(x,y,z,1.04,.498,.93,j===1?'cb7a45':'dda66c');
      g.box(x,y,z+.468,.149,.496,.012,'efb880');
      g.box(x-.31,y+.079,z+.472,.228,.13,.015,'fff3d4');
      for(const dx of [-.38,-.34,-.32,-.27])g.box(x+dx,y+.079,z+.48,.011,.084,.01,steel);
    }
  }
  for(const side of [-1,1]){
    for(let z=4.2;z>-depth;z-=5.5){
      const x=side*7.75;
      g.box(x,.005,z,.067,.007,4.82,sun);
      for(let i=0;i<8;i++)g.rod([x,.008,z-2.36+i*.55],[side*8.15,.008,z-2.08+i*.55],.024,sun);
    }
  }
  // Vent grille and conduit along the courtyard end.
  for(const x of [-6.5,-5.24]){
    g.box(x,3.85,6.82,1.14,1.05,.25,steel);
    for(let i=0;i<9;i++)g.box(x,3.43+i*.106,6.66,.94,.055,.13,'799192');
  }
  for(const dy of [0,.28])g.rod([-8,4.69+dy,6.58],[8,4.69+dy,6.58],.084,dy?red:'4f7280');
}
