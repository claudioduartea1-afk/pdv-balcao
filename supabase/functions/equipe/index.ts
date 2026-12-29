// Função "equipe" do Supabase: o dono cria funcionários e troca senhas pelo caixa.
// A chave secreta fica só aqui no servidor (o Supabase a fornece sozinho; não cole nada).
const URL_BASE = Deno.env.get("SUPABASE_URL")!;
function chaveSecreta(): string {
  try {
    const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    const v = k.default ?? Object.values(k)[0];
    if (v) return v as string;
  } catch { /* usa a chave antiga abaixo */ }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-api-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const resposta = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return resposta(405, { erro: "Use POST." });
  try {
    // 1. Quem chama precisa ser o dono: o banco confere o login e responde.
    const comoUsuario = {
      apikey: req.headers.get("apikey") ?? "",
      Authorization: req.headers.get("Authorization") ?? "",
      "Content-Type": "application/json",
    };
    const d = await fetch(`${URL_BASE}/rest/v1/rpc/sou_dono`, { method: "POST", headers: comoUsuario, body: "{}" });
    if (!d.ok || (await d.json()) !== true) return resposta(403, { erro: "Só o dono pode fazer isso." });

    const { acao, email, senha, id } = await req.json();
    if (typeof senha !== "string" || senha.length < 8 || senha.length > 72) {
      return resposta(400, { erro: "A senha precisa ter de 8 a 72 caracteres." });
    }
    const secreta = chaveSecreta();
    const admin = { apikey: secreta, Authorization: `Bearer ${secreta}`, "Content-Type": "application/json" };
    const falha = async (r: Response) => {
      const x = await r.json().catch(() => ({}));
      const c = x.error_code ?? x.code;
      if (c === "email_exists" || c === "user_already_exists") return resposta(409, { erro: "Esse usuário já existe." });
      if (c === "weak_password") return resposta(400, { erro: "Senha fraca. Misture letras e números." });
      return resposta(502, { erro: "O Supabase recusou: " + (x.msg ?? x.message ?? r.status) });
    };

    if (acao === "criar") {
      if (typeof email !== "string" || !/^[a-z0-9._+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(email)) {
        return resposta(400, { erro: "Usuário inválido. Use nome.sobrenome." });
      }
      const r = await fetch(`${URL_BASE}/auth/v1/admin/users`, {
        method: "POST", headers: admin, body: JSON.stringify({ email, password: senha, email_confirm: true }),
      });
      if (!r.ok) return await falha(r);
      const novo = await r.json();
      const l = await fetch(`${URL_BASE}/rest/v1/perfis?id=eq.${novo.id}`, {
        method: "PATCH", headers: comoUsuario, body: JSON.stringify({ ativo: true }),
      });
      return resposta(200, { ok: true, liberado: l.ok });
    }

    if (acao === "senha") {
      if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return resposta(400, { erro: "Usuário inválido." });
      const p = await fetch(`${URL_BASE}/rest/v1/perfis?id=eq.${id}&select=papel`, { headers: comoUsuario });
      const linhas = p.ok ? await p.json() : [];
      if (linhas[0]?.papel !== "funcionario") return resposta(403, { erro: "Só dá para trocar a senha de funcionários." });
      const r = await fetch(`${URL_BASE}/auth/v1/admin/users/${id}`, {
        method: "PUT", headers: admin, body: JSON.stringify({ password: senha }),
      });
      if (!r.ok) return await falha(r);
      return resposta(200, { ok: true });
    }
    return resposta(400, { erro: "Ação desconhecida." });
  } catch (e) {
    console.error(e);
    return resposta(500, { erro: "Erro na função equipe. Tente de novo." });
  }
});
