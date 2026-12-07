import { describe, expect, it } from 'vitest'
import { getTopic, loadTrackTopics, tracks } from '../content/content.ts'
import {
  layoutModule,
  type MapBox,
  type MapSizes,
  type ModuleInput,
  type ModuleLayout,
  sizesFor,
} from './mapLayout.ts'

const SIZES: MapSizes = sizesFor(720)

/** A module from a table of "topic: what it rests on". */
function moduleOf(
  links: Record<string, string[]>,
  checkpoint?: string,
): ModuleInput {
  return {
    topics: Object.keys(links).filter((id) => id !== checkpoint),
    checkpoint,
    prerequisitesOf: (id) => links[id] ?? [],
  }
}

function boxOf(layout: ModuleLayout, id: string): MapBox {
  const box = [...layout.boxes, layout.checkpoint].find(
    (each) => each?.id === id,
  )
  if (!box) throw new Error(`No box for ${id}`)
  return box
}

function lines(layout: ModuleLayout): string[] {
  return layout.edges.map((edge) => `${edge.from}>${edge.to}`).sort()
}

/** Fails if two boxes overlap, a box leaves the picture, or a line crosses a box. */
function expectTidy(layout: ModuleLayout) {
  const boxes = [
    ...layout.boxes,
    ...(layout.checkpoint ? [layout.checkpoint] : []),
  ]
  for (const box of boxes) {
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(layout.width)
    expect(box.y + box.height).toBeLessThanOrEqual(layout.height)
  }
  for (const [index, a] of boxes.entries()) {
    for (const b of boxes.slice(index + 1)) {
      const apart =
        a.x + a.width <= b.x ||
        b.x + b.width <= a.x ||
        a.y + a.height <= b.y ||
        b.y + b.height <= a.y
      if (!apart) throw new Error(`${a.id} and ${b.id} overlap`)
    }
  }
  for (const edge of layout.edges) {
    for (const [index, start] of edge.points.slice(0, -1).entries()) {
      const end = edge.points[index + 1]
      // Each piece of a line is level, upright, or one curve across a gap,
      // so the rectangle round it holds all of it.
      const left = Math.min(start.x, end.x)
      const right = Math.max(start.x, end.x)
      const top = Math.min(start.y, end.y)
      const bottom = Math.max(start.y, end.y)
      for (const box of boxes) {
        const clear =
          right <= box.x ||
          left >= box.x + box.width ||
          bottom <= box.y ||
          top >= box.y + box.height
        if (!clear) {
          throw new Error(
            `The line ${edge.from} to ${edge.to} crosses ${box.id}`,
          )
        }
      }
    }
  }
}

describe('the layers', () => {
  it('puts a topic below everything it rests on', () => {
    const layout = layoutModule(
      moduleOf({ a: [], b: ['a'], c: ['a'], d: ['b', 'c'], e: [] }),
      SIZES,
    )
    expect(boxOf(layout, 'a').row).toBe(0)
    expect(boxOf(layout, 'e').row).toBe(0)
    expect(boxOf(layout, 'b').row).toBe(1)
    expect(boxOf(layout, 'c').row).toBe(1)
    expect(boxOf(layout, 'd').row).toBe(2)
    expectTidy(layout)
  })

  it('goes by the longest way down, whatever order the topics come in', () => {
    // d rests on a directly and by way of b and c: it's three rows down.
    const layout = layoutModule(
      moduleOf({ d: ['a', 'c'], c: ['b'], b: ['a'], a: [] }),
      SIZES,
    )
    expect(['a', 'b', 'c', 'd'].map((id) => boxOf(layout, id).row)).toEqual([
      0, 1, 2, 3,
    ])
  })

  it('reads row by row, keeping the order of the track between equals', () => {
    const layout = layoutModule(
      moduleOf({ a: [], b: [], c: ['a'], d: ['b'], e: ['a'] }),
      SIZES,
    )
    expect(layout.boxes.map((box) => box.id)).toEqual(['a', 'b', 'c', 'e', 'd'])
  })

  it('gives the same picture every time', () => {
    const module = moduleOf({ a: [], b: ['a'], c: ['a'], d: ['b', 'c'] }, 'd')
    expect(layoutModule(module, SIZES)).toEqual(layoutModule(module, SIZES))
  })

  it('keeps a chain in one column, under what it rests on', () => {
    const layout = layoutModule(
      moduleOf({ a: [], b: [], c: ['b'], d: ['c'] }),
      SIZES,
    )
    expect(boxOf(layout, 'c').column).toBe(boxOf(layout, 'b').column)
    expect(boxOf(layout, 'd').column).toBe(boxOf(layout, 'b').column)
  })

  it('wraps a layer that is wider than the picture onto more rows', () => {
    const flat = Object.fromEntries(
      Array.from({ length: 7 }, (_, index) => [`t${index}`, []]),
    )
    const layout = layoutModule(moduleOf({ ...flat, end: ['t0'] }), {
      ...SIZES,
      columns: 3,
    })
    expect(
      layout.boxes.filter((box) => box.id !== 'end').map((box) => box.row),
    ).toEqual([0, 0, 0, 1, 1, 1, 2])
    // Still below all of the layer it rests on.
    expect(boxOf(layout, 'end').row).toBe(3)
    expect(layout.width).toBeLessThanOrEqual(
      2 * SIZES.padding + 3 * SIZES.nodeWidth + 2 * SIZES.gapX,
    )
    expectTidy(layout)
  })
})

