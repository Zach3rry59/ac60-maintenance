// The dial, needle and legend all use the same calibration as the saved value.
export const needleAngle=bar=>-135+33.75*Math.max(0,Math.min(8,bar));

export function gauge(){
  const marks=[];
  for(let i=0;i<=40;i++){
    const a=needleAngle(i/5),major=i%5===0;
    marks.push('<path transform="rotate('+a+')" d="M0 -63v'+(major?10:4)+'" stroke="'+(i>30?'#ad3526':'#1b303a')+'" stroke-width="'+(major?2.2:1.2)+'"/>');
    if(major){
      const t=a*Math.PI/180;
      marks.push('<text x="'+44*Math.sin(t)+'" y="'+(5-44*Math.cos(t))+'">'+i/5+'</text>');
    }
  }
  return '<svg viewBox="-80 -80 160 160" aria-hidden="true">'+
    '<circle r="77" fill="#192b34"/><circle cy="-2" r="73" fill="#abbbb7"/>'+
    '<circle cy="-2" r="69" fill="#fcf5dd" stroke="#344850" stroke-width="4"/>'+
    '<g fill="#20323a" text-anchor="middle" font-size="15" font-weight="800">'+marks.join('')+
    '</g>'+
    '<g class="hl-needle"><path d="M-3 15L-1 -62L3 15Z" fill="#c33223"/>'+
    '<circle r="7" fill="#213740"/><circle r="3" fill="#ceb178"/></g>'+
    '<path d="M-60-22Q-27-76 26-57L-42-9Z" fill="#fff" opacity=".23"/></svg>';
}

export function rotor(air){
  return '<span class="hl-dial '+(air?'hl-blue':'hl-amber')+'">'+
    '<span data-zero>0</span><span class="hl-one">I</span>'+
    '<i class="hl-grip"><i></i></i></span>';
}
export function padlock(key,closed){
  const air=key==='air',face=air?'#26749a':'#bd4032',light=air?'#56accc':'#ef7353';
  return '<svg viewBox="0 0 80 96" aria-hidden="true">'+
    '<g transform="translate(0 '+(closed?15:0)+')" stroke-linecap="round" fill="none">'+
    '<path stroke="#273d43" stroke-width="12" d="M22 44V27a18 18 0 0 1 36 0v5"/>'+
    '<path stroke="#91aaa9" stroke-width="9" d="M22 44V27a18 18 0 0 1 36 0v5"/>'+
    '<path stroke="#f6f7df" stroke-width="3" d="M20 44V26a18 18 0 0 1 36 0v5"/></g>'+
    '<rect x="7" y="43" width="66" height="51" rx="8" fill="#182933"/>'+
    '<rect x="9" y="41" width="62" height="49" rx="6" fill="'+face+'"/>'+
    '<rect x="10" y="41" width="60" height="6" rx="3" fill="'+light+'"/>'+
    '<path d="M16 50v34M64 50v34" stroke="#182838" opacity=".3" stroke-width="3"/>'+
    '<rect x="22" y="50" width="36" height="17" rx="2" fill="#fbeac4"/>'+
    '<text x="40" y="63" text-anchor="middle" font-weight="900" font-size="14" fill="#1e3036">'+(air?'A02':'A01')+'</text>'+
    '<circle cx="40" cy="78" r="9" fill="#dac27d"/><path d="M40 73v10" stroke="#112632" stroke-width="4"/></svg>';
}
export function keyRing(){
  return '<svg viewBox="0 0 100 90" aria-hidden="true">'+
    '<g transform="translate(38 17) rotate(25)"><path d="M-6 10v50h12v-5h7v-7H6v-8h8v-6H6V10Z" fill="#b9c9c6" stroke="#25343c" stroke-width="3"/>'+
    '<circle r="13" fill="#e1e9e3" stroke="#25343c" stroke-width="3"/></g>'+
    '<g transform="translate(52 26) rotate(-23)"><path d="M-6 10v53H6v-5h8v-8H6v-8h7v-6H6V10Z" fill="#efb356" stroke="#39312d" stroke-width="3"/>'+
    '<circle r="16" fill="#ffc760" stroke="#453930" stroke-width="3"/><circle r="7" fill="#3c423e"/><path d="M-2 17v42" stroke="#ffe597" stroke-width="3"/></g>'+
    '<path d="M39 19a16 14 0 1 1 12 9" fill="none" stroke="#223b45" stroke-width="6"/>'+
    '<path d="M39 19a16 14 0 1 1 12 9" fill="none" stroke="#dce8df" stroke-width="3"/></svg>';
}

export function tag(){
  return '<span class="hl-tag"><i></i><strong>CONDAMNÉ</strong><small>004</small></span>';
}
export const toolArt=key=>key==='tag'?tag():key==='keys'?keyRing():padlock(key,false);
export const toolLabel={power:'Puissance',air:'Air',tag:'Étiquette',keys:'Clés 004'};
export const toolName=key=>(['power','air'].includes(key)?'Cadenas ':'')+toolLabel[key];
