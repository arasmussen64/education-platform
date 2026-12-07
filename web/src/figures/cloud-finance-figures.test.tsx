import { render } from '@testing-library/react'
import type { ComponentType } from 'react'
import { describe, expect, it } from 'vitest'
import CertificateChain from './certificate-chain.tsx'
import ContainerOnTheKernel from './container-on-the-kernel.tsx'
import DiscountingTimeline from './discounting-timeline.tsx'
import DnsLookup from './dns-lookup.tsx'
import Drawdown from './drawdown.tsx'
import HypervisorTypes from './hypervisor-types.tsx'
import IpsecTunnelPacket from './ipsec-tunnel-packet.tsx'
import NatThereAndBack from './nat-there-and-back.tsx'
import OidcCodeFlow from './oidc-code-flow.tsx'
import OrderBook from './order-book.tsx'
import PermissionBits from './permission-bits.tsx'
import TcpConversation from './tcp-conversation.tsx'

/**
 * Each drawing holds the names, addresses and numbers of the lesson it
 * sits in (ADR-0032: a figure shows the lesson's own example). If a lesson's
 * example changes, its line here fails until the drawing follows.
 *
 * That every figure in the folder draws at all is Figure.test.tsx's job.
 */

/** Every piece of text in the drawing, in the order it's written. */
function wordsOf(Drawing: ComponentType): string[] {
  const { container } = render(<Drawing />)
  return [...container.querySelectorAll('text')].map((text) =>
    (text.textContent ?? '').replace(/\s+/g, ' ').trim(),
  )
}

describe('the cloud drawings say what their lessons say', () => {
  it('tcp-conversation: the capture, packet for packet', () => {
    const words = wordsOf(TcpConversation)
    const packets = words.filter((text) => text.startsWith('['))
    expect(packets).toEqual([
      '[S] seq 3049429294',
      '[S.] seq 2447611719, ack 3049429295',
      '[.] ack 1',
      '[P.] seq 1:9 (8 bytes)',
      '[.] ack 9',
      '[P.] seq 1:12 (11 bytes)',
      '[.] ack 12',
      '[F.] seq 9',
      '[F.] seq 12, ack 10',
      '[.] ack 13',
    ])
    expect(words).toContain('10.0.1.10')
    expect(words).toContain('10.0.2.20')
  })

  it('tcp-conversation: each packet goes the way the capture says', () => {
    const { container } = render(<TcpConversation />)
    // An arrow drawn from the left lane to the right is app to database.
    const ways = [...container.querySelectorAll('path[marker-end]')].map(
      (path) => {
        const [from, to] = (path.getAttribute('d') ?? '')
          .match(/M(\d+) \d+ H(\d+)/)!
          .slice(1)
          .map(Number)
        return from < to ? 'out' : 'back'
      },
    )
    expect(ways.join(' ')).toBe('out back out out back back out out back out')
  })

  it('nat-there-and-back: the four packets of the walkthrough', () => {
    const addresses = wordsOf(NatThereAndBack).filter((text) =>
      /^\d+\.\d+\.\d+\.\d+:\d+$/.test(text),
    )
    expect(addresses).toEqual([
      // out, as the laptop sent it
      '10.1.0.10:48902',
      '203.0.113.10:9000',
      // out, after gw rewrote the source
      '198.51.100.2:20000',
      '203.0.113.10:9000',
      // srv's answer
      '203.0.113.10:9000',
      '198.51.100.2:20000',
      // after gw put the destination back
      '203.0.113.10:9000',
      '10.1.0.10:48902',
    ])
  })

  it('dns-lookup: eight steps, root then tld then ns1', () => {
    const words = wordsOf(DnsLookup)
    const steps = words.filter((text) => /^\d /.test(text))
    expect(steps.map((text) => text[0]).sort()).toEqual([...'12345678'])
    expect(steps).toContain("3 referral: test.'s servers")
    expect(steps).toContain("5 referral: shop.test's servers")
    expect(steps).toContain('7 the answer: an address')
    const servers = ['root', 'tld', 'ns1'].map((name) => words.indexOf(name))
    expect(servers).toEqual([...servers].sort((a, b) => a - b))
    expect(servers).not.toContain(-1)
  })

  it('ipsec-tunnel-packet: gateways outside, the office and the app inside', () => {
    const words = wordsOf(IpsecTunnelPacket)
    const outer = words.indexOf('198.51.100.10 → 203.0.113.10')
    const hidden = words.indexOf("encrypted: the office's whole packet")
    const inner = words.indexOf('192.168.10.10 → 10.20.1.10')
    expect(outer).toBeGreaterThan(-1)
    expect(hidden).toBeGreaterThan(outer)
    expect(inner).toBeGreaterThan(hidden)
  })

  it('permission-bits: -rwxr-x--- is 750', () => {
    const words = wordsOf(PermissionBits)
    expect(words.slice(1, 11).join('')).toBe('-rwxr-x---')
    expect(words).toEqual(
      expect.arrayContaining(['4 + 2 + 1', '7', '4 + 0 + 1', '5', '0 + 0 + 0']),
    )
    expect(words).toContain('Read the three digits together: 750')
  })

  it('hypervisor-types: who owns the hardware in each', () => {
    const words = wordsOf(HypervisorTypes)
    // Type 2 is written first: there the operating system owns the hardware.
    const owners = words
      .map((text, index) =>
        text === 'owns the hardware' ? words[index - 1] : '',
      )
      .filter(Boolean)
    expect(owners).toEqual(['operating system', 'hypervisor'])
    expect(words).toContain('VirtualBox, QEMU alone')
    expect(words).toContain('Hyper-V, Xen, ESXi')
  })

  it('certificate-chain: root, intermediate, then the site', () => {
    const words = wordsOf(CertificateChain)
    expect(words).toContain('www.shop.test')
    expect(words).toContain('issuer: Shop Lab Intermediate CA')
    expect(words).toContain('issuer: the root CA')
    expect(words).toContain('issuer: itself (self-signed)')
  })

  it("oidc-code-flow: the lesson's seven messages and what they carry", () => {
    const words = wordsOf(OidcCodeFlow)
    const steps = words.filter((text) => /^\d /.test(text))
    expect(steps.map((text) => text[0])).toEqual([...'1234567'])
    expect(words).toContain('client_id state nonce code_challenge')
    expect(words).toContain('code state iss')
    expect(words).toContain('code redirect_uri code_verifier')
    expect(words).toContain('access_token id_token refresh_token')
  })

  it('container-on-the-kernel: PID 2340 outside is PID 1 inside', () => {
    const words = wordsOf(ContainerOnTheKernel)
    expect(words).toContain('PID 2340')
    expect(words).toContain('PID 1 in here')
    expect(words).toContain('pid net mnt uts ipc')
    expect(words).toContain("one kernel: the host's")
  })
})