describe('the lines', () => {
  it('leaves out a line that another path already shows', () => {
    // c rests on a and on b, and b rests on a: a to c says nothing new.
    const layout = layoutModule(
      moduleOf({ a: [], b: ['a'], c: ['a', 'b'] }),
      SIZES,
    )
    expect(lines(layout)).toEqual(['a>b', 'b>c'])
    expect(layout.restsOn.get('c')).toEqual(['b'])
    expect(layout.leadsTo.get('a')).toEqual(['b'])
  })

  it('runs from the foot of one box to the top of the other', () => {
    const layout = layoutModule(moduleOf({ a: [], b: ['a'] }), SIZES)
    const [edge] = layout.edges
    const a = boxOf(layout, 'a')
    const b = boxOf(layout, 'b')
    expect(edge.points[0]).toEqual({ x: a.x + a.width / 2, y: a.y + a.height })
    expect(edge.points.at(-1)).toEqual({ x: b.x + b.width / 2, y: b.y })
  })

  it('takes a long line round the boxes in between, never behind them', () => {
    // a to d passes b's row and c's row; x keeps d out of a's column.
    const layout = layoutModule(
      moduleOf({ a: [], x: [], b: ['a'], c: ['b'], d: ['a', 'x', 'c'] }),
      SIZES,
    )
    expect(lines(layout)).toContain('x>d')
    const long = layout.edges.find((edge) => edge.from === 'x')!
    expect(long.points.length).toBeGreaterThan(2)
    expectTidy(layout)
  })

  it('names what a topic rests on outside the module, and draws no line for it', () => {
    const layout = layoutModule(
      moduleOf({ a: ['earlier.checkpoint'], b: ['a', 'other.topic'] }),
      SIZES,
    )
    expect(layout.outside.get('a')).toEqual(['earlier.checkpoint'])
    expect(layout.outside.get('b')).toEqual(['other.topic'])
    expect(lines(layout)).toEqual(['a>b'])
  })

  it('survives a circle in the prerequisites', () => {
    const layout = layoutModule(
      moduleOf({ a: ['c'], b: ['a'], c: ['b'], d: ['d'] }),
      SIZES,
    )
    expect(layout.boxes).toHaveLength(4)
    expectTidy(layout)
  })
})

