/**
 * Saves a PNG of any panel screen, drawn by Chrome from `src/` with sample tickets.
 *
 *   node scripts/panel-shot.mjs --click tips,flow-tab-bug-chain --out .orca/shots/bug-chain.png
 *
 * `orca plugin shot` shows the panel exactly as Orca draws it, but it cannot click inside an HTML
 * panel, so it only reaches the first screen. This script reaches the others.
 */
import { execFile } from 'node:child_process'
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs, promisify } from 'node:util'

import { build } from 'esbuild'

const repoRoot = resolve(import.meta.dirname, '..')
const CHROME =
  process.env.CHROME_PATH ??
  (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : 'google-chrome')

/** Close to the tokens that Orca injects; `orca plugin shot` has the exact ones. */
const THEMES = {
  light: '--orca-foreground:#0a0a0a;--orca-background:#fff;--orca-muted-foreground:#737373;--orca-border:#e5e5e5;--orca-muted:#f5f5f5;--orca-accent:#f5f5f5;--orca-card:#fff;--orca-primary:#171717;--orca-primary-foreground:#fafafa',
  dark: '--orca-foreground:#fafafa;--orca-background:#0a0a0a;--orca-muted-foreground:#a1a1a1;--orca-border:#2a2a2a;--orca-muted:#262626;--orca-accent:#262626;--orca-card:#171717;--orca-primary:#e5e5e5;--orca-primary-foreground:#171717',
}

const { values } = parseArgs({
  options: {
    click: { type: 'string', default: '' },
    select: { type: 'string', default: '' },
    out: { type: 'string', default: '.orca/shots/panel.png' },
    theme: { type: 'string', default: 'dark' },
    locale: { type: 'string', default: 'en' },
    width: { type: 'string', default: '400' },
    height: { type: 'string', default: '900' },
  },
})
const theme = THEMES[values.theme]
if (theme === undefined) throw new Error(`--theme is light or dark, not ${values.theme}`)
for (const side of ['width', 'height']) {
  if (!/^[1-9]\d*$/.test(values[side])) throw new Error(`--${side} is a number of pixels, not ${values[side]}`)
}

const out = resolve(values.out)
const work = await mkdtemp(join(tmpdir(), 'panel-shot-'))
try {
  await build({
    absWorkingDir: repoRoot,
    entryPoints: [resolve(repoRoot, 'scripts/panel-shot-page.ts')],
    outfile: join(work, 'page.js'),
    bundle: true,
    format: 'iife',
    jsx: 'automatic',
    logLevel: 'warning',
  })
  await cp(resolve(repoRoot, 'src/panel/theme.css'), join(work, 'theme.css'))
  await writeFile(
    join(work, 'index.html'),
    `<!doctype html><html class="${values.theme}"><meta charset="utf-8">
<style>:root{${theme}} html{background:var(--orca-background)} #root{width:${values.width}px}</style>
<div id="root"></div><script src="page.js"></script></html>`,
  )
  const url = pathToFileURL(join(work, 'index.html'))
  url.search = new URLSearchParams({
    click: values.click,
    select: values.select,
    locale: values.locale,
  }).toString()

  await mkdir(dirname(out), { recursive: true })
  const { stderr } = await promisify(execFile)(
    CHROME,
    [
      '--headless=new',
      `--user-data-dir=${join(work, 'profile')}`,
      '--no-first-run',
      '--hide-scrollbars',
      '--enable-logging=stderr',
      '--force-device-scale-factor=2',
      `--window-size=${values.width},${values.height}`,
      '--virtual-time-budget=20000',
      `--screenshot=${out}`,
      url.href,
    ],
    { timeout: 45_000 },
  )
  // Chrome exits 0 whatever the page did, so the page reports on the console.
  const failed = /panel-shot:failed (.*?)", source:/.exec(stderr)
  if (failed !== null) throw new Error(failed[1])
  if (!stderr.includes('panel-shot:ready')) throw new Error(`the panel did not finish drawing\n${stderr}`)
  console.log(out)
} catch (error) {
  console.error(`panel-shot: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
} finally {
  await rm(work, { recursive: true, force: true, maxRetries: 3 })
}
