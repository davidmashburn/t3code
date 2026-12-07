# Actual ipywidgets

Export widget state and a browser widget manager; no Jupyter server is required
for frontend-only models and links. Use the standard non-RequireJS embedder in
T3's sandbox. The earlier RequireJS export failed in a srcdoc-based test.

```python
import ipywidgets as w
from ipywidgets.embed import embed_minimal_html, dependency_state

slider = w.IntSlider(value=35, min=0, max=100, description="Input:")
bar = w.IntProgress(value=35, min=0, max=100, description="Linked:")
link = w.jslink((slider, "value"), (bar, "value"))
view = w.VBox([slider, bar])
embed_minimal_html("widgets.html", views=[view],
                   state=dependency_state([view]), requirejs=False,
                   title="Linked widgets")
```

The exported manager normally loads from a CDN. Inspect the generated script
URL, pin or bundle its compatible runtime if offline reproducibility is needed,
and retain all dependent models in the state. Custom widgets require compatible
browser modules and may need their own bundling; do not assume arbitrary notebook
widgets export successfully.

Adapt the HTML with transparent html/body, fluid width and theme text. Preview,
then actually move the slider and verify the progress bar's value changes.
`jslink` is frontend-only. Python `.observe`, `.on_click`, `interactive`, and Python
links require a kernel and do not become live merely by exporting state. Label
the distinction; do not replace a real ipywidgets request with a lookalike slider.
