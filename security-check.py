from pathlib import Path
from html.parser import HTMLParser
import hashlib, base64, subprocess
root=Path(__file__).resolve().parent
class Audit(HTMLParser):
    def __init__(self):
        super().__init__(); self.policy={}; self.referrer=False
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        assert not any(k.startswith('on') for k in a), 'Inline event handler'
        if tag=='meta' and a.get('http-equiv','').lower()=='content-security-policy':
            self.policy={p.split()[0]:' '.join(p.split()[1:]) for p in a['content'].split(';') if p.strip()}
        if tag=='meta' and a.get('name')=='referrer': self.referrer=a.get('content')=='no-referrer'
        if tag=='script':
            assert self.policy, 'Script before policy'
            src=a.get('src','').split('?')[0]
            assert src and '/' not in src and src.endswith('.js'), 'Nonlocal or inline script'
            expected='sha384-'+base64.b64encode(hashlib.sha384((root/src).read_bytes()).digest()).decode()
            assert a.get('integrity')==expected, f'Integrity mismatch: {src}'
        if tag=='form': assert a.get('method','').lower()=='post', 'Unsafe form method'
        assert tag not in ('iframe','object','embed','base'), f'Unexpected {tag}'
        for k in ('href','src','action'):
            assert not a.get(k,'').strip().lower().startswith('javascript:'), 'JavaScript URL'
for f in root.glob('*.html'):
    a=Audit();a.feed(f.read_text())
    for k,v in {'default-src':"'none'",'script-src':"'self'",'script-src-attr':"'none'",'connect-src':"'none'",'form-action':"'none'",'object-src':"'none'",'base-uri':"'none'",'frame-src':"'none'"}.items():
        assert a.policy.get(k)==v, f'{f.name}: unsafe {k}'
    assert a.referrer, f'{f.name}: referrer policy missing'
    print(f'PASS {f.name}')
for f in root.glob('*.js'):
    subprocess.run(['node','--check',str(f)],check=True)
    print(f'PASS {f.name}')
