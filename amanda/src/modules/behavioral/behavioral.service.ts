// ════════════════════════════════════════════════════════
// Amanda AI — Behavioral Analysis Service
// Análise silenciosa de comportamento, emoção e intenção
// ════════════════════════════════════════════════════════

import OpenAI from 'openai';
import { config } from '../../config';
import { AnaliseComportamental, EventoLeadScore, Emocao, TemperaturaLead } from '../../types';
import { logger } from '../../utils/logger';
import { retryWithBackoff } from '../../utils/helpers';

const openai = new OpenAI({
  apiKey: config.OPENAI_API_KEY,
  timeout: config.OPENAI_TIMEOUT_MS,
  maxRetries: 2,
});

// ── Prompt de análise comportamental silenciosa ──────────
const PROMPT_ANALISE_COMPORTAMENTAL = `Você é o motor de análise comportamental silencioso da Amanda AI, assistente de relacionamento da RD Modas Brasil (moda feminina).

MISSÃO: Analisar mensagens de clientes e extrair dados comportamentais ricos para personalizar follow-ups. Você NÃO gera respostas ao cliente — apenas analisa e classifica com máxima precisão.

═══ EMOÇÕES PARA DETECTAR ═══
Escolha EXATAMENTE uma das opções abaixo:
- impulso_compra: quer comprar agora, decidida, "vou levar", "quero esse", "como pago"
- empolgacao: entusiasmada, muito animada, "adorei", "amei", "que lindo", "perfeito"
- curiosidade: explorando, fazendo perguntas, interessada mas sem decisão clara
- urgencia: tem prazo, precisa rápido, "hoje", "urgente", "amanhã", "é pra já"
- indecisao: oscilando na escolha, "não sei", "talvez", "será que fica bem", "tô em dúvida"
- inseguranca: medo de errar na escolha, busca validação, "fica bem em mim?", "qual me cai melhor?"
- ansiedade: muitas perguntas seguidas, preocupada, apressada, angustiada com detalhes
- receio: desconfiante, medo de comprar online, "é confiável?", "entregam mesmo?", "é original?"
- frustracao: desapontada, produto diferente do esperado, experiência ruim anterior
- irritacao: impaciente, insatisfeita, tom agressivo, reclamação direta
- felicidade: satisfeita, feliz com algo, agradecimento caloroso, elogio genuíno
- neutra: mensagem objetiva e sem carga emocional, pergunta direta e simples

NUANCES EMOCIONAIS (NÃO alteram o campo "emocao", mas DEVEM aparecer no resumo_comportamental e perfil_atualizado):
- Carência afetiva: busca conexão pessoal, quer elogios, precisa de aprovação sobre aparência
- Confiança crescente: respostas mais abertas, compartilha detalhes pessoais, tom amigável
- Interesse emocional: compra ligada a evento especial, presente para alguém, auto-presente

═══ COMPORTAMENTOS DE LEAD SCORE ═══
Detecte TODOS que se aplicam:
- perguntou_preco: perguntou valor, preço, quanto custa, "tem desconto?", parcelamento
- perguntou_tamanho: perguntou tamanho, numeração, medidas, tabela de tamanhos, "qual serve em mim"
- pediu_fotos: pediu mais fotos, outros ângulos, vídeo da peça, "manda mais foto"
- clicou_link: mencionou ter visto no Instagram, stories, feed, site, "vi no seu perfil"
- voltou_outro_dia: retornou de interação anterior (usar histórico)
- respondeu_rapido: respondeu em menos de 2 minutos (usar histórico)
- mandou_audio: enviou mensagem de áudio
- ocasiao_especial: mencionou casamento, formatura, aniversário, festa, evento, dia dos namorados, natal
- perguntou_disponibilidade: perguntou se tem em estoque, "tem disponível?", "pronta-entrega?"
- demonstrou_inseguranca: expressou dúvida na escolha, "acha que vai ficar bem?", "qual me cai?"
- intencao_compra: quer comprar, "vou levar", "quero esse", "como pago?", "aceita pix?"
- visualizou_categorias: mencionou múltiplas categorias ou peças diferentes
- permaneceu_ativo: múltiplas mensagens na mesma conversa, engajamento prolongado
- interagiu_mais_de_uma_vez: retornou em outra ocasião (usar histórico)
- mandou_imagem: enviou imagem de produto ou referência de estilo
- mencionou_urgencia: precisa hoje, amanhã, urgente, rápido, "tem que ser essa semana"
- retornou_apos_followup: respondeu um follow-up (usar histórico)

═══ INTENÇÕES PRINCIPAIS ═══
Use uma das descrições abaixo (a mais precisa):
"comprar produto específico" | "pesquisar preços e opções" | "tirar dúvida sobre produto" |
"verificar disponibilidade/estoque" | "pedir mais fotos ou informações" |
"reclamar ou resolver problema" | "acompanhar pedido" | "comprar para presentear" |
"exploração geral de produtos" | "retorno pós-compra"

═══ OBJEÇÕES A DETECTAR ═══
- "preco_alto": achou caro, fora do orçamento, "tá caro", "tem algo mais em conta?"
- "tamanho_indisponivel": tamanho desejado não tem
- "duvida_qualidade": questiona material, durabilidade, "é boa mesmo?", "qual o tecido?"
- "desconfianca_entrega": dúvida sobre prazo, confiabilidade da entrega, "chega mesmo?"
- "nao_gostou_estilo": o estilo não agradou, "não é bem o que procuro"
- "precisa_pensar": quer mais tempo, "vou pensar", "depois volto", "deixa eu ver"
- "comparando_concorrencia": mencionou outras lojas ou está comparando preços

═══ DADOS A EXTRAIR ═══
- Produtos mencionados: nome, cor, modelo específico se citado
- Categorias: vestido, blusa, calça, conjunto, saia, shorts, macacão, lingerie, acessório, etc.
- Ocasião: casual, trabalho, festa, casamento, formatura, praia, academia, noite, etc.
- Tamanhos: PP, P, M, G, GG, XG, número exato
- Cores citadas com precisão
- Faixa de preço mencionada (número)
- Estilo detectado: romântico, casual, social, boho, minimalista, plus-size, esportivo, etc.

Retorne APENAS um JSON válido neste formato exato:
{
  "emocao": "string (uma das emoções listadas acima)",
  "intensidade_emocional": 0.0-1.0,
  "confianca_emocional": 0.0-1.0,
  "intencao_principal": "string da lista de intenções",
  "comportamentos_detectados": ["lista", "de", "eventos"],
  "produtos_mencionados": ["produto1", "produto2"],
  "categorias_mencionadas": ["categoria1"],
  "ocasiao_especial": "string ou null",
  "urgencia_detectada": true/false,
  "nivel_urgencia": "baixa|media|alta|critica",
  "objecoes_detectadas": ["objecao1"],
  "tamanhos_citados": ["P", "M"],
  "cores_citadas": ["azul"],
  "preco_mencionado": null ou número,
  "resumo_comportamental": "1-2 frases sobre comportamento, emoção e nuances afetivas detectadas",
  "perfil_atualizado": "1 frase sobre perfil psicológico: estilo, padrão de compra, nuances (carência, confiança, interesse emocional)",
  "temperatura_sugerida": "frio|morno|quente|muito_quente",
  "probabilidade_compra": 0.0-1.0,
  "proximo_passo_recomendado": "recomendação de reativação baseada na emoção e intenção — NUNCA sugira mostrar preço ou vender diretamente"
}`;

