// The story and the side quests, as data, and the rules that keep track of them. The plan is in docs/STORY.md and
// docs/QUESTS.md. No screen, clock or chance here: the caller says what happened and what day it is.
//
// A need is one thing to do:
//   walk n metres   beat n (k)   debug n (k)   node n different Data Nodes   shop   forge   boss   vault   stamps n kinds
//   kind   reach a landmark of one of these kinds, or tick it
//   tick   the player says they did it         note   a few words for the journal      wait   n minutes of sitting still
// Real-world needs always have an easy way, which counts the same.

export const CREW = ['kai', 'lin', 'alex', 'marcus', 'chloe'];
const JOBS = { path: 'the Pathfinder', tink: 'the Tinker', list: 'the Listener', care: 'the Caretaker' };
/** Who does which job: the four couriers the player did not pick, in order. */
export function crew(model) {
  const rest = CREW.filter(k => k != model);
  return Object.fromEntries(Object.keys(JOBS).map((job, i) => [job, { id: rest[i], n: rest[i][0].toUpperCase() + rest[i].slice(1), job: JOBS[job] }]));
}

export const STAMPS = {
  noticed: 'Noticed', told: 'Passed on', cared: 'Looked after', together: 'Together', route: 'New way', visitor: 'Visitor', sign: 'Read the sign', quiet: 'Listened'
};

const SMALL = 10, MEDIUM = 25, LARGE = 60;
const LITTER = 'Never touch glass, needles, or anything you do not recognise, and stay away from traffic and water. Wash your hands after.';
const ASK = 'Under 18? Do this one with an adult. Never approach someone who is busy or a child you do not know.';

