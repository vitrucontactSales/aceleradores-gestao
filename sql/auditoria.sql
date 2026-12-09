-- AUDITORIA DE DUPLICIDADE: só admin autorizado + Karen. Rode no SQL Editor do Supabase.
-- Guarda CPF/nome/telefone: nunca em arquivo estático; só nesta tabela, com RLS.
create table if not exists portal_auditoria_acesso(email text primary key);
alter table portal_auditoria_acesso enable row level security; -- sem policy: o app não lê

insert into portal_auditoria_acesso(email)
select lower(email) from portal_perfis
where status='ativo' and perfil in ('admin','gerente') and (nome ilike 'karen araujo nogueira%' or nome ilike 'ren%')
on conflict do nothing;
-- CONFIRA: deve listar exatamente 2 pessoas (você e a Karen). Se errar, apague e insira os e-mails certos.
select a.email,p.nome,p.perfil from portal_auditoria_acesso a join portal_perfis p on lower(p.email)=a.email;

create or replace function portal_pode_auditoria() returns boolean language sql stable security definer set search_path=public as $f$
  select exists(select 1 from portal_auditoria_acesso a join portal_perfis p on lower(p.email)=a.email where p.id=auth.uid() and p.status='ativo')
$f$;
revoke all on function portal_pode_auditoria() from public;
grant execute on function portal_pode_auditoria() to authenticated;

create table if not exists portal_auditoria(grupo text primary key, tipo text not null, dados jsonb not null, atualizado_em timestamptz not null default now());
alter table portal_auditoria enable row level security;
drop policy if exists aud_ler on portal_auditoria;
create policy aud_ler on portal_auditoria for select to authenticated using (portal_pode_auditoria());
revoke all on portal_auditoria from anon, authenticated;
grant select on portal_auditoria to authenticated;
-- Carga dos dados: INSERT em portal_auditoria(grupo,tipo,dados) com tipo 'dup' (duplicidades) ou 'par' (só nome/telefone).
