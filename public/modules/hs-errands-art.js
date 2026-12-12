import {atelierIcon} from './ac60-icons.js';

// Le billet de Jo est le seul dessin de dialogue. Les articles et le rayon
// réutilisent les illustrations de l’inventaire et des raccourcis.
export function illustration(parent, kind) {
  parent.insertAdjacentHTML('afterbegin', atelierIcon(kind === 'bill' ? 'cash' : kind));
  parent.firstElementChild.classList.add('he-art');
}
