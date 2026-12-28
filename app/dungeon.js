// The network screen: draws the rooms and hands fights to the ordinary battle. Rules are in core/dungeon.js.
import { NETWORKS, enter, exits, move, resolve, flip, blocked, guardOf } from '../core/dungeon.js';
import { CR, ST } from '../core/content.js';
import { SETS, loadout } from '../core/parts.js';
import { spr, icon, botKey } from './render/art.js';

const SHUT = { gate: 'locked, needs a key', surge: 'surge is on', fallen: 'collapsed', hatch: 'opens from the other side' };
const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const arrow = (a, b) => b.y < a.y ? '↑' : b.y > a.y ? '↓' : b.x < a.x ? '←' : '→';
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

/** `hooks`: save() the whole save, state() returns it, show(screen), fight(spec), say(sound). */
export function createNetworkView(el, hooks) {
  let id = 'sluice', asking = null, note = '';
  const net = () => NETWORKS[id];
  const state = () => {
    const S = hooks.state(), saved = S.net?.[id], clean = enter(net(), saved);
    S.net = { ...S.net, [id]: clean };
    return clean;
  };

  // Pays out what a room or the boss held, and says what happened.
  function take(events) {
    const S = hooks.state();
    return events.map(e => {
      if (e.script) S.own[e.script] = (S.own[e.script] || 0) + 1;
      for (const [k, n] of Object.entries(e.bits || {})) S.bits[k] = (S.bits[k] || 0) + n;
      const got = [e.script && `the ${ST[e.script].n} script`, ...Object.entries(e.bits || {}).map(([k, n]) => `${n} ${CR[k].n} Bits`)].filter(Boolean).join(' and ');
      return {
        unlock: 'The key turns. The gate stays open.', hatch: 'The hatch swings open. That is a shortcut now.', collapse: 'The floor collapses behind you.',
        key: 'You found a key.', cache: `Data cache: ${got}.`, rest: 'Rest point. Health restored.', done: `Network cleared! Prize: ${got}.`,
        lost: 'You were thrown back to your last rest point.'
      }[e.type];
    }).filter(Boolean).join(' ');
  }

  function go(to) {
    const st = state(), r = move(net(), st, to);
    asking = null;
    if (r.why) note = `${net().rooms[to].n}: ${SHUT[r.why] || 'not next to you'}.`;
    else if (r.fight) { asking = to; note = ''; }
    else { note = take(r.events); hooks.say(); }
    hooks.save(); render();
  }

  function fight() {
    const st = state(), to = asking, g = to && guardOf(net(), st, to);
    if (!g) return;
    const room = net().rooms[to];
    asking = null; note = '';
    hooks.fight({ kind: 'net', net: id, to, k: g.k, seed: g.seed, level: g.level, stage: g.stage, boss: !!g.boss, zone: room.zone, hp: st.hp, charge: 2.5 });
  }

  /** Records the battle `b` and returns the line for the result card. */
  function finish(b) {
    id = b.m.net;
    const st = state(), events = resolve(net(), st, b.m.to, !b.lost, b.p.hp);
    note = take(events);
    hooks.save();
    return note;
  }

  function render() {
    const S = hooks.state(), N = net(), st = state(), rooms = Object.entries(N.rooms), here = N.rooms[st.at];
    const cols = Math.max(...rooms.map(([, r]) => r.x)) + 1, rows = Math.max(...rooms.map(([, r]) => r.y)) + 1;
    const px = r => (r.x + .5) / cols * 100, py = r => (r.y + .5) / rows * 100;
    // visited rooms are drawn in full, their neighbours as unknown, the rest not at all
    const seen = new Set(st.seen), near = new Set(N.links.flatMap(l => [seen.has(l.a) && l.b, seen.has(l.b) && l.a]).filter(Boolean));
    const known = k => seen.has(k) || near.has(k);
    let lines = '', tags = '';
    for (const l of N.links) {
      if (!seen.has(l.a) && !seen.has(l.b)) continue;
      const a = N.rooms[l.a], b = N.rooms[l.b], opened = st.open.includes(`${l.a}-${l.b}`);
      const why = blocked(st, l, l.hatch ? l.a === l.hatch ? l.b : l.a : l.a); // a closed hatch is shown from its locked side
      const kind = why === 'fallen' ? 'fallen' : l.surge ? st.surge ? 'surge' : 'calm' : l.gate && !opened ? 'gate' : l.hatch && !opened ? 'hatch' : l.fragile ? 'fragile' : '';
      lines += `<line class="${kind}" x1="${px(a)}" y1="${py(a)}" x2="${px(b)}" y2="${py(b)}" vector-effect="non-scaling-stroke"/>`;
      const tag = { fallen: 'gone', surge: 'surge on', calm: 'surge off', gate: 'gate', hatch: 'hatch', fragile: 'weak' }[kind];
      if (tag) tags += `<span class="tag ${kind}" style="left:${(px(a) + px(b)) / 2}%;top:${(py(a) + py(b)) / 2}%">${tag}</span>`;
    }
    const nodes = rooms.filter(([k]) => known(k)).map(([k, r]) => {
      const g = guardOf(N, st, k), been = seen.has(k), mine = k === st.at;
      const marks = been ? [r.rest && 'rest', r.switch && 'switch', r.key && !st.got.includes(k) && 'key', r.cache && !st.got.includes(k) && 'cache'].filter(Boolean).join(', ') : '';
      const label = `${been ? r.n : 'Unexplored room'}${g ? `, guarded by ${CR[g.k].n}` : ''}${marks ? `, ${marks}` : ''}${mine ? ', you are here' : ''}`;
      return `<button class="room${mine ? ' here' : ''}${been ? '' : ' unknown'}${g?.boss ? ' boss' : ''}" data-room="${k}" style="left:${px(r)}%;top:${py(r)}%" aria-label="${esc(label)}">` +
        `${g ? `<img src="${g.boss ? `app/art/cut/${g.k}.webp` : icon(g.k)}" alt="">` : mine ? '<canvas width="96" height="96"></canvas>' : ''}<b>${been ? esc(r.n) : '?'}</b>${marks ? `<small>${marks}</small>` : ''}</button>`;
    }).join('');

    const max = 100 + SETS[loadout(S.parts).legs].legs.hp, hp = Math.min(max, st.hp ?? max), g = asking && guardOf(N, st, asking);
    const actions = g
      ? `<p class="warn"><b>${CR[g.k].n}</b> guards that room. ${esc(CR[g.k].d)}</p><button id="netFight" class="go">Fight ${CR[g.k].n}</button><button id="netWait">Not yet</button>`
      : (here.switch ? `<button id="netSwitch" class="go">Turn the surge ${st.surge ? 'off' : 'on'}</button>` : '') +
      exits(N, st).map(({ to, why }) => {
        const r = N.rooms[to], guard = guardOf(N, st, to);
        return `<button data-go="${to}" class="${why ? 'shut' : ''}">${arrow(here, r)} ${seen.has(to) ? esc(r.n) : 'Unexplored'}<small>${why ? SHUT[why] : guard ? `guarded by ${CR[guard.k].n}` : 'open'}</small></button>`;
      }).join('');

    el.innerHTML = `<div><header><h1>${esc(N.n)}</h1><button class="go" id="netLeave">Jack out</button></header>
      <p class="stats"><span>Health <b>${hp} / ${max}</b></span><span>Keys <b>${st.keys}</b></span>${st.done ? '<span class="clear">Cleared</span>' : ''}</p>
      <div class="netmap"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${tags}${nodes}</div>
      <h2>${esc(here.n)}</h2><p>${esc(here.d)}</p><p class="note" role="status">${esc(note)}</p><div class="ways">${actions}</div></div>`;
    const cv = el.querySelector('canvas');
    if (cv) spr(cv.getContext('2d'), botKey(S.parts), 48, 90, 84, { px: 56 });
    if (g) el.querySelector('#netFight').scrollIntoView({ block: 'nearest' });
  }

  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'netLeave') { asking = null; hooks.show('map'); }
    else if (b.id === 'netFight') fight();
    else if (b.id === 'netWait') { asking = null; render(); }
    else if (b.id === 'netSwitch') { const st = state(); flip(net(), st); note = st.surge ? 'The surge roars back.' : 'The surge dies down.'; hooks.save(); hooks.say(); render(); }
    else if (b.dataset.go) go(b.dataset.go);
    else if (b.dataset.room && b.dataset.room !== state().at) go(b.dataset.room);
  });
  addEventListener('keydown', e => {
    const d = DIRS[e.key];
    if (!d || !el.classList.contains('on') || document.querySelector('#res.on')) return;
    e.preventDefault();
    const st = state(), here = net().rooms[st.at];
    const way = exits(net(), st).find(({ to }) => net().rooms[to].x - here.x === d[0] && net().rooms[to].y - here.y === d[1]);
    if (way) go(way.to);
  });

  return {
    open(which) { id = which; asking = null; note = ''; hooks.show('net'); },
    render, finish
  };
}
