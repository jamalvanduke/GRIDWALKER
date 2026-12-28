// First steps: what a new player could do next. Read from the save, so nothing here has to be stored,
// apart from `trained`, `spun`, `forged` and `decked`, which the screens set. Goals are advice; nothing is locked behind them.
const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);

// go: where "Show me" leads.
export const GOALS = [
  { id: 'train', n: 'Train with Dee', how: 'A practice fight that teaches every button. About two minutes.', go: 'train', done: s => !!s.trained || s.wins >= 3 },
  { id: 'win', n: 'Win a battle', how: 'Tap a Hexling on the map and your Courier walks to it.', go: 'mob', done: s => s.wins >= 1 },
  { id: 'debug', n: 'Debug a Hexling', how: 'Weaken it until the green Debug Script button lights up, get level with it, and throw.', go: 'mob', done: s => sum(s.got) >= 1 },
  { id: 'node', n: 'Spin a Data Node', how: 'Walk to one and spin the disc. It gives free Scripts, once a minute.', go: 'kiosk', done: s => s.spun >= 1 },
  { id: 'deck', n: 'Change your Toolkit', how: 'Add a Script you like, or take one out. 8 to 12 go into battle.', go: 'book', done: s => !!s.decked },
  { id: 'part', n: 'Fit a new Digitar part', how: 'Every Hexling you beat drops a part you do not have yet. Fit it in the garage.', go: 'garage', done: s => Object.values(s.parts || {}).some(p => p != 'stock') },
  { id: 'forge', n: 'Forge a Script', how: 'Collect 40 Bits from one kind of Hexling and forge its Script under Crafting.', go: 'alb', done: s => s.forged >= 1 || Object.keys(s.lv || {}).length > 0 },
  { id: 'walk', n: 'Walk 500 m in a day', how: 'A Script Trader then sets up near you for 15 minutes.', go: 'walk', done: s => !!s.traderDay },
  { id: 'vault', n: 'Clear a Relay Vault', how: 'Three battles in a row, health carried over, for a rare Script.', go: 'vault', done: s => s.champ >= 1 }
];
export const nextGoal = s => GOALS.find(g => !g.done(s)) || null;
export const goalsDone = s => GOALS.filter(g => g.done(s)).map(g => g.id);