// Lines are [who, words]. who: dee, pim, ren, still (Ren, before we know the name), you, path, tink, list, care, '' for
// what happens, or 'note' to show what the player wrote for that quest. {path} and so on become that courier's name.
export const MAIN = [
  {
    id: 'p', ch: 'Prologue: First Signal', n: 'First Signal',
    intro: [
      ['dee', 'There you are. Take this handset. The glass is cracked, but it still listens.'],
      ['dee', 'Every place has a signal. It stays bright when people walk past, use it, mend it, talk about it. When they stop, it goes stale, and Hexlings move in.'],
      ['dee', 'See that fox? Now see the other two. Only one of them is real.'],
      ['you', 'And the street?'],
      ['dee', 'Same problem. Too many people have seen a picture of it, and not enough have looked. Go on. Look.']
    ],
    real: 'Take a few steps outside, at home or at your door.', easy: 'Tap streets to walk instead, and drag to look around.',
    needs: [{ t: 'walk', n: 40, say: 'Walk 40 m' }, { t: 'beat', k: 'hexecho', n: 1, say: 'Beat a Hex-Echo' }],
    end: [
      ['', 'The street’s signal brightens, just a little.'],
      ['dee', 'That’s the whole job. You carry the signal on foot, and your Digitar deals with whatever has moved in.'],
      ['dee', 'You’re not the only one doing this. I’ll tell the others about you.']
    ], give: { bits: ['hexecho', SMALL] }
  },
  {
    id: '1.1', ch: 'Chapter 1: Copies', n: 'Same Story Twice',
    intro: [
      ['path', 'I’m {path}. I plan the routes, and I’m honest about distance.'],
      ['path', 'Two Data Nodes near you are giving back the same memory. Word for word.'],
      ['you', 'Is that bad?'],
      ['path', 'Two places never remember a thing the same way. Somebody is copying.']
    ],
    real: 'Reach two different Data Nodes.', easy: 'Tap streets to walk to them.',
    needs: [{ t: 'node', n: 2, say: 'Spin two different Data Nodes' }, { t: 'beat', k: 'hexecho', n: 1, say: 'Beat the Hex-Echo between them' }],
    end: [
      ['', 'A message arrives on the handset. It is signed Stillframe.'],
      ['still', 'Please stop disturbing them. They are safe now.'],
      ['path', 'Who says “safe” about a street?']
    ], give: { script: 'hexecho' }
  },
  {
    id: '1.2', ch: 'Chapter 1: Copies', n: 'The Original',
    intro: [
      ['dee', 'A copy only holds what somebody thought to copy. So find what they missed.'],
      ['dee', 'It can be tiny. A smell. A step everyone trips on. A dog that thinks it owns the corner.']
    ],
    real: 'Notice one thing near you that a map would miss, and write it down.', easy: 'From a window, or from memory.',
    needs: [{ t: 'note', say: 'Write down what you noticed' }, { t: 'debug', k: 'hexecho', n: 1, say: 'Debug a Hex-Echo' }],
    end: [
      ['still', 'I have this street at every hour of the day. What did you find that I don’t have?'],
      ['note', '1.2'],
      ['still', '...That is not in my copy.']
    ], give: { stamp: 'noticed', part: 'hexecho' }
  },
  {
    id: '2.1', ch: 'Chapter 2: The Stopped Clock', n: 'Mid-Sentence',
    intro: [
      ['list', 'I’m {list}. I collect stories, and I ask before I write anything down.'],
      ['list', 'There’s an owl sitting on one of them. It stops at “and then”, and nobody can tell me the rest.']
    ],
    real: 'Ask someone you trust what a nearby place used to be.', easy: 'Phone or message them, or remember something yourself.',
    needs: [{ t: 'tick', say: 'Ask, or remember' }, { t: 'beat', k: 'hexchrono', n: 1, say: 'Beat a Hex-Chrono' }],
    end: [
      ['list', 'That’s how it goes on. Somebody asks, and somebody remembers.'],
      ['still', 'People forget. A recording does not.'],
      ['list', '...I’m not sure that’s wrong. Keep going anyway.']
    ], give: { bits: ['hexchrono', SMALL] }
  },
  {
    id: '2.2', ch: 'Chapter 2: The Stopped Clock', n: 'Pass It On',
    intro: [['list', 'A story that one person knows can still be lost. Tell it to somebody else.']],
    real: 'Tell that story to a second person.', easy: 'Send it to them, or keep it ready for the next time you talk.',
    needs: [{ t: 'tick', say: 'Pass the story on' }, { t: 'debug', k: 'hexchrono', n: 1, say: 'Debug a Hex-Chrono' }],
    end: [
      ['list', 'Did they let you pass it on? Some stories are only for family. If it’s one of those, keep it, and tell a different one.'],
      ['still', 'And when the second person forgets?'],
      ['list', 'Then there’s a third. That’s the trick of it.']
    ], give: { script: 'hexchrono', stamp: 'told' }
  },
  {
    id: '3.1', ch: 'Chapter 3: Shutters', n: 'Who Makes Things Here',
    intro: [
      ['tink', '{tink}. Tools, mostly. Ask me who can still fix a kettle.'],
      ['tink', 'There are makers all over this town that nobody can find. No sign, no listing, door round the back. That’s how a wall grows.']
    ],
    real: 'Find one person or group who makes or fixes something nearby.', easy: 'Think of one you already know.', care: ASK,
    needs: [{ t: 'tick', say: 'Find a maker' }, { t: 'shop', n: 1, say: 'Reach a Workshop' }],
    end: [['tink', 'You see? They were there the whole time. It was the way in that was missing.']], give: { bits: ['hexwall', MEDIUM] }
  },
  {
    id: '3.2', ch: 'Chapter 3: Shutters', n: 'Shutters',
    intro: [
      ['dee', 'The tram depot has shut itself. That’s not rust. That’s a giant Hex-Wall, and half the makers in town are behind it.'],
      ['dee', 'Take a good Toolkit. And eat something first.']
    ],
    real: 'Walk to the tram depot in the game.', easy: 'Tap streets to walk there.',
    needs: [{ t: 'boss', n: 1, say: 'Beat the giant Hex-Wall' }],
    end: [
      ['', 'The shutter lifts. Somebody is standing on the other side, holding an old camera.'],
      ['you', 'You’re Stillframe.'],
      ['ren', 'Ren. I kept all of this safe. Every counter. Every sign.'],
      ['ren', 'You’ll come for a month. Then you’ll stop. They always stop.'],
      ['path', 'Some do. Some come back and bring someone.'],
      ['ren', 'Then show me one who brings someone.']
    ], give: { part: 'hexwall', bits: ['hexwall', SMALL] }
  },
  {
    id: '4.1', ch: 'Chapter 4: The Pull', n: 'Small Things',
    intro: [
      ['care', 'I’m {care}. I look after things, and I know what to leave to the professionals.'],
      ['care', 'Places don’t fall down. They get pulled, one small thing at a time. The scorpions only hold the rope.']
    ],
    real: 'Do one small act of care: bin your own litter, water a plant you look after, tidy a shared shelf.', easy: 'Care for something at home.', care: LITTER,
    needs: [{ t: 'tick', say: 'Look after something' }, { t: 'beat', k: 'hextether', n: 2, say: 'Beat two Hex-Tethers' }],
    end: [['care', 'Doesn’t look like much, does it? It never does. That’s why it gets left.']], give: { stamp: 'cared', bits: ['hextether', MEDIUM] }
  },
  {
    id: '4.2', ch: 'Chapter 4: The Pull', n: 'The Counter',
    intro: [
      ['', 'The handset shows a place inside the archive. No name, and no message with it.'],
      ['tink', 'That came from Ren.'],
      ['care', 'That’s somebody asking for help without saying so.']
    ],
    real: 'Walk a little further than your usual, by your own measure.', easy: 'Any distance you set, tapping included.',
    needs: [{ t: 'tick', say: 'Go a little further' }, { t: 'debug', k: 'hextether', n: 1, say: 'Debug the Hex-Tether that guards it' }],
    end: [
      ['', 'A roadside stop, empty and perfect. Six stools at a counter. One is pulled out.'],
      ['ren', 'She kept a stool free for whoever came in last. I copied the stool. I couldn’t work out how to copy that.'],
      ['you', 'Your mother?'],
      ['ren', 'The main road moved. Then everybody did.']
    ], give: { bits: ['hextether', SMALL] }
  },
  {
    id: '5.1', ch: 'Chapter 5: Overload', n: 'More Than One',
    intro: [
      ['dee', 'The archive is holding more than it can. Copies are bursting all over the Grid.'],
      ['dee', 'One Courier can’t steady that. I couldn’t either, at your age, and I was very good.']
    ],
    real: 'Do something with another person: walk, sit, share a story.', easy: 'A call with a friend counts.',
    needs: [{ t: 'tick', say: 'Do something together' }, { t: 'beat', k: 'hexburst', n: 1, say: 'Beat a Hex-Burst' }],
    end: [
      ['care', 'There. It holds better with two.'],
      ['ren', 'Who is that with you?'],
      ['you', 'Somebody I brought.']
    ], give: { stamp: 'together', script: 'hexburst' }
  },
  {
    id: '5.2', ch: 'Chapter 5: Overload', n: 'Steady the Signal',
    intro: [
      ['path', 'Look how much of the map is lit. That’s you, that is.'],
      ['tink', 'Bring three different stamps and we can wedge the thing open.'],
      ['list', 'Take any days you like. Nobody is counting.']
    ],
    real: 'Gather three different stamps. You may have them already.', easy: 'Every stamp has an easy way.',
    needs: [{ t: 'stamps', n: 3, say: 'Three different stamps' }, { t: 'beat', k: 'hexburst', n: 3, say: 'Beat three Hex-Bursts, on any days' }],
    end: [
      ['', 'The flood of copies slows. Under the noise there is one steady signal: the roadside stop.'],
      ['ren', 'I can’t hold it any more. I don’t think I want to.']
    ], give: { title: 'Steady Hand', bits: ['hexburst', MEDIUM] }
  },
  {
    id: '6', ch: 'Chapter 6: Open Town', n: 'Open Town',
    intro: [
      ['path', 'The Stillframe is open. From out here it looks like any Relay Vault: three rooms, three fights.'],
      ['ren', 'The counter. The forecourt. The shutter. You’ll know them.'],
      ['dee', 'Bring your journal.']
    ],
    real: 'Visit the place in your journal you care about most.', easy: 'Choose it from memory.',
    needs: [{ t: 'tick', say: 'Go there, or picture it' }, { t: 'vault', n: 1, say: 'Clear the Stillframe, at any Relay Vault' }],
    end: [
      ['ren', 'In here it never closes.'],
      ['you', 'In here nobody ever comes in.'],
      ['', 'You open the stamp book: what you did, and where you had to be to do it.'],
      ['note', '1.2'],
      ['ren', '(a long pause) Help me carry it. The photograph on the counter. It’s further than you think.'],
      ['dee', 'Then you’d better not carry it alone.'],
      ['', 'The archive opens. The copies are not deleted. They go home as memories, to the places they came from.'],
      ['', 'Most arrive. Then one reply comes back, from a signal that is on no map.'],
      ['', '“You sent everything home but me.”']
    ], give: { title: 'Map-Keeper', bits: ['hexwall', LARGE] }
  }
];
/** The Hexlings in the last vault: the counter, the forecourt and the shutter. */
export const STILLFRAME = ['hexchrono', 'hextether', 'hexwall'];

