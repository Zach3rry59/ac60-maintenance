import {itemIcon} from './ac60-icons.js';

export function icon(name){
  const box=document.createElement('template');
  box.innerHTML=itemIcon(name);
  const node=box.content.firstElementChild;
  node.classList.add('hh-icon');
  return node;
}

// Le dessin s'arrête sous les boutons. Les fissures restent sur le pourtour.
export const wallpaper=`<svg aria-hidden="true" viewBox="0 0 320 158" preserveAspectRatio="xMidYMax slice">
  <circle fill="#ffdd86" cx="239" cy="68" r="37"/>
  <path fill="#50616a" d="M0 54 62 32 156 85 231 63 320 26V160H0"/>
  <path fill="#324748" d="M0 98 115 56 196 94 320 71V160H0"/>
  <path fill="#253b3c" d="M0 115 320 99V160H0"/>
  <g stroke="#223134" stroke-linejoin="round" stroke-width="3">
    <path d="M75 122V60q0-19 25-19h85q26 0 31 21l8 47q3 13-9 13z" fill="#ffefc8"/>
    <path fill="#c36345" d="M75 93h146l3 15H75z"/>
    <path fill="#609293" d="M85 65h29v54H85zM127 62h41v22h-41zM183 62h23l4 22h-27z"/>
    <path d="M146 62v22m-39 6v6m116 17 33 8h-38m31-3v12M93 41V24m-10-6 20 9" fill="none"/>
    <circle cx="153" cy="121" r="13" fill="#202c33"/><circle cx="153" cy="121" r="7" fill="#dad0b9"/>
  </g>
  <path fill="#16292a" d="M0 131l128-3 44 7 148-16v40H0"/>
  <path stroke="#adbaa8" d="M8 43h38M232 18h47m-38 4h23M24 128h34m149 10h55"/>
</svg>`;
export const glass=`<svg aria-hidden="true" class="hh-glass" viewBox="0 0 330 550" preserveAspectRatio="none">
  <path d="M0 22l18 11 3 9 11 7-5 13 8 13-17 36 2 15-19 44M32 49l16-10 9 3 20-20 19-4 12-18M48 39 38 25l2-9-9-16M27 62 14 67 0 59M35 75l4 3 4 11m287 364-15 18-6-1-18 17 3 6-29 12-9 12-40 7-18 26m96-57 9 12 3 26-7 19m4-45 27 3m-39-21-19-7-8-13m51 4 15 9"/>
</svg>`;
