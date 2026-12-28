// Ultimas: a Digitar's ultimate attack, one at a time. Six come with a body (see app/render3d/frames.js) and four
// are won in play and can be fitted to any body. Data only; what each does is in core/battle.js.

// Charge points that fill the meter. You earn one for each point of damage you deal (not with an Ultima),
// two for each point you take, and COMBO for each counter or combo. No clock and no chance.
export const ULT_NEED = 600, DUEL_NEED = 200, TAKEN = 2, COMBO = 40;
export const DUEL_SCALE = .6; // Ultima damage in duels, where health is much lower
export const ULT_CAST = .45;  // the wind-up after the button, so both players see it coming

export const ULT = {
  fullthrottle: { n: 'Full Throttle', frame: 'runner', col: '#38e1ff', d: 'Fill your RAM, and your Blaster fires twice as fast for 6 s' },
  livewire: { n: 'Live Wire', frame: 'voltpup', col: '#ffe23f', d: '140 damage and a 2 s stun on the nearest Hexling' },
  prismroar: { n: 'Prism Roar', frame: 'cyberdrake', col: '#c99bff', d: '130 damage to every Hexling' },
  fivecuts: { n: 'Five Cuts', frame: 'bladestrider', col: '#ff5ad0', d: 'Five quick cuts of 36 damage on the nearest Hexling' },
  shellup: { n: 'Shell Up', frame: 'aegisshell', col: '#5dffa8', d: 'Nothing can hurt you for 5 s' },
  stillair: { n: 'Still Air', frame: 'aerowisp', col: '#6fe6ff', d: 'Freeze every Hexling for 3 s and clear their attacks' },
  secondwind: { n: 'Second Wind', unlock: 'win', how: 'Win a battle', col: '#7dff8a', d: 'Heal half your health and repair every part' },
  cleancatch: { n: 'Clean Catch', unlock: 'debug', how: 'Debug (tame) a Hexling', col: '#8ffaf2', d: '60 damage and a 3 s freeze. Your next Debug Script cannot fail' },
  encore: { n: 'Encore', unlock: 'kinds', how: 'Beat three kinds of Hexling', col: '#ffb52e', d: 'Your last three Scripts go off again, free' },
  wreckingdrop: { n: 'Wrecking Drop', unlock: 'champ', how: 'Clear a Relay Vault or beat the depot giant', col: '#ff7a2f', d: '240 damage on the nearest Hexling after a short delay, and breaks the ground' }
};

export const bodyUltima = frame => Object.keys(ULT).find(k => ULT[k].frame === frame) || 'fullthrottle';

/** Whether a save record has won this Ultima. A body's own is never "won": wear the body. */
export function earned(s, k) {
  const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
  switch (ULT[k]?.unlock) {
    case 'win': return s.wins >= 1;
    case 'debug': return sum(s.got) >= 1;
    case 'kinds': return Object.keys({ ...s.got, ...s.bug }).length >= 3;
    case 'champ': return s.champ >= 1;
    default: return false;
  }
}
/** The Ultima a Digitar takes into battle: the won one fitted in the garage, or else the body's own. */
export const ultimaOf = s => s.ult && earned(s, s.ult) ? s.ult : bodyUltima(s.frame);
