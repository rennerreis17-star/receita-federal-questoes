// Valida todos os arquivos de questões e reconstrói data/index.json.
// Uso: node scripts/validar.js   (sai com código 1 se houver erro)
const fs = require("fs");
const path = require("path");

const raiz = path.join(__dirname, "..", "data");
const materias = JSON.parse(fs.readFileSync(path.join(raiz, "materias.json"), "utf8"));
const idsMat = new Set(materias.map(m => m.id));
const pasta = path.join(raiz, "banco");
const arquivos = fs.readdirSync(pasta).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();

const erros = [], avisos = [];
const ids = new Set();
const enunciados = [];
const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const palavras = s => new Set(norm(s).split(" ").filter(w => w.length > 3));
const jaccard = (a, b) => { let i = 0; a.forEach(w => { if (b.has(w)) i++; }); return i / (a.size + b.size - i || 1); };

const indice = [];
for (const f of arquivos) {
  const data = f.slice(0, 10);
  let j;
  try { j = JSON.parse(fs.readFileSync(path.join(pasta, f), "utf8")); }
  catch (e) { erros.push(`${f}: JSON inválido (${e.message})`); continue; }
  if (j.data !== data) erros.push(`${f}: campo "data" (${j.data}) diferente do nome do arquivo`);
  if (!Array.isArray(j.questoes) || !j.questoes.length) { erros.push(`${f}: sem questões`); continue; }
  const novo = data > "2026-12-02"; // arquivos diários exigem comentário completo e fundamento
  const letras = [0, 0, 0, 0, 0];
  j.questoes.forEach((q, k) => {
    const onde = `${f} #${k + 1} (${q.id || "sem id"})`;
    if (!q.id || !q.id.startsWith(data.replace(/-/g, "") + "-")) erros.push(`${onde}: id deve começar com ${data.replace(/-/g, "")}-`);
    if (ids.has(q.id)) erros.push(`${onde}: id repetido`); ids.add(q.id);
    if (!idsMat.has(q.m)) erros.push(`${onde}: matéria "${q.m}" inexistente`);
    if (!q.r || !q.r.trim()) erros.push(`${onde}: falta o assunto (r)`);
    if (!q.e || q.e.trim().length < 20) erros.push(`${onde}: enunciado curto demais`);
    if (!Array.isArray(q.a) || q.a.length !== 5) erros.push(`${onde}: precisa de exatamente 5 alternativas`);
    else {
      if (q.a.some(x => !x || !String(x).trim())) erros.push(`${onde}: alternativa vazia`);
      if (new Set(q.a.map(norm)).size !== 5) erros.push(`${onde}: alternativas repetidas`);
    }
    if (!Number.isInteger(q.c) || q.c < 0 || q.c > 4) erros.push(`${onde}: gabarito (c) deve ser 0 a 4`);
    else letras[q.c]++;
    if (!q.x || q.x.trim().length < (novo ? 150 : 60)) erros.push(`${onde}: comentário (x) curto demais (mínimo ${novo ? 150 : 60} caracteres)`);
    if (novo && (!q.f || !q.f.trim())) erros.push(`${onde}: falta o fundamento (f)`);
    if (q.e) {
      const n = norm(q.e), p = palavras(q.e);
      for (const o of enunciados) {
        if (o.n === n) { erros.push(`${onde}: enunciado idêntico a ${o.id}`); break; }
        if (jaccard(p, o.p) > 0.85 && norm(q.a ? q.a[q.c] || "" : "") === o.resp) { erros.push(`${onde}: questão quase igual a ${o.id}`); break; }
      }
      enunciados.push({ id: q.id, n, p, resp: norm(q.a ? q.a[q.c] || "" : "") });
    }
  });
  const max = Math.max(...letras);
  if (j.questoes.length >= 10 && max / j.questoes.length > 0.35) avisos.push(`${f}: gabarito concentrado ${JSON.stringify(letras)} (A..E)`);
  indice.push({ data, arquivo: "banco/" + f, titulo: j.titulo || `Questões de ${data}`, n: j.questoes.length });
}

avisos.forEach(a => console.log("AVISO:", a));
if (erros.length) { erros.forEach(e => console.log("ERRO:", e)); console.log(`\n${erros.length} erro(s). Índice NÃO atualizado.`); process.exit(1); }

const total = indice.reduce((s, a) => s + a.n, 0);
fs.writeFileSync(path.join(raiz, "index.json"), JSON.stringify({ atualizado: indice.at(-1).data, total, arquivos: indice }, null, 1) + "\n");
console.log(`OK: ${arquivos.length} arquivo(s), ${total} questões. Índice atualizado (${indice.at(-1).data}).`);
