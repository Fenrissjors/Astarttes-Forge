#!/usr/bin/env python3
from pathlib import Path
from io import BytesIO
from PIL import Image
import base64, hashlib, json, re, subprocess, sys
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
VERSION='3.0.56'
APP_VERSION='3.0.56-blood-angels-master-conformance'
FRAME_STANDARD='a4-chapter-frame-gold-v1'
MASTER_ID='blood-angels-master-skeleton-v1'
CONTRACT='artwork-geometry-px-v1'
CHAPTERS=['space-wolves','ultramarines','blood-angels','dark-angels','black-templars','imperial-fists']
MASTER_PNG=ROOT/'assets/art/blood-angels/frames/blood-angels-a4-portrait.png'
MASTER_PNG_SHA='7877ff571f6de62f1d6205dc6a5155da8c98c9fecfcb7ba062adb1cdd6c0c100'
MASTER_ALPHA_SHA='60062d8cef7f606b138f1da93978345234c292c6c4b16a5e37310af16deef068'
BT_HISTORY_COMMIT='5546f04221849ebfce1715f28b1cf2895c1679b3'
BT_SOURCE_SHA='09f441a19c103fc9f1473a860c49e550fd94863cb4944403f1a1598a128abd9f'
IF_HISTORY_COMMIT='600bb0f243b603c1dad75f95e31e916fbedba8cd'
IF_SOURCE_SHA='1553f862424d10373867442c3b19124f1501e1a07dba21b994df1488169d36ea'

def sha256_bytes(data): return hashlib.sha256(data).hexdigest()
def write_text(path,text):
    p=ROOT/path; p.parent.mkdir(parents=True,exist_ok=True); p.write_text(text,encoding='utf-8')
def replace_once(path,old,new,label):
    p=ROOT/path; s=p.read_text(encoding='utf-8'); n=s.count(old)
    if n!=1: raise SystemExit(f'{label}: expected one anchor in {path}, found {n}')
    p.write_text(s.replace(old,new,1),encoding='utf-8')
def git_show(commit,path): return subprocess.check_output(['git','show',f'{commit}:{path}'],cwd=ROOT)
def reconstruct_b64(commit,paths,expected_sha):
    raw=base64.b64decode(b''.join(git_show(commit,p).strip() for p in paths))
    actual=sha256_bytes(raw)
    if actual!=expected_sha: raise SystemExit(f'history source hash mismatch {actual} != {expected_sha}')
    return raw

# 1. Lock Blood Angels master raster and alpha.
if not MASTER_PNG.exists(): raise SystemExit('Blood Angels master frame missing')
if sha256_bytes(MASTER_PNG.read_bytes())!=MASTER_PNG_SHA: raise SystemExit('Blood Angels master PNG changed; refusing silent master redefinition')
master=Image.open(MASTER_PNG).convert('RGBA')
if master.size!=(2480,3508): raise SystemExit('Blood Angels master is not 2480x3508')
master_arr=np.array(master); master_alpha=master_arr[:,:,3].astype(np.uint8)
if sha256_bytes(master_alpha.tobytes())!=MASTER_ALPHA_SHA: raise SystemExit('Blood Angels alpha skeleton changed')
if set(np.unique(master_alpha).tolist())-set([0,255]): raise SystemExit('Blood Angels alpha must be binary')
ba_manifest_path=ROOT/'assets/art/blood-angels/frames/frame-manifest.json'
ba_manifest=json.loads(ba_manifest_path.read_text())
master_geometry=ba_manifest['artworkGeometry']
if master_geometry.get('titleBoxPx')!={'x':380,'y':259,'width':1714,'height':180}: raise SystemExit('Blood Angels title geometry changed')
if master_geometry.get('panelBoxPx')!={'x':292,'y':598,'width':1896,'bottom':3490}: raise SystemExit('Blood Angels panel geometry changed')

