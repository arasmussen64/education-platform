// Where each topic of a module goes in the map's picture, and where the
// lines between them run. Plain arithmetic, no React and no library: a
// module has at most a few dozen topics, and a small layout written here can
// be read, tested and trusted.
//
// The method is a "layered" layout:
//
// 1. A topic with nothing under it (in this module) is in layer 0. Any other
//    topic is one layer below the lowest thing it rests on. So everything a
//    topic rests on is always above it, and reading down the picture is an
//    order the module can be learned in.
// 2. Each layer becomes a row of boxes on a grid. A layer with more topics
//    than there are columns wraps onto further rows.
// 3. A line is drawn only for a link no other path already shows. If C rests
//    on A and on B, and B rests on A, the line A to C says nothing new, so
//    it is left out (a "transitive reduction").
// 4. A line between two neighbouring rows runs straight through the gap
//    between them. A longer one goes round: along a gap, down a gutter
//    between two columns, and along the gap above where it ends. That way no
//    line ever passes behind a box, where it would look like two lines that
//    aren't there.
// 5. The module's checkpoint is a bar across the foot of the picture.

export type MapSizes = {
  /** The most boxes in a row. */
  columns: number
  nodeWidth: number
  nodeHeight: number
  /** The gutter between two columns; long lines run down it. */
  gapX: number
  /** The gap between two rows; every line starts and ends in one. */
  gapY: number
  /** Room round the whole picture, for the outermost gutters. */
  padding: number
  /** The height of the checkpoint's bar. */
  barHeight: number
}

export type Point = { x: number; y: number }

/** A topic's box. `row` and `column` count from 0. */
export type MapBox = {
  id: string
  x: number
  y: number
  width: number
  height: number
  row: number
  column: number
}

/**
 * A line from a topic down to one that rests on it. Two points are a line
 * across one gap (drawn as a curve); more are the corners of a route round
 * the boxes in between.
 */
export type MapEdge = { from: string; to: string; points: Point[] }

export type ModuleLayout = {
  /** The topics' boxes, row by row and left to right: the reading order. */
  boxes: MapBox[]
  /** The checkpoint's bar, if the module was given one. */
  checkpoint: MapBox | null
  edges: MapEdge[]
  /** For each topic, what a line runs to it from. Every id has an entry. */
  restsOn: Map<string, string[]>
  /** For each topic, what a line runs from it to. Every id has an entry. */
  leadsTo: Map<string, string[]>
  /** For each topic, its prerequisites that aren't in this module. */
  outside: Map<string, string[]>
  /** Whether the checkpoint rests, directly or not, on every topic above. */
  checkpointRestsOnAll: boolean
  width: number
  height: number
}

export type ModuleInput = {
  /** The module's topics, in the track's order, without its checkpoint. */
  topics: string[]
  checkpoint?: string
  prerequisitesOf: (id: string) => string[]
}

/** The sizes for a picture that has `width` pixels to fit in. */
export function sizesFor(width: number): MapSizes {
  const base = {
    nodeHeight: 84,
    gapX: 16,
    gapY: 32,
    padding: 12,
    barHeight: 60,
  }
  const room = width - 2 * base.padding
  const fit = Math.floor((room + base.gapX) / (160 + base.gapX))
  if (fit >= 2) return { ...base, columns: Math.min(5, fit), nodeWidth: 160 }
  // A phone. Two narrower columns still show what rests on what; one column
  // would only be the list again.
  const half = Math.floor((room - base.gapX) / 2)
  if (half >= 132) return { ...base, columns: 2, nodeWidth: half }
  return { ...base, columns: 1, nodeWidth: Math.max(132, Math.min(room, 240)) }
}

