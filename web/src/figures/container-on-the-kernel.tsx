/**
 * A container as what it is: an ordinary process on the host's own kernel,
 * with namespaces changing what it sees and a cgroup capping what it may
 * use. Shown in "Containers from the kernel up", with the lesson's own
 * example: the host sees PID 2340, and inside that process is PID 1.
 *
 * Beginners picture a container as a small virtual machine. So there is one
 * kernel, drawn once, under everything; the host's list of processes
 * includes the container's; and a line joins the two numbers of the one
 * process. The container's edge is dashed: a view, not a wall of hardware.
 */

const BOX = 'fill-card stroke-ink'
const KERNEL = 'fill-sunken stroke-ink'
const FRAME = 'fill-none stroke-ink'
const LINK = 'fill-none stroke-ink'
const NAME = 'fill-ink text-[12.5px] font-semibold'
const NOTE = 'fill-muted text-[12px]'
const CODE = 'fill-ink font-mono text-[12px]'
const PID = 'fill-ink font-mono text-[12.5px] font-semibold'

export default function ContainerOnTheKernel() {
  return (
    <svg
      viewBox="0 0 340 300"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[420px]"
      strokeWidth="1.5"
    >
      {/* Left: the host's own list, where the container's process is one more. */}
      <text x="8" y="16" className={NAME}>
        the host&apos;s list
      </text>
      <text x="8" y="32" className={NOTE}>
        what ps shows
      </text>
      <rect x="8" y="44" width="92" height="30" rx="4" className={BOX} />
      <text x="54" y="64" textAnchor="middle" className={CODE}>
        PID 1
      </text>
      <text x="54" y="96" textAnchor="middle" className={NOTE}>
        … the rest …
      </text>
      <rect
        x="8"
        y="112"
        width="92"
        height="34"
        rx="4"
        strokeWidth="2.5"
        className={BOX}
      />
      <text x="54" y="134" textAnchor="middle" className={PID}>
        PID 2340
      </text>

      {/* The same process, seen from inside. */}
      <path d="M100 129 H132" className={LINK} strokeWidth="2.5" />

      {/* Right: the container, a dashed edge around one process. */}
      <rect
        x="116"
        y="6"
        width="218"
        height="212"
        rx="8"
        strokeDasharray="6 4"
        className={FRAME}
      />
      <text x="128" y="26" className={NAME}>
        a container
      </text>
      <text x="128" y="50" className={NAME}>
        namespaces: what it sees
      </text>
      <text x="128" y="67" className={CODE}>
        pid net mnt uts ipc
      </text>
      <text x="128" y="84" className={NOTE}>
        its own copy of each
      </text>

      <rect
        x="132"
        y="104"
        width="190"
        height="50"
        rx="4"
        strokeWidth="2.5"
        className={BOX}
      />
      <text x="144" y="125" className={PID}>
        PID 1
        <tspan className="fill-ink font-sans text-[12px] font-normal">
          {' '}
          in here
        </tspan>
      </text>
      <text x="144" y="143" className={NOTE}>
        the same process as 2340
      </text>

      <text x="128" y="178" className={NAME}>
        cgroup: what it may use
      </text>
      <text x="128" y="195" className={CODE}>
        memory.max cpu.max
      </text>
      <text x="128" y="210" className={CODE}>
        pids.max
      </text>

      {/* Under all of it: one kernel, the host's. */}
      <rect x="8" y="232" width="326" height="56" rx="4" className={KERNEL} />
      <text x="171" y="255" textAnchor="middle" className={NAME}>
        one kernel: the host&apos;s
      </text>
      <text x="171" y="274" textAnchor="middle" className={NOTE}>
        every process above runs on it; nothing is virtualised
      </text>
    </svg>
  )
}
