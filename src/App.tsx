import { useEffect, useRef, useState } from 'react'
import {
  Check,
  GitBranch,
  GitCommitHorizontal,
  ListChecks,
  Sparkles,
  Terminal,
  Trophy,
} from 'lucide-react'
import { Layout } from './components/Layout'
import {
  Card,
  Feedback,
  Progress,
  RestartButton,
  ScorePill,
  SectionTitle,
} from './components/ui'
import { ovaConfig } from './ova.config'
import {
  MISSIONS,
  execute,
  initialState,
  type ExecStatus,
  type GitState,
} from './components/gitEngine'
import { Terminal as TerminalPanel } from './components/Terminal'
import { CommitGraph } from './components/CommitGraph'
import { WorkingAreas } from './components/WorkingAreas'

type Explanation = { status: ExecStatus; text: string; completed: string[] }

const COMMAND_REFERENCE = [
  ['git init', 'cria o repositório .git'],
  ['git status', 'mostra área de trabalho, stage e histórico'],
  ['git add .', 'prepara todas as mudanças no stage'],
  ['git commit -m "msg"', 'salva um ponto no histórico'],
  ['git branch nome', 'cria um novo ponteiro para o commit atual'],
  ['git checkout nome', 'troca de branch (ou -b para criar e trocar)'],
  ['git merge nome', 'junta o histórico de outra branch na atual'],
  ['git log', 'mostra os commits mais recentes primeiro'],
]

