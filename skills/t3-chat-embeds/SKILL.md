---
name: t3-chat-embeds
description: "Show working HTML, Plotly, Jupyter plots or widgets, marimo widgets, and Bygone diffs or tours inline in T3 Code chat. Use for creating or troubleshooting these embeds; not for building or publishing a website."
---

# T3 Chat Embeds

Inline display requires the fork’s [integration branch](https://github.com/davidmashburn/t3code/tree/david/upstream-plus-features) or a build exposing both `html_preview` and `html_render`. If unavailable, deliver the standalone HTML and describe the interactions verified.

Choose the requested runtime, produce an HTML artifact, verify meaningful behavior,
then show it in chat. Preserve real library widgets when requested; label simulations.
Do not load every reference or install every dependency.

| Requested result                                    | Load only                                         |
| --------------------------------------------------- | ------------------------------------------------- |
| Plain HTML/CSS/JavaScript tool or diagram           | [html.md](references/html.md)                     |
| Static Jupyter/Matplotlib output                    | [jupyter-plots.md](references/jupyter-plots.md)   |
| Plotly hover, zoom, legends, or JavaScript controls | [plotly.md](references/plotly.md)                 |
| Actual ipywidgets export                            | [ipywidgets.md](references/ipywidgets.md)         |
| Reactive Python in marimo                           | [marimo.md](references/marimo.md)                 |
| Raw Bygone before/after compare                     | [bygone-compare.md](references/bygone-compare.md) |
| Guided Bygone tour                                  | [bygone-tour.md](references/bygone-tour.md)       |

Read [sandbox.md](references/sandbox.md) only for runtime/storage/network failures
or sandbox interaction verification. Execute helpers by path; read their implementation
only when adapting or debugging them. Asset files are copyable starters, not context
to preload. No dependency on the original conversation or its example directory.

## Shared operating contract

- Discover T3's `html_preview` and `html_render` tools. Use absolute HTML paths.
  Preview before publishing with `html_render`; a saved file or screenshot alone
  does not display a widget in chat. Do not start a server for an embed.
- HTML executes in a sandboxed document. JavaScript can run, but it has no implicit
  access to the parent app, agent tools, filesystem, notebook kernel, or credentials.
  Treat browser storage and authenticated requests as unavailable unless verified.
- Keep html/body transparent, no outer title/card/padding, theme CSS variables, fluid
  width. Use fixed pixel chart/editor heights; no viewport-height units or 100% height
  on html/body. Chat is roughly 728px wide on desktop and 360px on phones.
- Prefer self-contained exports when practical. Name any CDN/Pyodide dependencies;
  a single HTML file does not necessarily work offline. Install only the selected
  recipe's dependencies into an isolated environment when needed.
- Verify an interaction that proves the requested capability: output recomputation,
  linked widget update, plot zoom, tour navigation, or two visible compare editors.
  An initial screenshot or loading screen does not prove startup or reactivity.
- After preview passes, render the artifact and briefly disclose verification limits.
  Do not claim native mobile/desktop coverage from headless Chrome alone. Avoid
  repeating what the published visual already shows.
