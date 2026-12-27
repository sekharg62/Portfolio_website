import { DYES, BORDERS, WEAVES, paintFlat } from './weaves.js';
import { createCloth } from './cloth.js';

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = { dye: DYES[0], weave: WEAVES[0], border: BORDERS[0] };

function radios(box, name, list, swatch) {
  list.forEach((item, i) => {
    const label = document.createElement('label');
    label.innerHTML = `<input type="radio" name="${name}" value="${item.id}" ${i ? '' : 'checked'}>${swatch(item)}<span>${item.id}</span>`;
    label.firstChild.addEventListener('change', () => { pick[name] = item; update(); });
    $(box).append(label);
  });
}
radios('.dyes div', 'dye', DYES, (d) => `<i style="--c:${d.c}"></i>`);
radios('.weaves div', 'weave', WEAVES, () => '<canvas></canvas>');
radios('.borders div', 'border', BORDERS, (b) => `<i style="--c:${b.c}"></i>`);
const swatches = document.querySelectorAll('.weaves canvas');

let cloth = null;
try { cloth = createCloth($('#view'), { calm }); } catch { document.body.classList.add('flat'); }

const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;
function update() {
  const { dye, weave, border } = pick;
  if (cloth) cloth.show({ weave, dye: dye.c, border: border.c });
  else {
    // a canvas that failed to start WebGL may refuse 2D as well, so use a fresh one
    const c = document.createElement('canvas'); c.id = 'view'; paintFlat(c, weave, dye.c, border.c); $('#view').replaceWith(c);
  }
  WEAVES.forEach((w, i) => paintFlat(swatches[i], w, dye.c, border.c, 0, 330, 130, 130));
  const colour = dye.id === 'Undyed' ? 'left undyed' : `dyed ${dye.say ?? dye.id.toLowerCase()}`;
  $('#pick').textContent = `${weave.id}, ${colour}, ${border.id.toLowerCase()} border. ${weave.about}.`;
  $('#buy').textContent = `Order this saree, ${rupees(weave.price)}`;
}
update();

$('#wind').addEventListener('click', () => cloth?.gust());
$('#near').addEventListener('click', (e) => {
  const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  e.currentTarget.setAttribute('aria-pressed', on);
  e.currentTarget.textContent = on ? 'Step back' : 'See the threads';
  cloth?.closer(on);
});
$('#order').addEventListener('submit', (e) => {
  e.preventDefault();
  $('#note').textContent = 'This is a design demo, so nothing was ordered. Want a shop like this? Message Sekhar from the portfolio.';
});