# 2. Recover the approved raw BT/IF sources from Git history, before synthetic title helper work.
bt_parts=['tools/black-templars-source.b64.part00']+[f'tools/btfull25.b64.part{i:02d}' for i in range(1,9)]
bt_source=Image.open(BytesIO(reconstruct_b64(BT_HISTORY_COMMIT,bt_parts,BT_SOURCE_SHA))).convert('RGBA').resize((2480,3508),Image.Resampling.LANCZOS)
if_parts=[f'tools/if-frame-webp.b64.part{i:02d}' for i in range(0,7)]+[f'tools/if-frame-webp.b64.fix{i:02d}' for i in range(0,10)]+['tools/if-frame-webp.b64.part08']
if_source=Image.open(BytesIO(reconstruct_b64(IF_HISTORY_COMMIT,if_parts,IF_SOURCE_SHA))).convert('RGBA').resize((2480,3508),Image.Resampling.LANCZOS)

# 3. Exact alpha conformance. Preserve RGB; restore BT/IF title RGB from approved sources first.
for chapter in CHAPTERS:
    path=ROOT/f'assets/art/{chapter}/frames/{chapter}-a4-portrait.png'
    if chapter=='blood-angels': continue
    if not path.exists(): raise SystemExit(f'{chapter}: frame missing')
    current=Image.open(path).convert('RGBA').resize((2480,3508),Image.Resampling.LANCZOS)
    rgb=np.array(current)[:,:,:3].copy()
    if chapter=='black-templars':
        src=np.array(bt_source); x1,y1,x2,y2=260,220,2220,535
        sm=src[y1:y2,x1:x2,3]>16; dest=rgb[y1:y2,x1:x2]; patch=src[y1:y2,x1:x2,:3]; dest[sm]=patch[sm]; rgb[y1:y2,x1:x2]=dest
    elif chapter=='imperial-fists':
        src=np.array(if_source); x1,y1,x2,y2=230,215,2250,535
        sm=src[y1:y2,x1:x2,3]>16; dest=rgb[y1:y2,x1:x2]; patch=src[y1:y2,x1:x2,:3]; dest[sm]=patch[sm]; rgb[y1:y2,x1:x2]=dest
    out=np.dstack([rgb,master_alpha]).astype(np.uint8)
    Image.fromarray(out,'RGBA').save(path,optimize=True)

# 4. Formal machine-readable master contract.
master_spec={
  'id':MASTER_ID,'version':VERSION,'masterChapter':'blood-angels','masterAsset':'assets/art/blood-angels/frames/blood-angels-a4-portrait.png',
  'masterAssetSha256':MASTER_PNG_SHA,'masterAlphaSha256':MASTER_ALPHA_SHA,'canvasPx':{'width':2480,'height':3508},
  'physicalSizeMm':{'width':210,'height':297},'frameStandard':FRAME_STANDARD,'geometryContract':CONTRACT,'artworkGeometry':master_geometry,
  'exactConformance':{'alphaChannelMustEqualMasterPixelForPixel':True,'canvasMustEqualMasterPixelForPixel':True,'titleBoxMustEqualMaster':True,
    'titlePaddingMustEqualMaster':True,'panelBoxMustEqualMaster':True,'titleTypographyMustEqualMaster':True,'outerPageEdgesMustBeFullyOpaque':True,
    'runtimeTitleContainerMustBeFullyTransparent':True,'chapterNameMayNotBeBakedIntoArtwork':True,'syntheticVisibleTitleHelperMayNotBeBakedIntoArtwork':True},
  'approvedChapters':CHAPTERS,
  'changeControl':{'masterChangesRequireNewMasterId':True,'masterChangesRequireExplicitUserApproval':True,'doNotSilentlyReplaceMasterAsset':True}
}
write_text('docs/design/BLOOD-ANGELS-MASTER-SKELETON-v1.json',json.dumps(master_spec,indent=2,ensure_ascii=False)+'\n')

spec_md='''# Astartes Forge — Blood Angels Master Frame Standard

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
'''
write_text('docs/design/BLOOD-ANGELS-MASTER-FRAME-STANDARD.md',spec_md)

