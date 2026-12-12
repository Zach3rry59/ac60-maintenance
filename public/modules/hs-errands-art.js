// Silhouettes du rayon et des objets remis. Un dessin n’ajoute rien au stock.
const drawings = {
  sandwich: [
    ['#e1a355','M5 31Q5 39 15 39H49Q58 39 59 31Z'],
    ['#94b653','M5 29L13 24L26 27L36 24L49 26L60 23L57 32L47 30L42 34L34 30L26 32L16 29L6 32Z'],
    ['#cb5434','M8 23H56V28H8Z'],
    ['#f5bf69','M5 22Q6 10 18 9L46 8Q58 9 59 22Z'],
    ['none','M16 12L19 17M28 11L31 16M40 11L43 16'],
    ['#fff0c7','M16 22L37 29L50 22L43 41H21Z'],
  ],
  soda: [
    ['#c5cfc4','M21 5H43V42H21Z'],
    ['#ca5538','M22 8H42L45 13V36L41 40H23L19 36V13Z'],
    ['#ffda79','M19 22L45 13V23L19 32Z'],
    ['#fbfbdb','M31 15L37 17L32 22L36 25L26 33L29 26L25 22Z'],
  ],
  soap: [
    ['#b2d8d0','M8 18L41 10L56 18V32L22 40L8 32Z'],
    ['#f8ead2','M8 18L41 10L56 18L22 26Z'],
    ['#5babab','M22 26L56 18V32L22 40Z'],
    ['#fae2ad','M21 15L33 12L47 21V34L35 37V23Z'],
  ],
  board: [
    ['#c28b4f','M6 22L38 8L57 16V28L26 42L6 34Z'],
    ['#f3c683','M6 22L38 8L57 16L26 30Z'],
    ['#ad7045','M26 30L57 16V28L26 42Z'],
    ['none','M6 28L26 36L57 22M21 16L40 24V36'],
  ],
  tarp: [
    ['#447b93','M4 13L46 8L58 17V33L17 39L4 29Z'],
    ['#8bbcc2','M4 13L46 8L58 17L17 23Z'],
    ['#2b5069','M17 23L58 17V33L17 39Z'],
    ['#dd9956','M16 12L22 11L34 20V37L28 38V21ZM36 9L41 8L53 17V34L47 35V19Z'],
    ['none','M21 29L55 24M21 33L55 28'],
  ],
  measure: [
    ['#f8c059','M9 34L17 39L34 10L27 6ZM30 13L48 34L54 28L34 6L27 6Z'],
    ['#ec9141','M9 29H54V37H9Z'],
    ['none','M16 30V34M22 30V32M28 30V34M34 30V32M40 30V34M46 30V32'],
  ],
  parcel: [
    ['#bb7c41','M7 11L39 5L57 13V36L25 43L7 35Z'],
    ['#f4c679','M7 11L39 5L57 13L25 20Z'],
    ['#dcaa62','M25 20L57 13V36L25 43Z'],
    ['#fae4a4','M20 9L27 8L45 16V25L38 26V17Z'],
    ['#fff1c8','M30 30L42 27V35L30 37Z'],
  ],
  bill: [
    ['#afc6db','M3 11H61V37H3Z'],
    ['#7494ae','M8 16H56V32H8Z'],
    ['#edf1ce','M18 18H27V24H20V28H27V31H17V22H24V21H18ZM31 18H41V31H31ZM34 21V28H38V21Z'],
  ],
};
for (const n of [6,8]) drawings['staple'+n] = [
  ['#ddd9c8','M7 13L42 9L55 15V37L19 41L7 35Z'],
  [n === 6 ? '#de7630' : '#609e97','M19 19L55 15V37L19 41Z'],
  ['#eee9d9','M25 33V24L42 22V31H39V26L28 27V33Z'],
  ['none','M7 13L19 19M12 20V35'],
];

export function illustration(parent, kind) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox','0 0 64 48');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','he-art');
  for (const [fill,d] of drawings[kind]) {
    const path = document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('fill',fill);
    path.setAttribute('d',d);
    svg.append(path);
  }
  parent.prepend(svg);
}
