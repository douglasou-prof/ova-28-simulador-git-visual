export const FILES = ['index.html', 'style.css', 'app.js', 'README.md'] as const
export type FileName = (typeof FILES)[number]
export type FileStatus = 'untracked' | 'modified' | 'clean'

export type GitCommit = {
  id: string
  message: string
  branch: string
  parents: string[]
  /** Arquivos alterados neste commit. */
  files: string[]
  /** Todos os arquivos que existem no repositório neste commit. */
  tree: string[]
  mergeOf?: string
}

export type LogKind = 'cmd' | 'out' | 'err' | 'ok'
export type LogLine = { kind: LogKind; text: string }

export type GitState = {
  initialized: boolean
  currentBranch: string
  branches: string[]
  tips: Record<string, string | null>
  commits: GitCommit[]
  working: Record<string, FileStatus>
  staged: string[]
  missions: boolean[]
  log: LogLine[]
}

export type ExecStatus = 'ok' | 'info' | 'error'
export type ExecResult = { state: GitState; explanation: string; status: ExecStatus }

export const MISSIONS = [
  {
    title: 'Iniciar o repositório',
    hint: 'Rode git init para criar o repositório .git na pasta do projeto.',
  },
  {
    title: 'Fazer o primeiro commit',
    hint: 'Use git add . para preparar os arquivos e git commit -m "primeiro commit" para salvar.',
  },
  {
    title: 'Criar a branch feature',
    hint: 'Rode git branch feature. A branch nova nasce apontando para o commit atual.',
  },
  {
    title: 'Commitar na branch feature',
    hint: 'Faça git checkout feature, edite um arquivo, use git add . e commit.',
  },
  {
    title: 'Voltar à main e fazer o merge',
    hint: 'Rode git checkout main e depois git merge feature. Se a main não tiver commits novos, o Git faz fast-forward; commite na main antes para ver um commit de merge.',
  },
]

const WELCOME = 'Bem-vindo ao terminal do Git Visual! Digite um comando ou use os botões abaixo.'

export function initialState(): GitState {
  return {
    initialized: false,
    currentBranch: 'main',
    branches: [],
    tips: {},
    commits: [],
    working: { 'index.html': 'untracked', 'style.css': 'untracked', 'app.js': 'untracked', 'README.md': 'untracked' },
    staged: [],
    missions: MISSIONS.map(() => false),
    log: [{ kind: 'out', text: WELCOME }],
  }
}

function clone(state: GitState): GitState {
  return {
    ...state,
    branches: [...state.branches],
    tips: { ...state.tips },
    commits: [...state.commits],
    working: { ...state.working },
    staged: [...state.staged],
    missions: [...state.missions],
    log: [...state.log],
  }
}

function randomHash(commits: GitCommit[]): string {
  const used = new Set(commits.map((commit) => commit.id))
  let id = ''
  do {
    id = Math.floor(Math.random() * 0xffff)
      .toString(16)
      .padStart(4, '0')
  } while (used.has(id))
  return id
}

function fail(next: GitState, message: string, explanation?: string): ExecResult {
  next.log.push({ kind: 'err', text: message })
  return { state: next, explanation: explanation ?? message, status: 'error' }
}

function evaluateMissions(state: GitState): boolean[] {
  const missions = [...state.missions]
  if (state.initialized) missions[0] = true
  if (missions[0] && state.commits.length > 0) missions[1] = true
  if (missions[1] && state.branches.includes('feature')) missions[2] = true
  if (missions[2] && state.commits.some((commit) => commit.branch === 'feature')) missions[3] = true
  if (
    missions[3] &&
    state.currentBranch === 'main' &&
    (state.tips.main === state.tips.feature || state.commits.some((commit) => commit.mergeOf === 'feature'))
  ) {
    missions[4] = true
  }
  return missions
}

function finish(next: GitState, explanation: string, status: ExecStatus = 'ok'): ExecResult {
  next.missions = evaluateMissions(next)
  return { state: next, explanation, status }
}

