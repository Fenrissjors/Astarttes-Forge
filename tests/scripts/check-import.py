"""Run from repo root with Python 3 and Node 24. Optionally supply the December and August Space Wolves ROSZ files, in that order."""
from pathlib import Path
import tempfile,subprocess,sys,json,zipfile,xml.etree.ElementTree as ET

def tree(e):
    return [e.tag.split('}')[-1],e.attrib,e.text or '',list(map(tree,e))]

def write_case(folder,name,data):
    (folder/(name+'.xml')).write_bytes(data)
    (folder/(name+'.json')).write_text(json.dumps(tree(ET.fromstring(data))))

files=sorted(Path('tests/rosters').glob('*/*.rosz'))
count=len(files)
assert count and len(sys.argv) in (1,3)
files.extend(map(Path,sys.argv[1:]))
with tempfile.TemporaryDirectory() as tmp:
    folder=Path(tmp)
    for i,p in enumerate(files):
        with zipfile.ZipFile(p) as z:
            data=z.read(z.namelist()[0])
        write_case(folder,'test'+str(i),data)
        if i==count:
            for mode in ('incoming','outgoing','mismatch'):
                root=ET.fromstring(data)
                if mode=='mismatch':
                    root.find('./{*}costs/{*}cost[@name="pts"]').set('value','2440')
                else:
                    remove='associations' if mode=='incoming' else 'incomingAssociations'
                    for s in root.findall('.//{*}selection'):
                        for a in s.findall('{*}'+remove):
                            s.remove(a)
                write_case(folder,mode,ET.tostring(root,encoding='utf-8'))
    (folder/'files.json').write_text(json.dumps(list(map(str,files))))
    subprocess.run(['node','tests/scripts/check-import.cjs',tmp,str(count)],check=True)
