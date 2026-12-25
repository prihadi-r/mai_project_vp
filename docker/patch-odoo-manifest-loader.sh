#!/usr/bin/env bash
# Patch Odoo 18 module manifest loader to accept __manifest__.json in the
# compiled release image. No application .py files are shipped by this addon.
set -euo pipefail
python3 - <<'PY'
from pathlib import Path

module_path = Path('/usr/lib/python3/dist-packages/odoo/modules/module.py')
source = module_path.read_text()
source = source.replace(
    "MANIFEST_NAMES = ('__manifest__.py', '__openerp__.py')",
    "MANIFEST_NAMES = ('__manifest__.json', '__manifest__.py', '__openerp__.py')",
    1,
)
if 'import json' not in source:
    source = source.replace('import ast\n', 'import ast\nimport json\n', 1)
source = source.replace(
    "    with tools.file_open(manifest_file, mode='r') as f:\n        manifest.update(ast.literal_eval(f.read()))",
    "    with tools.file_open(manifest_file, mode='r') as f:\n        raw_manifest = f.read()\n        if manifest_file.endswith('.json'):\n            manifest.update(json.loads(raw_manifest))\n        else:\n            manifest.update(ast.literal_eval(raw_manifest))",
    1,
)
module_path.write_text(source)
PY
