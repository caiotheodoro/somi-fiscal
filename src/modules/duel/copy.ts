import type { ArmKey, Verdict } from "./duelMath";
import type { DerivedNote } from "./provenance";

/**
 * All user-facing duel copy (pt-BR, matching <html lang="pt-BR">) in one place
 * so legal/product review can audit it. No number lives here: every figure the
 * panel shows is read from the replay artifact at render time.
 *
 * Voice: plain and exact, sentence case, no exclamation marks, no hype.
 */

export const DUEL_TITLE = "Modelo × motor: duelo gravado";

export const DUEL_CAVEAT_LEAD = "Gravado, não ao vivo.";
export const DUEL_CAVEAT =
  "São execuções gravadas de um piloto de desenvolvimento, reproduzidas a partir de um artefato versionado. Este painel não chama modelo algum: mostra o registro gravado, não inferência ao vivo. Poucos exemplos reproduzidos não são nota de benchmark nem resultado confirmatório.";
export const DUEL_REFERENCE_NOTE =
  "A referência é a saída determinística do contabench sob as premissas de cada tarefa. Ela não é parecer jurídico nem a única leitura possível da lei; onde o artefato registra uma premissa contestável, a anotação aparece junto ao exemplo.";

export const DUEL_UNEXPECTED_STATUS =
  "O artefato de replay traz um status inesperado; trate a procedência como não verificada.";

export const EMPTY_REPLAY_NOTE = "O artefato de replay não contém exemplos.";
export const NOT_IN_ARTIFACT = "não consta no artefato";

/* Provenance block */
export const PROVENANCE_HEADING = "Procedência";
export const RUN_DATE_ABSENT_NOTE =
  "O artefato não registra a data das execuções. Sem esse campo, a data não é exibida nem estimada.";

/* Metric block: strict first, tolerance labelled, columns are disjoint and add up to n */
export const METRIC_HEADING = "Contagem por braço";
export const METRIC_SCOPE = "Recorte";
export const METRIC_STRICT = "Exato ao centavo";
export const METRIC_STRICT_HINT = "Exato ao centavo é a métrica estrita: nenhum centavo de diferença contra a referência do motor.";
export const METRIC_TOLERANCE = (tol: string) => `Não exato, dentro de ± ${tol}`;
export const METRIC_TOLERANCE_HINT = (tol: string, field: string) =>
  `A tolerância de ${tol} vem do artefato (${field}). Respostas dentro dela não são iguais ao motor e ficam em coluna própria, fora da contagem estrita.`;
export const METRIC_NO_TOLERANCE =
  "Este artefato não declara tolerância de pontuação. Só a contagem estrita é exibida.";
export const METRIC_WRONG = "Errado";
export const METRIC_NO_VALUE = "Sem valor comparável";
export const METRIC_NO_VALUE_HINT = "Sem valor comparável: saída não interpretável, abstenção ou resposta sem valor.";
export const METRIC_TOTAL = "Itens";
export const TALLY_NOTE =
  "São contagens sobre exemplos de desenvolvimento. Os exemplos exibidos são um recorte mais difícil que o conjunto completo de origem; não são a nota do modelo no benchmark nem resultado confirmatório.";
export const SCOPE_DISPLAYED = "Exemplos exibidos";
export const SCOPE_DISPLAYED_HINT = "Contado nesta tela a partir das linhas do artefato.";
export const SCOPE_TIER = (tier: string) => `Camada: ${tier}`;
export const SCOPE_POOL = "Conjunto completo de origem";
export const SCOPE_RECORDED_HINT = "Contagem gravada no artefato pelo exportador.";
export const TALLY_MISMATCH_NOTE =
  "A contagem gravada no artefato para os exemplos exibidos difere da contagem feita nesta tela. Trate as contagens como não verificadas.";
export const PRIMARY_METRIC_NOTE = "Métrica principal declarada no artefato";
export const ARTIFACT_NOTE_LABEL = "Nota do artefato";

/* Run dates */
export const RUN_DATE_NOT_RECORDED = "não registrada na origem";
export const RUN_DATE_NOTE_SUMMARY = "O que o artefato diz sobre datas de execução";
export const COMMIT_BOUNDS_LABEL = "Limites por commit";
export const COMMIT_BOUNDS_NOTE =
  "Datas de commit do arquivo de respostas no contabench. Delimitam a coleta; não são datas de execução.";
export const COMMIT_FIRST = "primeiro";
export const COMMIT_LAST = "último";

