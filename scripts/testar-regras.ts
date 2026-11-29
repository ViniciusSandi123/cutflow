/**
 * Teste rápido das regras de negócio contra um Postgres de teste.
 * Uso: DATABASE_URL=... npx tsx scripts/testar-regras.ts   (cria um editor novo a cada execução)
 */
import { db } from '../lib/db';
import { registrar, entrar } from '../lib/controles/auth';
import { criarCanal, atualizarCanal, listarCanais, criarCliente, listarClientes } from '../lib/controles/cadastro';
import { criarProjeto, atualizarProjeto, listarResumo, carregarCompleto } from '../lib/controles/projetos';
import * as fluxo from '../lib/controles/fluxo';
import type { Resultado } from '../lib/controles/comum';
import { hoje, situacaoPrazo, lerTempo, formatarTempo } from '../lib/regras';

let falhas = 0;
function espera(nome: string, r: Resultado | { erro: string } | object, deveDar: 'ok' | RegExp) {
  const erro = 'erro' in r ? (r as { erro: string }).erro : null;
  const passou = deveDar === 'ok' ? !erro : !!erro && deveDar.test(erro);
  if (!passou) falhas++;
  console.log(`${passou ? '✓' : '✗'} ${nome}${erro ? ` → ${erro}` : ''}`);
}
const id = (r: Resultado) => ('ok' in r ? r.id! : NaN);
const somaDias = (n: number) => {
  const d = new Date(`${hoje()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const semOrigem = { canalOrigemId: null, dataOrigem: null };

async function main() {
  // Regras puras
  espera('RB15 atrasado', situacaoPrazo(somaDias(-1), 'EmEdicao') === 'Atrasado' ? {} : { erro: 'x' }, 'ok');
  espera('RB15 próximo (2 dias)', situacaoPrazo(somaDias(2), 'EmEdicao') === 'PrazoProximo' ? {} : { erro: 'x' }, 'ok');
  espera('RB15 no prazo (3 dias)', situacaoPrazo(somaDias(3), 'EmEdicao') === 'NoPrazo' ? {} : { erro: 'x' }, 'ok');
  espera('tempo 01:32 = 92s', lerTempo('01:32') === 92 && formatarTempo(92) === '01:32' ? {} : { erro: 'x' }, 'ok');
  espera('tempo inválido', lerTempo('1m32') === undefined ? {} : { erro: 'x' }, 'ok');

  const email = `anakin+${Date.now()}@teste.com`;
  espera('senha curta', await registrar(db, { nome: 'Anakin', email, senha: '123' }), /6 caracteres/);
  const reg = await registrar(db, { nome: 'Anakin', email, senha: 'segredo1' });
  espera('registrar editor', reg, 'ok');
  espera('e-mail repetido', await registrar(db, { nome: 'X', email, senha: 'segredo1' }), /Já existe/);
  espera('login senha errada', await entrar(db, { email, senha: 'errada1' }), /inválidos/);
  espera('login certo', await entrar(db, { email: email.toUpperCase(), senha: 'segredo1' }), 'ok');
  const editorId = (reg as { editorId: number }).editorId;

  // Canais (RB17, RB18)
  let canais = await listarCanais(db, editorId);
  espera('RB17 WhatsApp e Discord criados', canais.length === 2 ? {} : { erro: `${canais.length}` }, 'ok');
  const whats = canais.find((c) => c.nome === 'WhatsApp')!;
  const discord = canais.find((c) => c.nome === 'Discord')!;
  espera('canal nome repetido', await criarCanal(db, editorId, { nome: 'WhatsApp' }), /já tem/);
  espera('novo canal Instagram', await criarCanal(db, editorId, { nome: 'Instagram' }), 'ok');
  espera('RB18 desativar Discord', await atualizarCanal(db, editorId, { id: discord.id, nome: 'Discord', ativo: false }), 'ok');

  // Clientes
  espera('cliente sem nome', await criarCliente(db, editorId, { nome: ' ', email: '', telefone: '', canalPreferidoId: null }), /nome/);
  const cli = await criarCliente(db, editorId, { nome: 'Loja Aurora', email: 'A@B.com', telefone: '', canalPreferidoId: whats.id });
  espera('cliente criado', cli, 'ok');

  // Projeto (RB01)
  const base = { titulo: 'Institucional', descricao: '', complexidade: 'Simples' as const, prazoEntrega: somaDias(10) };
  espera('RB01 projeto sem cliente', await criarProjeto(db, editorId, { ...base, clienteId: null }), /cliente/);
  const proj = await criarProjeto(db, editorId, { ...base, clienteId: id(cli) });
  espera('projeto criado', proj, 'ok');
  const projetoId = id(proj);

  // Status (RB03)
  espera('RB03 Em edição sem briefing', await fluxo.mudarStatus(db, editorId, { projetoId, novo: 'EmEdicao' }), /RB03/);
  espera('Aprovado manual', await fluxo.mudarStatus(db, editorId, { projetoId, novo: 'Aprovado' }), /Aprovar versão/);
  espera('versão em Briefing', await fluxo.registrarVersao(db, editorId, { projetoId, linkDrive: 'https://d.com/1', observacoes: '' }), /Em edição/);

  // Briefing (RB04, RB05, RB11)
  const brief = { projetoId, objetivo: 'Vender', estilo: 'Clean', duracao: '60 s', prazo: somaDias(5), referencias: 'https://a.com\n\nhttps://b.com', motivo: '', ...semOrigem };
  espera('briefing incompleto', await fluxo.registrarBriefing(db, editorId, { ...brief, estilo: '' }), /obrigatórios/);
  espera('RB11 canal sem data', await fluxo.registrarBriefing(db, editorId, { ...brief, canalOrigemId: whats.id, dataOrigem: null }), /RB11/);
  espera('RB11 canal desativado', await fluxo.registrarBriefing(db, editorId, { ...brief, canalOrigemId: discord.id, dataOrigem: hoje() }), /desativado/);
  espera('briefing rev 1 via WhatsApp', await fluxo.registrarBriefing(db, editorId, { ...brief, canalOrigemId: whats.id, dataOrigem: hoje() }), 'ok');
  espera('nada mudou', await fluxo.registrarBriefing(db, editorId, brief), /Nenhum campo/);
  espera('editar prazo pelo projeto bloqueado', await atualizarProjeto(db, editorId, { ...base, prazoEntrega: somaDias(9), clienteId: id(cli), id: projetoId }), /pelo briefing/);
  espera('editar título mantendo prazo (campo desabilitado)', await atualizarProjeto(db, editorId, { ...base, titulo: 'Institucional Aurora', prazoEntrega: null, clienteId: id(cli), id: projetoId }), 'ok');
  espera('Em edição', await fluxo.mudarStatus(db, editorId, { projetoId, novo: 'EmEdicao' }), 'ok');
  espera('RB05 sem motivo', await fluxo.registrarBriefing(db, editorId, { ...brief, duracao: '30 s' }), /RB05/);
  espera('briefing rev 2 com motivo', await fluxo.registrarBriefing(db, editorId, { ...brief, duracao: '30 s', prazo: somaDias(1), motivo: 'Reels' }), 'ok');

  // Versões (RB06, RB07)
  espera('link inválido', await fluxo.registrarVersao(db, editorId, { projetoId, linkDrive: 'drive', observacoes: '' }), /link válido/);
  const v1 = await fluxo.registrarVersao(db, editorId, { projetoId, linkDrive: 'https://drive.google.com/v1', observacoes: 'corte 1' });
  espera('V1 (vai para Em revisão)', v1, 'ok');

  // Solicitações (RB08–RB10)
  espera('tempo inválido', await fluxo.registrarSolicitacao(db, editorId, { versaoId: id(v1), descricao: 'x', tempoVideo: '1m', ...semOrigem }), /mm:ss/);
  const s1 = await fluxo.registrarSolicitacao(db, editorId, { versaoId: id(v1), descricao: 'Trocar trilha', tempoVideo: '01:32', canalOrigemId: whats.id, dataOrigem: hoje() });
  espera('pedido 1', s1, 'ok');
  const s2 = await fluxo.registrarSolicitacao(db, editorId, { versaoId: id(v1), descricao: 'Logo maior', tempoVideo: '', ...semOrigem });
  espera('pedido 2', s2, 'ok');
  espera('RB12 aprovar com pendentes', await fluxo.aprovarVersao(db, editorId, { versaoId: id(v1), ...semOrigem }), /RB12/);
  espera('RB10 recusar sem justificativa', await fluxo.mudarSituacao(db, editorId, { solicitacaoId: id(s2), nova: 'Recusada', justificativa: '' }), /RB10/);
  espera('marcar feita', await fluxo.mudarSituacao(db, editorId, { solicitacaoId: id(s1), nova: 'Feita', justificativa: '' }), 'ok');
  espera('mesma situação', await fluxo.mudarSituacao(db, editorId, { solicitacaoId: id(s1), nova: 'Feita', justificativa: '' }), /já está/);
  espera('recusar com justificativa', await fluxo.mudarSituacao(db, editorId, { solicitacaoId: id(s2), nova: 'Recusada', justificativa: 'Fora do escopo' }), 'ok');

  const v2 = await fluxo.registrarVersao(db, editorId, { projetoId, linkDrive: 'https://drive.google.com/v2', observacoes: '' });
  espera('V2', v2, 'ok');
  espera('RB16 aprovar versão antiga', await fluxo.aprovarVersao(db, editorId, { versaoId: id(v1), ...semOrigem }), /RB16/);
  espera('RB13 entregar sem aprovar', await fluxo.registrarEntrega(db, editorId, { projetoId, linkFinal: 'https://x.com' }), /RB13/);
  espera('aprovar V2 via WhatsApp', await fluxo.aprovarVersao(db, editorId, { versaoId: id(v2), canalOrigemId: whats.id, dataOrigem: hoje() }), 'ok');
  espera('aprovar de novo', await fluxo.aprovarVersao(db, editorId, { versaoId: id(v2), ...semOrigem }), /já foi aprovada/);
  espera('pedido após aprovado', await fluxo.registrarSolicitacao(db, editorId, { versaoId: id(v2), descricao: 'x', tempoVideo: '', ...semOrigem }), /aprovado/);
  espera('entrega sem link', await fluxo.registrarEntrega(db, editorId, { projetoId, linkFinal: '' }), /link/);

  const painelAntes = await listarResumo(db, editorId, true);
  espera('painel mostra o projeto (prazo próximo)', painelAntes.length === 1 && painelAntes[0].situacaoPrazo === 'PrazoProximo' ? {} : { erro: JSON.stringify(painelAntes) }, 'ok');

  espera('entregar', await fluxo.registrarEntrega(db, editorId, { projetoId, linkFinal: 'https://drive.google.com/final' }), 'ok');
  espera('RB14 pedido após entregue', await fluxo.registrarSolicitacao(db, editorId, { versaoId: id(v2), descricao: 'x', tempoVideo: '', ...semOrigem }), /RB14/);
  espera('status após entregue', await fluxo.mudarStatus(db, editorId, { projetoId, novo: 'Pausado' }), /não muda mais/);

  const painel = await listarResumo(db, editorId, true);
  espera('painel sem entregues', painel.length === 0 ? {} : { erro: `${painel.length}` }, 'ok');

  const completo = await carregarCompleto(db, editorId, projetoId);
  const resumo = {
    status: completo?.status,
    revisoes: completo?.revisoes.map((r) => r.numero),
    versoes: completo?.versoes.map((v) => v.numero),
    historicoStatus: completo?.mudancasStatus.map((m) => `${m.anterior}→${m.novo}`).reverse(),
    clientes: (await listarClientes(db, editorId)).map((c) => `${c.nome} (${c.qtdProjetos})`),
  };
  console.log(resumo);
  espera('histórico de status completo', resumo.historicoStatus?.join(',') === 'Briefing→EmEdicao,EmEdicao→EmRevisao,EmRevisao→Aprovado,Aprovado→Entregue' ? {} : { erro: 'x' }, 'ok');

  // Isolamento entre editores (RB02 / RNF06)
  const outro = (await registrar(db, { nome: 'Outro', email: `outro+${Date.now()}@t.com`, senha: 'segredo1' })) as { editorId: number };
  espera('outro editor não vê o projeto', (await carregarCompleto(db, outro.editorId, projetoId)) === null ? {} : { erro: 'vazou' }, 'ok');
  espera('outro editor não usa o cliente', await criarProjeto(db, outro.editorId, { ...base, clienteId: id(cli) }), /cliente/);

  console.log(falhas === 0 ? '\nTudo certo.' : `\n${falhas} falha(s).`);
  process.exit(falhas === 0 ? 0 : 1);
}

main();
