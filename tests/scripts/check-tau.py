"""Run from the root with a local directory containing the eight T’au exports."""
import sys,json,subprocess,tempfile,zipfile
from pathlib import Path
import xml.etree.ElementTree as ET
def tree(e):
    return [e.tag.split('}')[-1],e.attrib,e.text or '',list(map(tree,e))]
cases={name:2000 for name in ['Advanced Acquisition','Auxiliary Cadre','Experimental','Kauyon','Kroot Hunting',"Mont'ka",'Retaliation Cadre']}
cases['Test - ']=1995
with tempfile.TemporaryDirectory() as tmp:
    files=[]
    for i,(name,total) in enumerate(cases.items()):
        f=max(Path(sys.argv[1]).glob(f'{name}*{total}pts*.rosz'),key=lambda path:('(2)' in path.name,'(1)' in path.name,path.stat().st_mtime_ns))
        files.append(str(f.resolve()))
        with zipfile.ZipFile(f) as z:data=z.read(z.namelist()[0])
        root=ET.fromstring(data)
        assert int(root.find('./{*}costs/{*}cost[@name="pts"]').get('value'))==total
        for e in root.iter():e.tag=e.tag.split('}')[-1]
        assert root.get('gameSystemRevision')=='32'
        rows=root.findall('./forces/force/selections/selection')
        units=[row for row in rows if row.get('type') in ('unit','model')]
        profiles=[p for row in units for p in row.findall('.//profile')]
        expected=dict(detachments=[s.get('name') for s in rows[1].findall('selections/selection')],
            unitcosts=[sum(int(float(c.get('value'))) for c in s.findall('.//cost[@name="pts"]')) for s in units],points=total,warlords=len(root.findall('.//selection[@name="Warlord"]')),models=sum(e.get('typeName')=='Unit' for e in profiles),
            weapons=sum(e.get('typeName') in ['Melee Weapons','Ranged Weapons'] for e in profiles),
            upgrades=len(root.findall('.//cost[@name="Enhancements"]')),
            units=len([e for e in rows if e.get('type') in ['unit','model']]),
            links=[[e.get('id'),a.get('name'),a.get('to')] for e in rows for a in e.findall('./associations/association')])
        prefix=Path(tmp)/f'test{i}'
        prefix.with_suffix('.xml').write_bytes(data)
        prefix.with_suffix('.json').write_text(json.dumps(tree(root)))
        prefix.with_suffix('.expected').write_text(json.dumps(expected))
    (Path(tmp)/'files.json').write_text(json.dumps(files))
    subprocess.run(['node','tests/scripts/check-import.cjs',tmp,'8','datasheets'],check=True)
