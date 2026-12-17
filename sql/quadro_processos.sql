-- Processos do quadro "Necessário": só admin e gerente. Rode no SQL Editor do Supabase.
create table if not exists quadro_processos(
  bandeira text not null check (bandeira in ('Unicesumar','Uniasselvi')),
  nome text not null check (length(nome) between 1 and 20),
  dados jsonb not null, atualizado_em timestamptz not null default now(),
  primary key (bandeira,nome));
alter table quadro_processos enable row level security;
revoke all on quadro_processos from anon, authenticated;
grant select, insert, update, delete on quadro_processos to authenticated;
drop policy if exists qp_gestao on quadro_processos;
create policy qp_gestao on quadro_processos for all to authenticated
  using (exists(select 1 from portal_perfis where id=auth.uid() and status='ativo' and perfil in ('admin','gerente')))
  with check (exists(select 1 from portal_perfis where id=auth.uid() and status='ativo' and perfil in ('admin','gerente')));
