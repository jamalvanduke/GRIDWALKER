// Cards and Hexlings as data. Shared by the app and, later, the server.
export const ST = {
  dart: { n: 'Paper dart', c: 1, d: '30 damage up your column' }, bollard: { n: 'Bollard', c: 1, d: 'Blocks shots in front of you' },
  puddle: { n: 'Puddle', c: 1, d: 'Stuns every Hexling for 1.5 s' }, espresso: { n: 'Espresso', c: 2, d: 'Heals 35' },
  lamp: { n: 'Lamp beam', c: 2, d: '60 damage through your whole column' }, sweep: { n: 'Street sweep', c: 2, d: '40 damage to the nearest Hexling’s row' },
  roadworks: { n: 'Roadworks', c: 3, d: '90 damage on a Hexling after a short delay' }, gust: { n: 'Crosswind', c: 3, d: '45 damage to every Hexling' },
  conelet: { n: 'Cone toss', c: 1, d: '20 damage up your column and both beside it' }, metermite: { n: 'Time’s up', c: 2, d: '25 damage and a 2.5 s stun' },
  hydratoad: { n: 'Burst main', c: 2, d: '50 damage up your column, pushes back' }, postling: { n: 'Bulk mail', c: 2, d: 'Five homing letters, 11 damage each' },
  signalynx: { n: 'Red light', c: 3, d: '50 damage and a 2 s stun, everywhere' }, tramipede: { n: 'Rush hour', c: 4, d: '110 damage to every Hexling' }
};
export const CR = {
  conelet: { n: 'Conelet', hp: 80, mv: 1.1, at: 1.9, w: 5, d: 'Hermit crab that moved into a traffic cone. Lobs cones down its column.' },
  metermite: { n: 'Metermite', hp: 95, mv: 1.5, at: 2.1, w: 4, d: 'Drops a coin where you stand. Move when your tile lights up.' },
  postling: { n: 'Postling', hp: 85, mv: .75, at: 1.6, w: 4, d: 'Mailbox moth. Fast, twitchy, posts letters straight at you.' },
  hydratoad: { n: 'Hydratoad', hp: 135, mv: 1.8, at: 2.4, w: 3, d: 'Floods the whole row you stand in. Step up or back.' },
  signalynx: { n: 'Signalynx', hp: 150, mv: 1.2, at: 2.3, w: 2, d: 'Turns red, then fires a beam down its column.' },
  tramipede: { n: 'Tramipede', hp: 330, mv: 2.2, at: 2.3, w: 0, d: 'Lives at the tram depot. Runs down three columns at once.' }
};
export const MAXLV = 5;
export const pw = (d, level) => Math.round(d * (1 + .25 * (level - 1)));
export const describe = (k, level) => ST[k].d.replace(/\d+(?= damage)/, d => pw(+d, level));
export const cost = k => k == 'tramipede' ? 60 : 40;
export const low = e => e.hp / e.max <= (e.k == 'tramipede' ? .25 : .4);
