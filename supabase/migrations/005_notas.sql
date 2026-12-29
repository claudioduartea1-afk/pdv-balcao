-- ATUALIZAÇÃO 5: aba Notas (vendas somadas por grupo e controle das notas já emitidas).
-- Precisa das atualizações 3 e 4. Pode rodar de novo por cima da versão anterior. Não apaga nada.
begin;

create table if not exists public.notas (
  id uuid primary key,
  inicio date not null,
  fim date not null check (fim >= inicio),
  numero text not null check (length(trim(numero)) between 1 and 60),
  total bigint not null,
  por text not null,
  criado_em timestamptz not null default now()
);
alter table public.notas enable row level security;
drop policy if exists ver on public.notas;
drop policy if exists apagar on public.notas;
create policy ver on public.notas for select to authenticated using (public.sou_dono());
create policy apagar on public.notas for delete to authenticated using (public.sou_dono());
revoke all on public.notas from anon, authenticated;
grant select, delete on public.notas to authenticated;

-- Tudo o que entrou de venda no período, em qualquer forma de pagamento. O fiado conta no dia em que
-- o cliente paga, já separado pelos produtos da compra. Fiado em aberto fica de fora.
create or replace function public.vendas_do_periodo(p_inicio date, p_fim date)
returns table (nome text, categoria text, menu text, qtd numeric, total numeric)
language sql stable security definer set search_path = '' as $$
  with v as (
    select l.itens, l.centavos, l.categoria from public.lancamentos l
      where l.tipo = 'e' and l.categoria <> 'Fiado recebido' and l.cancelado_em is null and l.data between p_inicio and p_fim
    union all
    select f.itens, f.centavos, 'Fiado recebido' from public.fiado f join public.lancamentos l on l.id = f.recebimento_id
      where f.cancelado_em is null and l.cancelado_em is null and l.data between p_inicio and p_fim
  ), i as (
    select x.nome, x.categoria, x.qtd, x.centavos from v cross join lateral jsonb_to_recordset(v.itens) as x(nome text, categoria text, qtd numeric, centavos numeric) where v.itens is not null
    union all
    select v.categoria, v.categoria, 1, v.centavos from v where v.itens is null
  )
  select i.nome, i.categoria, (select p.categoria from public.produtos p where p.nome = i.nome limit 1), sum(i.qtd), sum(i.centavos)
  from i where public.sou_dono() group by i.nome, i.categoria $$;

create or replace function public.registrar_nota(p_id uuid, p_inicio date, p_fim date, p_numero text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_total bigint; v_outra record;
begin
  if not public.sou_dono() then raise exception 'Só o dono registra notas.'; end if;
  if p_inicio is null or p_fim is null or p_fim < p_inicio or p_fim > public.hoje_loja() then raise exception 'Período inválido.'; end if;
  perform pg_advisory_xact_lock(724002);
  select total into v_total from public.notas where id = p_id;
  if found then return v_total; end if; -- repetir o envio não registra duas vezes
  select * into v_outra from public.notas where inicio <= p_fim and fim >= p_inicio order by inicio limit 1;
  if found then raise exception 'Este período já tem a nota % (% a %).', v_outra.numero, to_char(v_outra.inicio, 'DD/MM/YYYY'), to_char(v_outra.fim, 'DD/MM/YYYY'); end if;
  select coalesce(sum(total), 0) into v_total from public.vendas_do_periodo(p_inicio, p_fim);
  if v_total <= 0 then raise exception 'Não há vendas neste período.'; end if;
  insert into public.notas (id, inicio, fim, numero, total, por)
    values (p_id, p_inicio, p_fim, trim(p_numero), v_total, (select email from public.perfis where id = auth.uid()));
  return v_total;
end $$;

-- Notas com o total de hoje ao lado, para mostrar se alguma venda mudou depois.
create or replace function public.listar_notas()
returns table (id uuid, inicio date, fim date, numero text, total bigint, por text, criado_em timestamptz, atual bigint)
language sql stable security definer set search_path = '' as $$
  select n.id, n.inicio, n.fim, n.numero, n.total, n.por, n.criado_em,
    (select coalesce(sum(v.total), 0)::bigint from public.vendas_do_periodo(n.inicio, n.fim) v)
  from (select * from public.notas where public.sou_dono() order by fim desc limit 12) n order by n.fim desc $$;

revoke all on function public.vendas_do_periodo(date, date), public.registrar_nota(uuid, date, date, text), public.listar_notas() from public, anon, authenticated;
grant execute on function public.vendas_do_periodo(date, date), public.registrar_nota(uuid, date, date, text), public.listar_notas() to authenticated;

notify pgrst, 'reload schema';
commit;
select 'Atualização 5 instalada' as resultado;
