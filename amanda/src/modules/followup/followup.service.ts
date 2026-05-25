// ════════════════════════════════════════════════════════
// Amanda AI — Follow-up Service (IA-Powered)
// Mensagens geradas por IA com contexto comportamental completo
// ════════════════════════════════════════════════════════

import OpenAI from 'openai';
import { query, queryOne } from '../../database/connection';
import { sendTextWithTyping } from '../whatsapp/zapi.service';
import { searchRelevantMemories } from '../memory/vector.service';
import { construirContextoPerfil } from '../behavioral/profile.service';
import { calcularTemperatura } from '../leadScore/leadScore.service';
import { isBusinessHours, addMinutes, addHours, addDays, pickRandom } from '../../utils/helpers';
import { detectarOptOut } from '../behavioral/behavioral.service';
import { markClientOptOut } from '../memory/long-term.service';
import { logger } from '../../utils/logger';
import { config } from '../../config';
import {
  EtapaFollowup, StatusFollowup, AnaliseComportamental,
  Cliente, ContextoFollowup, TemperaturaLead
} from '../../types';

const openai = new OpenAI({
  apiKey: config.OPENAI_API_KEY,
  timeout: config.OPENAI_TIMEOUT_MS,
  maxRetries: 2,
});

// ── Pausa global (cache 1 min) ────────────────────────────
let _globalPausado: boolean | null = null;
let _globalPausadoTs = 0;
const GLOBAL_CACHE_TTL = 60 * 1000;

async function getGlobalPausado(): Promise<boolean> {
  if (_globalPausado !== null && Date.now() - _globalPausadoTs < GLOBAL_CACHE_TTL) {
    return _globalPausado;
  }
  try {
    const row = await queryOne<{ value: string }>(
      `SELECT value FROM system_settings WHERE key = 'followup_global_pausado'`
    );
    _globalPausado = row?.value === 'true';
    _globalPausadoTs = Date.now();
    return _globalPausado;
  } catch {
    return false;
  }
}

export async function setGlobalPausado(pausado: boolean): Promise<void> {
  await query(
    `UPDATE system_settings SET value = $1, atualizado_em = NOW() WHERE key = 'followup_global_pausado'`,
    [pausado ? 'true' : 'false']
  );
  _globalPausado = pausado;
  _globalPausadoTs = Date.now();
}

export function invalidateGlobalPausadoCache(): void {
  _globalPausado = null;
  _globalPausadoTs = 0;
}

// ── Pausa por cliente ─────────────────────────────────────
export async function setClienteFollowupPausado(clienteId: string, pausado: boolean): Promise<void> {
  await query(
    `UPDATE clientes SET followup_pausado = $1, atualizado_em = NOW() WHERE id = $2`,
    [pausado, clienteId]
  );
  if (pausado) {
    await cancelarFollowupsPendentes(clienteId, 'followup_pausado_admin');
  }
}

// ── Datas de campanha (lidas do banco, cache 5 min) ───────
interface ScheduleDate {
  id: string;
  scheduled_at: string;
  label: string | null;
  ativo: boolean;
}

let _datesCache: ScheduleDate[] | null = null;
let _datesCacheTs = 0;
const CACHE_TTL = 5 * 60 * 1000;

export function invalidateSequenciaCache(): void {
  _datesCache = null;
  _datesCacheTs = 0;
}

async function getScheduleDates(): Promise<ScheduleDate[]> {
  if (_datesCache && Date.now() - _datesCacheTs < CACHE_TTL) return _datesCache;
  try {
    const rows = await query<ScheduleDate>(
      `SELECT id, scheduled_at, label, ativo
       FROM followup_schedule_dates
       WHERE ativo = true AND scheduled_at > NOW()
       ORDER BY scheduled_at ASC`
    );
    _datesCache = rows;
    _datesCacheTs = Date.now();
    return rows;
  } catch (err) {
    logger.warn({ err }, 'Falha ao carregar datas do DB');
    return [];
  }
}

// Retorna a próxima data agendada que ainda não foi enviada para este cliente
async function proximaDataCampanha(clienteId: string): Promise<Date | null> {
  const datas = await getScheduleDates();
  for (const d of datas) {
    const jaAgendado = await queryOne<{ count: string }>(
      `SELECT COUNT(*) as count FROM followups
       WHERE cliente_id = $1
         AND ABS(EXTRACT(EPOCH FROM (agendado_para - $2::timestamptz))) < 7200
         AND status IN ('enviado','pendente')`,
      [clienteId, d.scheduled_at]
    );
    if (parseInt(jaAgendado?.count ?? '0') === 0) {
      return new Date(d.scheduled_at);
    }
  }
  return null;
}

