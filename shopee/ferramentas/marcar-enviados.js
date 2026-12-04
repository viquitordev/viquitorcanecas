#!/usr/bin/env node
// Marca no colecao.json as artes cuja planilha já foi enviada à Shopee (viraram rascunho ou anúncio).
// O gerar-planilha.js se recusa a incluir artes marcadas, para não criar anúncios duplicados.
//
// Uso:
//   node shopee/ferramentas/marcar-enviados.js --colecao pascoa-2027 --numeros 1-2 [--data 2027-03-01]
//   node shopee/ferramentas/marcar-enviados.js --colecao pascoa-2027 --numeros 1-2 --desfazer
//     (--desfazer só se o envio falhou ou os rascunhos foram apagados na Shopee)
"use strict";
const c = require("./lib/comum");

function main() {
  const args = c.lerArgumentos();
  if (!args.numeros) c.sair("ERRO: informe --numeros (ex.: 1-2 ou 3-40).");
  const colecao = c.lerJson(c.arquivoColecao(args.colecao));
  const numeros = c.lerIntervalo(args.numeros);
  const hoje = new Date();
  const data = args.data || `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) c.sair("ERRO: --data no formato AAAA-MM-DD.");
  const achados = [];
  for (const arte of colecao.artes || []) {
    if (!numeros.has(arte.n)) continue;
    if (args.desfazer) delete arte.enviado_shopee;
    else arte.enviado_shopee = arte.enviado_shopee || data;
    achados.push(arte.n);
  }
  const faltam = [...numeros].filter(n => !achados.includes(n));
  if (faltam.length) c.sair(`ERRO: não há artes ${c.resumirNumeros(faltam)} na coleção. Nada foi gravado.`);
  c.gravarColecao(c.arquivoColecao(args.colecao), colecao);
  console.log(`${achados.length} arte(s) ${args.desfazer ? "desmarcadas" : `marcadas como enviadas em ${data}`}: ${c.resumirNumeros(achados)}.`);
}

if (require.main === module) {
  try { main(); } catch (e) { c.sair("ERRO: " + e.message); }
}