// from: how far the main story has to be. again: may be done once a day.
export const SIDE = [
  {
    id: 's1', from: 1, who: 'path', n: 'The Other Way', hook: 'I bet you’ve never taken one of your own streets.',
    real: 'Make a trip you know by a different public route that you already know is safe.', easy: 'Take one new room, path or corner, or trace a new route on the map.',
    needs: [{ t: 'tick', say: 'Go the other way' }, { t: 'walk', n: 100, say: 'Walk 100 m' }, { t: 'beat', k: 'hexecho', n: 1, say: 'Beat the Hex-Echo at the end' }], give: { stamp: 'route', bits: ['hexecho', SMALL] }
  },
  {
    id: 's2', from: 1, who: 'path', n: 'Tourist at Home', hook: 'Pretend you got off a bus here this morning. What would you go and see?',
    real: 'Visit a landmark: a library, museum, market, artwork or viewpoint. With real streets on, the map knows which is which.', easy: 'Ask someone about one, or look it up at home.',
    needs: [{ t: 'kind', any: ['library', 'museum', 'market', 'artwork', 'viewpoint', 'heritage', 'community'], say: 'Visit a landmark, or learn about one' }, { t: 'node', n: 1, say: 'Spin a Data Node' }], give: { stamp: 'visitor', script: 'gust' }
  },
  {
    id: 's10', from: 3, who: 'list', n: 'Ask an Elder', hook: 'Listen to the end. Don’t check your phone. The owl can wait.',
    real: 'Ask an older person you know what a place nearby was like. Ask before you write any of it down.', easy: 'Share a memory of your own.',
    needs: [{ t: 'tick', say: 'Hear the story' }, { t: 'debug', k: 'hexchrono', n: 1, say: 'Debug the Hex-Chrono' }], give: { script: 'hexchrono' }
  },
  {
    id: 's11', from: 3, who: 'list', n: 'What Does It Say', hook: 'Signs only tell you what somebody chose to write. Read one, then ask who is missing.',
    real: 'Read a public plaque, sign or museum panel. Write one thing you did not know, and one voice you think is missing.', easy: 'Use a library book, or something you read at home.',
    needs: [{ t: 'tick', say: 'Read a sign' }, { t: 'note', say: 'Write what you learned, and who is missing' }], give: { stamp: 'sign', bits: ['hexchrono', SMALL] }
  },
  {
    id: 's6', from: 5, who: 'tink', n: 'Say Hello to a Maker', hook: 'Ask what they’re proud of, not what it costs. You’re not there to buy. If you want to later, that’s your business.',
    real: 'At a stall, shop or studio that welcomes it, greet the maker and ask what they make. Only when they are not busy.', easy: 'Ask about a craft in your own family.', care: ASK,
    needs: [{ t: 'tick', say: 'Say hello' }], give: { title: 'Maker’s Friend', bits: ['hexwall', SMALL] }
  },
  {
    id: 's7', from: 5, who: 'pim', n: 'Market Morning', hook: 'You walked, so here I am. Now, what’s good today?',
    real: 'Walk through a public or community market. Notice three things made or grown nearby.', easy: 'Name three things in your kitchen and find out where one was made.',
    needs: [{ t: 'note', say: 'Write down three things' }], give: { script: 'overclock' }
  },
  {
    id: 's8', from: 5, who: 'dee', n: 'Fix, Don’t Bin', hook: 'A button counts. I’ve seen engineers beaten by a button.',
    real: 'Mend something of your own, or take it to someone who can. Nothing that plugs into the mains.', easy: 'Learn how it would be mended.',
    needs: [{ t: 'tick', say: 'Mend it, or learn how' }, { t: 'forge', n: 1, say: 'Forge a Script' }], give: { bits: ['hextether', MEDIUM] }
  },
  {
    id: 's9', from: 5, who: 'tink', n: 'Word of Mouth', hook: 'The best sign a shop ever had was somebody saying its name.',
    real: 'Recommend a local business or maker you already like to someone, in your own way. The game posts nothing.', easy: 'Tell someone at home.',
    needs: [{ t: 'tick', say: 'Recommend them' }, { t: 'node', n: 1, say: 'Spin a Data Node' }], give: { bits: ['hexwall', SMALL] }
  },
  {
    id: 's13', from: 7, who: 'care', n: 'Five Minutes', again: true, hook: 'If you’re not sure what it is, you’re sure enough. Leave it.',
    real: 'Spend five minutes on a place: bin your own litter and up to three dry, safe pieces, water a plant you look after, or report something broken to whoever fixes it.', easy: 'Tidy a shared shelf or corner at home.', care: LITTER,
    needs: [{ t: 'tick', say: 'Spend five minutes' }, { t: 'beat', k: 'hextether', n: 1, say: 'Beat a Hex-Tether' }], give: { stamp: 'cared', bits: ['hextether', SMALL] }
  },
  {
    id: 's15', from: 7, who: 'list', n: 'Quiet Visitor', hook: 'Nothing to collect. Just sit, and let the place talk.',
    real: 'Sit for five minutes in a park or public garden and only listen.', easy: 'By a window.',
    needs: [{ t: 'wait', n: 5, say: 'Sit and listen for five minutes' }], give: { stamp: 'quiet', energy: 100 }
  },
  {
    id: 's16', from: 9, who: 'care', n: 'Two Pairs of Shoes', hook: 'It’s the same street. It’s a different walk.',
    real: 'Walk with someone. They do not need the game.', easy: 'Take a call together, or sit with them.',
    needs: [{ t: 'tick', say: 'Walk together' }, { t: 'beat', n: 2, say: 'Beat two Hexlings of any kind' }], give: { stamp: 'together', bits: ['hexburst', MEDIUM] }
  },
  {
    id: 's12', from: 9, who: 'list', n: 'Good Morning', hook: 'Learn the greeting from somebody who is happy to teach you. Then use it.',
    real: 'Learn to greet someone in a language spoken around you that you do not speak.', easy: 'Ask a friend or someone in your family.',
    needs: [{ t: 'tick', say: 'Learn a greeting' }], give: { title: 'Good Neighbour' }
  },
  {
    id: 's19', from: 9, who: 'dee', n: 'Teach a Courier', hook: 'You only know a thing once you’ve shown somebody else.',
    real: 'Show someone how to play, or how to read a map.', easy: 'Explain one thing you worked out yourself.',
    needs: [{ t: 'tick', say: 'Teach someone' }], give: { title: 'Guide' }
  }
];
export const QUESTS = Object.fromEntries([...MAIN, ...SIDE].map(q => [q.id, q]));
const isMain = id => MAIN.some(m => m.id == id);

