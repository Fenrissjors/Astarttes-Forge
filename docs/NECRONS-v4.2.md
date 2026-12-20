# Necrons v4.2 preview

Based on v4.1. The registry recognises Necrons metadata, supplies a provisional
green print palette and keeps artwork disabled. Run
`node tests/scripts/verify-necrons.js` from the repository root to exercise the
registry and import hooks with synthetic parsed metadata.

## Next validation pass

1. Import an original New Recruit Necrons ROSZ with a Leader, a bodyguard unit
   and an Enhancement. Compare points, models, attachment eligibility, weapons,
   effective keywords, army rule and detachment to the export.
2. Collect one export per detachment plus a dense stress roster. Record which
   rules, enhancements and stratagems are absent before adding reference data.
3. Check reload and switching across all four factions, including clean A4,
   A5, Theme Preview and Forge Army Pack. Check for inherited Chapter labels.
4. Register optional artwork only after native 2480×3508 geometry validation.
   Repeat existing faction regressions before release.

No Necrons reference library, artwork or production validation is included yet.
