# Plain HTML

Use HTML/CSS/JavaScript directly for a small interactive explanation, calculator,
table, diagram, or simulation when no named runtime is required. Keep state inside
the frame and bind actual input events. Do not imply browser JavaScript executes
Python or calls the agent.

Start from `assets/minimal.html`, replace its example content, and write outside
tracked source unless this is a product change. Use `var(--foreground)`,
`var(--border)`, `var(--chart-1)`, and `var(--font-sans)` for styling.

Call `html_preview({path: absolutePath, width: 728})`, inspect the result, and use
`html_render({path: absolutePath, height: contentHeight, title: shortTitle})`.
Also preview around 390px when the control layout could change. Respect current
tool limits; a preview is not a substitute for checking a meaningful interaction.

Static documents can contain inline SVG, canvas, base64 images and scripts. Local
image inlining is supported by T3 tools; arbitrary local scripts/styles should be
bundled or inlined rather than relying on the attachment URL to resolve them.