export const newQuests = () => ({ main: 0, open: {}, done: {}, days: {}, stamps: {}, titles: [], notes: {} });
export const mainQuest = q => MAIN[q.main] || null;
export const sideQuests = q => SIDE.filter(s => q.main >= s.from);
const kinds = q => Object.keys(q.stamps).length;
const goal = need => need.n || 1;

/** How far each need of an open quest is: [{need, n, of, ok}]. */
export function progress(q, id) {
  const p = q.open[id];
  return QUESTS[id].needs.map((need, i) => {
    const of = goal(need), n = need.t == 'stamps' ? Math.min(of, kinds(q)) : need.t == 'wait' ? (p?.c[i] === true ? of : 0) : Math.min(of, +p?.c[i] || 0);
    return { need, n, of, ok: !!p && n >= of };
  });
}
export const ready = (q, id) => !!q.open[id] && progress(q, id).every(p => p.ok);

/** Can this quest be started? A main quest only in its turn, a side quest once (or once a day). */
export function canStart(q, id, today = '') {
  if (q.open[id]) return false;
  if (isMain(id)) return mainQuest(q)?.id == id;
  const s = QUESTS[id];
  return !!s && q.main >= s.from && (!q.done[id] || !!s.again && q.days[id] != today);
}
export function start(q, id, today) {
  if (!canStart(q, id, today)) return false;
  q.open[id] = { c: QUESTS[id].needs.map(() => 0), at: [] };
  return true;
}

