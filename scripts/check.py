#!/usr/bin/env python3
"""Dependency-free release checks for source safety and build integrity."""
from pathlib import Path
import json
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
errors = []
for path in (ROOT / "src").rglob("*.js"):
    source = path.read_text()
    forbidden_sinks = ("eval(", "document.write(")
    if path != ROOT / "src/workspace.js":
        forbidden_sinks += (".innerHTML",)
    for forbidden in forbidden_sinks:
        if forbidden in source:
            errors.append(f"{path.relative_to(ROOT)} contains forbidden {forbidden}")
index_source = (ROOT / "src/index.html").read_text()
if '<script src="workspace.js" defer></script>' not in index_source or '<script>' in index_source:
    errors.append("The hosted entry point must load the external workspace script")
if "script-src 'self'" not in index_source:
    errors.append("The hosted entry point must restrict script execution to app assets")
for path in [ROOT / "src/index.html", ROOT / "public/manifest.webmanifest", ROOT / "public/sw.js"]:
    if not path.exists(): errors.append(f"Missing required file: {path.relative_to(ROOT)}")
try:
    manifest = json.loads((ROOT / "public/manifest.webmanifest").read_text())
    if manifest.get("scope") != "./": errors.append("Manifest scope must be ./")
except json.JSONDecodeError as error:
    errors.append(f"Invalid manifest JSON: {error}")
subprocess.run([sys.executable, str(ROOT / "scripts/build.py")], check=True)
for required in ["workspace.js", "index.html", "app/app.js", "app/config.js", "app/domain.js", "app/storage.js", "app/styles.css", "sw.js", "manifest.webmanifest"]:
    if not (ROOT / "dist" / required).exists(): errors.append(f"Build omitted {required}")
app_shell_bytes = sum(path.stat().st_size for path in (ROOT / "dist").rglob("*") if path.is_file())
if app_shell_bytes > 500_000: errors.append(f"App shell is {app_shell_bytes} bytes; release budget is 500000 bytes uncompressed")
if errors:
    print("\n".join(errors), file=sys.stderr); sys.exit(1)
print(f"Static safety and release-structure checks passed ({app_shell_bytes} byte app shell).")
