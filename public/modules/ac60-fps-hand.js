// First-person view models. Like the figurines, the work glove uses broad
// bevels and a moulded silhouette. Display values are drawn by the actual meter.
const paint=`<defs>
  <linearGradient id="fh-workwear" x2=".82" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#6b9b87"/><stop offset=".42" stop-color="#3e746a"/><stop offset="1" stop-color="#1b4c4a"/></linearGradient>
  <linearGradient id="fh-glove" x1="0" x2=".85" y1="0" y2="1"><stop stop-color="#d7a867"/><stop offset=".34" stop-color="#c49354"/><stop offset=".68" stop-color="#a97747"/><stop offset="1" stop-color="#79503a"/></linearGradient>
  <linearGradient id="fh-rubber" x2=".74" y2=".86"><stop stop-color="#52615b"/><stop offset=".55" stop-color="#394943"/><stop offset="1" stop-color="#243636"/></linearGradient>
  <linearGradient id="fh-yellow" x2=".86" y2=".65"><stop stop-color="#ffcf63"/><stop offset=".42" stop-color="#e9b749"/><stop offset="1" stop-color="#a97734"/></linearGradient>
  <linearGradient id="fh-vat" x2="1" y2=".36"><stop stop-color="#e16e51"/><stop offset=".4" stop-color="#bc513f"/><stop offset="1" stop-color="#833c34"/></linearGradient>
  <linearGradient id="fh-lcd" x2=".85" y2="1"><stop stop-color="#dee4bf"/><stop offset="1" stop-color="#a1b695"/></linearGradient>
  <linearGradient id="fh-screen" x2="1" y2="1"><stop stop-color="#3e776b"/><stop offset="1" stop-color="#194543"/></linearGradient>
</defs>`;
const sleeve=`
  <path fill="url(#fh-workwear)" stroke="#294d47" stroke-width="2" d="M296 240 232 159q-8-7-21-5l-41 28q-7 6-7 16l33 43z"/>
  <path fill="#28584f" d="m205 175 15-10 66 75h-13z"/>
  <path fill="#87ab93" opacity=".8" d="m175 183 8-7 19 18-31 13-5-7z"/>
  <path fill="#c4c6a9" d="m193 224 54-41 4 5-54 42z"/>
  <path fill="url(#fh-rubber)" d="m161 181 43-34q5-4 9 2l12 15q2 4-2 8l-43 33q-5 3-9-2l-12-15q-2-4 2-7z"/>
  <path fill="#66776b" d="m164 182 42-32 3 3-43 33z"/>`;
const grip=`
  <path fill="url(#fh-glove)" stroke="#79533c" stroke-width="2" d="M173 189q-15-9-24-24l-12-28q-2-8 3-16l17-21q5-6 10-2l13 7 28 27q9 8 8 18l-3 15-29 23q-6 4-11 1z"/>
  <path fill="#ad8452" d="m181 180 20-23 13-8-3 15-28 23-5 1z"/>
  <path fill="none" stroke="#e9bd7a" stroke-width="3" stroke-linecap="round" d="m150 132 7-14m35 45 12-10"/>`;
const leatherTips=`
  <path fill="url(#fh-glove)" stroke="#825f42" stroke-width="1.7" d="M158 120q-12-14-19-9-5 3-4 9l8 13q6 9 14 6 6-3 1-12zm6 16q-11-9-18-4-4 5 0 11l9 9q7 6 12 1 4-3 1-10zm3 18q-8-8-14-4-5 5-2 10l10 9q7 4 11-2 2-4-5-13z"/>
  <path fill="#e1af6c" d="M140 112q6-4 14 7l-4 2q-5-7-10-6zm9 21q6-2 12 3l-2 3-10-3z"/>`;
const hand=`
  <path fill="url(#fh-glove)" stroke="#82593e" stroke-width="2.3" d="M180 190q-17 1-30-10l-18-14q-7-5-11-13l-12-31q-4-12 1-21 4-9 13-11l7 1-10 12q-4 5-2 10l6 12 12 8 18 2q8-2 9-9l-3-7-14-6q-6-3-6-8 1-7 8-8l13 2q21 5 30 18l20 28 1 17-28 25z"/>
  <path fill="#ddae71" d="M115 96q4-6 12-4l-10 11q-5 7-2 13l8 13-10-8q-8-17 2-25z"/>
  <path fill="#785c42" opacity=".65" d="m123 126 12 10 20 2q11-1 13-11l5 8q-4 14-17 14-22-1-33-14z"/>
  <path fill="none" stroke="#dfae70" stroke-width="2" d="M178 180q15-9 24-24m-50 13q7-11 11-23"/>
  <path fill="url(#fh-rubber)" d="m183 139 8 6q4 4 0 9l-9 10q-4 4-8 0l-4-5q-5-5 0-10l8-10q3-3 5 0z"/>`;
