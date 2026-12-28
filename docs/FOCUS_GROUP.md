# Focus group guide

A test build, not a finished game. About 45 minutes for a session.

## Before testers arrive (host)

1. Check the game opens on your own phone and a battle runs smoothly.
2. PvP: if the online duel server is deployed, **Duel a friend** shows in the Menu. If it does not, run this on a computer on the same Wi-Fi as the testers, and have them open the printed address in their phone browser:

       node tools/serve.js 8000 --lan

   Allow it through the firewall on private networks only, and close it after the session.
3. Have Wi-Fi or mobile data for every phone. The game needs a connection.
4. Under-18s need a parent or guardian's permission.

## Install

- **Android:** download https://github.com/jamalvanduke/GRIDWALKER/releases/download/v0.1.7/gridwalkers.apk and allow the install when the phone asks. Remove an older Gridwalkers first, or keep v0.1.5 or v0.1.6: it loads the same game but does not vibrate. Removing it erases progress, so copy the save code first (Menu, Settings, Copy my save code).
- **iPhone or no install:** open https://jamalvanduke.github.io/GRIDWALKER/ in the browser.

## Session

| Minutes | Do | Watch for |
|---|---|---|
| 5 | Make a Courier, train with Dee | Which lesson slows them down? Do they skip it? |
| 10 | Tap to walk, meet a Hexling, fight it | Do they see the warnings on the tiles? Do the controls make sense? |
| 5 | Debug a Hexling, open the Toolkit and Digitar garage | Do they understand Scripts, parts and Bits? |
| 10 | Duel in pairs with one room code | Lag, stutter, disconnects, unfair moments |
| 10 | Walk outside with GPS on (optional, in a safe place), or pick a town under Real streets indoors | Does the map follow them? Do they recognise the streets? |
| 5 | Talk | See below |

Play safe: stop walking to look at the screen near roads, and stay in places you are allowed to be.

## Questions to ask

1. What did you think you were supposed to do?
2. What was the best moment? What was the most annoying?
3. Did a fight ever feel unfair, or too long? What happened?
4. Which Hexling or Digitar did you like, and why?
5. Would this get you to go somewhere? Where?
6. Would you play with someone you know? Doing what?

Write down their words. Do not record faces or the camera view.

## For each problem

Phone model, what they did, what happened, and a screenshot if possible.

## Known limits

- Not yet tried on a wide range of phones. Older phones may stutter, and a phone without 3D graphics shows a flat battle.
- One dungeon (the Sluice, from a Relay Vault), which cannot be replayed.
- Story and quests are written but not in the game.
- Progress is saved on the phone only. There are no accounts.
- AR uses the camera and compass and does not stick Hexlings to the ground.
- Duels have no matchmaking: agree a room code. Anyone who knows the code can join it. Both players should turn their phones sideways before tapping Join.
- Capturing is a three-ring timing game, then a chance roll: a perfect lock on a weak Hexling is 98%, never certain. Ask testers whether it feels fun and fair.
- Every Digitar has an Ultima (the wide button over the Blaster). Ask testers: did you know when it was ready, did you pick the moment, did it feel big enough? Which would you like to win next? Change body in the garage to try another.
- Fights start gentle and grow: no area attacks at levels 1 and 2, wide strikes from 3, fire, freezes and copies from 5, full strength from 7. Ask testers which level they were when a fight first felt hard.
- The starter deck was redesigned (set-up, payoff, defence, tempo, risk). Ask testers if they could tell what each Script was for.
- If the online duel server is used, redeploy it first (`server/README.md`): an old one runs old rules and has no Ultimas.
- Scripts now have counters, combos and paying health for RAM. None of the numbers has been tried by people: ask testers whether they noticed them and used them on purpose.
- Scripts are now a deck you build (Scripts screen): 8 to 12 cards, a hand of 4. Ask testers whether they changed their deck and why.
- **Pause** (top left) stops a battle, and shows what the Scripts in hand do. Leaving from there counts as a loss, but the Hexling stays on the map and progress is kept. A duel cannot be paused: tap **Leave** twice.
- New players are offered a practice fight with Dee, then a list of first steps (the yellow **Next step** button). Both are always under Menu, How to play.
- Tapping anything explains it, until the player taps **Stop explaining**. Ask testers when they switched it off, if they did, and whether a note ever got in the way.
- Settings has battle speed, left-handed controls, larger text, less motion, separate sound levels and vibration. Vibration needs a later version of the installed app; it already works in Chrome on Android.
