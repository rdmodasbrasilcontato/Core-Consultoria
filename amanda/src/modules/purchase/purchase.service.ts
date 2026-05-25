// ════════════════════════════════════════════════════════
// Amanda AI — Purchase Service
// Registra compras, atualiza perfil do cliente e aciona pós-venda
// ════════════════════════════════════════════════════════

import { query, queryOne } from '../../database/connection';
import { logger } from '../../utils/logger';
import { saveMemory } from '../memory/vector.service';
import { agendarFollowup, cancelarFollowupsPendentes } from '../followup/followup.service';
import { Pedido, ItemPedido, StatusPedido } from '../../types';

// ── Parâmetros para registrar uma compra ─────────────────
export interface RegistrarCompraParams {
  /** UUID do cliente — preferível ao telefone */
  clienteId?: string;
  /** Número com DDD, ex: 5584999998888 */
  telefone?: string;
  /** UUID da conversa ativa, se houver */
  conversaId?: string;
  /** Itens do pedido */
  itens?: ItemPedido[];
  subtotal?: number;
  frete?: number;
  desconto?: number;
  /** Valor total pago (obrigatório) */
  total: number;
  forma_pagamento?: string;
  observacoes?: string;
}

// ── Registrar uma compra ──────────────────────────────────
export async function registrarCompra(dados: RegistrarCompraParams): Promise<Pedido> {
  let clienteId = dados.clienteId;

  if (!clienteId && dados.telefone) {
    const cli = await queryOne<{ id: string }>(
      'SELECT id FROM clientes WHERE telefone = $1',
      [dados.telefone]
    );
    if (!cli) throw new Error(`Cliente não encontrado: ${dados.telefone}`);
    clienteId = cli.id;
  }

  if (!clienteId) throw new Error('clienteId ou telefone é obrigatório');

  const subtotal      = dados.subtotal ?? dados.total;
  const frete         = dados.frete    ?? 0;
  const desconto      = dados.desconto ?? 0;
  const total         = dados.total;
  const itens         = dados.itens    ?? [];
  const numero_pedido = `RD${Date.now().toString().slice(-8)}`;

  // ── 1. Criar registro do pedido ───────────────────────
  const [pedido] = await query<Pedido>(
    `INSERT INTO pedidos
       (cliente_id, conversa_id, numero_pedido, status,
        itens, subtotal, frete, desconto, total,
        forma_pagamento, observacoes, metadata)
     VALUES ($1, $2, $3, 'pago', $4::jsonb, $5, $6, $7, $8, $9, $10, '{}'::jsonb)
     RETURNING *`,
    [
      clienteId,
      dados.conversaId ?? null,
      numero_pedido,
      JSON.stringify(itens),
      subtotal, frete, desconto, total,
      dados.forma_pagamento ?? null,
      dados.observacoes ?? null,
    ]
  );

  // ── 2. Atualizar estatísticas do cliente ──────────────
  await query(
    `UPDATE clientes SET
       ultima_compra     = NOW(),
       total_pedidos     = total_pedidos + 1,
       valor_total_gasto = valor_total_gasto + $1,
       ticket_medio      = (valor_total_gasto + $1) / (total_pedidos + 1),
       etapa_funil       = CASE WHEN total_pedidos >= 1 THEN 'recompra' ELSE 'cliente' END,
       atualizado_em     = NOW()
     WHERE id = $2`,
    [total, clienteId]
  );

  // ── 3. Cancelar follow-ups de reativação ──────────────
  await cancelarFollowupsPendentes(clienteId, 'compra_realizada');

  // ── 4. Salvar memória semântica da compra ─────────────
  const itensDesc = itens.length > 0
    ? itens.map(i =>
        `${i.quantidade}x ${i.nome}${i.tamanho ? ` (${i.tamanho})` : ''}${i.cor ? ` - ${i.cor}` : ''}`
      ).join(', ')
    : `pedido de R$ ${total.toFixed(2)}`;

  await saveMemory(
    clienteId,
    `Compra realizada — Pedido ${numero_pedido}: ${itensDesc}. Total: R$ ${total.toFixed(2)}${dados.forma_pagamento ? `. Pagamento via ${dados.forma_pagamento}` : ''}.`,
    'compra'
  ).catch(() => null);

  // ── 5. Agendar follow-up pós-venda (3 dias) ───────────
  await agendarFollowup(
    clienteId,
    dados.conversaId ?? null,
    '3_dias',
    undefined,
    'pos_venda',
    {
      itens_comprados: itensDesc,
      total_compra:    total,
      numero_pedido,
    }
  );

  logger.info({ clienteId, total, numero_pedido }, '🛍️ Compra registrada com sucesso');
  return pedido!;
}