// Randomizar ±5 min para humanizar (pequena variação na data exata)
function randomizarTimestamp(base: Date): Date {
  const variance = 5 * 60 * 1000;
  const offset = (Math.random() * variance * 2) - variance;
  return new Date(base.getTime() + offset);
}

// ── Agendar follow-up pela próxima data de campanha ───────
export async function agendarFollowup(
  clienteId: string,
  conversaId: string | null,
  _etapa?: EtapaFollowup,
  analise?: Partial<AnaliseComportamental>,
  tipo: import('../../types').TipoFollowup = 'reativacao',
  contextoExtra?: Record<string, unknown>
): Promise<void> {
  const cliente = await queryOne<Cliente>(
    'SELECT * FROM clientes WHERE id = $1',
    [clienteId]
  );

  if (!cliente || cliente.opt_out || cliente.followup_pausado) return;

  // Não agendar se já há pendente
  const pendentes = await queryOne<{ count: string }>(
    `SELECT COUNT(*) as count FROM followups
     WHERE cliente_id = $1 AND status = 'pendente'`,
    [clienteId]
  );
  if (parseInt(pendentes?.count ?? '0') >= 1) return;

  // Buscar próxima data de campanha configurada
  const proximaData = await proximaDataCampanha(clienteId);
  if (!proximaData) {
    logger.debug({ clienteId }, 'Nenhuma data de campanha futura configurada — sem agendamento');
    return;
  }

  const etapa: EtapaFollowup = 'campanha' as EtapaFollowup;
  const agendadoPara = randomizarTimestamp(proximaData);

  const contextoBehavioral = {
    ...(analise ? {
      emocao:               analise.emocao,
      intencao:             analise.intencao_principal,
      produtos_mencionados: analise.produtos_mencionados,
      categorias:           analise.categorias_mencionadas,
      ocasiao:              analise.ocasiao_especial,
      urgencia:             analise.urgencia_detectada,
      probabilidade_compra: analise.probabilidade_compra,
      proximo_passo:        analise.proximo_passo_recomendado,
    } : {}),
    ...(contextoExtra ?? {}),
  };

  // Gerar mensagem no momento do agendamento para que fique registrada
  // mesmo que o follow-up seja cancelado antes de ser enviado
  const mensagemPreGerada = await gerarMensagemFollowup(
    cliente,
    { etapa, contexto_utilizado: contextoBehavioral, tipo }
  ).catch(() => null);

  await query(
    `INSERT INTO followups
       (cliente_id, conversa_id, tipo, etapa, contexto_utilizado, mensagem_gerada, agendado_para)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      clienteId,
      conversaId,
      tipo,
      etapa,
      JSON.stringify(contextoBehavioral),
      mensagemPreGerada ?? null,
      agendadoPara,
    ]
  );

  logger.info({ clienteId, etapa, agendadoPara }, '⏰ Follow-up agendado');
}

// ── Cancelar follow-ups pendentes ────────────────────────
export async function cancelarFollowupsPendentes(
  clienteId: string,
  motivo: string = 'cancelado'
): Promise<void> {
  await query(
    `UPDATE followups
     SET status = 'cancelado', cancelado_por = $1, atualizado_em = NOW()
     WHERE cliente_id = $2 AND status = 'pendente'`,
    [motivo, clienteId]
  );
}

// ── Processar follow-ups vencidos (job a cada 5 min) ─────
export async function processDueFollowups(): Promise<void> {
  if (await getGlobalPausado()) {
    logger.debug('Follow-ups globalmente pausados — processamento ignorado');
    return;
  }

  const vencidos = await query<{
    id: string;
    cliente_id: string;
    conversa_id: string | null;
    tipo: import('../../types').TipoFollowup;
    etapa: EtapaFollowup;
    contexto_utilizado: Record<string, unknown>;
    mensagem_gerada: string | null;
  }>(
    `SELECT id, cliente_id, conversa_id, tipo, etapa, contexto_utilizado, mensagem_gerada
     FROM followups
     WHERE status = 'pendente'
       AND agendado_para <= NOW()
     ORDER BY agendado_para ASC
     LIMIT 10`
  );

  logger.debug({ total: vencidos.length }, 'Follow-ups vencidos para processar');

  for (const followup of vencidos) {
    await processarFollowup(followup).catch(err =>
      logger.error({ err, followupId: followup.id }, 'Erro ao processar follow-up')
    );
  }

  // Detectar clientes que ficaram inativos e ainda não têm follow-up agendado
  await agendarFollowupsParaClientesInativos();
}

// ── Detectar inatividade e agendar primeiro follow-up ────
async function agendarFollowupsParaClientesInativos(): Promise<void> {
  // Busca clientes que ficaram em silêncio por 20+ minutos:
  // - sem follow-up pendente (nenhuma mensagem agendada)
  // - sem follow-up enviado após sua última interação (não estamos no meio de uma sequência)
  // - sem handoff ativo (vendedora não está atendendo)
  const inativos = await query<{ cliente_id: string; conversa_id: string | null }>(
    `SELECT DISTINCT c.id AS cliente_id,
            (SELECT cv.id FROM conversas cv
             WHERE cv.cliente_id = c.id AND cv.status = 'ativa'
             ORDER BY cv.ultima_mensagem_em DESC NULLS LAST
             LIMIT 1) AS conversa_id
     FROM clientes c
     WHERE c.opt_out = FALSE
       AND c.bloqueado = FALSE
       AND c.ultima_interacao IS NOT NULL
       AND c.ultima_interacao < NOW() - INTERVAL '20 minutes'
       AND c.ultima_interacao > NOW() - INTERVAL '24 hours'
       AND NOT EXISTS (
         SELECT 1 FROM followups f
         WHERE f.cliente_id = c.id AND f.status = 'pendente'
       )
       AND NOT EXISTS (
         SELECT 1 FROM followups f
         WHERE f.cliente_id = c.id
           AND f.status = 'enviado'
           AND f.enviado_em > c.ultima_interacao
       )
       AND NOT EXISTS (
         SELECT 1 FROM conversas cv
         WHERE cv.cliente_id = c.id AND cv.handoff_ativo = TRUE AND cv.status = 'ativa'
       )
     LIMIT 20`
  );

  if (inativos.length > 0) {
    logger.debug({ total: inativos.length }, 'Clientes inativos detectados — agendando follow-up inicial');
  }

  for (const inativo of inativos) {
    await agendarFollowup(inativo.cliente_id, inativo.conversa_id)
      .catch(err => logger.error({ err, clienteId: inativo.cliente_id }, 'Erro ao agendar follow-up por inatividade'));
  }
}

async function processarFollowup(followup: {
  id: string;
  cliente_id: string;
  conversa_id: string | null;
  tipo: import('../../types').TipoFollowup;
  etapa: EtapaFollowup;
  contexto_utilizado: Record<string, unknown>;
  mensagem_gerada: string | null;
}): Promise<void> {
  const cliente = await queryOne<Cliente>(
    'SELECT * FROM clientes WHERE id = $1',
    [followup.cliente_id]
  );

  if (!cliente || cliente.opt_out || cliente.bloqueado || cliente.followup_pausado) {
    await marcarFollowup(followup.id, 'cancelado', 'cliente_inelegivel');
    return;
  }

  // ── Não enviar se vendedora está em handoff ativo ────
  const handoffAtivo = await queryOne<{ count: string }>(
    `SELECT COUNT(*) as count FROM conversas
     WHERE cliente_id = $1 AND handoff_ativo = TRUE AND status = 'ativa'`,
    [followup.cliente_id]
  );
  if (parseInt(handoffAtivo?.count ?? '0') > 0) {
    const reagendado = new Date(Date.now() + 60 * 60 * 1000);
    await query('UPDATE followups SET agendado_para = $1 WHERE id = $2', [reagendado, followup.id]);
    logger.debug({ followupId: followup.id }, 'Handoff ativo — follow-up adiado 1h');
    return;
  }

  // Garantir horário comercial (8h-20h Brasília)
  if (!isBusinessHours()) {
    // Reagendar para a próxima janela comercial (próximo dia às 9h)
    const amanha = new Date();
    amanha.setUTCHours(12, 0, 0, 0); // 9h Brasília = 12h UTC
    if (amanha <= new Date()) amanha.setDate(amanha.getDate() + 1);
    await query('UPDATE followups SET agendado_para = $1 WHERE id = $2', [amanha, followup.id]);
    return;
  }

  // Verificar anti-spam: máximo de mensagens hoje
  const hoje = await queryOne<{ count: string }>(
    `SELECT COUNT(*) as count FROM followup_logs
     WHERE cliente_id = $1 AND criado_em > CURRENT_DATE`,
    [followup.cliente_id]
  );
  if (parseInt(hoje?.count ?? '0') >= 1) {
    await marcarFollowup(followup.id, 'cancelado', 'limite_diario');
    return;
  }

  // ── Usar mensagem pré-gerada ou regenerar ────────────
  // A mensagem é gerada no agendamento para que fique registrada mesmo se cancelado.
  // Aqui apenas reutilizamos; só regeneramos se estiver nula (registros antigos).
  const mensagemGerada = followup.mensagem_gerada
    ?? await gerarMensagemFollowup(cliente, { ...followup, tipo: followup.tipo });

  if (!mensagemGerada) {
    await marcarFollowup(followup.id, 'falhou', 'geracao_falhou');
    return;
  }

  // ── Enviar via Z-API ──────────────────────────────────
  try {
    await sendTextWithTyping(cliente.telefone, mensagemGerada);

    await marcarFollowup(followup.id, 'enviado', undefined, mensagemGerada);

    // ── Log de envio ──────────────────────────────────
    await query(
      `INSERT INTO followup_logs (followup_id, cliente_id, mensagem, status)
       VALUES ($1, $2, $3, 'enviado')`,
      [followup.id, followup.cliente_id, mensagemGerada]
    );

    // ── Atualizar perfil ──────────────────────────────
    await query(
      `UPDATE customer_behavior_profile
       SET total_followups = total_followups + 1, atualizado_em = NOW()
       WHERE cliente_id = $1`,
      [followup.cliente_id]
    );

    // ── Agendar próximo follow-up pela próxima data de campanha ─────
    await agendarFollowup(followup.cliente_id, followup.conversa_id ?? null, undefined, undefined, followup.tipo);

    logger.info(
      { clienteId: followup.cliente_id, etapa: followup.etapa },
      '📤 Follow-up enviado'
    );
  } catch (err) {
    await marcarFollowup(followup.id, 'falhou', 'erro_envio');
    logger.error({ err, followupId: followup.id }, 'Erro ao enviar follow-up via Z-API');
  }
}

// ── Gerador de mensagem com IA e contexto completo ────────
async function gerarMensagemFollowup(
  cliente: Cliente,
  followup: { etapa: EtapaFollowup; contexto_utilizado: Record<string, unknown>; tipo?: import('../../types').TipoFollowup }
): Promise<string | null> {
  try {
    const nome = extractFirstName(cliente.nome_preferido ?? cliente.nome ?? '');
    const temperatura = calcularTemperatura(cliente.temperatura_lead);

    // Buscar memórias relevantes
    const memorias = await searchRelevantMemories(cliente.id, 'compras moda roupas interesse', 3);
    const contextoPerfil = await construirContextoPerfil(cliente.id);

    // Contexto do follow-up anterior
    const ctx = followup.contexto_utilizado ?? {};

    const isPosVenda = followup.tipo === 'pos_venda';
    const itensComprados = ctx['itens_comprados'] as string | undefined;
    const totalCompra    = ctx['total_compra']    as number | undefined;
    const numeroPedido   = ctx['numero_pedido']   as string | undefined;

    const contextoPrompt = isPosVenda ? `
CLIENTE:
- Nome: ${nome || 'cliente'}
- Total de compras: ${cliente.total_pedidos}
- Valor gasto no total: R$ ${Number(cliente.valor_total_gasto).toFixed(2)}

COMPRA REALIZADA:
- Pedido: ${numeroPedido ?? 'não informado'}
- Itens: ${itensComprados ?? 'não informado'}
- Total: R$ ${totalCompra?.toFixed(2) ?? 'não informado'}

PERFIL COMPORTAMENTAL:
${contextoPerfil || 'Em construção'}

ETAPA DO FOLLOW-UP PÓS-VENDA: ${followup.etapa}
`.trim() : `
CLIENTE:
- Nome: ${nome || 'cliente'}
- Temperatura do lead: ${cliente.temperatura_lead} (${temperatura})
- Nível de engajamento: ${cliente.nivel_engajamento}
- Emoção recorrente: ${cliente.emocao_recorrente ?? 'indefinida'}
- Etapa no funil: ${cliente.etapa_funil}
- Horário preferido: ${cliente.horario_preferido ?? 'não identificado'}

PERFIL COMPORTAMENTAL:
${contextoPerfil || 'Em construção'}

CONTEXTO DA ÚLTIMA CONVERSA:
- Emoção na última interação: ${ctx['emocao'] ?? 'não identificada'}
- Intenção: ${ctx['intencao'] ?? 'não identificada'}
- Produtos mencionados: ${(ctx['produtos_mencionados'] as string[] | undefined)?.join(', ') || 'nenhum'}
- Categorias: ${(ctx['categorias'] as string[] | undefined)?.join(', ') || 'nenhuma'}
- Ocasião especial: ${ctx['ocasiao'] ?? 'nenhuma'}
- Urgência: ${ctx['urgencia'] ? 'SIM' : 'não'}
- Próximo passo recomendado: ${ctx['proximo_passo'] ?? 'reativar com contexto natural'}

MEMÓRIAS RELEVANTES:
${memorias.map(m => `- ${m.conteudo}`).join('\n') || 'Nenhuma memória anterior'}

ETAPA DO FOLLOW-UP: ${followup.etapa}
`.trim();

    const systemPrompt = isPosVenda
      ? `Você gera mensagens de pós-venda humanizadas para Amanda, assistente de relacionamento da RD Modas Brasil (moda feminina).

MISSÃO: Fazer o cliente se sentir especial após a compra, verificar satisfação e manter o vínculo emocional com a loja.

REGRAS ABSOLUTAS — O QUE NUNCA FAZER:
- NUNCA mencione preço, valor ou promoção
- NUNCA tente vender — este é um momento de cuidado, não de venda
- NUNCA invente informações sobre entrega ou produto que não sabe
- NUNCA mencione IA, sistema, automação ou bot
- NUNCA use listas, bullet points ou texto em negrito

REGRAS ABSOLUTAS — O QUE SEMPRE FAZER:
- A mensagem DEVE parecer escrita manualmente por uma atendente que se importa de verdade
- Mencione o que foi comprado SE souber (itens da compra), de forma natural
- Máximo 2 frases curtas no estilo WhatsApp — caloroso e genuíno
- Máximo 2 emojis — use APENAS desta lista: 🥰 💕 ✨ 💛 😍 💖 🌸 👗 🛍️ 🤍
- SEMPRE termine com: "Se não quiser mais receber mensagens, é só responder NÃO 💛"
- Use o nome do cliente quando disponível

ESTRATÉGIA POR ETAPA:
- 3_dias: verificar se chegou tudo certinho e se está amando
- 7_dias: saber se está usando, comentário carinhoso sobre o estilo
- 15_dias: "pensando na próxima peça?" — abertura leve e sem pressão
- 30_dias: mensagem fresca de relacionamento — novas chegadas que combinam com o estilo

EXEMPLOS DE QUALIDADE:
- "Oi [nome]! Queria saber se chegou tudo certinho por aí 🥰 Se não quiser mais receber mensagens, é só responder NÃO 💛"
- "Ei [nome]! Ficou linda com o look? Me conta! ✨ Se não quiser mais receber mensagens, é só responder NÃO 💛"
- "Oi [nome]! Já usou sua compra? Adoro saber que nossas clientes estão arrasando 💕 Se não quiser mais receber mensagens, é só responder NÃO 💛"

Gere APENAS a mensagem, sem explicações, prefixos ou aspas extras.`
      : `Você gera mensagens de reativação humanizadas para Amanda, assistente de relacionamento da RD Modas Brasil (moda feminina).

MISSÃO DA AMANDA: Reativar o cliente — fazê-lo voltar a conversar. Nada mais.

REGRAS ABSOLUTAS — O QUE NUNCA FAZER:
- NUNCA mencione preço, valor, quanto custa, promoção, desconto ou condição de pagamento
- NUNCA tente vender — Amanda não vende, não fecha pedido, não faz oferta
- NUNCA invente informações sobre produto, estoque, disponibilidade ou características
- NUNCA crie urgência falsa como "última peça", "acabando", "só hoje"
- NUNCA mencione IA, sistema, automação, bot ou que é mensagem programada
- NUNCA use saudações genéricas e frias como "Prezada cliente"
- NUNCA use listas, bullet points ou texto em negrito
- NUNCA repita o mesmo padrão de mensagem — varie sempre o estilo e a abertura

REGRAS ABSOLUTAS — O QUE SEMPRE FAZER:
- A mensagem DEVE parecer escrita manualmente por uma atendente real, espontânea
- A mensagem DEVE referenciar algo específico da conversa, produto ou interesse do cliente
- Máximo 2 frases curtas no estilo WhatsApp — leve, natural, sem formalidade
- Máximo 2 emojis por mensagem — use APENAS desta lista: 🥰 💕 ✨ 💛 😍 💖 🌸 👗 🛍️ 🤍
- Tom: caloroso, genuíno, humano, sem pressão
- SEMPRE termine com: "Se não quiser mais receber mensagens, é só responder NÃO 💛"
- Use o nome do cliente quando disponível
- Adapte o tom à emoção: empolgada → mais animada; indecisa → mais acolhedora; curiosa → mais aberta

OBJETIVO DE CADA MENSAGEM: Fazer o cliente responder e voltar a conversar com a loja. A venda acontece naturalmente na conversa — não na mensagem de reativação.

ESTRATÉGIA POR ETAPA:
- 20_min: leve e direta — lembrar do produto/interesse sem pressão
- 3_horas: calorosa — "ainda tô aqui se quiser continuar"
- 8_horas: pergunta aberta sobre o interesse
- 1_dia: conexão pessoal — mencionar algo do perfil ou estilo
- 3_dias: tom emocional suave — ocasião, sentimento, memória da conversa
- 7_dias: retomada gentil — "lembrei de você"
- 15_dias: nova abordagem — produto relacionado ao interesse ou estilo detectado
- 30_dias: mensagem fresca, sem referenciar o silêncio, recomeçar o ciclo

EXEMPLOS DE QUALIDADE:
- "Oi [nome]! Lembrei que você tava olhando o vestido floral... ainda tá na dúvida? 🌸 Se não quiser mais receber mensagens, é só responder NÃO 💛"
- "Ei! Passando rapidinho pra ver se posso te ajudar com alguma coisa 🥰 Se não quiser mais receber mensagens, é só responder NÃO 💛"
- "Oi [nome]! Você mencionou que estava procurando algo pra uma ocasião especial... já encontrou? ✨ Se não quiser mais receber mensagens, é só responder NÃO 💛"
- "Ei, lembrei de você hoje! Tem chegado coisa nova que combina com o seu estilo 💕 Se não quiser mais receber mensagens, é só responder NÃO 💛"
- "Oi [nome]! Ainda pensando naquelas peças? Tô por aqui se quiser conversar 🤍 Se não quiser mais receber mensagens, é só responder NÃO 💛"

Gere APENAS a mensagem, sem explicações, prefixos ou aspas extras.`;

    const response = await openai.chat.completions.create({
      model: config.OPENAI_FALLBACK_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: contextoPrompt },
      ],
      max_tokens: 200,
      temperature: 0.85,
    });

    const mensagem = response.choices[0]?.message?.content?.trim() ?? null;

    // Garantir que o opt-out está incluído
    if (mensagem && !mensagem.includes('NÃO')) {
      return `${mensagem}\n\nSe não quiser mais receber mensagens, é só responder NÃO 💛`;
    }

    return mensagem;
  } catch (err) {
    logger.error({ err }, 'Erro ao gerar mensagem de follow-up com IA — usando fallback');
    return gerarMensagemFallback(cliente.nome_preferido ?? cliente.nome);
  }
}

function gerarMensagemFallback(nome: string | null): string {
  const n = nome ? ` ${nome.trim().split(/\s+/)[0]}` : '';
  const saudacoes = [
    `Ei${n}! Ainda tô por aqui se quiser continuar vendo as opções ✨`,
    `Oi${n}! Passando pra ver se ficou alguma dúvida sobre o que você olhou 🌸`,
    `Oi${n}! Lembrei de você agora — ainda pensando naquelas peças? ✨`,
    `Ei${n}! Tem coisa nova chegando e pensei em você 💕`,
    `Oi${n}! A peça que você viu ainda tá disponível 🥰`,
  ];
  return `${pickRandom(saudacoes)}\n\nSe não quiser mais receber mensagens, é só responder NÃO 💛`;
}

// ── Helpers internos ──────────────────────────────────────
async function marcarFollowup(
  id: string,
  status: StatusFollowup,
  motivo?: string,
  mensagem?: string
): Promise<void> {
  await query(
    `UPDATE followups SET
       status               = $1::varchar,
       cancelado_por        = COALESCE($2, cancelado_por),
       mensagem_gerada      = COALESCE($3, mensagem_gerada),
       enviado_em           = CASE WHEN $1::varchar = 'enviado' THEN NOW() ELSE enviado_em END,
       tentativas           = tentativas + 1,
       atualizado_em        = NOW()
     WHERE id = $4`,
    [status, motivo ?? null, mensagem ?? null, id]
  );
}

function extractFirstName(fullName: string | null): string {
  if (!fullName) return '';
  return fullName.trim().split(/\s+/)[0] ?? '';
}
