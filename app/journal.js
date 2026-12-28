// The Journal: the story, the side quests and the stamp book. What happens and when is decided in core/quests.js.
import { MAIN, SIDE, QUESTS, STAMPS, NOTE_MAX, crew, mainQuest, sideQuests, progress, ready, canStart, start, answer, finish, left } from '../core/quests.js';
import { CR, ST } from '../core/content.js';

const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const cap = t => t[0].toUpperCase() + t.slice(1);
// Drawn on the stamps, on a 24 x 24 grid.
const MARKS = {
  noticed: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z', told: 'M3 5h13v8H8l-4 4v-4H3zM10 16h6l4 3v-3h1V9h-3',
  cared: 'M12 21v-9M12 13c-5 0-7-3-7-7 5 0 7 3 7 7zM12 11c0-4 2-6 7-6 0 4-3 6-7 6z', together: 'M8 11a3 3 0 100-6 3 3 0 000 6zM16 11a3 3 0 100-6 3 3 0 000 6zM3 19c0-4 2-6 5-6s4 2 4 3c0-1 1-3 4-3s5 2 5 6',
  route: 'M5 20a2 2 0 100-4 2 2 0 000 4zM19 8a2 2 0 100-4 2 2 0 000 4zM7 18h7a3 3 0 000-6h-4a3 3 0 010-6h7', visitor: 'M12 21s7-7 7-12a7 7 0 10-14 0c0 5 7 12 7 12zM12 7a2 2 0 100 4 2 2 0 000-4z',
  sign: 'M4 4h16v10H4zM8 8h8M8 11h5M12 14v7', quiet: 'M7 10a5 5 0 1110 0c0 4-4 4-4 8a3 3 0 01-5 2M10 10a2 2 0 114 0'
};
const HOW = { noticed: 'Notice something a map would miss', told: 'Pass a story on', cared: 'Look after a place', together: 'Do something with someone', route: 'Take a way you have not tried', visitor: 'Visit a landmark near home', sign: 'Read what a sign says', quiet: 'Sit still and listen' };
const COLOURS = { dee: '#ffb03a', pim: '#5dffa8', ren: '#c9a2ff', still: '#c9a2ff' };

/**
 * hooks: state() the save, save(), reward(give) pays it out and returns lines to show, go(need) leads to what a need asks for,
 * began() after a quest starts, say(sound).
 */
