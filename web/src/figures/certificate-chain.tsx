/**
 * A certificate chain, from the site's own certificate up through the
 * intermediate to the root: who signed whom, which two the server sends,
 * and which one the client already holds. Shown in "Certificates and PKI in
 * practice", with the names of that lesson's lab.
 *
 * Drawn as a climb, bottom to top, because that's how a client checks one:
 * it starts at the site's certificate and looks for its issuer. The usual
 * mistake (not sending the intermediate) is a missing rung, which a ladder
 * shows and a paragraph doesn't.
 */

const CARD = 'fill-card stroke-ink'
const STORE = 'fill-sunken stroke-muted'
const ARROW = 'fill-none stroke-ink'
const NAME = 'fill-ink text-[12.5px] font-semibold'
const SITE = 'fill-ink font-mono text-[12.5px] font-semibold'
const NOTE = 'fill-muted text-[12px]'
const LABEL = 'fill-ink text-[12px]'

/** One "signed by" step up the chain, from a certificate to its issuer. */
function SignedBy({ y }: { y: number }) {
  return (
    <>
      <path
        d={`M40 ${y + 42} V${y + 3}`}
        className={ARROW}
        markerEnd="url(#certificate-chain-arrow)"
      />
      <text x="52" y={y + 19} className={LABEL}>
        signed by
      </text>
      <text x="52" y={y + 35} className={NOTE}>
        checked with its public key
      </text>
    </>
  )
}

export default function CertificateChain() {
  return (
    <svg
      viewBox="0 0 340 318"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[420px]"
      strokeWidth="1.5"
    >
      <defs>
        <marker
          id="certificate-chain-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M0 0 L10 5 L0 10 z" className="fill-ink" stroke="none" />
        </marker>
      </defs>

      {/* The root: never sent, because the client has its own copy. */}
      <rect
        x="4"
        y="4"
        width="248"
        height="88"
        rx="6"
        strokeDasharray="5 4"
        className={STORE}
      />
      <text x="14" y="22" className={NOTE}>
        already in the client&apos;s trust store
      </text>
      <rect x="12" y="32" width="232" height="52" rx="4" className={CARD} />
      <text x="24" y="53" className={NAME}>
        root CA
      </text>
      <text x="24" y="71" className={NOTE}>
        issuer: itself (self-signed)
      </text>
      <text x="262" y="53" className={LABEL}>
        not sent
      </text>

      <SignedBy y={90} />

      <rect x="12" y="136" width="232" height="52" rx="4" className={CARD} />
      <text x="24" y="157" className={NAME}>
        Shop Lab Intermediate CA
      </text>
      <text x="24" y="175" className={NOTE}>
        issuer: the root CA
      </text>

      <SignedBy y={190} />

      <rect x="12" y="236" width="232" height="52" rx="4" className={CARD} />
      <text x="24" y="257" className={SITE}>
        www.shop.test
      </text>
      <text x="24" y="275" className={NOTE}>
        issuer: Shop Lab Intermediate CA
      </text>

      {/* What the server sends: its own certificate and the intermediate. */}
      <path d="M250 138 h6 V286 h-6" className={ARROW} />
      <text x="264" y="200" className={LABEL}>
        the server
      </text>
      <text x="264" y="216" className={LABEL}>
        sends these
      </text>
      <text x="264" y="232" className={LABEL}>
        two
      </text>

      <text x="12" y="310" className={NOTE}>
        The client starts here, at the site&apos;s certificate, and climbs.
      </text>
    </svg>
  )
}
