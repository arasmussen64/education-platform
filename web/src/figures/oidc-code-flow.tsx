/**
 * The authorization code flow's seven messages, between the app, the
 * browser and the identity provider. Shown in "Federation: OpenID Connect,
 * OAuth 2.0 and SAML", numbered as the lesson numbers them.
 *
 * What the list of seven can't show is which messages the browser carries
 * (the front channel) and which go straight from the app to the provider
 * (the back channel). So the browser is the middle lane: a front-channel
 * arrow stops at a dot on it, and a back-channel arrow is heavy and passes
 * where the browser's lane has already ended. Three lanes is the most a
 * phone shows, so each label sits above its arrow, not beside it.
 */

const APP = 24
const BROWSER = 170
const PROVIDER = 316
const LANE = 'stroke-line-strong'
const FRONT = 'fill-none stroke-ink'
const NAME = 'fill-ink text-[13px] font-semibold'
const STEP = 'fill-ink text-[12px]'
const NUMBER = 'fill-ink text-[12px] font-semibold tabular-nums'
const CODE = 'fill-ink font-mono text-[12px]'
const NOTE = 'fill-muted text-[12px]'

/** A message the browser carries: a thin arrow with a stop on its lane. */
function Front({ y, to }: { y: number; to: 'provider' | 'app' }) {
  return (
    <>
      <path
        d={
          to === 'provider'
            ? `M${APP + 2} ${y} H${PROVIDER - 3}`
            : `M${PROVIDER - 2} ${y} H${APP + 3}`
        }
        className={FRONT}
        markerEnd="url(#oidc-code-flow-arrow)"
      />
      <circle cx={BROWSER} cy={y} r="5" className="fill-card stroke-ink" />
      <circle cx={BROWSER} cy={y} r="2" className="fill-ink" />
    </>
  )
}

/** A message straight between the app and the provider: a heavy arrow. */
function Back({ y, to }: { y: number; to: 'provider' | 'app' }) {
  return (
    <path
      d={
        to === 'provider'
          ? `M${APP + 2} ${y} H${PROVIDER - 6}`
          : `M${PROVIDER - 2} ${y} H${APP + 6}`
      }
      className={FRONT}
      strokeWidth="4"
      markerEnd="url(#oidc-code-flow-heavy)"
    />
  )
}

export default function OidcCodeFlow() {
  return (
    <svg
      viewBox="0 0 340 412"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[420px]"
      strokeWidth="1.5"
    >
      <defs>
        <marker
          id="oidc-code-flow-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0 0 L10 5 L0 10 z" className="fill-ink" stroke="none" />
        </marker>
        <marker
          id="oidc-code-flow-heavy"
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="3.5"
          markerHeight="3.5"
          orient="auto"
        >
          <path d="M0 0 L10 5 L0 10 z" className="fill-ink" stroke="none" />
        </marker>
      </defs>

      <text x="8" y="16" className={NAME}>
        app
      </text>
      <text x={BROWSER} y="16" textAnchor="middle" className={NAME}>
        browser
      </text>
      <text x="332" y="16" textAnchor="end" className={NAME}>
        provider
      </text>
      <path d={`M${APP} 24 V352`} className={LANE} />
      {/* The browser's lane is drawn only where it acts, so it never runs
          behind a label; it takes no part after message 3. */}
      <path d={`M${BROWSER} 24 V30`} className={LANE} />
      <path d={`M${BROWSER} 62 V108`} className={LANE} />
      <path d={`M${BROWSER} 148 V164`} className={LANE} />
      <path d={`M${PROVIDER} 24 V352`} className={LANE} />

      <text x="34" y="42" className={STEP}>
        <tspan className={NUMBER}>1</tspan> redirect to the provider, carrying
      </text>
      <text x="34" y="58" className={CODE}>
        client_id state nonce code_challenge
      </text>
      <Front y={68} to="provider" />

      <text x="180" y="92" className={STEP}>
        <tspan className={NUMBER}>2</tspan> the person signs in
      </text>
      <path
        d={`M${BROWSER + 3} 102 H${PROVIDER - 3}`}
        className={FRONT}
        markerStart="url(#oidc-code-flow-arrow)"
        markerEnd="url(#oidc-code-flow-arrow)"
      />

      <text x="34" y="128" className={STEP}>
        <tspan className={NUMBER}>3</tspan> redirect back to the app, carrying
      </text>
      <text x="34" y="144" className={CODE}>
        code state iss
      </text>
      <Front y={154} to="app" />

      <rect x={APP - 4} y="174" width="8" height="8" className="fill-ink" />
      <text x="38" y="182" className={STEP}>
        <tspan className={NUMBER}>4</tspan> the app checks{' '}
        <tspan className="font-mono">state</tspan> is the one it sent
      </text>

      <text x="34" y="214" className={STEP}>
        <tspan className={NUMBER}>5</tspan> the app posts, with its secret if
        any,
      </text>
      <text x="34" y="230" className={CODE}>
        code redirect_uri code_verifier
      </text>
      <Back y={242} to="provider" />

      <text x="34" y="270" className={STEP}>
        <tspan className={NUMBER}>6</tspan> the provider answers with
      </text>
      <text x="34" y="286" className={CODE}>
        access_token id_token refresh_token
      </text>
      <Back y={298} to="app" />

      <rect x={APP - 4} y="318" width="8" height="8" className="fill-ink" />
      <text x="38" y="326" className={STEP}>
        <tspan className={NUMBER}>7</tspan> the app validates the ID token
      </text>
      <text x="38" y="342" className={STEP}>
        and starts a session of its own
      </text>

      {/* Which line is which. */}
      <path d="M8 374 H56" className={FRONT} />
      <circle cx="32" cy="374" r="5" className="fill-card stroke-ink" />
      <circle cx="32" cy="374" r="2" className="fill-ink" />
      <text x="66" y="378" className={NOTE}>
        front channel: the browser carries it
      </text>
      <path d="M8 398 H56" className={FRONT} strokeWidth="4" />
      <text x="66" y="402" className={NOTE}>
        back channel: direct, unseen by the browser
      </text>
    </svg>
  )
}
