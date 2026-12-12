// Pictogrammes communs à la ceinture et au téléphone.
const strokes = {
  cash:'M2 5h20v13H2zM5 8h1m12 7h1M5 21h14M15 11.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 5h4M11 19h2',
  inventory:'M5 6h14l2 5v10H3V11zM8 6V3h8v3M3 12h18M10 11v4h4v-4',
  rain:'M5 15a4 4 0 0 1 .5-8 6 6 0 0 1 11.7 1A4 4 0 0 1 19 16M9 14l-2 4m7-3-3 6m6-3-1 2',
  pause:'M7 4h3v16H7zM14 4h3v16h-3z',
  hand:'M6 13V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v6-4a1.5 1.5 0 0 1 3 0v6l1-2q2-3 3 0l-3 7-3 4H9l-6-9q0-3 3 0Z',
  badge:'M4 5h16v16H4zM10 2h4v5h-4zM7 17q2-4 5 0m3-5h2m-2 3h2M11 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  sign:'M3 3h18v12H3zM12 15v7m-5-13h10m-3-3 3 3-3 3',
  paper:'M5 2h9l5 5v15H5zM14 2v5h5M8 11h8m-8 4h8m-8 4h4',
  book:'M2 5q6-3 10 1 4-4 10-1v15q-6-3-10 1-4-4-10-1zM12 6v15',
  bottle:'M10 3h4v5l3 5v8H7v-8l3-5zM8 14h8m-8 4h8',
  messages:'M3 4h18v13H9l-5 4v-4H3zM7 9h10m-10 4h6',
  contacts:'M6 4h14v16H6zM3 8h3m-3 4h3m-3 4h3M10 16q3-5 6 0M15 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  missions:'M5 4h14v17H5zM9 2h6v5H9zM8 13l3 3 5-6',
  parcel:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M8 5l8 5v4',
  meter:'M5 2h14v20H5zM8 5h8v4H8zM15 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 15l2-2',
  driver:'M4 16l7-7 4 4-7 7-4 1zM13 11l8-8',
  lock:'M5 10h14v11H5zM8 10V6a4 4 0 1 1 8 0v4m-4 4v3',
  back:'M15 5l-7 7 7 7',
  empty:'M10 13h4'
};
export function icon(name){
  const node=document.createElementNS('http://www.w3.org/2000/svg','svg');
  node.setAttribute('viewBox','0 0 24 24');
  node.setAttribute('aria-hidden','true');
  node.setAttribute('class','hh-icon');
  const path=document.createElementNS(node.namespaceURI,'path');
  path.setAttribute('d',strokes[name]??strokes.parcel);
  node.append(path);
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
