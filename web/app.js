"use strict";
if (location.protocol === "http:" && !/^(localhost|127\.)/.test(location.hostname)) location.replace("https:" + location.href.slice(5));
const $ = id => document.getElementById(id);
const CATS = {
  e: ["Sorvetes", "Açaí", "Lanches", "Bebidas", "Outras entradas"],
  s: ["Mercadoria", "Salários", "Aluguel", "Água, luz e internet", "Impostos", "Outras saídas"]
};
const DOMINIO = "@loja.local"; // completa o login nome.sobrenome; não é um e-mail de verdade
const paraEmail = t => { t = t.trim().toLowerCase(); return t.includes("@") ? t : t + DOMINIO; };
const nomeLogin = e => (e || "").endsWith(DOMINIO) ? e.slice(0, -DOMINIO.length) : e;
const LIMITE = 200; // lançamentos mostrados na lista (os totais somam todos)
const brl = c => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dia = d => d.split("-").reverse().join("/");
const hojeLoja = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });

const ICONES = {"Notas": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M13 16H8\" /> <path d=\"M14 8H8\" /> <path d=\"M16 12H8\" /> <path d=\"M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z\" /></svg>", "Caixa": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"m15 11-1 9\" /> <path d=\"m19 11-4-7\" /> <path d=\"M2 11h20\" /> <path d=\"m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4\" /> <path d=\"M4.5 15.5h15\" /> <path d=\"m5 11 4-7\" /> <path d=\"m9 11 1 9\" /></svg>", "Fiado": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4\" /> <path d=\"M2 6h4\" /> <path d=\"M2 10h4\" /> <path d=\"M2 14h4\" /> <path d=\"M2 18h4\" /> <path d=\"M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z\" /></svg>", "Estoque": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z\" /> <path d=\"M12 22V12\" /> <polyline points=\"3.29 7 12 12 20.71 7\" /> <path d=\"m7.5 4.27 9 5.15\" /></svg>", "Fechamento": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect width=\"16\" height=\"20\" x=\"4\" y=\"2\" rx=\"2\" /> <line x1=\"8\" x2=\"16\" y1=\"6\" y2=\"6\" /> <line x1=\"16\" x2=\"16\" y1=\"14\" y2=\"18\" /> <path d=\"M16 10h.01\" /> <path d=\"M12 10h.01\" /> <path d=\"M8 10h.01\" /> <path d=\"M12 14h.01\" /> <path d=\"M8 14h.01\" /> <path d=\"M12 18h.01\" /> <path d=\"M8 18h.01\" /></svg>", "Resumo": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 3v16a2 2 0 0 0 2 2h16\" /> <path d=\"M18 17V9\" /> <path d=\"M13 17V5\" /> <path d=\"M8 17v-3\" /></svg>", "Produtos": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z\" /> <circle cx=\"7.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" /></svg>", "Equipe": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <path d=\"M16 3.128a4 4 0 0 1 0 7.744\" /> <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" /></svg>", "Senha": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\" /> <circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" /></svg>", "Mais": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"1\" /> <circle cx=\"19\" cy=\"12\" r=\"1\" /> <circle cx=\"5\" cy=\"12\" r=\"1\" /></svg>", "sino": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M10.268 21a2 2 0 0 0 3.464 0\" /> <path d=\"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326\" /></svg>", "mudo": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M10.268 21a2 2 0 0 0 3.464 0\" /> <path d=\"M17 17H4a1 1 0 0 1-.74-1.673C4.59 13.956 6 12.499 6 8a6 6 0 0 1 .258-1.742\" /> <path d=\"m2 2 20 20\" /> <path d=\"M8.668 3.01A6 6 0 0 1 18 8c0 2.687.77 4.653 1.707 6.05\" /></svg>", "sair": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"m16 17 5-5-5-5\" /> <path d=\"M21 12H9\" /> <path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\" /></svg>", "alerta": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\" /> <path d=\"M12 9v4\" /> <path d=\"M12 17h.01\" /></svg>"};
const icone = n => { const t = document.createElement("template"); t.innerHTML = ICONES[n]; return t.content.firstChild; }; // só ícones fixos, nunca dados
const LOJA = "Minha Loja"; // aparece nas mensagens e no resumo do dia
const AVISO_DIAS = 3, VALIDADE_DIAS = 7; // com quantos dias de antecedência avisar
let sb, eu = null, prods = [], clientes = [], contas = [], carrinho = [], hoje = hojeLoja(), pendente = {};

// "8,50", "8.50", "1.000" e "1.000,00" -> centavos
function centavos(t) {
  t = t.replace(/[^\d.,]/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  return Math.round(Number(t) * 100);
}
function el(tag, txt = "", cls = "") {
  const e = document.createElement(tag); e.textContent = txt; if (cls) e.className = cls; return e;
}
function erro(x) {
  const m = (x && x.message) || "desconhecido";
  if (/fetch|network|timeout|timed out|abort/i.test(m)) return "Sem resposta do servidor. Confira a internet e tente de novo.";
  if (x.code === "42501") return "Você não tem permissão para isso.";
  return "Não deu certo. " + m;
}
// randomUUID não existe em alguns celulares quando o arquivo é aberto direto
function novoId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
  const h = [...b].map(x => x.toString(16).padStart(2, "0")).join("");
  return h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}
async function ok(consulta) { const { data, error } = await consulta; if (error) throw error; return data; }
// Repetir o mesmo envio depois de uma falha usa o mesmo id, para nada ser gravado em dobro.
async function gravar(tabela, dados) {
  const k = JSON.stringify(dados);
  if (pendente[tabela]?.k !== k) pendente[tabela] = { k, id: novoId() };
  const { error } = await sb.from(tabela).insert({ id: pendente[tabela].id, ...dados });
  if (error && error.code !== "23505") throw error;
  delete pendente[tabela];
}
// Botão que pede um segundo toque antes de agir
function botaoConfirma(txt, acao, msg, cls) {
  const b = el("button", txt, cls); b.type = "button"; let t;
  b.onclick = async () => {
    if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = "Confirmar"; t = setTimeout(() => { delete b.dataset.ok; b.textContent = txt; }, 4000); return; }
    clearTimeout(t); b.disabled = true;
    try { await acao(); await carregar(); } catch (x) { $(msg).textContent = erro(x); b.disabled = false; delete b.dataset.ok; b.textContent = txt; }
  };
  return b;
}
// Botão Cancelar: abre um campo de motivo embaixo da linha
function botaoCancelar(linha, funcao, id, msg) {
  const b = el("button", "Cancelar"); b.type = "button";
  b.onclick = () => {
    if (linha.nextSibling?.classList?.contains("canc")) { linha.nextSibling.remove(); return; }
    document.querySelectorAll(".canc").forEach(x => x.remove());
    const f = el("form", "", "canc"), lb = el("label", "Motivo do cancelamento"), i = el("input"), ok2 = el("button", "Confirmar cancelamento", "p"), st = el("p");
    i.maxLength = 200; i.required = true; i.minLength = 3; i.placeholder = "ex.: valor errado"; st.setAttribute("role", "status");
    lb.append(i); f.append(lb, ok2, st);
    f.onsubmit = async e => {
      e.preventDefault(); ok2.disabled = true; st.textContent = "Cancelando…";
      try { await ok(sb.rpc(funcao, { p_id: id, p_motivo: i.value })); $(msg).textContent = "Cancelado."; f.remove(); await carregar(); }
      catch (x) { st.textContent = erro(x); ok2.disabled = false; }
    };
    linha.after(f); i.focus();
  };
  return b;
}
const quandoCancelou = i => "Cancelado por " + nomeLogin(i.cancelado_por) + " em " +
  new Date(i.cancelado_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }) + " · " + i.cancelado_motivo;
async function enviar(botao, msg, acao) {
  botao.disabled = true; $(msg).textContent = "Salvando…";
  try { $(msg).textContent = await acao(); } catch (x) { $(msg).textContent = erro(x); botao.disabled = false; return; }
  botao.disabled = false; carregar();
}
const dono = () => eu?.papel === "dono";