export default function App() {
  const [state, setState] = useState<GitState>(() => initialState())
  const [lastEdited, setLastEdited] = useState<string | null>(null)
  const editTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (editTimer.current !== null) window.clearTimeout(editTimer.current)
    }
  }, [])

  const [explanation, setExplanation] = useState<Explanation>({
    status: 'info',
    text: 'Comece rodando git init. Você também pode usar os botões de comando rápido abaixo do terminal.',
    completed: [],
  })

  const doneCount = state.missions.filter(Boolean).length
  const score = doneCount * 10
  const tip = state.tips[state.currentBranch] ?? null

  const run = (command: string) => {
    const before = state.missions
    const result = execute(state, command)
    const completed = result.state.missions
      .map((done, index) => (done && !before[index] ? MISSIONS[index].title : null))
      .filter((title): title is string => Boolean(title))

    setState(result.state)
    setExplanation({ status: result.status, text: result.explanation, completed })
  }

  const editFile = (file: string) => {
    const status = state.working[file]
    const isStaged = state.staged.includes(file)

    setState((current) => {
      const next: GitState = {
        ...current,
        working: { ...current.working },
        log: [...current.log],
      }
      next.working[file] = status === 'untracked' ? 'untracked' : 'modified'
      next.log.push({
        kind: 'out',
        text:
          status === 'untracked'
            ? `Você editou ${file} (ainda não rastreado).`
            : `Você editou ${file}: agora ele está modificado.`,
      })
      return next
    })

    let text = `Você editou ${file}. Ele aparece como modificado na área de trabalho. Use git add ${file} para prepará-lo.`
    if (status === 'untracked') {
      text = `Você editou ${file}. Ele ainda é um arquivo novo (não rastreado): o primeiro commit vai criá-lo no repositório.`
    } else if (isStaged) {
      text = `Você editou ${file}. A versão que estava no stage ficou antiga: a edição está só na área de trabalho. Rode git add ${file} de novo para atualizar o stage.`
    }

    setExplanation({ status: 'info', text, completed: [] })
    setLastEdited(file)
    if (editTimer.current !== null) window.clearTimeout(editTimer.current)
    editTimer.current = window.setTimeout(() => setLastEdited(null), 2000)
  }

  const reiniciar = () => {
    setState(initialState())
    setLastEdited(null)
    setExplanation({
      status: 'info',
      text: 'Tudo zerado. Comece rodando git init e siga as missões na ordem.',
      completed: [],
    })
  }

  const feedbackStatus = explanation.status === 'ok' ? 'correct' : explanation.status === 'error' ? 'wrong' : 'info'
  const feedbackTitle =
    explanation.status === 'ok' ? 'Comando executado!' : explanation.status === 'error' ? 'Ops! Algo não funcionou' : 'Tudo certo'

  return (
    <Layout>
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <span className="chip bg-violet-100 text-violet-700">Bloco F · Engenharia de Software</span>
          <h2 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">{ovaConfig.tituloCurto}</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{ovaConfig.subtitulo}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ScorePill score={score} total={MISSIONS.length * 10} />
          <span className="chip bg-slate-100 text-slate-700">
            <GitBranch size={13} aria-hidden="true" /> {state.currentBranch}
          </span>
          <span className="chip bg-slate-100 text-slate-700">
            <GitCommitHorizontal size={13} aria-hidden="true" /> {state.commits.length} commit(s)
          </span>
          <RestartButton onClick={reiniciar} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.05fr_1fr]">
        <div className="space-y-4">
          <Card>
            <SectionTitle icon={<Terminal size={18} />} title="Terminal Git" hint="Digite um comando ou use os atalhos" />
            <TerminalPanel log={state.log} onRun={run} />
          </Card>

          <Card>
            <SectionTitle icon={<Sparkles size={18} />} title="O que aconteceu?" hint="Explicação do último comando" />
            <Feedback status={feedbackStatus} title={feedbackTitle}>
              <p>{explanation.text}</p>
              {explanation.completed.length > 0 ? (
                <p className="mt-2 flex flex-wrap items-center gap-1.5 rounded-lg bg-white/70 px-2 py-1.5 font-extrabold text-emerald-800">
                  <Trophy size={14} aria-hidden="true" /> Missão concluída: {explanation.completed.join(' · ')} (+
                  {explanation.completed.length * 10} pontos)
                </p>
              ) : null}
            </Feedback>
            <p className="mt-2 text-[11px] text-slate-500">
              Estado atual: <span className="font-bold text-slate-700">{state.initialized ? 'repositório iniciado' : 'repositório ainda não iniciado'}</span>{' '}
              · HEAD em{' '}
              <span className="font-mono font-bold text-slate-700">{tip ?? 'nenhum commit'}</span>
            </p>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <SectionTitle icon={<GitBranch size={18} />} title="Grafo de commits" hint="A linha do tempo desenhada em tempo real" />
            <CommitGraph state={state} />
          </Card>

          <Card>
            <SectionTitle icon={<ListChecks size={18} />} title="Missões guiadas" hint="Complete na ordem para ganhar 10 pontos cada" />
            <ol className="space-y-2">
              {MISSIONS.map((mission, index) => {
                const done = state.missions[index]
                return (
                  <li
                    key={mission.title}
                    className={`rounded-xl border px-3 py-2 ${
                      done ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-black ${
                          done ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {done ? <Check size={13} aria-hidden="true" /> : index + 1}
                      </span>
                      <div>
                        <p className={`text-xs font-extrabold ${done ? 'text-emerald-900' : 'text-slate-800'}`}>
                          {mission.title}
                        </p>
                        {!done ? <p className="text-[11px] leading-snug text-slate-500">{mission.hint}</p> : null}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
            <div className="mt-3">
              <Progress value={doneCount} max={MISSIONS.length} label="Missões concluídas" />
            </div>
          </Card>

          <Card>
            <SectionTitle icon={<GitCommitHorizontal size={18} />} title="Comandos suportados" hint="Todos simulados no navegador" />
            <dl className="space-y-1.5">
              {COMMAND_REFERENCE.map(([command, description]) => (
                <div key={command} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <dt className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                    {command}
                  </dt>
                  <dd className="text-[11px] text-slate-500">{description}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      </div>

      <Card className="mt-4">
        <SectionTitle
          icon={<GitCommitHorizontal size={18} />}
          title="As três áreas do Git"
          hint="Área de trabalho → stage → repositório"
        />
        <WorkingAreas state={state} onEdit={editFile} lastEdited={lastEdited} />
      </Card>
    </Layout>
  )
}
