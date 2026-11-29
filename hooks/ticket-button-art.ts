/** The drawings of the ticket buttons: the rounded background each button sits on, and the tip label shown above them. */

import { esc } from './card-text'
import type { Card } from './card-types'

/**
 * A ticket button's background, in CSS px: one size for every button, just larger than the largest button. The desktop
 * draws each button's hover highlight around its own glyph (about 24 by 21 for the widest, measured 2026-11-29), and no
 * prop sizes it; a background smaller than a button cuts its glyph (, 21 by 16 did).
 */
export const CHIP_W = 26
export const CHIP_H = 22

/** The background's corner radius, as the button's own hover highlight draws it. */
const CHIP_RX = 5

/** A gray that lets the card show through, so the background reads on light and dark cards. */
const CHIP_FILL = 'rgba(128,128,128,0.16)'

/** The same gray, darker: the background while the pointer is on the button. */
const CHIP_HOVER_FILL = 'rgba(128,128,128,0.34)'

/** The rounded background of one ticket button: the same drawing for every button; `isHover` draws the darker one shown on hover. */
export function chipSvg(isHover = false): Card {
  const alt = isHover ? 'Button, pointed at' : 'Button'
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${CHIP_W}" height="${CHIP_H}" viewBox="0 0 ${CHIP_W} ${CHIP_H}" role="img" aria-label="${alt}">
<rect x="0" y="0" width="${CHIP_W}" height="${CHIP_H}" rx="${CHIP_RX}" fill="${isHover ? CHIP_HOVER_FILL : CHIP_FILL}"/></svg>`

  return { source, width: CHIP_W, height: CHIP_H, alt }
}

/** The tip label's text size and padding, in CSS px. */
const TIP_FONT = 12
const TIP_PAD_X = 8
const TIP_H = 22

/** About how wide a tip's text is drawn: an overestimate, so the label never cuts its text. */
function tipTextWidth(text: string): number {
  return Math.ceil([...text].length * TIP_FONT * 0.6)
}

/**
 * A button's tip, drawn whole above the buttons: white text on a dark rounded label, which reads on light and
 * dark cards alike. The text is `#FFF`, not `#FFFFFF`, which the light theme turns dark.
 */
export function tipSvg(text: string): Card {
  const w = tipTextWidth(text) + TIP_PAD_X * 2
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${TIP_H}" viewBox="0 0 ${w} ${TIP_H}" role="img" aria-label="${esc(text)}">
<style>text{font-family:"Instrument Sans","Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased}</style>
<rect x="0" y="0" width="${w}" height="${TIP_H}" rx="6" fill="rgba(24,26,32,0.92)"/>
<text x="${w / 2}" y="${TIP_H / 2 + 4}" text-anchor="middle" fill="#FFF" font-size="${TIP_FONT}">${esc(text)}</text></svg>`

  return { source, width: w, height: TIP_H, alt: text }
}
