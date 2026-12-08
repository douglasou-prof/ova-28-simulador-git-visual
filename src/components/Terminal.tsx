import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Play, TerminalSquare } from 'lucide-react'
import type { LogLine } from './gitEngine'

const QUICK_COMMANDS = [
  { label: 'git init', command: 'git init' },
  { label: 'git status', command: 'git status' },
  { label: 'git add .', command: 'git add .' },
  { label: 'commit', command: 'git commit -m "primeiro commit"' },
  { label: 'branch feature', command: 'git branch feature' },
  { label: 'checkout feature', command: 'git checkout feature' },
  { label: 'commit na feature', command: 'git commit -m "nova funcionalidade"' },
  { label: 'checkout main', command: 'git checkout main' },
  { label: 'merge feature', command: 'git merge feature' },
  { label: 'git log', command: 'git log' },
]

const LINE_STYLES: Record<LogLine['kind'], string> = {
  cmd: 'text-slate-100',
  out: 'text-slate-300',
  err: 'text-rose-400',
  ok: 'text-emerald-400',
}

export function Terminal({ log, onRun }: { log: LogLine[]; onRun: (command: string) => void }) {
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const element = scrollRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [log])

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = input.trim()
    if (!value) return
    onRun(value)
    setInput('')
  }

  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-inner">
        <div className="flex items-center gap-2 border-b border-slate-800 px-3 py-2">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
          <span className="ml-2 flex items-center gap-1.5 font-mono text-[11px] font-bold text-slate-400">
            <TerminalSquare size={12} aria-hidden="true" />
            terminal · projeto-ifpr
          </span>
        </div>

        <div
          ref={scrollRef}
          className="h-60 space-y-0.5 overflow-y-auto p-3 font-mono text-[11.5px] leading-relaxed sm:h-72 sm:text-xs"
          role="log"
          aria-live="polite"
          aria-label="Histórico do terminal"
        >
          {log.map((line, index) => (
            <p key={index} className={`whitespace-pre-wrap break-words ${LINE_STYLES[line.kind]}`}>
              {line.kind === 'cmd' ? (
                <>
                  <span className="text-emerald-400">aluno@ifpr</span>
                  <span className="text-slate-500">:</span>
                  <span className="text-sky-400">~/projeto</span>
                  <span className="text-slate-500">$ </span>
                  {line.text}
                </>
              ) : (
                line.text || '\u00A0'
              )}
            </p>
          ))}
        </div>

        <form onSubmit={submit} className="flex items-center gap-2 border-t border-slate-800 p-2">
          <span className="hidden shrink-0 font-mono text-[11px] text-emerald-400 sm:inline" aria-hidden="true">
            aluno@ifpr:~/projeto$
          </span>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            className="min-h-[40px] min-w-0 flex-1 rounded-lg bg-slate-900 px-3 font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-400"
            placeholder="digite um comando git…"
            aria-label="Comando Git"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          <button
            type="submit"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg bg-brand-600 px-3 text-xs font-extrabold text-white transition hover:bg-brand-700 active:scale-[0.98]"
            aria-label="Executar comando"
          >
            <Play size={13} aria-hidden="true" />
            Executar
          </button>
        </form>
      </div>

      <div className="mt-3">
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">Comandos rápidos</p>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_COMMANDS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onRun(item.command)}
              title={item.command}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-[11px] font-bold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
