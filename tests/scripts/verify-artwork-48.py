"""Verify native alpha and header clearance for every deployed A4 portrait."""
import json,re
from pathlib import Path
from PIL import Image
spec=json.loads(re.search(r'const AF_MASTER=Object.freeze\((.*?)\);',Path('src/features/print-layout.js').read_text())[1])
w,h=spec['canvas']
assert spec['title'][2]<1058<=spec['points'][0]
files=list(Path('assets/art').glob('*/frames/*portrait.png'))
assert len(files)>=14
for path in files:
    image=Image.open(path)
    alpha=image.getchannel('A')
    for zone in ('body','folio','title','points'):
        l,t,r,b=spec[zone]
        # Include the partially covered pixels at every boundary.
        area=alpha.crop((l*image.width//w,t*image.height//h,-(-r*image.width//w),-(-b*image.height//h)))
        lo,hi=area.getextrema()
        assert (hi<=128 if zone in ('body','folio') else lo>=200),(path,zone,lo,hi)
print('PASS',len(files),'native A4 frames, title, points, body and footer')
