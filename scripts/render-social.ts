/** Renders docs/images/social-preview.png, the banner of the README and the GitHub link preview, from docs/images/pane.svg. macOS only: it draws with qlmanage and crops with sips. */

import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const WIDTH = 1280
const HEIGHT = 640
const PANE_X = 610
const PANE_WIDTH = 624
const FONT = '"Instrument Sans","Helvetica Neue",Arial,sans-serif'
const POINTS = ['Todo as interactive kanban-style tickets', 'Real time agent output monitoring', 'Global token burn tracking']

const images = resolve(dirname(fileURLToPath(import.meta.url)), '../docs/images')
const pane = readFileSync(join(images, 'pane.svg'), 'utf8')
const size = /^<svg [^>]*?width="(\d+)" height="(\d+)"/.exec(pane)
if (size === null) {
  throw new Error('render-social: pane.svg does not open with a width and a height.')
}
const paneHeight = Math.round((Number(size[2]) * PANE_WIDTH) / Number(size[1]))
const placed = pane.replace(/^<svg ([^>]*?)width="\d+" height="\d+"/, `<svg $1x="${PANE_X}" y="-14" width="${PANE_WIDTH}" height="${paneHeight}"`)

const points = POINTS.map((point, i) => {
  const y = 350 + i * 50

  return `<circle cx="96" cy="${y}" r="5" fill="#8B5CF6"/><text x="118" y="${y + 9}" font-size="26" fill="#D4D4DC">${point}</text>`
}).join('\n')

// qlmanage draws a square and sips crops around its center, so the banner is the middle band of a square image.
const banner = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${WIDTH}" viewBox="0 ${-(WIDTH - HEIGHT) / 2} ${WIDTH} ${WIDTH}">
<rect y="${-(WIDTH - HEIGHT) / 2}" width="${WIDTH}" height="${WIDTH}" fill="#0B0B14"/>
<g font-family='${FONT}'>
<text x="88" y="170" font-size="72" font-weight="700" fill="#FFFFFF" letter-spacing="-1.5">Claudeopticon</text>
<text x="90" y="236" font-size="33" font-weight="600" fill="#A78BFA">A ticket system</text>
<text x="90" y="276" font-size="33" font-weight="600" fill="#A78BFA">for Claude Code</text>
${points}
</g>
${placed}
</svg>`

const work = mkdtempSync(join(tmpdir(), 'social-'))
try {
  const svg = join(work, 'banner.svg')
  writeFileSync(svg, banner)
  execFileSync('qlmanage', ['-t', '-s', String(WIDTH), '-o', work, svg], { stdio: 'ignore' })
  execFileSync('sips', ['-c', String(HEIGHT), String(WIDTH), `${svg}.png`, '--out', join(images, 'social-preview.png')], { stdio: 'ignore' })
} finally {
  rmSync(work, { recursive: true, force: true })
}
console.log('render-social: wrote docs/images/social-preview.png')