/* Prompt reproduction */
export const PROMPT_REPRO_LABEL = "Hashes de prompt";
export const PROMPT_REPRO_VERIFIED = (n: number | null) =>
  n === null ? "recalculados na exportação" : `${n} recalculados na exportação`;
export const PROMPT_REPRO_NOT_VERIFIED = "não verificados na exportação";
export const PROMPT_REPRO_FROM = "a partir de";
export const PROMPT_HASH_NOTE_MATERIALS =
  "O hash identifica o prompt completo enviado ao modelo (prompt de sistema e prompt do braço), não só o enunciado. O texto necessário para recalculá-lo é publicado em";
export const PROMPT_REPRO_LIMIT =
  "Recalcular o hash mostra que o texto publicado é o texto usado no cálculo do hash na execução. Não prova o que o provedor do modelo recebeu ou devolveu.";

/** Title shown for the scenario-premise credit rule in the engine proof, in place of the bare citation. */
export const PREMISE_PROOF_TITLE =
  "Crédito condicionado à extinção do débito anterior. É premissa do cenário, não split payment em operação";

export const ENGINE_LABEL = "Referência do motor";
export const ENGINE_SUB = "Saída determinística de referência do contabench para esta tarefa";
export const ENGINE_AMOUNT_NOTE = "Valor contra o qual as duas respostas são comparadas";

export const ARM_LABEL: Record<ArmKey, string> = {
  closed_book: "Sem consulta (closed-book)",
  oracle_statute: "Com texto legal (oracle-statute)",
};

export const ARM_SHORT: Record<ArmKey, string> = {
  closed_book: "Sem consulta",
  oracle_statute: "Com texto legal",
};

export const ARM_SUB: Record<ArmKey, string> = {
  closed_book: "O modelo responde de memória, sem texto legal no prompt",
  oracle_statute: "O mesmo modelo, com o texto legal compilado incluído no prompt",
};

export const VERDICT_LABEL: Record<Verdict, string> = {
  exact: "Exato ao centavo",
  within_tolerance: "Não exato; dentro da tolerância",
  off: "Valor errado",
  abstained: "Absteve-se",
  unparseable: "Saída não interpretável",
  no_prediction: "Sem valor",
};

export const ERROR_EXACT = "Igual ao valor do motor neste exemplo, sem diferença de centavo";
export const ERROR_ABOVE = "Acima do valor do motor";
export const ERROR_BELOW = "Abaixo do valor do motor";

export const TOLERANCE_INSIDE = "Dentro";
export const TOLERANCE_INSIDE_NOT_EXACT = "Dentro, mas não exato ao centavo";
export const TOLERANCE_OUTSIDE = "Fora";

export const UNPARSEABLE_NOTE =
  "A saída gravada não pôde ser interpretada, então não há valor previsto. Saída malformada nunca é corrigida.";
export const ABSTAINED_NOTE = "O modelo se absteve de responder a esta tarefa.";
export const NO_PREDICTION_NOTE = "A saída gravada foi interpretada, mas não trouxe um valor utilizável.";
export const INCONSISTENT_NOTE =
  "O erro gravado não é igual à previsão menos a referência do motor. Exibido como gravado; trate esta linha como não verificada.";
export const EMPTY_RAW_NOTE = "A saída bruta gravada está vazia.";
export const RAW_REINDENT_NOTE = "Reindentada para leitura. O conteúdo não foi alterado.";
export const RAW_AS_RECORDED_NOTE = "Exibida como gravada, sem correção.";
export const PROMPT_NOTE =
  "Este é o enunciado da tarefa. Cada braço o insere em seu próprio prompt completo, identificado pelo hash do prompt no respectivo cartão.";
export const PROMPT_HASH_NOTE =
  "O hash identifica o prompt completo enviado ao modelo, não só o enunciado. Ele só pode ser recalculado a partir desta tela se o texto completo do prompt constar nos campos gravados do braço.";
export const CONFIDENCE_NOTE = "Autodeclarada pelo modelo; não é probabilidade calibrada.";

/* Annotations */
export const ANNOTATIONS_HEADING = "Anotações de curadoria";
export const ANNOTATIONS_SOURCE_NOTE = "Lidas do artefato e exibidas como gravadas.";
export const LEGAL_HEADING = "Contestabilidade jurídica";
export const LEGAL_SOURCE_NOTE =
  "O valor do motor neste exemplo depende de uma premissa que pode ser contestada. As notas abaixo foram gravadas no artefato e são exibidas como estão. Não são parecer jurídico, e a referência não deve ser lida como lei assentada.";
