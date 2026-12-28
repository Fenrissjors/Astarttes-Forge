# Astartes Forge 4.5.0 review · 28 December 2026

## Import and storage

Both user-provided Space Wolves rosters have the same roster ID and use BattleScribe XML 2.03 inside a ROSZ container. Two samples establish compatibility with those exports only.

| Field | Earlier export | Later export |
|---|---|---|
| Game system revision | 8 | 32 |
| Space Wolves catalogue revision | 3 | 28 |
| Force | Army Roster | Matched Play |
| Direct army rule | Oath of Moment | Combat Doctrines |
| Points | 2240 | 2430 |
| Explicit points override | 3000 | 3000 |
| Association pairs | 0 | 5 |
| Base characteristic | absent | present |
| Detachments | Saga of the Great Wolf and Vengeful Hosts | Saga of the Great Wolf |

The importer reads the selected force disposition and the points override separately from the battle size label. Leader connections use association IDs, with one-sided links supported. Different bases prevent otherwise identical profiles from collapsing into one row. The original source graph is available during import. Existing saved rosters retain only a summary of that graph. Re-import to populate new fields.

Revision 32 is a tested sample, not a live version service. The source inspector warns on earlier revisions of this game system. A matching total checks arithmetic only. Point values remain those in the export. For example, Skjald's Foretelling changes from 25 to 20 across these samples. The roster contents differ too.

## Rules and rendering

The active matched-play catalogue supersedes the older August metadata. Archived detachments remain accessible for older exports. The app separates reference notes from Army Rules for all four factions. December reminders live in Rules Library. They cover selected changes, including Stealth, movement, disembarking, Ironstorm, Wreckas and Reanimation Protocols. Crusher Stampede already included Subdermal Cysts. The merger drops an obsolete Massive Impact when its replacement is available. The Inspector reports conflicts and differences without rewriting roster prices.

| Faction | Detachments | Enhancements and upgrades | Bindings | Stratagems |
|---|---:|---:|---:|---:|
| Space Marines | 35 | 93 | 0 | 142 |
| Orks | 15 | 38 | 0 | 40 |
| Tyranids | 10 | 34 | 0 | 51 |
| Necrons | 12 | 38 | 4 | 63 |

Counts describe bundled data. Automated tests cover library integrity, filtering, rendering with a DOM adapter, import arithmetic and offline update integrity. Of 100 import cases, 61 are repository fixtures, two are paired Space Wolves exports, 25 are synthetic Ork and Tyranid mappings, and 12 are Necron fixtures derived from one export including the original. Synthetic rosters exercise the parser and cannot establish legality. The official interactive points database could not be queried. A complete line-by-line points, FAQ, datasheet and stratagem reconciliation remains open. No Windows print or physical installation test was performed.

## Sources

- [GW rules and points announcement](https://www.warhammer-community.com/en-gb/articles/hinyh1uu/update-to-the-warhammer-40000-rules-site/)
- [GW core changes](https://www.warhammer-community.com/en-gb/articles/1hsti6ax/warhammer-40000-december-core-rules-updates-this-week/)
- [GW Imperium](https://www.warhammer-community.com/en-gb/articles/xtb6voup/warhammer-40000-december-update-forces-of-the-imperium/)
- [GW Xenos](https://www.warhammer-community.com/en-gb/articles/zc6wtedd/warhammer-40000-december-update-xenos-armies/)
- [New Recruit Combat Doctrines](https://www.newrecruit.eu/wiki/wh40k-11e/warhammer-40%2C000-11th-edition/rules/combat-doctrines)
- [New Recruit Necron timing example](https://www.newrecruit.eu/wiki/wh40k-11e/warhammer-40%2C000-11th-edition/xenos---necrons/e85f-821f-e245-1bc1/tomb-citadel-walls)
