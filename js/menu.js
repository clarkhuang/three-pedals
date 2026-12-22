// The menu while you drive: a glass tab at the top edge. Tap it or pull it down and the game pauses behind a glass panel; tap outside, or push the panel back up, to go on.
import { DRIVE_CAMS } from './cameras.js';
const $ = s => document.querySelector(s);
export function pullDown(api, radio) {
  const tab = $('#tab'), menu = $('#menu'), box = menu.querySelector('.sheetM'), names = [...DRIVE_CAMS.map(c => c[1]), 'Film cameras'], on = () => menu.classList.contains('on');
  $('#cams').innerHTML = names.map(n => `<button class="gb" role="radio" data-v="${n}">${n}</button>`).join(''); radio($('#cams'), () => $('#cams [aria-checked=true]')?.dataset.v, v => api.view(v));
  $('#bGo').onclick = () => api.resume(); $('#bAgain').onclick = () => api.again(); $('#bBack').onclick = () => { api.act('reset'); api.resume(); }; $('#bSkip').onclick = () => { api.resume(); api.skip(); };
  menu.addEventListener('click', e => { if (e.target === menu) api.resume(); });
  // follows the finger. Pointer events, not click: a phone sends no click for a second finger, and the other thumb is steering
  const drag = (el, down) => {
    let id = null, y0 = 0, d = 0; const end = e => { if (e.pointerId !== id) return; id = null; const far = Math.abs(d) > 36, tap = e.type === 'pointerup' && Math.abs(d) < 8; box.style.cssText = ''; menu.classList.remove('drag'); if (down ? (far && e.type === 'pointerup') || tap : far && e.type === 'pointerup') down ? on() || api.pause() : api.resume(); };
    el.addEventListener('pointerdown', e => { if (id !== null || e.button || e.target.closest('input')) return; id = e.pointerId; y0 = e.clientY; d = 0; if (down) { e.preventDefault(); el.setPointerCapture(id); } });
    el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; d = down ? Math.max(0, e.clientY - y0) : Math.min(0, e.clientY - y0); if (Math.abs(d) < 8) return; if (!down && !el.hasPointerCapture(id)) el.setPointerCapture(id); const h = box.offsetHeight + box.offsetTop; menu.classList.add('drag'); box.style.transform = `translate(-50%,${down ? Math.min(0, d * 1.6 - h) : d}px)`; });
    for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, end);
  };
  drag(tab, true); drag(box, false); tab.addEventListener('click', e => { if (!e.detail) api.pause(); }); // Enter or Space on the tab
}
