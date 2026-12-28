// What everything is, in words: the notes shown when you tap something, and the chapters of How to play.
// lookUp() finds the note for whatever was tapped. Numbers come from the rules, so a note cannot go out of date.
import { ST, CR, MAXLV, STAGES, describe, cost } from '../core/content.js';
import { DECK_MIN, DECK_MAX, COPIES, CAPTURE_COST, chipCooldown } from '../core/battle.js';
import { SETS, SLOT_NAMES } from '../core/parts.js';
import { ULT, bodyUltima, earned } from '../core/ultimas.js';
import { CRAFT_COST, DAILY_GOAL_M, TRADE_SIZE, RARE_SIZE } from '../core/world.js';
import { FRAMES } from './render3d/frames.js';

const total = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
const JOBS = { 'Set-up': 'Play a set-up first, then hit hard.', Payoff: 'Save a payoff for a Hexling that is stunned or about to attack.', Defence: 'Defence keeps you standing.', Tempo: 'Tempo keeps RAM and Scripts coming.', Risk: 'A risk: you pay health for speed.', 'Clean-up': 'Clean-up is for when there are several.' };

/** A Script in words: its price, its recharge, what it does and what that is good for. */
export function script(k, S) {
  const [job, ...rest] = describe(k, S.lv?.[k] || 1).split('. ');
  return [ST[k].n, `Costs ${ST[k].c} RAM, ready again after ${chipCooldown(k)} s. ${rest.join('. ')}. ${JOBS[job] || ''}`.trim()];
}

// Places and things on the map.
export const SPOTS = {
  mob: m => [CR[m.k].n, `A Hexling, a virus loose in the streets. ${CR[m.k].d}`],
  depot: () => ['The depot giant', 'A Hex-Wall half as large again. It has more health and an extra attack, so bring a good Toolkit. Beating it wins an Ultima.'],
  kiosk: () => ['Data Node', 'Spin its disc for free Scripts and a head start in your next battle. It recharges in a minute.'],
  shop: () => ['Workshop', 'Trade spare Scripts here, or forge the exact one you want from Bits.'],
  vault: () => ['Relay Vault', 'Three battles in a row for a rare Script, or a way into a network to explore.'],
  trader: () => ['Script Trader', `Swaps ${TRADE_SIZE} spare Scripts for a random one, or ${RARE_SIZE} for a rare Hexling Script. Gone after 15 minutes.`],
  term: () => ['Terminal', 'A spot where you joined Wi-Fi. Jacking in fills your Grid Energy and calls a Hexling, once every half hour.'],
  street: () => ['Street', 'Your Courier walks to the spot you tap. Drag to turn the map and pinch to zoom.']
};

