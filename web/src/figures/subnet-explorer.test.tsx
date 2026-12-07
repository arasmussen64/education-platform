import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import SubnetExplorer from './subnet-explorer.tsx'
import { block, count, toAddress, toBits, toNumber } from './subnet.ts'

describe('the sums', () => {
  it('turns an address into one number and back, as the lesson does', () => {
    expect(toNumber('10.20.30.77')).toBe(169_090_637)
    expect(toAddress(169_090_637)).toBe('10.20.30.77')
    expect(toAddress(toNumber('255.255.255.255'))).toBe('255.255.255.255')
    expect(toAddress(0)).toBe('0.0.0.0')
  })

  it('writes an address as 32 bits, first bit first', () => {
    expect(toBits(toNumber('10.20.30.77')).join('')).toBe(
      '00001010' + '00010100' + '00011110' + '01001101',
    )
    expect(toBits(toNumber('180.240.0.255')).join('')).toBe(
      '10110100' + '11110000' + '00000000' + '11111111',
    )
  })

  it("matches the lesson's worked example, 10.20.30.77/27", () => {
    expect(block('10.20.30.77', 27)).toEqual({
      prefix: 27,
      hostBits: 5,
      size: 32,
      mask: '255.255.255.224',
      network: '10.20.30.64',
      broadcast: '10.20.30.95',
      firstHost: '10.20.30.65',
      lastHost: '10.20.30.94',
      usable: 30,
    })
  })

  it("matches the lesson's other blocks", () => {
    // "the block runs from 10.50.72.0 to 10.50.79.255"
    const wide = block('10.50.77.200', 21)
    expect(wide.mask).toBe('255.255.248.0')
    expect(wide.network).toBe('10.50.72.0')
    expect(wide.broadcast).toBe('10.50.79.255')
    expect(wide.size).toBe(2048)
    // "10.20.3.1/23 becomes the route 10.20.2.0/23"
    expect(block('10.20.3.1', 23).network).toBe('10.20.2.0')
    // "A /20 is … 255.255.240.0"; "a block of 256 has 254 usable addresses"
    expect(block('10.40.0.0', 20).mask).toBe('255.255.240.0')
    expect(block('10.20.30.77', 24).usable).toBe(254)
    // "a /12 runs from 172.16 to 172.31"
    expect(block('172.16.0.0', 12).broadcast).toBe('172.31.255.255')
  })

  it("gives every size in the lesson's table", () => {
    const sizes = [16, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30].map(
      (prefix) => count(block('10.0.0.0', prefix).size),
    )
    expect(sizes).toEqual([
      '65,536',
      '4,096',
      '2,048',
      '1,024',
      '512',
      '256',
      '128',
      '64',
      '32',
      '16',
      '8',
      '4',
    ])
  })

  it('is right at both ends of the slider, /8 and /30', () => {
    const widest = block('10.20.30.77', 8)
    expect(widest.mask).toBe('255.0.0.0')
    expect(widest.network).toBe('10.0.0.0')
    expect(widest.broadcast).toBe('10.255.255.255')
    expect(widest.size).toBe(16_777_216)

    const narrowest = block('192.168.1.130', 30)
    expect(narrowest.mask).toBe('255.255.255.252')
    expect(narrowest.network).toBe('192.168.1.128')
    expect(narrowest.firstHost).toBe('192.168.1.129')
    expect(narrowest.lastHost).toBe('192.168.1.130')
    expect(narrowest.broadcast).toBe('192.168.1.131')
    expect(narrowest.usable).toBe(2)
  })

  it('is right for addresses whose first bit is 1', () => {
    // Bit operators in JavaScript would make these negative.
    expect(block('192.168.1.130', 25).network).toBe('192.168.1.128')
    expect(block('255.255.255.255', 24).network).toBe('255.255.255.0')
    expect(block('200.1.2.3', 8).broadcast).toBe('200.255.255.255')
  })
})

describe('SubnetExplorer', () => {
  it("opens on the lesson's example and says it in words", () => {
    render(<SubnetExplorer />)
    expect(screen.getByText('10.20.30.77/27').parentElement).toHaveTextContent(
      '10.20.30.77/27 is in the block 10.20.30.64 to 10.20.30.95: 32 addresses, 30 of them for machines.',
    )
    expect(screen.getByText('Mask').nextSibling).toHaveTextContent(
      '255.255.255.224',
    )
    expect(screen.getByText('For machines').nextSibling).toHaveTextContent(
      '10.20.30.65 to 10.20.30.94: 32 − 2 = 30',
    )
  })

  it('draws 27 network bits and 5 host bits, and names both parts', () => {
    const { container } = render(<SubnetExplorer />)
    // 32 bit boxes and the two boxes of the key.
    expect(container.querySelectorAll('rect')).toHaveLength(34)
    // Host bits have a dashed edge: 5 of them, and the key's.
    expect(container.querySelectorAll('rect[stroke-dasharray]')).toHaveLength(6)
    expect(screen.getByText('network part: 27 bits')).toBeInTheDocument()
    expect(screen.getByText('host part: 5 bits')).toBeInTheDocument()
  })

  it('follows the prefix and the address', () => {
    render(<SubnetExplorer />)
    fireEvent.change(screen.getByLabelText(/Prefix/), {
      target: { value: '21' },
    })
    fireEvent.change(screen.getByLabelText('Address'), {
      target: { value: '10.50.77.200' },
    })
    expect(screen.getByText('10.50.77.200/21').parentElement).toHaveTextContent(
      'is in the block 10.50.72.0 to 10.50.79.255: 2,048 addresses, 2,046 of them for machines.',
    )
  })

  it("offers no /31 or /32, which the lesson's rule doesn't cover", () => {
    render(<SubnetExplorer />)
    const prefix = screen.getByLabelText(/Prefix/)
    expect(prefix).toHaveAttribute('min', '8')
    expect(prefix).toHaveAttribute('max', '30')
  })
})
