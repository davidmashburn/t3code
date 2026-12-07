import marimo

__generated_with = "0.23.0"
app = marimo.App(width="compact")

@app.cell
def _():
    import marimo as mo
    return (mo,)

@app.cell
def _(mo):
    amplitude = mo.ui.slider(start=1, stop=6, step=1, value=2, label="Amplitude")
    amplitude
    return (amplitude,)

@app.cell
def _(amplitude, mo):
    import math
    points = " ".join(f"{i * 5},{100 - amplitude.value * 12 * math.sin(i / 8)}" for i in range(101))
    mo.vstack([
        mo.md(f"**Python recomputed this wave with amplitude {amplitude.value}.**"),
        mo.Html(f'<svg viewBox="0 0 500 200" width="100%" style="max-width:600px" role="img" aria-label="Sine wave"><line x1="0" y1="100" x2="500" y2="100" stroke="#98a2b3"/><polyline points="{points}" fill="none" stroke="#6a9fff" stroke-width="3"/></svg>'),
    ])
    return

if __name__ == "__main__":
    app.run()