/* ---------- telas ---------- */
function abrir(nome) {
  document.querySelectorAll("[data-aba]").forEach(s => s.hidden = s.dataset.aba !== nome);
  const mudou = $("titulo").textContent !== nome; $("titulo").textContent = nome;
  [...$("nav").children].forEach(b => b.setAttribute("aria-current", b.dataset.nome === nome || (b.classList.contains("mais") && !![...$("nav").children].find(x => x.dataset.nome === nome && x.classList.contains("extra")))));
  $("nav").classList.remove("aberta"); if (mudou) scrollTo(0, 0);
}
function cats() {
  const e = $("tipo").value === "e";
  $("cat").replaceChildren(...CATS[$("tipo").value].map(t => new Option(t)));
  document.querySelectorAll(".venda").forEach(x => x.hidden = !e);
  $("avulso").open = !e; $("avulso").querySelector("summary").textContent = e ? "Valor avulso, fora do cardápio" : "Saída de dinheiro";
  [...$("seg").children].forEach(b => b.setAttribute("aria-pressed", b.dataset.t === $("tipo").value));
  if (!e) { if ($("pag").value === "Fiado") $("pag").value = "Pix"; }
  $("pag").querySelector("[value=Fiado]").disabled = !e;
  verCarrinho(); pagamento();
}
/* ---------- venda com vários itens ---------- */
let comandaVisivel = false; // no celular, a barra "Ver venda" some quando a comanda já está na tela
const totalCarrinho = () => carrinho.reduce((s, i) => s + i.centavos, 0);
function verCarrinho() {
  const e = $("tipo").value === "e", t = totalCarrinho();
  $("tcar").textContent = e ? "Venda atual" : "Pagamento da saída";
  $("itens").replaceChildren(...(!e ? [] : carrinho.length ? carrinho.map(i => {
    const d = el("div", "", "it"), l = el("div", "", "l"), m = el("div", "", "m"), bt = (t, nome, fn, c) => { const b = el("button", t, c); b.type = "button"; if (nome) b.setAttribute("aria-label", nome + " " + i.nome); b.onclick = fn; return b; };
    const muda = n => { i.qtd += n; i.centavos = i.unit * i.qtd; if (i.qtd < 1) carrinho = carrinho.filter(x => x !== i); verCarrinho(); };
    l.append(el("div", i.nome), el("span", brl(i.centavos)));
    const o = el("input"); o.maxLength = 100; o.placeholder = "ex.: sem milho"; o.value = i.obs; o.hidden = !i.obs; o.setAttribute("aria-label", "Observação de " + i.nome); o.oninput = () => { i.obs = o.value; };
    m.append(bt("−", "Tirar um", () => muda(-1)), el("b", String(i.qtd)), bt("+", "Mais um", () => muda(1)), bt("Observação", "", () => { o.hidden = false; o.focus(); }, "obs"));
    d.append(l, m, o); return d;
  }) : [el("p", "Toque nos produtos para montar a venda.", "vazio")]));
  const q = carrinho.reduce((n, i) => n + i.qtd, 0); $("irvenda").hidden = !e || !q || comandaVisivel; $("irvenda").textContent = "Ver venda: " + q + (q === 1 ? " item, " : " itens, ") + brl(t);
  $("total").textContent = e ? brl(t) : "";
  $("fin").textContent = e ? (t ? "Finalizar venda · " + brl(t) : "Finalizar venda") : "Lançar saída";
  verTroco();
}
function verTroco() {
  const dado = centavos($("dado").value), t = totalCarrinho();
  $("troco").textContent = !(dado > 0) || !t ? "" : dado < t ? "Faltam " + brl(t - dado) : "Troco: " + brl(dado - t);
}
function pagamento() {
  const p = $("pag").value;
  $("lcli").hidden = p !== "Fiado"; $("ldado").hidden = p !== "Dinheiro" || $("tipo").value !== "e";
  if ($("ldado").hidden) $("dado").value = ""; verTroco(); delete $("fin").dataset.risco;
}
const semAcento = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const combina = (p, busca) => { const t = semAcento(p.nome + " " + p.categoria); return semAcento(busca).split(/\s+/).every(x => t.includes(x)); };
function porCategoria(l) { const g = new Map(); l.forEach(p => { if (!g.has(p.categoria)) g.set(p.categoria, []); g.get(p.categoria).push(p); }); return g; }
// categoria do cardápio -> categoria do caixa
const catCaixa = c => /a[cç]a[ií]/i.test(c) ? "Açaí" : /shake|sundae|brownie|sorvete/i.test(c) ? "Sorvetes" : /hamb|batata|salgad|past[eé]/i.test(c) ? "Lanches" : /bebida/i.test(c) ? "Bebidas" : null;
const corProduto = c => ({ "Açaí": "acai", "Sorvetes": "sorvete", "Lanches": "lanche", "Bebidas": "bebida" })[catCaixa(c)] || "outro";
function adicionar(p) {
  const i = carrinho.find(x => x.id === p.id && !x.obs.trim() && x.unit === p.centavos);
  if (i) { i.qtd++; i.centavos = i.unit * i.qtd; } else carrinho.push({ id: p.id, nome: p.nome, qtd: 1, unit: p.centavos, centavos: p.centavos, categoria: catCaixa(p.categoria) || "Outras entradas", obs: "" });
  $("finmsg").textContent = ""; verCarrinho();
}
let favoritos = [], chip = "", gradeTxt = "";
const MAIS = "Mais vendidos";
// ordem do cardápio; categoria nova entra antes dos acréscimos
const ORDEM = ["Hambúrguer tradicional", "Hambúrguer artesanal", "Porções de batata", "Salgados assados", "Pastéis fritos", "Açaí gourmet", "Açaí da casa", "Açaí tradicional", "Milk-shake premium", "Milk-shake clássico", "Sundae", "Sorve Brownie"];
const pesoCat = c => /^acréscimo/i.test(c) ? 99 : ORDEM.includes(c) ? ORDEM.indexOf(c) : 50;
function verGrade() {
  const b = $("busca").value.trim(), grupos = porCategoria(prods), nomes = [...(favoritos.length ? [MAIS] : []), ...[...grupos.keys()].sort((a, z) => pesoCat(a) - pesoCat(z) || a.localeCompare(z))];
  if (!nomes.includes(chip)) chip = nomes[0] || "";
  const l = b ? prods.filter(p => combina(p, b)) : chip === MAIS ? favoritos.map(id => prods.find(p => p.id === id)).filter(Boolean) : grupos.get(chip) || [];
  const txt = JSON.stringify([b, chip, nomes, l]); if (txt === gradeTxt) return; gradeTxt = txt; // não redesenha à toa
  $("chips").replaceChildren(...nomes.map(n => { const x = el("button", n); x.type = "button"; x.setAttribute("aria-pressed", !b && n === chip); x.onclick = () => { chip = n; $("busca").value = ""; verGrade(); }; return x; }));
  // junta os tamanhos do mesmo produto em um cartão só
  const g = new Map();
  l.forEach(p => { const m = p.nome.match(/^(.+?)\s+(\d+\s?ml|\((?:pequen[ao]|médi[ao]|grande)\))$/i), base = m ? m[1] : p.nome, k = p.categoria + "|" + base; if (!g.has(k)) g.set(k, { base, cat: p.categoria, v: [] }); g.get(k).v.push({ p, t: m ? m[2].replace(/[()]/g, "") : "" }); });
  $("grade").replaceChildren(...(g.size ? [...g.values()].map(x => {
    if (x.v.length === 1) { const p = x.v[0].p, c = el("button", "", "prod " + corProduto(x.cat)); c.type = "button"; c.append(el("span", p.nome), el("b", brl(p.centavos))); c.onclick = () => adicionar(p); return c; }
    const c = el("div", "", "prod " + corProduto(x.cat)), t = el("div", "", "tam"); c.append(el("span", x.base), t);
    x.v.sort((a, z) => a.p.centavos - z.p.centavos).forEach(({ p, t: tam }) => { const y = el("button", tam); y.type = "button"; y.setAttribute("aria-label", p.nome + ", " + brl(p.centavos)); y.append(el("b", emReais(p.centavos))); y.onclick = () => adicionar(p); t.append(y); });
    return c;
  }) : [el("p", b ? "Nenhum produto com esse nome. Use o valor avulso abaixo." : "Nenhum produto cadastrado ainda.", "vazio")]));
}
function botaoEditar(linha, p) {
  const b = el("button", "Editar"); b.type = "button";
  b.onclick = () => {
    if (linha.nextSibling?.classList?.contains("canc")) { linha.nextSibling.remove(); return; }
    document.querySelectorAll(".canc").forEach(x => x.remove());
    const f = el("form", "", "canc"), g = el("div", "", "g"), a = el("label", "Nome"), c = el("label", "Preço (R$)"), n = el("input"), v = el("input"), sv = el("button", "Salvar", "p"), st = el("p");
    n.value = p.nome; n.maxLength = 120; v.value = (p.centavos / 100).toFixed(2).replace(".", ","); v.inputMode = "decimal"; st.setAttribute("role", "status");
    a.append(n); c.append(v); g.append(a, c);
    const ap = botaoConfirma("Apagar produto", () => ok(sb.from("produtos").delete().eq("id", p.id)), "pmsg"); ap.style.marginTop = "8px";
    f.append(g, sv, ap, st);
    f.onsubmit = async e => {
      e.preventDefault(); const nome = n.value.trim(), x = centavos(v.value);
      if (!nome || !(x > 0)) { st.textContent = "Preencha o nome e o preço (ex.: 8,50)."; return; }
      sv.disabled = true; st.textContent = "Salvando…";
      try {
        const m = await ok(sb.from("produtos").update({ nome, centavos: x }).eq("id", p.id).select("id"));
        if (!m.length) throw new Error("Este produto não existe mais.");
        $("pmsg").textContent = nome + ": " + brl(x) + "."; f.remove(); await carregar();
      } catch (y) { st.textContent = erro(y); sv.disabled = false; }
    };
    linha.after(f); v.focus();
  };
  return b;
}
function verProdutos() {
  verGrade();
  const abertas = new Set([...$("plista").querySelectorAll("details[open]")].map(d => d.dataset.k)), busca = $("pbusca").value.trim(), g = porCategoria(prods.filter(p => combina(p, busca)));
  $("pcats").replaceChildren(...[...porCategoria(prods).keys()].map(c => new Option(c)));
  $("plista").replaceChildren(...(g.size ? [...g].map(([c, ps]) => {
    const d = el("details", "", "grupo"); d.dataset.k = c; d.open = !!busca || abertas.has(c); d.append(el("summary", c + " (" + ps.length + ")"));
    ps.forEach(p => { const r = el("div", "", "r"); r.append(el("div", p.nome), el("span", brl(p.centavos)), botaoEditar(r, p)); d.append(r); });
    return d;
  }) : [el("p", busca ? "Nada encontrado." : "Nenhum produto ainda.")]));
}
function verLista(l) {
  $("tlista").textContent = dono() ? "Lançamentos do mês" : "Minhas vendas de hoje";
  const L = $("lista"); L.replaceChildren();
  if (!l.length) L.append(el("p", "Nada lançado."));
  l.forEach(i => {
    const r = el("div", "", "r"), d = el("div", i.categoria + (i.descricao ? " · " + i.descricao : ""));
    d.append(el("small", [dia(i.data), i.pagamento, dono() && nomeLogin(i.perfis?.email)].filter(Boolean).join(" · ")));
    const v = el("span", (i.tipo === "e" ? "+ " : "− ") + brl(i.centavos), i.tipo === "e" ? "in" : "out");
    r.append(d, v);
    if (i.cancelado_em) { v.className = "risco"; d.append(el("small", quandoCancelou(i), "out")); }
    else if (dono()) r.append(botaoCancelar(r, "cancelar_lancamento", i.id, "msg"));
    L.append(r);
  });
  if (l.length === LIMITE) L.append(el("p", "Mostrando os " + LIMITE + " mais recentes. Os totais do Resumo somam todos."));
}
const chaveCli = t => t.trim().toLowerCase();
// A conta é mensal: o que foi comprado num mês vence no dia combinado do mês seguinte.
function vencimento(data, diaV) {
  const [a, m] = data.split("-").map(Number), y = m === 12 ? a + 1 : a, mm = m === 12 ? 1 : m + 1;
  return y + "-" + String(mm).padStart(2, "0") + "-" + String(Math.min(diaV, new Date(Date.UTC(y, mm, 0)).getUTCDate())).padStart(2, "0");
}
const somaDias = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
function montarContas(l) {
  const g = new Map();
  l.forEach(i => {
    const k = chaveCli(i.cliente);
    if (!g.has(k)) { const c = clientes.find(x => x.chave === k); g.set(k, { k, nome: c?.nome || i.cliente.trim(), cli: c, dia: c?.dia_vencimento || 10, itens: [] }); }
    const c = g.get(k); c.itens.push({ ...i, vence: vencimento(i.data, c.dia) });
  });
  return [...g.values()].map(c => {
    const soma = v => v.reduce((s, i) => s + i.centavos, 0), venc = c.itens.filter(i => i.vence < hoje);
    c.total = soma(c.itens); c.vencidos = venc; c.vencido = soma(venc);
    c.vence = c.itens.map(i => i.vence).sort()[0];
    c.estado = venc.length ? "inadimplente" : c.vence <= somaDias(hoje, AVISO_DIAS) ? "vencendo" : "em dia";
    return c;
  }).sort((a, b) => ["inadimplente", "vencendo", "em dia"].indexOf(a.estado) - ["inadimplente", "vencendo", "em dia"].indexOf(b.estado) || a.nome.localeCompare(b.nome));
}
const quandoVence = d => d === hoje ? "vence hoje" : d === somaDias(hoje, 1) ? "vence amanhã" : d < hoje ? "venceu em " + dia(d) : "vence em " + dia(d);
function botaoCliente(linha, c) {
  const b = el("button", "Editar conta"); b.type = "button";
  b.onclick = () => {
    if (linha.nextSibling?.classList?.contains("canc")) { linha.nextSibling.remove(); return; }
    document.querySelectorAll(".canc").forEach(x => x.remove());
    const f = el("form", "", "canc"), g = el("div", "", "g"), a = el("label", "Vence todo dia"), t = el("label", "WhatsApp (com DDD)"), n = el("input"), w = el("input"), sv = el("button", "Salvar", "p"), st = el("p");
    n.type = "number"; n.min = 1; n.max = 31; n.required = true; n.value = c.dia; w.type = "tel"; w.maxLength = 20; w.placeholder = "31 99999-9999"; w.value = c.cli.telefone; st.setAttribute("role", "status");
    a.append(n); t.append(w); g.append(a, t); f.append(g, sv, st);
    f.onsubmit = async e => {
      e.preventDefault(); sv.disabled = true; st.textContent = "Salvando…";
      try {
        const m = await ok(sb.from("clientes").update({ dia_vencimento: +n.value, telefone: w.value.trim() }).eq("id", c.cli.id).select("id"));
        if (!m.length) throw new Error("Cliente não encontrado.");
        $("fmsg").textContent = "Conta de " + c.nome + " atualizada."; f.remove(); await carregar();
      } catch (x) { st.textContent = erro(x); sv.disabled = false; }
    };
    linha.after(f); n.focus();
  };
  return b;
}
function linkCobranca(c) {
  let n = (c.cli?.telefone || "").replace(/\D/g, ""); if (n.length === 10 || n.length === 11) n = "55" + n;
  if (n.length < 12) return null;
  const venc = c.estado === "inadimplente", txt = "Olá, " + c.nome + "! Aqui é da " + LOJA + ". Passando para lembrar da sua conta: " +
    (venc ? brl(c.vencido) + ", que venceu em " + dia(c.vence) : brl(c.total) + ", que " + quandoVence(c.vence)) + ". Qualquer dúvida, é só chamar. Obrigado!";
  const a = el("a", "Lembrar no WhatsApp", "bt"); a.href = "https://wa.me/" + n + "?text=" + encodeURIComponent(txt); a.target = "_blank"; a.rel = "noopener"; return a;
}
function verFiado(l) {
  const F = $("fiado"), abertos = new Set([...F.querySelectorAll("details[open]")].map(d => d.dataset.k));
  contas = montarContas(l);
  $("clis").replaceChildren(...clientes.map(c => new Option(c.nome)));
  F.replaceChildren();
  if (!contas.length) F.append(el("p", "Ninguém devendo."));
  contas.forEach(c => {
    const d = el("details", "", "grupo"), sm = el("summary", c.nome + " · " + brl(c.total)); d.dataset.k = c.k; d.open = abertos.has(c.k);
    if (c.estado !== "em dia") sm.append(el("span", c.estado === "inadimplente" ? "Inadimplente" : quandoVence(c.vence), "tag " + (c.estado === "inadimplente" ? "ruim" : "atencao")));
    d.append(sm);
    const info = el("div", "", "r"), tx = el("div", "Conta vence todo dia " + c.dia);
    tx.append(el("small", c.estado === "inadimplente" ? "Vencido: " + brl(c.vencido) + ", desde " + dia(c.vence) : "Próximo vencimento: " + dia(c.vence))); info.append(tx);
    const w = linkCobranca(c); if (w) info.append(w);
    if (dono() && c.cli) info.append(botaoCliente(info, c));
    d.append(info);
    c.itens.forEach(i => {
      const r = el("div", "", "r"), t = el("div", dia(i.data) + (i.descricao ? " · " + i.descricao : "")); t.append(el("small", quandoVence(i.vence), i.vence < hoje ? "out" : ""));
      r.append(t, el("span", brl(i.centavos))); if (dono()) r.append(botaoCancelar(r, "cancelar_fiado", i.id, "fmsg"));
      d.append(r);
    });
    const lb = el("label", "Recebido em"), s = el("select"); ["Pix", "Dinheiro", "Débito", "Crédito"].forEach(t => s.append(new Option(t))); lb.append(s); d.append(lb);
    const receber = (txt, v, total) => d.append(botaoConfirma(txt + brl(total), async () => {
      await ok(sb.rpc("receber_fiado", { p_ids: v.map(i => i.id), p_pagamento: s.value }));
      $("fmsg").textContent = "Recebido de " + c.nome + ": " + brl(total) + ".";
    }, "fmsg", "p"));
    if (c.vencido && c.vencido < c.total) receber("Receber só o vencido · ", c.vencidos, c.vencido);
    receber("Receber tudo · ", c.itens, c.total);
    F.append(d);
  });
}
function verFiadoCancelado(l) {
  $("fcanc").replaceChildren(...(l.length ? l.map(i => {
    const r = el("div", "", "r"), d = el("div", i.cliente + (i.descricao ? " · " + i.descricao : ""));
    d.append(el("small", dia(i.data)), el("small", quandoCancelou(i), "out")); r.append(d, el("span", brl(i.centavos), "risco")); return r;
  }) : [el("p", "Nenhum.")]));
}
function verResumo(idS, idP, l) {
  const soma = t => l.filter(i => i.tipo === t).reduce((s, i) => s + i.total, 0), e = soma("e"), s = soma("s");
  $(idS).replaceChildren(...[["Entrou", e, "in"], ["Saiu", s, "out"], ["Saldo", e - s, e < s ? "out" : "in"]].map(([n, v, c]) => {
    const d = el("div", n); d.append(el("b", brl(v), c)); return d;
  }));
  $(idP).replaceChildren(...l.filter(i => i.tipo === "e").sort((a, b) => b.total - a.total).map(i => {
    const r = el("div", "", "r"), d = el("div", i.pagamento), b = el("div", "", "bar"); b.style.width = Math.round(100 * i.total / e) + "%"; d.append(b); r.append(d, el("span", brl(i.total))); return r;
  }));
}
function verVendidos(l) {
  $("mv").replaceChildren(...(l.length ? l.map(i => { const r = el("div", "", "r"), d = el("div", num(i.qtd) + "x " + i.nome), b = el("div", "", "bar"); b.style.width = Math.round(100 * i.qtd / l[0].qtd) + "%"; d.append(b); r.append(d, el("span", brl(+i.total))); return r; }) : [el("p", "Aparece aqui a partir das próximas vendas.")]));
}
/* ---------- estoque ---------- */
let estoque = [];
const num = n => Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
const lerNum = t => { t = t.trim(); if (!t) return NaN; if (t.includes(",")) t = t.replace(/\./g, "").replace(",", "."); return /^\d+(\.\d+)?$/.test(t) ? Math.round(+t * 1000) / 1000 : NaN; };
const baixo = i => +i.minimo > 0 && +i.quantidade <= +i.minimo;
const validadeRuim = i => i.validade && +i.quantidade > 0 && i.validade <= somaDias(hoje, VALIDADE_DIAS);
function formEstoque(linha, i, tipo) {
  if (linha.nextSibling?.classList?.contains("canc") && linha.nextSibling.dataset.t === tipo) { linha.nextSibling.remove(); return; }
  document.querySelectorAll(".canc").forEach(x => x.remove());
  const f = el("form", "", "canc"), g = el("div", "", "g"), st = el("p"), id = novoId(); f.dataset.t = tipo; st.setAttribute("role", "status");
  const campo = (txt, inp) => { const l = el("label", txt); l.append(inp); g.append(l); return inp; };
  const salvar = async (acao, msg, b) => {
    b.disabled = true; st.textContent = "Salvando…";
    try { await acao(); $("esmsg").textContent = msg(); f.remove(); await carregar(); } catch (x) { st.textContent = x.code === "23505" ? "Já existe um item com esse nome." : erro(x); b.disabled = false; }
  };
  if (tipo === "editar") {
    const n = campo("Nome", el("input")), m = campo("Avisar quando chegar a", el("input")), v = campo("Validade", el("input")), c = campo("Contagem real (corrige o saldo)", el("input"));
    n.value = i.nome; n.maxLength = 80; m.value = num(i.minimo).replace(/\./g, ""); m.inputMode = c.inputMode = "decimal"; v.type = "date"; v.value = i.validade || ""; c.placeholder = num(i.quantidade);
    const b = el("button", "Salvar", "p"), ap = botaoConfirma("Apagar item e histórico", () => ok(sb.from("estoque").delete().eq("id", i.id)), "esmsg"), h = el("div");
    ap.style.marginTop = "8px"; f.append(g, b, ap, st, h);
    ok(sb.from("estoque_mov").select("tipo,quantidade,saldo,motivo,por,criado_em").eq("item_id", i.id).order("criado_em", { ascending: false }).limit(10)).then(l => {
      if (l.length) h.append(el("b", "Últimos movimentos")); l.forEach(x => { const r = el("div", "", "r"), d = el("div", { entrada: "Entrada de ", saida: "Saída de ", contagem: "Contagem: " }[x.tipo] + num(x.quantidade) + (x.motivo ? " · " + x.motivo : ""));
        d.append(el("small", new Date(x.criado_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }) + " · " + nomeLogin(x.por))); r.append(d, el("span", "ficou " + num(x.saldo))); h.append(r); });
    }).catch(() => {});
    f.onsubmit = e => {
      e.preventDefault(); const min = lerNum(m.value || "0"), cont = c.value.trim() ? lerNum(c.value) : null;
      if (!n.value.trim() || !(min >= 0) || (cont !== null && !(cont >= 0))) { st.textContent = "Confira o nome e os números (ex.: 2,5)."; return; }
      salvar(async () => {
        await ok(sb.from("estoque").update({ nome: n.value.trim(), minimo: min, validade: v.value || null }).eq("id", i.id));
        if (cont !== null) await ok(sb.rpc("mover_estoque", { p_id: id, p_item: i.id, p_tipo: "contagem", p_qtd: cont, p_motivo: "" }));
      }, () => n.value.trim() + " atualizado.", b);
    };
    n.focus();
  } else {
    const q = campo("Quantidade (" + i.unidade + ")", el("input")), m = campo(tipo === "entrada" ? "Observação" : "Motivo", el("input")), b = el("button", tipo === "entrada" ? "Confirmar entrada" : "Confirmar saída", "p");
    q.inputMode = "decimal"; m.maxLength = 200; m.placeholder = tipo === "entrada" ? "ex.: compra" : "ex.: uso, perda"; f.append(g, b, st);
    f.onsubmit = e => {
      e.preventDefault(); const x = lerNum(q.value); if (!(x > 0)) { st.textContent = "Preencha a quantidade (ex.: 2,5)."; return; }
      salvar(() => ok(sb.rpc("mover_estoque", { p_id: id, p_item: i.id, p_tipo: tipo, p_qtd: x, p_motivo: m.value })), () => (tipo === "entrada" ? "Entrada" : "Saída") + " de " + num(x) + " " + i.unidade + " em " + i.nome + ".", b);
    };
    setTimeout(() => q.focus(), 0);
  }
  linha.after(f);
}
function verEstoque() {
  const b = $("esbusca").value, l = estoque.filter(i => combina({ nome: i.nome, categoria: "" }, b));
  $("eslista").replaceChildren(...(l.length ? l.map(i => {
    const r = el("div", "", "r es"), d = el("div", i.nome); d.append(el("small", num(i.quantidade) + " " + i.unidade + (+i.minimo ? " · mínimo " + num(i.minimo) : "") + (i.validade ? " · validade " + dia(i.validade) : "")));
    if (baixo(i)) d.append(el("span", +i.quantidade ? "Estoque baixo" : "Acabou", "tag " + (+i.quantidade ? "atencao" : "ruim")));
    if (validadeRuim(i)) d.append(el("span", i.validade < hoje ? "Validade vencida" : "Validade perto", "tag " + (i.validade < hoje ? "ruim" : "atencao")));
    r.append(d); [["Entrada", "entrada"], ["Saída", "saida"], ...(dono() ? [["Editar", "editar"]] : [])].forEach(([t, k]) => { const x = el("button", t); x.type = "button"; x.onclick = () => formEstoque(r, i, k); r.append(x); });
    return r;
  }) : [el("p", b ? "Nada encontrado." : "Nenhum item no estoque ainda." + (dono() ? " Cadastre o primeiro acima." : ""))]));
}
/* ---------- fechamento de caixa ---------- */
let fechos = [], dinheiro = { e: 0, s: 0 }, diaFecho = "", resumoFecho = [], fiadoFecho = 0;
const emReais = c => (c / 100).toFixed(2).replace(".", ",");
const lerValor = id => { const t = $(id).value.trim(); return t ? centavos(t) : 0; };
const situacao = d => d === 0 ? "Bateu certinho" : d > 0 ? "Sobrou " + brl(d) : "Faltou " + brl(-d);
function verFechamento(l, resumo, fiadoDia) {
  const d = $("fcd").value; fechos = l; resumoFecho = resumo; fiadoFecho = fiadoDia.reduce((s, i) => s + i.centavos, 0);
  const x = t => resumo.filter(i => i.tipo === t && i.pagamento === "Dinheiro").reduce((s, i) => s + i.total, 0); dinheiro = { e: x("e"), s: x("s") };
  if (diaFecho !== d) { // só preenche ao trocar de dia, para não apagar o que está sendo digitado
    diaFecho = d; const a = l.find(y => y.data === d);
    $("fct").value = a ? emReais(a.troco) : ""; $("fcr").value = a && a.retirado ? emReais(a.retirado) : ""; $("fcc").value = a && a.contado !== null ? emReais(a.contado) : ""; $("fco").value = a ? a.obs : "";
  }
  contaFechamento();
  $("fclista").replaceChildren(...(l.length ? l.map(y => {
    const li = el("div", "", "r"), t = el("div", dia(y.data)); if (y.obs) t.append(el("small", y.obs));
    const dif = y.contado - y.esperado; li.append(t, y.contado === null ? el("span", "Não fechado", "out") : el("span", situacao(dif), dif < 0 ? "out" : "in")); return li;
  }) : [el("p", "Nenhum fechamento ainda.")]));
}
function contaFechamento() {
  const d = $("fcd").value, f = fechos.find(x => x.data === d), esp = lerValor("fct") + dinheiro.e - dinheiro.s - lerValor("fcr"), tem = $("fcc").value.trim(), dif = centavos($("fcc").value) - esp;
  $("fcconta").replaceChildren(...[["Troco do começo do dia", lerValor("fct")], ["Entrou em dinheiro", dinheiro.e], ["Saiu em dinheiro", -dinheiro.s], ["Retirado da gaveta", -lerValor("fcr")]].map(([t, v]) => { const li = el("div", "", "r"); li.append(el("div", t), el("span", brl(v || 0))); return li; }));
  $("fcesp").textContent = brl(esp);
  $("fcdif").textContent = tem && Number.isFinite(dif) ? situacao(dif) : ""; $("fcdif").className = dif < 0 ? "out" : "in";
  $("fcstatus").textContent = !f || f.contado === null ? "" : f.esperado !== f.troco + dinheiro.e - dinheiro.s - f.retirado ? "Houve lançamento em dinheiro depois do fechamento. Confira e feche de novo." : "Dia fechado por " + nomeLogin(f.por) + ".";
  // resumo para o WhatsApp
  const soma = t => resumoFecho.filter(i => i.tipo === t).reduce((s, i) => s + i.total, 0), L = ["*Resumo de " + dia(d) + "*", LOJA, "", "Entrou: " + brl(soma("e"))];
  resumoFecho.filter(i => i.tipo === "e").sort((a, b) => b.total - a.total).forEach(i => L.push("• " + i.pagamento + ": " + brl(i.total)));
  L.push("Saiu: " + brl(soma("s")), "*Saldo: " + brl(soma("e") - soma("s")) + "*", "Vendido no fiado: " + brl(fiadoFecho));
  if (f && f.contado !== null) L.push("Gaveta: " + situacao(f.contado - f.esperado));
  if (d === hoje) {
    const ina = contas.filter(c => c.estado === "inadimplente"), falta = estoque.filter(baixo).map(i => i.nome);
    L.push("", "Fiado em aberto: " + brl(contas.reduce((s, c) => s + c.total, 0))); if (ina.length) L.push("Vencido: " + brl(ina.reduce((s, c) => s + c.vencido, 0)) + " (" + ina.length + (ina.length === 1 ? " cliente)" : " clientes)"));
    if (falta.length) L.push("Repor: " + falta.slice(0, 15).join(", "));
  }
  $("fcwpp").href = "https://wa.me/?text=" + encodeURIComponent(L.join("\n"));
}
async function salvarCaixa(fechar, b) {
  const v = ["fct", "fcr", "fcc"].map(lerValor), m = t => { $("fcmsg").textContent = t; };
  if (!$("fcd").value || $("fcd").value > hoje) { m("Escolha uma data até hoje."); return; }
  if (v.some(x => !Number.isFinite(x))) { m("Confira os valores (ex.: 50,00)."); return; }
  if (fechar && !$("fcc").value.trim()) { m("Conte o dinheiro da gaveta e preencha o valor."); return; }
  const f = fechos.find(x => x.data === $("fcd").value); if (!fechar && f && f.contado !== null) { m("Este dia já foi fechado. Para corrigir, use Fechar o caixa."); return; }
  await enviar(b, "fcmsg", async () => {
    const esp = await ok(sb.rpc("salvar_caixa", { p_data: $("fcd").value, p_troco: v[0], p_retirado: v[1], p_contado: fechar ? v[2] : null, p_obs: $("fco").value }));
    return fechar ? "Caixa fechado. " + situacao(v[2] - esp) + "." : "Troco guardado. No fim do dia, conte a gaveta e feche.";
  });
}
/* ---------- notas ---------- */
let notas = [], linhasNota = [], notaPadrao = false, idNota = "";
const GRUPOS = ["Açaí", "Sorvetes", "Lanches", "Bebidas"];
function gruposNota() {
  const g = new Map();
  linhasNota.forEach(i => {
    const c = GRUPOS.includes(i.categoria) ? i.categoria : (i.menu && catCaixa(i.menu)) || "Outros", x = g.get(c) || { nome: c, qtd: 0, total: 0, itens: [] };
    x.qtd += +i.qtd; x.total += +i.total; const j = x.itens.find(y => y.nome === i.nome); if (j) { j.qtd += +i.qtd; j.total += +i.total; } else x.itens.push({ nome: i.nome, qtd: +i.qtd, total: +i.total }); g.set(c, x);
  });
  return [...g.values()].sort((a, b) => b.total - a.total);
}
function verNotas() {
  const g = gruposNota(), total = g.reduce((s, x) => s + x.total, 0), G = $("ngrupos"), abertos = new Set([...G.querySelectorAll("details[open]")].map(d => d.dataset.k));
  G.replaceChildren(...(g.length ? g.map(x => {
    const d = el("details", "", "grupo"), sm = el("summary", "", "ng"); d.dataset.k = x.nome; d.open = abertos.has(x.nome);
    sm.append(el("span", x.nome), el("small", num(x.qtd) + (x.qtd === 1 ? " unidade" : " unidades")), el("b", brl(x.total))); d.append(sm);
    x.itens.sort((a, b) => b.total - a.total).forEach(i => { const li = el("div", "", "r"); li.append(el("div", num(i.qtd) + "x " + i.nome), el("span", brl(i.total))); d.append(li); }); return d;
  }) : [el("p", "Nenhuma venda neste período.", "vazio")]));
  $("ntotal").textContent = brl(total); $("ncopiar").disabled = $("nbaixar").disabled = $("nreg").disabled = !g.length;
  const ja = notas.find(n => n.inicio <= $("nf").value && n.fim >= $("ni").value);
  $("nja").textContent = ja ? "Atenção: parte deste período já está na nota " + ja.numero + " (" + dia(ja.inicio) + " a " + dia(ja.fim) + ")." : "";
  $("nlista").replaceChildren(...(notas.length ? notas.map(n => {
    const li = el("div", "", "r"), t = el("div", "Nota " + n.numero); t.append(el("small", dia(n.inicio) + " a " + dia(n.fim)));
    if (+n.atual !== +n.total) t.append(el("small", "As vendas do período mudaram depois: agora somam " + brl(+n.atual) + ".", "out"));
    li.append(t, el("span", brl(+n.total)), botaoConfirma("Desfazer", () => ok(sb.from("notas").delete().eq("id", n.id)), "nmsg2")); return li;
  }) : [el("p", "Nenhuma nota registrada ainda.")]));
}
const periodoNota = () => dia($("ni").value) + " a " + dia($("nf").value);
async function copiarNota() {
  const g = gruposNota(), t = ["Vendas de " + periodoNota(), ...g.map(x => x.nome + ": " + brl(x.total) + " (" + num(x.qtd) + " un)"), "Total: " + brl(g.reduce((s, x) => s + x.total, 0))].join("\n").replace(/\u00a0/g, " ");
  try { await navigator.clipboard.writeText(t); }
  catch { const a = el("textarea"); a.value = t; document.body.append(a); a.select(); document.execCommand("copy"); a.remove(); }
  $("nmsg2").textContent = "Copiado. É só colar no emissor.";
}
function baixarNota() {
  const c = t => '"' + String(t).replace(/^([=+@-])/, "'$1").replace(/"/g, '""') + '"', L = [["Grupo", "Produto", "Quantidade", "Total (R$)"].join(";")];
  gruposNota().forEach(x => x.itens.forEach(i => L.push([c(x.nome), c(i.nome), num(i.qtd).replace(/\./g, ""), emReais(i.total)].join(";"))));
  const a = el("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + L.join("\r\n")], { type: "text/csv;charset=utf-8" })); a.download = "vendas-" + $("ni").value + "-a-" + $("nf").value + ".csv"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function periodoRapido(q) {
  const m = hoje.slice(0, 7), ant = somaDias(m + "-01", -1);
  [$("ni").value, $("nf").value] = q === "mes" ? [m + "-01", hoje] : q === "ant" ? [ant.slice(0, 7) + "-01", ant] : [somaDias(hoje, -6), hoje];
  $("nmsg2").textContent = ""; carregar();
}
/* ---------- avisos com som ---------- */
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };
const lembrar = k => { try { return localStorage.getItem(k); } catch { return null; } };
let som = lembrar("som") !== "nao", audio = null, ouvidos = new Set(), ultimoToque = 0, faltaTocar = false, avisosTxt = "";
function tocar() {
  if (!som) return;
  if (!audio || audio.state !== "running") { faltaTocar = true; return; } // o navegador só libera som depois de um toque na tela
  faltaTocar = false; ultimoToque = Date.now();
  [[0, 880], [.22, 1175], [.44, 880], [.66, 1175]].forEach(([t, hz]) => {
    const o = audio.createOscillator(), g = audio.createGain(), i = audio.currentTime + t; o.type = "triangle"; o.frequency.value = hz;
    g.gain.setValueAtTime(.0001, i); g.gain.exponentialRampToValueAtTime(.5, i + .02); g.gain.exponentialRampToValueAtTime(.0001, i + .2); o.connect(g).connect(audio.destination); o.start(i); o.stop(i + .21);
  });
}
function liberarSom() {
  try {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; audio ??= new A();
    if (audio.state === "running") { if (faltaTocar) tocar(); } else audio.resume().then(() => { if (faltaTocar) tocar(); }).catch(() => {});
  } catch { /* aparelho sem som */ }
}
function botaoSom() { $("som").replaceChildren(icone(som ? "sino" : "mudo"), el("span", som ? "Som ligado" : "Som desligado")); $("som").setAttribute("aria-label", "Som dos avisos"); $("som").setAttribute("aria-pressed", som); }
function verAvisos() {
  const a = [];
  contas.forEach(c => {
    if (c.estado === "inadimplente") a.push({ k: "i" + c.k + c.vence, aba: "Fiado", ruim: true, repete: true, t: c.nome + " está inadimplente: " + brl(c.vencido) + ", " + quandoVence(c.vence) });
    else if (c.estado === "vencendo") a.push({ k: "v" + c.k + c.vence + (c.vence === hoje), aba: "Fiado", repete: c.vence === hoje, t: "Conta de " + c.nome + " " + quandoVence(c.vence) + ": " + brl(c.total) });
  });
  estoque.forEach(i => {
    if (baixo(i)) a.push({ k: "e" + i.id + !+i.quantidade, aba: "Estoque", ruim: !+i.quantidade, t: +i.quantidade ? "Estoque baixo: " + i.nome + " (" + num(i.quantidade) + " " + i.unidade + ")" : "Acabou: " + i.nome });
    if (validadeRuim(i)) a.push({ k: "d" + i.id + (i.validade < hoje), aba: "Estoque", ruim: i.validade < hoje, t: "Validade de " + i.nome + (i.validade < hoje ? " venceu em " : " vence em ") + dia(i.validade) });
  });
  if (dono()) fechos.filter(f => f.contado === null && f.data < hoje).forEach(f => a.push({ k: "f" + f.data, aba: "Fechamento", t: "O caixa de " + dia(f.data) + " não foi fechado" }));
  if (dono() && notas.length) {
    const fimAnt = somaDias(hoje.slice(0, 7) + "-01", -1), ult = notas[0].fim;
    if (ult < fimAnt) a.push({ k: "n" + fimAnt, aba: "Notas", t: "As vendas de " + dia(somaDias(ult, 1)) + " a " + dia(fimAnt) + " ainda não têm nota registrada" });
  }
  [...$("nav").children].forEach(b => { const n = a.filter(x => x.aba === b.dataset.nome).length; if (b.classList.contains("mais")) return; b.querySelector(".n")?.remove(); if (n) b.append(el("span", n, "n")); });
  const txt = JSON.stringify(a), ciente = lembrar("ciente") === hoje + "|" + a.map(x => x.k).sort().join();
  if (txt !== avisosTxt) {
    avisosTxt = txt; $("avisos").hidden = !a.length;
    const lista = $("avlista"), mais = lista.dataset.tudo === "1", mostra = mais ? a : a.slice(0, 3);
    lista.replaceChildren(...mostra.map(x => { const b = el("button", x.t, "av" + (x.ruim ? " ruim" : "")); b.type = "button"; b.prepend(icone("alerta")); b.onclick = () => { if (x.k[0] === "f") { $("fcd").value = x.k.slice(1); carregar(); } abrir(x.aba); }; return b; }));
    if (a.length > 3) { const b = el("button", mais ? "Mostrar menos" : "Ver mais " + (a.length - 3), "av"); b.type = "button"; b.onclick = () => { lista.dataset.tudo = mais ? "" : "1"; avisosTxt = ""; verAvisos(); }; lista.append(b); }
  }
  $("ciente").hidden = ciente;
  $("ciente").onclick = () => { guardar("ciente", hoje + "|" + a.map(x => x.k).sort().join()); faltaTocar = false; a.forEach(x => ouvidos.add(x.k)); $("ciente").hidden = true; };
  const novos = a.some(x => !ouvidos.has(x.k)); a.forEach(x => ouvidos.add(x.k));
  if (!ciente && (novos || (a.some(x => x.repete) && Date.now() - ultimoToque > 36e5))) tocar();
}
async function equipe(corpo) {
  const { data, error } = await sb.functions.invoke("equipe", { body: corpo });
  if (!error) return data;
  const r = error.context;
  if (r instanceof Response) {
    const x = await r.json().catch(() => ({}));
    if (x.erro) throw new Error(x.erro);
    if (r.status === 404) throw new Error("Falta instalar a função equipe no Supabase.");
    throw new Error("A função equipe respondeu com erro " + r.status + ".");
  }
  throw new Error("Não consegui falar com a função equipe. Confira a internet e se ela foi instalada no Supabase.");
}
// "Maria da Silva" -> "maria.da.silva"
const limparUsuario = t => t.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, ".");
function botaoSenha(linha, p) {
  const b = el("button", "Nova senha"); b.type = "button";
  b.onclick = () => {
    if (linha.nextSibling?.classList?.contains("canc")) { linha.nextSibling.remove(); return; }
    document.querySelectorAll(".canc").forEach(x => x.remove());
    const f = el("form", "", "canc"), lb = el("label", "Senha provisória para " + nomeLogin(p.email)), i = el("input"), sv = el("button", "Salvar senha", "p"), st = el("p");
    i.required = true; i.minLength = 8; i.maxLength = 72; i.autocomplete = "off"; st.setAttribute("role", "status");
    lb.append(i); f.append(lb, sv, st);
    f.onsubmit = async e => {
      e.preventDefault(); sv.disabled = true; st.textContent = "Salvando…";
      try { await equipe({ acao: "senha", id: p.id, senha: i.value }); f.remove(); $("emsg").textContent = "Senha de " + nomeLogin(p.email) + " trocada."; }
      catch (x) { st.textContent = x.message; sv.disabled = false; }
    };
    linha.after(f); i.focus();
  };
  return b;
}
function verEquipe(l) {
  $("equipe").replaceChildren(...l.map(p => {
    const r = el("div", "", "r"), d = el("div", nomeLogin(p.email)); d.append(el("small", (p.papel === "dono" ? "Dono" : "Funcionário") + (p.ativo ? "" : " · bloqueado")));
    r.append(d);
    if (p.papel === "funcionario") r.append(botaoSenha(r, p));
    if (p.id !== eu.id) r.append(botaoConfirma(p.papel === "dono" ? "Tornar funcionário" : "Tornar dono", async () => {
      const novo = p.papel === "dono" ? "funcionario" : "dono", m = await ok(sb.from("perfis").update({ papel: novo }).eq("id", p.id).select("id"));
      if (!m.length) throw new Error("Não foi possível mudar este usuário.");
      $("emsg").textContent = nomeLogin(p.email) + " agora é " + (novo === "dono" ? "dono." : "funcionário.");
    }, "emsg"));
    if (p.id !== eu.id) r.append(botaoConfirma(p.ativo ? "Bloquear" : "Liberar", () => ok(sb.from("perfis").update({ ativo: !p.ativo }).eq("id", p.id)), "emsg"));
    return r;
  }));
}

