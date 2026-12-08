import { GitBranch } from 'lucide-react'
import type { GitState } from './gitEngine'

const COLORS = ['#4f46e5', '#db2777', '#0d9488', '#d97706', '#7c3aed', '#0284c7']
const R = 17
const GAP_X = 104
const GAP_Y = 86
const PAD_X = 54
const PAD_Y = 100

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

export function CommitGraph({ state }: { state: GitState }) {
  if (state.commits.length === 0) {
    return (
      <div className="grid place-items-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
        <GitBranch size={30} className="text-slate-400" aria-hidden="true" />
        <p className="mt-2 text-sm font-extrabold text-slate-700">Nenhum commit ainda</p>
        <p className="mt-1 max-w-xs text-xs text-slate-500">
          Rode <span className="font-mono font-bold">git init</span>, edite um arquivo, use{' '}
          <span className="font-mono font-bold">git add .</span> e crie o primeiro commit.
        </p>
      </div>
    )
  }

  const lanes = state.branches.length > 0 ? state.branches : ['main']
  const laneIndex = (branch: string) => Math.max(0, lanes.indexOf(branch))
  const colorOf = (branch: string) => COLORS[laneIndex(branch) % COLORS.length]

  const positions = new Map<string, { x: number; y: number }>()
  state.commits.forEach((commit, index) => {
    positions.set(commit.id, { x: PAD_X + index * GAP_X, y: PAD_Y + laneIndex(commit.branch) * GAP_Y })
  })

  const width = Math.max(340, PAD_X * 2 + Math.max(0, state.commits.length - 1) * GAP_X)
  const height = PAD_Y * 2 + Math.max(0, lanes.length - 1) * GAP_Y
  const currentTip = state.tips[state.currentBranch] ?? null

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-1">
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="block"
          role="img"
          aria-label={`Grafo de commits com ${state.commits.length} commit(s) e ${lanes.length} branch(es). Branch atual: ${state.currentBranch}.`}
        >
          <defs>
            <marker id="git-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="#64748b" />
            </marker>
          </defs>

          {lanes.map((lane, index) => (
            <g key={lane}>
              <line
                x1={22}
                x2={width - 22}
                y1={PAD_Y + index * GAP_Y}
                y2={PAD_Y + index * GAP_Y}
                stroke="#e2e8f0"
                strokeWidth={1.5}
                strokeDasharray="4 7"
              />
              <text
                x={10}
                y={PAD_Y + index * GAP_Y + 3}
                fontSize="8.5"
                fontWeight="700"
                fill={COLORS[index % COLORS.length]}
              >
                {lane}
              </text>
            </g>
          ))}

          {state.commits.map((commit) =>
            commit.parents.map((parentId) => {
              const parent = positions.get(parentId)
              const node = positions.get(commit.id)
              if (!parent || !node) return null
              const x1 = parent.x + R
              const y1 = parent.y
              const x2 = node.x - R
              const y2 = node.y
              const path =
                y1 === y2
                  ? `M ${x1} ${y1} L ${x2} ${y2}`
                  : `M ${x1} ${y1} C ${x1 + 42} ${y1}, ${x2 - 42} ${y2}, ${x2} ${y2}`
              return (
                <path
                  key={`${commit.id}-${parentId}`}
                  d={path}
                  fill="none"
                  stroke={colorOf(commit.branch)}
                  strokeWidth={commit.parents.length > 1 ? 2.5 : 2}
                  strokeDasharray={commit.parents.length > 1 ? '6 4' : undefined}
                  opacity={0.8}
                  markerEnd="url(#git-arrow)"
                />
              )
            }),
          )}

          {state.commits.map((commit) => {
            const position = positions.get(commit.id)
            if (!position) return null
            const color = colorOf(commit.branch)
            const branchesHere = state.branches.filter((branch) => state.tips[branch] === commit.id)
            const hasHead = commit.id === currentTip
            const pillCount = branchesHere.length + (hasHead ? 1 : 0)

            return (
              <g key={commit.id}>
                {branchesHere.map((branch, index) => {
                  const pillWidth = branch.length * 6.5 + 18
                  const pillY = position.y - R - 15 - index * 19
                  return (
                    <g key={branch}>
                      <rect
                        x={position.x - pillWidth / 2}
                        y={pillY - 9}
                        width={pillWidth}
                        height={18}
                        rx={9}
                        fill={color}
                        opacity={0.14}
                      />
                      <text x={position.x} y={pillY + 3.5} textAnchor="middle" fontSize="9.5" fontWeight="800" fill={color}>
                        {branch}
                      </text>
                    </g>
                  )
                })}
                {hasHead ? (
                  <g>
                    <rect
                      x={position.x - 24}
                      y={position.y - R - 15 - branchesHere.length * 19 - 9}
                      width={48}
                      height={18}
                      rx={9}
                      fill="#0f172a"
                    />
                    <text
                      x={position.x}
                      y={position.y - R - 15 - branchesHere.length * 19 + 3.5}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="800"
                      fill="#ffffff"
                    >
                      HEAD
                    </text>
                  </g>
                ) : null}

                <circle cx={position.x} cy={position.y} r={R} fill={color} stroke="#ffffff" strokeWidth={2.5} />
                <text
                  x={position.x}
                  y={position.y + 3.5}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="700"
                  fontFamily="monospace"
                  fill="#ffffff"
                >
                  {commit.id}
                </text>
                <text x={position.x} y={position.y + R + 15} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#475569">
                  {truncate(commit.message, pillCount > 2 ? 13 : 16)}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-600">
        {lanes.map((lane) => (
          <span key={lane} className="inline-flex items-center gap-1">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: COLORS[laneIndex(lane) % COLORS.length] }}
              aria-hidden="true"
            />
            {lane}
            {state.tips[lane] ? <span className="font-mono font-normal text-slate-400">({state.tips[lane]})</span> : null}
          </span>
        ))}
        <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-slate-900 px-2 py-0.5 text-white">
          HEAD → {state.currentBranch}
        </span>
      </div>
      <p className="mt-1 text-[11px] text-slate-500">
        Cada círculo é um commit. As linhas mostram os pais, e as linhas tracejadas são merges com dois pais.
      </p>
    </div>
  )
}
