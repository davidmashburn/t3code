#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { parseArgs } = require("node:util");

function main() {
  const { values: args } = parseArgs({
    options: {
      before: { type: "string" },
      after: { type: "string" },
      output: { type: "string" },
      "bygone-root": { type: "string" },
      height: { type: "string", default: "320" },
      label: { type: "string" },
      help: { type: "boolean" },
    },
  });
  if (args.help) {
    console.log(
      "node bygone_compare.cjs --before FILE --after FILE --output HTML [--bygone-root DIR] [--label NAME] [--height 320]",
    );
    return;
  }
  for (const key of ["before", "after", "output"])
    if (!args[key]) throw new Error("Missing --" + key);
  const height = Number(args.height);
  if (!Number.isInteger(height) || height < 120 || height > 2000)
    throw new Error("Height must be an integer from 120 to 2000");
  for (const input of [args.before, args.after]) {
    if (path.resolve(input) === path.resolve(args.output))
      throw new Error("Output must not overwrite an input");
  }
  let root = args["bygone-root"];
  if (!root) {
    const executable = (process.env.PATH || "")
      .split(path.delimiter)
      .map((p) => path.join(p, "bygone"))
      .find((p) => fs.existsSync(p));
    if (!executable) throw new Error("Bygone not on PATH; install it or pass --bygone-root");
    root = path.dirname(path.dirname(fs.realpathSync(executable)));
  }
  const version = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
  if (version !== "0.13.8")
    throw new Error(
      "Untested Bygone runtime " +
        version +
        "; inspect adapter contracts and update the version guard after verification",
    );
  const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
  const template = read("web/index.html");
  const start = template.indexOf('<div id="container"');
  const end = template.indexOf("<script", start);
  if (start < 0 || end < 0) throw new Error("Bygone template changed: missing compare container");
  const skeleton = template.slice(start, end);
  const runtime = read("media/webview.js");
  for (const marker of [
    "__BYGONE_HOST__",
    "bygone:host-message",
    "renderComplete",
    "bygone.visiblePanels",
  ]) {
    if (!runtime.includes(marker)) throw new Error("Bygone runtime contract missing: " + marker);
  }
  const left = fs.readFileSync(args.before, "utf8");
  const right = fs.readFileSync(args.after, "utf8");
  let receive, model;
  vm.runInNewContext(
    read("media/diff.worker.js"),
    {
      self: {
        addEventListener: (_type, fn) => {
          receive = fn;
        },
        postMessage: (reply) => {
          if (reply.error) throw new Error(reply.error);
          model = reply.model;
        },
      },
      setTimeout,
      process,
    },
    { timeout: 10000 },
  );
  receive({ data: { id: 1, leftContent: left, rightContent: right } });
  if (!model) throw new Error("Diff worker did not produce a model");
  const label = args.label || path.basename(args.after);
  const payload = {
    type: "showDiff",
    file1: "Before · " + label,
    file2: "After · " + label,
    leftContent: left,
    rightContent: right,
    diffModel: model,
    history: null,
    editableSides: { left: false, right: false },
    sourceInfo: { leftPath: label, rightPath: label },
  };
  const encode = (name) => fs.readFileSync(path.join(root, name)).toString("base64");
  const shim = fs.readFileSync(path.join(__dirname, "../assets/memory-storage.js"), "utf8");
  const jsData = JSON.stringify(payload).replace(/</g, "\\u003c");
  const bootstrap = `
const blob=(text,type)=>URL.createObjectURL(new Blob([text],{type}));
const decode=s=>new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)));
localStorage.setItem('bygone.visiblePanels','3');
localStorage.setItem('bygone.wordWrapEnabled','false');
const wrap=document.getElementById('wrap-toggle');
wrap.addEventListener('click',()=>{
  const enabled=wrap.getAttribute('aria-pressed')!=='true';
  for(const editor of window.monaco.editor.getEditors()) editor.updateOptions({wordWrap:enabled?'on':'off'});
  localStorage.setItem('bygone.wordWrapEnabled',String(enabled));
  wrap.setAttribute('aria-pressed',String(enabled));
});
window.__BYGONE_HOST__={environment:'web',linkPreviews:false,
editorWorkerUrl:blob(decode('${encode("media/editor.worker.js")}'),'text/javascript'),
diffWorkerUrl:blob(decode('${encode("media/diff.worker.js")}'),'text/javascript'),
postMessage(message){
 if(message.type==='ready')window.dispatchEvent(new CustomEvent('bygone:host-message',{detail:${jsData}}));
 if(message.type==='renderComplete'){window.__BYGONE_EXPORT_READY__=true;wrap.disabled=false}
}};
const script=document.createElement('script');script.src=blob(decode('${encode("media/webview.js")}'),'text/javascript');document.body.append(script);`;
  // This runtime's fixed density 3 is capped by the two supplied inputs.
  const paneHeight = height - 32;
  const css = read("media/webview.css").replace(
    /([\d.]+)(?:[sld]?vh)\b/g,
    (_, n) => `${(Number(n) * paneHeight) / 100}px`,
  );
  const overrides = `
:root{--vscode-foreground:var(--foreground,#eef1fa);--vscode-editor-background:var(--code-background,#1e1e1e);--vscode-font-family:var(--font-sans,system-ui);--vscode-font-size:12px;--vscode-editor-font-size:12px;--vscode-sideBar-background:var(--code-background,#1e1e1e);--vscode-panel-background:var(--code-background,#1e1e1e);--vscode-panel-border:var(--border,#30333d);--vscode-descriptionForeground:var(--muted-foreground,#b9bdca);--vscode-focusBorder:var(--ring,#a99fff)}
html,body{height:${height}px!important;min-height:0!important;margin:0;padding:0;background:transparent!important;overflow:hidden}
#container{height:${paneHeight}px!important;min-height:0!important;width:100%;padding:0;margin:0;background:transparent}
#header,#history-rail,#show-navigation-sidebar,.strip-view-controls,.visible-panels-control{display:none!important}
#diff-workspace,#diff-container{min-height:0!important;height:${paneHeight}px!important}#diff-container{padding:0!important}
.file-header{font-size:12px!important}.file-header button{display:none!important}
.embed-controls{height:32px;display:flex;align-items:center;justify-content:flex-end}
#wrap-toggle{font:12px var(--font-sans,system-ui);color:var(--foreground,#eef1fa);background:transparent;border:1px solid var(--border,#30333d);border-radius:var(--radius,4px);padding:3px 9px;cursor:pointer}
#wrap-toggle[aria-pressed=true]{background:var(--accent,#30333d)}#wrap-toggle:disabled{opacity:.5}
`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}\n${overrides}</style><script>window.__T3_EMBED_FORCE_MEMORY_STORAGE__=true;${shim}</script></head><body class="web-host"><div class="embed-controls"><button id="wrap-toggle" type="button" aria-pressed="false" disabled>Wrap text</button></div>${skeleton}<script>${bootstrap}</script></body></html>`;
  fs.mkdirSync(path.dirname(path.resolve(args.output)), { recursive: true });
  fs.writeFileSync(args.output, html);
  console.log(
    JSON.stringify({
      output: path.resolve(args.output),
      runtime: version,
      height,
      hasChanges: model.hasChanges,
    }),
  );
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
