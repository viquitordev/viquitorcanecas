#!/usr/bin/env node
// Numera e renomeia as fotos novas de uma coleção no padrão PREFIXO-NNN-1-capa.png / -2-exibicao.png,
// copiando de uma pasta de entrada para catalogo/<coleção>/ e acrescentando as artes no colecao.json.
//
// Uso:
//   node shopee/ferramentas/nomear-artes.js --colecao pascoa-2027 --entrada entrada/pascoa-2027            (só mostra o plano)
//   node shopee/ferramentas/nomear-artes.js --colecao pascoa-2027 --entrada entrada/pascoa-2027 --aplicar  (copia e grava)
// Opções: --inicio N  (primeiro número; padrão: maior número da coleção + 1)
//
// Pasta de entrada: uma subpasta por CONTEXTO da arte (o tema que define a ordem e o texto da descrição).
// O número na frente da pasta só ordena (01-, 02-...). Dentro de cada contexto, cada arte tem duas fotos:
//   entrada/pascoa-2027/01-coelhos/coelho-de-oculos-capa.png       ou   entrada/pascoa-2027/01-coelhos/Coelho de Óculos/capa.png
//   entrada/pascoa-2027/01-coelhos/coelho-de-oculos-exibicao.png        entrada/pascoa-2027/01-coelhos/Coelho de Óculos/exibicao.png
// "capa" = caneca com a arte (mockup); "exibicao" (ou "exib", "arte") = a arte em exibição.
// As artes de cada contexto são numeradas na ordem alfabética (ponha 01-, 02-... no nome para mandar na ordem).
//
// Regras: só COPIA (o original fica na entrada), nunca sobrescreve uma foto do catálogo, nunca renumera
// artes que já existem, e pula fotos idênticas a uma que já está no catálogo (rodar de novo é seguro).
"use strict";
const fs = require("fs");
const path = require("path");
const c = require("./lib/comum");

const EXT_OK = /\.(png|jpe?g)$/i;
const ordemNatural = (a, b) => a.localeCompare(b, "pt-BR", { numeric: true, sensitivity: "base" });
const tirarNumeroDeOrdem = t => t.replace(/^\d+\s*[-_. ]\s*/, "");

// "capa" ou "exibicao" pelo fim do nome do arquivo; null se não der para saber.
function papelDaFoto(base) {
  const b = c.semAcento(base).toLowerCase();
  if (/(^|[-_. ])(1[-_ ]?)?(capa|mockup|cover)$/.test(b)) return "capa";
  if (/(^|[-_. ])(2[-_ ]?)?(exibicao|exib|arte|display)$/.test(b)) return "exibicao";
  return null;
}
const tirarPapel = base => base.replace(/[-_. ]*(1[-_ ]?)?(capa|mockup|cover)$/i, "")
  .replace(/[-_. ]*(2[-_ ]?)?(exibi[cç][aã]o|exib|arte|display)$/i, "");
const nomeProvisorio = chave => {
  const t = tirarNumeroDeOrdem(chave).replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  return t.charAt(0).toLocaleUpperCase("pt-BR") + t.slice(1);
};

