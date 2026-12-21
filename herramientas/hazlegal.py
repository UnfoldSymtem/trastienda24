import re,html
S='/home/claude/vv/site/'
def inl(t):
    t=html.escape(t,quote=False)
    t=re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',t)
    t=re.sub(r'\[([^\]]+)\]\(([a-z0-9./#-]+)\)',r'<a href="\2">\1</a>',t)
    t=re.sub(r'\[([A-ZÁÉÍÓÚÑ ][A-ZÁÉÍÓÚÑ :,.\-]+)\]',r'<mark>[\1]</mark>',t)
    return t
def md(src):
    out=[];lines=src.split('\n');i=0;toc=[]
    while i<len(lines):
        l=lines[i]
        if l.startswith('## '):
            t=l[3:];idn='s'+re.match(r'(\d+)',t).group(1) if re.match(r'\d+',t) else 's'
            toc.append((idn,t));out.append(f'<h2 id="{idn}">{inl(t)}</h2>');i+=1
        elif l.startswith('| '):
            rows=[]
            while i<len(lines) and lines[i].startswith('|'):
                rows.append([c.strip() for c in lines[i].strip('|').split('|')]);i+=1
            h,b=rows[0],rows[2:]
            out.append('<div class="tabla"><table><thead><tr>'+''.join(f'<th scope="col">{inl(c)}</th>' for c in h)+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td data-l="{html.escape(h[k])}">{inl(c)}</td>' for k,c in enumerate(r))+'</tr>' for r in b)+'</tbody></table></div>')
        elif l.startswith('- '):
            it=[]
            while i<len(lines) and lines[i].startswith('- '): it.append(lines[i][2:]);i+=1
            out.append('<ul>'+''.join(f'<li>{inl(x)}</li>' for x in it)+'</ul>')
        elif re.match(r'\d+\. ',l):
            it=[]
            while i<len(lines) and re.match(r'\d+\. ',lines[i]): it.append(re.sub(r'^\d+\. ','',lines[i]));i+=1
            out.append('<ol>'+''.join(f'<li>{inl(x)}</li>' for x in it)+'</ol>')
        elif l.strip(): out.append(f'<p>{inl(l)}</p>');i+=1
        else: i+=1
    return '\n'.join(out),toc
FF="""@font-face{font-family:'Cormorant Garamond';font-style:normal;font-weight:600;font-display:swap;src:url(PRE/fonts/cormorant-garamond-latin-600-normal.woff2) format('woff2')}
@font-face{font-family:'Cormorant Garamond';font-style:normal;font-weight:700;font-display:swap;src:url(PRE/fonts/cormorant-garamond-latin-700-normal.woff2) format('woff2')}
@font-face{font-family:'Lexend';font-style:normal;font-weight:400;font-display:swap;src:url(PRE/fonts/lexend-latin-400-normal.woff2) format('woff2')}
@font-face{font-family:'Lexend';font-style:normal;font-weight:500;font-display:swap;src:url(PRE/fonts/lexend-latin-500-normal.woff2) format('woff2')}
@font-face{font-family:'Lexend';font-style:normal;font-weight:600;font-display:swap;src:url(PRE/fonts/lexend-latin-600-normal.woff2) format('woff2')}"""
BASE=""":root{color-scheme:light;--bg:#F3EFE7;--card:#FBF9F4;--ink:#232B1B;--mut:#545C4A;--ol:#34412A;--cu:#C84B1A;--cutx:#A63E15;--line:#DCD4C4;--serif:'Cormorant Garamond',Georgia,serif;--sans:Lexend,system-ui,sans-serif}
*{box-sizing:border-box;margin:0}
body{background:var(--bg);color:var(--ink);font:400 16.5px/1.7 var(--sans)}
a{color:var(--cutx);text-underline-offset:3px}
:focus-visible{outline:3px solid var(--cu);outline-offset:3px;border-radius:6px}
.top{border-bottom:1px solid var(--line);background:var(--bg)}
.top .w{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:64px}
.marca{font:700 26px var(--serif);color:var(--ol);text-decoration:none;display:inline-flex;align-items:center;min-height:44px}
.vol{display:inline-flex;align-items:center;min-height:44px;font-weight:500}
.w{width:min(760px,100% - 40px);margin-inline:auto}
"""
def pagina(titulo,desc,cuerpo,pre,robots='index, follow',canon=''):
    return f"""<!DOCTYPE html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="{robots}">{canon and chr(10)+'<link rel="canonical" href="'+canon+'">'}
<title>{titulo}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#34412A">
<meta name="referrer" content="strict-origin-when-cross-origin">
<style>
{FF.replace('PRE',pre)}
{BASE}
</style>
</head>
{cuerpo}
</html>
"""
# términos
src=open('/home/claude/vv/terminos.md').read()
h,toc=md(src)
css="""main{padding:48px 0 80px}
h1{font:700 clamp(40px,7vw,60px)/1.05 var(--serif);color:var(--ol)}
.fecha{color:var(--mut);margin-top:10px}
.intro{margin-top:20px;font-size:18px}
nav.indice{margin:32px 0 8px;padding:20px 22px;background:var(--card);border:1px solid var(--line);border-radius:18px}
nav.indice summary{cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center}
nav.indice ol{columns:2;column-gap:28px;padding-left:0;list-style:none;margin-top:8px;font-size:15px}
nav.indice li{break-inside:avoid;margin:0}nav.indice a{display:inline-flex;min-height:40px;align-items:center}
h2{font:700 30px/1.15 var(--serif);color:var(--ol);margin:44px 0 12px;scroll-margin-top:20px}
p,ul,ol{margin-top:12px}ul,ol{padding-left:22px}li{margin-top:6px}
.tabla{overflow-x:auto;margin-top:14px;border:1px solid var(--line);border-radius:14px;background:var(--card)}
table{border-collapse:collapse;width:100%;font-size:15px;min-width:520px}
th,td{text-align:left;vertical-align:top;padding:10px 14px;border-bottom:1px solid var(--line)}
th{font-weight:600;background:#EEE8DC}tr:last-child td{border-bottom:0}
mark{background:#FCE3D6;color:var(--ink);padding:0 3px;border-radius:4px}
.pie{border-top:1px solid var(--line);padding:28px 0 40px;color:var(--mut);font-size:15px}
@media(max-width:600px){nav.indice ol{columns:1}h2{font-size:26px}table{min-width:0}thead{display:none}tr,td{display:block}tr{padding:12px 16px;border-bottom:1px solid var(--line)}tr:last-child{border-bottom:0}td{border:0;padding:3px 0}td::before{content:attr(data-l);display:block;font-size:13px;color:var(--mut);font-weight:500}td:first-child{font-weight:600}td:first-child::before{display:none}}
@media print{.top,nav.indice{display:none}body{background:#fff}}"""
idx='<nav class="indice" aria-label="Índice"><details><summary>Ver índice</summary><ol>'+''.join(f'<li><a href="#{i}">{inl(t)}</a></li>' for i,t in toc)+'</ol></details></nav>'
cuerpo=f"""<body>
<header class="top"><div class="w"><a class="marca" href="index.html">Trastienda 24</a><a class="vol" href="index.html">Volver al inicio</a></div></header>
<main class="w" id="contenido">
<h1>Términos y condiciones</h1>
<p class="fecha">Última actualización: 20 de diciembre de 2026</p>
<p class="intro">Estas son las reglas para contratar una página con Trastienda 24. Están escritas en palabras sencillas. Si algo no queda claro, escríbanos antes de contratar.</p>
{idx}
{h}
</main>
<footer class="pie"><div class="w">© 2026 Trastienda 24 · <a href="index.html">Inicio</a> · <a href="privacidad.html">Aviso de privacidad</a></div></footer>
<style>{css}</style>
</body>"""
open(S+'terminos.html','w').write(pagina('Términos y condiciones · Trastienda 24','Reglas para contratar una página con Trastienda 24: planes, pagos, anticipo, cambios, propiedad de la página, pagos en línea y datos personales.',cuerpo,'.',canon='https://trastienda24.com/terminos.html'))
# aviso de privacidad
srcp=open('/home/claude/vv/privacidad.md').read()
hp,tocp=md(srcp)
idxp='<nav class="indice" aria-label="Índice"><details><summary>Ver índice</summary><ol>'+''.join(f'<li><a href="#{i}">{inl(t)}</a></li>' for i,t in tocp)+'</ol></details></nav>'
cuerpop=f"""<body>
<header class="top"><div class="w"><a class="marca" href="index.html">Trastienda 24</a><a class="vol" href="index.html">Volver al inicio</a></div></header>
<main class="w" id="contenido">
<h1>Aviso de privacidad</h1>
<p class="fecha">Última actualización: 20 de diciembre de 2026</p>
<p class="intro">Aquí explicamos qué datos suyos usamos, para qué y cómo puede pedirnos verlos, corregirlos o borrarlos.</p>
{idxp}
{hp}
</main>
<footer class="pie"><div class="w">© 2026 Trastienda 24 · <a href="index.html">Inicio</a> · <a href="terminos.html">Términos y condiciones</a></div></footer>
<style>{css}</style>
</body>"""
open(S+'privacidad.html','w').write(pagina('Aviso de privacidad · Trastienda 24','Qué datos personales usa Trastienda 24, para qué, con quién se comparten y cómo ejercer sus derechos de acceso, rectificación, cancelación y oposición.',cuerpop,'.',canon='https://trastienda24.com/privacidad.html'))
# 404
cuerpo404="""<body>
<header class="top"><div class="w"><a class="marca" href="/">Trastienda 24</a></div></header>
<main class="w" style="padding:72px 0 96px">
<p style="font:700 96px/1 var(--serif);color:var(--cu)">404</p>
<h1 style="font:700 clamp(34px,6vw,52px)/1.1 var(--serif);color:var(--ol);margin-top:12px">Esta página no existe</h1>
<p style="margin-top:14px;font-size:18px">Puede que la dirección tenga un error o que la página se haya movido.</p>
<p style="margin-top:28px;display:flex;flex-wrap:wrap;gap:12px"><a href="/" style="display:inline-flex;align-items:center;min-height:48px;padding:0 24px;border-radius:999px;background:var(--cu);color:#fff;font-weight:600;text-decoration:none">Ir al inicio</a><a href="/#demo" style="display:inline-flex;align-items:center;min-height:48px;padding:0 24px;border-radius:999px;border:2px solid var(--ol);color:var(--ink);font-weight:600;text-decoration:none">Ver los ejemplos</a></p>
</main>
</body>"""
open(S+'404.html','w').write(pagina('Página no encontrada · Trastienda 24','La página que busca no existe.',cuerpo404,'','noindex'))
print('ok',len(toc))
