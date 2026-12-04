(function () {
  "use strict";
  const app = document.getElementById("app");
  const L = "ABCDE";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const hoje = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const dataBR = iso => iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : "";
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = ms => { const s = Math.floor(ms / 1000); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };

  // ---------- armazenamento local ----------
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  // mem.h[id] = {n, a, last, sel, t}; mem.log = [[id, ok(0/1), sel, timestamp]]
  const mem = Object.assign({ cargo: "af", h: {}, log: [] }, get("rr-progresso", {}));
  const salvar = () => put("rr-progresso", mem);
  function registrar(q, sel) {
    const ok = sel === q.c, h = mem.h[q.id] || { n: 0, a: 0 };
    h.n++; if (ok) h.a++; h.last = ok; h.sel = sel; h.t = Date.now();
    mem.h[q.id] = h; mem.log.push([q.id, ok ? 1 : 0, sel, h.t]); salvar();
  }

  // ---------- dados: busca online + cache offline ----------
  let M = [], Q = [], byId = {}, qById = {}, INDEX = null, status = "";
  async function carregar() {
    const cache = get("rr-banco", { index: null, materias: null, arquivos: {} });
    let online = true;
    try {
      const [ri, rm] = await Promise.all([fetch("data/index.json", { cache: "no-cache" }), fetch("data/materias.json", { cache: "no-cache" })]);
      if (!ri.ok || !rm.ok) throw new Error("http");
      cache.index = await ri.json(); cache.materias = await rm.json();
      for (const a of cache.index.arquivos) {
        const c = cache.arquivos[a.arquivo];
        if (c && c.questoes && c.questoes.length === a.n) continue;
        const r = await fetch("data/" + a.arquivo, { cache: "no-cache" });
        if (r.ok) cache.arquivos[a.arquivo] = await r.json();
      }
      if (!put("rr-banco", cache)) status = "Sem espaço para guardar tudo offline neste navegador.";
    } catch (e) { online = false; }
    if (!cache.index) return false;
    INDEX = cache.index; M = cache.materias;
    byId = Object.fromEntries(M.map(m => [m.id, m]));
    Q = [];
    INDEX.arquivos.forEach(a => { const f = cache.arquivos[a.arquivo]; if (f) f.questoes.forEach(q => Q.push(Object.assign({ dia: a.data }, q))); });
    qById = Object.fromEntries(Q.map(q => [q.id, q]));
    if (!online) status = "Sem internet: usando as questões salvas neste aparelho.";
    return true;
  }

  const visiveis = () => M.filter(m => mem.cargo === "af" || !m.af);
  const doCargo = () => { const s = new Set(visiveis().map(m => m.id)); return Q.filter(q => s.has(q.m)); };
  const placar = qs => { let ac = 0, er = 0, feitas = 0; qs.forEach(q => { const h = mem.h[q.id]; if (h) { feitas++; h.last ? ac++ : er++; } }); return { feitas, ac, er, pct: feitas ? Math.round(ac / feitas * 100) : null }; };
  const erradas = () => doCargo().filter(q => mem.h[q.id] && mem.h[q.id].last === false);
  const ultimoDia = () => INDEX.arquivos.at(-1);

  // ---------- topo ----------
  document.querySelectorAll("[data-cargo]").forEach(b => {
    b.classList.toggle("on", b.dataset.cargo === mem.cargo);
    b.onclick = () => { mem.cargo = b.dataset.cargo; salvar(); document.querySelectorAll("[data-cargo]").forEach(x => x.classList.toggle("on", x === b)); home(); };
  });
  document.querySelector("[data-go=home]").onclick = e => { e.preventDefault(); home(); };

  // ---------- gráfico dos últimos 7 dias ----------
  function semana() {
    const dias = [];
    for (let k = 6; k >= 0; k--) { const d = new Date(); d.setDate(d.getDate() - k); d.setHours(0, 0, 0, 0); dias.push({ t: d.getTime(), ac: 0, er: 0, nome: ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][d.getDay()] }); }
    mem.log.forEach(([, ok, , t]) => { for (let k = dias.length - 1; k >= 0; k--) if (t >= dias[k].t) { ok ? dias[k].ac++ : dias[k].er++; break; } });
    const mx = Math.max(1, ...dias.map(d => d.ac + d.er));
    return `<div class="week">${dias.map(d => `<div class="wd"><div class="wb"><i class="er" style="height:${d.er / mx * 100}%"></i><i class="ac" style="height:${d.ac / mx * 100}%"></i></div><b>${d.ac + d.er || ""}</b><span>${d.nome}</span></div>`).join("")}</div>
      <div class="wlg"><span><i class="ac"></i>acertos</span><span><i class="er"></i>erros</span></div>`;
  }

  // ---------- início ----------
  function home() {
    const qs = doCargo(), p = placar(qs), err = erradas().length, u = ultimoDia();
    const doDia = qs.filter(q => q.dia === u.data), pd = placar(doDia);
    const novo = u.data === hoje();
    const card = m => {
      const mq = Q.filter(q => q.m === m.id), s = placar(mq);
      return `<button class="mat" style="--c:${m.cor}" data-mat="${m.id}">
        <h3>${esc(m.nome)} ${m.af ? '<span class="af">SÓ AF</span>' : ""}</h3>
        <div class="meta"><span>${mq.length} questões</span><span>· ${s.feitas} feitas</span></div>
        <div class="score"><span class="ok">✔ ${s.ac}</span><span class="no">✘ ${s.er}</span>${s.pct !== null ? `<span class="pc">${s.pct}%</span>` : ""}</div>
        <div class="bar"><i style="width:${mq.length ? s.feitas / mq.length * 100 : 0}%"></i></div></button>`;
    };
    const mod = n => visiveis().filter(m => m.mod === n).map(card).join("");
    app.innerHTML = `
      ${status ? `<div class="status">${esc(status)}</div>` : ""}
      <section class="hero">
        <span class="tag">BANCA FGV · ${mem.cargo === "af" ? "AUDITOR-FISCAL" : "ANALISTA-TRIBUTÁRIO"}</span>
        <h1>Treine para a Receita Federal</h1>
        <p>${qs.length} questões comentadas no banco · atualizado em ${dataBR(INDEX.atualizado)} · novas questões todos os dias</p>
        <div class="kpis k4">
          <div class="kpi"><b>${p.feitas}</b><span>resolvidas</span></div>
          <div class="kpi ok"><b>${p.ac}</b><span>acertos</span></div>
          <div class="kpi no"><b>${p.er}</b><span>erros</span></div>
          <div class="kpi"><b>${p.pct === null ? "–" : p.pct + "%"}</b><span>aproveitamento</span></div>
        </div>
      </section>

      <section class="daily">
        <div><span class="dtag">${novo ? "NOVAS HOJE" : "ÚLTIMA ATUALIZAÇÃO"}</span>
          <h2>${esc(u.titulo)}</h2>
          <p>${doDia.length} questões de ${dataBR(u.data)} · ${pd.feitas} feitas · <b class="ok">✔ ${pd.ac}</b> · <b class="no">✘ ${pd.er}</b></p></div>
        <button class="btn grad" id="dia" ${doDia.length ? "" : "disabled"}>${pd.feitas && pd.feitas === doDia.length ? "Refazer" : pd.feitas ? "Continuar" : "Resolver agora"}</button>
      </section>

      <div class="actions row">
        <button class="btn ghost" id="sim">⏱ Simulado misto (20)</button>
        <button class="btn ghost" id="err" ${err ? "" : "disabled"}>📕 Refazer erradas (${err})</button>
        <button class="btn ghost" id="hist" ${p.feitas ? "" : "disabled"}>🗂 Minhas questões (${p.feitas})</button>
        <button class="btn ghost" id="novas" ${p.feitas < qs.length ? "" : "disabled"}>🆕 Só inéditas (${qs.length - p.feitas})</button>
      </div>

      <div class="sec-t"><h2>Seus últimos 7 dias</h2></div>
      <div class="panel">${semana()}</div>

      <div class="sec-t"><h2>Módulo I · Conhecimentos Básicos</h2></div>
      <div class="grid">${mod(1)}</div>
      <div class="sec-t"><h2>Módulo II · Conhecimentos Específicos</h2></div>
      <div class="grid">${mod(2)}</div>
      <div class="sec-t"><h2>Dados</h2></div>
      <p class="small">Seu progresso e as questões ficam salvos neste navegador, também sem internet. Limpar os dados do navegador apaga o histórico.</p>
      <button class="btn ghost" id="reset">Apagar meu progresso</button>`;
    const go = (id, f) => { const el = app.querySelector("#" + id); if (el) el.onclick = f; };
    app.querySelectorAll("[data-mat]").forEach(b => b.onclick = () => { const m = byId[b.dataset.mat]; const mq = Q.filter(q => q.m === m.id); quiz(ordenarInedit(mq), { titulo: m.nome }); });
    go("dia", () => quiz(ordenarInedit(doDia), { titulo: u.titulo }));
    go("sim", () => quiz(shuffle(qs).slice(0, 20), { titulo: "Simulado misto", sim: true }));
    go("err", () => quiz(shuffle(erradas()), { titulo: "Refazer erradas" }));
    go("hist", () => historico({ tipo: "todas", mat: "" }));
    go("novas", () => quiz(shuffle(qs.filter(q => !mem.h[q.id])), { titulo: "Questões inéditas" }));
    let armado = false;
    go("reset", e => { const b = e.currentTarget; if (!armado) { armado = true; b.textContent = "Toque de novo para confirmar"; setTimeout(() => { armado = false; if (b.isConnected) b.textContent = "Apagar meu progresso"; }, 3000); return; } mem.h = {}; mem.log = []; salvar(); home(); });
    window.scrollTo(0, 0);
  }
  // inéditas primeiro, depois as já feitas
  const ordenarInedit = qs => shuffle(qs.filter(q => !mem.h[q.id])).concat(shuffle(qs.filter(q => mem.h[q.id])));

  // ---------- comentário ----------
  const comentario = (q, sel) => `<div class="fb ${sel === q.c ? "ok" : "bad"}">
      <b>${sel === null || sel === undefined ? "Em branco · resposta certa: " + L[q.c] : sel === q.c ? "Você acertou! Resposta " + L[q.c] : "Você marcou " + L[sel] + " · resposta certa: " + L[q.c]}</b>
      <p>${esc(q.x)}</p>
      ${q.f ? `<p class="fund"><span>Fundamento</span>${esc(q.f)}</p>` : ""}</div>`;

  const alternativas = (q, sel, mostrar, cut) => q.a.map((t, k) => {
    let cls = "alt";
    if (mostrar) { if (k === q.c) cls += " ok"; else if (k === sel) cls += " bad"; }
    else if (k === sel) cls += " sel";
    if (cut && cut.has(k) && !mostrar) cls += " cut";
    return `<button class="${cls}" data-k="${k}" ${mostrar ? "disabled" : ""}><span class="l">${L[k]}</span><span>${esc(t)}</span></button>`;
  }).join("");

  // ---------- resolução ----------
  function quiz(lista, opt) {
    if (!lista.length) return home();
    let i = 0, timer = null;
    const t0 = Date.now(), sim = !!opt.sim;
    const resp = lista.map(() => ({ sel: null, done: false, cut: new Set() }));
    if (sim) timer = setInterval(() => { const el = document.getElementById("tm"); if (el) el.textContent = fmt(Date.now() - t0); else clearInterval(timer); }, 1000);

    function render() {
      const q = lista[i], r = resp[i], m = byId[q.m], mostrar = !sim && r.done, ultimo = i === lista.length - 1;
      const ac = resp.filter((x, k) => !sim && x.done && x.sel === lista[k].c).length, er = resp.filter((x, k) => !sim && x.done && x.sel !== lista[k].c).length;
      const h = mem.h[q.id];
      let botao;
      if (sim) botao = ultimo ? `<button class="btn grad" id="fim">Finalizar simulado</button>` : `<button class="btn grad" id="nx">Próxima →</button>`;
      else botao = r.done ? (ultimo ? `<button class="btn grad" id="fim">Ver resultado</button>` : `<button class="btn grad" id="nx">Próxima →</button>`)
        : `<button class="btn grad" id="ok" ${r.sel === null ? "disabled" : ""}>Responder</button>`;
      app.innerHTML = `
        <div class="qtop"><button class="back" id="sair">← ${esc(opt.titulo)}</button>
          ${sim ? `<span class="timer" id="tm">${fmt(Date.now() - t0)}</span>` : `<span class="live"><b class="ok">✔ ${ac}</b><b class="no">✘ ${er}</b></span>`}</div>
        <div class="prog"><i style="width:${(i + 1) / lista.length * 100}%"></i></div>
        <article class="qcard">
          <div class="qnum">Questão ${i + 1} de ${lista.length}${h && !r.done ? ` <span class="seen">já resolvida: ${h.last ? "acertou" : "errou"}</span>` : ""}</div>
          <div class="qhead"><span class="pill" style="--c:${m.cor}">${esc(m.nome)}</span><span class="pill lt">${esc(q.r)}</span><span class="pill lt">${dataBR(q.dia)}</span></div>
          <p class="enun">${esc(q.e)}</p>
          <div class="alts">${alternativas(q, r.sel, mostrar, r.cut)}</div>
          ${mostrar ? comentario(q, r.sel) : ""}
          <div class="qnav"><button class="btn ghost" id="pv" ${i === 0 ? "disabled" : ""}>← Anterior</button>${botao}</div>
          ${!mostrar ? '<p class="hint">Dê dois cliques numa alternativa para riscá-la.</p>' : ""}
        </article>`;
      app.querySelectorAll(".alt").forEach(b => {
        const k = +b.dataset.k;
        b.onclick = () => { if (r.done && !sim) return; r.sel = k; r.cut.delete(k); if (sim) r.done = true; render(); };
        b.ondblclick = e => { e.preventDefault(); if (r.done && !sim) return; r.cut.has(k) ? r.cut.delete(k) : r.cut.add(k); if (r.sel === k) r.sel = null; render(); };
      });
      const on = (id, f) => { const el = app.querySelector("#" + id); if (el) el.onclick = f; };
      on("ok", () => { r.done = true; registrar(q, r.sel); render(); });
      on("nx", () => { i++; render(); window.scrollTo(0, 0); });
      on("pv", () => { i--; render(); window.scrollTo(0, 0); });
      on("fim", fim);
      on("sair", () => { clearInterval(timer); if (sim) salvarSimuladoParcial(); home(); });
    }
    function salvarSimuladoParcial() { lista.forEach((q, k) => { if (resp[k].sel !== null) registrar(q, resp[k].sel); }); }

    function fim() {
      clearInterval(timer);
      if (sim) salvarSimuladoParcial();
      const feitas = lista.map((q, k) => ({ q, sel: resp[k].sel, done: sim ? resp[k].sel !== null : resp[k].done })).filter(x => sim || x.done);
      const tot = lista.length, ac = feitas.filter(x => x.sel === x.q.c).length, er = feitas.filter(x => x.sel !== null && x.sel !== x.q.c).length, br = tot - ac - er;
      const pct = Math.round(ac / tot * 100), cor = pct >= 75 ? "#16a34a" : pct >= 60 ? "#ca8a04" : "#dc2626";
      const porMat = {};
      lista.forEach((q, k) => { const pm = porMat[q.m] || (porMat[q.m] = { n: 0, a: 0 }); pm.n++; if (resp[k].sel === q.c) pm.a++; });
      app.innerHTML = `
        <div class="res">
          <h2>${esc(opt.titulo)} concluído</h2>
          <div class="ring" style="background:conic-gradient(${cor} ${pct * 3.6}deg, #ede9fe 0)"><div>${pct}%</div></div>
          <div class="kpis k3 lightk"><div class="kpi ok"><b>${ac}</b><span>acertos</span></div><div class="kpi no"><b>${er}</b><span>erros</span></div><div class="kpi"><b>${br}</b><span>em branco</span></div></div>
          <p>${sim ? "Tempo: " + fmt(Date.now() - t0) + ". " : ""}${pct >= 75 ? "Excelente, ritmo de aprovação!" : pct >= 60 ? "Bom caminho. Revise os comentários abaixo." : "Releia os comentários e volte à teoria dos assuntos errados."}</p>
          <div class="brk">${Object.entries(porMat).map(([id, pm]) => `<div><span><b style="color:${byId[id].cor}">●</b> ${esc(byId[id].nome)}</span><span>${pm.a}/${pm.n}</span></div>`).join("")}</div>
          <div class="actions" style="justify-content:center"><button class="btn grad" id="h">Início</button><button class="btn ghost" id="again">Refazer</button></div>
        </div>
        <div class="sec-t"><h2>Gabarito comentado</h2></div>
        <div class="review">${lista.map((q, k) => cartao(q, resp[k].sel, k + 1)).join("")}</div>`;
      app.querySelector("#h").onclick = home;
      app.querySelector("#again").onclick = () => quiz(shuffle(lista), opt);
      ligarRefazer();
      window.scrollTo(0, 0);
    }
    render(); window.scrollTo(0, 0);
  }

  // cartão de revisão com alternativas, comentário e fundamento
  function cartao(q, sel, n, quando) {
    const m = byId[q.m];
    return `<details class="rv" style="--c:${m.cor}">
      <summary><span class="rvst ${sel === q.c ? "ok" : "bad"}">${sel === q.c ? "✔" : "✘"}</span>
        <span class="rvt"><small>${esc(m.nome)} · ${esc(q.r)}${quando ? " · " + quando : ""}</small>${n ? n + ". " : ""}${esc(q.e)}</span></summary>
      <div class="alts">${alternativas(q, sel, true)}</div>
      ${comentario(q, sel)}
      <button class="btn ghost sm" data-refazer="${esc(q.id)}">Refazer esta questão</button>
    </details>`;
  }
  function ligarRefazer() { app.querySelectorAll("[data-refazer]").forEach(b => b.onclick = () => quiz([qById[b.dataset.refazer]], { titulo: "Refazer questão" })); }

  // ---------- minhas questões (histórico) ----------
  function historico(f) {
    const base = doCargo().filter(q => mem.h[q.id]).sort((a, b) => mem.h[b.id].t - mem.h[a.id].t);
    const p = placar(base);
    const lista = base.filter(q => (f.tipo === "todas" || (f.tipo === "acertos") === mem.h[q.id].last) && (!f.mat || q.m === f.mat));
    const quando = t => { const d = new Date(t); return d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); };
    app.innerHTML = `
      <div class="qtop"><button class="back" id="sair">← Início</button></div>
      <h2 class="ttl">Minhas questões</h2>
      <p class="small">Toque numa questão para ver sua resposta, o gabarito, o comentário e o fundamento.</p>
      <div class="kpis k3 lightk"><div class="kpi"><b>${p.feitas}</b><span>resolvidas</span></div><div class="kpi ok"><b>${p.ac}</b><span>acertos</span></div><div class="kpi no"><b>${p.er}</b><span>erros</span></div></div>
      <div class="filters">
        <div class="tabs">${[["todas", "Todas"], ["acertos", "Acertos"], ["erros", "Erros"]].map(([k, t]) => `<button data-tipo="${k}" class="${f.tipo === k ? "on" : ""}">${t}</button>`).join("")}</div>
        <select id="fm"><option value="">Todas as matérias</option>${visiveis().map(m => `<option value="${m.id}" ${f.mat === m.id ? "selected" : ""}>${esc(m.nome)}</option>`).join("")}</select>
      </div>
      ${lista.length && f.tipo === "erros" ? `<button class="btn grad" id="refaz">Refazer estas ${lista.length} erradas</button>` : ""}
      <div class="review">${lista.length ? lista.map(q => cartao(q, mem.h[q.id].sel, 0, quando(mem.h[q.id].t))).join("") : '<div class="empty">Nenhuma questão neste filtro.</div>'}</div>`;
    app.querySelector("#sair").onclick = home;
    app.querySelectorAll("[data-tipo]").forEach(b => b.onclick = () => historico({ ...f, tipo: b.dataset.tipo }));
    app.querySelector("#fm").onchange = e => historico({ ...f, mat: e.target.value });
    const rf = app.querySelector("#refaz"); if (rf) rf.onclick = () => quiz(shuffle(lista), { titulo: "Refazer erradas" });
    ligarRefazer();
    window.scrollTo(0, 0);
  }

  // ---------- início ----------
  app.innerHTML = '<div class="empty">Carregando questões…</div>';
  carregar().then(ok => {
    if (ok) home();
    else app.innerHTML = '<div class="empty">Não foi possível carregar as questões. Conecte-se à internet e recarregue a página uma vez; depois elas ficam salvas para uso offline.</div>';
  });
})();
