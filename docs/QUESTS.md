# Quests

Status: the twelve main quests of season one, thirteen side quests and eight stamps are in the game (`core/quests.js`). The other side quests are proposed. The story is in [STORY.md](STORY.md). Reward sizes and numbers belong to the game design; here they are named only by kind: **Bits** (small, medium, large), **Script**, **Digitar part**, **cosmetic**, **stamp**, **story**.

## Rules for every quest

- **No spending.** No quest needs a purchase, entry fee, paid transport or new data bundle. A paid attraction can never be the only way to finish.
- **No trespass.** Public places, or places that have invited players.
- **Daylight.** Real-world steps are offered by day only, and can always wait.
- **No photos needed.** Nothing asks you to photograph anyone or anything. The camera picture is never recorded or uploaded.
- **Talking is optional.** Never approach a child or someone busy. Under-18s do the talking quests with an adult.
- **Water, roads, wildlife.** Never go to a water's edge, onto a road or near an animal for a quest.
- **Two ways to finish.** Every quest has an **easy way** for people who cannot walk far, travel or go out. Same story and same stamp, marked no differently.
- **Location stays on the phone.** Place checks are worked out on the device. Quest places download as a whole region pack that the player picks by name, so no position is sent. Only the opted-in Real streets feature sends location.

## How the phone can tell

| Code | Check | State |
|---|---|---|
| WALK | Metres walked | Built (GPS; tapping also counts today) |
| NODE | Reach a Data Node, Workshop or Relay Vault | Built |
| FIGHT | Delete or debug a named Hexling, clear a Vault | Built (counts are saved) |
| TERM | Use a Terminal | Built |
| KIND | The landmark is a given kind (library, museum, market, artwork, viewpoint, community centre, park) | Small addition: Real streets already asks the map for these but keeps only the name |
| PLACE | GPS is within range of an authored place, compared on the phone | New |
| CODE | A word typed in, or a QR code at a host's counter read on the phone | New |
| STAY | Stayed within range for a few minutes | New |
| TICK | The player says they did it | New. Honour system |
| PAIR | Two phones show each other a short code; no network | New |
| NOTE | A few words typed into a journal that stays on the phone | New |

Honour-system quests give story and stamps first and only small Bits, so there is little to gain by fibbing. The easy way uses TICK or NOTE.

**Where:** *Anywhere* works with no authoring. *Authored* needs someone to set up and check a place. *Either* has an anywhere version that improves with an authored place.

## Main quests

All main quests are **Anywhere**. No chapter needs travel. Distances are small and can be spread over any number of days.

| Quest | Real world | Grid | Check | Easy way | Reward |
|---|---|---|---|---|---|
| **P. First Signal** | Take a few steps outside, at home or at your door | Meet and beat the first Hex-Echo | WALK, FIGHT | Tap to walk; drag to look around | Story, small Bits |
| **1.1 Same Story Twice** | Reach two different Data Nodes | Spin both; beat the Hex-Echo between them | NODE, FIGHT | Tap to walk | Script |
| **1.2 The Original** | Notice one thing near you that a map would miss. Write it down | Debug a Hex-Echo | NOTE, FIGHT | From a window or a memory | Stamp, Digitar part |
| **2.1 Mid-Sentence** | Ask someone you trust what a nearby place used to be | Beat a Hex-Chrono | TICK, FIGHT | Phone or message them, or recall something yourself | Story |
| **2.2 Pass It On** | Tell that story to a second person | Debug a Hex-Chrono | TICK, FIGHT | Write it in the journal for later | Script, stamp |
| **3.1 Who Makes Things Here** | Find one person or group who makes or fixes something nearby | Reach a Workshop | TICK, NODE | Think of one you already know | Medium Bits |
| **3.2 Shutters** | Walk to the tram depot in the game | Beat the giant Hex-Wall | WALK, FIGHT | Tap to walk | Digitar part, story |
| **4.1 Small Things** | Do one small act of care (see S13) | Beat two Hex-Tethers | TICK, FIGHT | Care for something at home | Stamp, medium Bits |
| **4.2 The Counter** | Walk a little further than your usual, by your own measure | Debug a Hex-Tether in the copied roadside stop | WALK, FIGHT | Any distance you set | Story |
| **5.1 More Than One** | Do something with another person: walk, sit, share a story | Beat a Hex-Burst | PAIR or TICK, FIGHT | A call with a friend | Stamp, Script |
| **5.2 Steady the Signal** | Gather three stamps of different kinds | Beat three Hex-Bursts, any days | stamps, FIGHT | All stamps have easy ways | Cosmetic |
| **6. Open Town** | Visit the place in your journal you care most about | Clear the Stillframe Vault, then choose what goes home | NOTE, FIGHT | Choose it from memory | Large Bits, cosmetic, story |