const multimeter=`<g transform="rotate(-7 149 108)">
  <path fill="#654e35" stroke="#443e31" stroke-width="2" d="m116 22 60-1 9 9-2 116-7 15-59 2-8-7 1-125z"/>
  <path fill="url(#fh-yellow)" d="M118 19h53q6 0 8 7l-1 116q0 11-8 14l-49 2q-8 0-10-10V34q0-12 7-15z"/>
  <path fill="#f3d37b" d="M119 22h48l1 3-44 1q-8 0-9 10l-1 83-2-81q0-13 7-16z"/>
  <path fill="url(#fh-rubber)" d="M122 28h46q5 0 5 5v111q0 6-6 6h-46q-5-1-5-7l1-109q0-6 5-6z"/>
  <rect x="117.5" y="33.5" width="56" height="43" rx="3.3" fill="#122927"/>
  <rect x="119.3" y="35" width="52.5" height="39.2" rx="2" fill="url(#fh-lcd)"/>
  <path fill="#eff3d4" opacity=".56" d="m120 36 29 0-22 37h-7z"/>
  <g fill="#263e30" font-family="ui-monospace,monospace">
    <text data-hand-range x="123" y="44.6" font-size="7.5">V ⎓</text>
    <text data-hand-display x="146" y="66" text-anchor="middle" font-size="15" font-weight="700">—</text>
  </g>
  <path fill="#84977c" d="M165 38h4v3h-4zm4 1h1v1h-1z"/>
  <path fill="#a3a996" d="M124 79h9v3h-9zm14 0h9v3h-9zm15 0h10v3h-10z"/>
  <circle cx="145" cy="105" r="20" fill="#263832"/><circle cx="145" cy="104" r="17" fill="#586960"/>
  <path fill="#bdc0aa" d="m141 91 5 1 7 26-5 1z"/><path fill="#d2a856" d="m143 87 2-6 2 6z"/>
  <g fill="#efead9" font-family="Arial,sans-serif" font-size="5" font-weight="bold" text-anchor="middle">
    <text x="128" y="128">COM</text><text x="165" y="128">VΩ</text>
  </g>
  <circle cx="128" cy="135" r="7.5" fill="#829086"/><circle cx="165" cy="135" r="7.5" fill="#c34e3d"/>
  <path d="M128 135v8c0 3-2 5-6 7l-6 4" fill="none" stroke="#192722" stroke-width="6.6" stroke-linecap="round"/>
  <path d="M165 135v8c0 3 2 5 6 7l6 4" fill="none" stroke="#b53e32" stroke-width="6.6" stroke-linecap="round"/>
  <path d="M127 134v9m37-9v9" fill="none" stroke="#e9e3be" opacity=".58" stroke-width="1.3"/>
  <circle data-hand-socket="black" cx="115" cy="155" r="2.8" fill="#293735"/>
  <circle data-hand-socket="red" cx="178" cy="155" r="2.8" fill="#a74838"/>
</g>`;
const vat=`<g transform="rotate(-19 150 113)">
  <path fill="#899b93" stroke="#54665f" stroke-width="1.4" d="m130 50 1-35 3-7 1 7-1 35z"/>
  <path fill="#e2e8ce" d="m132 17 1-4-1 37h-1z"/>
  <path fill="url(#fh-vat)" stroke="#693f33" stroke-width="1.8" d="M126 45h13l2 31 7 13-1 57q-1 11-11 14-10-1-12-11l-2-62 4-11z"/>
  <path fill="#7e4235" d="M119 77h26q4 0 4 6l-2 3h-29l-2-4q0-4 3-5z"/>
  <path fill="#333f3c" d="M126 93h17v44h-17z"/>
  <g fill="#d0bd8e"><circle cx="131" cy="100" r="2"/><circle cx="131" cy="108" r="2"/><circle cx="131" cy="116" r="2"/><circle cx="131" cy="124" r="2"/></g>
  <path stroke="#b5bea9" stroke-width="1.5" d="M135 100h5m-5 8h5m-5 8h5m-5 8h5"/>
  <path fill="#bac9bc" d="m159 59 1-40 3-7 1 8-1 39z"/>
  <path fill="url(#fh-rubber)" stroke="#3c4840" stroke-width="2" d="M154 55h13l3 36 4 14-2 48q-1 10-9 10-9 0-11-11l-2-51 4-10z"/>
  <path fill="#62766b" d="M147 91h27l2 6-30 1z"/>
  <path fill="none" stroke="#774338" stroke-width="4" d="M136 158q-9 44 24 48t22 32"/><path fill="none" stroke="#34453e" stroke-width="4" d="M163 158q25 29 4 55"/>
</g>`;
const tablet=`<g transform="rotate(-15 150 110)">
  <path fill="#344c46" stroke="#1b322e" stroke-width="3" d="M96 35q0-10 10-10l76 1q8 1 8 10l-3 104q0 10-9 12l-78-2q-10-1-10-11z"/>
  <path fill="#657b6f" d="m99 32 79 1q6 0 6 7l-2 97-84-1z"/>
  <path fill="url(#fh-screen)" d="m103 37 75 1-2 93-78-1z"/>
  <g font-family="system-ui,sans-serif"><text x="111" y="53" fill="#e3e8cd" font-weight="750" font-size="10">GMAO</text><text x="110" y="68" fill="#abcab8" font-size="6">Ordre de travail</text></g>
  <path fill="#8fb3a0" d="m111 78 43 1v3h-43zm-1 11 56 1v3h-56zm0 10 51 1v3h-52z"/>
  <rect x="110" y="111" width="31" height="9" rx="3" fill="#d8ae5d"/>
  <circle cx="137" cy="142" r="2.4" fill="#a2aaa0"/>
</g>`;

export function renderFpsHand(slot=1){
  const tool=Number(slot);
  const item=tool===2?multimeter:tool===3?vat:tool===4?tablet:'';
  const viewBox=tool===2?'94 12 117 154':'25 0 255 220';
  return `<svg class="fps-hand-model" aria-hidden="true" focusable="false" viewBox="${viewBox}" preserveAspectRatio="xMaxYMax meet" xmlns="http://www.w3.org/2000/svg">${paint}${sleeve}${item?grip+item+leatherTips:hand}</svg>`;
}

// SVG client geometry includes its viewBox, tilt, any CSS transform during
// the draw animation, and the handset or desktop layout.
export function handJacks(host){
  const result={};
  for(const node of host.querySelectorAll('[data-hand-socket]')){
    const r=node.getBoundingClientRect();
    result[node.dataset.handSocket]={x:r.left+r.width/2,y:r.top+r.height/2};
  }
  return result;
}
