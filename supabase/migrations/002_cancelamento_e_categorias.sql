-- Cancelamento com motivo (no lugar de apagar) e categorias de produto.
begin;

alter table public.lancamentos
  add column if not exists cancelado_em timestamptz,
  add column if not exists cancelado_por text,
  add column if not exists cancelado_motivo text;
alter table public.fiado
  add column if not exists cancelado_em timestamptz,
  add column if not exists cancelado_por text,
  add column if not exists cancelado_motivo text;

-- Pela tela, ninguém mais apaga, nem o dono.
drop policy if exists apagar on public.lancamentos;
drop policy if exists apagar on public.fiado;
revoke delete on public.lancamentos, public.fiado from authenticated;

create or replace function public.cancelar_lancamento(p_id uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_dono() then raise exception 'Só o dono pode cancelar.'; end if;
  if length(trim(coalesce(p_motivo, ''))) not between 3 and 200 then raise exception 'Escreva o motivo.'; end if;
  update public.lancamentos set cancelado_em = now(), cancelado_motivo = trim(p_motivo),
    cancelado_por = (select email from public.perfis where id = auth.uid())
    where id = p_id and cancelado_em is null;
  if not found then raise exception 'Este lançamento já foi cancelado.'; end if;
  -- se era um recebimento de fiado, a dívida volta a ficar em aberto
  update public.fiado set recebimento_id = null where recebimento_id = p_id;
end $$;

create or replace function public.cancelar_fiado(p_id uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_dono() then raise exception 'Só o dono pode cancelar.'; end if;
  if length(trim(coalesce(p_motivo, ''))) not between 3 and 200 then raise exception 'Escreva o motivo.'; end if;
  update public.fiado set cancelado_em = now(), cancelado_motivo = trim(p_motivo),
    cancelado_por = (select email from public.perfis where id = auth.uid())
    where id = p_id and cancelado_em is null and recebimento_id is null;
  if not found then raise exception 'Este fiado já foi recebido ou cancelado.'; end if;
end $$;

create or replace function public.receber_fiado(p_ids uuid[], p_pagamento text) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_total integer; v_qtd integer; v_cliente text; v_clientes integer; v_id uuid := gen_random_uuid();
begin
  if not public.sou_ativo() then raise exception 'Sem permissão'; end if;
  perform 1 from public.fiado where id = any(p_ids) and recebimento_id is null and cancelado_em is null order by id for update;
  select sum(centavos), count(*), min(cliente), count(distinct lower(trim(cliente)))
    into v_total, v_qtd, v_cliente, v_clientes
    from public.fiado where id = any(p_ids) and recebimento_id is null and cancelado_em is null;
  if v_qtd = 0 or v_qtd <> cardinality(p_ids) or v_clientes <> 1 then
    raise exception 'A lista de fiado mudou. Confira de novo.';
  end if;
  insert into public.lancamentos (id, tipo, centavos, categoria, pagamento, descricao)
    values (v_id, 'e', v_total, 'Fiado recebido', p_pagamento, v_cliente);
  update public.fiado set recebimento_id = v_id where id = any(p_ids);
  return v_total;
end $$;

create or replace function public.resumo(p_inicio date, p_fim date)
returns table (tipo text, pagamento text, total bigint)
language sql stable set search_path = '' as $$
  select l.tipo, l.pagamento, sum(l.centavos)::bigint from public.lancamentos l
  where l.data >= p_inicio and l.data < p_fim and l.cancelado_em is null group by l.tipo, l.pagamento $$;

revoke all on function public.cancelar_lancamento(uuid, text), public.cancelar_fiado(uuid, text) from public, anon, authenticated;
grant execute on function public.cancelar_lancamento(uuid, text), public.cancelar_fiado(uuid, text) to authenticated;

notify pgrst, 'reload schema';
commit;


-- ===== Atualização 3: categorias, edição de preço e cardápio =====
begin;
alter table public.produtos
  add column if not exists categoria text not null default 'Outros' check (length(trim(categoria)) between 1 and 60),
  add column if not exists descricao text not null default '' check (length(descricao) <= 300);
alter table public.produtos drop constraint if exists produtos_nome_check;
alter table public.produtos add constraint produtos_nome_check check (length(trim(nome)) between 1 and 120);
grant insert (id, nome, centavos, categoria, descricao), update (nome, centavos, categoria, descricao) on public.produtos to authenticated;
drop policy if exists mudar on public.produtos;
create policy mudar on public.produtos for update to authenticated using (public.sou_dono()) with check (public.sou_dono());

notify pgrst, 'reload schema';
commit;