export function layoutModule(
  input: ModuleInput,
  sizes: MapSizes,
): ModuleLayout {
  const topics = [...new Set(input.topics)]
  const position = new Map(topics.map((id, index) => [id, index]))
  const columns = Math.max(1, Math.floor(sizes.columns))

  // What each topic rests on inside the module, and outside it.
  const inside = new Map<string, string[]>()
  const outside = new Map<string, string[]>()
  for (const id of [
    ...topics,
    ...(input.checkpoint ? [input.checkpoint] : []),
  ]) {
    const all = [...new Set(input.prerequisitesOf(id))].filter(
      (each) => each !== id,
    )
    inside.set(
      id,
      all.filter((each) => position.has(each)),
    )
    outside.set(
      id,
      all.filter((each) => !position.has(each) && each !== input.checkpoint),
    )
  }

  // Everything below a topic, all the way down. Content is checked to have
  // no circles, but a layout must never hang: a topic met again while it is
  // still being worked out is passed over.
  const below = new Map<string, Set<string>>()
  const working = new Set<string>()
  const everythingBelow = (id: string): Set<string> => {
    const known = below.get(id)
    if (known) return known
    const found = new Set<string>()
    if (working.has(id)) return found
    working.add(id)
    for (const each of inside.get(id) ?? []) {
      found.add(each)
      for (const deeper of everythingBelow(each)) found.add(deeper)
    }
    working.delete(id)
    found.delete(id)
    below.set(id, found)
    return found
  }

  // Step 3: the links worth a line.
  const restsOn = new Map<string, string[]>()
  for (const [id, direct] of inside) {
    restsOn.set(
      id,
      direct.filter(
        (each) =>
          !everythingBelow(each).has(id) &&
          !direct.some(
            (other) => other !== each && everythingBelow(other).has(each),
          ),
      ),
    )
  }

  // Step 1: layers. The deepest chain under a topic is as long as the most
  // topics below any one thing it rests on, plus one.
  const layerOf = new Map<string, number>()
  const layer = (id: string): number => {
    const known = layerOf.get(id)
    if (known !== undefined) return known
    // Set first, so a circle ends here.
    layerOf.set(id, 0)
    const value = Math.max(
      0,
      ...(restsOn.get(id) ?? []).map((each) => layer(each) + 1),
    )
    layerOf.set(id, value)
    return value
  }
  const layers: string[][] = []
  for (const id of topics) (layers[layer(id)] ??= []).push(id)

  // Step 2: rows on a grid.
  const boxes = new Map<string, MapBox>()
  const ordered: MapBox[] = []
  let row = 0
  for (const members of layers) {
    if (!members) continue
    // A topic goes under what it rests on where it can: sort by the average
    // column of those, and keep the track's order between equals.
    const wanted = new Map(
      members.map((id) => {
        const above = (restsOn.get(id) ?? []).map((each) => boxes.get(each)!)
        const average =
          above.length === 0
            ? null
            : above.reduce((sum, box) => sum + box.column, 0) / above.length
        return [id, average]
      }),
    )
    const sorted = [...members].sort(
      (a, b) =>
        (wanted.get(a) ?? Infinity) - (wanted.get(b) ?? Infinity) ||
        position.get(a)! - position.get(b)!,
    )
    for (let start = 0; start < sorted.length; start += columns) {
      const chunk = sorted.slice(start, start + columns)
      let nextFree = 0
      chunk.forEach((id, index) => {
        // The wanted column, unless it's taken or would leave too little
        // room for the rest of the row.
        const lastPossible = columns - (chunk.length - index)
        const column = Math.min(
          lastPossible,
          Math.max(nextFree, Math.round(wanted.get(id) ?? nextFree)),
        )
        nextFree = column + 1
        const box: MapBox = {
          id,
          row,
          column,
          x: sizes.padding + column * (sizes.nodeWidth + sizes.gapX),
          y: sizes.padding + row * (sizes.nodeHeight + sizes.gapY),
          width: sizes.nodeWidth,
          height: sizes.nodeHeight,
        }
        boxes.set(id, box)
        ordered.push(box)
      })
      row += 1
    }
  }
  const rows = row
  const usedColumns = Math.max(1, ...ordered.map((box) => box.column + 1))
  const inner = usedColumns * sizes.nodeWidth + (usedColumns - 1) * sizes.gapX
  const width = inner + 2 * sizes.padding

  // Step 5: the checkpoint's bar.
  const rowsHeight =
    rows === 0 ? 0 : rows * sizes.nodeHeight + (rows - 1) * sizes.gapY
  let checkpoint: MapBox | null = null
  if (input.checkpoint) {
    checkpoint = {
      id: input.checkpoint,
      row: rows,
      column: 0,
      x: sizes.padding,
      y: sizes.padding + (rows === 0 ? 0 : rowsHeight + sizes.gapY),
      width: inner,
      height: sizes.barHeight,
    }
  }
  const height =
    (checkpoint
      ? checkpoint.y + checkpoint.height
      : sizes.padding + rowsHeight) + sizes.padding

  // Step 4: the lines.
  /** The middle of the gutter on the left of column `index`. */
  const gutter = (index: number) =>
    sizes.padding + index * (sizes.nodeWidth + sizes.gapX) - sizes.gapX / 2
  const edges: MapEdge[] = []
  const draw = (to: MapBox, isBar: boolean) => {
    const from = (restsOn.get(to.id) ?? [])
      .map((id) => boxes.get(id)!)
      .sort((a, b) => a.row - b.row || a.column - b.column)
    for (const source of from) {
      const start = {
        x: source.x + source.width / 2,
        y: source.y + source.height,
      }
      // The bar is as wide as the picture, so a line can meet it anywhere.
      const endX = isBar ? start.x : to.x + to.width / 2
      if (to.row === source.row + 1) {
        edges.push({
          from: source.id,
          to: to.id,
          points: [start, { x: endX, y: to.y }],
        })
        continue
      }
      // Where it leaves along one gap and arrives along another. The two
      // are at different heights in a gap, so a line leaving a row and one
      // arriving at the next don't lie on top of each other.
      const turn = start.y + sizes.gapY * 0.3
      const arrive = to.y - sizes.gapY * 0.45
      const lane = gutter(
        isBar || source.column < to.column ? source.column + 1 : source.column,
      )
      edges.push({
        from: source.id,
        to: to.id,
        points: isBar
          ? [
              start,
              { x: start.x, y: turn },
              { x: lane, y: turn },
              { x: lane, y: to.y },
            ]
          : [
              start,
              { x: start.x, y: turn },
              { x: lane, y: turn },
              { x: lane, y: arrive },
              { x: endX, y: arrive },
              { x: endX, y: to.y },
            ],
      })
    }
  }
  for (const box of ordered) draw(box, false)
  if (checkpoint) draw(checkpoint, true)

  const leadsTo = new Map<string, string[]>(
    [...restsOn.keys()].map((id) => [id, []]),
  )
  for (const edge of edges) leadsTo.get(edge.from)!.push(edge.to)

  const underCheckpoint = input.checkpoint
    ? everythingBelow(input.checkpoint)
    : new Set<string>()
  return {
    boxes: ordered,
    checkpoint,
    edges,
    restsOn,
    leadsTo,
    outside,
    checkpointRestsOnAll: topics.every((id) => underCheckpoint.has(id)),
    width,
    height,
  }
}
