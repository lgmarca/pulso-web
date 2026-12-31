// Calendário do mês na aba Vídeos (aprovado pelo Lucas no protótipo em 31/12/2026).
// Uma entrada = um vídeo num dia, juntando as redes daquele dia (cada rede pode sair em data diferente).
function agendaDe(projetos, ref, quando) {
  const dias = new Map(), semData = [];
  for (const p of projetos) for (const post of p.posts) {
    const doPost = new Map();
    for (const [rede, r] of Object.entries(post.redes || {})) {
      const d = quando(r.quando, ref);
      if (!d) continue;
      const k = +new Date(d.getFullYear(), d.getMonth(), d.getDate());
      if (!doPost.has(k)) doPost.set(k, { p, post, redes: [] });
      doPost.get(k).redes.push({ rede, status: r.status, views: r.views, hora: d });
    }
    if (!doPost.size && Object.values(post.redes || {}).some(r => r.status !== "falta")) semData.push({ p, post });
    for (const [k, e] of doPost) { if (!dias.has(k)) dias.set(k, []); dias.get(k).push(e); }
  }
  return { dias, semData };
}

// publicado | agendado | planejado | atrasado (data passou e não consta publicado)
const situacao = (status, dia, hoje) => status === "publicado" ? "publicado" : dia < hoje ? "atrasado" : status === "agendado" ? "agendado" : "planejado";

