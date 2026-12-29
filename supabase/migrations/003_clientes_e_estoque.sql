-- ATUALIZAÇÃO 3: conta mensal do fiado, estoque, vendas com vários itens e trava de dono.
begin;

-- ===== Clientes do fiado (conta mensal) =====
create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) between 1 and 60),
  chave text generated always as (lower(trim(nome))) stored unique,
  telefone text not null default '' check (length(telefone) <= 20),
  dia_vencimento smallint not null default 10 check (dia_vencimento between 1 and 31),
  criado_em timestamptz not null default now()
);
insert into public.clientes (nome)
  select distinct on (lower(trim(cliente))) trim(cliente) from public.fiado order by lower(trim(cliente)), criado_em
  on conflict (chave) do nothing;

create or replace function public.cadastrar_cliente_fiado() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.clientes (nome) values (trim(new.cliente)) on conflict (chave) do nothing;
  return new;
end $$;
drop trigger if exists ao_criar_fiado on public.fiado;
create trigger ao_criar_fiado after insert on public.fiado
  for each row execute function public.cadastrar_cliente_fiado();

alter table public.clientes enable row level security;
drop policy if exists ver on public.clientes;
drop policy if exists criar on public.clientes;
drop policy if exists mudar on public.clientes;
create policy ver on public.clientes for select to authenticated using (public.sou_ativo());
create policy criar on public.clientes for insert to authenticated with check (public.sou_dono());
create policy mudar on public.clientes for update to authenticated using (public.sou_dono()) with check (public.sou_dono());
revoke all on public.clientes from anon, authenticated;
grant select, insert (id, nome, telefone, dia_vencimento), update (telefone, dia_vencimento) on public.clientes to authenticated;

-- ===== Venda com vários itens =====
alter table public.lancamentos add column if not exists itens jsonb;
alter table public.fiado add column if not exists itens jsonb;
alter table public.lancamentos drop constraint if exists lancamentos_descricao_check;
alter table public.lancamentos add constraint lancamentos_descricao_check check (length(descricao) <= 1000);
alter table public.fiado drop constraint if exists fiado_descricao_check;
alter table public.fiado add constraint fiado_descricao_check check (length(descricao) <= 1000);
alter table public.lancamentos drop constraint if exists lancamentos_itens_check;
alter table public.lancamentos add constraint lancamentos_itens_check check (itens is null or (jsonb_typeof(itens) = 'array' and length(itens::text) <= 20000));
alter table public.fiado drop constraint if exists fiado_itens_check;
alter table public.fiado add constraint fiado_itens_check check (itens is null or (jsonb_typeof(itens) = 'array' and length(itens::text) <= 20000));
grant insert (itens) on public.lancamentos to authenticated;
grant insert (itens) on public.fiado to authenticated;

create or replace function public.mais_vendidos(p_inicio date, p_fim date)
returns table (nome text, qtd numeric, total numeric)
language sql stable set search_path = '' as $$
  select i.nome, sum(i.qtd), sum(i.centavos)
  from (select itens from public.lancamentos where data >= p_inicio and data < p_fim and cancelado_em is null and itens is not null
        union all
        select itens from public.fiado where data >= p_inicio and data < p_fim and cancelado_em is null and itens is not null) v
  cross join lateral jsonb_to_recordset(v.itens) as i(nome text, qtd numeric, centavos numeric)
  where i.nome is not null and public.sou_dono()
  group by i.nome order by 2 desc, 3 desc limit 10 $$;

-- ===== Estoque =====
create table if not exists public.estoque (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) between 1 and 80),
  unidade text not null default 'un' check (unidade in ('un','kg','g','L','ml','cx','pct')),
  quantidade numeric(12,3) not null default 0 check (quantidade >= 0),
  minimo numeric(12,3) not null default 0 check (minimo >= 0),
  validade date,
  criado_em timestamptz not null default now()
);
create unique index if not exists estoque_nome_unico on public.estoque (lower(trim(nome)));
create table if not exists public.estoque_mov (
  id uuid primary key,
  item_id uuid not null references public.estoque(id) on delete cascade,
  tipo text not null check (tipo in ('entrada','saida','contagem')),
  quantidade numeric(12,3) not null,
  saldo numeric(12,3) not null,
  motivo text not null default '' check (length(motivo) <= 200),
  por text not null,
  criado_em timestamptz not null default now()
);
create index if not exists estoque_mov_item on public.estoque_mov (item_id, criado_em desc);

