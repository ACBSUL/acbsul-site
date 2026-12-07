// Schema do banco (Supabase/Postgres via Drizzle) — espelha os modelos
// aprovados em src/data/categorias.ts e src/data/produtos.ts, que servem
// de seed (scripts/seed.ts). Campos opcionais = NULL → derivadores compõem
// nome, H1, SEO, alt e mensagem de WhatsApp (mesma regra de produtos.ts).

import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
} from 'drizzle-orm/pg-core';

// Configurações globais do site — linha única (id = 1). Cada campo NULL/vazio
// significa "usar o padrão de src/data/empresa.ts". Editável em /admin/configuracoes.
export const configuracoes = pgTable('configuracoes', {
  id: integer('id').primaryKey().default(1),
  /** número geral de WhatsApp (fallback das categorias sem número) — só dígitos, formato wa.me */
  whatsappGeral: text('whatsapp_geral'),
  /** telefone fixo de exibição, ex.: (51) 3377-3626 */
  telefone: text('telefone'),
  email: text('email'),
  atualizadoEm: timestamp('atualizado_em').notNull().defaultNow(),
});

export const categorias = pgTable('categorias', {
  id: serial('id').primaryKey(),
  /** identificador na URL (/produtos#slug e /produtos/[slug]/...) */
  slug: text('slug').notNull().unique(),
  nome: text('nome').notNull(),
  nomeCurto: text('nome_curto').notNull(),
  /** chave do ícone em cat-icons.ts */
  icone: text('icone').notNull(),
  ordem: integer('ordem').notNull().default(0),
  /** parágrafo editável da página de categoria (IA sugere, admin aprova) */
  introducao: text('introducao'),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  /** roteamento de WhatsApp por categoria (PRD §8) — NULL = número geral */
  whatsappNumero: text('whatsapp_numero'),
  whatsappMensagem: text('whatsapp_mensagem'),
  /** esconder do site sem apagar */
  ativa: boolean('ativa').notNull().default(true),
  criadoEm: timestamp('criado_em').notNull().defaultNow(),
  atualizadoEm: timestamp('atualizado_em').notNull().defaultNow(),
});

export const produtos = pgTable('produtos', {
  id: serial('id').primaryKey(),
  /** identificador na URL — NULL = ainda sem slug (admin sugere a partir do nome) */
  slug: text('slug').unique(),
  /** nome do produto: único campo de identidade (ex.: "Compressor Elétrico Portátil E-AIR T500") */
  nome: text('nome').notNull(),
  categoriaId: integer('categoria_id')
    .notNull()
    .references(() => categorias.id),
  /** 2–3 chips curtos do card */
  specsChips: text('specs_chips').array().notNull().default([]),
  destaque: boolean('destaque').notNull().default(false),

  // ---- conteúdo da página própria (PDP) ----
  pitch: text('pitch'),
  /** parágrafos 150–400 palavras; 1º começa com afirmação direta (§9) */
  descricao: text('descricao').array(),

  // ---- SEO (NULL = derivado) ----
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),

  /** rascunho não aparece no site */
  publicado: boolean('publicado').notNull().default(true),
  criadoEm: timestamp('criado_em').notNull().defaultNow(),
  atualizadoEm: timestamp('atualizado_em').notNull().defaultNow(),
});

export const produtoImagens = pgTable('produto_imagens', {
  id: serial('id').primaryKey(),
  produtoId: integer('produto_id')
    .notNull()
    .references(() => produtos.id, { onDelete: 'cascade' }),
  src: text('src').notNull(),
  /** NULL = derivado (nome + Atlas Copco) */
  alt: text('alt'),
  principal: boolean('principal').notNull().default(false),
  ordem: integer('ordem').notNull().default(0),
});