function isAncestor(commits: GitCommit[], ancestorId: string, descendantId: string): boolean {
  if (ancestorId === descendantId) return true
  const byId = new Map(commits.map((commit) => [commit.id, commit]))
  const stack = [descendantId]
  const seen = new Set<string>()
  while (stack.length > 0) {
    const id = stack.pop()
    if (!id || seen.has(id)) continue
    seen.add(id)
    const commit = byId.get(id)
    if (!commit) continue
    for (const parent of commit.parents) {
      if (parent === ancestorId) return true
      stack.push(parent)
    }
  }
  return false
}

function unquote(token: string): string {
  return token.replace(/^"/, '').replace(/"$/, '')
}

function validBranchName(name: string): boolean {
  return /^[A-Za-z0-9._/-]+$/.test(name) && !name.startsWith('-')
}

function statusLines(state: GitState): LogLine[] {
  const lines: LogLine[] = [{ kind: 'out', text: `No ramo ${state.currentBranch}` }]
  const tip = state.tips[state.currentBranch] ?? null
  if (!tip) lines.push({ kind: 'out', text: 'Ainda não há commits neste ramo.' })

  if (state.staged.length > 0) {
    lines.push({ kind: 'out', text: 'Mudanças a serem commitadas:' })
    for (const file of state.staged) {
      const isNew = !state.commits.some((commit) => commit.tree.includes(file))
      lines.push({ kind: 'out', text: `  ${isNew ? 'novo arquivo' : 'modificado'}: ${file}` })
    }
  }

  const unstaged = FILES.filter((file) => state.working[file] === 'modified')
  const untracked = FILES.filter((file) => state.working[file] === 'untracked' && !state.staged.includes(file))

  if (unstaged.length > 0) {
    lines.push({ kind: 'out', text: 'Mudanças não preparadas:' })
    for (const file of unstaged) lines.push({ kind: 'out', text: `  modificado: ${file}` })
  }

  if (untracked.length > 0) {
    lines.push({ kind: 'out', text: 'Arquivos não rastreados:' })
    for (const file of untracked) lines.push({ kind: 'out', text: `  ${file}` })
  }

  if (state.staged.length === 0 && unstaged.length === 0 && untracked.length === 0) {
    lines.push({ kind: 'out', text: 'Nada para commitar: a árvore de trabalho está limpa.' })
  }

  return lines
}

function listBranches(state: GitState): LogLine[] {
  return state.branches.map((branch) => {
    const tip = state.tips[branch]
    return {
      kind: 'out',
      text: `${branch === state.currentBranch ? '* ' : '  '}${branch}${tip ? ` (${tip})` : ' (sem commits)'}`,
    }
  })
}

function checkout(next: GitState, name: string): ExecResult {
  if (!next.branches.includes(name)) {
    return fail(
      next,
      `A branch '${name}' não existe. Crie com git branch ${name} ou confira o nome.`,
      `Não encontrei a branch '${name}'. Use git branch ${name} para criá-la antes de trocar.`,
    )
  }
  if (name === next.currentBranch) {
    next.log.push({ kind: 'out', text: `Você já está na branch '${name}'.` })
    return finish(next, `Você já estava na branch ${name}; nada mudou.`, 'info')
  }
  next.currentBranch = name
  const tip = next.tips[name]
  next.log.push({ kind: 'out', text: `Trocado para a branch '${name}'.` })
  return finish(
    next,
    `O HEAD agora aponta para a branch ${name}${
      tip ? `, no commit ${tip}` : ' (ela ainda não tem commits)'
    }. A área de trabalho e o stage continuam como estavam.`,
  )
}