describe('the checkpoint', () => {
  it('is a bar across the foot, under every topic', () => {
    const layout = layoutModule(
      moduleOf({ a: [], b: ['a'], c: ['a'], end: ['a', 'b', 'c'] }, 'end'),
      SIZES,
    )
    const bar = layout.checkpoint!
    expect(bar.id).toBe('end')
    expect(layout.boxes.map((box) => box.id)).not.toContain('end')
    for (const box of layout.boxes) {
      expect(bar.y).toBeGreaterThan(box.y + box.height)
    }
    expect(bar.width).toBe(layout.width - 2 * SIZES.padding)
    // Lines only from the topics nothing else carries down to it.
    expect(lines(layout)).toEqual(['a>b', 'a>c', 'b>end', 'c>end'])
    expect(layout.checkpointRestsOnAll).toBe(true)
    expectTidy(layout)
  })

  it('says when a topic is not under it', () => {
    const layout = layoutModule(
      moduleOf({ a: [], b: [], end: ['a'] }, 'end'),
      SIZES,
    )
    expect(layout.checkpointRestsOnAll).toBe(false)
  })

  it('takes lines from rows higher up down the gutters', () => {
    const flat = Object.fromEntries(
      Array.from({ length: 9 }, (_, index) => [`t${index}`, []]),
    )
    const layout = layoutModule(
      moduleOf({ ...flat, end: Object.keys(flat) }, 'end'),
      SIZES,
    )
    expect(layout.edges).toHaveLength(9)
    expectTidy(layout)
  })

  it('stands alone in a module with no topics', () => {
    const layout = layoutModule(moduleOf({ end: [] }, 'end'), SIZES)
    expect(layout.boxes).toEqual([])
    expect(layout.checkpoint?.y).toBe(SIZES.padding)
    expectTidy(layout)
  })
})

describe('the sizes for a screen', () => {
  it('gives a phone two columns that fit, and a laptop up to five', () => {
    // A 390-pixel phone leaves the map 358 pixels (the page's padding).
    const phone = sizesFor(358)
    expect(phone.columns).toBe(2)
    expect(
      2 * phone.padding + 2 * phone.nodeWidth + phone.gapX,
    ).toBeLessThanOrEqual(358)
    // A smaller phone still gets two, narrower.
    const small = sizesFor(328)
    expect(small.columns).toBe(2)
    expect(
      2 * small.padding + 2 * small.nodeWidth + small.gapX,
    ).toBeLessThanOrEqual(328)
    expect(sizesFor(992).columns).toBe(5)
    expect(sizesFor(5000).columns).toBe(5)
    expect(sizesFor(200).columns).toBe(1)
  })
})

describe('the real tracks', () => {
  it('lays out every module of every track tidily, at phone and laptop widths', async () => {
    await Promise.all(tracks().map((track) => loadTrackTopics(track.id)))
    const started = performance.now()
    let topics = 0
    for (const width of [358, 992]) {
      const sizes = sizesFor(width)
      for (const track of tracks()) {
        for (const module of track.modules) {
          const layout = layoutModule(
            {
              topics: module.topics,
              checkpoint: module.checkpoint,
              prerequisitesOf: (id) => getTopic(id)?.prerequisites ?? [],
            },
            sizes,
          )
          expect(layout.boxes).toHaveLength(module.topics.length)
          expect(layout.width).toBeLessThanOrEqual(width)
          // Everything a topic rests on in its module is above it.
          for (const box of layout.boxes) {
            for (const id of getTopic(box.id)?.prerequisites ?? []) {
              const under = layout.boxes.find((each) => each.id === id)
              if (under) expect(under.row).toBeLessThan(box.row)
            }
          }
          expectTidy(layout)
          topics += layout.boxes.length + 1
        }
      }
    }
    // The cloud track alone has more than 300 topics.
    expect(topics).toBeGreaterThan(2 * 400)
    // Generous: the layouts themselves take a few milliseconds. This fails
    // only if the layout stops being quick enough to draw without a pause.
    expect(performance.now() - started).toBeLessThan(2000)
  }, 30_000)

  it('lays out one module of 400 topics without freezing', () => {
    const links: Record<string, string[]> = {}
    for (let index = 0; index < 400; index++) {
      // A mix of chains and fans: each rests on up to three earlier topics.
      links[`t${index}`] = [1, 7, 31]
        .map((step) => index - step)
        .filter((under) => under >= 0 && index % 5 !== 0)
        .map((under) => `t${under}`)
    }
    const started = performance.now()
    const layout = layoutModule(moduleOf(links), SIZES)
    expect(performance.now() - started).toBeLessThan(1000)
    expect(layout.boxes).toHaveLength(400)
  })
})