/* ---------- dados ---------- */
const amanha = d => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
const mesSeguinte = m => { const [a, b] = m.split("-").map(Number); return b === 12 ? (a + 1) + "-01-01" : a + "-" + String(b + 1).padStart(2, "0") + "-01"; };
let vez = 0;
async function carregar() {
  if (!eu) return;
  const n = hojeLoja();
  if (n !== hoje) { // virou o dia com a página aberta
    if ($("data").value === hoje) $("data").value = n;
    if ($("fcd").value === hoje && !$("fcc").value) $("fcd").value = n;
    if ($("mes").value === hoje.slice(0, 7)) $("mes").value = n.slice(0, 7);
    hoje = n;
  }
  const minha = ++vez, mes = $("mes").value || hoje.slice(0, 7), ini = mes + "-01", fim = mesSeguinte(mes), df = $("fcd").value || hoje, ni = $("ni").value || hoje.slice(0, 7) + "-01", nf = $("nf").value && $("nf").value >= ni ? $("nf").value : hoje;
  try {
    const r = await Promise.all([
      ok(sb.from("produtos").select("id,nome,centavos,categoria").order("categoria").order("nome")),
      ok(sb.from("lancamentos").select("id,tipo,centavos,categoria,pagamento,data,descricao,cancelado_em,cancelado_por,cancelado_motivo,perfis(email)").gte("data", ini).lt("data", fim)
        .order("data", { ascending: false }).order("criado_em", { ascending: false }).limit(LIMITE)),
      ok(sb.from("fiado").select("id,cliente,centavos,descricao,data").is("recebimento_id", null).is("cancelado_em", null).order("criado_em")),
      dono() ? ok(sb.rpc("resumo", { p_inicio: hoje, p_fim: amanha(hoje) })) : [],
      dono() ? ok(sb.rpc("resumo", { p_inicio: ini, p_fim: fim })) : [],
      ok(sb.from("perfis").select("id,email,papel,ativo").order("email")),
      dono() ? ok(sb.from("fiado").select("cliente,centavos,descricao,data,cancelado_em,cancelado_por,cancelado_motivo").not("cancelado_em", "is", null)
        .order("cancelado_em", { ascending: false }).limit(50)) : [],
      ok(sb.from("clientes").select("id,nome,chave,telefone,dia_vencimento").order("nome")),
      ok(sb.from("estoque").select("id,nome,unidade,quantidade,minimo,validade").order("nome")),
      dono() ? ok(sb.rpc("mais_vendidos", { p_inicio: ini, p_fim: fim })) : [],
      ok(sb.rpc("favoritos")),
      dono() ? ok(sb.from("fechamentos").select("data,troco,retirado,contado,esperado,obs,por").order("data", { ascending: false }).limit(31)) : [],
      dono() ? ok(sb.rpc("resumo", { p_inicio: df, p_fim: amanha(df) })) : [],
      dono() ? ok(sb.from("fiado").select("centavos").eq("data", df).is("cancelado_em", null)) : [],
      dono() ? ok(sb.rpc("listar_notas")) : [],
      dono() ? ok(sb.rpc("vendas_do_periodo", { p_inicio: ni, p_fim: nf })) : []
    ]);
    if (minha !== vez || !eu) return; // chegou uma resposta mais nova
    const mim = r[5].find(p => p.id === eu.id);
    if (!mim || !mim.ativo || mim.papel !== eu.papel) { sessao({ id: eu.id }); return; } // o dono mudou meu acesso
    prods = r[0]; favoritos = r[10].map(x => x.id).filter(id => prods.some(p => p.id === id)); clientes = r[7]; estoque = r[8]; verProdutos(); verLista(r[1]);  verFiado(r[2]); verEstoque();
    if (dono()) { $("fcd").value = df; verFechamento(r[11], r[12], r[13]); notas = r[14]; linhasNota = r[15]; $("ni").value = ni; $("nf").value = nf; $("ni").max = $("nf").max = hoje; verNotas();
      if (!notaPadrao) { notaPadrao = true; const prox = notas.length ? somaDias(notas[0].fim, 1) : ""; if (prox && prox <= hoje && prox !== ni) { $("ni").value = prox; setTimeout(carregar, 0); } } // continua de onde a última nota parou
    } else { fechos = []; notas = []; }
    verAvisos();
    if (dono()) { verResumo("th", "ph", r[3]); verResumo("tm", "pm", r[4]); verEquipe(r[5]); verFiadoCancelado(r[6]); verVendidos(r[9]); }
    $("aviso").textContent = "";
    $("conexao").textContent = "";
  } catch (x) { if (minha === vez) $("conexao").textContent = erro(x); }
}
// Atualiza sozinho, mas não enquanto há um botão esperando confirmação ou um campo em uso.
// Com a tela em segundo plano, confere mais devagar, só para o aviso poder tocar.
let passo = 0;
function atualizar() {
  if (document.hidden && ++passo % 4) return;
  if (eu && !document.querySelector("button[data-ok], .canc") && !$("fiado").contains(document.activeElement)) carregar();
}

