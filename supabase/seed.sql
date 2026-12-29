-- Produtos fictícios, só para experimentar.
insert into public.produtos (categoria, nome, centavos)
select v.* from (values
  ('Hambúrguer', 'Hambúrguer simples', 1200),
  ('Hambúrguer', 'Hambúrguer com queijo', 1500),
  ('Hambúrguer', 'Hambúrguer da casa', 2200),
  ('Hambúrguer', 'Hambúrguer vegetariano', 2000),
  ('Salgados', 'Coxinha', 700),
  ('Salgados', 'Pão de queijo', 500),
  ('Porções de batata', 'Batata frita', 1800),
  ('Açaí', 'Açaí tradicional 300ml', 1200),
  ('Açaí', 'Açaí tradicional 500ml', 1700),
  ('Açaí', 'Açaí com banana 300ml', 1500),
  ('Açaí', 'Açaí com banana 500ml', 2000),
  ('Sorvetes', 'Casquinha', 500),
  ('Sorvetes', 'Sundae de chocolate', 1200),
  ('Milk-shake', 'Milk-shake de morango', 1600),
  ('Bebidas', 'Refrigerante lata', 600),
  ('Bebidas', 'Suco natural', 900),
  ('Bebidas', 'Água mineral', 300)
) as v (categoria, nome, centavos)
where not exists (select 1 from public.produtos p where p.nome = v.nome);
