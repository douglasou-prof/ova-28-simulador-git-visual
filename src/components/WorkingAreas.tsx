import type { ReactNode } from 'react'
import { Database, FileCode, FilePen, FileText, FolderOpen, Layers } from 'lucide-react'
import { FILES, type FileStatus, type GitState } from './gitEngine'

const FILE_ICONS: Record<string, typeof FileText> = {
  'index.html': FileCode,
  'style.css': FileCode,
  'app.js': FileCode,
  'README.md': FileText,
}

const BADGES: Record<FileStatus | 'staged', { label: string; className: string }> = {
  untracked: { label: 'não rastreado', className: 'bg-amber-100 text-amber-800' },
  modified: { label: 'modificado', className: 'bg-rose-100 text-rose-700' },
  clean: { label: 'sem mudanças', className: 'bg-slate-100 text-slate-500' },
  staged: { label: 'no stage', className: 'bg-sky-100 text-sky-700' },
}

function Area({
  title,
  subtitle,
  icon,
  className,
  children,
}: {
  title: string
  subtitle: string
  icon: ReactNode
  className: string
  children: ReactNode
}) {
  return (
    <div className={`rounded-xl border p-3 ${className}`}>
      <p className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wide">
        {icon}
        {title}
      </p>
      <p className="text-[11px] opacity-70">{subtitle}</p>
      <div className="mt-2 space-y-1.5">{children}</div>
    </div>
  )
}

function EmptyArea({ text }: { text: string }) {
  return (
    <p className="rounded-lg border border-dashed border-slate-300 bg-white/60 px-2 py-3 text-center text-[11px] font-semibold text-slate-500">
      {text}
    </p>
  )
}

export function WorkingAreas({
  state,
  onEdit,
  lastEdited,
}: {
  state: GitState
  onEdit: (file: string) => void
  lastEdited: string | null
}) {
  const tip = state.tips[state.currentBranch] ?? null
  const head = state.commits.find((commit) => commit.id === tip) ?? null

  return (
    <div className="grid gap-3 md:grid-cols-3">
      <Area
        title="Área de trabalho"
        subtitle="Seus arquivos como estão agora"
        icon={<FolderOpen size={14} aria-hidden="true" />}
        className="border-slate-200 bg-slate-50 text-slate-700"
      >
        {FILES.map((file) => {
          const isStaged = state.staged.includes(file)
          const badge = BADGES[isStaged ? 'staged' : state.working[file]]
          const Icon = FILE_ICONS[file] ?? FileText
          return (
            <div
              key={file}
              className={`flex items-center gap-1.5 rounded-lg bg-white px-2 py-1.5 shadow-sm transition ${
                lastEdited === file ? 'ring-2 ring-brand-400' : ''
              }`}
            >
              <Icon size={14} className="shrink-0 text-slate-400" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] font-bold text-slate-700">{file}</span>
              <span className={`chip px-1.5 py-0.5 text-[9px] ${badge.className}`}>{badge.label}</span>
              <button
                type="button"
                onClick={() => onEdit(file)}
                aria-label={`Editar o arquivo ${file}`}
                title={`Editar ${file}`}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-md text-slate-400 transition hover:bg-brand-50 hover:text-brand-700"
              >
                <FilePen size={14} aria-hidden="true" />
              </button>
            </div>
          )
        })}
        <p className="text-[10px] leading-snug text-slate-500">
          Clique no ícone de caneta para simular uma edição no arquivo.
        </p>
      </Area>

      <Area
        title="Stage"
        subtitle="O que vai entrar no próximo commit"
        icon={<Layers size={14} aria-hidden="true" />}
        className="border-sky-200 bg-sky-50 text-sky-900"
      >
        {state.staged.length === 0 ? (
          <EmptyArea text="Vazio. Use git add <arquivo> ou git add ." />
        ) : (
          state.staged.map((file) => (
            <div
              key={file}
              className={`flex items-center gap-1.5 rounded-lg bg-white px-2 py-1.5 shadow-sm transition ${
                lastEdited === file ? 'ring-2 ring-brand-400' : ''
              }`}
            >
              <Layers size={13} className="shrink-0 text-sky-500" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] font-bold text-slate-700">{file}</span>
              <span className="chip bg-sky-100 px-1.5 py-0.5 text-[9px] text-sky-700">pronto</span>
            </div>
          ))
        )}
        <p className="text-[10px] leading-snug text-sky-800/70">
          O stage é uma área intermediária: o commit só salva o que está aqui.
        </p>
      </Area>

      <Area
        title="Repositório"
        subtitle={head ? `HEAD em ${head.id}` : 'Histórico de commits'}
        icon={<Database size={14} aria-hidden="true" />}
        className="border-emerald-200 bg-emerald-50 text-emerald-900"
      >
        {!state.initialized ? (
          <EmptyArea text="Rode git init para criar o repositório." />
        ) : head ? (
          <>
            <div className="rounded-lg bg-white px-2 py-1.5 shadow-sm">
              <p className="font-mono text-[11px] font-bold text-slate-700">
                {head.id} · {head.branch}
              </p>
              <p className="truncate text-[10px] text-slate-500">{head.message}</p>
            </div>
            {head.tree.map((file) => (
              <div
              key={file}
              className={`flex items-center gap-1.5 rounded-lg bg-white px-2 py-1.5 shadow-sm transition ${
                lastEdited === file ? 'ring-2 ring-brand-400' : ''
              }`}
            >
                <Database size={13} className="shrink-0 text-emerald-600" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate font-mono text-[11px] font-bold text-slate-700">{file}</span>
                <span className="chip bg-emerald-100 px-1.5 py-0.5 text-[9px] text-emerald-700">commitado</span>
              </div>
            ))}
          </>
        ) : (
          <EmptyArea text="Nenhum commit ainda. O repositório está vazio." />
        )}
        <p className="text-[10px] leading-snug text-emerald-800/70">
          Os commits ficam guardados na pasta .git e formam a linha do tempo.
        </p>
      </Area>
    </div>
  )
}