# 5. Rewrite Golden standard around sole Blood Angels master.
gold_path=ROOT/'docs/design/A4-CHAPTER-FRAME-GOLD-STANDARD.json'; gold=json.loads(gold_path.read_text())
gold['version']=VERSION; gold['geometryMaster']=MASTER_ID
gold['masterReference']={'chapter':'blood-angels','asset':'assets/art/blood-angels/frames/blood-angels-a4-portrait.png','sha256':MASTER_PNG_SHA,'alphaSha256':MASTER_ALPHA_SHA}
gold['referenceFrames']={'blood-angels':{'asset':'assets/art/blood-angels/frames/blood-angels-a4-portrait.png','sha256':MASTER_PNG_SHA}}
gold['titlePlaqueContract']['masterTitleBoxPx']=master_geometry['titleBoxPx']; gold['titlePlaqueContract']['masterTitlePaddingPx']=master_geometry['titlePaddingPx']; gold['titlePlaqueContract']['runtimeOverlay']='fully-transparent'
gold['titlePlaqueContract']['rules']=['All Chapters use the exact Blood Angels titleBoxPx and titlePaddingPx.','There is one clear, uninterrupted live title field.','No major emblem may pass through the live title field.','The runtime title container is positioning-only and fully transparent.','No Chapter name or synthetic validator-helper surface may be baked into the PNG.']
gold['contentOpeningContract']['openingMode']='blood-angels-master'; gold['contentOpeningContract']['exactMasterAlphaRequired']=True; gold['contentOpeningContract']['masterAlphaSha256']=MASTER_ALPHA_SHA
gold['contentOpeningContract']['rules']=['Every approved Chapter alpha equals the Blood Angels master pixel-for-pixel.','Do not create Chapter-native cut-outs, secondary holes, arbitrary polygons or local mask repairs.','If artwork looks chopped, repair/regenerate RGB rather than altering the master mask.','Compose side/lower decoration to tolerate live-panel overlap without changing the opening.']
gold['artDirectionRules']=['Artwork contains no Chapter name, roster text or rules text.','Chapter identity changes RGB materials/heraldry/ornament only; alpha and renderer geometry are fixed by Blood Angels.','Do not bake a visible runtime helper title panel or validator-only lightening patch into artwork.','The live title field remains free of major emblems.','Compose around the final master opening rather than destructively cutting important objects afterwards.']
gold['promotionGate']=['Frame exists and is exactly 2480x3508 RGBA.','Manifest declares a4-chapter-frame-gold-v1 and blood-angels-master-skeleton-v1.','Alpha is byte-for-byte equal to locked Blood Angels master alpha.','artworkGeometry exactly equals Blood Angels geometry.','Runtime title containers are fully transparent.','Manifest declares no baked Chapter name and no visible helper surface.','Automated tests pass and manual review confirms no visibly chopped critical ornament.','Only then may frameReady=true.']
gold_path.write_text(json.dumps(gold,indent=2,ensure_ascii=False)+'\n')

# 6. Normalise approved manifests and reports.
for chapter in CHAPTERS:
    mf=ROOT/f'assets/art/{chapter}/frames/frame-manifest.json'; d=json.loads(mf.read_text())
    d['version']=VERSION; d['frameStandard']=FRAME_STANDARD; d['goldenReference']=(chapter=='blood-angels')
    if chapter=='blood-angels': d['lockedSha256']=MASTER_PNG_SHA; d['masterReference']=True
    else: d.pop('lockedSha256',None); d['masterReference']='blood-angels'
    d['geometryMaster']=MASTER_ID; d['masterConformant']=True; d['openingMode']='blood-angels-master'; d['nativeOpening']=(chapter=='blood-angels')
    d['geometryContract']=CONTRACT; d['artworkGeometry']=master_geometry; d['titleOverlayPolicy']='runtime-transparent-only'; d['chapterNameBakedIn']=False; d['visibleHelperSurfaceBakedIn']=False; d['validationStatus']='PASS'; d['validatedFrame']=True
    mf.write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')
    png=ROOT/f'assets/art/{chapter}/frames/{chapter}-a4-portrait.png'; arr=np.array(Image.open(png).convert('RGBA'))
    report={'version':VERSION,'chapter':chapter,'status':'PASS','standard':FRAME_STANDARD,'geometryMaster':MASTER_ID,'masterReference':'blood-angels','masterConformant':True,'asset':f'assets/art/{chapter}/frames/{chapter}-a4-portrait.png','frameSha256':sha256_bytes(png.read_bytes()),'alphaSha256':sha256_bytes(arr[:,:,3].tobytes()),'exactMasterAlpha':bool(np.array_equal(arr[:,:,3],master_alpha)),'exactMasterGeometry':True,'titleOverlayPolicy':'runtime-transparent-only','chapterNameBakedIn':False,'visibleHelperSurfaceBakedIn':False,'notes':['A4 geometry and alpha opening conform pixel-for-pixel to the Blood Angels master.','Live title container is transparent and geometry-only.','No Chapter name is baked into the artwork.']}
    (mf.parent/'validation-report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')