if (typeof module !== "undefined") module.exports = { agendaDe, situacao };
else {
  const cal = window.cal = { canal: "", mes: null, dia: null, semData: false, lado: 0 };
  const hojeDe = a => { const d = P.iso(a.atualizado) || new Date(); return +new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  const COR = { publicado: "var(--ok)", agendado: "var(--espera)", planejado: "var(--sub)", atrasado: "var(--acao)" };
  const NOME = { publicado: "publicado", agendado: "agendado", planejado: "planejado", atrasado: "data passou" };

  const linha = (e, dia, hoje) => `<a class="ev aperta" href="#/video/${e.p.id}/${e.post.numero}">
    <div class="mini" style="--c:${esc(e.p.cor)}">${capaImg(P.capa(e.post), e.post.numero)}</div>
    <div class="t"><b>${esc(e.post.titulo)}</b><span class="leg sub"><i class="bola" style="--c:${esc(e.p.cor)}"></i>${esc(e.p.nome)}</span>
    <div class="redes">${e.redes.map(r => { const s = situacao(r.status, dia, hoje);
      return `<span class="rd" style="--s:${COR[s]}">${glifo(r.rede, 14)}${s === "publicado" ? (r.views == null ? "publicado" : P.fmtCurto(r.views)) : NOME[s]}</span>`; }).join("")}</div></div></a>`;

  // curvas de Bézier com nome (movimento.js) viram variáveis de CSS
  for (const [k, m] of Object.entries(window.MOVIMENTO)) {
    document.documentElement.style.setProperty("--t-" + k, m.tempo + "ms");
    document.documentElement.style.setProperty("--c-" + k, `cubic-bezier(${m.curva.join(",")})`);
  }

  window.telaVideos = function (a) {
    const todos = a?.projetos || [], hoje = hojeDe(a), ref = P.iso(a.atualizado) || new Date();
    if (cal.canal && !todos.some(p => p.id === cal.canal)) cal.canal = "";
    const { dias, semData } = agendaDe(todos.filter(p => !cal.canal || p.id === cal.canal), ref, P.quando);
    if (cal.dia == null) cal.dia = hoje;
    if (cal.mes == null) cal.mes = +new Date(new Date(cal.dia).getFullYear(), new Date(cal.dia).getMonth(), 1);
    const m = new Date(cal.mes), ano = m.getFullYear(), mes = m.getMonth(), n = new Date(ano, mes + 1, 0).getDate();

    let total = 0, vazios = 0, celulas = "<span></span>".repeat(m.getDay());
    for (let d = 1; d <= n; d++) {
      const k = +new Date(ano, mes, d), l = dias.get(k) || [];
      total += l.length; if (!l.length && k <= hoje) vazios++;
      // em "Todos": uma bolinha por canal (senão um canal esconde os outros); num canal: uma por vídeo
      const grupos = cal.canal ? l.map(e => [e]) : [...new Set(l.map(e => e.p))].map(p => l.filter(e => e.p === p));
      const pontos = grupos.slice(0, 4).map(g => `<i class="bola${g.some(e => e.redes.some(r => r.status === "publicado")) ? "" : " oca"}" style="--c:${esc(g[0].p.cor)}"></i>`).join("") + (cal.canal && l.length > 4 ? `<em>+${l.length - 4}</em>` : "");
      celulas += `<button class="cd${k === cal.dia ? " sel" : ""}${k === hoje ? " hoje" : ""}" data-caldia="${k}" aria-label="${d}, ${l.length} vídeos"><b>${d}</b><span>${pontos}</span></button>`;
    }
    const nomeMes = m.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    const doDia = dias.get(cal.dia) || [], dd = new Date(cal.dia);
    let h = `<h1 class="topo largo">Vídeos</h1><div class="chips">
      ${[{ id: "", nome: "Todos" }, ...todos].map(p => `<button class="aperta${p.id === cal.canal ? " on" : ""}" data-canal="${p.id}"><span>${p.cor ? `<i class="bola" style="--c:${esc(p.cor)}"></i>` : ""}${esc(p.nome)}</span></button>`).join("")}</div>
      <div class="cabmes"><button class="aperta" data-mes="-1" aria-label="Mês anterior">‹</button><button class="largo" data-mes="0">${nomeMes[0].toUpperCase() + nomeMes.slice(1)}</button><button class="aperta" data-mes="1" aria-label="Próximo mês">›</button></div>
      <div class="cartao cal"><div class="sem">${["D", "S", "T", "Q", "Q", "S", "S"].map(x => `<span>${x}</span>`).join("")}</div>
      <div class="grademes${cal.lado ? (cal.lado > 0 ? " entra-d" : " entra-e") : ""}">${celulas}</div></div>
      <div class="resumo-mes pe sub">${total} ${total === 1 ? "postagem" : "postagens"} no mês · ${vazios} ${vazios === 1 ? "dia" : "dias"} sem vídeo até hoje</div>
      ${secao(cal.dia === hoje ? "Hoje" : dd.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }), doDia.length ? String(doDia.length) : "")}
      <div class="dia">${doDia.length ? doDia.map(e => linha(e, cal.dia, hoje)).join("") : `<div class="nada sub">Nenhum vídeo neste dia</div>`}</div>`;
    if (semData.length) h += `<button class="semdata cartao aperta" data-semdata="1"><span>Sem data (${semData.length})</span><span>${cal.semData ? "−" : "+"}</span></button>` +
      (cal.semData ? `<div class="dia">${semData.map(e => linha({ ...e, redes: Object.entries(e.post.redes).filter(([, r]) => r.status !== "falta").map(([rede, r]) => ({ rede, status: r.status, views: r.views })) }, hoje, hoje)).join("")}</div>` : "");
    cal.lado = 0;
    return h + `<div class="legenda"><span><i class="bola" style="--c:var(--texto)"></i>publicado</span><span><i class="bola oca" style="--c:var(--texto)"></i>ainda não publicado</span></div>`;
  };

  // captura: trata os toques do calendário antes do app
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-canal],[data-mes],[data-caldia],[data-semdata]");
    if (!t) return;
    const d = t.dataset;
    if (d.canal != null) cal.canal = d.canal;
    else if (d.caldia) cal.dia = +d.caldia;
    else if (d.semdata) cal.semData = !cal.semData;
    else if (+d.mes === 0) { cal.dia = hojeDe(est.a); cal.mes = null; }
    else { const m = new Date(cal.mes); cal.mes = +new Date(m.getFullYear(), m.getMonth() + +d.mes, 1); cal.dia = cal.mes; cal.lado = +d.mes; }
    const y = scrollY; desenhar(); scrollTo(0, y);
  });
}