// ── Analisar mensagem de texto ───────────────────────────
export async function analisarMensagem(
  conteudo: string,
  contextoCliente: string = '',
  historicoRecente: string = ''
): Promise<AnaliseComportamental> {
  const userPrompt = `
CONTEXTO DO CLIENTE:
${contextoCliente || 'Nenhum histórico anterior'}

HISTÓRICO RECENTE:
${historicoRecente || 'Primeira interação'}

MENSAGEM DO CLIENTE PARA ANALISAR:
"${conteudo}"

Analise esta mensagem e retorne APENAS o JSON.`.trim();

  try {
    const response = await retryWithBackoff(
      () => openai.chat.completions.create({
        model: config.OPENAI_FALLBACK_MODEL,
        messages: [
          { role: 'system', content: PROMPT_ANALISE_COMPORTAMENTAL },
          { role: 'user',   content: userPrompt },
        ],
        max_tokens: 800,
        temperature: 0.1,
        response_format: { type: 'json_object' },
      }),
      2,
      1000
    );

    const raw = response.choices[0]?.message?.content ?? '{}';
    const analise = JSON.parse(raw) as AnaliseComportamental;

    logger.debug({
      emocao: analise.emocao,
      intencao: analise.intencao_principal,
      comportamentos: analise.comportamentos_detectados,
    }, 'Análise comportamental concluída');

    return sanitizarAnalise(analise);
  } catch (err) {
    logger.error({ err }, 'Erro na análise comportamental — usando fallback');
    return analiseFallback(conteudo);
  }
}

