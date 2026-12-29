# PDV Balcão

Sistema de caixa para pequenas lanchonetes e sorveterias. Funciona no computador e no celular, com acesso separado para dono e funcionários.

Nasceu de uma necessidade real: uma sorveteria e lanchonete do interior de Minas Gerais que controlava vendas e fiado manualmente. A versão da loja está publicada e em início de uso. Este repositório traz a versão genérica, com nome, produtos e dados fictícios.

![Tela do caixa](docs/caixa.png)

## O que ele faz

- **Caixa:** carrinho, busca, produtos por tamanho, mais vendidos, troco e observação por item
- **Fiado:** conta por cliente, dia de vencimento, aviso de atraso com som e cobrança pronta para o WhatsApp
- **Estoque:** entradas, saídas, histórico, estoque mínimo e validade
- **Fechamento:** compara o dinheiro esperado com o contado
- **Notas:** soma as vendas por grupo e período e controla quais já tiveram nota emitida (não emite nota fiscal)
- **Equipe:** o dono cria usuários, define quem é dono ou funcionário e bloqueia acessos

| Resumo | Notas | Celular |
|---|---|---|
| ![Resumo](docs/resumo.png) | ![Notas](docs/notas.png) | ![Celular](docs/celular.png) |

## Tecnologias

| Parte | Uso |
|---|---|
| HTML, CSS e JavaScript puro | Interface, sem framework |
| Supabase (PostgreSQL e Auth) | Banco de dados e login |
| Supabase Edge Function (TypeScript) | Criação de usuários e troca de senha |
| Cloudflare Workers | Hospedagem dos arquivos |

## Decisões do projeto

- **A permissão fica no banco, não só na tela.** As regras de acesso por linha (RLS) impedem que um funcionário veja ou altere o que não deve, mesmo chamando a API direto.
- **Nada é apagado.** Lançamentos errados são cancelados com motivo, e o registro permanece.
- **Dinheiro em centavos inteiros**, para evitar erro de arredondamento.
- **Reenvio seguro.** Se a internet cair, tentar de novo usa o mesmo identificador e não grava a venda duas vezes.
- **A chave secreta fica só no servidor**, dentro da Edge Function.

## Como rodar

1. Crie um projeto no [Supabase](https://supabase.com).
2. No SQL Editor, rode os arquivos de `supabase/migrations` em ordem (001 a 005). Se quiser produtos de exemplo, rode também `supabase/seed.sql`.
3. Em Authentication, crie o primeiro usuário, como `seu.nome@loja.local`. O primeiro vira o dono. Depois, desative o cadastro público.
4. Crie a Edge Function `equipe` com o conteúdo de `supabase/functions/equipe/index.ts` e desligue a opção "Verify JWT with legacy secret". A própria função confere se quem chamou é o dono.
5. Copie `web/config.example.js` para `web/config.js` e preencha a URL e a chave **publishable**.
6. Na pasta `web`, rode `python -m http.server 8000` e abra `http://localhost:8000`.

## Próximos passos

- Pedido enviado para a tela da cozinha
- Baixa automática do estoque a cada venda
- Emissão de NFC-e

## Sobre o desenvolvimento

Fiz o levantamento das necessidades da loja, defini as regras de negócio, configurei o Supabase e a Cloudflare, publiquei o sistema e acompanho o uso. O código foi escrito com apoio de IA (Claude).

## Créditos

[supabase-js](https://github.com/supabase/supabase-js) (MIT), ícones [Lucide](https://lucide.dev) (ISC), fontes Baloo 2 e Figtree (OFL).