function createBranch(next: GitState, name: string, switchTo: boolean): ExecResult {
  if (!validBranchName(name)) {
    return fail(next, `'${name}' não é um nome de branch válido. Use letras, números, pontos, barras ou hífens.`)
  }
  if (next.branches.includes(name)) {
    return fail(next, `A branch '${name}' já existe.`, `A branch ${name} já existe; escolha outro nome.`)
  }
  const tip = next.tips[next.currentBranch] ?? null
  if (!tip) {
    return fail(
      next,
      'Ainda não há commits: crie o primeiro commit antes de abrir uma branch.',
      'Uma branch é um ponteiro para um commit. Sem nenhum commit, não há para onde apontar: faça o primeiro commit antes.',
    )
  }
  next.branches.push(name)
  next.tips[name] = tip
  if (switchTo) next.currentBranch = name
  next.log.push({
    kind: 'out',
    text: switchTo ? `Branch '${name}' criada e selecionada (${tip}).` : `Branch '${name}' criada apontando para ${tip}.`,
  })
  return finish(
    next,
    switchTo
      ? `git checkout -b ${name} criou a branch e já trocou para ela. O HEAD aponta para ${tip}.`
      : `git branch ${name} criou um novo ponteiro para o commit ${tip}. Você continua na branch ${next.currentBranch} até usar git checkout ${name}.`,
  )
}