describe('the finance drawings match the sums in their lessons', () => {
  it('discounting-timeline: [-1000, 600, 600] at 10% is worth 41.32', () => {
    const words = wordsOf(DiscountingTimeline)
    expect(words).toContain('545.45')
    expect(words).toContain('495.87')
    expect(words).toContain('Worth today: −1,000.00 + 545.45 + 495.87 = 41.32')
  })

  it('discounting-timeline: a later 600 has a shorter solid bar', () => {
    const { container } = render(<DiscountingTimeline />)
    const solid = [...container.querySelectorAll('rect.fill-series-1')]
      .slice(0, 3)
      .map((bar) => Number(bar.getAttribute('height')))
    expect(solid[0]).toBeCloseTo(100)
    expect(solid[1]).toBeCloseTo(54.545, 2)
    expect(solid[2]).toBeCloseTo(49.587, 2)
  })

  it('drawdown: 25% from 120 to 90, then 20% from 130 to 104', () => {
    const words = wordsOf(Drawdown)
    expect(words.filter((text) => /^−\d+%$/.test(text))).toEqual([
      '−25%',
      '−20%',
    ])
    expect(words).toContain('Maximum drawdown: 120 down to 90, −25%')
    for (const price of [100, 120, 90, 110, 130, 104]) {
      expect(words).toContain(String(price))
    }
  })

  it("order-book: the worked example's book, and a spread of 0.10", () => {
    const words = wordsOf(OrderBook)
    const prices = words.filter((text) => /^\d+\.\d\d$/.test(text))
    // Dearest at the top: the asks, then the bids.
    expect(prices).toEqual([
      '100.25',
      '100.10',
      '100.05',
      '99.95',
      '99.90',
      '99.80',
    ])
    expect(words).toContain('the spread: 0.10')
    const { container } = render(<OrderBook />)
    const widths = [...container.querySelectorAll('rect')].map((bar) =>
      Math.round(Number(bar.getAttribute('width')) / 0.07),
    )
    expect(widths).toEqual([1000, 400, 200, 300, 500, 1000])
  })
})
