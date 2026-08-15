#!/usr/bin/env python3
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
