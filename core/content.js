// Chips and Hexlings as data. Shared by the app and, later, the server.
export const ST = {
  dart: { n: 'Paper dart', c: 1, d: '30 damage down your lane' }, bollard: { n: 'Bollard', c: 1, d: 'Blocks shots in front of you' },
  puddle: { n: 'Puddle', c: 2, d: 'Stuns every Hexling for 1.5 s' }, espresso: { n: 'Espresso', c: 2, d: 'Heals 35' },
  lamp: { n: 'Lamp beam', c: 2, d: '60 damage through your whole lane' }, sweep: { n: 'Street sweep', c: 2, d: '40 damage to the nearest Hexling’s column' },
  roadworks: { n: 'Roadworks', c: 3, d: '90 damage on a Hexling after a short delay' }, gust: { n: 'Crosswind', c: 3, d: '45 damage to every Hexling' },
  conelet: { n: 'Cone toss', c: 1, d: '20 damage down your lane and those beside it' }, metermite: { n: 'Time’s up', c: 2, d: '25 damage and a 2.5 s stun' },
  hydratoad: { n: 'Burst main', c: 2, d: '50 damage down your lane, pushes back' }, postling: { n: 'Bulk mail', c: 2, d: 'Five homing letters, 11 damage each' },
  signalynx: { n: 'Red light', c: 3, d: '50 damage and a 2 s stun, everywhere' }, tramipede: { n: 'Rush hour', c: 4, d: '110 damage to every Hexling' },
  voltpug: { n: 'Static jolt', c: 1, d: '25 damage and a 1 s stun on the nearest Hexling' }, glitchsprout: { n: 'Overgrow', c: 2, d: 'Heals 20 and does 30 damage down your lane' },
  driftshell: { n: 'Shell guard', c: 2, d: 'Puts a blocker in every lane' }, voidphantom: { n: 'Phase strike', c: 2, d: '65 damage on the farthest Hexling' },
  pyrocore: { n: 'Core flare', c: 3, d: '75 damage down your lane and a 1 s stun' }, sonarfinch: { n: 'Ping', c: 2, d: '30 damage to every Hexling' }
};
export const CR = {
  conelet: { n: 'Conelet', hp: 104, mv: 1.1, at: 1.9, w: 5, d: 'Hermit crab that moved into a traffic cone. Lobs cones down its lane.' },
  metermite: { n: 'Metermite', hp: 95, mv: 1.5, at: 2.1, w: 4, d: 'Drops a coin where you stand. Move when your tile lights up.' },
  postling: { n: 'Postling', hp: 110, mv: .75, at: 1.6, w: 4, d: 'Mailbox moth. Fast, twitchy, posts letters straight at you.' },
  hydratoad: { n: 'Hydratoad', hp: 135, mv: 1.8, at: 2.4, w: 3, d: 'Floods the column you stand in. Step forward or back.' },
  signalynx: { n: 'Signalynx', hp: 150, mv: 1.2, at: 2.3, w: 2, d: 'Turns red, then fires a beam down its lane.' },
  tramipede: { n: 'Tramipede', hp: 165, mv: 2.2, at: 2.3, w: 0, d: 'Lives at the tram depot. Runs down two lanes at once.' },
  voltpug: { n: 'Volt-Pug', hp: 100, mv: 1, at: 1.8, w: 4, d: 'Robot pug that chews cables. Spits quick sparks down its lane.' },
  glitchsprout: { n: 'Glitch-Sprout', hp: 115, mv: 1.6, at: 2.2, w: 3, d: 'A seedling rooted in old data. Roots come up under you and beside you.' },
  driftshell: { n: 'Drift-Shell', hp: 150, mv: 1.4, at: 2.5, w: 3, d: 'Glides on glass fins. Throws a slow, heavy shell.' },
  voidphantom: { n: 'Void-Phantom', hp: 105, mv: .7, at: 2, w: 2, d: 'Flickers between tiles. Strikes where you stand, then either side.' },
  pyrocore: { n: 'Pyro-Core', hp: 160, mv: 1.7, at: 2.4, w: 2, d: 'A walking furnace. Its blast spreads in a cross from your tile.' },
  sonarfinch: { n: 'Sonar-Finch', hp: 98, mv: .8, at: 1.7, w: 3, d: 'Sends a ping down your lane and the one beside it.' }
};
export const MAXLV = 5;
export const pw = (d, level) => Math.round(d * (1 + .25 * (level - 1)));
export const describe = (k, level) => ST[k].d.replace(/\d+(?= damage)/, d => pw(+d, level));
export const cost = k => k == 'tramipede' ? 60 : 40;
export const low = e => e.hp / e.max <= (e.k == 'tramipede' ? .25 : .4);