### Key dialogue

**P. First Signal**
> **Dee:** See that fox? Now see the other two. Only one of them is real.
> **Courier:** And the street?
> **Dee:** Same problem. Too many people have seen a picture of it, and not enough have looked. Go on. Look.

**1.2 The Original**
> **Stillframe:** I have this street at every hour of the day. What did you find that I don't have?
> *(The game shows your note.)*
> **Stillframe:** ...That is not in my copy.

**2.2 Pass It On**
> **The Listener:** Did they let you pass it on? Some stories are only for family. If it's one of those, keep it, and tell a different one.

**3.2 Shutters**
> **Ren:** You'll come for a month. Then you'll stop. They always stop.
> **The Pathfinder:** Some do. Some come back and bring someone.
> **Ren:** Then show me one who brings someone.

**4.2 The Counter**
> **Ren:** She kept a stool free for whoever came in last. I copied the stool. I couldn't work out how to copy that.

**6. Open Town**
> **Ren:** In here it never closes.
> **Courier:** In here nobody ever comes in.
> **Ren:** *(a long pause)* Help me carry it. The photograph. It's further than you think.
> **Dee:** Then you'd better not carry it alone.

## Side quests

### Go somewhere new

**S1. The Other Way** (Anywhere)
- Hook: the Pathfinder bets you have never taken one of your own streets.
- Real: walk a familiar trip by a different public route you already know is safe.
- Grid: a Hex-Echo waits at the end. Check: TICK, WALK. Reward: stamp, small Bits.
- Easy way: take one new room, path or corner; or trace a route on the map and name one thing on it.

**S2. Tourist at Home** (Either)
- Hook: "Pretend you got off a bus here this morning. What would you go and see?"
- Real: visit a landmark of a kind you have not stamped yet (library, museum, market, artwork, viewpoint).
- Grid: spin its Data Node. Check: KIND or PLACE. Reward: stamp, Script.
- Easy way: ask someone about one, or look it up at home.
> **Pathfinder:** Where do you send visitors? Have you been there yourself this year? ...Thought so.

**S3. One Town Over** (Anywhere with KIND, better Authored)
- Hook: a memory addressed only to "the next town".
- Real: on a trip you were making anyway, or a free or cheap outing you choose, visit one public place in another town or district.
- Grid: a returned memory unlocks a fight. Check: PLACE, or KIND plus a distance from your home area set on the phone. Reward: cosmetic, large Bits.
- Easy way: interview someone who comes from somewhere else.

**S4. The Long Way Round** (Authored)
- Hook: Pim heard of a route with a story at every stop.
- Real: a short signposted walking route of three to five public stops, over any number of visits.
- Grid: one fight per stop. Check: PLACE at each. Reward: stamps, Digitar part.
- Easy way: the stops as an audio or text tour at home.
- Authoring: each route needs a named owner, an accessibility note, opening hours and a daylight window.

**S5. Stamp Book** (Either, ongoing)
- Real: collect stamps by kind of place, and by province for travellers. Grid: cosmetics at milestones. Check: stamps. No deadlines. Armchair stamps count.

### Makers and local business

Hosts opt in, can leave at any time, and pay nothing to take part in the base game. A visit never requires a purchase, and the host learns nothing about the player.

**S6. Say Hello to a Maker** (Either)
- Hook: the Tinker wants to know who can still fix a kettle.
- Real: at a stall, shop or studio that welcomes it, greet the maker and ask what they make. Only when they are not busy.
- Grid: your Digitar gets a maker's mark. Check: CODE at a host, else TICK. Reward: cosmetic, small Bits.
- Easy way: ask about a craft in your own family.
> **Tinker:** Ask what they're proud of, not what it costs. You're not there to buy. If you want to later, that's your business.

**S7. Market Morning** (Either)
- Real: walk through a public or community market. Notice three things made or grown nearby.
- Grid: Pim sets up a special trade. Check: KIND or PLACE, then NOTE. Reward: Script.
- Easy way: name three things in your kitchen and find out where one was made.

**S8. Fix, Don't Bin** (Anywhere)
- Real: mend something of your own, or take it to someone who can, or learn how it is mended. No mains electrics.
- Grid: forge at a Workshop. Check: TICK. Reward: medium Bits.
> **Dee:** A button counts. I've seen engineers beaten by a button.

**S9. Word of Mouth** (Anywhere)
- Real: recommend a local business or maker you already like to someone, your own way. The game never posts or sends anything.
- Grid: Data Node gives a second spin. Check: TICK. Reward: small Bits.

### Local history and language