// Everything with a fixed place on a screen. A function gets the save.
const WHAT = [
  // ---- the map
  ['#ava', () => ['Your Courier', 'This is you on the map. Change your look and name here.']],
  ['.cell.lvl', S => ['Courier level', `${Math.floor(S.xp % 60)} of 60 XP to the next one. Winning gives 20 XP and debugging 35. Each level adds 8 health, and Hexlings get tougher until level ${STAGES.length}.`]],
  ['.cell.power', () => ['Grid Energy', 'Walking fills it. The fuller it is, the more RAM your next battle starts with. A battle uses it all.']],
  ['.cell.money', () => ['Bits', 'Hexlings drop Bits of their own kind. Spend them under Crafting.']],
  ['#bNorth', () => ['Compass', 'The red end points north. Tap it to face that way again after turning the map.']],
  ['#dist', () => ['Distance', `How far you have walked in all, and today. ${DAILY_GOAL_M} m in a day brings a Script Trader.`]],
  ['#goal', () => ['What next', 'Your next first step, or where the story stands. Nothing in the game is locked behind it.']],
  ['#bQuest', () => ['Journal', 'The story, side quests for the real world, and your stamp book.']],
  ['#detect', () => ['In range', 'You are close enough to meet this Hexling. Find it first, then the battle starts.']],
  ['#bBook', () => ['Toolkit', `Your Scripts. Choose the ${DECK_MIN} to ${DECK_MAX} you take into battle.`]],
  ['#bAlb', () => ['Crafting', 'Every Hexling you have met, and what you can make from its Bits.']],
  ['#bMenu', () => ['Menu', 'The garage, places nearby, help, settings and ways to walk.']],
  ['#bTrader', () => ['Script Trader', `Walk ${DAILY_GOAL_M} m in a day and one sets up at a Data Node for 15 minutes, to swap your spare Scripts.`]],
  ['#bView', () => ['Scanner', 'Looks through your camera, with everything nearby in its real direction. The picture never leaves your phone.']],
  ['#near button', () => ['Nearby Hexling', 'The three closest, with how far they are. Tap one to walk to it.']],
  ['#bGarage', () => ['Digitar garage', 'Your Digitar fights for you. Change its body, parts and Ultima here.']],
  ['#bPlaces', () => ['Places nearby', 'Every landmark around you, closest first, with whether it is ready.']],
  ['#bGuide', () => ['How to play', 'Your next steps, the practice fight, and a chapter on each part of the game.']],
  ['#bOpts', () => ['Settings', 'Battle speed, sound, controls, and a code to move your progress to another phone.']],
  ['#bSnd', () => ['Sound', 'Everything on or off. Settings has separate levels for music and effects.']],
  ['#bAR', () => ['AR camera', 'Shows Hexlings through your camera while you look for them. The picture never leaves your phone.']],
  ['#bGPS', () => ['Walk with GPS', 'Your Courier moves when you do. Keep looking up, and stay aware of traffic.']],
  ['#bStreets', () => ['Real streets', 'Puts real streets on the map: where you are, or any town you choose.']],
  ['#bDuel', () => ['Duel a friend', 'Two phones, one battle. Both type the same room code.']],
  // ---- finding a Hexling
  ['#ac', () => ['Look around', 'Turn your phone, or drag. Hold the Hexling in the middle until the ring closes and the battle starts.']],
  ['#aSkip', () => ['Skip the search', 'Starts the battle at once. Settings can do this every time.']],
  // ---- Data Node, Vault, Workshop, Trader, network, duel
  ['#disc', S => ['Data Node disc', 'Gives one or two Scripts, then recharges for a minute. Your next battle also starts with more RAM.']],
  ['#venter', () => ['Three chambers', 'Your health carries over from one to the next. Clear all three for a rare Script. Lose once and you are out.']],
  ['#vnet', () => ['Network', 'A map your Digitar explores room by room, with keys, gates and a boss. You can play it sitting down.']],
  ['#tgo', () => ['Trade', `Gives up ${TRADE_SIZE} spare Scripts for one random Script. It never takes your last copy.`]],
  ['#trare', () => ['Rare trade', `Gives up ${RARE_SIZE} spare Scripts for a Hexling Script. It never takes your last copy.`]],
  ['#netSwitch', () => ['Surge switch', 'Turns the surge on or off. Links marked "surge on" cannot be crossed.']],
  ['#netFight', () => ['Guard', 'Beat it to enter the room. Your health carries through the network until a rest point.']],
  ['#net [data-go],#net [data-room]', () => ['Room', 'Rooms you have not seen are marked ?. Some hold keys, data caches or rest points.']],
  ['#room', () => ['Room code', 'Agree on any word of up to 12 letters or numbers. Anyone who knows it can join.']],
  // ---- journal
  ['#jr [data-tab=story]', () => ['Story', 'Twelve quests in seven parts, about why places are forgotten and who carries them.']],
  ['#jr [data-tab=side]', () => ['Side quests', 'Small things to do near home. More open up as the story goes on.']],
  ['#jr [data-tab=stamps]', () => ['Stamp book', 'One stamp for each kind of thing you do, and the notes you wrote.']],
  ['#jr [data-do=start]', () => ['Take this on', 'Adds it to your Journal. There is no time limit, and you can have several going at once.']],
  ['#jr [data-do=tick]', () => ['I did it', 'Nobody checks. The real thing and the easy way count the same.']],
  // ---- courier and garage
  ['#hname', () => ['Name', 'Up to 12 letters. You can change it whenever you like.']],
  ['#heroOpts [data-k=model]', () => ['Courier', 'Five people to walk as. It changes how you look, not how you fight.']],
  ['#heroOpts [data-k]', () => ['Colours', 'Only for looks. Choosing another Courier brings their own colours back.']],
  ['#botView,#bay', () => ['Your Digitar', 'Your avatar in the Grid. Drag to turn it round.']],
  ['#decks [data-slot]', () => ['Toolkits', 'Three to switch between, for different kinds of fight. Changes are kept as you make them.']],
  ['#decks button', () => ['Starter deck', 'Puts the first Toolkit back in this place. You keep every Script you own.']],
  ['#editHero', () => ['Change your Courier', 'The person who walks the map, not the Digitar who fights.']],
  // ---- crafting
  ['#nums', () => ['Your numbers', 'Kept on this phone only.']],
  // ---- battle: short, because the fight goes on
  ['#pause', () => ['Pause', 'stops everything until you carry on.']],
  ['#dp', () => ['D-pad', 'one tap, one step. Leave tiles that glow.']],
  ['#shot', () => ['Blaster', 'tap to shoot down your lane, hold until gold for triple damage.']],
  ['#ult', (S, B) => ['Ultima', B?.p?.ult ? `${ULT[B.p.ult].d}. Dealing and taking damage charges it.` : 'your ultimate attack.']],
  ['#cat', () => ['Debug Script', `catches a weak Hexling in your lane. Costs ${CAPTURE_COST} RAM.`]],
  ['#pHead', (S, B) => ['Head part', B?.p?.bot ? `${bare(B.p.bot.head.use)}. A few uses each battle, no RAM.` : 'a few uses each battle, no RAM.']],
  ['#pArm', (S, B) => ['Arm part', B?.p?.bot ? `${bare(B.p.bot.larm.use)}. Recharges by itself, no RAM.` : 'recharges by itself, no RAM.']]
];
const bare = k => describe(k, 1).replace(/^[\w-]+\. /, '');
const need = (have, price) => have < price ? ` You have ${have} of the ${price} Bits it takes.` : '';

