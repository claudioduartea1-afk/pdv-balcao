-- ATUALIZAÇÃO 4: fechamento de caixa e botões dos mais vendidos.
-- Precisa da atualização 3 já instalada. Não apaga nada.
begin;

create table if not exists public.fechamentos (
  data date primary key,
  troco integer not null default 0 check (troco >= 0),
  retirado integer not null default 0 check (retirado >= 0),
  contado integer check (contado >= 0),
  esperado integer,
  obs text not null default '' check (length(obs) <= 200),
  por text not null,
  salvo_em timestamptz not null default now()
);
alter table public.fechamentos enable row level security;
drop policy if exists ver on public.fechamentos;
create policy ver on public.fechamentos for select to authenticated using (public.sou_dono());
revoke all on public.fechamentos from anon, authenticated;
grant select on public.fechamentos to authenticated;

-- Sem p_contado: só guarda o troco e a retirada. Com p_contado: fecha o dia.
-- O valor esperado é calculado aqui no banco, a partir dos lançamentos em dinheiro.
create or replace function public.salvar_caixa(p_data date, p_troco integer, p_retirado integer, p_contado integer, p_obs text) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_esperado integer;
begin
  if not public.sou_dono() then raise exception 'Só o dono fecha o caixa.'; end if;
  if p_data is null or p_data > public.hoje_loja() then raise exception 'Data inválida.'; end if;
  if coalesce(p_troco, -1) < 0 or coalesce(p_retirado, -1) < 0 or p_contado < 0 then raise exception 'Valor inválido.'; end if;
  select p_troco - p_retirado + coalesce(sum(case when tipo = 'e' then centavos else -centavos end), 0) into v_esperado
    from public.lancamentos where data = p_data and pagamento = 'Dinheiro' and cancelado_em is null;
  insert into public.fechamentos (data, troco, retirado, contado, esperado, obs, por)
    values (p_data, p_troco, p_retirado, p_contado, case when p_contado is null then null else v_esperado end,
            left(trim(coalesce(p_obs, '')), 200), (select email from public.perfis where id = auth.uid()))
  on conflict (data) do update set troco = excluded.troco, retirado = excluded.retirado, contado = excluded.contado,
    esperado = excluded.esperado, obs = excluded.obs, por = excluded.por, salvo_em = now();
  return v_esperado;
end $$;

-- Os 8 produtos que mais saíram nos últimos 60 dias. Devolve só o produto, sem quantidade nem valor.
create or replace function public.favoritos() returns table (id uuid)
language sql stable security definer set search_path = '' as $$
  select p.id
  from (select itens from public.lancamentos where data > public.hoje_loja() - 60 and cancelado_em is null and itens is not null
        union all
        select itens from public.fiado where data > public.hoje_loja() - 60 and cancelado_em is null and itens is not null) v
  cross join lateral jsonb_to_recordset(v.itens) as i(nome text, qtd numeric)
  join public.produtos p on p.nome = i.nome
  where public.sou_ativo()
  group by p.id, p.nome order by sum(i.qtd) desc, p.nome limit 8 $$;

revoke all on function public.salvar_caixa(date, integer, integer, integer, text), public.favoritos() from public, anon, authenticated;
grant execute on function public.salvar_caixa(date, integer, integer, integer, text), public.favoritos() to authenticated;

notify pgrst, 'reload schema';
commit;
select 'Atualização 4 instalada' as resultado;
