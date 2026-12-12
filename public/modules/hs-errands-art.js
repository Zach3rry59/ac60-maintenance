import {atelierIcon} from './ac60-icons.js';

// Les deux enseignes et le panier sont propres au quartier. Les produits
// gardent leur silhouette une fois sortis du carton ou rangés en poche.
const drawings = {
  basket: '<path d="M5 18h38l-4 21H9Z" fill="#ffb23f"/><path d="M13 18 21 7m14 11L27 7" fill="none" stroke-width="4"/><path d="M3 17h42v6H3Z" fill="#ffe392"/><path d="M16 28v6m8-6v6m8-6v6"/>',
  momo: '<path d="M8 16h32v24H8Z" fill="#f3dc9e"/><path d="M13 40V26h9v14m5-13h9v8h-9Z" fill="#8ad6b9"/><path d="M7 8h34l4 9q0 10-10 4-6 6-11 0-5 6-11 0Q3 27 3 17Z" fill="#fff3cd"/><path d="M13 19 15 9h6l-1 11q-5 5-7-1m15 1L27 9h6l2 10q-2 6-7 1Z" stroke="none" fill="#e95740"/>',
  dede: '<path d="M7 35 33 9l7 7-26 26Z" fill="#eb9346"/><path d="m23 10 5-5 15 15-6 6-9-9-9 5-3-3Z" fill="#b9dbe0"/><path d="m22 13-7-6 1 8-7 2-4-7Q1 23 14 25l16 16q8 6 11-5l-17-16Z" fill="#ffe297"/><circle cx="35" cy="36" r="2" fill="#1d2730"/>'
};

export function illustration(parent, kind) {
  const shape = drawings[kind];
  parent.insertAdjacentHTML('afterbegin', shape ?
    '<svg class="ui-icon ui-item" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="#1b2c2d" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">' + shape + '</g></svg>' :
    atelierIcon(kind === 'bill' ? 'cash' : kind));
  parent.firstElementChild.classList.add('he-art');
}
