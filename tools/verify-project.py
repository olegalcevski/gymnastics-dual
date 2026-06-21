#!/usr/bin/env python3
from pathlib import Path
root = Path(__file__).resolve().parents[1]
required = ['index.html','app-config.js','admin/index.html','assets/js/app.js','assets/admin/admin.js','netlify/functions/content.js','api/content.php','database/schema.sql','config/config.example.php','netlify.toml']
missing = [p for p in required if not (root/p).exists()]
if missing:
    print('Missing files:')
    for p in missing: print(' -', p)
    raise SystemExit(1)
print('OK: required dual-hosting files exist.')
