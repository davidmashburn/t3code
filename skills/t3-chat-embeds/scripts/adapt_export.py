#!/usr/bin/env python3
"""Bound a Bygone tour or marimo export for T3's opaque-origin iframe."""
import argparse
import base64
import hashlib
import json
import re
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("runtime", choices=("bygone", "marimo"))
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--height", type=int, default=680)
    args = parser.parse_args()
    if not 80 <= args.height <= 2000:
        parser.error("height must be between 80 and 2000")
    if args.source.resolve() == args.output.resolve():
        parser.error("keep the original export: source and output must differ")
    source = args.source.read_text()
    shim = (Path(__file__).parent.parent / "assets/memory-storage.js").read_text()
    height = args.height
    if args.runtime == "bygone":
        match = re.search(r'(<script id="bygone-export-data" type="application/json">)(.*?)(</script>)', source, re.S)
        if not match:
            parser.error("missing bygone-export-data; expected an embedded Bygone tour export")
        payload = json.loads(match[2])
        assets = payload.get("assets", [])
        if not assets or any("base64" not in asset for asset in assets):
            parser.error("expected embedded assets; export with --runtime embedded")
        for asset in assets:
            if not asset["name"].endswith(".css"):
                continue
            css = base64.b64decode(asset["base64"]).decode()
            css = re.sub(r'([\d.]+)(?:[sld]?vh)\b', lambda m: f'{float(m[1]) * height / 100:g}px', css)
            css += f'\nhtml,body{{height:{height}px!important;min-height:0!important;background:transparent!important}}body{{overflow:hidden}}.tour-shell{{max-width:100%}}'
            encoded = css.encode()
            asset["base64"] = base64.b64encode(encoded).decode()
            asset["integrity"] = "sha256-" + base64.b64encode(hashlib.sha256(encoded).digest()).decode()
        serialized = json.dumps(payload, separators=(",", ":")).replace("<", "\\u003c")
        source = source[:match.start(2)] + serialized + source[match.end(2):]
    else:
        if "<marimo-wasm" not in source or "__MARIMO_EXPORT_CONTEXT__" not in source:
            parser.error("expected HTML-WASM markers; a static marimo export cannot supply Python reactivity")
        shim = "window.__T3_EMBED_FORCE_MEMORY_STORAGE__=true;\n" + shim
        style = f'<style>html,body{{background:transparent!important;height:auto!important;min-height:{height}px!important}}#root,marimo-notebook{{min-height:0!important}}</style>'
        source = source.replace("</head>", style + "</head>", 1)
        status = '<p id="runtime-loading" role="status" style="color:var(--muted-foreground);font:14px var(--font-sans,system-ui)">Loading notebook frontend…</p>'
        source = re.sub(r"<body([^>]*)>", lambda m: m[0] + status, source, count=1)
        ready = '<script>(()=>{const status=document.getElementById("runtime-loading");const check=()=>{if(document.getElementById("root")?.childElementCount){status?.remove();observer.disconnect()}};const observer=new MutationObserver(check);observer.observe(document.body,{subtree:true,childList:true});check()})();</script>'
        source = source.replace("</body>", ready + "</body>", 1)
    source, count = re.subn(r"<head([^>]*)>", lambda m: m[0] + "<script>" + shim + "</script>", source, count=1)
    if count != 1:
        parser.error("missing head element")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(source)
    print(json.dumps({"output": str(args.output.resolve()), "runtime": args.runtime, "height": height}))


if __name__ == "__main__":
    main()
