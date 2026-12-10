import re, pathlib, sys
# Usage : python3 build.py <dossier des maquettes Main.dc.html renommées ia.html, outils.html…> <dossier w de sortie> [noms…]
src = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2])
for name in (sys.argv[3:] or ['ia','outils','plateformes','actus','sites']):
    t = (src/f'{name}.html').read_text(encoding='utf-8')
    t = t.replace('<script src="./support.js"></script>', '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">\n<link rel="stylesheet" href="mobile.css">\n<script src="dc-mobile.js"></script>')
    t = re.sub(r"\n\s*mk\('onTop'[^\n]*", '', t)
    t = re.sub(r"\n\s*mk\('autostart'[^\n]*", '', t)
    t = re.sub(r"(mk\('bars'[^\n]*?\)),\n", r"\1\n", t)
    t = re.sub(r"(mk\('[a-zA-Z]+'[^\n]*?\)),(\n\s*\];)", r"\1\2", t)
    t = re.sub(r'<span[^>]*>Déplacez le widget[^<]*</span>', '<span style="font-size: 11px; color: var(--muted); line-height: 1.45">Vos réglages sont gardés sur ce téléphone. Le thème choisi s’applique aux cinq écrans.</span>', t)
    t = t.replace('cliquez sur la flèche', 'touchez la flèche').replace('survolez une IA', 'touchez une IA').replace('survolez un outil', 'touchez un outil').replace('survolez un site', 'touchez un site').replace('re-cliquez pour revenir', 'touchez à nouveau pour revenir')
    (out/f'{name}.html').write_text(t, encoding='utf-8')
    print(name, 'onTop' in t, 'autostart' in t)