create or replace function public.mover_estoque(p_id uuid, p_item uuid, p_tipo text, p_qtd numeric, p_motivo text) returns numeric
language plpgsql security definer set search_path = '' as $$
declare v_atual numeric; v_novo numeric;
begin
  if not public.sou_ativo() then raise exception 'Sem permissão'; end if;
  if p_tipo is null or p_tipo not in ('entrada','saida','contagem') then raise exception 'Movimento inválido.'; end if;
  if p_tipo = 'contagem' and not public.sou_dono() then raise exception 'Só o dono corrige a contagem.'; end if;
  if p_qtd is null or p_qtd < 0 or p_qtd > 999999 or (p_qtd = 0 and p_tipo <> 'contagem') then raise exception 'Quantidade inválida.'; end if;
  select quantidade into v_atual from public.estoque where id = p_item for update;
  if not found then raise exception 'Este item não existe mais.'; end if;
  -- repetir o mesmo envio (internet caiu) não movimenta duas vezes
  if exists (select 1 from public.estoque_mov where id = p_id) then return v_atual; end if;
  v_novo := case p_tipo when 'entrada' then v_atual + p_qtd when 'saida' then v_atual - p_qtd else p_qtd end;
  if v_novo < 0 then raise exception 'Só há % no estoque.', replace(trim_scale(v_atual)::text, '.', ','); end if;
  update public.estoque set quantidade = v_novo where id = p_item;
  insert into public.estoque_mov (id, item_id, tipo, quantidade, saldo, motivo, por)
    values (p_id, p_item, p_tipo, p_qtd, v_novo, left(trim(coalesce(p_motivo, '')), 200), (select email from public.perfis where id = auth.uid()));
  return v_novo;
end $$;

alter table public.estoque enable row level security;
alter table public.estoque_mov enable row level security;
drop policy if exists ver on public.estoque;
drop policy if exists criar on public.estoque;
drop policy if exists mudar on public.estoque;
drop policy if exists apagar on public.estoque;
drop policy if exists ver on public.estoque_mov;
create policy ver on public.estoque for select to authenticated using (public.sou_ativo());
create policy criar on public.estoque for insert to authenticated with check (public.sou_dono());
create policy mudar on public.estoque for update to authenticated using (public.sou_dono()) with check (public.sou_dono());
create policy apagar on public.estoque for delete to authenticated using (public.sou_dono());
create policy ver on public.estoque_mov for select to authenticated using (public.sou_dono());
revoke all on public.estoque, public.estoque_mov from anon, authenticated;
grant select, delete, insert (id, nome, unidade, quantidade, minimo, validade), update (nome, unidade, minimo, validade) on public.estoque to authenticated;
grant select on public.estoque_mov to authenticated;

-- ===== Dono e funcionário: nunca deixar a loja sem dono =====
create or replace function public.manter_um_dono() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.papel = 'dono' and old.ativo and not (new.papel = 'dono' and new.ativo) then
    perform pg_advisory_xact_lock(724001);
    if not exists (select 1 from public.perfis where papel = 'dono' and ativo and id <> old.id) then
      raise exception 'A loja precisa ter pelo menos um dono ativo.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists antes_de_mudar_perfil on public.perfis;
create trigger antes_de_mudar_perfil before update on public.perfis
  for each row execute function public.manter_um_dono();

revoke all on function public.cadastrar_cliente_fiado(), public.manter_um_dono(), public.mais_vendidos(date, date),
  public.mover_estoque(uuid, uuid, text, numeric, text) from public, anon, authenticated;
grant execute on function public.mais_vendidos(date, date), public.mover_estoque(uuid, uuid, text, numeric, text) to authenticated;

notify pgrst, 'reload schema';
commit;
select 'Atualização 3 instalada' as resultado, (select count(*) from public.clientes) as clientes_do_fiado;
