-- PDV Balcão: rode este arquivo UMA vez, inteiro, no SQL Editor do Supabase.
-- O PRIMEIRO usuário criado depois disso vira o dono. Os demais entram como
-- funcionários bloqueados, até o dono liberar na tela "Equipe".
begin;

create function public.hoje_loja() returns date
language sql stable set search_path = '' as
$$ select (now() at time zone 'America/Sao_Paulo')::date $$;

create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  papel text not null default 'funcionario' check (papel in ('dono','funcionario')),
  ativo boolean not null default false
);

create table public.produtos (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) between 1 and 60),
  centavos integer not null check (centavos > 0)
);

create table public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('e','s')),
  centavos integer not null check (centavos > 0),
  categoria text not null check (length(categoria) <= 60),
  pagamento text not null check (pagamento in ('Pix','Dinheiro','Débito','Crédito')),
  data date not null default public.hoje_loja(),
  descricao text not null default '' check (length(descricao) <= 200),
  criado_por uuid default auth.uid() references public.perfis(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index on public.lancamentos (data);

-- Dívida em aberto = recebimento_id vazio. Se o dono apagar o recebimento
-- do caixa, a dívida reabre sozinha.
create table public.fiado (
  id uuid primary key default gen_random_uuid(),
  cliente text not null check (length(trim(cliente)) between 1 and 60),
  centavos integer not null check (centavos > 0),
  descricao text not null default '' check (length(descricao) <= 200),
  data date not null default public.hoje_loja(),
  recebimento_id uuid references public.lancamentos(id) on delete set null,
  criado_por uuid default auth.uid() references public.perfis(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index on public.fiado (recebimento_id);

create function public.sou_ativo() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.perfis where id = auth.uid() and ativo) $$;

create function public.sou_dono() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.perfis where id = auth.uid() and ativo and papel = 'dono') $$;

-- Cria o perfil de cada usuário novo.
create function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare primeiro boolean;
begin
  lock table public.perfis in share row exclusive mode;
  primeiro := not exists (select 1 from public.perfis);
  insert into public.perfis (id, email, papel, ativo)
  values (new.id, coalesce(new.email, ''), case when primeiro then 'dono' else 'funcionario' end, primeiro);
  return new;
end $$;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.novo_usuario();

-- Recebe as dívidas marcadas: grava a entrada no caixa e quita tudo junto, ou nada.
create function public.receber_fiado(p_ids uuid[], p_pagamento text) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_total integer; v_qtd integer; v_cliente text; v_clientes integer; v_id uuid := gen_random_uuid();
begin
  if not public.sou_ativo() then raise exception 'Sem permissão'; end if;
  perform 1 from public.fiado where id = any(p_ids) and recebimento_id is null order by id for update;
  select sum(centavos), count(*), min(cliente), count(distinct lower(trim(cliente)))
    into v_total, v_qtd, v_cliente, v_clientes
    from public.fiado where id = any(p_ids) and recebimento_id is null;
  if v_qtd = 0 or v_qtd <> cardinality(p_ids) or v_clientes <> 1 then
    raise exception 'A lista de fiado mudou. Confira de novo.';
  end if;
  insert into public.lancamentos (id, tipo, centavos, categoria, pagamento, descricao)
    values (v_id, 'e', v_total, 'Fiado recebido', p_pagamento, v_cliente);
  update public.fiado set recebimento_id = v_id where id = any(p_ids);
  return v_total;
end $$;

-- Totais. Roda com a permissão de quem chama, então o funcionário só soma o que ele pode ver.
create function public.resumo(p_inicio date, p_fim date)
returns table (tipo text, pagamento text, total bigint)
language sql stable set search_path = '' as $$
  select l.tipo, l.pagamento, sum(l.centavos)::bigint from public.lancamentos l
  where l.data >= p_inicio and l.data < p_fim group by l.tipo, l.pagamento $$;

-- Permissões
alter table public.perfis enable row level security;
alter table public.produtos enable row level security;
alter table public.lancamentos enable row level security;
alter table public.fiado enable row level security;

create policy ver on public.perfis for select to authenticated using (id = auth.uid() or public.sou_dono());
create policy mudar on public.perfis for update to authenticated
  using (public.sou_dono() and id <> auth.uid()) with check (public.sou_dono());

create policy ver on public.produtos for select to authenticated using (public.sou_ativo());
create policy criar on public.produtos for insert to authenticated with check (public.sou_dono());
create policy apagar on public.produtos for delete to authenticated using (public.sou_dono());

-- Funcionário: lança só entradas de hoje e vê só as próprias de hoje.
create policy ver on public.lancamentos for select to authenticated
  using (public.sou_dono() or (public.sou_ativo() and criado_por = auth.uid() and data = public.hoje_loja()));
create policy criar on public.lancamentos for insert to authenticated
  with check (public.sou_dono() or (public.sou_ativo() and tipo = 'e' and data = public.hoje_loja()));
create policy apagar on public.lancamentos for delete to authenticated using (public.sou_dono());

create policy ver on public.fiado for select to authenticated using (public.sou_ativo());
create policy criar on public.fiado for insert to authenticated
  with check (public.sou_dono() or (public.sou_ativo() and data = public.hoje_loja()));
create policy apagar on public.fiado for delete to authenticated using (public.sou_dono());

revoke all on public.perfis, public.produtos, public.lancamentos, public.fiado from anon, authenticated;
grant select, update (papel, ativo) on public.perfis to authenticated;
grant select, delete, insert (id, nome, centavos) on public.produtos to authenticated;
grant select, delete, insert (id, tipo, centavos, categoria, pagamento, data, descricao) on public.lancamentos to authenticated;
grant select, delete, insert (id, cliente, centavos, descricao, data) on public.fiado to authenticated;

revoke all on function public.novo_usuario(), public.receber_fiado(uuid[], text), public.resumo(date, date),
  public.sou_ativo(), public.sou_dono(), public.hoje_loja() from public, anon, authenticated;
grant execute on function public.receber_fiado(uuid[], text), public.resumo(date, date),
  public.sou_ativo(), public.sou_dono(), public.hoje_loja() to authenticated;

commit;
