export type OvaConfig = {
  numero: number
  slug: string
  titulo: string
  tituloCurto: string
  subtitulo: string
  disciplina: string
  disciplinasVinculadas: string[]
  descricao: string
  objetivos: string[]
  publico: string
  categoria: string
  autor: {
    nome: string
    cargo: string
    instituicao: string
    campus: string
  }
  ano: number
  licencaConteudo: string
  licencaCodigo: string
  repoUrl: string
}

export const ovaConfig: OvaConfig = {
  numero: 28,
  slug: "ova-28-simulador-git-visual",
  titulo: "Linha do Tempo Visual do Git",
  tituloCurto: "Git Visual",
  subtitulo: "Execute comandos e veja o grafo de commits crescer em tempo real.",
  disciplina: "Engenharia de Software",
  disciplinasVinculadas: ["Engenharia de Software", "Programação"],
  descricao:
    "Painel interativo com comandos Git (init, add, commit, branch, checkout, merge) que desenha o grafo de commits em tempo real e explica o efeito de cada operação.",
  objetivos: [
    "Compreender o modelo de commits e histórico do Git.",
    "Diferenciar área de trabalho, stage e repositório.",
    "Criar ramificações e realizar merge.",
    "Interpretar um grafo de histórico de versões.",
  ],
  publico: 'Estudantes de 14 a 17 anos (Ensino Médio Técnico)',
  categoria: 'Produção Didático-Tecnológica / Objeto Virtual de Aprendizagem (OVA)',
  autor: {
    nome: "Douglas Barbosa Sousa",
    cargo: "Docente EBTT",
    instituicao: "Instituto Federal do Paraná (IFPR)",
    campus: "Campus Assis Chateaubriand",
  },
  ano: 2026,
  licencaConteudo: 'Creative Commons CC BY-NC-SA 4.0',
  licencaCodigo: 'MIT',
  repoUrl: "https://github.com/douglasou-prof/ova-28-simulador-git-visual",
}
