import {cabinetParts} from './ac60-inspect.js';

const metal='<linearGradient id="cb-metal" x2=".22" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#f2f1e7"/><stop offset=".2" stop-color="#b4bdbc"/><stop offset=".55" stop-color="#949e9c"/><stop offset="1" stop-color="#c5cbc5"/></linearGradient>';
const defs='<defs>'+metal+
  '<linearGradient id="cb-case" x2="0" y2="1"><stop stop-color="#fffcef"/><stop offset=".1" stop-color="#d9d8c8"/><stop offset=".74" stop-color="#c4c6b8"/><stop offset="1" stop-color="#93998c"/></linearGradient>'+
  '<linearGradient id="cb-black" x2=".2" y2="1"><stop stop-color="#455153"/><stop offset=".42" stop-color="#202b2b"/><stop offset="1" stop-color="#101819"/></linearGradient>'+
  '<radialGradient id="cb-screw" cx=".35" cy=".25"><stop stop-color="#fffbea"/><stop offset=".62" stop-color="#c6c7b5"/><stop offset="1" stop-color="#757b74"/></radialGradient>'+
  '<pattern id="cb-ribs" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#65706f"/><rect y="1" width="6" height="7" fill="#c6cac0"/></pattern>'+
  '<pattern id="cb-slots" width="28" height="16" patternUnits="userSpaceOnUse"><rect width="28" height="16" fill="url(#cb-metal)"/><rect x="4" y="5" width="16" height="6" rx="3" fill="#576565"/></pattern></defs>';
