# Art

The five Hexlings (`hexchrono`, `hextether`, `hexwall`, `hexecho`, `hexburst`) follow the owner's own design sheet. Their portraits here and cut-outs in `cut/` are renders of the 3D battle models in `app/render3d/hexling-*.js`, so map, album and battle match. Their script icons in `chip/` are drawn after the same sheet.

## Older paintings

Original art made for Gridwalkers with FLUX.2 [klein] 4B (Apache-2.0), run locally through FastSD CPU. No reference images were used. Prompts described each Hexling and an anime RPG painting style.

`cut/` holds the same Hexlings with the white removed, for use on the map and in battle. `bg/` holds painted battle backgrounds, made the same way; the server-room battle stage no longer uses them.

`hero/` holds the courier painted from the front, side and back in one image, with a `-mask` file marking what can be recoloured (red jacket, green skin, blue hair).

`bot/` holds the robot, one sheet per part set: five cells side by side (legs, torso, head, left arm, right arm), each cut from one full-robot painting and placed on a shared skeleton, so any mix of sets lines up. `app/render/bot.js` puts them together and draws the robot by code for any set without a sheet.

`model/` holds the five couriers (Kai, Lin, Alex, Marcus, Chloe) as front, side, back and `-face` stills, rendered from the game's own 3D figures in `app/render3d/carrier.js`; they show while the 3D figure loads and on phones without WebGL 2. It also keeps the armour models of an earlier version (Vanguard, Sentinel, Recon, Specialist, Strider), no longer used. The side view faces right. `chip/` holds the card art for the chips that are not Hexlings.
