#!/usr/bin/env python3
from pathlib import Path
import hashlib,json,sys
ROOT=Path(__file__).resolve().parents[2]; spec=json.loads((ROOT/'docs/design/A4-CHAPTER-FRAME-GOLD-STANDARD.json').read_text()); failed=False
def check(ok,msg):
 global failed; print(('PASS: ' if ok else 'FAIL: ')+msg); failed|=not ok
check(spec['id']=='a4-chapter-frame-gold-v1','frame-standard id remains a4-chapter-frame-gold-v1'); check(spec.get('geometryMaster')=='blood-angels-master-skeleton-v1','Blood Angels is the geometry master'); ref=spec['masterReference']; path=ROOT/ref['asset']; check(path.exists(),'Blood Angels master asset exists')
if path.exists(): check(hashlib.sha256(path.read_bytes()).hexdigest()==ref['sha256'],'Blood Angels master PNG hash is unchanged')
check(spec['canvas']['pixelSize']==[2480,3508],'master raster is 2480x3508'); check(spec['canvas']['physicalMm']==[210,297],'physical page is A4'); check(spec['canvas']['overscanMm']==[0,0,0,0],'artwork uses zero overscan'); check(spec['contentOpeningContract'].get('exactMasterAlphaRequired') is True,'exact Blood Angels alpha conformance is required'); check(spec['titlePlaqueContract'].get('runtimeOverlay')=='fully-transparent','title overlay is fully transparent'); check(list(spec['referenceFrames'].keys())==['blood-angels'],'Blood Angels is the sole locked master reference'); sys.exit(1 if failed else 0)
