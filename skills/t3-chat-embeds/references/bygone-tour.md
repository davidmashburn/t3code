# Real Bygone guided tour

For creating narrative, anchors and evidence from a change, use the available
`generate-bygone-tours` skill. This recipe handles chat delivery; raw compare alone
belongs to `bygone-compare.md` and does not require a tour.

Validate and export against exact revisions:

```sh
bygone -C /absolute/repo tour validate /absolute/change.bygone.yaml --json
bygone -C /absolute/repo tour export /absolute/change.bygone.yaml \
  --output /absolute/raw.html --runtime embedded --profile full
python3 SKILL_DIR/scripts/adapt_export.py bygone /absolute/raw.html \
  /absolute/tour.html --height 680
```

Embedded runtime avoids CDN startup dependencies. Full profile includes source
text, including surrounding/deleted lines; choose the export's content profile
deliberately for the intended audience. The adapter only changes layout CSS and
injects a blocked-storage fallback. It recomputes each changed asset's SHA-256
integrity; editing embedded CSS without updating integrity breaks the export.
The original evidence and runtime JavaScript remain intact.

Before startup, Bygone can throw a localStorage SecurityError in T3's opaque-origin
sandbox. Its generic "Check internet access ... embedded export works without
internet" message does not establish a CDN problem. Inspect errors. The adapter
adds Map-backed local/session storage only if storage access throws.

Wait for `window.__BYGONE_EXPORT_READY__ === true`. Navigate through at least one
actual evidence step; expect the pinned before/after source. Exercise Files if
that is part of the requested tour. The tour's sidebar leaves less editor width
than raw compare and may trigger adaptive single-panel layout; do not claim a
two-panel guarantee from a tour screenshot. Preview then render the final file.
Give the exact local command too:
`bygone -C /absolute/repo present HEAD_SHA --base BASE_SHA --tour /absolute/change.bygone.yaml`.
Substitute the exact range from the validated tour.
