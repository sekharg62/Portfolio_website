import { BANDS, bill, CUTS, METALS, STONES } from './options.js';
import { createScene } from './scene.js';

const $ = (s) => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = { stone: 0, cut: 0, metal: 0, band: 0, carat: 1.5 };
let view = null; try { view = createScene($('#view'), { calm }); } catch (e) { console.warn(e); $('.say p').textContent = 'This device cannot show the 3D ring, but you can still put one together on the bill.'; $('#lamp').hidden = true; }

const lists = { stone: STONES, cut: CUTS, metal: METALS, band: BANDS };
for (const [key, list] of Object.entries(lists)) list.forEach((o, i) => {
  const l = document.createElement('label'); l.innerHTML = `<input type="radio" name="${key}" ${i ? '' : 'checked'} aria-label="${o.name}">${o.c ? `<i style="--c:${o.c}"></i>` : o.name}`; l.title = o.name;
  l.firstChild.addEventListener('change', () => { pick[key] = i; if (key === 'stone' || key === 'metal') view?.[key](i); else view?.make(pick); sum(); }); $(`[data-pick=${key}] div`).append(l);
});
const money = (n) => '₹' + n.toLocaleString('en-IN');
function sum() { const { lines, total } = bill(pick); $('#carat').textContent = `${pick.carat.toFixed(1)} carat`; $('#lines').innerHTML = lines.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${money(b)}</td></tr>`).join(''); $('#total').textContent = money(total); }
$('#weight').addEventListener('input', (e) => { pick.carat = +e.target.value; view?.make(pick); sum(); });
$('#lamp').addEventListener('click', (e) => { const off = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', off); e.currentTarget.textContent = off ? 'Turn on the lamps' : 'Turn off the lamps'; view?.lamp(!off); });
$('#bill').addEventListener('submit', (e) => { e.preventDefault(); $('#note').textContent = 'This is a design demo, so nothing was reserved. Want a page like this for your jewellery? Message Sekhar from the portfolio.'; });
view?.make(pick); view?.stone(0); view?.metal(0); sum();
