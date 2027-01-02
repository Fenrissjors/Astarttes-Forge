# Necrons v4.2 preview

The 11th edition reference library adds two army references, 12 detachments,
38 enhancements including unit upgrades, four mandatory Pantheon bindings and
63 stratagems. Strategic Commander applies only to a qualifying Warlord.
Bindings are reference cards. They are never automatically equipped or charged.
Roster costs and imported rule descriptions take priority. Cards summarise
the rules in English. Consult the current publications for exact wording and costs.

## Reference snapshot, 2026-12-28

- [Warhammer Community downloads](https://www.warhammer-community.com/en-gb/downloads/warhammer-40000/)
- [Necrons faction pack](https://assets.warhammer-community.com/eng_09-06_warhammer40000_faction_pack_necrons-qodfthk7tt-bzeqy07okc.pdf)
- [Necrons reference and errata](https://www.wahapedia.ru/wh40k11ed/factions/necrons/)
- [New Recruit Starshatter XML](https://github.com/Axtaris/projectWar/blob/main/tests/fixtures/new-recruit-necrons.ros), blob 379ee56d7b03b984e772a930f22426bbcd565638.

## Validation

Run from the root with Node.js:

- `node tests/scripts/verify-necrons.js`
- `node tests/scripts/verify-attachment-lists.js`
- `node tests/scripts/verify-necrons-rules.js`

The external test pack has one real export and eleven synthetic variants.
Import each separately. Expect 1,995 points for Starshatter Arsenal, 1,355
for the rest. The latter omit detachment rule text and selected upgrades
to exercise reference fallback. They share the same eight units and use
synthetic selection IDs. Do not treat them as validated New Recruit lists.
The Node import pass used an XML adapter and simulated rule containers.
Real browser layout, printing, roster legality, other native exports, optional
artwork and full end-to-end faction switching still need validation.
Reimport an older roster to refresh its saved reference data.

## Offline update 4.11.0 — 2027-01-02

Re-import the original roster after updating. Existing saved cards may still
contain older attachment eligibility lists. The parser now recognises compact
Leader and Support profiles, including alternatives separated by “or”. Explicit
New Recruit associations retain priority.

Necron upgrade selections can be identified under a unit by matching an
upgrade name against the roster's selected detachments even if the export
omits the Enhancements counter. Bindings have a dedicated label. Unit points
still come from roster cost rows and the library never supplies equipment.
The Rules Library retains the full catalogue. The army rules and book omit
the separate upgrade list, and bearer sheets show selected items.

Checks included one real Starshatter export and eleven synthetic variants,
plus a separate 2,000-point export with Pantheon of Woe and Skyshroud Spearhead.
The latter exercises two duplicate bodyguard types, a missing Skorpekh host,
and nine detachment stratagems. Run tests/scripts/check-datasheets.py with the
nine December exports for this case and synthetic no-counter selection tests.
Layout checks use simulated dimensions. The rules snapshot above has not
been revalidated against subsequent publications. Artwork remains deferred.
