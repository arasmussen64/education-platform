/**
 * ESP in tunnel mode: the office's whole packet, its own addresses
 * included, encrypted and carried inside a new packet between the two
 * gateways. Shown in "IPsec and site-to-site VPNs", with that lesson's
 * addresses.
 *
 * "A packet inside a packet" is easy to say and hard to picture, so the
 * boxes are really nested: the outside packet's parts are rows, and one of
 * its rows holds the inside packet. The encrypted part says so in words and
 * has a dashed edge, not only a different shade.
 */

const OUTER = 'fill-card stroke-ink'
const DIVIDER = 'stroke-ink'
const HIDDEN = 'fill-sunken stroke-ink'
const INNER = 'fill-card stroke-ink'
const NAME = 'fill-ink text-[12.5px] font-semibold'
const NOTE = 'fill-muted text-[12px]'
const CODE = 'fill-ink font-mono text-[12px]'

export default function IpsecTunnelPacket() {
  return (
    <svg
      viewBox="0 0 340 292"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[420px]"
      strokeWidth="1.5"
    >
      <text x="8" y="14" className={NOTE}>
        One ESP packet, as the internet sees it
      </text>

      {/* The outside packet, gateway to gateway. */}
      <rect x="6" y="24" width="328" height="262" rx="6" className={OUTER} />

      <text x="18" y="44" className={NAME}>
        new IP header
      </text>
      <text x="322" y="44" textAnchor="end" className={NOTE}>
        vpn to cloud
      </text>
      <text x="18" y="62" className={CODE}>
        198.51.100.10 → 203.0.113.10
      </text>
      <path d="M6 74 H334" className={DIVIDER} />

      <text x="18" y="94" className={NAME}>
        ESP header
      </text>
      <text x="322" y="94" textAnchor="end" className={NOTE}>
        the SPI: which keys to use
      </text>
      <path d="M6 106 H334" className={DIVIDER} />

      {/* The part nobody on the way can read. */}
      <rect
        x="14"
        y="114"
        width="312"
        height="128"
        rx="4"
        strokeDasharray="5 4"
        className={HIDDEN}
      />
      <text x="24" y="134" className={NAME}>
        encrypted: the office&apos;s whole packet
      </text>
      <rect x="24" y="144" width="292" height="88" rx="4" className={INNER} />
      <text x="34" y="164" className={NAME}>
        its own IP header
      </text>
      <text x="306" y="164" textAnchor="end" className={NOTE}>
        office to app
      </text>
      <text x="34" y="182" className={CODE}>
        192.168.10.10 → 10.20.1.10
      </text>
      <path d="M24 194 H316" className={DIVIDER} />
      <text x="34" y="218" className={NAME}>
        its data
      </text>
      <text x="306" y="218" textAnchor="end" className={NOTE}>
        TCP and what it carries
      </text>

      <path d="M6 250 H334" className={DIVIDER} />
      <text x="18" y="273" className={NAME}>
        integrity check
      </text>
      <text x="322" y="273" textAnchor="end" className={NOTE}>
        proves nothing was changed
      </text>
    </svg>
  )
}
