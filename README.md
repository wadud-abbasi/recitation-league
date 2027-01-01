# Recitation League

Static student editor. Open the link in a coursework email or paste the supplied Poke ID. Complete training and send the result using Request ID Change. Your instructor checks each reply locally before saving it.

IDs are readable and unsigned. Keep links private. They include an email prefix, course, progress and reward names. The page strips the fragment and stores no roster. Opening a new reward sequence or starting a move choice on a touch device temporarily puts the Poke ID and decisions in the current tab’s history entry so reloading it can resume the prompt. Browsers may restore this entry when restoring tabs. The editor clears that checkpoint when training finishes. It does not use localStorage, sessionStorage or a remote database. On a shared device, close the tab when done. Reopening the original link starts a fresh run. The reply opens Gmail. Missing animations may request the species sprite from Pokémon Showdown.

Unclaimed IDs can include a maximum starting base stat total, a Basic only or Any stage rule, independent Legendary and Mythical permissions, and an optional list of allowed types. Basic only includes eligible first stages and standalone species. Any stage also includes their available evolutions. A dual-type starter needs one type in the list. Empty means all types. New picks require a local animated sprite for the selected form and every reachable evolution. The default course settings offer 277 choices. The broadest settings allow 460 basic entries or 887 entries across all stages. Older IDs without settings offer 356 animated choices from the original 357. Previously issued replies still validate under their original course rules, even when a sprite is missing. The starter restrictions disappear from the returned ID and never limit later evolution.

For level-up moves, reward moves and TMs with a full moveset, select a slot and press the highlighted move again or press Replace. Selecting another move changes the highlight. Pass keeps the current moves. The lower panel starts with the proposed move. A press pins its description, power and accuracy. Hover or focus temporarily previews another move. A second press on the selected slot confirms replacement. Reduced motion also freezes the star field, mist, shimmer, pulsing outlines and request button.

Move rarity determines eligibility for new reward chests. Each entry in `data.json` carries a `rarity` of `Common`, `Rare` or `Epic`. Common moves keep the type artwork and name. Rare and Epic show a label on the bottom right. Only newly offered Rare and Epic moves have a mist border and five-square sparkles. Power and accuracy remain in the detail panel. Common moves are never awarded in new chests.

For selected Pokémon, scores of 4 and 4.5 unlock the first and second rolls respectively. A score of 5 still grants two. The weekly chart has 99 tickets for each group. A Pokémon can receive at most one Ability Change or Nature Mint offer per week, including a passed offer. The second group remains fixed when a grade changes. Previously issued groups retain their prizes. Every roll includes a vitamin. Each prize waits for a decision. Ability Change offers Replace or Pass. A subsequent change can restore the original regular ability slot. Reward moves use the same picker as level-up moves. Nature Mints compare the current and proposed natures and offer Replace or Pass. Press Continue to confirm a vitamin. Equip or swap an item, or pass to keep the current held item. Each Pokémon holds only one item.

The workbook stores each assignment's fixed prizes by Pokémon slot and roll number. Version 4 adds eight reward groups while preserving previous row numbers. Versions 1, 2 and 3 still open. All rewards, fallbacks, stat changes and completion flags stay in the same ID. The workbook compares the full decoded source, replays the submitted decisions and checks the complete result in its canonical encoding. A roll settles in one transaction.

| Group including its vitamin | Tickets out of 99 |
| --- | ---: |
| Rare move + vitamin | 30 |
| Held item + vitamin | 20 |
| Epic move + vitamin | 7 |
| Nature mint + vitamin | 6 |
| Ability change + vitamin | 4 |
| Rare move + held item + vitamin | 20 |
| Epic move + held item + vitamin | 8 |
| Two rare moves + vitamin | 4 |

Run `node --test tests/*.test.mjs` to check every pair of groups and the earlier ID formats.

The six EVs in the ID are the only persistent stat investment. A vitamin adds up to 10 EVs, limited to 252 per stat and 510 total, including existing Speed EVs. At capacity the vitamin is consumed without increasing EVs. Natural stat growth, nature multipliers and rounding are calculated from the current state each time.

The bundled data uses PokéAPI level and machine lists closest to Generation VIII and Pokémon Showdown metadata. The course uses level 36 for trades and 30 for other special evolutions without a minimum level. Branch selection is repeatable per student and family. See credits.html for attribution.

Request ID Change opens a Gmail draft containing Previous ID, New Request ID, your final summary and a link to reopen the result. Press Send yourself. Save tile downloads the visible summary as a PNG. Gmail compose links support text only.

Keep your original link and ID private. The instructor matches the exact stored ID and replays your decisions. Anyone who knows the current ID can propose a valid change.
