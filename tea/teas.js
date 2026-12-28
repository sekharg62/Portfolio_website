/** The teas. soak: how much red, green and blue light the brewed tea takes away. ready: best minutes, from and to. Prices are made up. */
export const TEAS = [
  { name: 'Darjeeling', note: 'Second flush, light and grapey', c: '#dd8a2c', soak: [0.16, 0.95, 2.7], leaf: [0.2, 0.13, 0.07], ready: [2.5, 3.5], pace: 1.7, price: 640, over: 'It has gone a little bitter.' },
  { name: 'Assam', note: 'Dark and malty, made for milk', c: '#a83a12', soak: [0.42, 2.1, 4.2], leaf: [0.13, 0.07, 0.04], ready: [3, 5], pace: 2, price: 320, over: 'Very strong now. Milk will help.' },
  { name: 'Green', note: 'Soft and grassy, quick to brew', c: '#b9b83a', soak: [0.42, 0.2, 1.5], leaf: [0.2, 0.27, 0.1], ready: [1.5, 2.5], pace: 1.4, price: 480, over: 'Too long. Green tea turns sharp.' },
  { name: 'Aparajita', note: 'Blue flowers, no caffeine. Try lemon', c: '#3f55d6', soak: [2.6, 1.35, 0.12], leaf: [0.09, 0.09, 0.34], sour: [0.3, 2.3, 0.7], ready: [4, 7], pace: 2.6, price: 390, over: 'It cannot go bitter. Leave it as long as you like.' },
];
export const SPEED = 12; // seconds in the cup for each second on the page
export const LONGEST = 8; // minutes on the scale
