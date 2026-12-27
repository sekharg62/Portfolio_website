import { NOTES, BLENDS } from './notes.js';

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = { top: NOTES.top[0], heart: NOTES.heart[1], base: NOTES.base[1] };
let bottle = null;

const look = () => ({
  top: pick.top.color, heart: pick.heart.color, base: pick.base.color, ink: pick.heart.ink,
  word: BLENDS[pick.heart.id][pick.base.id], name: $('#name').value.trim(),
});

function update(part) {
  const l = look(), root = document.documentElement.style;
  root.setProperty('--ink', l.ink);
  root.setProperty('--ground', l.base);
  $('#word').textContent = $('#blend').textContent = l.word;
  if (part) $(`[data-part=${part}] .line`).textContent = pick[part].line;
  bottle?.show(l);
}

for (const part of Object.keys(NOTES)) {
  const field = $(`[data-part=${part}]`);
  for (const note of NOTES[part]) {
    const label = document.createElement('label');
    label.innerHTML = `<input type="radio" name="${part}" value="${note.id}"${pick[part] === note ? ' checked' : ''}><i style="--c:${note.color}"></i><span>${note.name}</span>`;
    label.firstChild.addEventListener('change', () => { pick[part] = note; update(part); });
    field.querySelector('.notes').append(label);
  }
  field.querySelector('.line').textContent = pick[part].line;
}
update();

$('#name').addEventListener('input', () => bottle?.relabel(look()));
$('#spray').addEventListener('click', () => bottle?.spray());
$('#order').addEventListener('submit', (e) => {
  e.preventDefault();
  const { word, name } = look();
  $('#note').textContent = `${word}${name ? ` for ${name}` : ''} would be a good one. This is a design demo, so nothing was ordered.`;
  bottle?.spray();
});

// the word and label are painted on canvas, so their fonts have to be ready first
Promise.all([document.fonts.load('800 40px Anybody'), document.fonts.load('600 44px "Instrument Sans"')])
  .catch(() => {})
  .then(() => import('./bottle.js'))
  .then(({ createBottle }) => { bottle = createBottle($('#view'), { calm }); bottle.show(look()); })
  .catch(() => document.body.classList.add('flat'));