const fits = (need, e) => need.t == 'walk' ? e.t == 'walk' : need.t == 'beat' ? e.t == 'beat' && (!need.k || need.k == e.k) : need.t == 'debug' ? e.t == 'beat' && e.debugged && need.k == e.k
  : need.t == 'kind' ? e.t == 'kind' && need.any.includes(e.kind) : need.t == e.t && ['node', 'shop', 'forge', 'boss', 'vault'].includes(e.t);

/**
 * Something happened in the game: {t:'walk', n}, {t:'beat', k, debugged}, {t:'node', at}, {t:'kind', kind}, {t:'shop'},
 * {t:'forge'}, {t:'boss'} or {t:'vault'}. Returns the needs it finished: [{id, need, ready}].
 */
export function happened(q, e) {
  const out = [];
  for (const [id, p] of Object.entries(q.open)) QUESTS[id].needs.forEach((need, i) => {
    if (!fits(need, e) || +p.c[i] >= goal(need)) return;
    if (need.t == 'node') { if (p.at.includes(e.at)) return; p.at.push(e.at); }
    p.c[i] = Math.min(goal(need), p.c[i] + (e.t == 'walk' ? e.n : 1));
    if (p.c[i] >= goal(need)) out.push({ id, need, ready: ready(q, id) });
  });
  return out;
}

