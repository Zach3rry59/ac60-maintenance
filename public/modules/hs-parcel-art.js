// Articles couchés dans la caisse. Les couleurs, les références et les formats
// permettent de distinguer deux produits même en vue rapprochée sur téléphone.
function can(beer) {
  return `<g transform="rotate(${beer ? 15 : -12} 72 64)">
    <path fill="#344354" d="M38 20L45 8H99L106 20V108L98 120H46L38 108Z"/>
    <path fill="#c6d3d9" d="M40 20L46 10H98L104 20V108L97 118H47L40 108Z"/>
    <rect x="39" y="17" width="66" height="93" rx="8" fill="${beer ? '#2b7654' : '#1c8cc2'}"/>
    <ellipse cx="72" cy="12" rx="27" ry="6" fill="#798a90" stroke="#f8efdc" stroke-width="2"/>
    <ellipse cx="76" cy="12" rx="7" ry="2" fill="none" stroke="#d4d8c8" stroke-width="2"/>
    <path d="M40 71L104 48V69L40 92Z" fill="#f3d16f"/>
    <circle cx="72" cy="65" r="22" fill="${beer ? '#a92f27' : '#ffbd2d'}" stroke="#fff3cd" stroke-width="4"/>
    ${beer ? '<path fill="#f8d453" d="M72 48L76 59L88 60L79 68L82 81L72 74L62 81L65 68L56 60L68 59Z"/>' :
      '<path stroke="#fff9ca" stroke-width="3" d="M55 65H89M72 48V82M60 53L84 77M60 77L84 53"/>'}
    <path fill="#fff" opacity=".25" d="M51 19H60V107H51Z"/>
    <path fill="#131524" opacity=".28" d="M92 17L104 21V108L92 111Z"/>
    <path stroke="#fdedb8" stroke-width="3" d="M60 33H84M59 96H85"/>
  </g>`;
}
function staples(size) {
  return `<g transform="rotate(-9 72 64)">
    <path fill="#39606e" d="M13 44L33 27H132V83L111 102H13Z"/>
    <path fill="#91bfc1" d="M13 44L33 27H132L111 44Z"/>
    <path fill="#dde0c8" d="M27 33H113L105 39H20Z"/>
    <path fill="#e1dec6" d="M13 44H111V102H13Z"/>
    <path fill="${size === 8 ? '#b54626' : '#246288'}" d="M13 45H111V62H13Z"/>
    <text x="22" y="58" fill="#fff6dc" font-family="sans-serif" font-weight="bold" font-size="12">DÉDÉ · 50</text>
    <text x="19" y="91" fill="#152331" font-family="sans-serif" font-weight="bold" font-size="23">${size} mm</text>
    <path stroke="#375569" fill="none" stroke-width="3" d="M88 89V72H103V89"/>
  </g>`;
}
const articles = {
  soda:can(false), beer:can(true), staple6:staples(6), staple8:staples(8),
  sandwich:`<g transform="rotate(-14 72 64)">
    <path fill="#994e22" d="M9 65H135Q135 102 110 101H37Q8 102 9 65Z"/>
    <path fill="#fbb452" d="M10 73H134Q128 94 109 94H29Q13 92 10 73Z"/>
    <path fill="#9d371e" d="M9 63H135V76L105 80L20 77Z"/>
    <path fill="#84a133" d="M7 67L14 76L22 69L32 75L45 68L111 72L122 67L136 73L138 58H6Z"/>
    <path fill="#ca7232" d="M9 61Q7 27 38 26H104Q136 25 135 61Z"/>
    <path fill="#ffb951" d="M9 54Q12 26 40 26H102Q131 26 135 54Z"/>
    <path d="M28 47L36 34M99 48L105 34M113 49L118 42" stroke="#ffe2a0" stroke-width="6" stroke-linecap="round"/>
    <path fill="#f4e4c4" d="M43 23H99L95 99L46 105L41 95Z"/>
    <path fill="#b13a22" d="M44 34H98L96 42H44ZM45 78H95V85H45Z"/>
    <path fill="#ba824a" d="M43 88L95 90V100L46 105Z"/>
    <text x="70" y="65" text-anchor="middle" fill="#1e5448" font-family="sans-serif" font-size="14" font-weight="900">MOMO</text>
  </g>`,
  soap:`<g transform="rotate(13 72 64)">
    <rect x="16" y="38" width="112" height="71" rx="22" fill="#aa4a56"/>
    <rect x="13" y="26" width="112" height="71" rx="22" fill="#ec91a4"/>
    <rect x="23" y="34" width="91" height="53" rx="15" fill="none" stroke="#ffced0" stroke-width="5"/>
    <text x="69" y="68" text-anchor="middle" font-family="serif" font-size="19" font-weight="bold" fill="#953e5a">SAVON</text>
  </g>`,
  fuse:`<g transform="rotate(-18 72 64)">
    <rect x="11" y="36" width="122" height="59" rx="8" fill="#163a49"/>
    <rect x="13" y="33" width="118" height="54" rx="7" fill="#54879b" stroke="#add7e2" stroke-width="2"/>
    <rect x="24" y="42" width="96" height="36" fill="#f3f1de" rx="4"/>
    <path d="M24 45H40V76H24ZM104 45H120V76H104Z" fill="#79919c"/>
    <path stroke="#e1eef5" stroke-width="5" d="M24 51H40M104 51H120"/>
    <path stroke="#415c6a" stroke-width="4" d="M24 72H40M104 72H120"/>
    <path stroke="#e67f23" stroke-width="5" d="M46 42V78M98 42V78"/>
    <text x="72" y="68" text-anchor="middle" fill="#163a49" font-family="sans-serif" font-size="21" font-weight="900">Q2</text>
  </g>`,
  smokes:`<g transform="rotate(-13 72 64)">
    <path fill="#934728" d="M36 17H104L113 26V117H46L36 109Z"/>
    <path fill="#ffeac4" d="M36 17H104V109H36Z"/>
    <path fill="#a63726" d="M36 17H104V53L70 68L36 53Z"/>
    <path fill="#56231e" d="M36 39H104V42H36Z"/>
    <path fill="#402a28" d="M41 78H99V104H41Z"/>
    <path stroke="#dfcfac" stroke-width="3" d="M48 86H93M48 92H93M54 98H85"/>
  </g>`,
  board:`<g transform="rotate(11 72 64)">
    <path fill="#955127" d="M9 25H131L137 35V107H17L9 99Z"/>
    <path d="M15 102H133" stroke="#edb86f" stroke-width="3" stroke-dasharray="3"/>
    <path fill="#e3a860" d="M9 25H131V98H9Z"/>
    <path stroke="#a26738" stroke-width="2" d="M49 25V98M93 25V98"/>
    <path stroke="#fde3ae" stroke-width="12" d="M8 61H132"/>
  </g>`,
  tarp:`<g transform="rotate(-11 72 64)">
    <rect x="20" y="25" width="111" height="78" rx="22" fill="#27605e"/>
    <rect x="18" y="25" width="113" height="52" rx="19" fill="#448d7d"/>
    <path stroke="#77af95" stroke-width="7" d="M32 37H121"/>
    <path fill="#e8b979" d="M48 25H64V103H48ZM96 25H112V103H96Z"/>
    <ellipse fill="#71b39a" cx="25" cy="64" rx="17" ry="39"/>
    <ellipse fill="#204340" cx="25" cy="64" rx="10" ry="26"/>
    <ellipse fill="#548878" cx="25" cy="64" rx="6" ry="16"/>
    <path fill="#291e19" d="M46 63H66V78H46ZM94 63H114V78H94Z"/>
  </g>`,
  measure:`<g transform="rotate(-24 72 64)">
    <rect x="10" y="46" width="124" height="48" rx="7" fill="#b46914"/>
    <rect x="10" y="38" width="124" height="27" rx="7" fill="#ffd663"/>
    <path stroke="#55361a" stroke-width="3" d="M12 45H130" stroke-dasharray="2 7"/>
    <path stroke="#ffcc58" stroke-width="5" d="M15 72H129M15 84H129"/>
    <circle cx="23" cy="53" r="5" fill="#614534"/>
    <text x="65" y="60" font-size="14" font-family="sans-serif" font-weight="bold" fill="#51351a">2 m</text>
  </g>`
};

export const articleArt = kind => '<svg viewBox="0 0 144 128" aria-hidden="true">' + articles[kind] + '</svg>';