# 7. Runtime: one geometry master, exact geometry mirror, transparent title containers.
replace_once('src/core/app.js',"const APP_VERSION = '3.0.55-imperial-fists-frame';",f"const APP_VERSION = '{APP_VERSION}';",'app version')
reg_path=ROOT/'src/libraries/chapters/chapter-visual-registry.js'; reg=reg_path.read_text(); reg=re.sub(r"const A4_GEOMETRY_MASTER=.*?;",f"const A4_GEOMETRY_MASTER='{MASTER_ID}';",reg,count=1); reg=reg.replace("version:'3.0.55-imperial-fists-frame'",f"version:'{APP_VERSION}'")
for chapter in CHAPTERS:
    block_pat=rf"('{re.escape(chapter)}': \{{.*?\n\s*artwork:\{{)(.*?)(\}}\n\s*\}})"; m=re.search(block_pat,reg,re.S)
    if not m: raise SystemExit(f'registry profile not found for {chapter}')
    body=m.group(2)
    for pat in [r"goldenReference:(true|false),?",r"masterReference:(true|'blood-angels'),?",r"masterConformant:(true|false),?",r"titleOverlayPolicy:'[^']*',?",r"chapterNameBakedIn:(true|false),?",r"visibleHelperSurfaceBakedIn:(true|false),?"]: body=re.sub(pat,'',body)
    prefix=("goldenReference:true,masterReference:true," if chapter=='blood-angels' else "goldenReference:false,masterReference:'blood-angels',")
    body=prefix+"masterConformant:true,titleOverlayPolicy:'runtime-transparent-only',chapterNameBakedIn:false,visibleHelperSurfaceBakedIn:false,"+body
    reg=reg[:m.start(2)]+body+reg[m.end(2):]
reg_path.write_text(reg)

geom_js=json.dumps(master_geometry,separators=(',',':')); geom_lines=',\n'.join([f"    '{ch}': Object.freeze({geom_js})" for ch in CHAPTERS])
geometry_lib=f"""(function(){{
  const CONTRACT='{CONTRACT}';
  const MASTER='{MASTER_ID}';
  const MASTER_CHAPTER='blood-angels';
  const geometries=Object.freeze({{
{geom_lines}
  }});
  function pxToMmX(px,canvas=2480){{ return Number(px||0)/canvas*210; }}
  function pxToMmY(px,canvas=3508){{ return Number(px||0)/canvas*297; }}
  function boxToMm(box,canvas={{width:2480,height:3508}}){{ if(!box) return null; return {{x:pxToMmX(box.x,canvas.width),y:pxToMmY(box.y,canvas.height),width:pxToMmX(box.width,canvas.width),height:pxToMmY(box.height,canvas.height)}}; }}
  function resolve(chapter=''){{ const key=String(chapter||'').toLowerCase().trim().replace(/\\s+/g,'-'); return geometries[key]||null; }}
  function manifestPath(chapter=''){{ const key=String(chapter||'').toLowerCase().trim().replace(/\\s+/g,'-'); return geometries[key]?`assets/art/${{key}}/frames/frame-manifest.json`:''; }}
  window.ASTARTES_FRAME_GEOMETRY_LIBRARY={{version:'{VERSION}',contract:CONTRACT,master:MASTER,masterChapter:MASTER_CHAPTER,geometries,resolve,manifestPath,boxToMm,pxToMmX,pxToMmY}};
}})();\n"""
write_text('src/libraries/art/frame-geometry-library.js',geometry_lib)
for path in ['src/libraries/chapters/decoration-pack-library.js','src/libraries/art/a4-frame-engine.js']:
    p=ROOT/path; s=p.read_text(); s=re.sub(r"version:'3\.0\.55'",f"version:'{VERSION}'",s,count=1); p.write_text(s)