**S10. Ask an Elder** (Anywhere)
- Hook: a Hex-Chrono has frozen a story at "and then..."
- Real: ask an older person you know what a place nearby was like. Ask before writing it down.
- Grid: debug the Hex-Chrono. Check: TICK, FIGHT. Reward: story, Script.
- Easy way: share a memory of your own.
> **Listener:** Listen to the end. Don't check your phone. The owl can wait.

**S11. What Does It Say** (Either)
- Real: read a public plaque, sign or museum panel. Write one thing you did not know, and one voice you think is missing.
- Grid: a Data Node replays the story. Check: KIND or PLACE, then NOTE. Reward: stamp.
- Easy way: a library book or an authored story card.

**S12. Good Morning** (Anywhere)
- Real: learn to greet someone in a language spoken around you that you do not speak, from a person happy to teach you.
- Grid: crew cosmetic. Check: TICK. The game supplies no phrases of its own.

### Look after a place

**S13. Five Minutes** (Anywhere)
- Real: choose one: put your own litter and up to three dry, safe pieces (paper, cans, plastic bottles) in a bin; water a plant you are responsible for or have been asked to water; tidy a shared shelf or corner; report a broken public thing to the body that looks after it.
- **Never** touch glass, needles, sharp or unknown items, medical or chemical waste, dead animals or anything near traffic or water. Wash your hands.
- Grid: beat a Hex-Tether. Check: TICK, once a day at most. Reward: stamp, small Bits.
> **Caretaker:** If you're not sure what it is, you're sure enough. Leave it.

**S14. Leave It Better** (Authored)
- Real: join a clean-up or planting day run by an organiser who supplies supervision and gloves.
- Grid: a garden grows on your map marker. Check: CODE from the organiser. Reward: cosmetic, Digitar part.
- Easy way: help plan it, or thank the organiser.

**S15. Quiet Visitor** (Either)
- Real: sit for five minutes in a park or public garden and only listen.
- Grid: a Hex-Burst calms; your next debug starts with extra Grid Energy. Check: STAY with KIND, or a timer and TICK.
- Easy way: by a window.

### Together

**S16. Two Pairs of Shoes** (Anywhere)
- Real: walk with someone. They do not need the game. Grid: a two-Hexling encounter. Check: PAIR or TICK. Reward: stamp, medium Bits.
- Easy way: a call, or sit together.

**S17. Swap Meet** (Anywhere)
- Real: meet another Courier in a public place in daylight that you both already know, and compare stamp books.
- Grid: a friendly duel if the phones can connect. Check: PAIR. Reward: cosmetic.
- Note: duels need a server today, so the quest must not depend on one. Never match strangers by location.

**S18. Saturday Crew** (Authored)
- Real: a group walk hosted by a library, school group, walking club or community centre, with a named adult in charge.
- Grid: a giant Hex-Wall that each person fights on their own phone. Check: CODE from the host. Reward: cosmetic, large Bits.
- Easy way: the host shares the code with members who cannot attend.

**S19. Teach a Courier** (Anywhere)
- Real: show someone how to play or how to read a map. Grid: both get a starter cosmetic. Check: PAIR or TICK.

**S20. Our Story Card** (Authored)
- Real: a community writes a short card about its own place, in its own languages. A moderator checks it before it goes into a region pack.
- Grid: the card appears at that place's Data Node. Check: CODE. Reward: story, stamp.
- This is how local content grows. Players' journal notes are never published automatically.

## Mix

| Group | Anywhere | Either | Authored |
|---|---|---|---|
| Main quests (12 steps) | 12 | 0 | 0 |
| Go somewhere new (S1–S5) | 1 | 3 | 1 |
| Makers (S6–S9) | 2 | 2 | 0 |
| History and language (S10–S12) | 2 | 1 | 0 |
| Care (S13–S15) | 1 | 1 | 1 |
| Together (S16–S20) | 3 | 0 | 2 |

S3 is counted as Either. The finale also needs one story Vault built into the game.

## Suggested first build

1. A quest log and stamp book saved on the phone, using WALK, NODE, FIGHT, TICK and NOTE. This covers the whole main story, S1, S8 to S10, S12, S13, S16 and S19.
2. KIND, for S2, S7, S11 and S15.
3. PLACE and CODE with one small authored region pack, tried with a few willing hosts before adding more.

## Before anything real goes in

- Permission in writing from each host, organiser and site owner, with a way to withdraw.
- Each place checked in person: public access, opening hours, safety, step-free access.
- History and language checked by people it belongs to, with sources and credit. Leave out sacred sites and burial places unless their custodians ask to be included.
- Advice on privacy law (including POPIA), children using the game, event liability and consumer rules for featured businesses.
- The map's places are not vetted. Real streets can put a Data Node at a memorial or somewhere unsuitable, so a block list is needed.
