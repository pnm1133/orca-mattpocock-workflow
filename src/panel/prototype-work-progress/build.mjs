// PROTOTYPE, throwaway. Builds one self-contained HTML file: node build.mjs <out.html>
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { build } from 'esbuild'

const here = import.meta.dirname
const out = resolve(process.argv[2] ?? resolve(here, 'work-progress.html'))
const bundle = await build({
  entryPoints: [resolve(here, 'main.tsx')],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'warning',
})
const theme = await readFile(resolve(here, '../theme.css'), 'utf8')
const script = bundle.outputFiles[0].text.replaceAll('</script', '<\\/script')
const css = `
body { background: var(--orca-background); }
.page { display: flex; gap: 20px; height: 100vh; box-sizing: border-box; padding: 16px 16px 64px; justify-content: center; }
aside { width: 260px; overflow: auto; }
aside h1 { font-size: 13px; color: var(--mwf-warn); margin: 0 0 8px; }
aside h2 { font-size: 13px; margin: 18px 0 6px; }
aside label { display: block; margin: 4px 0; }
.said { margin-top: 18px; color: var(--mwf-accent); min-height: 32px; }
main { width: 380px; display: flex; flex-direction: column; min-height: 0; border: 1px solid var(--mwf-border-strong); border-radius: 8px; padding: 8px; background: var(--orca-background); }
.scroll { overflow: auto; }
.stack [data-testid="ticket-list"] { flex: none !important; overflow: visible !important; }
.group { font-size: 11px; text-transform: uppercase; color: var(--mwf-text-secondary); margin: 12px 0 4px; }
.group.you { color: var(--mwf-warn); }
.line { display: flex; gap: 8px; align-items: center; padding: 6px 4px; border-bottom: 1px solid var(--mwf-border); }
.grow { flex: 1; min-width: 0; }
.title { line-height: 1.35; }
.todo { font-size: 11px; color: var(--mwf-text-secondary); }
.act { font: inherit; font-size: 11px; color: var(--mwf-accent); background: transparent; border: 1px solid var(--mwf-border-strong); border-radius: 5px; padding: 2px 7px; cursor: pointer; }
.card { border: 1px solid var(--mwf-border); border-radius: 7px; padding: 8px; margin-bottom: 7px; }
.pipe { display: flex; gap: 3px; margin: 7px 0; }
.pipe span { flex: 1; font-size: 10px; text-align: center; padding: 2px 0; border-top: 3px solid var(--mwf-border); color: var(--mwf-text-tertiary); }
.pipe .past { border-color: var(--mwf-success); }
.pipe .now { border-color: var(--mwf-accent); color: var(--mwf-text); font-weight: 700; }
.pipe .now.stuck { border-color: var(--mwf-warn); }
.foot { display: flex; gap: 8px; align-items: center; }
.ball { font-size: 11px; padding: 1px 6px; border-radius: 4px; background: var(--mwf-track); white-space: nowrap; }
.ball.you { color: var(--mwf-warn); font-weight: 700; }
nav { position: fixed; bottom: 14px; left: 50%; transform: translateX(-50%); display: flex; gap: 12px; align-items: center; padding: 6px 12px; border-radius: 99px; background: #ffd33d; color: #111; box-shadow: 0 4px 16px rgba(0,0,0,.4); white-space: nowrap; }
nav button { border: 0; background: transparent; color: #111; font-size: 16px; cursor: pointer; }
`
await writeFile(
  out,
  `<!doctype html><html class="dark"><head><meta charset="utf-8"><title>PROTOTYPE #42</title>
<style>:root{--orca-foreground:#e6e6e6;--orca-muted-foreground:#a0a0a0;--orca-background:#171717;--orca-card:#222;--orca-border:rgba(255,255,255,.14);--orca-primary:#6cb0ff}
${theme}${css}</style></head><body><div id="root"></div><script>${script}</script></body></html>`,
)
console.log(out)
