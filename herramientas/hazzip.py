import os,re,shutil,zipfile
src='/home/claude/vv/site';tmp='/tmp/zipsite'
shutil.rmtree(tmp,ignore_errors=True);shutil.copytree(src,tmp)
for root,_,fs in os.walk(tmp):
    for f in fs:
        if f.endswith('.html'):
            p=os.path.join(root,f);s=open(p).read()
            s=re.sub(r'<meta name="claude:[^"]*" content="[^"]*">\n?','',s)
            s=re.sub(r'<script type="module">const h=self\.claude\?\.hot.*?</script>\n?','',s,flags=re.S)
            open(p,'w').write(s)
# CSP estricta: hashes de cada <script> en línea, sin 'unsafe-inline'
import hashlib,base64
H=set()
for root,_,fs in os.walk(tmp):
    for f in fs:
        if f.endswith('.html'):
            t=open(os.path.join(root,f)).read()
            for m in re.finditer(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>',t,flags=re.S):
                H.add("'sha256-"+base64.b64encode(hashlib.sha256(m.group(1).encode()).digest()).decode()+"'")
hp=os.path.join(tmp,'_headers');hs=open(hp).read()
hs=hs.replace("script-src 'self' 'unsafe-inline'","script-src 'self' "+' '.join(sorted(H)))
open(hp,'w').write(hs);print('hashes',len(H))
out='/home/claude/vv/Trastienda 24 sitio.zip'
if os.path.exists(out): os.remove(out)
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
    for root,_,fs in os.walk(tmp):
        for f in fs:
            p=os.path.join(root,f);z.write(p,os.path.relpath(p,tmp))
print('ok')