// Leads recebidos pelo formulário "Solicitar mais informações" (PDP) e afins.
// Salvo antes de redirecionar o lead ao WhatsApp da categoria. Visível em /admin/leads.
export const leads = pgTable('leads', {
  id: serial('id').primaryKey(),
  /** de onde veio o lead: 'produto' (formulário da PDP) ou 'contato-direto' (form da home) */
  origem: text('origem').notNull().default('produto'),
  /** nome do produto de origem (NULL = formulário sem produto específico) */
  produto: text('produto'),
  /** slug da categoria — define o WhatsApp de destino */
  categoriaSlug: text('categoria_slug'),
  nome: text('nome').notNull(),
  telefone: text('telefone').notNull(),
  email: text('email').notNull(),
  /** Compra / Locação / Compra ou locação */
  interesse: text('interesse'),
  /** controle do admin: lead já retornado? (selo "Atendido", independente da etapa) */
  atendido: boolean('atendido').notNull().default(false),
  /** etapa no funil/Kanban: 'aberto' | 'respondido' | 'crm' */
  etapa: text('etapa').notNull().default('aberto'),
  criadoEm: timestamp('criado_em').notNull().defaultNow(),

  // ---- rastreio de campanha (scripts/migrate-leads-rastreio.ts) ----
  /** meta | google | instagram | direto ... (calculada pelo tracking.js) */
  fonte: text('fonte'),
  utmSource: text('utm_source'),
  utmMedium: text('utm_medium'),
  utmCampaign: text('utm_campaign'),
  utmContent: text('utm_content'),
  utmTerm: text('utm_term'),
  /** identificadores de clique do Google Ads */
  gclid: text('gclid'),
  gbraid: text('gbraid'),
  wbraid: text('wbraid'),
  /** identificador de clique da Meta */
  fbclid: text('fbclid'),
  /** URL onde o formulário foi enviado */
  pagina: text('pagina'),
  /** id anônimo do visitante (external_id do Pixel) */
  visitanteId: text('visitante_id'),
  /** campo "Empresa" do formulário (opcional) */
  empresa: text('empresa'),
});

// Popup/banner exibido no site (ex.: divulgação de locação de equipamentos).
// Gerenciado em /admin/popup: ativar, desativar, editar, escolher o gatilho de
// exibição (imediato / atraso / rolagem) e em quais páginas aparece.
// Regra do site: aparece o primeiro popup ATIVO cujo alcance casa com a URL.
export const popups = pgTable('popups', {
  id: serial('id').primaryKey(),
  /** só para o admin se localizar na lista (não aparece no site) */
  nomeInterno: text('nome_interno').notNull().default('Popup'),
  /** linha pequena acima do título, ex.: "Equipamento para locação" */
  rotulo: text('rotulo'),
  titulo: text('titulo').notNull(),
  /** final do título mostrado em azul, ex.: "XAMS 900" */
  tituloDestaque: text('titulo_destaque'),
  texto: text('texto'),
  imagemSrc: text('imagem_src'),
  imagemAlt: text('imagem_alt'),
  botaoTexto: text('botao_texto').notNull().default('SOLICITAR ORÇAMENTO'),
  botaoLink: text('botao_link').notNull().default('/#contato'),

  // ---- quando aparece ----
  /** 'imediato' | 'atraso' | 'rolagem' | 'rolagem-saida' (rolagem OU intenção de saída) */
  gatilho: text('gatilho').notNull().default('atraso'),
  /** segundos de espera quando gatilho = 'atraso' */
  atrasoSegundos: integer('atraso_segundos').notNull().default(5),
  /** % da página rolada quando gatilho = 'rolagem' */
  rolagemPercentual: integer('rolagem_percentual').notNull().default(40),

  // ---- onde aparece ----
  /** 'todo-site' | 'paginas' */
  alcance: text('alcance').notNull().default('todo-site'),
  /** caminhos escolhidos quando alcance = 'paginas'; '*' no fim = prefixo */
  paginas: text('paginas').array().notNull().default([]),

  /** horas até reaparecer para quem já fechou (0 = toda visita) */
  reexibirHoras: integer('reexibir_horas').notNull().default(24),

  ativo: boolean('ativo').notNull().default(false),
  criadoEm: timestamp('criado_em').notNull().defaultNow(),
  atualizadoEm: timestamp('atualizado_em').notNull().defaultNow(),
});

export const produtoSpecs = pgTable('produto_specs', {
  id: serial('id').primaryKey(),
  produtoId: integer('produto_id')
    .notNull()
    .references(() => produtos.id, { onDelete: 'cascade' }),
  rotulo: text('rotulo').notNull(),
  valor: text('valor').notNull(),
  ordem: integer('ordem').notNull().default(0),
});