const steel='url(#cb-metal)',plastic='url(#cb-case)',dark='url(#cb-black)';
const r=(x,y,w,h,fill,rx=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'"/>';
const t=(x,y,s,size=13,color='#203134')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+color+'" font-size="'+size+'">'+s+'</text>';
const group=(x,y,content)=>'<g transform="translate('+x+' '+y+')">'+content+'</g>';
const shell=(content,h=438)=>'<svg class="cb-picture" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 '+h+'" aria-label="Intérieur de l’armoire AC60">'+defs+content+'</svg>';
function hot(attrs,title,art){return '<g class="cb-hit" role="button" tabindex="0" aria-label="'+title+'" '+attrs+'><title>'+title+'</title>'+art+'</g>';}
function rail(x,y,w){return group(x,y,r(0,0,w,22,'#697874')+r(0,2,w,4,'#e1e6dc')+r(0,6,w,12,'url(#cb-slots)')+r(0,18,w,2,'#edf0e7'));}
function duct(x,y,w,h){return group(x,y,r(2,3,w,h,'#66726f',2)+r(0,0,w,h,'url(#cb-ribs)',2)+r(0,4,w,h-8,'#a8b1aa',2)+r(1,5,w-2,2,'#dae0d6'));}
function screw(x,y,loose=false,size=1){return '<g transform="translate('+x+' '+y+') scale('+size+')"><circle r="13" fill="#374141"/><circle cy="'+(loose?-2:0)+'" r="10" fill="url(#cb-screw)" stroke="#676f69"/><path transform="rotate('+(loose?75:14)+')" d="M-7 0H7 M0 -5V5" stroke="#424c49" stroke-width="2.6"/></g>';}
function casing(x,y,w,h){return r(x+4,y+5,w,h,'#43504d',4)+r(x,y,w,h,plastic,4)+r(x+1,y+1,w-2,2,'#fffbee');}
function mini(id,family,empty){
  if(empty)return rail(2,21,68)+t(36,51,id,12);
  let face=casing(1,1,69,55);
  if(family==='Q'){for(let i=0;i<3;i++){let x=9+i*20;face+=screw(x+5,10,false,.38)+r(x,18,14,20,dark,2)+r(x,20,14,6,'#465b64',1);} }
  else if(family==='U'||family==='API'||family==='MOD'){face+=r(4,4,63,33,dark,2)+r(8,8,24,12,id==='U3'?'#9bae7a':'#50656b',1);for(let i=0;i<5;i++)face+=r(38+i*5,9,2,20,'#66746f');}
  else if(family==='KM'||family==='KA'){for(let i=0;i<3;i++)face+=screw(13+i*19,10,false,.38)+screw(13+i*19,48,false,.35);face+=r(5,18,60,21,dark)+r(28,21,15,12,'#63887f',1);}
  else{for(let i=0;i<5;i++){face+=r(4+i*12,6,10,31,i%2?'#aab0a0':'#b9bead',2)+screw(9+i*12,16,false,.32);}}
  return face+r(17,37,38,12,'#fcf9e9',1)+t(36,47,id,10);
}
const rows=[...new Set(cabinetParts.map(part=>part.p[1]))];
export function overview(bench){
 let art=r(0,0,680,438,'#3f4d4d',7)+r(9,8,662,421,steel,4);
 rows.forEach((y,index)=>{
   const devices=cabinetParts.filter(p=>p.p[1]===y), top=22+index*81;
   art+=rail(44,top+22,593);
   devices.forEach((p,i)=>{
     const x=75+(6-devices.length)*43+i*86, active=['KM3','MOD3','U3'].includes(p.id);
     let lines='';for(let j=0;j<3;j++)lines+='<path d="M'+(x+10+j*17)+' '+(top-5)+'q0 8 4 14v46" fill="none" stroke="'+(j===2?'#41688b':'#35413f')+'" stroke-width="3"/>';
     art+=lines+group(x,top,hot('data-part="'+p.id+'"','Examiner '+p.id,r(-4,-3,79,64,'transparent',3)+mini(p.id,p.family,p.id==='KM3'&&['held','empty','carrying'].includes(bench.km.step))+(active?r(1,58,69,3,'#da9f40'):'')));
   });art+=duct(44,top+62,591,11);
 });
 art+=duct(17,14,20,406)+duct(642,14,20,406);
 return shell(art);
}
const portsKM=['1/L1','3/L2','5/L3','A1','21','2/T1','4/T2','6/T3','A2','22'];
export const endTags={km:['Q6·L1','Q6·L2','Q6·L3','KM4:22','X2:42','M3·U','M3·V','M3·W','112','KM4:A1'],wire:['908 · .6','908 · LI1']};
export const ports={km:portsKM,wire:['.6','LI1']};
const line=(d,paint,size)=>'<path d="'+d+'" fill="none" stroke="'+paint+'" stroke-width="'+size+'" stroke-linecap="round"/>';
const pos=(kind,i)=>kind==='km'?{x:170+i%5*85,y:i<5?133:286,dir:i<5?-1:1}:{x:i?477:203,y:263,dir:1};
function deviceShell(wire){
 if(wire){let body='';for(const [x,name] of [[109,'MOD3'],[384,'U3']]){
    body+=casing(x,115,187,154)+r(x+5,120,177,76,dark,3)+r(x+19,133,66,34,name==='U3'?'#acba83':'#415c61',2)+t(x+52,155,name==='U3'?'rdY':'OUT',16,'#1c3030');
    for(let i=0;i<8;i++)body+=r(x+102+i*8,130,3,44,'#52615d',1);
    body+=r(x+8,199,171,24,'#edecdf')+t(x+94,217,name==='U3'?'U3  /  VARIATEUR':'MOD3  /  SORTIES',15);
 } return body;}
 let body=casing(118,109,443,198)+r(124,155,431,108,dark,3)+r(146,169,386,72,plastic,3)+r(235,179,128,50,'#2d3e3a',3)+r(276,183,45,37,'#68897d',2)+r(282,189,33,23,'#536e66',2)+r(375,187,121,28,'#faf9e9')+t(435,207,'KM3',20);
 for(let i=0;i<6;i++)body+=r(156+i*9,181,4,46,'#697971',1);
 return body;
}
export function closeup(kind,part,selected){
 const wire=kind==='wire', present=['original','new','done'].includes(part.step);
 let art=r(0,0,680,438,steel)+rail(0,207,680)+duct(0,9,680,27)+duct(0,401,680,27);
 if(present||wire)art+=deviceShell(wire);
 if(!present)art+=hot('data-op="mount"','Monter la pièce ici',r(219,180,242,48,'#364743',3)+t(340,210,wire?'Passage du fil 908':'Rail DIN · KM3',20,'#fff6d8'));
 const ends=endTags[kind];
 // A disconnected contactor leaves its harness hanging in the cabinet.
 if(!wire||present) for(let id=0;id<ends.length;id++){
   const at=part.ends.indexOf(id), plugged=at>=0, home=pos(kind,id), dest=plugged?pos(kind,at):home;
   const ex=dest.x+(plugged?0:(id%2?17:-16)),ey=dest.y+dest.dir*(plugged?22:65);
   const fromY=home.dir<0?34:403, fromX=wire?home.x+(id?67:-67):home.x+(id%2?21:-21);
   const d='M'+fromX+' '+fromY+' C'+fromX+' '+(fromY-home.dir*48)+' '+ex+' '+(ey+dest.dir*35)+' '+ex+' '+ey;
   const color=wire?'#2869a4':id%5<3?'#3b4548':id%5===3?'#4277a3':'#9d4342';
   let lead=line(d,'#323d3e',11)+line(d,color,8)+line(d,'#ffffff27',2);
   if(wire&&id===0&&ends.length===2)lead+=line('M136 400 Q332 438 544 400','#2869a4',7);
   lead+=r(ex-5,ey+(dest.dir<0?-6:-5),10,12,'#d7c6a9',2);
   if(!plugged)lead+=r(ex-2,ey+(dest.dir<0?4:-15),4,12,'#c7c9bd');
   const labelY=ey+dest.dir*19;
   lead+=r(ex-30,labelY-9,60,17,selected===String(id)?'#ffcd67':'#f6edd6',3)+t(ex,labelY+4,ends[id],11);
   art+=hot('data-lead="'+id+'"','Fil '+ends[id],lead+'<circle cx="'+ex+'" cy="'+ey+'" r="14" fill="transparent"/>');
 }
 if(present)ports[kind].forEach((name,i)=>{
    const {x,y,dir}=pos(kind,i);
    art+=hot('data-pin="'+i+'"','Vis de borne '+name,r(x-16,y-16,32,32,dark,4)+screw(x,y,!part.bolts[i])+r(x-18,y-dir*25-9,36,17,'#e9eadb',2)+t(x,y-dir*25+4,name,11));
 });
 if(!wire&&present&&part.step==='original')art+=hot('data-op="remove"','Tirer le loquet du rail DIN',r(307,298,67,22,'#ad7438',4)+r(319,305,43,4,'#e9bf7c'));
 if(wire&&part.step==='original')art+=hot('data-op="remove"','Prendre le conducteur 908',r(297,379,86,24,'#f3e5b6',4)+t(340,396,'908',16));
 return shell(art);
}

// Short tool animation anchored on the screw that the player actually turned.
export function screwdriver(kind,index){
  const {x,y}=pos(kind,index);
  return group(x,y,'<g class="cb-driver" aria-hidden="true" transform="rotate(-38)"><path d="M0 0V-40" stroke="#394747" stroke-width="7"/><path d="M0 -3V-38" stroke="#c7d2ca" stroke-width="4"/>'+r(-5,-52,10,17,'#b3442d',2)+r(-10,-94,20,45,'#e7b246',7)+r(-6,-89,4,34,'#af412a',2)+r(3,-89,3,33,'#ab432d',2)+'</g>');
}
export function trayPiece(wire){
  const art=wire?line('M8 35 Q18 6 40 22 T69 15','#377bb0',6)+r(5,32,8,7,'#ddddcb')+r(65,10,8,8,'#ddddcb'):mini('KM3','KM',false);
  return '<svg class="cb-sample" viewBox="0 0 75 58" aria-hidden="true">'+art+'</svg>';
}
