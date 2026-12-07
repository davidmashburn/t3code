# Minimal real Bygone compare

Use Bygone's actual embedded Monaco renderer, not an imitation diff. Build a
standalone HTML from two text files and the locally installed Bygone runtime:

```sh
node SKILL_DIR/scripts/bygone_compare.cjs \
  --before /absolute/before.py --after /absolute/after.py \
  --output /absolute/compare.html --height 320
```

The helper resolves `bygone` on PATH, or accepts `--bygone-root /path/to/package`.
It reads the installed runtime and template, calculates the real diff model using
Bygone's bundled worker, embeds scripts/workers/styles, supplies a small host, and
opens the raw compare directly. No tour compilation or file picker is needed.
The exported HTML includes both input files in full. Choose files appropriate for the audience. Use `--label price.py` for a common filename. It includes a small Wrap text toggle
that updates both actual Monaco editors; both panes remain read-only.

For a Git range, materialize the selected file at the exact two revisions into
temporary files (`git show REV:path`), then pass those files. Preserve deletions,
renames and absent sides explicitly; do not silently compare current worktree
contents against an unrelated commit.

## Two-panel invariant and version boundary

Tested runtime: Bygone 0.13.8. The renderer's `bygone.visiblePanels=2` setting is
adaptive and collapses to one pane when narrow. The helper supplies exactly two
inputs and fixes density using `3`, which this runtime caps at two while bypassing
the adaptive collapse. This is an internal runtime workaround, not a public
"force two" API. Do not add a third panel or expose that preference in the UI.
The helper rejects untested versions: inspect the new runtime and update the
adapter and tests intentionally rather than assuming the internals stayed stable.

The raw host uses `__BYGONE_HOST__`, `bygone:host-message`, `showDiff` and
`renderComplete`. Monaco must stay in the same document for the Wrap control to
reach it; the surrounding T3 iframe remains sandboxed. Local/session storage are
per-frame memory; settings do not persist across reload. No network is required.

Verify ready, two visible editors at ~728 and ~390px, correct before/after source,
and Wrap changing both editors' options. Only pane headings and the minimal wrap
control should be visible. Use the sandbox probe in `sandbox.md` when needed.
Preview then render. Include the exact local open command in the handoff:
`bygone --diff /absolute/before.py /absolute/after.py`.
