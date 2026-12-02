import { expect, test } from 'claude-code/testing'

import { MAX_SVG_SOURCE } from '../hooks/pane-constants'
import { drawable } from '../hooks/svg-limit'

const card = (length: number) => ({ source: `<svg>${'x'.repeat(length - 11)}</svg>`, width: 300, height: 100, alt: 'a card', isInteractive: true as const })

test('a card within the Svg limit is passed through whole, at and below the limit', () => {
  for (const length of [100, MAX_SVG_SOURCE - 1, MAX_SVG_SOURCE]) {
    const one = card(length)
    expect(one.source.length).toBe(length)
    expect(drawable(one)).toBe(one)
  }
})

test('a card over the Svg limit becomes a small drawn notice with alt text and no more than the limit', () => {
  for (const length of [MAX_SVG_SOURCE + 1, MAX_SVG_SOURCE * 3]) {
    const shown = drawable(card(length))
    expect(shown.source.length).toBeLessThanOrEqual(MAX_SVG_SOURCE)
    expect(shown.source).toContain('too long to draw')
    expect(shown.source).toContain('<text')
    expect(shown.alt.trim().length).toBeGreaterThan(0)
    expect(shown.isInteractive).toBeUndefined()
  }
})
