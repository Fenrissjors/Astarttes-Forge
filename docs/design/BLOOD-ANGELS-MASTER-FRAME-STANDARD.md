# Astartes Forge — Blood Angels Master Frame Standard

**Standard ID:** `blood-angels-master-skeleton-v1`  
**Frame standard:** `a4-chapter-frame-gold-v1`  
**Master Chapter:** Blood Angels  
**Master asset:** `assets/art/blood-angels/frames/blood-angels-a4-portrait.png`

## 1. Purpose and authority

This is the source-of-truth design contract for every A4 Chapter artwork frame. The user-selected Blood Angels frame is the sole geometric master. Every other Chapter is a decorative skin on this exact physical skeleton. When artwork and geometry conflict, the artwork must be redesigned to fit the master; the master is not altered to fit the artwork.

The master may change only after explicit user approval and must receive a new versioned master ID. A new Chapter, validator or renderer may never silently redefine it.

## 2. Immutable physical raster

Every approved A4 artwork frame is exactly **2480 × 3508 px**, representing exactly **210 × 297 mm A4 portrait**. There is no overscan, crop, rotation, hidden extra canvas or object-fit cover behaviour.

All four outer page edges must be fully opaque for their complete length. No transparent bite, corner, gap or decoration may extend beyond the canvas or create an irregular external page contour.

## 3. Pixel-exact Blood Angels alpha skeleton

For every approved frame the **entire alpha channel must be byte-for-byte identical to the Blood Angels master alpha channel**. The outside contour, transparent content opening, inner silhouette, side rails, top transition and footer transition therefore match pixel-for-pixel. The canonical master-alpha SHA-256 is stored in `BLOOD-ANGELS-MASTER-SKELETON-v1.json`; one differing alpha pixel is a validation failure.

This supersedes the historical `chapter-native` opening policy. Chapter-specific alpha masks, local cut-outs, hand-drawn polygons and secondary holes are not production-valid.

## 4. Artwork versus skeleton

Chapter identity lives in RGB artwork only: colours, materials, heraldry, runes, architecture, trophies, banners, chains, fur, armour, vehicle components and weathering may vary. Page geometry, alpha geometry, title geometry and panel geometry may not vary.

Artwork must be composed around the master from the start. If an ornament looks visibly amputated by the opening, repair or regenerate the RGB art; never solve it by changing the master alpha.

## 5. Canonical title field

All Chapters use the Blood Angels title geometry exactly:

- `titleBoxPx`: **x 380, y 259, width 1714, height 180**;
- `titlePaddingPx`: **top 21, right 76, bottom 21, left 76**;
- maximum title 15 pt, minimum 8.5 pt;
- kicker 6.5 pt;
- points 9 pt;
- single-line title, shrinking only when necessary.

The live title field is one uninterrupted area. No major emblem, skull, gauntlet, wolf head, cross, wing, seal, weapon or other dominant ornament may pass through the live text field.

### Runtime overlay rule

The HTML/CSS title container is a positioning box only and must be **100% transparent**: no fill, semi-transparent fill, gradient, texture, pseudo-element panel or panel-like shadow. The surface visible behind text comes only from the artwork PNG.

### Artwork title background rule

A native painted plaque/plate/parchment/ice/stone/metal title area is allowed. A synthetic helper patch painted into the PNG solely to improve title validation or imitate the runtime box is forbidden. No Chapter name is baked into the artwork.

## 6. Canonical panel geometry

All approved frames use Blood Angels `panelBoxPx` exactly: **x 292, y 598, width 1896, bottom 3490**. The established A4 adaptive panel width remains **160.5 mm**. A5 and A4-without-artwork are outside this artwork standard and may not be changed by frame work.

## 7. Allowed Chapter variation

Space Wolves may use ice, fur and runes; Ultramarines blue/gold and laurels; Blood Angels red/gold baroque ornament; Dark Angels gothic green/reliquary forms; Black Templars black/ivory crusader gothic, crosses and chains; Imperial Fists yellow/black fortresses, artillery, vehicle tracks, hazard striping and clenched-gauntlet heraldry. None of these variations may alter the master skeleton.

## 8. Prohibited source-art practices

A production frame fails if it contains: a different alpha opening; chapter-specific alpha holes; arbitrary polygon cuts; a baked semi-transparent runtime helper rectangle; a synthetic validator-only lightening patch; a baked Chapter name or rules text; major title-field obstruction; transparent page edges; off-canvas ornaments; visually destructive crop; or a geometry manifest that differs from Blood Angels.

## 9. Manual source-art review

Automated equality is not enough. Before promotion, manual review must confirm that the artwork visually meets the master opening cleanly rather than merely being chopped by it. Important decorative objects must not appear amputated. If they do, the RGB art must be repaired/regenerated while the master mask stays unchanged.

## 10. Manifest requirements

Every approved manifest declares `frameStandard: a4-chapter-frame-gold-v1`, `geometryMaster: blood-angels-master-skeleton-v1`, `masterConformant: true`, `openingMode: blood-angels-master`, `geometryContract: artwork-geometry-px-v1`, exact Blood Angels `artworkGeometry`, `titleOverlayPolicy: runtime-transparent-only`, `chapterNameBakedIn: false`, `visibleHelperSurfaceBakedIn: false`, and `validationStatus: PASS`. Blood Angels declares `masterReference: true`; other Chapters declare `masterReference: blood-angels`.

## 11. Promotion gates

Before `frameReady:true`: exact RGBA size; exact alpha equality; exact geometry equality; four fully opaque page edges; correct standard/master IDs; transparent runtime title box; no Chapter-specific runtime geometry; manifest forbids baked names/helpers; normal runtime/rules/A4/A5 regressions pass; and manual visual review confirms clean source-art boundaries.

## 12. v3.0.56 migration

Space Wolves, Ultramarines, Blood Angels, Dark Angels, Black Templars and Imperial Fists are migrated to the master skeleton. Blood Angels bytes remain locked. For Black Templars and Imperial Fists, earlier synthetic title-helper/lightening treatments are removed by restoring the previously approved source artwork from Git history before master conformance.

## 13. New Chapter workflow

Start from the visible Blood Angels skeleton guide; compose Chapter RGB art around the exact opening/title field; keep the title free of Chapter names and major emblems; make the inner edge look naturally designed rather than chopped; apply the locked master alpha; copy canonical geometry; run every validator; manually review source and print; then promote through a feature branch and PR.

## 14. Change control

Any future change to page geometry, opening geometry or title geometry creates a new master ID such as `blood-angels-master-skeleton-v2`. Existing frames are never silently rewritten under v1.