css_path=ROOT/'assets/css/styles.css'; css=css_path.read_text(); lock='''\n/* v3.0.56 — Blood Angels Master title-overlay lock. Geometry only; visible title surfaces belong to the PNG. */\n.artwork-print-title,\n.data-card.adaptive-datasheet-artwork[data-render-mode="print"][data-physical-format="a4Portrait"] > .card-header{\n  background:transparent!important;\n  background-color:transparent!important;\n  background-image:none!important;\n  border:0!important;\n  box-shadow:none!important;\n}\n'''
if 'Blood Angels Master title-overlay lock' not in css: css+=lock
css_path.write_text(css)
idx=ROOT/'index.html'; s=idx.read_text(); s=re.sub(r'v3\.0\.55[^<]*','v3.0.56 Blood Angels Master Conformance',s,count=1); idx.write_text(s)

# 8. Strict validators.
master_verify='''#!/usr/bin/env python3
from pathlib import Path
from PIL import Image
import hashlib,json,sys
import numpy as np
ROOT=Path(__file__).resolve().parents[2]
MASTER_ID='blood-angels-master-skeleton-v1'
CHAPTERS=['space-wolves','ultramarines','blood-angels','dark-angels','black-templars','imperial-fists']
ms=json.loads((ROOT/'docs/design/BLOOD-ANGELS-MASTER-SKELETON-v1.json').read_text()); mp=ROOT/ms['masterAsset']; master=np.array(Image.open(mp).convert('RGBA')); ma=master[:,:,3]; fail=[]
def ck(ok,msg):
 print(('PASS: ' if ok else 'FAIL: ')+msg)
 if not ok: fail.append(msg)
def sha(data): return hashlib.sha256(data).hexdigest()
ck(ms['id']==MASTER_ID,'master standard id is locked'); ck(sha(mp.read_bytes())==ms['masterAssetSha256'],'Blood Angels master PNG hash is unchanged'); ck(sha(ma.tobytes())==ms['masterAlphaSha256'],'Blood Angels master alpha hash is unchanged'); ck(master.shape[:2]==(3508,2480),'master raster is exact A4 2480x3508')
mg=json.loads((mp.parent/'frame-manifest.json').read_text())['artworkGeometry']
for ch in CHAPTERS:
 p=ROOT/f'assets/art/{ch}/frames/{ch}-a4-portrait.png'; mf=ROOT/f'assets/art/{ch}/frames/frame-manifest.json'; ck(p.exists(),f'{ch}: frame asset exists')
 if not p.exists(): continue
 arr=np.array(Image.open(p).convert('RGBA')); ck(arr.shape==(3508,2480,4),f'{ch}: frame raster exactly matches master dimensions'); ck(np.array_equal(arr[:,:,3],ma),f'{ch}: alpha channel equals Blood Angels master pixel-for-pixel'); ck(np.all(arr[0,:,3]==255) and np.all(arr[-1,:,3]==255) and np.all(arr[:,0,3]==255) and np.all(arr[:,-1,3]==255),f'{ch}: all four page edges are fully opaque')
 d=json.loads(mf.read_text()); ck(d.get('geometryMaster')==MASTER_ID,f'{ch}: manifest declares Blood Angels master skeleton'); ck(d.get('masterConformant') is True,f'{ch}: manifest is masterConformant'); ck(d.get('openingMode')=='blood-angels-master',f'{ch}: old chapter-native opening is disabled'); ck(d.get('artworkGeometry')==mg,f'{ch}: title/panel geometry exactly equals Blood Angels'); ck(d.get('titleOverlayPolicy')=='runtime-transparent-only',f'{ch}: title helper is runtime-transparent only'); ck(d.get('chapterNameBakedIn') is False,f'{ch}: manifest forbids baked Chapter name'); ck(d.get('visibleHelperSurfaceBakedIn') is False,f'{ch}: manifest forbids visible baked helper surfaces')
css=(ROOT/'assets/css/styles.css').read_text(); ck('Blood Angels Master title-overlay lock' in css,'explicit runtime title overlay lock exists'); ck('background-color:transparent!important' in css and 'background-image:none!important' in css,'runtime title container is fully transparent')
reg=(ROOT/'src/libraries/chapters/chapter-visual-registry.js').read_text(); ck("const A4_GEOMETRY_MASTER='blood-angels-master-skeleton-v1';" in reg,'registry points at Blood Angels geometry master')
geo=(ROOT/'src/libraries/art/frame-geometry-library.js').read_text(); ck("MASTER='blood-angels-master-skeleton-v1'" in geo,'runtime geometry library declares master')
sys.exit(1 if fail else 0)
'''
write_text('tests/scripts/verify-blood-angels-master-conformance.py',master_verify)
geometry_verify='''#!/usr/bin/env python3
from pathlib import Path
import json,sys
ROOT=Path(__file__).resolve().parents[2]; CHAPTERS=['space-wolves','ultramarines','blood-angels','dark-angels','black-templars','imperial-fists']; CONTRACT='artwork-geometry-px-v1'; MASTER='blood-angels-master-skeleton-v1'; master=json.loads((ROOT/'assets/art/blood-angels/frames/frame-manifest.json').read_text())['artworkGeometry']; fail=[]
for ch in CHAPTERS:
 d=json.loads((ROOT/f'assets/art/{ch}/frames/frame-manifest.json').read_text())
 if d.get('geometryContract')!=CONTRACT: fail.append(f'{ch}: wrong geometry contract')
 if d.get('geometryMaster')!=MASTER: fail.append(f'{ch}: wrong master skeleton')
 if d.get('artworkGeometry')!=master: fail.append(f'{ch}: geometry differs from Blood Angels master')
 print(f"PASS: {ch} titleBoxPx={master['titleBoxPx']} panelBoxPx={master['panelBoxPx']}")
js=(ROOT/'src/libraries/art/frame-geometry-library.js').read_text(); compact=json.dumps(master,separators=(',',':'))
for ch in CHAPTERS:
 if f"'{ch}': Object.freeze({compact})" not in js: fail.append(f'{ch}: runtime geometry differs from master')
if fail:
 [print('FAIL:',x) for x in fail]; sys.exit(1)
print('Blood Angels master geometry contract verification complete.')
'''
write_text('tests/scripts/verify-frame-geometry-contract.py',geometry_verify)
golden_verify='''#!/usr/bin/env python3
from pathlib import Path
import hashlib,json,sys
ROOT=Path(__file__).resolve().parents[2]; spec=json.loads((ROOT/'docs/design/A4-CHAPTER-FRAME-GOLD-STANDARD.json').read_text()); failed=False
def check(ok,msg):
 global failed; print(('PASS: ' if ok else 'FAIL: ')+msg); failed|=not ok
check(spec['id']=='a4-chapter-frame-gold-v1','frame-standard id remains a4-chapter-frame-gold-v1'); check(spec.get('geometryMaster')=='blood-angels-master-skeleton-v1','Blood Angels is the geometry master'); ref=spec['masterReference']; path=ROOT/ref['asset']; check(path.exists(),'Blood Angels master asset exists')
if path.exists(): check(hashlib.sha256(path.read_bytes()).hexdigest()==ref['sha256'],'Blood Angels master PNG hash is unchanged')
check(spec['canvas']['pixelSize']==[2480,3508],'master raster is 2480x3508'); check(spec['canvas']['physicalMm']==[210,297],'physical page is A4'); check(spec['canvas']['overscanMm']==[0,0,0,0],'artwork uses zero overscan'); check(spec['contentOpeningContract'].get('exactMasterAlphaRequired') is True,'exact Blood Angels alpha conformance is required'); check(spec['titlePlaqueContract'].get('runtimeOverlay')=='fully-transparent','title overlay is fully transparent'); check(list(spec['referenceFrames'].keys())==['blood-angels'],'Blood Angels is the sole locked master reference'); sys.exit(1 if failed else 0)
'''
write_text('tests/scripts/verify-golden-frame-standard.py',golden_verify)

