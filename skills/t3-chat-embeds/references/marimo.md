# Reactive marimo widgets

Use the real marimo notebook exported to HTML-WASM when browser-side Python
recomputation is wanted. A plain `marimo export html` is a static snapshot.
Copy `assets/marimo_demo.py` for a slider → Python → SVG starter, or export
the user's notebook. In an isolated Python environment install only `marimo` and
the notebook's required packages.

```sh
marimo export html-wasm notebook.py -o raw.html --single-file --mode run
python3 SKILL_DIR/scripts/adapt_export.py marimo raw.html widget.html --height 360
```

Replace `SKILL_DIR` with this skill's absolute directory. Inspect the installed
CLI's `--help` if flags differ. The default above waits for browser Python to
produce the widget. Optional `--execute` runs the notebook locally to include an
initial preview; that preview can accept input before Python is ready and then
reset when live output mounts. Do not use preview appearance as readiness. `--single-file` uses CDN assets and requires
internet; it is not an offline bundle. Offline runtime export is a separate mode
whose assets must remain resolvable after attachment delivery.

The adapter injects memory-only storage before the frontend reads localStorage,
sets bounded/minimum sizing, and adds a frontend-loading message removed when a
the frontend mounts children into `#root`.
This signal proves frontend mounting only: preexecuted widgets can appear before
Python is ready. A changed dependent output is the reactivity check. The adapter
rejects static exports that lack the HTML-WASM markers.
Without the storage shim the opaque-origin iframe can fail before startup.

Pyodide executes Python inside the browser with its own environment, packages,
memory and startup cost. Native extensions, system calls, filesystem assumptions,
secrets and server integrations may not work. Check package compatibility for the
actual notebook. A hosted marimo server is a separate authenticated integration,
not something this export silently supplies.

Wait for the actual widget, move it, and assert a dependent Python output changes.
For the starter without `--execute`: amplitude starts at 2; target
`locator("marimo-slider").getByRole("slider")`, press End, and expect amplitude 6
in the Python-generated text **and** a changed SVG polyline. The host uses shadow
DOM and can have no visible box; do not target a native input or wait for the host
itself to become visible.

For debugging marimo 0.25.2, wait for
`window._marimo_private_PyodideBridge?.initialized?.status === "resolved"`, then
await `window._marimo_private_PyodideBridge.initialized.promise`. `initialized` is
a Deferred object, not a Promise; awaiting it directly does not wait. This private
API is version-specific and worker readiness still does not prove initial cell
execution has finished. A preexecuted snapshot can be replaced after this point;
prefer the no-preview recipe for a reproducible reactivity check.

Record startup timing and network/runtime errors. A tested Chrome run needed
roughly 10 seconds for live Python output, while the preview had appeared in about
2 seconds. These observations depend on CDN/cache/machine state. If dependent
output stays unchanged, retain the failure evidence and report reactivity as
unverified rather than declaring success.
