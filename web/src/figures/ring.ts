// The sums behind the hash-ring figure, kept apart from the drawing so they
// can be tested as plain arithmetic. "Partitioning": 1,000 sample keys are
// placed on N nodes three ways, and the figure counts how many keys change
// node when one node is added. The hash is fixed, so every learner sees the
// same numbers, and the lesson quotes them.

export const KEYS = 1000
export const VIRTUAL_POINTS = 64

export type Placement = 'mod' | 'ring' | 'vnodes'

/** FNV-1a, 32 bits: a small, fixed hash of a string, as a whole number. */
export function hash(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  // A last mix, so similar names ("kv1#1", "kv1#2") land far apart.
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b) >>> 0
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35) >>> 0
  h ^= h >>> 16
  return h >>> 0
}

/** The sample keys' names: basket:1 to basket:1000. */
export function keyName(i: number): string {
  return `basket:${i + 1}`
}

/** A node's name, kv1 to kv8, as in the lesson's labs. */
export function nodeName(node: number): string {
  return `kv${node + 1}`
}

/** A node's points on the ring: one, or many (virtual nodes). */
export function pointsOf(node: number, perNode: number): number[] {
  if (perNode === 1) return [hash(nodeName(node))]
  return Array.from({ length: perNode }, (_, p) =>
    hash(`${nodeName(node)}#${p + 1}`),
  )
}

/** The ring itself: every point, sorted, with the node that owns it. */
export function ring(
  nodes: number,
  perNode: number,
): { at: number; node: number }[] {
  const points: { at: number; node: number }[] = []
  for (let n = 0; n < nodes; n++) {
    for (const at of pointsOf(n, perNode)) points.push({ at, node: n })
  }
  return points.sort((a, b) => a.at - b.at || a.node - b.node)
}

/** Each key's node (0 to nodes - 1), placed the given way. */
export function place(placement: Placement, nodes: number): number[] {
  const hashes = Array.from({ length: KEYS }, (_, i) => hash(keyName(i)))
  if (placement === 'mod') return hashes.map((h) => h % nodes)
  const points = ring(nodes, placement === 'ring' ? 1 : VIRTUAL_POINTS)
  // A key belongs to the first point clockwise from its own (at or after
  // it), going round past the top back to the first point.
  return hashes.map((h) => {
    for (const p of points) if (p.at >= h) return p.node
    return points[0].node
  })
}

/** How many of the 1,000 keys each node holds. */
export function counts(placement: Placement, nodes: number): number[] {
  const out = new Array<number>(nodes).fill(0)
  for (const n of place(placement, nodes)) out[n]++
  return out
}

/** How many keys sit on a different node with `nodes` than with one fewer. */
export function moved(placement: Placement, nodes: number): number {
  const before = place(placement, nodes - 1)
  const after = place(placement, nodes)
  return after.filter((n, i) => n !== before[i]).length
}
