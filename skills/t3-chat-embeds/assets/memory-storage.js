for (const name of ["localStorage", "sessionStorage"]) {
  let blocked = false;
  try {
    window[name].getItem("__t3_embed_probe__");
  } catch {
    blocked = true;
  }
  if (blocked || window.__T3_EMBED_FORCE_MEMORY_STORAGE__) {
    const data = new Map();
    Object.defineProperty(window, name, {
      configurable: true,
      value: {
        getItem: (key) => data.get(String(key)) ?? null,
        setItem: (key, value) => data.set(String(key), String(value)),
        removeItem: (key) => data.delete(String(key)),
        clear: () => data.clear(),
        key: (i) => [...data.keys()][i] ?? null,
        get length() {
          return data.size;
        },
      },
    });
  }
}
