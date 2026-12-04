#!/usr/bin/env node
// Cria uma coleção nova: shopee/colecoes/<id>/colecao.json e a pasta catalogo/<id>/.
//
// Uso:
//   node shopee/ferramentas/nova-colecao.js --id pascoa-2027 --prefixo PAS27 --nome "Páscoa 2027" \
//     --tipo-titulo "Caneca de Páscoa" --catalogo "Catálogo de Páscoa 2027" \
//     [--emoji "🐰"] [--chamada "Caneca de Páscoa"] [--despedida "Boas compras e uma Feliz Páscoa!"] \
//     [--estampa-padrao "Páscoa"] [--padrao caneca-porcelana-320ml]
//
// Depois: ponha as fotos em entrada/<id>/<NN-contexto>/ e rode o nomear-artes.js.
"use strict";
const fs = require("fs");
const path = require("path");
const c = require("./lib/comum");

function main() {
  const a = c.lerArgumentos();
  const obrigatorios = ["id", "prefixo", "nome", "tipo-titulo", "catalogo"];
  const faltam = obrigatorios.filter(k => !a[k] || a[k] === true);
  if (faltam.length) c.sair(`ERRO: faltam ${faltam.map(k => "--" + k).join(", ")}. Veja o exemplo no topo deste arquivo.`);
  const id = String(a.id);
  const prefixo = String(a.prefixo).toUpperCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) c.sair("ERRO: --id só com letras minúsculas, números e hífen (ex.: pascoa-2027).");
  if (!c.PREFIXO_VALIDO.test(prefixo)) c.sair("ERRO: --prefixo com 2 a 5 letras maiúsculas e até 4 números (ex.: PAS27).");
  if (fs.existsSync(c.arquivoColecao(id))) c.sair(`ERRO: a coleção ${id} já existe.`);
  for (const outra of c.listarColecoes()) {
    if (c.lerJson(c.arquivoColecao(outra)).prefixo_sku === prefixo) c.sair(`ERRO: o prefixo ${prefixo} já é da coleção ${outra}.`);
  }
  const padrao = String(a.padrao || "caneca-porcelana-320ml");
  c.carregarPadrao(padrao);  // confere se existe

  const colecao = {
    id,
    nome: String(a.nome),
    padrao,
    prefixo_sku: prefixo,
    digitos: 3,
    pasta_fotos: `catalogo/${id}`,
    textos: {
      tipo_titulo: String(a["tipo-titulo"]),
      chamada: String(a.chamada || a["tipo-titulo"]),
      ...(a.emoji ? { emoji: String(a.emoji) } : {}),
      catalogo: String(a.catalogo),
      ...(a.despedida ? { despedida: String(a.despedida) } : {}),
    },
    atributos: { estampa_padrao: a["estampa-padrao"] ? [String(a["estampa-padrao"])] : [] },
    contextos: [],
    artes: [],
  };
  fs.mkdirSync(path.dirname(c.arquivoColecao(id)), { recursive: true });
  fs.mkdirSync(path.join(c.RAIZ, colecao.pasta_fotos), { recursive: true });
  fs.mkdirSync(path.join(c.RAIZ, "entrada", id), { recursive: true });
  c.gravarColecao(c.arquivoColecao(id), colecao);
  console.log(`Coleção criada: ${c.rel(c.arquivoColecao(id))}`);
  console.log(`Fotos finais: ${colecao.pasta_fotos}/   Fotos novas (fora do git): entrada/${id}/<NN-contexto>/`);
  console.log(`Próximo: node shopee/ferramentas/nomear-artes.js --colecao ${id} --entrada entrada/${id}`);
}

if (require.main === module) {
  try { main(); } catch (e) { c.sair("ERRO: " + e.message); }
}