// ── Atualizar status do pedido ────────────────────────────
export async function atualizarStatusPedido(
  pedidoId: string,
  novoStatus: StatusPedido,
  dados?: { rastreamento?: string; transportadora?: string }
): Promise<Pedido | null> {
  const [atualizado] = await query<Pedido>(
    `UPDATE pedidos SET
       status         = $1,
       rastreamento   = COALESCE($2, rastreamento),
       transportadora = COALESCE($3, transportadora),
       updated_at     = NOW()
     WHERE id = $4
     RETURNING *`,
    [novoStatus, dados?.rastreamento ?? null, dados?.transportadora ?? null, pedidoId]
  );

  if (!atualizado) return null;

  logger.info({ pedidoId, novoStatus }, '📦 Status do pedido atualizado');
  return atualizado;
}

// ── Buscar histórico de compras do cliente ────────────────
export async function buscarPedidosCliente(clienteId: string): Promise<Pedido[]> {
  return query<Pedido>(
    `SELECT p.*, c.nome, c.telefone
     FROM pedidos p
     JOIN clientes c ON c.id = p.cliente_id
     WHERE p.cliente_id = $1
     ORDER BY p.created_at DESC`,
    [clienteId]
  );
}

// ── Buscar um pedido pelo ID ──────────────────────────────
export async function buscarPedido(pedidoId: string): Promise<Pedido | null> {
  return queryOne<Pedido>(
    `SELECT p.*, c.nome, c.telefone
     FROM pedidos p
     JOIN clientes c ON c.id = p.cliente_id
     WHERE p.id = $1`,
    [pedidoId]
  );
}

// ── Resumo de vendas para analytics ──────────────────────
export async function resumoVendas(periodo: 'hoje' | '7dias' | '30dias' | 'total' = '30dias'): Promise<{
  total_pedidos: number;
  receita_total: number;
  ticket_medio: number;
  top_clientes: Array<{ nome: string | null; telefone: string; total_gasto: number; total_pedidos: number }>;
}> {
  const intervalo: Record<string, string> = {
    hoje:   "INTERVAL '1 day'",
    '7dias':  "INTERVAL '7 days'",
    '30dias': "INTERVAL '30 days'",
    total:  "INTERVAL '100 years'",
  };
  const iv = intervalo[periodo] ?? intervalo['30dias'];

  const [stats] = await query<{ total_pedidos: string; receita_total: string; ticket_medio: string }>(
    `SELECT
       COUNT(*)::text            AS total_pedidos,
       COALESCE(SUM(total), 0)::text  AS receita_total,
       COALESCE(AVG(total), 0)::text  AS ticket_medio
     FROM pedidos
     WHERE status != 'cancelado'
       AND created_at > NOW() - ${iv}`
  );

  const topClientes = await query<{ nome: string | null; telefone: string; total_gasto: number; total_pedidos: number }>(
    `SELECT c.nome, c.telefone,
            COALESCE(SUM(p.total), 0) AS total_gasto,
            COUNT(p.id)               AS total_pedidos
     FROM pedidos p
     JOIN clientes c ON c.id = p.cliente_id
     WHERE p.status != 'cancelado'
       AND p.criado_em > NOW() - ${iv}
     GROUP BY c.id, c.nome, c.telefone
     ORDER BY total_gasto DESC
     LIMIT 10`
  );

  return {
    total_pedidos: parseInt(stats?.total_pedidos ?? '0'),
    receita_total: parseFloat(stats?.receita_total ?? '0'),
    ticket_medio:  parseFloat(stats?.ticket_medio  ?? '0'),
    top_clientes:  topClientes,
  };
}
