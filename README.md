# Recitation League

Static student editor. Open the link in a coursework email or paste the supplied Poke ID. Complete training and send the result using Request ID Change. Your instructor checks each reply locally before saving it.

IDs are readable and unsigned. Keep links private. They include an email prefix, course, progress and reward names. The page strips the fragment and stores no roster. Opening a new reward sequence or starting a move choice on a touch device temporarily puts the Poke ID and decisions in the current tab’s history entry so reloading it can resume the prompt. Browsers may restore this entry when restoring tabs. The editor clears that checkpoint when training finishes. It does not use localStorage, sessionStorage or a remote database. On a shared device, close the tab when done. Reopening the original link starts a fresh run. The reply opens Gmail. Missing animations may request the species sprite from Pokémon Showdown.

Unclaimed IDs can include a maximum starting base stat total, a Basic only or Any stage rule, independent Legendary and Mythical permissions, and an optional list of allowed types. Basic only includes eligible first stages and standalone species. Any stage also includes their available evolutions. A dual-type starter needs one type in the list. Empty means all types. New picks require a local animated sprite for the selected form and every reachable evolution. The default course settings offer 318 choices. The broadest settings allow 511 basic entries or 986 entries across all stages. Older IDs without settings offer all 357 original choices. Previously issued replies still validate under their original course rules, even when a sprite is missing. The starter restrictions disappear from the returned ID and never limit later evolution.

For level-up moves, reward moves and TMs with a full moveset, select a slot and press the highlighted move again or press Replace. Selecting another move changes the highlight. Pass keeps the current moves. The lower panel starts with the proposed move. A press pins its description, power and accuracy. Hover or focus temporarily previews another move. A second press on the selected slot confirms replacement. Reduced motion also freezes the star field, mist, shimmer, pulsing outlines and request button.

Move rarity determines eligibility for new reward chests. Each entry in `data.json` carries a `rarity` of `Common`, `Rare` or `Epic`. Common moves keep the type artwork and name. Rare and Epic show a label on the bottom right. Only newly offered Rare and Epic moves have a mist border and five-square sparkles. Power and accuracy remain in the detail panel. Common moves are never awarded in new chests.

A score of 4 earns one roll. Scores of 4.5 and 5 earn two. Each roll uses the following distribution.

| Possible rewards | Chance per roll |
| --- | ---: |
| Rare move + held item | 35% |
| Epic move + held item | 15% |
| Rare move + vitamin | 15% |
| Held item + vitamin | 10% |
| Rare move | 10% |
| Ability Change | 7% |
| Nature Mint | 5% |
| Two Rare moves | 3% |

The two rolls are paired so each Pokémon gets at most one vitamin and at most one Ability Change or Nature Mint offer per week. Passing still counts. Two new rolls give a 50% chance of a vitamin, a 14% chance of an ability ticket and a 10% chance of a mint. Over eleven such weeks, about 19% of Pokémon get no ability ticket. A Pokémon without a hidden ability gets a held item in its place. An unavailable move also has a saved item alternative.

Choose a move to replace, equip an item, accept a change or pass. A later Ability Change can restore the previous regular ability slot. Confirm vitamins with Continue. Each Pokémon holds one item.

The workbook saves rewards by assignment, Pokémon slot and roll number. Grade corrections preserve earlier offers, including completed and temporarily hidden ones. All four PokéID versions still open. Rows 0–23 retain their original prizes, move eligibility and automatic replacement order using the frozen ratings in `original-tiers.js`. New rolls use rows 24–31 and the current doubles ratings in `data.json`. The move tiles show current ratings. A rating change leaves learned moves in place. The workbook validates a reply by replaying its decisions and comparing the entire encoded result.

Run `node --test tests/*.test.mjs` to check every pair of groups and the earlier ID formats.

The six EVs in the ID are the only persistent stat investment. A vitamin adds up to 10 EVs, limited to 252 per stat and 510 total, including existing Speed EVs. At capacity the vitamin is consumed without increasing EVs. Natural stat growth, nature multipliers and rounding are calculated from the current state each time.

On an evolution line with one path from its base to its final form, the editor checks earlier stages for missing level-up moves. It reserves the line's regular moves through level 100 first. If a move has no place in that schedule, the editor offers it at the earlier stage's level, once. A new training session covers only the levels gained since the saved ID. Split families keep their original rules.

The choice count in a returned ID carries a schedule flag when inheritance changes a prompt sequence. Existing replies replay their original prompts. After the flag is set, the validator requires the updated schedule on future returns.

The bundled data uses PokéAPI level and machine lists closest to Generation VIII and Pokémon Showdown metadata. The course uses level 36 for trades and 30 for other special evolutions without a minimum level. Branch selection is repeatable per student and family. See credits.html for attribution.

Request ID Change opens a Gmail draft containing Previous ID, New Request ID, your final summary and a link to reopen the result. Press Send yourself. Save tile downloads the visible summary as a PNG. Gmail compose links support text only.

Keep your original link and ID private. The instructor matches the exact stored ID and replays your decisions. Anyone who knows the current ID can propose a valid change.
