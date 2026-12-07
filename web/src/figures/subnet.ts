// The sums behind the subnet-explorer figure, kept apart from the drawing so
// they can be tested as plain arithmetic against networks whose answers are
// known (the lesson's own, and ipcalc's).
//
// An IPv4 address is 32 bits, and here it is one whole number from 0 to
// 4,294,967,295, as in the lesson's `ip2int`. JavaScript's bit operators
// (&, |, <<) work on SIGNED 32-bit numbers, so 255.0.0.0 would come out
// negative. Plain arithmetic (multiply, divide, remainder) has no such trap
// and reads the way the lesson does its sums, so that is what this file uses.

/** The shortest and longest prefix the figure offers. */
export const SHORTEST_PREFIX = 8
/**
 * A /31 has no room for a network address, a broadcast address and a machine,
 * and a /32 is one address. The lesson's rule ("keep back the first and the
 * last") doesn't cover them, so the figure stops at /30.
 */
export const LONGEST_PREFIX = 30

/** "10.20.30.77" as one number: 10 × 256³ + 20 × 256² + 30 × 256 + 77. */
export function toNumber(address: string): number {
  return address
    .split('.')
    .reduce((total, octet) => total * 256 + Number(octet), 0)
}

/** The number back as dotted decimal. */
export function toAddress(value: number): string {
  const octets = []
  for (let i = 0; i < 4; i++) {
    octets.unshift(value % 256)
    value = Math.floor(value / 256)
  }
  return octets.join('.')
}

/** The address's 32 bits, first (leftmost) bit first, each 0 or 1. */
export function toBits(value: number): number[] {
  return Array.from(value.toString(2).padStart(32, '0'), Number)
}

export type Block = {
  prefix: number
  /** How many of the 32 bits number the machines inside the block. */
  hostBits: number
  /** How many addresses the block holds: 2 to the power of hostBits. */
  size: number
  /** The prefix written as an address: `prefix` ones, then zeros. */
  mask: string
  /** The block's first address: every host bit 0. */
  network: string
  /** The block's last address: every host bit 1. */
  broadcast: string
  /** The first and last address a machine can have. */
  firstHost: string
  lastHost: string
  /** The classic count: every address but the first and the last. */
  usable: number
}

/** Everything the lesson works out for the block that `address`/`prefix` is in. */
export function block(address: string, prefix: number): Block {
  const hostBits = 32 - prefix
  const size = 2 ** hostBits
  const value = toNumber(address)
  // Clearing the host bits is rounding down to a multiple of the block's
  // size: "a block starts on a multiple of its size".
  const first = Math.floor(value / size) * size
  const last = first + size - 1
  return {
    prefix,
    hostBits,
    size,
    mask: toAddress(2 ** 32 - size),
    network: toAddress(first),
    broadcast: toAddress(last),
    firstHost: toAddress(first + 1),
    lastHost: toAddress(last - 1),
    usable: size - 2,
  }
}

/** "65,536": a count with commas, as the lesson's table writes them. */
export function count(value: number): string {
  return value.toLocaleString('en-US')
}