function lerEntrada(pastaEntrada) {
  const erros = [];
  const contextos = [];
  for (const nomePasta of fs.readdirSync(pastaEntrada).sort(ordemNatural)) {
    const caminho = path.join(pastaEntrada, nomePasta);
    if (!fs.statSync(caminho).isDirectory()) {
      if (EXT_OK.test(nomePasta)) erros.push(`${nomePasta}: foto solta na raiz da entrada. Ponha dentro da pasta do contexto (ex.: 01-coelhos/).`);
      continue;
    }
    const artes = new Map();  // chave -> { capa, exibicao }
    const guardar = (chave, papel, arquivo) => {
      if (!artes.has(chave)) artes.set(chave, {});
      const a = artes.get(chave);
      if (a[papel]) erros.push(`${nomePasta}/${chave}: duas fotos de ${papel} (${path.basename(a[papel])} e ${path.basename(arquivo)}).`);
      a[papel] = arquivo;
    };
    for (const nome of fs.readdirSync(caminho).sort(ordemNatural)) {
      const item = path.join(caminho, nome);
      if (fs.statSync(item).isDirectory()) {
        // uma subpasta por arte
        const fotos = fs.readdirSync(item).filter(f => EXT_OK.test(f));
        for (const f of fotos) {
          const papel = papelDaFoto(path.parse(f).name);
          if (papel) guardar(nome, papel, path.join(item, f));
          else erros.push(`${nomePasta}/${nome}/${f}: não sei se é capa ou exibição. Termine o nome com "capa" ou "exibicao".`);
        }
        if (!fotos.length) erros.push(`${nomePasta}/${nome}/: pasta sem fotos PNG/JPG.`);
        continue;
      }
      if (!EXT_OK.test(nome)) {
        if (!/^(\.|thumbs\.db|desktop\.ini)/i.test(nome)) erros.push(`${nomePasta}/${nome}: formato não aceito (use PNG ou JPG).`);
        continue;
      }
      const base = path.parse(nome).name;
      const papel = papelDaFoto(base);
      if (!papel) { erros.push(`${nomePasta}/${nome}: não sei se é capa ou exibição. Termine o nome com "-capa" ou "-exibicao".`); continue; }
      guardar(tirarPapel(base) || base, papel, item);
    }
    const lista = [...artes.entries()].sort((a, b) => ordemNatural(a[0], b[0])).map(([chave, f]) => ({ chave, ...f }));
    for (const a of lista) {
      if (!a.capa) erros.push(`${nomePasta}/${a.chave}: falta a foto de capa.`);
      if (!a.exibicao) erros.push(`${nomePasta}/${a.chave}: falta a foto de exibição.`);
    }
    contextos.push({ pasta: nomePasta, id: c.slug(tirarNumeroDeOrdem(nomePasta)), nome: nomeProvisorio(nomePasta), artes: lista });
  }
  return { contextos, erros };
}

