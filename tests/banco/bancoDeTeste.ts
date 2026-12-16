import { PGlite } from '@electric-sql/pglite'
import amigos from '../../supabase/amigos.sql?raw'
import esquema from '../../supabase/esquema.sql?raw'
import fichas from '../../supabase/fichas.sql?raw'
import juntos from '../../supabase/juntos.sql?raw'

const SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`

export class BancoDeTeste {
  readonly pg: PGlite

  private constructor(pg: PGlite) {
    this.pg = pg
  }

  static async criar() {
    const pg = new PGlite()
    await pg.exec(SUPABASE)
    for (let vez = 0; vez < 2; vez++) {
      await pg.exec(esquema)
      await pg.exec(amigos)
      await pg.exec(fichas)
      await pg.exec(juntos)
    }
    return new BancoDeTeste(pg)
  }

  async copia() {
    return new BancoDeTeste((await this.pg.clone()) as PGlite)
  }

  async como<T = Record<string, unknown>>(uid: string | null, sql: string, valores?: unknown[]) {
    return this.pg.transaction(async (tx) => {
      await tx.query("select set_config('request.uid', $1, true)", [uid ?? ''])
      await tx.exec(`set local role ${uid ? 'authenticated' : 'anon'}`)
      return (await tx.query<T>(sql, valores)).rows
    })
  }

  async conta(uid: string, nascimento: string | null = '1995-03-10') {
    await this.pg.query('insert into auth.users values ($1)', [uid])
    await this.como(
      uid,
      `insert into registros (uid, tabela, id, dados, atualizado_em)
       values ($1, 'perfil', 'perfil', $2, '2026-01-01T00:00:00.000Z')`,
      [uid, JSON.stringify({ nome: 'Nome Secreto', nascimento, pesoMetaKg: 71 })],
    )
  }
}