export function createJournal(el, hooks) {
  let tab = 'story', ended = null, clock = 0;
  const q = () => hooks.state().q;
  const people = () => crew(hooks.state().hero?.model);
  const names = t => t.replace(/\{(\w+)\}/g, (m, k) => people()[k]?.n || m);

  function face(who) {
    const p = people()[who], id = p?.id || who == 'you' && hooks.state().hero?.model;
    return id ? `<img src="app/art/model/${id}-face.webp" alt="" width="44" height="44">` : `<i style="background:${COLOURS[who] || '#8fb6cc'}" aria-hidden="true">${who == 'still' ? 'S' : cap(who)[0]}</i>`;
  }
  const called = who => who == 'you' ? esc(hooks.state().hero?.name || 'You') : who == 'still' ? 'Stillframe' : people()[who] ? `${people()[who].n}, ${people()[who].job}` : cap(who);
  const talk = lines => `<div class="talk">${lines.map(([who, words]) => who == '' ? `<p class="scene">${words}</p>`
    : who == 'note' ? `<p class="mine"><small>From your journal</small>${esc(q().notes[words] || 'Something small that no map had. You remember it.')}</p>`
      : `<div class="line ${who == 'you' ? 'you' : ''}">${face(who)}<p><small>${called(who)}</small>${names(words)}</p></div>`).join('')}</div>`;
  const task = quest => `<div class="task"><p><b>Out there</b>${quest.real}</p><p><b>Or the easy way, which counts the same</b>${quest.easy}</p>${quest.care ? `<p class="care"><b>Take care</b>${quest.care}</p>` : ''}</div>`;
  const pay = ({ bits, script, part, stamp, title, energy }) => [stamp && `the “${STAMPS[stamp]}” stamp`, title && `the title ${title}`, script && `the Script ${ST[script].n}`, part && `a ${CR[part].n} part`, bits && `${bits[1]} ${CR[bits[0]].n} Bits`, energy && 'full Grid Energy'].filter(Boolean).join(', ');

  function needs(id) {
    return `<div class="needs">${progress(q(), id).map(({ need, n, of, ok }, i) => {
      const s = left(q(), id, i, Date.now()), own = need.t == 'tick' || need.t == 'kind';
      const act = ok ? '' : own ? `<button data-do="tick" data-id="${id}" data-i="${i}">I did it</button>`
        : need.t == 'wait' ? s === null ? `<button data-do="wait" data-id="${id}" data-i="${i}">Start</button>` : `<output data-wait="${id}" data-i="${i}">${time(s)}</output>`
          : need.t == 'note' ? '' : `<button data-do="go" data-id="${id}" data-i="${i}">Show me</button>`;
      return `<div class="step ${ok ? 'ok' : ''}"><i aria-hidden="true"></i><span><b>${need.say}</b>${ok ? '<small>Done</small>' : of > 1 && need.t != 'wait' ? `<small>${Math.floor(n)} of ${of}</small>` : ''}${need.t == 'note' && !ok ? `<textarea maxlength="${NOTE_MAX}" rows="2" aria-label="${need.say}" placeholder="A few words. They stay on this phone."></textarea><button data-do="note" data-id="${id}" data-i="${i}">Keep it</button>` : ''}</span>${act}</div>`;
    }).join('')}</div>${ready(q(), id) ? `<button class="go wide" data-do="finish" data-id="${id}">Finish “${QUESTS[id].n}”</button>` : ''}`;
  }
  const time = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  function story() {
    const m = mainQuest(q()), past = MAIN.slice(0, q().main - (ended && MAIN.includes(QUESTS[ended.id]) ? 1 : 0));
    const now = ended && MAIN.includes(QUESTS[ended.id]) ? `<h2>${QUESTS[ended.id].n}</h2>${talk(QUESTS[ended.id].end)}${ended.lines}<button class="go wide" data-do="on">${m ? 'Carry on' : 'Close the book'}</button>`
      : !m ? '<h2>Open Town</h2><p>You have finished the story. Dee keeps a stool free at the Workshop, and the side quests are still yours.</p>'
        : `<p class="chapter">${m.ch}</p>${m.ch.endsWith(m.n) ? '' : `<h2>${m.n}</h2>`}${q().open[m.id] ? `<details><summary>What was said</summary>${talk(m.intro)}</details>` : talk(m.intro)}${task(m)}${q().open[m.id] ? needs(m.id) : `<p class="small">Gives ${pay(m.give)}. Take as long as you like.</p><button class="go wide" data-do="start" data-id="${m.id}">Take this on</button>`}`;
    return now + (past.length ? `<h2>The story so far</h2>${past.map(p => `<details><summary>${p.n}</summary>${talk([...p.intro, ...p.end])}</details>`).join('')}` : '');
  }

  function side() {
    const all = sideQuests(q()), day = hooks.today(), later = SIDE.length - all.length;
    const card = s => { const open = q().open[s.id], can = canStart(q(), s.id, day);
      return `<details ${open ? 'open' : ''}><summary>${s.n}${open ? ready(q(), s.id) ? '<em>ready</em>' : '<em>started</em>' : ''}</summary>${talk([[s.who, s.hook]])}${task(s)}${open ? needs(s.id) : can ? `<p class="small">Gives ${pay(s.give)}.${s.again ? ' You can do this one again every day.' : ''}</p><button class="go wide" data-do="start" data-id="${s.id}">Take this on</button>` : `<p class="small">Done for today. It comes back tomorrow.</p>`}</details>`; };
    const live = all.filter(s => !q().done[s.id] || s.again), done = all.filter(s => q().done[s.id] && !s.again);
    return `${ended ? `<h2>${QUESTS[ended.id].n}: done</h2>${ended.lines}<button class="go wide" data-do="on">Carry on</button>` : ''}
      ${live.length ? `<p>Small things to do nearby, in any order. Nothing costs money, and nothing runs out.</p>${live.map(card).join('')}` : all.length ? '<p>You have done all of these.</p>' : '<p>The first ones open when you finish the prologue of the story.</p>'}
      ${later && all.length ? `<p class="small">${later} more open${later == 1 ? 's' : ''} up as the story goes on.</p>` : ''}${done.length ? `<h2>Finished</h2><p>${done.map(s => s.n).join(', ')}</p>` : ''}`;
  }

  function stamps() {
    const got = q().stamps, notes = Object.entries(q().notes).filter(([id]) => QUESTS[id]);
    return `<p>A stamp for each kind of thing you do out there. ${Object.keys(got).length} of ${Object.keys(STAMPS).length} so far.</p><div class="stamps">${Object.entries(STAMPS).map(([k, n]) =>
      `<div class="stamp ${got[k] ? 'got' : ''}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/><circle cx="24" cy="24" r="18.500"/><path d="${MARKS[k]}" transform="translate(12 12)"/></svg><b>${n}</b><small>${got[k] ? got[k] > 1 ? `${got[k]} times` : 'Stamped' : HOW[k]}</small></div>`).join('')}</div>
      ${q().titles.length ? `<h2>Titles</h2><p>${q().titles.join(', ')}</p>` : ''}
      <h2>Your notes</h2><p class="small">Only on this phone. They are not part of your save code.</p>${notes.length ? notes.map(([id, t]) => `<p class="mine"><small>${QUESTS[id].n}</small>${esc(t)}</p>`).join('') : '<p>Nothing written yet.</p>'}`;
  }

  function render() {
    el.innerHTML = `<div class="tabs" role="tablist">${[['story', 'Story'], ['side', 'Side quests'], ['stamps', 'Stamp book']].map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${tab == k}">${n}</button>`).join('')}</div>${{ story, side, stamps }[tab]()}`;
    clearInterval(clock); if (el.querySelector('[data-wait]')) clock = setInterval(tick, 500);
  }
  // Counts down a quiet sit, also when the phone has slept in between.
  function tick() {
    const out = el.querySelector('[data-wait]');
    if (!out || !el.offsetParent) return clearInterval(clock);
    const { wait: id, i } = out.dataset, s = left(q(), id, +i, Date.now());
    if (s > 0) return void (out.textContent = time(s));
    answer(q(), id, +i, { now: Date.now() }); hooks.save(); hooks.say('notify'); render();
  }

  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const { do: what, id, i, tab: to } = b.dataset;
    if (to) { tab = to; ended = null; hooks.say('tap'); return render(); }
    if (what == 'start') { start(q(), id, hooks.today()); hooks.began(); hooks.say('confirm'); }
    else if (what == 'go') return hooks.go(QUESTS[id].needs[+i], () => { tab = 'stamps'; render(); });
    else if (what == 'on') ended = null;
    else if (what == 'finish') {
      const give = finish(q(), id, hooks.today()); if (!give) return;
      ended = { id, lines: `<div class="gift">${hooks.reward(give).map(t => `<div class="won-row"><b>${t}</b></div>`).join('')}</div>` };
      hooks.say('levelUp');
    } else {
      const field = what == 'note' && b.parentNode.querySelector('textarea');
      if (!answer(q(), id, +i, { text: field?.value, now: Date.now() }) && what == 'note') return field.focus();
      hooks.say('tap');
    }
    hooks.save(); render();
    if (what == 'finish' || what == 'on' || what == 'start') el.closest('.scr').scrollTop = 0;
  });

  return {
    /** Shows the tab with something to do: a finished side quest first, else the story. */
    open() { ended = null; const s = Object.keys(q().open).find(id => ready(q(), id)); tab = s && !MAIN.includes(QUESTS[s]) ? 'side' : 'story'; render(); },
    render
  };
}

/** What the button on the map says about the story: [label, words], or null once it is over. */
export function headline(q) {
  const done = Object.keys(q.open).find(id => ready(q, id));
  if (done) return ['READY', `Finish “${QUESTS[done].n}”`];
  const m = mainQuest(q); if (!m) return null;
  if (!q.open[m.id]) return ['STORY', m.n];
  const p = progress(q, m.id).find(p => !p.ok);
  return ['STORY', p.need.say + (p.of > 1 && p.need.t != 'wait' ? ` (${Math.floor(p.n)} of ${p.of})` : '')];
}