export const FLAG_ONLY_NOTE = "Marcado no artefato, sem texto.";
export const DERIVED_HEADING = "Observações derivadas dos dados";
export const DERIVED_SOURCE_NOTE =
  "Calculadas nesta tela a partir dos campos do exemplo. Não são anotações do artefato nem revisão jurídica.";
export const REPLAY_CURATION_HEADING = "Curadoria e seleção dos exemplos";
export const SELECTION_RULE_LABEL = "Regra de seleção";
export const CURATION_HEADING = "Curadoria deste exemplo";
export const TIER_LABEL_HEADING = "Camada";
export const REVIEWED_LABEL = "Revisão por profissional tributário";
export const REVIEWED_VALUE = (v: boolean) => (v ? "sim" : "não");
export const FLAGS_SUMMARY = (n: number) => `Marcadores mecânicos (${n})`;
export const FLAGS_NOTE =
  "Leituras mecânicas da saída do motor e dos dados do enunciado, gravadas pelo exportador. Não são conclusões jurídicas.";
export const CURATION_REST_SUMMARY = (n: number) => `Outros campos de curadoria (${n})`;
export const NO_DEFINITION = "sem definição no artefato";

/** pt-BR names for the tier codes the current artifact uses; an unknown code is shown as written. */
export const TIER_LABEL: Record<string, string> = {
  primary: "Principal",
  contestable_premise: "Premissa contestável",
  low_information: "Baixo valor informativo",
};

export const FINISH_LENGTH_NOTE =
  "O provedor encerrou a geração por limite de tokens (finish_reason length). A saída ficou como foi gravada.";
export const RAW_TRUNCATED_NOTE = "A saída bruta foi cortada pelo exportador para exibição; o texto abaixo não é a saída inteira.";
export const FLAGS_DISAGREE_NOTE =
  "Os campos centavo_exact ou within_tolerance gravados neste braço não batem com o cálculo desta tela. Trate esta linha como não verificada.";

export const DERIVED_NOTE: Record<DerivedNote, string> = {
  zero_truth:
    "A referência do motor é zero neste exemplo. Coincidir em zero diz pouco sobre a capacidade de cálculo do modelo.",
  premise_rule:
    "A prova do motor inclui um crédito condicionado à extinção do débito anterior. Isso é premissa do cenário, não split payment em operação; a referência vale sob essa premissa.",
};

export const PICK_MARK: Record<DerivedNote | "annotated" | "legal", string> = {
  zero_truth: "referência zero",
  premise_rule: "premissa de cenário",
  annotated: "anotado",
  legal: "contestável",
};

export const L = {
  model: "Modelo",
  split: "Partição (split)",
  seed: "Semente (seed)",
  promptVariant: "Variante de prompt",
  replayArtifact: "Artefato do replay",
  status: "Status do artefato",
  schemaVersion: "Versão do esquema",
  runDate: "Data da execução",
  tolerance: "Tolerância de pontuação",
  examples: "Exemplos gravados",
  arm: "Braço",
  of: "de",
  asOf: "Data de referência",
  transactionValue: "Valor da operação",
  family: "Família da tarefa",
  exactError: "Erro exato",
  toleranceCheck: (tol: string) => `Tolerância ± ${tol}`,
  confidence: "Confiança declarada",
  promptHash: "Hash do prompt",
  finishReason: "Motivo de término",
  field: "campo",
  output: "resultado",
  rawOutput: "Saída bruta do modelo",
  characters: "caracteres",
  taskPrompt: "Enunciado da tarefa e dados de entrada",
  engineBreakdown: (n: number) => `Detalhamento do motor (${n} campos)`,
  proofSteps: (n: number) => `Passos da prova e citações (${n})`,
  citedRules: (n: number, hit: number) => `Regras citadas pelo modelo (${n}; ${hit} constam na prova do motor)`,
  ownWorking: (n: number) => `Cálculo intermediário do modelo (${n} campos, como informado)`,
  sideExtras: (n: number) => `Outros campos gravados deste braço (${n})`,
  armRun: (n: number) => `Registro da execução deste braço (${n} campos)`,
  exampleExtras: (n: number) => `Outros campos gravados do exemplo (${n})`,
  replayExtras: (n: number) => `Outros campos do artefato (${n})`,
} as const;
