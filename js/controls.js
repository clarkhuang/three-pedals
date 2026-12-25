// Keyboard bindings: what each key does, the presets, and the dialog that changes them. Two keys per action, by physical key (KeyboardEvent.code).
export const ACTIONS = [['left', 'Steer left'], ['right', 'Steer right'], ['gas', 'Accelerate'], ['brake', 'Brake'], ['up', 'Shift up'], ['down', 'Shift down, and into reverse'], ['cam', 'Change camera'], ['cine', 'Film cameras'], ['box', 'Easy or manual'], ['reset', 'Back on the road'], ['pause', 'Pause'], ['hud', 'Hide the display']];
const REST = { cam: ['KeyC'], cine: ['KeyV'], box: ['KeyM'], reset: ['KeyR'], pause: ['KeyP'], hud: ['KeyH'] };
export const PRESETS = {
  classic: { name: 'WASD', sub: 'E and Q shift. The arrow keys drive too.', k: { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], gas: ['KeyW', 'ArrowUp'], brake: ['KeyS', 'ArrowDown'], up: ['KeyE', 'ShiftLeft'], down: ['KeyQ'], ...REST } },
  arrows: { name: 'Arrow keys', sub: 'Right hand drives. A and Z shift with the left.', k: { left: ['ArrowLeft'], right: ['ArrowRight'], gas: ['ArrowUp'], brake: ['ArrowDown', 'Space'], up: ['KeyA'], down: ['KeyZ'], ...REST } },
  paddles: { name: 'WASD, arrows shift', sub: 'Left hand drives. Up and down arrows shift, like a sequential lever.', k: { left: ['KeyA'], right: ['KeyD'], gas: ['KeyW'], brake: ['KeyS', 'Space'], up: ['ArrowUp'], down: ['ArrowDown'], ...REST } },
  split: { name: 'Split hands', sub: 'Left hand steers with A and D and shifts with W and S. Right hand has the pedals on the arrows.', k: { left: ['KeyA'], right: ['KeyD'], gas: ['ArrowUp'], brake: ['ArrowDown', 'Space'], up: ['KeyW'], down: ['KeyS'], ...REST } },
};
const copy = k => Object.fromEntries(ACTIONS.map(([a]) => [a, [k[a]?.[0] ?? null, k[a]?.[1] ?? null]]));
const saved = () => { try { return JSON.parse(localStorage.getItem('3p-keys')); } catch { return null; } };
const old = saved();
export const bind = { preset: old?.preset ?? 'classic', keys: copy(PRESETS[old?.preset]?.k ?? old?.keys ?? PRESETS.classic.k) }; // a saved preset follows changes to that preset; only your own keys are read back
let map; const index = () => { map = {}; for (const [a] of ACTIONS) for (const c of bind.keys[a]) if (c) map[c] = a; }; index();
export const actionOf = code => map[code];
const NAMES = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Left Alt', AltRight: 'Right Alt', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Backquote: '`', Minus: '-', Equal: '=' };
let layout = null; navigator.keyboard?.getLayoutMap?.().then(m => { layout = m; tell(); }).catch(() => {}); // so an AZERTY board shows its own letters
export const keyName = c => !c ? '' : NAMES[c] ?? (/^Key/.test(c) ? layout?.get(c)?.toUpperCase() ?? c.slice(3) : c.replace(/^Digit/, '').replace(/^Numpad/, 'Num '));
export const first = a => keyName(bind.keys[a].find(Boolean)) || 'no key';
export function hint() { const d = ['gas', 'left', 'brake', 'right'].map(first).join(' '); return document.body.classList.contains('easy') ? `${first('left')} and ${first('right')} steer. The car does the rest. Hold ${first('brake')} to stop and back up. ${first('box')} for manual, ${first('cam')} changes camera, ${first('reset')} resets.` : `${d} to drive. ${first('up')} shifts up, ${first('down')} shifts down, and into reverse once stopped. ${first('box')} for Easy, ${first('cam')} changes camera, ${first('cine')} hands it to the film crew, ${first('reset')} resets.`; }
const subs = []; export const onKeys = f => { subs.push(f); f(); }; const tell = () => subs.forEach(f => f());
const commit = () => { index(); try { localStorage.setItem('3p-keys', JSON.stringify(bind)); } catch { /* private mode */ } tell(); };
export function use(id) { bind.preset = id; bind.keys = copy(PRESETS[id].k); commit(); }
// gives a key to an action and takes it from whichever action had it; returns that action
export function assign(a, slot, code) { const was = map[code]; if (was) bind.keys[was] = bind.keys[was].map(c => c === code ? null : c); bind.keys[a][slot] = code; bind.preset = 'custom'; commit(); return was && was !== a ? was : null; }
export function clear(a, slot) { bind.keys[a][slot] = null; bind.preset = 'custom'; commit(); }

export function initControls() {
  const D = document.querySelector('#ctlD'), pre = D.querySelector('#ctlP'), rows = D.querySelector('#ctlR'), say = D.querySelector('#ctlS'); let wait = null;
  const label = a => ACTIONS.find(q => q[0] === a)[1];
  const draw = () => {
    pre.innerHTML = Object.entries(PRESETS).map(([id, p]) => `<button type="button" role="radio" data-p="${id}" aria-checked="${bind.preset === id}">${p.name}</button>`).join('') + (bind.preset === 'custom' ? '<button type="button" role="radio" aria-checked="true" data-p="">Your own</button>' : '');
    rows.innerHTML = ACTIONS.map(([a, n], i) => `${i === 6 ? '<h3>Everything else</h3>' : ''}<div class="kr"><span>${n}</span>${[0, 1].map(s => { const c = bind.keys[a][s], w = wait && wait[0] === a && wait[1] === s; return `<button type="button" class="key${w ? ' wait' : ''}${c ? '' : ' none'}" data-a="${a}" data-s="${s}" aria-label="${n}, ${s ? 'second' : 'first'} key: ${w ? 'press a key' : keyName(c) || 'not set'}">${w ? 'Press a key' : keyName(c) || 'Add'}</button>`; }).join('')}</div>`).join('');
  };
  const base = () => { say.textContent = bind.preset === 'custom' ? 'Your own keys. Pick a preset to start again.' : PRESETS[bind.preset].sub; };
  const focus = (a, s) => rows.querySelector(`[data-a="${a}"][data-s="${s}"]`)?.focus();
  pre.onclick = e => { const b = e.target.closest('[data-p]'); if (!b?.dataset.p) return; wait = null; use(b.dataset.p); draw(); base(); pre.querySelector(`[data-p="${bind.preset}"]`).focus(); };
  rows.onclick = e => { const b = e.target.closest('.key'); if (!b) return; const { a, s } = b.dataset; wait = [a, +s]; draw(); focus(a, s); say.textContent = `Press the key for “${label(a)}”. Backspace clears it, Escape keeps it as it was.`; };
  D.addEventListener('keydown', e => {
    e.stopPropagation(); if (!wait) return; e.preventDefault(); if (e.repeat || e.code.startsWith('Meta') || !e.code) return; const [a, s] = wait; wait = null;
    if (e.code === 'Escape') base(); else if (e.code === 'Backspace') { clear(a, s); say.textContent = `“${label(a)}” ${bind.keys[a].some(Boolean) ? 'has one key now.' : 'has no key now.'}`; }
    else { const t = assign(a, s, e.code), n = keyName(e.code); say.textContent = t ? `${n} now does “${label(a)}”. It was “${label(t)}”${bind.keys[t].some(Boolean) ? '.' : ', which has no key now.'}` : `${n} now does “${label(a)}”.`; }
    draw(); focus(a, s);
  });
  D.addEventListener('keyup', e => { if (e.code === 'Space' && e.target.closest('.key')) e.preventDefault(); }); // a Space just assigned must not press the button again
  D.addEventListener('close', () => { wait = null; }); D.addEventListener('focusout', e => { if (wait && e.relatedTarget && !rows.contains(e.relatedTarget)) { wait = null; draw(); base(); } });
  D.querySelector('#ctlX').onclick = () => D.close();
  return () => { wait = null; draw(); base(); D.showModal(); };
}