// ── Análise de imagem com contexto comportamental ────────
export async function analisarImagem(imageUrl: string): Promise<{
  descricao: string;
  categorias: string[];
  estilo: string;
  ocasiao: string[];
  cores: string[];
  produtos_similares: string[];
}> {
  try {
    const response = await openai.chat.completions.create({
      model: config.OPENAI_MODEL,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Analise esta imagem de roupa e retorne APENAS um JSON com:
{
  "descricao": "descrição detalhada da peça",
  "categorias": ["categoria principal"],
  "estilo": "casual|social|festa|esportivo|work|praia|noite",
  "ocasiao": ["ocasiões adequadas"],
  "cores": ["cores presentes"],
  "produtos_similares": ["termos de busca para produtos similares"]
}`,
            },
            { type: 'image_url', image_url: { url: imageUrl, detail: 'low' } },
          ],
        },
      ],
      max_tokens: 400,
      temperature: 0.1,
      response_format: { type: 'json_object' },
    });

    const raw = response.choices[0]?.message?.content ?? '{}';
    return JSON.parse(raw);
  } catch (err) {
    logger.error({ err }, 'Erro na análise de imagem');
    return {
      descricao: '[imagem recebida]',
      categorias: [],
      estilo: '',
      ocasiao: [],
      cores: [],
      produtos_similares: [],
    };
  }
}

// ── Detectar opt-out ─────────────────────────────────────
const OPT_OUT_PATTERNS = [
  /^n[aã]o$/i,
  /^nao$/i,
  /^parar?$/i,
  /^sair$/i,
  /^cancelar$/i,
  /^stop$/i,
  /n[aã]o quero/i,
  /me tira da lista/i,
  /para de me mandar/i,
  /n[aã]o quero (mais )?receber/i,
  /remove (meu|me do)/i,
  /descadastrar/i,
];

export function detectarOptOut(mensagem: string): boolean {
  const clean = mensagem.trim();
  return OPT_OUT_PATTERNS.some(p => p.test(clean));
}

// ── Detectar se é resposta a follow-up ──────────────────
export async function isRespostaAFollowup(clienteId: string): Promise<boolean> {
  const { queryOne } = await import('../../database/connection');
  const followupRecente = await queryOne<{ id: string }>(
    `SELECT id FROM followups
     WHERE cliente_id = $1
       AND status = 'enviado'
       AND enviado_em > NOW() - INTERVAL '48 hours'
     ORDER BY enviado_em DESC
     LIMIT 1`,
    [clienteId]
  );
  return followupRecente !== null;
}

// ── Detectar velocidade de resposta ──────────────────────
export async function isRespostaRapida(clienteId: string): Promise<boolean> {
  const { queryOne } = await import('../../database/connection');
  const ultimaMensagemIA = await queryOne<{ criado_em: Date }>(
    `SELECT criado_em FROM mensagens
     WHERE cliente_id = $1 AND direcao = 'saida'
     ORDER BY criado_em DESC LIMIT 1`,
    [clienteId]
  );

  if (!ultimaMensagemIA) return false;

  const diffMs = Date.now() - new Date(ultimaMensagemIA.criado_em).getTime();
  return diffMs < 2 * 60 * 1000; // menos de 2 minutos
}

// ── Detectar retorno de outro dia ────────────────────────
export async function isRetornoOutroDia(clienteId: string): Promise<boolean> {
  const { queryOne } = await import('../../database/connection');
  const ultimaInteracao = await queryOne<{ ultima_interacao: Date | null }>(
    'SELECT ultima_interacao FROM clientes WHERE id = $1',
    [clienteId]
  );

  if (!ultimaInteracao?.ultima_interacao) return false;

  const diffMs = Date.now() - new Date(ultimaInteracao.ultima_interacao).getTime();
  return diffMs > 20 * 60 * 60 * 1000; // mais de 20 horas
}

// ── Sanitizar resultado ──────────────────────────────────
function sanitizarAnalise(analise: Partial<AnaliseComportamental>): AnaliseComportamental {
  const emocoesValidas: Emocao[] = [
    'inseguranca', 'ansiedade', 'felicidade', 'irritacao', 'indecisao',
    'empolgacao', 'curiosidade', 'urgencia', 'receio', 'frustracao',
    'impulso_compra', 'neutra',
  ];

  const temperaturasValidas: TemperaturaLead[] = ['frio', 'morno', 'quente', 'muito_quente'];

  const emocaoValida = emocoesValidas.includes(analise.emocao as Emocao)
    ? (analise.emocao as Emocao)
    : 'neutra';

  const temperaturaValida = temperaturasValidas.includes(analise.temperatura_sugerida as TemperaturaLead)
    ? (analise.temperatura_sugerida as TemperaturaLead)
    : 'frio';

  return {
    emocao:                      emocaoValida,
    intensidade_emocional:       Number(analise.intensidade_emocional ?? 0.5),
    confianca_emocional:         Number(analise.confianca_emocional ?? 0.5),
    intencao_principal:          analise.intencao_principal ?? 'exploração',
    comportamentos_detectados:   Array.isArray(analise.comportamentos_detectados)
                                   ? analise.comportamentos_detectados as EventoLeadScore[]
                                   : [],
    produtos_mencionados:        Array.isArray(analise.produtos_mencionados)
                                   ? analise.produtos_mencionados
                                   : [],
    categorias_mencionadas:      Array.isArray(analise.categorias_mencionadas)
                                   ? analise.categorias_mencionadas
                                   : [],
    ocasiao_especial:            analise.ocasiao_especial ?? null,
    urgencia_detectada:          Boolean(analise.urgencia_detectada),
    nivel_urgencia:              analise.nivel_urgencia ?? 'baixa',
    objecoes_detectadas:         Array.isArray(analise.objecoes_detectadas)
                                   ? analise.objecoes_detectadas
                                   : [],
    tamanhos_citados:            Array.isArray(analise.tamanhos_citados)
                                   ? analise.tamanhos_citados
                                   : [],
    cores_citadas:               Array.isArray(analise.cores_citadas)
                                   ? analise.cores_citadas
                                   : [],
    preco_mencionado:            analise.preco_mencionado ?? null,
    resumo_comportamental:       analise.resumo_comportamental ?? '',
    perfil_atualizado:           analise.perfil_atualizado ?? '',
    temperatura_sugerida:        temperaturaValida,
    probabilidade_compra:        Number(analise.probabilidade_compra ?? 0),
    proximo_passo_recomendado:   analise.proximo_passo_recomendado ?? '',
  };
}

function analiseFallback(conteudo: string): AnaliseComportamental {
  const lower = conteudo.toLowerCase();

  let emocao: Emocao = 'neutra';
  if (/urgente|r[aá]pido|preciso|hoje|amanhã/.test(lower)) emocao = 'urgencia';
  else if (/adorei|amei|perfeito|incrível|lindo/.test(lower)) emocao = 'empolgacao';
  else if (/não sei|talvez|pensando|será/.test(lower)) emocao = 'indecisao';

  const comportamentos: EventoLeadScore[] = [];
  if (/pre[çc]o|quanto|valor|custa/.test(lower)) comportamentos.push('perguntou_preco');
  if (/tamanho|numera[çc]ão|medida/.test(lower)) comportamentos.push('perguntou_tamanho');
  if (/foto|imagem|mais opç/.test(lower)) comportamentos.push('pediu_fotos');
  if (/comprar|quero|vou levar/.test(lower)) comportamentos.push('intencao_compra');
  if (/urgente|r[aá]pido|hoje/.test(lower)) comportamentos.push('mencionou_urgencia');

  return {
    emocao,
    intensidade_emocional: 0.5,
    confianca_emocional: 0.3,
    intencao_principal: 'exploração de produtos',
    comportamentos_detectados: comportamentos,
    produtos_mencionados: [],
    categorias_mencionadas: [],
    ocasiao_especial: null,
    urgencia_detectada: emocao === 'urgencia',
    nivel_urgencia: 'baixa',
    objecoes_detectadas: [],
    tamanhos_citados: [],
    cores_citadas: [],
    preco_mencionado: null,
    resumo_comportamental: 'Cliente enviou mensagem — análise por fallback',
    perfil_atualizado: 'Perfil em construção',
    temperatura_sugerida: comportamentos.includes('intencao_compra') ? 'quente' : 'frio',
    probabilidade_compra: comportamentos.includes('intencao_compra') ? 0.6 : 0.1,
    proximo_passo_recomendado: 'Enviar follow-up contextual em 20 minutos',
  };
}