/** The note for the element `el`, as [title, words], or null for things that need none. */
export function lookUp(el, S, B) {
  const b = el.closest?.('button,.beast,canvas,input') || el, d = b.dataset || {};
  if (el.closest('#hand .next')) return ['Next', 'the Script that takes the place of the one you play.'];
  if (el.closest('#hand') && d.k) return [ST[d.k].n, `${bare(d.k)}.`];
  if (el.closest('#deck') && d.k) return [ST[d.k].n, `${script(d.k, S)[1]} ${b.disabled ? `${DECK_MIN} is the fewest you can carry, so add another before taking this out.` : 'Tapping takes one copy out of your Toolkit.'}`];
  if (el.closest('#own') && d.k) {
    const n = S.deck.filter(k => k == d.k).length, most = Math.min(COPIES, S.own[d.k] || 0);
    return [ST[d.k].n, `${script(d.k, S)[1]} ${S.deck.length >= DECK_MAX ? `Your Toolkit is full at ${DECK_MAX}: take one out first.` : n >= most ? n >= COPIES ? `${COPIES} copies is the most.` : 'Every copy you own is already in.' : 'Tapping puts a copy in your Toolkit.'}`];
  }
  if (el.closest('#craft,#forge') && d.k) {
    const own = CR[d.k], price = own ? cost(d.k) : CRAFT_COST, have = own ? S.bits[d.k] || 0 : total(S.bits);
    return [ST[d.k].n, `${script(d.k, S)[1]}${need(have, price) || (own ? ` Made from ${CR[d.k].n} Bits.` : ' Made from Bits of any kind.')}`];
  }
  if (el.closest('#beasts')) {
    const card = el.closest('.beast'), k = d.k || card?.dataset.of;
    if (d.a == 'up') { const lv = S.lv[k] || 1, price = cost(k) * lv; return ['Upgrade', `Each level makes ${ST[k].n} 25% stronger, up to level ${MAXLV}. All your copies gain it.${need(S.bits[k] || 0, price)}`]; }
    if (d.a == 'forge') return ['Forge', `Makes one copy of ${ST[k].n} for your Toolkit.${need(S.bits[k] || 0, cost(k))}`];
    return !k ? null : S.seen[k] ? [CR[k].n, `${CR[k].d} Delete it for Bits. Debug it for twice as many and its Script.`] : ['Not met yet', 'Hexlings differ from place to place. Try near water, in parks and at crossings.'];
  }
  if (d.frame) { const f = FRAMES.find(f => f.id == d.frame), u = ULT[bodyUltima(d.frame)]; return [f.name, `A body for your Digitar. It changes the look and brings its own Ultima. ${u.n}: ${u.d}.`]; }
  if (d.ult !== undefined) { const k = d.ult || bodyUltima(S.frame), u = ULT[k]; return [u.n, `${u.d}. ${u.unlock && !earned(S, k) ? `To win it: ${u.how.toLowerCase()}.` : 'Fighting charges it. You carry one at a time.'}`]; }
  if (d.slot && d.set) return [`${SETS[d.set].n} ${SLOT_NAMES[d.slot].toLowerCase()}`, { head: 'The head gives a special move with a few uses each battle.', rarm: 'The right arm is your Blaster. A slower one hits harder.', larm: 'The left arm gives a skill that recharges by itself.', legs: 'Legs set your health and how fast you step.' }[d.slot] + ' If its armour runs out in a battle, it stops working until the end.'];
  const hit = WHAT.find(([at]) => el.closest(at));
  return hit ? hit[1](S, B) : null;
}

