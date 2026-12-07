/**
 * What one neuron computes, with the lesson's numbers: inputs 3 and 1,
 * weights 2 and -4, bias -1. Each input is multiplied by its weight, the
 * products and the bias are added into `z = 1`, and ReLU passes that on.
 * Shown in "Neurons and layers".
 *
 * Drawn left to right in the order the arithmetic happens, with the weight
 * written on the line it belongs to: a weight is a property of the
 * connection, not of the input or of the neuron's body, and that is easier
 * seen than said.
 */

const NODE = 'fill-card stroke-ink'
const BODY = 'fill-sunken stroke-ink'
const ARROW = 'fill-none stroke-ink'
const CODE = 'fill-ink font-mono text-[12px]'
const BIG = 'fill-ink font-mono text-[14px]'
const NOTE = 'fill-muted text-[12px]'

const HEAD = 'url(#neuron-arrow)'

export default function Neuron() {
  return (
    <svg
      viewBox="0 0 360 196"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[440px]"
      strokeWidth="1.5"
    >
      <defs>
        <marker
          id="neuron-arrow"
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

      {/* The two inputs. */}
      <text x="28" y="16" textAnchor="middle" className={NOTE}>
        inputs
      </text>
      <circle cx="28" cy="52" r="18" className={NODE} />
      <text x="28" y="57" textAnchor="middle" className={BIG}>
        3
      </text>
      <circle cx="28" cy="128" r="18" className={NODE} />
      <text x="28" y="133" textAnchor="middle" className={BIG}>
        1
      </text>

      {/* Each line carries its input times its weight. */}
      <path d="M46 56 L128 82" className={ARROW} markerEnd={HEAD} />
      <text x="56" y="44" className={CODE}>
        3 × 2 = 6
      </text>
      <path d="M46 124 L128 98" className={ARROW} markerEnd={HEAD} />
      <text x="50" y="160" className={CODE}>
        1 × -4 = -4
      </text>

      {/* The bias joins the sum from above. */}
      <text x="172" y="26" textAnchor="middle" className={CODE}>
        bias -1
      </text>
      <path d="M172 32 V60" className={ARROW} markerEnd={HEAD} />

      {/* The weighted sum. */}
      <rect x="130" y="62" width="84" height="56" rx="8" className={BODY} />
      <text x="172" y="84" textAnchor="middle" className={CODE}>
        6 - 4 - 1
      </text>
      <text x="172" y="106" textAnchor="middle" className={BIG}>
        z = 1
      </text>
      <text x="172" y="136" textAnchor="middle" className={NOTE}>
        weighted sum
      </text>

      {/* The activation function. */}
      <path d="M214 90 H232" className={ARROW} markerEnd={HEAD} />
      <rect x="234" y="62" width="74" height="56" rx="8" className={BODY} />
      <text x="271" y="84" textAnchor="middle" className="fill-ink text-[12px]">
        ReLU
      </text>
      <text x="271" y="104" textAnchor="middle" className={CODE}>
        max(z, 0)
      </text>
      <text x="271" y="136" textAnchor="middle" className={NOTE}>
        activation
      </text>

      {/* What the neuron gives. */}
      <path d="M308 90 H322" className={ARROW} markerEnd={HEAD} />
      <circle cx="340" cy="90" r="16" className={NODE} />
      <text x="340" y="95" textAnchor="middle" className={BIG}>
        1
      </text>
      <text x="338" y="126" textAnchor="middle" className={NOTE}>
        output
      </text>

      <text x="10" y="184" className="fill-ink text-[12px]">
        Inputs 1 and 2 give z = -7, and ReLU turns that into 0.
      </text>
    </svg>
  )
}