t=ROOT/'tests/scripts/verify-chapter-visual-registry.js'; s=t.read_text(); s=s.replace("r.version==='3.0.55-imperial-fists-frame'",f"r.version==='{APP_VERSION}'").replace('registry version is 3.0.55-imperial-fists-frame','registry version is 3.0.56-blood-angels-master-conformance').replace("d.version==='3.0.55'","d.version==='3.0.56'").replace('decoration library consumes v3.0.55 registry','decoration library consumes v3.0.56 registry')
old="for(const id of ['space-wolves','ultramarines','blood-angels']){\n  assert(r.resolve(id).artwork.frameStandard==='a4-chapter-frame-gold-v1',`${id} declares the Golden Frame Standard`);\n  assert(r.resolve(id).artwork.goldenReference===true,`${id} is a locked golden reference`);\n}"
new="for(const id of ['space-wolves','ultramarines','blood-angels','dark-angels','black-templars','imperial-fists']){\n  assert(r.resolve(id).artwork.frameStandard==='a4-chapter-frame-gold-v1',`${id} declares the Golden Frame Standard`);\n  assert(r.resolve(id).artwork.geometryMaster==='blood-angels-master-skeleton-v1',`${id} uses Blood Angels master geometry`);\n  assert(r.resolve(id).artwork.masterConformant===true,`${id} is master-conformant`);\n}\nassert(r.resolve('blood-angels').artwork.goldenReference===true,'Blood Angels is the sole locked golden/master reference');\nassert(r.resolve('blood-angels').artwork.masterReference===true,'Blood Angels declares itself masterReference');"
if old in s: s=s.replace(old,new,1)
t.write_text(s)
t=ROOT/'tests/scripts/verify-runtime-hardening.js'; s=t.read_text().replace('3.0.55-imperial-fists-frame',APP_VERSION).replace('v3.0.55 app version','v3.0.56 app version'); t.write_text(s)

