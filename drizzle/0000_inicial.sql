CREATE TYPE "public"."complexidade" AS ENUM('Simples', 'Complexo');--> statement-breakpoint
CREATE TYPE "public"."situacao_solicitacao" AS ENUM('Pendente', 'Feita', 'Recusada');--> statement-breakpoint
CREATE TYPE "public"."status_projeto" AS ENUM('Briefing', 'EmEdicao', 'EmRevisao', 'Aprovado', 'Entregue', 'Pausado', 'Cancelado');--> statement-breakpoint
CREATE TYPE "public"."tipo_usuario" AS ENUM('Editor', 'Cliente');--> statement-breakpoint
CREATE TABLE "aprovacoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"data_hora" timestamp with time zone DEFAULT now() NOT NULL,
	"data_origem" date,
	"autor_id" integer NOT NULL,
	"canal_origem_id" integer,
	"versao_id" integer NOT NULL,
	CONSTRAINT "aprovacoes_versao_id_unique" UNIQUE("versao_id")
);
--> statement-breakpoint
CREATE TABLE "canais" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL,
	"editor_id" integer NOT NULL,
	CONSTRAINT "canais_editor_nome" UNIQUE("editor_id","nome")
);
--> statement-breakpoint
CREATE TABLE "mudancas_situacao" (
	"id" serial PRIMARY KEY NOT NULL,
	"data_hora" timestamp with time zone DEFAULT now() NOT NULL,
	"data_origem" date,
	"autor_id" integer NOT NULL,
	"canal_origem_id" integer,
	"anterior" "situacao_solicitacao" NOT NULL,
	"nova" "situacao_solicitacao" NOT NULL,
	"justificativa" text,
	"solicitacao_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mudancas_status" (
	"id" serial PRIMARY KEY NOT NULL,
	"data_hora" timestamp with time zone DEFAULT now() NOT NULL,
	"data_origem" date,
	"autor_id" integer NOT NULL,
	"canal_origem_id" integer,
	"anterior" "status_projeto" NOT NULL,
	"novo" "status_projeto" NOT NULL,
	"projeto_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "projetos" (
	"id" serial PRIMARY KEY NOT NULL,
	"titulo" text NOT NULL,
	"descricao" text DEFAULT '' NOT NULL,
	"complexidade" "complexidade" DEFAULT 'Simples' NOT NULL,
	"prazo_entrega" date NOT NULL,
	"status" "status_projeto" DEFAULT 'Briefing' NOT NULL,
	"data_criacao" date NOT NULL,
	"link_final" text,
	"data_entrega" date,
	"editor_id" integer NOT NULL,
	"cliente_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "revisoes_briefing" (
	"id" serial PRIMARY KEY NOT NULL,
	"data_hora" timestamp with time zone DEFAULT now() NOT NULL,
	"data_origem" date,
	"autor_id" integer NOT NULL,
	"canal_origem_id" integer,
	"numero" integer NOT NULL,
	"objetivo" text NOT NULL,
	"estilo" text NOT NULL,
	"duracao" text NOT NULL,
	"prazo" date NOT NULL,
	"referencias" text[] DEFAULT '{}'::text[] NOT NULL,
	"motivo" text,
	"projeto_id" integer NOT NULL,
	CONSTRAINT "revisoes_projeto_numero" UNIQUE("projeto_id","numero")
);
--> statement-breakpoint
CREATE TABLE "solicitacoes_alteracao" (
	"id" serial PRIMARY KEY NOT NULL,
	"data_hora" timestamp with time zone DEFAULT now() NOT NULL,
	"data_origem" date,
	"autor_id" integer NOT NULL,
	"canal_origem_id" integer,
	"descricao" text NOT NULL,
	"tempo_video_segundos" integer,
	"situacao" "situacao_solicitacao" DEFAULT 'Pendente' NOT NULL,
	"versao_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" serial PRIMARY KEY NOT NULL,
	"tipo" "tipo_usuario" NOT NULL,
	"nome" text NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"senha_hash" text,
	"telefone" text DEFAULT '' NOT NULL,
	"acesso_ativo" boolean DEFAULT false NOT NULL,
	"canal_preferido_id" integer,
	"editor_id" integer
);
--> statement-breakpoint
CREATE TABLE "versoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"data_hora" timestamp with time zone DEFAULT now() NOT NULL,
	"data_origem" date,
	"autor_id" integer NOT NULL,
	"canal_origem_id" integer,
	"numero" integer NOT NULL,
	"link_drive" text NOT NULL,
	"observacoes" text DEFAULT '' NOT NULL,
	"projeto_id" integer NOT NULL,
	CONSTRAINT "versoes_projeto_numero" UNIQUE("projeto_id","numero")
);
--> statement-breakpoint
ALTER TABLE "aprovacoes" ADD CONSTRAINT "aprovacoes_autor_id_usuarios_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aprovacoes" ADD CONSTRAINT "aprovacoes_canal_origem_id_canais_id_fk" FOREIGN KEY ("canal_origem_id") REFERENCES "public"."canais"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aprovacoes" ADD CONSTRAINT "aprovacoes_versao_id_versoes_id_fk" FOREIGN KEY ("versao_id") REFERENCES "public"."versoes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "canais" ADD CONSTRAINT "canais_editor_id_usuarios_id_fk" FOREIGN KEY ("editor_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mudancas_situacao" ADD CONSTRAINT "mudancas_situacao_autor_id_usuarios_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mudancas_situacao" ADD CONSTRAINT "mudancas_situacao_canal_origem_id_canais_id_fk" FOREIGN KEY ("canal_origem_id") REFERENCES "public"."canais"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mudancas_situacao" ADD CONSTRAINT "mudancas_situacao_solicitacao_id_solicitacoes_alteracao_id_fk" FOREIGN KEY ("solicitacao_id") REFERENCES "public"."solicitacoes_alteracao"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mudancas_status" ADD CONSTRAINT "mudancas_status_autor_id_usuarios_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mudancas_status" ADD CONSTRAINT "mudancas_status_canal_origem_id_canais_id_fk" FOREIGN KEY ("canal_origem_id") REFERENCES "public"."canais"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mudancas_status" ADD CONSTRAINT "mudancas_status_projeto_id_projetos_id_fk" FOREIGN KEY ("projeto_id") REFERENCES "public"."projetos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projetos" ADD CONSTRAINT "projetos_editor_id_usuarios_id_fk" FOREIGN KEY ("editor_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projetos" ADD CONSTRAINT "projetos_cliente_id_usuarios_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revisoes_briefing" ADD CONSTRAINT "revisoes_briefing_autor_id_usuarios_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revisoes_briefing" ADD CONSTRAINT "revisoes_briefing_canal_origem_id_canais_id_fk" FOREIGN KEY ("canal_origem_id") REFERENCES "public"."canais"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revisoes_briefing" ADD CONSTRAINT "revisoes_briefing_projeto_id_projetos_id_fk" FOREIGN KEY ("projeto_id") REFERENCES "public"."projetos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitacoes_alteracao" ADD CONSTRAINT "solicitacoes_alteracao_autor_id_usuarios_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitacoes_alteracao" ADD CONSTRAINT "solicitacoes_alteracao_canal_origem_id_canais_id_fk" FOREIGN KEY ("canal_origem_id") REFERENCES "public"."canais"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitacoes_alteracao" ADD CONSTRAINT "solicitacoes_alteracao_versao_id_versoes_id_fk" FOREIGN KEY ("versao_id") REFERENCES "public"."versoes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_canal_preferido_id_canais_id_fk" FOREIGN KEY ("canal_preferido_id") REFERENCES "public"."canais"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_editor_id_usuarios_id_fk" FOREIGN KEY ("editor_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "versoes" ADD CONSTRAINT "versoes_autor_id_usuarios_id_fk" FOREIGN KEY ("autor_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "versoes" ADD CONSTRAINT "versoes_canal_origem_id_canais_id_fk" FOREIGN KEY ("canal_origem_id") REFERENCES "public"."canais"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "versoes" ADD CONSTRAINT "versoes_projeto_id_projetos_id_fk" FOREIGN KEY ("projeto_id") REFERENCES "public"."projetos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "usuarios_email_editor" ON "usuarios" USING btree ("email") WHERE "usuarios"."tipo" = 'Editor';