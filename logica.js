// Lógica do Pulso web (mesmas regras de PulsoCore/Modelo.swift e Telas.swift). Mudou lá, muda aqui.
// Sem DOM: roda no navegador e no node (teste_web.js).
(function (raiz) {
  const GIST = "https://gist.githubusercontent.com/lgmarca/66ead787e9d231de6df3c637492c23f7/raw/";
  const REDES = { fb: "Facebook", tt: "TikTok", yt: "YouTube", kw: "Kwai", ig: "Instagram" };
  const nomeRede = r => REDES[r] || r;

  const fmtN = v => v == null ? "–" : v.toLocaleString("pt-BR");
  const fmtCurto = v => v >= 1000 ? (Math.round(v / 100) / 10).toLocaleString("pt-BR") + " mil" : fmtN(v);

  // Número curto para caber em cima de cada barra: 950, 1,2k, 31k.
  const fmtEixo = v => v < 1000 ? String(v) : (v < 9950 ? Math.round(v / 100) / 10 : Math.round(v / 1000)).toLocaleString("pt-BR") + "k";

  const iso = s => { const d = s ? new Date(s) : null; return d && !isNaN(d) ? d : null; };

  // Lê "13/12 20h", "11/12 21h10", "postar 13/12 21h" ou "01/12" (sem hora = meia-noite).
  // Ano vem da referência; dezembro -> janeiro passa para o ano seguinte.
  // shortcut: usa o fuso do aparelho (os iPhones estão no Brasil); trocar se alguém usar fora.
  function quando(texto, ref) {
    const m = texto && /(\d{1,2})\/(\d{1,2})(?:\s+(\d{1,2})h(\d{2})?)?/.exec(texto);
    if (!m) return null;
    const mes = +m[2], refMes = ref.getMonth() + 1;
    let ano = ref.getFullYear();
    if (mes < refMes - 6) ano++; else if (mes > refMes + 6) ano--;
    return new Date(ano, mes - 1, +m[1], +(m[3] || 0), +(m[4] || 0));
  }

  const capa = p => p.capa || (p.yt ? `https://i.ytimg.com/vi/${p.yt}/oar2.jpg` : null);
  const tem = (p, s) => Object.values(p.redes || {}).some(r => r.status === s);
  const viewsPost = p => Object.values(p.redes || {}).reduce((a, r) => a + (r.status === "publicado" ? (r.views || 0) : 0), 0);
  const viewsProj = pr => pr.posts.reduce((a, p) => a + viewsPost(p), 0);
  const seguidoresProj = pr => pr.redes.reduce((a, r) => a + (r.seguidores || 0), 0);
  const semDados = pr => pr.redes.every(r => r.seguidores == null);
  const ganho = r => r.seguidores != null && r.antes != null ? r.seguidores - r.antes : null;
  // Meta com exigência de views só chega a 100% quando seguidores E views chegam.
  const razao = (a, m) => a != null && m > 0 ? Math.min(1, a / m) : 0;
  const progresso = m => Math.min(razao(m.atual, m.meta), m.metaViews ? razao(m.views, m.metaViews) : 1);

  // [views exigidas, janela em dias] por programa.
  const EXIGE_VIEWS = { "YPP com anúncios": [10e6, 90], "Fan funding e Shopping": [3e6, 90], "Creator Rewards": [1e5, 30] };

  // Exigências que o robô não mede: aparecem escritas, para a barra cheia não parecer "liberado".
  // Regras lidas nas páginas oficiais em 24/12/2026 (fan funding e TikTok Shop: não confirmadas na página oficial).
  const TAMBEM = {
    "YPP com anúncios": "em vez das views, valem 4.000 h de vídeo longo em 12 meses; 2 etapas, AdSense e sem avisos; regras mudam em 01/02/2027",
    "Fan funding e Shopping": "em vez das views, valem 3.000 h de vídeo (não confirmado na página oficial)",
    "Creator Rewards": "vídeos com mais de 1 minuto, 18 anos ou mais e conta pessoal em dia",
    "Estrelas": "os 500 seguidores por 30 dias seguidos, em país com Estrelas e aprovação",
    "Assinaturas": "(ou mais de 250 espectadores que voltam) e, em 60 dias, 50 mil interações ou 180 mil minutos vistos",
  };
  // Valor oficial que difere do que veio dos dados.
  const CORRIGE = { "Assinaturas": { meta: 10000, medida: "10 mil seguidores" } };

  // Views de UMA conta. A janela vale pela data de publicação do vídeo (a rede não dá as views por dia);
  // vídeo sem data entra na soma e a linha diz "total". views = null quando a rede não dá views.
  function viewsRede(pr, rede, dias, ref) {
    let soma = null, semData = false;
    for (const post of pr.posts) {
      const r = post.redes?.[rede];
      if (!r || r.status !== "publicado" || r.views == null) continue;
      const d = dias ? quando(r.quando, ref) : null;
      if (dias && !d) semData = true;
      if (d && ref - d > dias * 864e5) continue;
      soma = (soma || 0) + r.views;
    }
    return { views: soma, janela: dias && !semData ? dias : null };
  }

  // Metas do projeto com as views da própria conta. Kwai: nível Prata III (500 fãs, FAQ de nível de criador
  // dentro do app do Kwai, print do Lucas de 31/12/2026) libera o menu de monetização.
  function metasDe(pr, ref) {
    const lista = [...pr.metas];
    const kw = pr.redes.find(r => r.rede === "kw");
    if (kw && !lista.some(m => m.rede === "kw"))
      lista.push({ rede: "kw", conta: kw.conta, programa: "Nível Prata III", medida: "500 seguidores (fãs) para liberar o menu de monetização", atual: kw.seguidores, meta: 500 });
    return lista.map(m => {
      const [metaViews, dias] = EXIGE_VIEWS[m.programa] || [];
      const conta = m.conta || pr.redes.find(r => r.rede === m.rede)?.conta;
      return { ...m, ...CORRIGE[m.programa], tambem: TAMBEM[m.programa] || null, semVideo: !pr.posts.length, projeto: pr.nome, conta, metaViews: metaViews || null, ...viewsRede(pr, m.rede, dias, ref) };
    });
  }
  const totalViews = a => a.projetos.reduce((s, p) => s + viewsProj(p), 0);
  const antigo = (a, agora) => { const d = iso(a.atualizado); return !d || agora - d > 24 * 3600e3; };
  const inicioDia = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());

  function proximos(a, agora, limite = 6) {
    const ref = iso(a.atualizado) || agora, hoje = inicioDia(agora), lista = [];
    for (const p of a.projetos) for (const post of p.posts)
      for (const [rede, r] of Object.entries(post.redes || {})) {
        if (r.status !== "agendado") continue;
        const d = quando(r.quando, ref);
        if (d && d >= hoje) lista.push({ projeto: p.nome, titulo: post.titulo, rede, data: d });
      }
    return lista.sort((x, y) => x.data - y.data || x.rede.localeCompare(y.rede)).slice(0, limite);
  }

  // Cada vídeo publicado, no dia em que saiu (mesma base da barra e da página do dia, para as somas baterem).
  function publicados(a, agora) {
    const ref = iso(a.atualizado) || agora, lista = [];
    for (const projeto of a.projetos) for (const post of projeto.posts) for (const [rede, r] of Object.entries(post.redes || {})) {
      if (r.status !== "publicado" || r.views == null) continue;
      const d = quando(r.quando, ref);
      if (d) lista.push({ dia: +inicioDia(d), projeto, post, rede, views: r.views });
    }
    return lista;
  }
  const viewsDoDia = (a, agora, dia) => publicados(a, agora).filter(x => x.dia === dia).sort((x, y) => y.views - x.views);

  function viewsPorDia(a, agora, dias = 9) {
    const soma = new Map();
    for (const x of publicados(a, agora)) soma.set(x.dia, (soma.get(x.dia) || 0) + x.views);
    const hoje = inicioDia(iso(a.atualizado) || agora);
    return Array.from({ length: dias }, (_, i) => {
      const d = new Date(hoje); d.setDate(d.getDate() - (dias - 1 - i));
      return { dia: d, views: soma.get(+d) || 0 };
    });
  }

  function ultimosVideos(a, limite = 12) {
    const ref = iso(a.atualizado) || new Date();
    return a.projetos.flatMap(p => p.posts.filter(x => capa(x) && tem(x, "publicado"))
      .map(post => ({ projeto: p, post, data: quando(post.redes?.yt?.quando, ref) })))
      .sort((x, y) => (y.data || 0) - (x.data || 0)).slice(0, limite);
  }

  const mesmoDia = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const dd = d => String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0");
  function dataCurta(d, agora = new Date()) {
    if (!d) return "–";
    const ontem = new Date(agora); ontem.setDate(ontem.getDate() - 1);
    const h = d.getHours() + "h";
    return mesmoDia(d, agora) ? "hoje, " + h : mesmoDia(d, ontem) ? "ontem, " + h : dd(d) + ", " + h;
  }
  function diaRelativo(d, comHora = true, agora = new Date()) {
    const hora = comHora ? " " + d.getHours() + "h" + (d.getMinutes() ? String(d.getMinutes()).padStart(2, "0") : "") : "";
    const desl = n => { const x = new Date(agora); x.setDate(x.getDate() + n); return x; };
    if (mesmoDia(d, agora)) return "Hoje" + hora;
    if (mesmoDia(d, desl(1))) return "Amanhã" + hora;
    if (mesmoDia(d, desl(-1))) return "Ontem" + hora;
    return dd(d) + hora;
  }

  const api = { GIST, nomeRede, fmtN, fmtCurto, fmtEixo, iso, quando, capa, tem, viewsPost, viewsProj, seguidoresProj, semDados,
    ganho, progresso, viewsRede, metasDe, totalViews, antigo, proximos, viewsPorDia, viewsDoDia, ultimosVideos, dataCurta, diaRelativo };
  if (typeof module !== "undefined") module.exports = api; else raiz.P = api;
})(this);