/* ---------- entrada e saída ---------- */
async function sessao(user) {
  if (!user) { eu = null; carrinho = []; avisosTxt = ""; ouvidos.clear(); faltaTocar = false; $("app").hidden = true; $("entrar").hidden = $("login").hidden = false; $("sair2").hidden = true; $("aviso").textContent = ""; return; }
  $("login").hidden = $("sair2").hidden = true; botaoSom();
  try { eu = await ok(sb.from("perfis").select("id,email,papel,ativo").eq("id", user.id).maybeSingle()); }
  catch (x) { $("aviso").textContent = erro(x) + " Recarregue a página."; $("sair2").hidden = false; return; }
  if (!eu || !eu.ativo) {
    $("app").hidden = true; $("entrar").hidden = $("sair2").hidden = false; eu = null;
    $("aviso").textContent = "Seu acesso ainda não foi liberado. Peça ao dono para liberar na tela Equipe."; return;
  }
  document.querySelectorAll("#app label.dono, #app div.dono, #app form.dono").forEach(e => e.hidden = !dono());
  const abas = [...document.querySelectorAll("section[data-aba]")].filter(s => dono() || !s.classList.contains("dono")).map(s => s.dataset.aba), cabe = abas.length <= 5 ? 5 : 4;
  $("nav").replaceChildren(...abas.map((n, i) => {
    const b = el("button", "", i >= cabe ? "extra" : ""); b.type = "button"; b.dataset.nome = n; b.append(icone(n), el("span", n)); b.style.setProperty("--i", abas.length - 1 - i); b.onclick = () => abrir(n); return b;
  }));
  $("nav").classList.toggle("tem", abas.length > cabe);
  if (abas.length > cabe) { const b = el("button", "", "mais"); b.type = "button"; b.append(icone("Mais"), el("span", "Mais")); b.onclick = () => $("nav").classList.toggle("aberta"); $("nav").append(b); }
  $("quem").textContent = nomeLogin(eu.email) + ", " + (dono() ? "dono" : "funcionário");
  hoje = hojeLoja(); $("tipo").value = "e"; $("data").value = $("fcd").value = $("fcd").max = hoje; diaFecho = gradeTxt = chip = $("ni").value = $("nf").value = ""; notaPadrao = false; $("mes").value = hoje.slice(0, 7);
  cats(); abrir("Caixa"); $("entrar").hidden = true; $("app").hidden = false; await carregar();
}

