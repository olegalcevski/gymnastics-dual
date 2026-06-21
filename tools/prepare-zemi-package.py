#!/usr/bin/env python3
from pathlib import Path
import shutil, zipfile
root = Path(__file__).resolve().parents[1]
out = root.parent / 'gymnastics-dual-zemi-public_html'
if out.exists(): shutil.rmtree(out)
ignore_dirs = {'.git','node_modules','.netlify'}
ignore_files = {'app-config.netlify.js','package.json','package-lock.json'}
for src in root.rglob('*'):
    rel = src.relative_to(root)
    if any(part in ignore_dirs for part in rel.parts): continue
    if rel.parts and rel.parts[0] == 'netlify': continue
    if src.name in ignore_files: continue
    dest = out / rel
    if src.is_dir(): dest.mkdir(parents=True, exist_ok=True)
    else:
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dest)
shutil.copy2(root / 'app-config.zemi.js', out / 'app-config.js')
zip_path = root.parent / 'gymnastics-dual-zemi-public_html.zip'
if zip_path.exists(): zip_path.unlink()
with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as z:
    for p in out.rglob('*'):
        z.write(p, p.relative_to(out))
print(f'Created {zip_path}')
print('Upload the contents of gymnastics-dual-zemi-public_html/ to cPanel public_html.')
