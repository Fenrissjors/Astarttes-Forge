"""Run from the root with a local directory containing the eleven Votann exports."""
import sys,json,subprocess,tempfile,zipfile
from pathlib import Path
import xml.etree.ElementTree as ET
def tree(e):
    return [e.tag.split('}')[-1],e.attrib,e.text or '',list(map(tree,e))]
cases={'Armoured Trailblazers': 1000, 'Delve Assault Shift': 1000, 'Hearthband': 1000, 'Hearthfyre Arsenal': 1000, 'Hearthguard Covenant': 1000, 'Mercenary oathband': 1000, 'Needgaard oathband': 1000, 'Persecution Prospect': 1000, 'brandfast Oathband': 1000, 'farseekers': 1000, 'Test': 2000}
with tempfile.TemporaryDirectory() as tmp:
    files=[]
    for i,(name,total) in enumerate(cases.items()):
        def matches(path):
            with zipfile.ZipFile(path) as z:
                force=ET.fromstring(z.read(z.namelist()[0])).find('./{*}forces/{*}force')
                return 'Leagues of Votann' in force.get('catalogueName','')
        f=max(filter(matches,Path(sys.argv[1]).glob(f'{name}*{total}pts*.rosz')),key=lambda path:('(2)' in path.name,'(1)' in path.name,path.stat().st_mtime_ns))
        files.append(str(f.resolve()))
        with zipfile.ZipFile(f) as z:data=z.read(z.namelist()[0])
        root=ET.fromstring(data)
        assert int(root.find('./{*}costs/{*}cost[@name="pts"]').get('value'))==total
        for e in root.iter():e.tag=e.tag.split('}')[-1]
        assert root.get('gameSystemRevision')=='32'
        rows=root.findall('./forces/force/selections/selection')
        units=[row for row in rows if row.get('type') in ('unit','model')]
        profiles=[p for row in units for p in row.findall('.//profile')]
        expected=dict(votann=True,detachments=[s.get('name') for s in rows[1].findall('selections/selection')],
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
    subprocess.run(['node','tests/scripts/check-import.cjs',tmp,'11','datasheets'],check=True)
