/* Hype POP · testes · abre um banco novo, com o simulacro do Supabase e as migrações do repositório.
   Sem DATABASE_URL: PGlite, em memória. Com DATABASE_URL (superusuário de um Postgres 17): um banco por
   abrirBanco(), apagado no fechar(), para os arquivos de teste poderem rodar em paralelo. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SUPABASE = path.resolve(AQUI, '../../supabase');
const PASTA = path.join(SUPABASE, 'migrations');

// Os dois motores devolvem o mesmo: data como texto (AAAA-MM-DD), bigint e numeric como número
const CONVERSORES = {1082: v => v, 20: Number, 1700: Number};

const email = id => `t.${id}@exemplo.invalid`;
/* Identificador de login fixo por pessoa: o auth.uid() de cada uma */
export const uid = id => createHash('md5').update(id).digest('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
/* Valores de um ambiente (vínculos e responsáveis), aplicados entre a 028 e a 029 */
export const lerCorte = nome => fs.readFileSync(path.join(SUPABASE, 'cortes', nome), 'utf8');

const migracoes = () => fs.readdirSync(PASTA).filter(f => /^\d{3}_.*\.sql$/.test(f)).sort();
// pg_cron e pg_net não existem fora do Supabase (os esquemas vêm do simulacro); o resto do arquivo roda como está
const lerMigracao = arquivo => fs.readFileSync(path.join(PASTA, arquivo), 'utf8')
  .replace(/create extension if not exists pg_(cron|net);/g, '');

async function abrirPglite() {
  const {PGlite} = await import('@electric-sql/pglite');
  const {pgcrypto} = await import('@electric-sql/pglite/contrib/pgcrypto');
  const db = await PGlite.create({extensions: {pgcrypto}, parsers: CONVERSORES});
  return {
    conexao: {q: async (sql, params) => (await db.query(sql, params)).rows, exec: async sql => { await db.exec(sql); }},
    outra: async () => null, // PGlite tem uma conexão só
    fechar: () => db.close(),
  };
}

async function abrirPostgres() {
  const {default: pg} = await import('pg');
  const nome = 'hype_teste_' + randomUUID().replaceAll('-', '');
  const conectar = async banco => {
    const url = new URL(process.env.DATABASE_URL);
    if (banco) url.pathname = '/' + banco;
    const c = new pg.Client({
      connectionString: url.href,
      types: {getTypeParser: (oid, formato) => CONVERSORES[oid] ?? pg.types.getTypeParser(oid, formato)},
    });
    await c.connect();
    return c;
  };
  const administrar = async sql => {
    const c = await conectar();
    try { await c.query(sql); } finally { await c.end(); }
  };
  // template0: copiar o template1 falha se outro teste estiver criando o seu banco ao mesmo tempo
  await administrar(`create database ${nome} template template0`);
  const abertas = [];
  const outra = async () => {
    const c = await conectar(nome);
    abertas.push(c);
    return {q: async (sql, params) => (await c.query(sql, params)).rows, exec: async sql => { await c.query(sql); }};
  };
  const fechar = async () => {
    await Promise.all(abertas.map(c => c.end()));
    await administrar(`drop database if exists ${nome} with (force)`);
  };
  try {
    return {conexao: await outra(), outra, fechar};
  } catch (erro) {
    await fechar();
    throw erro;
  }
}

/* q e exec rodam como dono. Dentro de como(id, fn) rodam com o login da pessoa, cada chamada na sua transação, como na API. */
const comIdentidade = ({q, exec}) => ({
  q,
  exec,
  como: async (id, fn) => {
    await q(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({sub: uid(id), email: email(id), role: 'authenticated'})]);
    await exec('set role authenticated');
    try {
      return await fn();
    } finally {
      await exec(`reset role; select set_config('request.jwt.claims', '', false)`);
    }
  },
});

export async function abrirBanco({ate = '999'} = {}) {
  const motor = process.env.DATABASE_URL ? await abrirPostgres() : await abrirPglite();
  const {exec} = motor.conexao;
  const aplicar = async (de, fim) => {
    for (const arquivo of migracoes().filter(f => f.slice(0, 3) >= de && f.slice(0, 3) <= fim)) {
      // O arquivo inteiro vai num único comando: ou entra tudo, ou nada
      try { await exec(lerMigracao(arquivo)); } catch (erro) { erro.message = `${arquivo}: ${erro.message}`; throw erro; }
      // A 003 gera os checklists de hoje(), e nenhum num domingo: sem isto o banco dependeria do dia em que o teste roda
      if (arquivo.startsWith('003')) await exec('delete from execucoes');
    }
  };
  try {
    await exec(fs.readFileSync(path.join(AQUI, 'simulacros.sql'), 'utf8'));
    await aplicar('001', ate);
    // Nenhum e-mail real nos testes; todo mundo já entrou no app uma vez
    await exec(`update pessoas set email = 't.' || id || '@exemplo.invalid'`);
    await exec(`insert into auth.users (id, email, last_sign_in_at) select md5(id)::uuid, email, now() from pessoas`);
  } catch (erro) {
    await motor.fechar();
    throw erro;
  }
  return {
    ...comIdentidade(motor.conexao),
    aplicar,
    segundaConexao: async () => { const c = await motor.outra(); return c && comIdentidade(c); },
    fechar: motor.fechar,
  };
}

/* Insere direto na tabela, com horários em minutos a partir de agora. Devolve o id, ou undefined se o banco não aceitou. */
export async function criarExecucao(b, {rotina, pessoa, inicioMin, prazoMin, data = null}) {
  const [x] = await b.q(`insert into execucoes (data, rotina_id, janela_id, pessoa_id, inicio, prazo)
    values (coalesce($1::date, hoje()), $2, (select min(id) from rotina_janelas where rotina_id = $2 and ativo), $3,
      now() + make_interval(mins => $4::int), now() + make_interval(mins => $5::int)) returning id`, [data, rotina, pessoa, inicioMin, prazoMin]);
  return x?.id;
}