$("tipo").onchange = cats; $("busca").oninput = verGrade; [...$("seg").children].forEach(b => b.onclick = () => { $("tipo").value = b.dataset.t; cats(); }); if (window.IntersectionObserver) new IntersectionObserver(l => { comandaVisivel = l[l.length - 1].isIntersecting; $("irvenda").hidden = comandaVisivel || !carrinho.length || $("tipo").value !== "e"; }, { rootMargin: "0px 0px -170px 0px" }).observe($("fpag"));
$("irvenda").onclick = () => $("fpag").scrollIntoView({ block: "start" }); $("pbusca").oninput = verProdutos; $("mes").onchange = carregar;
$("pag").onchange = pagamento; $("dado").oninput = verTroco; $("esbusca").oninput = verEstoque; $("cli").oninput = () => delete $("fin").dataset.risco;
$("som").onclick = () => { som = !som; guardar("som", som ? "sim" : "nao"); botaoSom(); if (som) { faltaTocar = true; liberarSom(); } };
["pointerdown", "keydown"].forEach(t => document.addEventListener(t, liberarSom, { capture: true }));
$("login").onsubmit = async e => {
  e.preventDefault(); const b = $("login").querySelector("button"); b.disabled = true; $("lmsg").textContent = "Entrando…";
  const { error } = await sb.auth.signInWithPassword({ email: paraEmail($("email").value), password: $("senha").value });
  b.disabled = false; $("senha").value = "";
  $("lmsg").textContent = !error ? "" : error.code === "invalid_credentials" ? "Usuário ou senha incorretos." : erro(error);
};
$("sair").onclick = $("sair2").onclick = () => sb.auth.signOut({ scope: "local" });
const limparItem = () => { $("valor").value = $("desc").value = $("busca").value = ""; verGrade(); };
$("flanc").onsubmit = e => {
  e.preventDefault(); if ($("tipo").value !== "e") { finalizar(); return; }
  const c = centavos($("valor").value);
  if (!(c > 0)) { $("msg").textContent = "Preencha o valor (ex.: 8,50)."; return; }
  carrinho.push({ nome: $("cat").value, qtd: 1, unit: c, centavos: c, categoria: $("cat").value, obs: $("desc").value.trim() });
  $("msg").textContent = "Adicionado à venda."; $("finmsg").textContent = ""; limparItem(); verCarrinho();
};
$("fpag").onsubmit = e => { e.preventDefault(); finalizar(); };
function finalizar() {
  const tipo = $("tipo").value, e = tipo === "e", m = t => { $("finmsg").textContent = t; }, fiado = $("pag").value === "Fiado", cli = $("cli").value.trim(), F = $("fin");
  const c = e ? totalCarrinho() : centavos($("valor").value);
  if (e && $("valor").value.trim()) { m("Falta tocar em Adicionar à venda, ou apague o valor preenchido."); return; }
  if (e && !carrinho.length) { m("Adicione pelo menos um item."); return; }
  if (!(c > 0)) { m("Preencha o valor da saída (ex.: 8,50)."); return; }
  if (dono() && !$("data").value) { m("Preencha a data."); return; }
  if (fiado && !cli) { m("Escreva o nome do cliente."); return; }
  const dado = centavos($("dado").value);
  if (e && dado > 0 && dado < c) { m("O valor recebido é menor que o total."); return; }
  const conta = fiado && contas.find(x => x.k === chaveCli(cli));
  if (conta && conta.estado === "inadimplente" && F.dataset.risco !== conta.k) {
    F.dataset.risco = conta.k; m("Atenção: " + conta.nome + " está inadimplente, com " + brl(conta.vencido) + " vencido. Toque de novo para vender mesmo assim."); tocar(); return;
  }
  const cs = [...new Set(carrinho.map(i => i.categoria))];
  const dados = { centavos: c, ...(dono() ? { data: $("data").value } : {}),
    descricao: (e ? carrinho.map(i => i.qtd + "x " + i.nome + (i.obs.trim() ? " (" + i.obs.trim() + ")" : "")).join(", ") : $("desc").value.trim()).slice(0, 1000),
    ...(e ? { itens: carrinho.map(({ nome, qtd, centavos, categoria }) => ({ nome, qtd, centavos, categoria })) } : {}) };
  enviar(F, "finmsg", async () => {
    if (fiado) await gravar("fiado", { ...dados, cliente: cli });
    else await gravar("lancamentos", { ...dados, tipo, categoria: !e ? $("cat").value : cs.length === 1 ? cs[0] : "Venda", pagamento: $("pag").value });
    const troco = e && dado > c ? " Troco: " + brl(dado - c) + "." : "";
    carrinho = []; $("cli").value = $("dado").value = ""; $("msg").textContent = ""; $("pag").value = "Pix"; limparItem(); pagamento(); verCarrinho();
    return fiado ? "Anotado na conta de " + cli + ": " + brl(c) + "." : (e ? "Venda finalizada: " : "Saída lançada: ") + brl(c) + "." + troco;
  });
}
$("festoque").onsubmit = e => {
  e.preventDefault(); const nome = $("en").value.trim(), q = lerNum($("eq").value || "0"), min = lerNum($("em").value || "0");
  if (!nome || !(q >= 0) || !(min >= 0)) { $("esmsg").textContent = "Preencha o nome e os números (ex.: 2,5)."; return; }
  if (estoque.some(i => chaveCli(i.nome) === chaveCli(nome))) { $("esmsg").textContent = "Já existe um item com esse nome. Use Entrada nele."; return; }
  enviar($("esadd"), "esmsg", async () => { await gravar("estoque", { nome, unidade: $("eun").value, quantidade: q, minimo: min, validade: $("ev").value || null }); ["en", "eq", "em", "ev"].forEach(i => $(i).value = ""); return nome + " cadastrado no estoque."; });
};
$("fcd").onchange = () => { $("fcmsg").textContent = ""; carregar(); }; ["fct", "fcr", "fcc"].forEach(i => $(i).oninput = contaFechamento);
[...$("natalho").children].forEach(b => b.onclick = () => periodoRapido(b.dataset.q)); ["ni", "nf"].forEach(i => $(i).onchange = () => { $("nmsg2").textContent = $("ni").value > $("nf").value ? "A data inicial é depois da final." : ""; if ($("ni").value && $("nf").value) carregar(); });
$("ncopiar").onclick = copiarNota; $("nbaixar").onclick = baixarNota;
$("fnota").onsubmit = e => {
  e.preventDefault(); const n = $("nnum").value.trim(); if (!n) { $("nmsg2").textContent = "Escreva o número da nota."; return; }
  const k = $("ni").value + $("nf").value + n; if (idNota.split("|")[0] !== k) idNota = k + "|" + novoId();
  enviar($("nreg"), "nmsg2", async () => {
    const t = await ok(sb.rpc("registrar_nota", { p_id: idNota.split("|")[1], p_inicio: $("ni").value, p_fim: $("nf").value, p_numero: n })); idNota = ""; $("nnum").value = "";
    return "Nota " + n + " registrada: " + brl(t) + ".";
  });
};
$("fcg").onclick = () => salvarCaixa(false, $("fcg")); $("ffecho").onsubmit = e => { e.preventDefault(); salvarCaixa(true, $("fcf")); };
$("fprod").onsubmit = e => {
  e.preventDefault(); const nome = $("pn").value.trim(), c = centavos($("pp").value);
  if (!nome || !(c > 0)) { $("pmsg").textContent = "Preencha o nome e o preço (ex.: 8,50)."; return; }
  enviar($("padd"), "pmsg", async () => { await gravar("produtos", { nome, centavos: c, categoria: $("pcat").value.trim() || "Outros" }); $("pn").value = $("pp").value = ""; return nome + " cadastrado."; });
};
$("fequipe").onsubmit = async e => {
  e.preventDefault(); const nome = limparUsuario($("eu1").value), senha = $("eu2").value, m = t => { $("nmsg").textContent = t; };
  if (!/^[a-z0-9._+-]+(@[a-z0-9.-]+)?$/.test(nome)) { m("Use nome.sobrenome, só com letras, números e ponto."); return; }
  $("eadd").disabled = true; m("Criando…");
  try {
    const d = await equipe({ acao: "criar", email: paraEmail(nome), senha });
    let papel = "";
    if ($("eu3").value === "dono") {
      const u = await sb.from("perfis").update({ papel: "dono" }).eq("email", paraEmail(nome)).select("id");
      papel = !u.error && u.data.length ? " como dono" : " como funcionário (toque em Tornar dono na lista)";
    }
    $("eu1").value = $("eu2").value = ""; $("eu3").value = "funcionario";
    m("Pronto! Usuário: " + nome + papel + (d.liberado ? ". Já pode entrar." : ". Falta tocar em Liberar na lista."));
    carregar();
  } catch (x) { m(x.message); }
  $("eadd").disabled = false;
};
$("fsenha").onsubmit = async e => {
  e.preventDefault(); $("smsg").textContent = "Salvando…";
  const { error } = await sb.auth.updateUser({ password: $("nova").value });
  if (!error) $("nova").value = ""; $("smsg").textContent = error ? erro(error) : "Senha trocada.";
};

const C = window.CONFIG || {};
if (!/^https?:\/\//.test(C.url || "") || !C.chave || /^COLE/.test(C.chave)) {
  $("aviso").textContent = "Falta configurar: abra o arquivo config.js e cole a URL e a chave publishable do Supabase.";
} else if (/^sb_secret_/.test(C.chave)) {
  $("aviso").textContent = "PARE: a chave em config.js é a secreta. Troque pela publishable e gere uma nova secreta no Supabase.";
} else {
  const lento = (u, o = {}) => fetch(u, { ...o, signal: AbortSignal.timeout(15000) });
  sb = window.supabase.createClient(C.url.trim().replace(/\/+$/, ""), C.chave.trim(), { global: { fetch: lento } });
  let atual;
  sb.auth.onAuthStateChange((_, s) => {
    const id = s?.user?.id || null; if (id === atual) return; atual = id;
    setTimeout(() => sessao(s?.user), 0);
  });
  setInterval(atualizar, 30000); document.addEventListener("visibilitychange", atualizar);
}