export const NOTE_MAX = 160;
/** The player's own part: a tick, a note, or five quiet minutes (`now` in ms; the first call starts them). */
export function answer(q, id, i, { text = '', now = 0 } = {}) {
  const p = q.open[id], need = QUESTS[id]?.needs[i];
  if (!p || !need) return false;
  if (need.t == 'tick' || need.t == 'kind') p.c[i] = 1;
  else if (need.t == 'note') { const t = String(text).replace(/\s+/g, ' ').trim().slice(0, NOTE_MAX); if (!t) return false; q.notes[id] = t; p.c[i] = 1; }
  else if (need.t == 'wait') { if (p.c[i] === true) return true; if (!p.c[i]) { p.c[i] = now; return false; } if (now - p.c[i] < need.n * 60000) return false; p.c[i] = true; }
  else return false;
  return true;
}
/** Seconds left of a quiet sit, or null when it has not begun. */
export const left = (q, id, i, now) => { const c = q.open[id]?.c[i]; return c === true ? 0 : c ? Math.max(0, Math.ceil((QUESTS[id].needs[i].n * 60000 - (now - c)) / 1000)) : null; };

/** Ends a quest that is ready and returns what it gives, or null. Stamps and titles are kept here; the rest is the caller's. */
export function finish(q, id, today = '') {
  if (!ready(q, id)) return null;
  const { give } = QUESTS[id];
  delete q.open[id];
  q.done[id] = (q.done[id] || 0) + 1; q.days[id] = today;
  if (give.stamp) q.stamps[give.stamp] = (q.stamps[give.stamp] || 0) + 1;
  if (give.title && !q.titles.includes(give.title)) q.titles.push(give.title);
  if (isMain(id)) q.main++;
  return give;
}

/** The Hexlings the open quests are waiting for, so that one can always be found. */
export function wanted(q) {
  const out = new Set();
  for (const id of Object.keys(q.open)) for (const { need, ok } of progress(q, id)) if (!ok && need.k && (need.t == 'beat' || need.t == 'debug')) out.add(need.k);
  return [...out];
}

/** Is the story waiting for its last vault? */
export const wantsVault = q => !!q.open['6'] && !progress(q, '6')[1].ok;

/** Whatever was saved, made safe: unknown quests, stamps and odd values are dropped. */
export function tidy(j) {
  const q = newQuests(), num = (v, most) => Number.isFinite(v) ? Math.max(0, Math.min(most, Math.floor(v))) : 0;
  if (!j || typeof j != 'object') return q;
  q.main = num(j.main, MAIN.length);
  for (const [id, v] of Object.entries(j.done || {})) if (QUESTS[id] && num(v, 1e4)) q.done[id] = num(v, 1e4);
  for (const [k, v] of Object.entries(j.stamps || {})) if (Object.hasOwn(STAMPS, k) && num(v, 1e4)) q.stamps[k] = num(v, 1e4);
  for (const [id, v] of Object.entries(j.days || {})) if (QUESTS[id] && /^[\d-]{0,10}$/.test(v)) q.days[id] = v;
  const titles = Object.values(QUESTS).map(x => x.give.title).filter(Boolean);
  q.titles = Array.isArray(j.titles) ? titles.filter(t => j.titles.includes(t)) : [];
  for (const [id, t] of Object.entries(j.notes || {})) if (QUESTS[id] && typeof t == 'string') q.notes[id] = t.slice(0, NOTE_MAX);
  for (const [id, p] of Object.entries(j.open || {})) {
    const quest = QUESTS[id];
    if (!quest || !p || !Array.isArray(p.c) || (isMain(id) ? MAIN[q.main]?.id != id : q.main < quest.from)) continue;
    q.open[id] = { c: quest.needs.map((need, i) => need.t == 'wait' ? (p.c[i] === true ? true : num(p.c[i], 1e14)) : num(p.c[i], goal(need))), at: Array.isArray(p.at) ? p.at.filter(a => typeof a == 'string').slice(0, 9) : [] };
  }
  return q;
}
