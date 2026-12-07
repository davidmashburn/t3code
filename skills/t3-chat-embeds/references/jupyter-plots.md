# Static Jupyter and Matplotlib plots

The frame displays exported cell output; it does not open a Jupyter kernel.
For a scientific/static figure, use Matplotlib or the original plotting library,
save a PNG/SVG, and embed the resulting image in HTML. Keep the source data and
scientific choices unchanged. A PNG has no zoom callbacks or Python reactivity.

```python
import base64
from io import BytesIO
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

fig, ax = plt.subplots(figsize=(7, 2.6), layout="constrained")
ax.plot([0, 1, 2], [0, 1, 0])
ax.set(xlabel="Time", ylabel="Amplitude")
buf = BytesIO()
fig.savefig(buf, format="png", dpi=150, transparent=True)
plt.close(fig)
image = base64.b64encode(buf.getvalue()).decode()
html = f'''<!doctype html><html><head><meta charset="utf-8">
<style>html,body{{margin:0;background:transparent}}img{{display:block;width:100%;height:auto}}</style>
</head><body><img alt="Amplitude over time" src="data:image/png;base64,{image}"></body></html>'''
```

Write `html` to an absolute path, preview, then render. Check labels and legibility
in the intended theme and width. Retain the figure file too if the user wants an
exportable artifact. For browser interactivity, choose Plotly; for widgets, choose
ipywidgets or marimo rather than promising reactivity from a static notebook export.
