(function () {
  const M = window.MATERIAS, Q = window.QUESTOES.map((q, i) => ({ ...q, id: i }));
  const byId = Object.fromEntries(M.map(m => [m.id, m]));
  const L = "ABCDE";
  const app = document.getElementById("app");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- armazenamento (opcional, falha em silêncio) ----------
  let mem = { cargo: "af", h: {} };
  try { const s = JSON.parse(localStorage.getItem("radar-receita") || "null"); if (s) mem = Object.assign(mem, s); } catch (e) {}
  const save = () => { try { localStorage.setItem("radar-receita", JSON.stringify(mem)); } catch (e) {} };
  const record = (q, ok) => { const h = mem.h[q.id] || { n: 0, a: 0 }; h.n++; if (ok) h.a++; h.last = ok; mem.h[q.id] = h; save(); };

  const visiveis = () => M.filter(m => mem.cargo === "af" || !m.af);
  const doCargo = () => { const ids = new Set(visiveis().map(m => m.id)); return Q.filter(q => ids.has(q.m)); };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const statsDe = qs => { let n = 0, a = 0, feitas = 0; qs.forEach(q => { const h = mem.h[q.id]; if (h) { feitas++; n += h.n; a += h.a; } }); return { feitas, pct: n ? Math.round(a / n * 100) : null }; };
  const erradas = () => doCargo().filter(q => mem.h[q.id] && mem.h[q.id].last === false);

  // ---------- cargo ----------
  document.querySelectorAll("[data-cargo]").forEach(b => {
    b.classList.toggle("on", b.dataset.cargo === mem.cargo);
    b.onclick = () => { mem.cargo = b.dataset.cargo; save(); document.querySelectorAll("[data-cargo]").forEach(x => x.classList.toggle("on", x === b)); home(); };
  });
  document.querySelector("[data-go=home]").onclick = e => { e.preventDefault(); home(); };

  // ---------- home ----------
  function home() {
    const qs = doCargo(), st = statsDe(qs), err = erradas().length;
    const cargoNome = mem.cargo === "af" ? "Auditor-Fiscal" : "Analista-Tributário";
    const card = m => {
      const mq = Q.filter(q => q.m === m.id), s = statsDe(mq);
      return `<button class="mat" style="--c:${m.cor}" data-mat="${m.id}">
        <h3>${esc(m.nome)}</h3>
        <div class="meta"><span>${mq.length} questões</span><span>· ${s.feitas ? s.feitas + " feitas" : "não iniciada"}</span>${s.pct !== null ? `<span>· ${s.pct}% de acerto</span>` : ""}${m.af ? '<span class="af">SÓ AF</span>' : ""}</div>
        <div class="bar"><i style="width:${mq.length ? s.feitas / mq.length * 100 : 0}%"></i></div></button>`;
    };
    const mod = n => visiveis().filter(m => m.mod === n).map(card).join("");
    app.innerHTML = `
      <section class="hero">
        <span class="tag">BANCA FGV · ${cargoNome.toUpperCase()}</span>
        <h1>Treine para a Receita Federal</h1>
        <p>${qs.length} questões inéditas no estilo FGV, com gabarito comentado, simulado cronometrado e caderno de erros. Seu progresso fica salvo neste navegador.</p>
        <div class="kpis">
          <div class="kpi"><b>${qs.length}</b><span>questões</span></div>
          <div class="kpi"><b>${st.feitas}</b><span>resolvidas</span></div>
          <div class="kpi"><b>${st.pct === null ? "–" : st.pct + "%"}</b><span>de acerto</span></div>
        </div>
        <div class="actions">
          <button class="btn pri" id="sim">⏱ Simulado misto (20)</button>
          <button class="btn sec" id="err" ${err ? "" : "disabled"}>📕 Caderno de erros (${err})</button>
          <button class="btn sec" id="all">🔀 Treino aleatório</button>
        </div>
      </section>
      <div class="sec-t"><h2>Módulo I · Conhecimentos Básicos</h2><span>${visiveis().filter(m => m.mod === 1).length} matérias</span></div>
      <div class="grid">${mod(1)}</div>
      <div class="sec-t"><h2>Módulo II · Conhecimentos Específicos</h2><span>${visiveis().filter(m => m.mod === 2).length} matérias</span></div>
      <div class="grid">${mod(2)}</div>
      <div class="sec-t"><h2>Progresso</h2></div>
      <button class="btn ghost" id="reset">Apagar meu progresso</button>`;
    app.querySelectorAll("[data-mat]").forEach(b => b.onclick = () => { const m = byId[b.dataset.mat]; quiz(shuffle(Q.filter(q => q.m === m.id)), { titulo: m.nome, modo: "treino" }); });
    app.querySelector("#sim").onclick = () => quiz(shuffle(qs).slice(0, 20), { titulo: "Simulado misto", modo: "simulado" });
    app.querySelector("#all").onclick = () => quiz(shuffle(qs), { titulo: "Treino aleatório", modo: "treino" });
    app.querySelector("#err").onclick = () => quiz(shuffle(erradas()), { titulo: "Caderno de erros", modo: "treino" });
    app.querySelector("#reset").onclick = () => { if (confirmaReset()) { mem.h = {}; save(); home(); } };
    window.scrollTo(0, 0);
  }
  let resetArmado = false;
  function confirmaReset() {
    const b = app.querySelector("#reset");
    if (!resetArmado) { resetArmado = true; b.textContent = "Toque de novo para confirmar"; setTimeout(() => { resetArmado = false; if (b.isConnected) b.textContent = "Apagar meu progresso"; }, 3000); return false; }
    resetArmado = false; return true;
  }

  // ---------- quiz ----------
  function quiz(lista, opt) {
    if (!lista.length) return home();
    let i = 0, t0 = Date.now(), timer = null;
    const resp = lista.map(() => ({ sel: null, done: false, cut: new Set() }));
    const sim = opt.modo === "simulado";
    if (sim) timer = setInterval(() => { const el = document.getElementById("tm"); if (el) el.textContent = fmt(Date.now() - t0); else clearInterval(timer); }, 1000);

    function render() {
      const q = lista[i], r = resp[i], m = byId[q.m];
      const mostrar = !sim && r.done;
      const alts = q.a.map((t, k) => {
        let cls = "alt";
        if (mostrar) { if (k === q.c) cls += " ok"; else if (k === r.sel) cls += " bad"; }
        else if (k === r.sel) cls += " sel";
        if (r.cut.has(k) && !mostrar) cls += " cut";
        return `<button class="${cls}" data-k="${k}" ${mostrar ? "disabled" : ""}><span class="l">${L[k]}</span><span>${esc(t)}</span></button>`;
      }).join("");
      const fb = mostrar ? `<div class="fb ${r.sel === q.c ? "ok" : "bad"}"><b>${r.sel === q.c ? "Você acertou!" : "Resposta certa: " + L[q.c]}</b>${esc(q.x)}</div>` : "";
      const ultimo = i === lista.length - 1;
      let botao;
      if (sim) botao = ultimo ? `<button class="btn grad" id="fim">Finalizar simulado</button>` : `<button class="btn grad" id="nx">Próxima →</button>`;
      else botao = r.done ? (ultimo ? `<button class="btn grad" id="fim">Ver resultado</button>` : `<button class="btn grad" id="nx">Próxima →</button>`)
                          : `<button class="btn grad" id="ok" ${r.sel === null ? "disabled" : ""}>Responder</button>`;
      app.innerHTML = `
        <div class="qtop"><button class="back" id="sair">← ${esc(opt.titulo)}</button>${sim ? `<span class="timer" id="tm">${fmt(Date.now() - t0)}</span>` : ""}</div>
        <div class="prog"><i style="width:${(i + 1) / lista.length * 100}%"></i></div>
        <article class="qcard">
          <div class="qnum">Questão ${i + 1} de ${lista.length}</div>
          <div class="qhead"><span class="pill" style="--c:${m.cor}">${esc(m.nome)}</span><span class="pill lt">${esc(q.r)}</span></div>
          <p class="enun">${esc(q.e)}</p>
          <div class="alts">${alts}</div>
          ${fb}
          <div class="qnav"><button class="btn ghost" id="pv" ${i === 0 ? "disabled" : ""}>← Anterior</button>${botao}</div>
          ${!mostrar ? '<p class="hint">Dica: dê dois cliques numa alternativa para riscá-la.</p>' : ""}
        </article>`;
      app.querySelectorAll(".alt").forEach(b => {
        const k = +b.dataset.k;
        b.onclick = () => { if (r.done && !sim) return; r.sel = k; r.cut.delete(k); if (sim) r.done = true; render(); };
        b.ondblclick = e => { e.preventDefault(); if (r.done && !sim) return; r.cut.has(k) ? r.cut.delete(k) : r.cut.add(k); if (r.sel === k) r.sel = null; render(); };
      });
      const on = (id, f) => { const el = app.querySelector("#" + id); if (el) el.onclick = f; };
      on("ok", () => { r.done = true; record(q, r.sel === q.c); render(); });
      on("nx", () => { i++; render(); window.scrollTo(0, 0); });
      on("pv", () => { i--; render(); window.scrollTo(0, 0); });
      on("fim", fim);
      on("sair", () => { clearInterval(timer); home(); });
    }

    function fim() {
      clearInterval(timer);
      if (sim) lista.forEach((q, k) => { if (resp[k].sel !== null) record(q, resp[k].sel === q.c); });
      const tot = lista.length, ac = lista.filter((q, k) => resp[k].sel === q.c).length, pct = Math.round(ac / tot * 100);
      const cor = pct >= 75 ? "#16a34a" : pct >= 60 ? "#ca8a04" : "#dc2626";
      const porMat = {};
      lista.forEach((q, k) => { const p = porMat[q.m] || (porMat[q.m] = { n: 0, a: 0 }); p.n++; if (resp[k].sel === q.c) p.a++; });
      const brk = Object.entries(porMat).map(([id, p]) => `<div><span><b style="color:${byId[id].cor}">●</b> ${esc(byId[id].nome)}</span><span>${p.a}/${p.n}</span></div>`).join("");
      const rev = lista.map((q, k) => {
        const s = resp[k].sel, ok = s === q.c;
        return `<div class="rv" style="--c:${byId[q.m].cor}"><b>${k + 1}.</b> ${esc(q.e)}
          <div class="rr ${ok ? "ok" : "bad"}">${ok ? "✔ Acertou (" + L[q.c] + ")" : "✘ Sua resposta: " + (s === null ? "em branco" : L[s]) + " · Certa: " + L[q.c] + ") " + esc(q.a[q.c])}</div>
          <div class="cm">${esc(q.x)}</div></div>`;
      }).join("");
      app.innerHTML = `
        <div class="res">
          <h2>${esc(opt.titulo)} concluído</h2>
          <div class="ring" style="background:conic-gradient(${cor} ${pct * 3.6}deg, #ede9fe 0)"><div>${pct}%</div></div>
          <p>${ac} de ${tot} questões certas${sim ? " · tempo " + fmt(Date.now() - t0) : ""}. ${pct >= 75 ? "Excelente, ritmo de aprovação!" : pct >= 60 ? "Bom caminho. Revise os erros abaixo." : "Volte à teoria dos assuntos errados e refaça."}</p>
          <div class="brk">${brk}</div>
          <div class="actions" style="justify-content:center"><button class="btn grad" id="h">Voltar ao início</button><button class="btn ghost" id="again">Refazer</button></div>
        </div>
        <div class="sec-t"><h2>Gabarito comentado</h2></div>
        <div class="review">${rev}</div>`;
      app.querySelector("#h").onclick = home;
      app.querySelector("#again").onclick = () => quiz(shuffle(lista), opt);
      window.scrollTo(0, 0);
    }
    render(); window.scrollTo(0, 0);
  }
  const fmt = ms => { const s = Math.floor(ms / 1000); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };

  home();
})();
