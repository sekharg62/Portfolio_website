// Every colour here is light enough for the three dark inks to read clearly on top of it.
export const NOTES = {
  top: [
    { id: 'lime', name: 'Gondhoraj lime', color: '#cfe04a', line: 'Sharp and green. You smell this lime before you see it.' },
    { id: 'pepper', name: 'Pink pepper', color: '#ff9d8a', line: 'A quick warm prickle, like the first sip of something fizzy.' },
    { id: 'cardamom', name: 'Cardamom', color: '#b5dfb4', line: 'A pod cracked over tea that is still too hot to drink.' },
  ],
  heart: [
    { id: 'tuberose', name: 'Tuberose', color: '#ffb3d4', ink: '#4f0a2e', line: 'White flowers, creamy and loud. They only open after dark.' },
    { id: 'marigold', name: 'Marigold', color: '#ffb02e', ink: '#521a00', line: 'Garlands by the kilo, a little bitter, still wet from the market.' },
    { id: 'lotus', name: 'Blue lotus', color: '#9dbcff', ink: '#131d5c', line: 'Cool pond water, with something sweet floating on it.' },
  ],
  base: [
    { id: 'earth', name: 'Wet earth', color: '#eba67c', line: 'The first rain on hot ground, and it does not wash off.' },
    { id: 'sandal', name: 'Sandalwood', color: '#eccba2', line: 'Soft, milky wood. It sits close, so people lean in.' },
    { id: 'vetiver', name: 'Vetiver', color: '#8fcfa0', line: 'Cool grass roots, like a damp khus screen in May.' },
  ],
};

/** The heart and base notes decide the name. */
export const BLENDS = {
  tuberose: { earth: 'Monsoon', sandal: 'Wedding', vetiver: 'Veranda' },
  marigold: { earth: 'Harvest', sandal: 'Temple', vetiver: 'Garden' },
  lotus: { earth: 'Riverbank', sandal: 'Midnight', vetiver: 'Lagoon' },
};
