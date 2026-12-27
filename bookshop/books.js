const circle = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const ring = (x, y, r, s, w) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${s}" stroke-width="${w}"/>`;
const path = (d, f) => `<path d="${d}" fill="${f}"/>`;
const line = (d, s, w) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}"/>`;
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

export const MOODS = { sitting: 'One sitting', rain: 'Rainy night', train: 'Long train' };

// Real books, all long in print. Prices are made up for the demo.
// `first` is the book's own opening line. Pather Panchali has none here because
// its English translations are still in copyright.
// Covers are drawn on a 200 × 300 sheet: bg is the paper, ink the title colour.
export const BOOKS = [
  { title: 'Gitanjali', author: 'Rabindranath Tagore', year: 1910, price: 250, moods: ['sitting'], bg: '#f2b632', ink: '#3a1f5c',
    blurb: 'Song offerings. Short poems that ask to be read slowly, one a day, preferably near a window.',
    first: 'Thou hast made me endless, such is thy pleasure.',
    art: times(7, (i) => circle(100, 170, 92 - i * 13, i % 2 ? '#f2b632' : '#d8412f')) + path('M0 170H200V240H0Z', '#3a1f5c') },
  { title: 'Frankenstein', author: 'Mary Shelley', year: 1818, price: 320, moods: ['rain'], bg: '#b8e04a', ink: '#16261d',
    blurb: 'A student makes a living thing and runs from it. The thing learns to read, and has questions.',
    first: 'You will rejoice to hear that no disaster has accompanied the commencement of an enterprise which you have regarded with such evil forebodings.',
    art: circle(100, 170, 74, '#1c3d2e') + path('M112 60L58 176H98L78 280L148 144H106L132 60Z', '#f7f4ea') },
  { title: 'Alice in Wonderland', author: 'Lewis Carroll', year: 1865, price: 280, moods: ['sitting'], bg: '#f3a6c0', ink: '#5a0f33',
    blurb: 'A girl follows a rabbit underground and finds that everyone down there is very sure of themselves.',
    first: 'Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do…',
    art: times(9, (i) => `<ellipse cx="${100 + Math.sin(i * 0.9) * 14}" cy="${100 + i * 22}" rx="${88 - i * 9}" ry="${30 - i * 3}" fill="${i % 2 ? '#fff3e6' : '#c2185b'}"/>`) },
  { title: 'Pather Panchali', author: 'Bibhutibhushan Bandyopadhyay', year: 1929, price: 380, moods: ['train'], bg: '#2f6b4f', ink: '#f4efdc',
    blurb: 'Apu and Durga grow up in a Bengal village, with mango orchards, monsoon rain and a train far across the fields.',
    art: circle(140, 105, 40, '#f6c344') + times(26, (i) => line(`M${i * 8} 300Q${i * 8 + 4} 210 ${i * 8 + 18 + (i % 3) * 5} ${150 + (i % 4) * 14}`, '#123527', 3)) + path('M0 262H200V300H0Z', '#123527') },
  { title: 'Dracula', author: 'Bram Stoker', year: 1897, price: 350, moods: ['rain'], bg: '#1a1517', end: '#b51f30', ink: '#f4efe6',
    blurb: 'Told in letters, diaries and telegrams by people who slowly realise what has moved to England.',
    first: 'Left Munich at 8:35 P.M., on 1st May, arriving at Vienna early next morning; should have arrived at 6:46, but train was an hour late.',
    art: circle(100, 130, 66, '#e0263a') + path('M0 300V190L30 210L50 150L70 200L100 110L130 200L150 150L170 210L200 190V300Z', '#4d121c') },
  { title: "Sultana's Dream", author: 'Rokeya Sakhawat Hossain', year: 1905, price: 180, moods: ['sitting'], bg: '#1d4fd6', ink: '#fff8e6',
    blurb: 'A Bengali writer imagines a country run by women, with solar power and flying cars, in 1905.',
    first: 'One evening I was lounging in an easy chair in my bedroom and thinking lazily of the condition of Indian womanhood.',
    art: times(12, (i) => `<path d="M100 165L90 60H110Z" fill="#ffd54a" transform="rotate(${i * 30} 100 165)"/>`) + circle(100, 165, 46, '#f26b1d') },
  { title: 'Moby-Dick', author: 'Herman Melville', year: 1851, price: 420, moods: ['train'], bg: '#e3ebe9', ink: '#17435c',
    blurb: 'One captain, one whale, and everything a person could possibly want to know about rope.',
    first: 'Call me Ishmael.',
    art: path('M0 120H200V300H0Z', '#17435c') + path('M10 230Q30 140 120 150Q170 156 190 120Q196 190 140 214Q90 240 10 230Z', '#f47b4f') + times(3, (i) => line(`M0 ${250 + i * 16}Q25 ${238 + i * 16} 50 ${250 + i * 16}T100 ${250 + i * 16}T150 ${250 + i * 16}T200 ${250 + i * 16}`, '#e3ebe9', 3)) },
  { title: 'Jane Eyre', author: 'Charlotte Brontë', year: 1847, price: 340, moods: ['rain', 'train'], bg: '#c9b8ee', ink: '#2a1c4a',
    blurb: 'A governess with a clear sense of what she is worth takes a job in a house with a locked floor.',
    first: 'There was no possibility of taking a walk that day.',
    art: path('M30 300V80H170V300Z', '#3b2a63') + times(6, (i) => path(`M${48 + (i % 2) * 58} ${100 + Math.floor(i / 2) * 62}h46v44h-46Z`, i === 3 ? '#ffd54a' : '#7d69b3')) },
  { title: 'The Time Machine', author: 'H. G. Wells', year: 1895, price: 220, moods: ['sitting'], bg: '#f26b1d', ink: '#141414',
    blurb: 'A man goes to the year 802,701 and comes back late for dinner, with two strange flowers.',
    first: 'The Time Traveller (for so it will be convenient to speak of him) was expounding a recondite matter to us.',
    art: times(8, (i) => `<ellipse cx="100" cy="165" rx="86" ry="26" fill="none" stroke="${i % 2 ? '#ffe2b8' : '#141414'}" stroke-width="7" transform="rotate(${i * 22.5} 100 165)"/>`) + circle(100, 165, 16, '#141414') },
  { title: 'Middlemarch', author: 'George Eliot', year: 1871, price: 450, moods: ['train'], bg: '#dcd8c6', ink: '#2b3b20',
    blurb: 'A whole town, its marriages, debts and good intentions. Long, and you will miss it when it ends.',
    first: 'Miss Brooke had that kind of beauty which seems to be thrown into relief by poor dress.',
    art: times(5, (i) => path(`M0 ${130 + i * 36}Q60 ${90 + i * 36} 110 ${128 + i * 36}T200 ${116 + i * 36}V300H0Z`, i % 2 ? '#8fa84c' : '#41622f')) },
  { title: 'Pride and Prejudice', author: 'Jane Austen', year: 1813, price: 300, moods: ['sitting', 'rain'], bg: '#f8ddd0', ink: '#1b3a6b',
    blurb: 'Two people are wrong about each other at several parties, and then, with great effort, less wrong.',
    first: 'It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.',
    art: ring(72, 168, 50, '#d62b5b', 20) + ring(128, 168, 50, '#1b3a6b', 20) + `<path d="M100 126.6A50 50 0 0 1 122 168" fill="none" stroke="#d62b5b" stroke-width="20"/>` },
  { title: 'Sherlock Holmes', author: 'Arthur Conan Doyle', year: 1892, price: 360, moods: ['rain', 'train'], bg: '#ffe14a', ink: '#141414',
    blurb: 'The Adventures: twelve cases, a cold flat in Baker Street, and a friend who writes it all down.',
    first: 'To Sherlock Holmes she is always the woman.',
    art: line('M128 206L184 282', '#141414', 20) + circle(90, 156, 70, '#141414') + circle(90, 156, 56, '#fff8dc') + times(5, (i) => ring(90, 160, 6 + i * 10, '#e0482a', 4)) },
];

export function coverSvg(book) {
  // titles wrap to one word per line, sized so the longest word fits
  const words = book.title.split(' ');
  const size = Math.min(34, 290 / Math.max(...words.map((w) => w.length)));
  const title = words.map((w, i) => `<tspan x="16" dy="${i ? size : 0}">${w}</tspan>`).join('');
  return `<svg viewBox="0 0 200 300" aria-hidden="true"><rect width="200" height="300" fill="${book.bg}"/>
    <g transform="translate(0 ${(words.length - 1) * 26})">${book.art}</g>
    <text y="${18 + size * 0.8}" font-family="Young Serif, Georgia, serif" font-size="${size}" letter-spacing="-.5" fill="${book.ink}">${title}</text></svg>`;
}
