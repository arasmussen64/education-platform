// The rules behind the packet-path figure, kept apart from the drawing so
// they can be tested: what each kind of box does to a frame and the packet
// inside it. The path, the names and the addresses are the ones in "Layers
// and packets": the laptop `office`, the routers `r1` and `r2`, and `web`.

export type Box = {
  /** The lab's name for the box. */
  name: string
  /** What it is, in a word, under its name in the drawing. */
  role: string
  /**
   * A host sends or receives. A switch passes a frame on as it is. A router
   * takes the frame off, lowers the TTL and builds a new frame.
   */
  kind: 'host' | 'switch' | 'router'
  /**
   * The MAC address a frame carries when this box sends it, and when a frame
   * is sent to it: a router has one network card on each side, each with a
   * MAC address of its own. A switch has none that matters here: no frame is
   * ever addressed to or from it.
   */
  sendsFrom?: string
  receivesAt?: string
}

/** The laptop's and r1's MAC addresses are the ones in the lesson's capture. */
export const PATH: Box[] = [
  {
    name: 'office',
    role: 'laptop',
    kind: 'host',
    sendsFrom: "the laptop's, 9a:27:2d:a1:83:36",
  },
  { name: 'switch', role: 'switch', kind: 'switch' },
  {
    name: 'r1',
    role: 'router',
    kind: 'router',
    receivesAt: "r1's office side, ba:b1:65:d2:b3:ed",
    sendsFrom: "r1's internet side",
  },
  {
    name: 'r2',
    role: 'router',
    kind: 'router',
    receivesAt: "r2's internet side",
    sendsFrom: "r2's web side",
  },
  { name: 'web', role: 'web server', kind: 'host', receivesAt: "web's" },
]

export const SOURCE_IP = '10.0.1.10'
export const DESTINATION_IP = '10.0.2.20'
/** The TTL Linux gives a packet it sends. */
export const FIRST_TTL = 64

export type Stop = {
  /** Which box of the path the packet is at. */
  at: number
  /** The frame as this box sends it on (or, at the end, as it arrived). */
  sourceMac: string
  destinationMac: string
  ttl: number
  /** True where this box built a new frame, so both MAC addresses are new. */
  newFrame: boolean
  /** True where this box lowered the TTL. */
  newTtl: boolean
}

/**
 * The packet's journey, one stop for each box.
 *
 * The first host builds the first frame. A switch changes nothing. A router
 * lowers the TTL by one and builds a new frame, from itself to the next box
 * that has an IP address (a switch on the way is passed through, never
 * addressed). The last host only receives. The IP addresses aren't in a
 * stop at all, because no box on this path changes them.
 */
export function journey(path: Box[]): Stop[] {
  const stops: Stop[] = []
  let ttl = FIRST_TTL
  let sourceMac = ''
  let destinationMac = ''
  path.forEach((box, at) => {
    const isLast = at === path.length - 1
    const buildsFrame = !isLast && box.kind !== 'switch'
    const lowersTtl = !isLast && box.kind === 'router'
    if (lowersTtl) ttl -= 1
    if (buildsFrame) {
      // The frame goes to the next box that isn't a switch.
      const next = path.slice(at + 1).find((later) => later.kind !== 'switch')
      sourceMac = box.sendsFrom ?? ''
      destinationMac = next?.receivesAt ?? ''
    }
    stops.push({
      at,
      sourceMac,
      destinationMac,
      ttl,
      newFrame: buildsFrame,
      newTtl: lowersTtl,
    })
  })
  return stops
}