function main() {
  const args = c.lerArgumentos();
  const { colecao, padrao } = c.carregarColecao(args.colecao);
  if (!args.entrada) c.sair("ERRO: informe a pasta das fotos novas: --entrada entrada/<coleção>");
  const pastaEntrada = path.resolve(c.RAIZ, args.entrada);
  if (!fs.existsSync(pastaEntrada)) c.sair(`ERRO: a pasta ${pastaEntrada} não existe.`);
  const pastaFotos = path.join(c.RAIZ, colecao.pasta_fotos);

  const { contextos, erros } = lerEntrada(pastaEntrada);
  const sufixo = Object.fromEntries(padrao.fotos.map((f, i) => [i === 0 ? "capa" : "exibicao", f.sufixo]));

  // Fotos que já estão no catálogo (mesmo conteúdo): pula, para poder rodar de novo sem duplicar.
  const noCatalogo = new Map(c.imagensDoCatalogo().map(a => [c.hashArquivo(a), c.rel(a)]));
  let proximo = args.inicio ? Number(args.inicio) : Math.max(0, ...(colecao.artes || []).map(a => a.n)) + 1;
  const usados = new Set((colecao.artes || []).map(a => a.n));
  const ordemContexto = new Map((colecao.contextos || []).map((ctx, i) => [ctx.id, i]));
  const ordenados = [...contextos].sort((a, b) =>
    (ordemContexto.get(a.id) ?? 1e6) - (ordemContexto.get(b.id) ?? 1e6) || ordemNatural(a.pasta, b.pasta));

  const plano = [];
  const pulados = [];
  const contextosNovos = [];
  const hashesDoPlano = new Map();
  for (const ctx of ordenados) {
    const existente = (colecao.contextos || []).find(x => x.id === ctx.id);
    if (!existente && ctx.artes.length) contextosNovos.push(ctx);
    for (const a of ctx.artes) {
      if (!a.capa || !a.exibicao) continue;
      const hCapa = c.hashArquivo(a.capa), hExib = c.hashArquivo(a.exibicao);
      // Já importada = as duas fotos são o par de um mesmo SKU no catálogo.
      const skuDoArquivo = r => r && r.replace(/-[^-/]+-[^-/]+\.[a-z]+$/i, "");
      if (noCatalogo.has(hCapa) && skuDoArquivo(noCatalogo.get(hCapa)) === skuDoArquivo(noCatalogo.get(hExib))) {
        pulados.push(`${ctx.pasta}/${a.chave}: já está no catálogo (${noCatalogo.get(hCapa)}).`);
        continue;
      }
      for (const [h, arq] of [[hCapa, a.capa], [hExib, a.exibicao]]) {
        if (noCatalogo.has(h)) erros.push(`${c.rel(arq)}: igual a ${noCatalogo.get(h)} (a Shopee não aceita a mesma foto em dois anúncios).`);
        if (hashesDoPlano.has(h)) erros.push(`${c.rel(arq)}: igual a ${c.rel(hashesDoPlano.get(h))}.`);
        hashesDoPlano.set(h, arq);
      }
      for (const arq of [a.capa, a.exibicao]) {
        const tam = fs.statSync(arq).size;
        if (tam > c.LIMITES.imagemMaxBytes) erros.push(`${c.rel(arq)}: ${(tam / 1048576).toFixed(2)} MB; a Shopee aceita até 2 MB. Comprima antes.`);
      }
      while (usados.has(proximo)) proximo++;
      const n = proximo++;
      usados.add(n);
      const sku = c.skuDaArte(colecao, n);
      const ext = arq => (/\.png$/i.test(arq) ? ".png" : ".jpg");
      plano.push({
        n, sku, contexto: ctx.id, chave: a.chave, nome: nomeProvisorio(a.chave),
        estampas: existente?.estampas || [],
        copias: [
          { de: a.capa, para: path.join(pastaFotos, `${sku}-${sufixo.capa}${ext(a.capa)}`) },
          { de: a.exibicao, para: path.join(pastaFotos, `${sku}-${sufixo.exibicao}${ext(a.exibicao)}`) },
        ],
      });
    }
  }
  for (const p of plano) for (const cp of p.copias) if (fs.existsSync(cp.para)) erros.push(`${c.rel(cp.para)} já existe. Nunca sobrescreva uma foto do catálogo (a URL de um anúncio pode apontar para ela).`);

  console.log(`Coleção ${colecao.id} (${colecao.prefixo_sku}) — entrada: ${c.rel(pastaEntrada)}\n`);
  for (const p of pulados) console.log("PULADA: " + p);
  for (const ctx of contextosNovos) console.log(`CONTEXTO NOVO: "${ctx.id}" (pasta ${ctx.pasta}) entra no colecao.json; escreva o "nome" e o "texto" dele.`);
  if (plano.length) {
    console.log("\nPlano:");
    for (const p of plano) console.log(`  ${p.sku}  [${p.contexto}]  ${p.nome}\n      ${c.rel(p.copias[0].de)} -> ${path.basename(p.copias[0].para)}\n      ${c.rel(p.copias[1].de)} -> ${path.basename(p.copias[1].para)}`);
  } else console.log("\nNenhuma arte nova para numerar.");
  for (const e of erros) console.log("ERRO:  " + e);
  if (erros.length) c.sair(`\n${erros.length} erro(s): nada foi copiado.`);
  if (!plano.length) return;
  if (!args.aplicar) { console.log(`\n${plano.length} arte(s). Nada foi copiado ainda: confira e rode de novo com --aplicar.`); return; }

  fs.mkdirSync(pastaFotos, { recursive: true });
  for (const p of plano) for (const cp of p.copias) fs.copyFileSync(cp.de, cp.para, fs.constants.COPYFILE_EXCL);
  colecao.contextos = colecao.contextos || [];
  for (const ctx of contextosNovos) colecao.contextos.push({ id: ctx.id, nome: ctx.nome, texto: "" });
  colecao.artes = colecao.artes || [];
  for (const p of plano) {
    colecao.artes.push({ n: p.n, nome: p.nome, contexto: p.contexto, estampas: p.estampas, revisar: true,
      origem: path.relative(pastaEntrada, p.copias[0].de).split(path.sep).join("/") });
  }
  colecao.artes.sort((a, b) => a.n - b.n);
  c.gravarColecao(colecao.arquivo, colecao);
  console.log(`\nCopiadas ${plano.length * 2} fotos para ${colecao.pasta_fotos}/ e ${plano.length} arte(s) acrescentadas no colecao.json com "revisar": true.`);
  console.log("Agora: escreva o nome de cada arte (vira título e descrição), as estampas e o texto dos contextos novos; apague \"revisar\"; rode o validar-colecao.js.");
}

if (require.main === module) {
  try { main(); } catch (e) { c.sair("ERRO: " + e.message); }
}
module.exports = { lerEntrada, papelDaFoto };
