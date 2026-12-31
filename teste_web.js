// Teste da lógica do Pulso web: node web/teste_web.js (mesmos casos do PulsoCoreTests).
const assert = require("assert");
const P = require("./logica.js");
const ref = new Date(2026, 11, 13, 12);

assert.deepStrictEqual(P.quando("13/12 20h", ref), new Date(2026, 11, 13, 20));
assert.deepStrictEqual(P.quando("postar 11/12 21h10", ref), new Date(2026, 11, 11, 21, 10));
assert.deepStrictEqual(P.quando("01/12", ref), new Date(2026, 11, 1));
assert.deepStrictEqual(P.quando("02/01 9h", ref), new Date(2027, 0, 2, 9), "virada de ano");
assert.strictEqual(P.quando("sem data", ref), null);

const post = { numero: "01", titulo: "A", yt: "abc", capa: null, redes: {
  fb: { status: "publicado", quando: "12/12", views: 100 }, tt: { status: "agendado", quando: "14/12 20h", views: 50 },
  yt: { status: "publicado", quando: "13/12 12h", views: null } } };
const a = { versao: 1, atualizado: ref.toISOString(), projetos: [{ id: "x", nome: "X", redes: [{ rede: "fb", seguidores: 10, antes: 4 }], posts: [post], metas: [{ atual: 3, meta: 4 }] }] };

assert.strictEqual(P.viewsPost(post), 100, "só publicado soma");
assert.strictEqual(P.totalViews(a), 100);
assert.strictEqual(P.capa(post), "https://i.ytimg.com/vi/abc/oar2.jpg");
assert.strictEqual(P.capa({ ...post, capa: "https://c/x.jpg" }), "https://c/x.jpg");
assert.strictEqual(P.ganho(a.projetos[0].redes[0]), 6);
assert.strictEqual(P.progresso(a.projetos[0].metas[0]), 0.75);
assert.strictEqual(P.progresso({ atual: 10, meta: 10, views: 1, metaViews: 4 }), 0.25);
const kw = P.metasDe({ nome: "X", redes: [{ rede: "kw", conta: "c", seguidores: 5 }], posts: [], metas: [] }, ref);
assert.strictEqual(kw[0].meta, 500); assert.strictEqual(kw[0].views, null); assert.strictEqual(P.progresso(kw[0]), 0.01);
assert.strictEqual(P.proximos(a, ref).length, 1);
const dias = P.viewsPorDia(a, ref);
assert.strictEqual(dias.length, 9);
assert.strictEqual(dias[7].views, 100, "12/12 é o penúltimo dia");
assert.strictEqual(P.viewsDoDia(a, ref, +dias[7].dia).reduce((s, x) => s + x.views, 0), dias[7].views, "página do dia bate com a barra");
assert.strictEqual(P.viewsDoDia(a, ref, +dias[0].dia).length, 0);
assert.strictEqual(P.fmtCurto(1651), "1,7 mil");
assert.strictEqual(P.antigo(a, new Date(+ref + 25 * 3600e3)), true);
console.log("ok: teste_web");