export function execute(prev: GitState, raw: string): ExecResult {
  const input = raw.trim().replace(/\s+/g, ' ')
  if (!input) return { state: prev, explanation: 'Digite um comando para continuar.', status: 'info' }

  const next = clone(prev)
  next.log.push({ kind: 'cmd', text: input })

  const tokens = input.match(/"[^"]*"|\S+/g) ?? []
  const command = tokens[0]
  const sub = tokens[1]

  if (command !== 'git') {
    return fail(
      next,
      `${command}: comando não encontrado. Todos os comandos daqui começam com "git".`,
      `O terminal só entende comandos Git nesta simulação. Comece com git init ou digite git help.`,
    )
  }

  if (!sub) {
    return fail(next, 'git: faltou o comando. Tente git init, git status ou git help.')
  }

  if (sub === 'init') {
    if (next.initialized) {
      next.log.push({ kind: 'out', text: 'Reinicializado o repositório Git existente em /home/aluno/projeto/.git/' })
      return finish(next, 'O repositório já estava iniciado. Nada mudou.', 'info')
    }
    next.initialized = true
    next.currentBranch = 'main'
    next.branches = ['main']
    next.tips = { main: null }
    next.log.push({ kind: 'out', text: 'Repositório Git vazio inicializado em /home/aluno/projeto/.git/' })
    return finish(
      next,
      'git init criou a pasta oculta .git, onde o Git guarda o histórico. A branch principal nasceu como main, ainda sem commits.',
    )
  }

  if (sub === 'help') {
    next.log.push({
      kind: 'out',
      text: 'Comandos: git init · git status · git add <arquivo|.> · git commit -m "msg" · git branch <nome> · git checkout <nome> · git switch <nome> · git merge <nome> · git log',
    })
    return finish(
      next,
      'Use git status para ver a área de trabalho e o stage, git add para preparar arquivos e git commit para salvar um ponto no histórico.',
      'info',
    )
  }

  if (!next.initialized) {
    return fail(
      next,
      `fatal: não é um repositório git (dica: rode git init antes de usar git ${sub}).`,
      'Antes de qualquer comando, o projeto precisa virar um repositório. Rode git init.',
    )
  }

  if (sub === 'status') {
    const lines = statusLines(next)
    next.log.push(...lines)
    return finish(
      next,
      'git status compara a área de trabalho, o stage e o último commit. Arquivos modificados aparecem em vermelho, arquivos no stage em verde.',
      'info',
    )
  }

  if (sub === 'add') {
    const target = tokens[2]
    if (!target) {
      return fail(next, 'Nada especificado. Use git add <arquivo> ou git add .', 'Diga qual arquivo preparar ou use git add . para todos.')
    }

    if (target === '.') {
      let count = 0
      for (const file of FILES) {
        if (next.working[file] === 'clean') continue
        if (!next.staged.includes(file)) next.staged.push(file)
        next.working[file] = 'clean'
        count += 1
      }
      next.log.push({ kind: 'out', text: `${count} arquivo(s) adicionado(s) ao stage.` })
      if (count === 0) {
        return finish(next, 'Nada para adicionar: todos os arquivos já estavam no stage ou sem mudanças.', 'info')
      }
      return finish(
        next,
        `git add . copiou ${count} arquivo(s) da área de trabalho para o stage. Nada foi salvo no histórico ainda: só o commit cria um ponto na linha do tempo.`,
      )
    }

    if (!FILES.includes(target as FileName)) {
      return fail(
        next,
        `caminho especificado não corresponde a nenhum arquivo: ${target}`,
        `Os arquivos do projeto são: ${FILES.join(', ')}. Use um deles ou git add .`,
      )
    }

    if (next.working[target] === 'clean') {
      if (next.staged.includes(target)) {
        next.log.push({ kind: 'out', text: `${target} já está no stage.` })
        return finish(next, `${target} já estava preparado no stage.`, 'info')
      }
      next.log.push({ kind: 'out', text: `Nada para adicionar: ${target} não tem mudanças.` })
      return finish(next, `${target} não tem mudanças para adicionar. Edite o arquivo primeiro.`, 'info')
    }

    if (!next.staged.includes(target)) next.staged.push(target)
    next.working[target] = 'clean'
    next.log.push({ kind: 'out', text: `${target} adicionado ao stage.` })
    return finish(
      next,
      `git add ${target} preparou a versão atual do arquivo no stage. Ele ainda não faz parte do histórico: falta o commit.`,
    )
  }

  if (sub === 'commit') {
    if (tokens[2] !== '-m') {
      return fail(
        next,
        'fatal: faltou a mensagem. Use git commit -m "sua mensagem".',
        'Todo commit precisa de uma mensagem curta explicando o que mudou. Use git commit -m "sua mensagem".',
      )
    }
    const message = tokens
      .slice(3)
      .map(unquote)
      .join(' ')
      .trim()
    if (!message) {
      return fail(next, 'fatal: a mensagem do commit não pode ficar vazia.', 'Escreva algo entre as aspas: git commit -m "primeiro commit".')
    }
    if (next.staged.length === 0) {
      return fail(
        next,
        'Nada para commit: use git add primeiro.',
        'O commit salva o que está no stage. Se você acabou de commitar, edite um arquivo com o botão de caneta e rode git add . antes de commitar de novo.',
      )
    }

    const tip = next.tips[next.currentBranch] ?? null
    const id = randomHash(next.commits)
    const files = [...next.staged]
    const parentTree = tip ? (next.commits.find((commit) => commit.id === tip)?.tree ?? []) : []
    const tree = Array.from(new Set([...parentTree, ...files]))
    next.commits.push({
      id,
      message,
      branch: next.currentBranch,
      parents: tip ? [tip] : [],
      files,
      tree,
    })
    next.tips[next.currentBranch] = id
    next.staged = []

    next.log.push({ kind: 'ok', text: `[${next.currentBranch} ${id}] ${message}` })
    next.log.push({ kind: 'out', text: `  ${files.length} arquivo(s) alterado(s)` })

    const pending = FILES.filter((file) => next.working[file] === 'modified')
    return finish(
      next,
      `Commit ${id} criado na branch ${next.currentBranch}${tip ? `, com o pai ${tip}` : ', sem pai: é o commit inicial'}. O ponteiro da branch e o HEAD agora apontam para ele. O stage ficou vazio.${
        pending.length > 0 ? ` Ainda há mudanças fora do commit: ${pending.join(', ')}.` : ''
      }`,
    )
  }

  if (sub === 'branch') {
    const name = tokens[2]
    if (!name) {
      const lines = listBranches(next)
      next.log.push(...lines)
      return finish(next, 'git branch sem nome lista as branches. O asterisco mostra a branch atual.', 'info')
    }
    return createBranch(next, name, false)
  }

  if (sub === 'checkout' || sub === 'switch') {
    const createFlag = sub === 'checkout' ? '-b' : '-c'
    if (tokens[2] === createFlag) {
      const name = tokens[3]
      if (!name) return fail(next, `faltou o nome da branch. Use git ${sub} ${createFlag} <nome>.`)
      return createBranch(next, name, true)
    }
    const name = tokens[2]
    if (!name) return fail(next, `faltou o nome da branch. Use git ${sub} <nome>.`)
    return checkout(next, name)
  }

  if (sub === 'merge') {
    const name = tokens[2]
    if (!name) return fail(next, 'faltou a branch que deve ser mesclada. Use git merge <nome>.')
    if (!next.branches.includes(name)) {
      return fail(next, `A branch '${name}' não existe.`, `Não encontrei a branch ${name}. Confira o nome com git branch.`)
    }
    if (name === next.currentBranch) {
      return fail(next, `Não é possível fazer merge da branch '${name}' nela mesma.`, 'Escolha outra branch para mesclar na atual.')
    }

    const currentTip = next.tips[next.currentBranch] ?? null
    const targetTip = next.tips[name] ?? null
    if (!targetTip) {
      return fail(next, `A branch '${name}' ainda não tem commits.`, 'Faça pelo menos um commit na branch antes de mesclar.')
    }
    if (!currentTip) {
      return fail(next, `A branch atual (${next.currentBranch}) ainda não tem commits.`)
    }

    if (targetTip === currentTip || isAncestor(next.commits, targetTip, currentTip)) {
      next.log.push({ kind: 'out', text: 'Já está atualizado (Already up to date).' })
      return finish(
        next,
        `A branch ${next.currentBranch} já contém todos os commits da branch ${name}. Nada a fazer.`,
        'info',
      )
    }

    if (isAncestor(next.commits, currentTip, targetTip)) {
      next.tips[next.currentBranch] = targetTip
      next.log.push({ kind: 'out', text: `Atualização rápida: ${next.currentBranch} avançou para ${targetTip}.` })
      return finish(
        next,
        `Fast-forward: como a ${next.currentBranch} não tinha commits novos, o Git só avançou o ponteiro dela até ${targetTip}. Não foi criado um commit de merge. Para ver um commit de junção, crie um commit na ${next.currentBranch} antes do próximo merge.`,
      )
    }

    const currentCommit = next.commits.find((commit) => commit.id === currentTip)
    const targetCommit = next.commits.find((commit) => commit.id === targetTip)
    const files = Array.from(new Set([...(currentCommit?.files ?? []), ...(targetCommit?.files ?? [])]))
    const tree = Array.from(new Set([...(currentCommit?.tree ?? []), ...(targetCommit?.tree ?? [])]))
    const id = randomHash(next.commits)
    next.commits.push({
      id,
      message: `Merge branch '${name}'`,
      branch: next.currentBranch,
      parents: [currentTip, targetTip],
      files,
      tree,
      mergeOf: name,
    })
    next.tips[next.currentBranch] = id
    next.log.push({ kind: 'ok', text: `Merge feito: commit ${id} com dois pais (${currentTip} e ${targetTip}).` })
    return finish(
      next,
      `O Git criou o commit de merge ${id}, com dois pais: ${currentTip} (${next.currentBranch}) e ${targetTip} (${name}). Agora a ${next.currentBranch} contém o histórico das duas branches, e o grafo mostra as trilhas se encontrando.`,
    )
  }

  if (sub === 'log') {
    if (next.commits.length === 0) {
      next.log.push({ kind: 'out', text: 'Ainda não há commits para mostrar.' })
      return finish(next, 'O histórico está vazio: faça o primeiro commit.', 'info')
    }
    const lines: LogLine[] = []
    for (const commit of [...next.commits].reverse()) {
      const branchesHere = next.branches.filter((branch) => next.tips[branch] === commit.id)
      const decorations = branchesHere.map((branch) => (branch === next.currentBranch ? `HEAD -> ${branch}` : branch))
      lines.push({
        kind: 'out',
        text: `commit ${commit.id}${decorations.length > 0 ? ` (${decorations.join(', ')})` : ''}`,
      })
      lines.push({ kind: 'out', text: `    ${commit.message}` })
      lines.push({ kind: 'out', text: '' })
    }
    next.log.push(...lines)
    return finish(
      next,
      'git log lista os commits do mais recente para o mais antigo. Cada hash é um ponto salvo; os ponteiros de branch e o HEAD aparecem entre parênteses.',
      'info',
    )
  }

  return fail(
    next,
    `git: '${sub}' não é um comando suportado nesta simulação.`,
    'Comandos disponíveis: init, status, add, commit, branch, checkout, switch, merge, log e help.',
  )
}
