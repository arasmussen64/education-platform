/**
 * Type 2 against type 1 hypervisors, as two stacks on the same hardware:
 * in type 2 an ordinary operating system owns the hardware and the
 * hypervisor is one of its programs; in type 1 the hypervisor owns the
 * hardware itself. Shown in "Hypervisors and how clouds virtualize".
 *
 * The whole difference is one layer, so the two stacks stand side by side
 * with their hardware level, and the layer that owns the hardware has a
 * heavy edge and says so in words.
 */

const BOX = 'fill-card stroke-ink'
const HARDWARE = 'fill-sunken stroke-ink'
const NAME = 'fill-ink text-[12.5px] font-semibold'
const TITLE = 'fill-ink text-[14px] font-semibold'
const NOTE = 'fill-muted text-[12px]'
const LABEL = 'fill-ink text-[12px]'

function Guest({ x, y, width }: { x: number; y: number; width: number }) {
  return (
    <>
      <rect x={x} y={y} width={width} height="40" rx="4" className={BOX} />
      <text x={x + width / 2} y={y + 25} textAnchor="middle" className={LABEL}>
        guest
      </text>
    </>
  )
}

/** The layer with full control of the machine: a heavy edge, and the words. */
function Owner({ x, y, name }: { x: number; y: number; name: string }) {
  return (
    <>
      <rect
        x={x}
        y={y}
        width="156"
        height="46"
        rx="4"
        strokeWidth="3.5"
        className={BOX}
      />
      <text x={x + 78} y={y + 20} textAnchor="middle" className={NAME}>
        {name}
      </text>
      <text x={x + 78} y={y + 37} textAnchor="middle" className={NOTE}>
        owns the hardware
      </text>
    </>
  )
}

function Hardware({ x }: { x: number }) {
  return (
    <>
      <rect x={x} y="196" width="156" height="30" rx="4" className={HARDWARE} />
      <text x={x + 78} y="216" textAnchor="middle" className={LABEL}>
        hardware
      </text>
    </>
  )
}

export default function HypervisorTypes() {
  return (
    <svg
      viewBox="0 0 340 266"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[420px]"
      strokeWidth="1.5"
    >
      {/* Type 2: the hypervisor is a program like any other. */}
      <text x="86" y="16" textAnchor="middle" className={TITLE}>
        Type 2
      </text>
      <text x="86" y="34" textAnchor="middle" className={NOTE}>
        a program on an OS
      </text>
      <Guest x={8} y={50} width={46} />
      <Guest x={58} y={50} width={46} />
      <rect x="8" y="96" width="96" height="46" rx="4" className={BOX} />
      <text x="56" y="116" textAnchor="middle" className={NAME}>
        hypervisor
      </text>
      <text x="56" y="133" textAnchor="middle" className={NOTE}>
        a program
      </text>
      <rect
        x="108"
        y="96"
        width="56"
        height="46"
        rx="4"
        strokeDasharray="4 3"
        className={BOX}
      />
      <text x="136" y="116" textAnchor="middle" className={NOTE}>
        other
      </text>
      <text x="136" y="132" textAnchor="middle" className={NOTE}>
        programs
      </text>
      <Owner x={8} y={146} name="operating system" />
      <Hardware x={8} />
      <text x="86" y="246" textAnchor="middle" className={NOTE}>
        VirtualBox, QEMU alone
      </text>

      <path d="M170 6 V256" className="stroke-line" strokeDasharray="4 4" />

      {/* Type 1: nothing between the hypervisor and the hardware. */}
      <text x="254" y="16" textAnchor="middle" className={TITLE}>
        Type 1
      </text>
      <text x="254" y="34" textAnchor="middle" className={NOTE}>
        nothing under it
      </text>
      <Guest x={176} y={100} width={49} />
      <Guest x={229.5} y={100} width={49} />
      <Guest x={283} y={100} width={49} />
      <Owner x={176} y={146} name="hypervisor" />
      <Hardware x={176} />
      <text x="254" y="246" textAnchor="middle" className={NOTE}>
        Hyper-V, Xen, ESXi
      </text>
    </svg>
  )
}
