import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import PacketPath from './packet-path.tsx'
import { type Box, journey, PATH } from './packet.ts'

describe('the journey', () => {
  const stops = journey(PATH)

  it('has a stop for each box: laptop, switch, two routers, web', () => {
    expect(PATH.map((box) => box.name)).toEqual([
      'office',
      'switch',
      'r1',
      'r2',
      'web',
    ])
    expect(stops.map((stop) => stop.at)).toEqual([0, 1, 2, 3, 4])
  })

  it("lowers the TTL at each router and nowhere else: the lesson's 64 to 62", () => {
    expect(stops.map((stop) => stop.ttl)).toEqual([64, 64, 63, 62, 62])
    expect(stops.map((stop) => stop.newTtl)).toEqual([
      false,
      false,
      true,
      true,
      false,
    ])
  })

  it('addresses the first frame to r1, not to the switch or to web', () => {
    expect(stops[0].sourceMac).toBe("the laptop's, 9a:27:2d:a1:83:36")
    expect(stops[0].destinationMac).toBe("r1's office side, ba:b1:65:d2:b3:ed")
  })

  it('leaves the frame alone at the switch', () => {
    expect(stops[1].newFrame).toBe(false)
    expect(stops[1].sourceMac).toBe(stops[0].sourceMac)
    expect(stops[1].destinationMac).toBe(stops[0].destinationMac)
  })

  it('builds a new frame at each router, from itself to the next box', () => {
    expect(stops[2]).toMatchObject({
      newFrame: true,
      sourceMac: "r1's internet side",
      destinationMac: "r2's internet side",
    })
    // The lesson's table: on web's side the frame is from r2 to web.
    expect(stops[3]).toMatchObject({
      newFrame: true,
      sourceMac: "r2's web side",
      destinationMac: "web's",
    })
  })

  it('arrives at web in the frame r2 built', () => {
    expect(stops[4].newFrame).toBe(false)
    expect(stops[4].sourceMac).toBe(stops[3].sourceMac)
    expect(stops[4].destinationMac).toBe(stops[3].destinationMac)
  })

  it('would pass a switch on any link without a new frame', () => {
    // The rule, on another path: the switch on the far side this time.
    const other: Box[] = [
      { name: 'a', role: 'host', kind: 'host', sendsFrom: 'a' },
      {
        name: 'r',
        role: 'router',
        kind: 'router',
        receivesAt: 'r near',
        sendsFrom: 'r far',
      },
      { name: 's', role: 'switch', kind: 'switch' },
      { name: 'b', role: 'host', kind: 'host', receivesAt: 'b' },
    ]
    const stops = journey(other)
    expect(stops.map((stop) => stop.ttl)).toEqual([64, 63, 63, 63])
    expect(stops[0].destinationMac).toBe('r near')
    expect(stops[1].destinationMac).toBe('b')
    expect(stops[2].destinationMac).toBe('b')
    expect(stops[2].newFrame).toBe(false)
  })
})

describe('PacketPath', () => {
  /** The table's rows of values as text: not the headings. */
  const rows = () =>
    screen
      .getAllByRole('row')
      .filter((row) => row.querySelector('td'))
      .map((row) => row.textContent)

  it('opens at the laptop, with everything just written', () => {
    render(<PacketPath />)
    expect(screen.getByText('Stop 1 of 5')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'At office, the laptop. The laptop writes the packet',
    )
    expect(rows()).toEqual([
      "Source MACthe laptop's, 9a:27:2d:a1:83:36written",
      "Destination MACr1's office side, ba:b1:65:d2:b3:edwritten",
      'Source IP10.0.1.10written',
      'Destination IP10.0.2.20written',
      'TTL64written',
    ])
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled()
  })

  it('says which rows are the frame and which the packet', () => {
    render(<PacketPath />)
    expect(
      screen.getByText('The frame, which goes one hop'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('The packet inside it, which goes end to end'),
    ).toBeInTheDocument()
  })

  it('changes nothing at the switch', () => {
    render(<PacketPath />)
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('status')).toHaveTextContent('At switch')
    expect(rows().every((row) => row?.endsWith('the same'))).toBe(true)
  })

  it('at a router, renews the MAC addresses and the TTL, never the IP addresses', () => {
    render(<PacketPath />)
    const next = screen.getByRole('button', { name: 'Next' })
    fireEvent.click(next)
    fireEvent.click(next)
    expect(rows()).toEqual([
      "Source MACr1's internet sidenew",
      "Destination MACr2's internet sidenew",
      'Source IP10.0.1.10the same',
      'Destination IP10.0.2.20the same',
      'TTL63one lower',
    ])
    fireEvent.click(next)
    expect(rows()).toEqual([
      "Source MACr2's web sidenew",
      "Destination MACweb'snew",
      'Source IP10.0.1.10the same',
      'Destination IP10.0.2.20the same',
      'TTL62one lower',
    ])
  })

  it('ends at web, and Back goes back', () => {
    render(<PacketPath />)
    const next = screen.getByRole('button', { name: 'Next' })
    for (let i = 0; i < 4; i++) fireEvent.click(next)
    expect(screen.getByText('Stop 5 of 5')).toBeInTheDocument()
    expect(next).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent('At web')
    expect(rows()[4]).toBe('TTL62the same')
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByText('Stop 4 of 5')).toBeInTheDocument()
  })
})
