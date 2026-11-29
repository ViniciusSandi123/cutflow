/**
 * Modelo de dados do CutFlow: segue o diagrama de classes da Etapa 3 (5.1 e 5.2).
 *
 * - Usuario (abstrata) → Editor e Cliente ficam na MESMA tabela `usuarios`,
 *   separados pela coluna `tipo` (herança "tabela única").
 * - Registro (abstrata) → NÃO vira tabela. Cada classe filha (RevisaoBriefing, MudancaStatus,
 *   Versao, SolicitacaoAlteracao, MudancaSituacao, Aprovacao) tem a própria tabela e
 *   recebe as colunas comuns pela função `registro()`.
 * - /situacaoPrazo é atributo derivado: é calculado em lib/regras.ts, não é gravado (RB15).
 */
import { relations, sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  boolean,
  date,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// ---------- Enumerações (diagrama 5.1) ----------
export const statusProjeto = pgEnum('status_projeto', [
  'Briefing',
  'EmEdicao',
  'EmRevisao',
  'Aprovado',
  'Entregue',
  'Pausado',
  'Cancelado',
]);

export const situacaoSolicitacao = pgEnum('situacao_solicitacao', ['Pendente', 'Feita', 'Recusada']);

export const complexidade = pgEnum('complexidade', ['Simples', 'Complexo']);

export const tipoUsuario = pgEnum('tipo_usuario', ['Editor', 'Cliente']);

export type StatusProjeto = (typeof statusProjeto.enumValues)[number];
export type SituacaoSolicitacao = (typeof situacaoSolicitacao.enumValues)[number];
export type Complexidade = (typeof complexidade.enumValues)[number];

// ---------- Usuario (abstrata) → Editor | Cliente ----------
export const usuarios = pgTable(
  'usuarios',
  {
    id: serial('id').primaryKey(),
    tipo: tipoUsuario('tipo').notNull(),
    nome: text('nome').notNull(),
    email: text('email').notNull().default(''),
    /** Só quem faz login tem senha. Guardamos apenas o hash (RNF05). */
    senhaHash: text('senha_hash'),

    // Campos de Cliente
    telefone: text('telefone').notNull().default(''),
    acessoAtivo: boolean('acesso_ativo').notNull().default(false),
    canalPreferidoId: integer('canal_preferido_id').references((): AnyPgColumn => canais.id),
    /**
     * Detalhe de implementação: o editor que cadastrou o cliente.
     * Garante que cada editor só veja os próprios clientes (RB02 / RNF06).
     */
    editorId: integer('editor_id').references((): AnyPgColumn => usuarios.id),
  },
  (t) => [uniqueIndex('usuarios_email_editor').on(t.email).where(sql`${t.tipo} = 'Editor'`)],
);

// ---------- Canal (RF18). Nunca é excluído, só desativado (RB18) ----------
export const canais = pgTable(
  'canais',
  {
    id: serial('id').primaryKey(),
    nome: text('nome').notNull(),
    ativo: boolean('ativo').notNull().default(true),
    editorId: integer('editor_id')
      .notNull()
      .references(() => usuarios.id),
  },
  (t) => [unique('canais_editor_nome').on(t.editorId, t.nome)],
);

// ---------- Projeto ----------
export const projetos = pgTable('projetos', {
  id: serial('id').primaryKey(),
  titulo: text('titulo').notNull(),
  descricao: text('descricao').notNull().default(''),
  complexidade: complexidade('complexidade').notNull().default('Simples'),
  /** Restrição 5.3: igual ao prazo da revisão de briefing mais recente, quando houver. */
  prazoEntrega: date('prazo_entrega', { mode: 'string' }).notNull(),
  status: statusProjeto('status').notNull().default('Briefing'),
  dataCriacao: date('data_criacao', { mode: 'string' }).notNull(),
  linkFinal: text('link_final'),
  dataEntrega: date('data_entrega', { mode: 'string' }),
  editorId: integer('editor_id')
    .notNull()
    .references(() => usuarios.id),
  clienteId: integer('cliente_id')
    .notNull()
    .references(() => usuarios.id),
});

// ---------- Registro (abstrata): colunas comuns às classes filhas ----------
function registro() {
  return {
    id: serial('id').primaryKey(),
    /** Quando foi registrado no sistema (sempre com fuso). */
    dataHora: timestamp('data_hora', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    /** Data da mensagem original, quando veio por um canal (RB11). */
    dataOrigem: date('data_origem', { mode: 'string' }),
    autorId: integer('autor_id')
      .notNull()
      .references(() => usuarios.id),
    /** Vazio = registrado no próprio sistema. */
    canalOrigemId: integer('canal_origem_id').references(() => canais.id),
  };
}

export const revisoesBriefing = pgTable(
  'revisoes_briefing',
  {
    ...registro(),
    numero: integer('numero').notNull(),
    objetivo: text('objetivo').notNull(),
    estilo: text('estilo').notNull(),
    duracao: text('duracao').notNull(),
    prazo: date('prazo', { mode: 'string' }).notNull(),
    referencias: text('referencias').array().notNull().default(sql`'{}'::text[]`),
    motivo: text('motivo'),
    projetoId: integer('projeto_id')
      .notNull()
      .references(() => projetos.id),
  },
  (t) => [unique('revisoes_projeto_numero').on(t.projetoId, t.numero)],
);

export const mudancasStatus = pgTable('mudancas_status', {
  ...registro(),
  anterior: statusProjeto('anterior').notNull(),
  novo: statusProjeto('novo').notNull(),
  projetoId: integer('projeto_id')
    .notNull()
    .references(() => projetos.id),
});

export const versoes = pgTable(
  'versoes',
  {
    ...registro(),
    numero: integer('numero').notNull(),
    linkDrive: text('link_drive').notNull(),
    observacoes: text('observacoes').notNull().default(''),
    projetoId: integer('projeto_id')
      .notNull()
      .references(() => projetos.id),
  },
  (t) => [unique('versoes_projeto_numero').on(t.projetoId, t.numero)],
);

export const solicitacoes = pgTable('solicitacoes_alteracao', {
  ...registro(),
  descricao: text('descricao').notNull(),
  /** Posição no vídeo em segundos (mostrada como mm:ss). */
  tempoVideoSegundos: integer('tempo_video_segundos'),
  situacao: situacaoSolicitacao('situacao').notNull().default('Pendente'),
  versaoId: integer('versao_id')
    .notNull()
    .references(() => versoes.id),
});

export const mudancasSituacao = pgTable('mudancas_situacao', {
  ...registro(),
  anterior: situacaoSolicitacao('anterior').notNull(),
  nova: situacaoSolicitacao('nova').notNull(),
  justificativa: text('justificativa'),
  solicitacaoId: integer('solicitacao_id')
    .notNull()
    .references(() => solicitacoes.id),
});

export const aprovacoes = pgTable('aprovacoes', {
  ...registro(),
  /** Uma versão tem no máximo uma aprovação (multiplicidade 0..1). */
  versaoId: integer('versao_id')
    .notNull()
    .unique()
    .references(() => versoes.id),
});

// ---------- Associações (para as consultas com `with`) ----------
export const usuariosRelations = relations(usuarios, ({ one }) => ({
  canalPreferido: one(canais, { fields: [usuarios.canalPreferidoId], references: [canais.id] }),
}));

export const projetosRelations = relations(projetos, ({ one, many }) => ({
  cliente: one(usuarios, { fields: [projetos.clienteId], references: [usuarios.id] }),
  revisoes: many(revisoesBriefing),
  mudancasStatus: many(mudancasStatus),
  versoes: many(versoes),
}));

export const revisoesRelations = relations(revisoesBriefing, ({ one }) => ({
  projeto: one(projetos, { fields: [revisoesBriefing.projetoId], references: [projetos.id] }),
  autor: one(usuarios, { fields: [revisoesBriefing.autorId], references: [usuarios.id] }),
  canalOrigem: one(canais, { fields: [revisoesBriefing.canalOrigemId], references: [canais.id] }),
}));

export const mudancasStatusRelations = relations(mudancasStatus, ({ one }) => ({
  projeto: one(projetos, { fields: [mudancasStatus.projetoId], references: [projetos.id] }),
  autor: one(usuarios, { fields: [mudancasStatus.autorId], references: [usuarios.id] }),
}));

export const versoesRelations = relations(versoes, ({ one, many }) => ({
  projeto: one(projetos, { fields: [versoes.projetoId], references: [projetos.id] }),
  autor: one(usuarios, { fields: [versoes.autorId], references: [usuarios.id] }),
  solicitacoes: many(solicitacoes),
  aprovacao: one(aprovacoes),
}));

export const solicitacoesRelations = relations(solicitacoes, ({ one, many }) => ({
  versao: one(versoes, { fields: [solicitacoes.versaoId], references: [versoes.id] }),
  autor: one(usuarios, { fields: [solicitacoes.autorId], references: [usuarios.id] }),
  canalOrigem: one(canais, { fields: [solicitacoes.canalOrigemId], references: [canais.id] }),
  mudancas: many(mudancasSituacao),
}));

export const mudancasSituacaoRelations = relations(mudancasSituacao, ({ one }) => ({
  solicitacao: one(solicitacoes, { fields: [mudancasSituacao.solicitacaoId], references: [solicitacoes.id] }),
  autor: one(usuarios, { fields: [mudancasSituacao.autorId], references: [usuarios.id] }),
}));

export const aprovacoesRelations = relations(aprovacoes, ({ one }) => ({
  versao: one(versoes, { fields: [aprovacoes.versaoId], references: [versoes.id] }),
  autor: one(usuarios, { fields: [aprovacoes.autorId], references: [usuarios.id] }),
  canalOrigem: one(canais, { fields: [aprovacoes.canalOrigemId], references: [canais.id] }),
}));