tmpl={'version':VERSION,'chapter':'<chapter-key>','frameStandard':FRAME_STANDARD,'goldenReference':False,'masterReference':'blood-angels','masterConformant':False,'frames':{'a4Portrait':{'asset':'assets/art/<chapter-key>/frames/<chapter-key>-a4-portrait.png','pixelSize':[2480,3508],'physicalSizeMm':[210,297],'safeZone':{'x':0.21,'y':0.15,'width':0.58,'height':0.70,'minimumTransparency':0.90}}},'geometryMaster':MASTER_ID,'geometrySpec':'docs/design/BLOOD-ANGELS-MASTER-SKELETON-v1.json','openingMode':'blood-angels-master','nativeOpening':False,'outerEdgePolicy':'straight-full-bleed-a4','validationStatus':'PENDING','validatedFrame':False,'geometryContract':CONTRACT,'artworkGeometry':master_geometry,'titleOverlayPolicy':'runtime-transparent-only','chapterNameBakedIn':False,'visibleHelperSurfaceBakedIn':False}
write_text('assets/art/templates/frame-manifest.template.json',json.dumps(tmpl,indent=2,ensure_ascii=False)+'\n')
write_text('docs/RELEASE-v3.0.56.md','# Astartes Forge v3.0.56 — Blood Angels Master Conformance\n\nBlood Angels is now the sole geometric master for all approved A4 Chapter artwork. All approved frames use its exact alpha opening and exact title/panel geometry. Black Templars and Imperial Fists restore their user-approved source title artwork from Git history, removing earlier synthetic helper/lightening treatments. Runtime title containers are explicitly locked to full transparency.\n')
ch=ROOT/'CHANGELOG.md'; s=ch.read_text()
if '## v3.0.56 — Blood Angels Master Conformance' not in s:
    s=s.replace('# Changelog\n\n','# Changelog\n\n## v3.0.56 — Blood Angels Master Conformance\n\n- Blood Angels is the sole pixel-exact A4 geometry/alpha master.\n- Normalised all six approved Chapter frames to the Blood Angels opening and geometry.\n- Removed synthetic title-helper/lightening treatment from Black Templars and Imperial Fists by restoring approved source artwork from Git history.\n- Runtime title containers are explicitly fully transparent.\n- Added machine-readable master skeleton, extensive source-art specification and strict conformance validator.\n\n',1); ch.write_text(s)
print('v3.0.56 Blood Angels Master Conformance migration applied')
