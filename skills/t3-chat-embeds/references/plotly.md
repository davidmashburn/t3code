# Plotly

Export an actual Plotly figure with its JavaScript inline:

```python
from pathlib import Path
import plotly.graph_objects as go

fig = go.Figure(go.Scatter(x=[0, 1, 2], y=[0, 1, 0], name="Signal"))
fig.update_layout(height=300, margin=dict(l=40, r=12, t=15, b=35),
                  paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)")
plot = fig.to_html(full_html=False, include_plotlyjs=True,
                   default_height="300px",
                   config={"responsive": True, "displaylogo": False})
Path("plot.html").write_text('''<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;background:transparent}</style></head><body>'''
                           + plot + "</body></html>")
```

`include_plotlyjs=True` embeds a large runtime but avoids a Plotly CDN dependency;
`"cdn"` is smaller and requires network access. Use the installed version, not a
guessed CDN version. Pass actual data through the serializer rather than string
interpolation into executable JavaScript. Set plot text, axes and series colors
from the frame's theme variables when adapting to dark/light mode.

Hover, drag zoom, pan, legends and precomputed dropdowns/sliders run in browser
JavaScript. Python callbacks, Dash backends, and notebook `FigureWidget` kernel
communications do not travel with an ordinary HTML export. Build browser-side
logic or use marimo for appropriate Python recomputation.

Before rendering, prove at least one requested interaction changes plot state
(for example axis ranges or trace visibility). Preview at chat width as well.
