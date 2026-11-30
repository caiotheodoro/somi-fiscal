import type { ArmKey, Verdict } from "./duelMath";

/**
 * All user-facing duel copy (pt-BR, matching <html lang="pt-BR">) in one place
 * so legal/product review can audit it. No number lives here: every figure the
 * panel shows is read from the replay artifact at render time.
 */

export const DUEL_TITLE = "Modelo × motor: duelo gravado";

export const DUEL_CAVEAT_LEAD = "Gravado, não ao vivo.";
export const DUEL_CAVEAT =
  "São execuções gravadas de um piloto de desenvolvimento, reproduzidas a partir de um artefato versionado. Nada neste painel é inferência ao vivo, e um punhado de exemplos reproduzidos não é uma nota de benchmark nem um resultado confirmatório.";

export const DUEL_UNEXPECTED_STATUS =
  "O artefato de replay traz um status inesperado; trate a procedência como não verificada.";

export const TALLY_NOTE = "A contagem cobre apenas os exemplos reproduzidos aqui.";
export const EMPTY_REPLAY_NOTE = "O artefato de replay não contém exemplos.";

export const ENGINE_LABEL = "Referência do motor";
export const ENGINE_SUB = "Saída determinística de referência do contabench para esta tarefa";
export const ENGINE_AMOUNT_NOTE = "Valor contra o qual as duas respostas são comparadas";

export const ARM_LABEL: Record<ArmKey, string> = {
  closed_book: "Sem consulta (closed-book)",
  oracle_statute: "Com texto legal (oracle-statute)",
};

export const ARM_SUB: Record<ArmKey, string> = {
  closed_book: "O modelo responde de memória, sem texto legal no prompt",
  oracle_statute: "O mesmo modelo, com o texto legal compilado incluído no prompt",
};

export const VERDICT_LABEL: Record<Verdict, string> = {
  exact: "Valor exato",
  off: "Valor errado",
  abstained: "Absteve-se",
  unparseable: "Saída não interpretável",
  no_prediction: "Sem valor",
};

export const ERROR_EXACT = "Igual ao motor neste exemplo, centavo a centavo";
export const ERROR_ABOVE = "Acima do valor do motor";
export const ERROR_BELOW = "Abaixo do valor do motor";

export const UNPARSEABLE_NOTE =
  "A saída gravada não pôde ser interpretada, então não há valor previsto. Saída malformada nunca é corrigida.";
export const ABSTAINED_NOTE = "O modelo se absteve de responder a esta tarefa.";
export const NO_PREDICTION_NOTE = "A saída gravada foi interpretada, mas não trouxe um valor utilizável.";
export const INCONSISTENT_NOTE =
  "O erro gravado não é igual à previsão menos a referência do motor. Exibido como gravado; trate esta linha como não verificada.";
export const EMPTY_RAW_NOTE = "A saída bruta gravada está vazia.";
export const RAW_REINDENT_NOTE = "Reindentada para leitura. O conteúdo não foi alterado.";
export const PROMPT_NOTE =
  "Este é o enunciado da tarefa. Cada braço o insere em seu próprio prompt completo, identificado pelo hash do prompt no respectivo cartão.";

export const L = {
  model: "Modelo",
  split: "Split",
  seed: "Seed",
  promptVariant: "Variante de prompt",
  replayArtifact: "Artefato do replay",
  examples: "Exemplos gravados",
  exact: "exatas",
  of: "de",
  asOf: "Data de referência",
  transactionValue: "Valor da operação",
  family: "Família da tarefa",
  exactError: "Erro exato",
  confidence: "Confiança declarada",
  promptHash: "Hash do prompt",
  output: "resultado",
  rawOutput: "Saída bruta do modelo",
  characters: "caracteres",
  taskPrompt: "Enunciado da tarefa e dados de entrada",
  engineBreakdown: (n: number) => `Detalhamento do motor (${n} campos)`,
  proofSteps: (n: number) => `Passos da prova e citações (${n})`,
  citedRules: (n: number, hit: number) => `Regras citadas pelo modelo (${n}; ${hit} constam na prova do motor)`,
  ownWorking: (n: number) => `Cálculo intermediário do modelo (${n} campos, como informado)`,
} as const;