// ---------- How to play
export const CHAPTERS = [
  ['The map', ['Tap a street to walk there, or turn on GPS in the Menu and walk for real.', 'Hexlings, Data Nodes, Workshops and Relay Vaults stand along the streets. Tap one to go to it.', 'Water, parks and crossings each draw different Hexlings.', 'Walking fills Grid Energy, which gives your next battle a head start.']],
  ['Fighting', ['You stand on the blue tiles, the Hexling on the red ones. There are three lanes.', 'A tile that glows is about to be hit. Step off it.', 'Blaster: tap to shoot, or hold until it turns gold for a shot three times as strong.', 'Cracked tiles break when you step off them. They mend after a few seconds.', 'Pause at any time with the button under your health.']],
  ['Scripts', ['Scripts cost RAM, the gold bar. It refills by itself.', 'You hold four at a time. Playing one draws the next.', 'Counter: hit a Hexling with a Script while it winds up, and its attack is cancelled.', 'Combo: hit it with a Script while it is stunned or frozen. Both do half again the damage, and a payoff Script does double.', 'A red number on a Script means you are short of RAM and would pay that much health instead.']],
  ['Ultima', ['The wide button is your ultimate attack. Dealing and taking damage fills it, about once or twice a fight.', 'Each Digitar body has its own. Four more are won by playing and fit any body.']],
  ['Debugging', ['Bring a Hexling below 40% of its health and it is dazed.', 'Get in its lane and throw the Debug Script. The button shows your chance.', 'Three rings follow. Tap each one as the gold meets the pointer: every hit adds to your chance.', 'It works best on a Hexling that is nearly empty, or stunned. If it breaks free, try again.']],
  ['Bits and Crafting', [`Every Hexling drops Bits of its own kind, and twice as many when debugged.`, `${cost()} of one kind forge that Hexling’s Script. More of them upgrade it.`, `Other Scripts are crafted from ${CRAFT_COST} Bits of any kind.`]],
  ['Your Digitar', ['Beating a Hexling drops one of its parts. Fit parts in the garage.', 'Head and left arm are the purple buttons in battle, the right arm is your Blaster, and legs set health and speed.', 'A part can break during a battle. It is whole again in the next one.']],
  ['Real streets', ['Menu, Real streets: choose a town or search for a place. No GPS needed.', 'With GPS on, the map follows the streets you are on.', 'The area, rounded to about 200 m, goes to OpenStreetMap to fetch the map. So does what you type in the search.']],
  ['Journal and quests', ['The Journal is in the Menu. It holds the story, the side quests and your stamp book.', 'Each quest has something to do out there and something to do in the Grid.', 'There is always an easy way you can do at home, and it counts the same.', 'Nothing costs money, nothing runs out, and notes stay on your phone.']],
  ['Playing safely', ['Hexlings and landmarks stay away from schools, hospitals, graveyards and railways on real streets. If one ever stands somewhere you should not go, leave it.', 'Stop walking before you look at the screen near a road.', 'Stay in places you are allowed to be, and go with someone after dark.', 'Every battle can be paused, and nothing is lost by putting the phone away.']]
];
