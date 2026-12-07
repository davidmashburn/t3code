# Sandbox failures and interaction proof

T3 chat HTML is a sandboxed iframe without `allow-same-origin`; the attachment also
has a sandbox Content-Security-Policy. Browser storage may throw SecurityError,
even with assets fully embedded. A storage shim supplies transient state; it does
not grant origin access, authentication, filesystem access or persistence.

Use `assets/memory-storage.js` before any runtime script when blocked storage is
the actual failure. It probes both storage APIs and replaces only blocked ones.
Marimo may need forced memory storage in this environment; the adapter does that.
Do not remove the sandbox to make a dependency start.

The reusable probe serves nothing: Playwright routes a synthetic HTTPS URL to the
local artifact and wraps it in an opaque-origin iframe with T3-like CSP.

```sh
node SKILL_DIR/scripts/verify_compare.cjs /absolute/compare.html \
  --require-from /absolute/project/apps/server/package.json \
  --output-dir /absolute/evidence
```

`--require-from` is optional when `playwright-core` resolves normally. The script
uses installed Chrome; it writes screenshots and structured evidence, checks
two-panel resize at 728/390px, toggles wrapping in both Monaco editors, and records
startup/interaction timings in `verification.json`. It is a
verification harness, not a web server or deployment. Load its code only to adapt
the probe for another runtime.

For other embeds, use a similar local harness only where permitted by current
browser instructions, or the user's shared browser when browser work is requested.
Test the final HTML after all changes. A srcdoc fixture can add History API
restrictions not present in the attachment-URL delivery, so prefer a synthetic
HTTPS attachment URL. Do not count incidental srcdoc failures as product defects.

Capture readiness and meaningful state changes, not just screenshots. Marimo and
CDN widget managers can finish after `html_preview` captures a loading state.
Distinguish initial preview, completed startup, successful interaction, and final
publication. Report native clients and offline operation as unverified unless
actually exercised. Keep verbose logs in local artifact files, not model context.
