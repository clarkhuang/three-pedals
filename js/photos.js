// Full-screen viewer for Porsche's own configurator pictures of the three builds.
import { CARS, ORDER } from './specs.js'; import { BASE } from './world.js';
const VIEWS = ['Front three-quarter', 'Side', 'Rear three-quarter', 'From above', 'Front', 'Rear', 'Front wheel', 'Cockpit', 'Front seats', 'Rear seats'];
export const LINKS = { t: 'https://porsche-code.com/PVGSCC12', s: 'https://configurator.porsche.com/en-US/mode/model/9921A2?options=1H.Q1J.4D3.3FE.8IU.FZ1.2UH.0I2.KA6.7Y8.QK3.9VL.AX.3UG.G0W.6RD.00480.', g: 'https://porsche-code.com/PVKA5UT6' };
const PAINT = { t: 'your build, Jet Black Metallic', s: 'Ice Grey Metallic', g: 'your build, Vanadium Grey Metallic' };
export const photo = (id, i, small) => `${BASE}photos/${id}${i}${small ? 's' : ''}.webp`;
export function initPhotos() {
  const $ = s => document.querySelector(s), box = $('#pics'), im = $('#phI'); let car = 't', i = 0, back = null, x0 = null;
  $('#phC').innerHTML = ORDER.map(id => `<button role="radio" data-v="${id}">${CARS[id].name}</button>`).join('');
  $('#phT').innerHTML = VIEWS.map((v, k) => `<button data-i="${k}" aria-label="${v}"><img alt="" width="320" height="180"></button>`).join('');
  const draw = () => {
    im.src = photo(car, i); im.alt = `${CARS[car].name}, ${VIEWS[i].toLowerCase()}`; $('#phN').textContent = VIEWS[i]; $('#phS').textContent = `${CARS[car].name}, ${PAINT[car]}${i > 6 ? '' : car === 's' ? '. Recoloured from Porsche’s Vanadium Grey picture, satin film added' : '. Satin film added to Porsche’s picture'}`; $('#phL').href = LINKS[car];
    for (const b of $('#phC').children) { b.setAttribute('aria-checked', b.dataset.v === car); b.tabIndex = b.dataset.v === car ? 0 : -1; }
    [...$('#phT').children].forEach((b, k) => { b.setAttribute('aria-current', k === i); b.firstChild.src = photo(car, k, 1); }); $('#phT').children[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); new Image().src = photo(car, (i + 1) % VIEWS.length);
  };
  const step = d => { i = (i + d + VIEWS.length) % VIEWS.length; draw(); }, swap = d => { car = ORDER[(ORDER.indexOf(car) + d + 3) % 3]; draw(); };
  const open = (id = car, k = 0) => { car = id; i = k; back = document.activeElement; draw(); box.classList.add('on'); $('#phX').focus({ preventScroll: true }); }, close = () => { box.classList.remove('on'); back?.focus?.({ preventScroll: true }); };
  $('#phC').onclick = e => { const b = e.target.closest('button'); if (b) { car = b.dataset.v; draw(); } }; $('#phT').onclick = e => { const b = e.target.closest('button'); if (b) { i = +b.dataset.i; draw(); } };
  $('#phP').onclick = () => step(-1); $('#phF').onclick = () => step(1); $('#phX').onclick = close;
  im.onpointerdown = e => { x0 = e.clientX; }; im.onpointerup = e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) step(e.clientX < x0 ? 1 : -1); x0 = null; };
  addEventListener('keydown', e => { if (!box.classList.contains('on')) return; const inCars = $('#phC').contains(document.activeElement), f = { Escape: close, ArrowRight: () => inCars ? swap(1) : step(1), ArrowLeft: () => inCars ? swap(-1) : step(-1), ArrowDown: () => swap(1), ArrowUp: () => swap(-1) }[e.key]; e.stopImmediatePropagation(); if (f) { e.preventDefault(); f(); if (inCars && e.key !== 'Escape') $('#phC [aria-checked=true]').focus(); } }, true);
  return open;
}
