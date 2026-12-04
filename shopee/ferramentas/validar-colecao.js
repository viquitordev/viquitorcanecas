#!/usr/bin/env node
// Confere uma coleção antes de gerar planilha ou script: dados do colecao.json, textos e fotos.
//
// Uso:
//   node shopee/ferramentas/validar-colecao.js --colecao natal-2026
//   node shopee/ferramentas/validar-colecao.js --colecao natal-2026 --numeros 137-150   (só essas artes)
//   node shopee/ferramentas/validar-colecao.js --colecao natal-2026 --urls             (exige URL no urls/index.csv)
//
// Sai com código 1 se houver ERRO. AVISO não impede, mas deve ser lido.
"use strict";
const fs = require("fs");
const path = require("path");
const c = require("./lib/comum");

function validarColecao(id, opcoes = {}) {
  const erros = [];
  const avisos = [];
  const erro = (m) => erros.push(m);
  const aviso = (m) => avisos.push(m);

  const { colecao, padrao, artes: todas } = c.carregarColecao(id);
  const filtro = opcoes.numeros ? c.lerIntervalo(opcoes.numeros) : null;
  const artes = filtro ? todas.filter(a => filtro.has(a.n)) : todas;
  if (filtro && !artes.length) erro(`Nenhuma arte com os números ${opcoes.numeros}.`);

  // ---- cabeçalho da coleção ----
  if (colecao.id !== id) erro(`"id" do colecao.json (${colecao.id}) difere da pasta (${id}).`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) erro(`O id "${id}" deve ter só letras minúsculas, números e hífen (ex.: pascoa-2027).`);
  if (!c.PREFIXO_VALIDO.test(colecao.prefixo_sku || "")) erro(`prefixo_sku "${colecao.prefixo_sku}" inválido: use 2 a 5 letras maiúsculas e até 4 números (ex.: NAT26, PAS27, DIAM27).`);
  if (!colecao.pasta_fotos || !colecao.pasta_fotos.startsWith("catalogo/")) erro(`pasta_fotos deve ficar dentro de catalogo/ (ex.: catalogo/${id}).`);
  else if (!fs.existsSync(path.join(c.RAIZ, colecao.pasta_fotos))) erro(`A pasta ${colecao.pasta_fotos} não existe.`);
  for (const chave of ["tipo_titulo", "catalogo"]) if (!colecao.textos?.[chave]) erro(`Falta textos.${chave} no colecao.json.`);

  // Prefixo e títulos únicos entre todas as coleções da loja.
  const titulosDeOutras = new Map();
  for (const outra of c.listarColecoes().filter(o => o !== id)) {
    let dados;
    try { dados = c.carregarColecao(outra); } catch (e) { aviso(`Não consegui ler a coleção ${outra}: ${e.message}`); continue; }
    if (dados.colecao.prefixo_sku === colecao.prefixo_sku) erro(`O prefixo ${colecao.prefixo_sku} já é usado pela coleção ${outra}. Cada coleção tem o seu prefixo (o SKU não pode se repetir na loja).`);
    for (const a of dados.artes) titulosDeOutras.set(a.titulo.toLowerCase(), `${a.sku} (${outra})`);
  }

  // ---- contextos ----
  const idsContexto = new Set();
  for (const ctx of colecao.contextos || []) {
    if (!ctx.id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(ctx.id)) erro(`Contexto com id inválido: "${ctx.id}".`);
    if (idsContexto.has(ctx.id)) erro(`Contexto repetido: ${ctx.id}.`);
    idsContexto.add(ctx.id);
    if (!ctx.nome) erro(`Contexto ${ctx.id} sem "nome".`);
    if (!ctx.texto) aviso(`Contexto ${ctx.id} sem "texto" (parágrafo de abertura da descrição).`);
  }

  // ---- artes ----
  const daLista = new Set((padrao.atributos?.estampas_que_ja_existem_na_shopee || []).map(e => e.toLowerCase()));
  const numeros = new Set();
  const titulos = new Map();
  for (const a of todas) {
    if (!Number.isInteger(a.n) || a.n < 1) erro(`Arte com número inválido: ${JSON.stringify(a.n)}.`);
    if (numeros.has(a.n)) erro(`Número de arte repetido: ${a.n}.`);
    numeros.add(a.n);
  }
  const maior = Math.max(0, ...numeros);
  const buracos = [];
  for (let n = 1; n <= maior; n++) if (!numeros.has(n)) buracos.push(n);
  if (buracos.length) aviso(`Números sem arte (buracos na numeração): ${c.resumirNumeros(buracos)}. Não reaproveite números de artes que já foram para a Shopee.`);

  for (const a of artes) {
    const onde = a.sku;
    if (!a.nome || a.nome.trim() !== a.nome || /\s{2,}/.test(a.nome)) erro(`${onde}: nome vazio ou com espaços sobrando.`);
    if (a.revisar) erro(`${onde}: nome provisório ("revisar": true). Escreva o nome da arte e apague "revisar".`);
    if (/[|<>{}\[\]]/.test(a.nome || "")) erro(`${onde}: o nome tem caracteres não permitidos (| < > { } [ ]).`);
    if (!idsContexto.has(a.contexto)) erro(`${onde}: contexto "${a.contexto}" não existe em "contextos".`);
    if (a.erroTexto) erro(`${onde}: ${a.erroTexto}`);

    // título
    const t = a.titulo;
    if (t.length < c.LIMITES.tituloMin || t.length > c.LIMITES.tituloMax) erro(`${onde}: título com ${t.length} caracteres (Shopee aceita ${c.LIMITES.tituloMin} a ${c.LIMITES.tituloMax}): "${t}".`);
    const chave = t.toLowerCase();
    if (titulos.has(chave)) erro(`${onde}: título igual ao de ${titulos.get(chave)}.`);
    if (titulosDeOutras.has(chave)) erro(`${onde}: título igual ao de ${titulosDeOutras.get(chave)}.`);
    titulos.set(chave, onde);

    // descrição
    const d = a.descricao;
    if (d.length < c.LIMITES.descricaoMin || d.length > c.LIMITES.descricaoMax) erro(`${onde}: descrição com ${d.length} caracteres (Shopee aceita ${c.LIMITES.descricaoMin} a ${c.LIMITES.descricaoMax}).`);

    // estampas (atributo Estampa no script)
    const est = a.estampas || [];
    if (!est.length) aviso(`${onde}: sem "estampas"; o script de atributos vai usar a estampa padrão da coleção (${(colecao.atributos?.estampa_padrao || []).join(", ") || "nenhuma"}).`);
    if (est.length > c.LIMITES.estampasPorArte) erro(`${onde}: ${est.length} estampas; o máximo combinado é ${c.LIMITES.estampasPorArte}.`);
    for (const e of est) {
      if (daLista.has(e.toLowerCase())) continue;  // já existe na lista da Shopee: não é criado
      if (e.length > c.LIMITES.estampaMax) erro(`${onde}: estampa "${e}" tem ${e.length} caracteres; a Shopee recusa nomes longos (máximo ${c.LIMITES.estampaMax}, ideal até ${c.LIMITES.estampaAviso}).`);
      else if (e.length > c.LIMITES.estampaAviso) aviso(`${onde}: estampa "${e}" tem ${e.length} caracteres; prefira até ${c.LIMITES.estampaAviso}.`);
    }
    if (new Set(est.map(e => e.toLowerCase())).size !== est.length) erro(`${onde}: estampa repetida.`);
  }

  // ---- fotos ----
  const pasta = path.join(c.RAIZ, colecao.pasta_fotos || "");
  const padraoNome = new RegExp(`^${colecao.prefixo_sku}-\\d{${colecao.digitos || 3}}-(${padrao.fotos.map(f => f.sufixo).join("|")})\\.(png|jpg)$`);
  const esperados = new Set(todas.flatMap(a => a.fotos.map(f => f.arquivo)));
  if (fs.existsSync(pasta)) {
    for (const nome of fs.readdirSync(pasta)) {
      if (/^(README|\.)/i.test(nome)) continue;
      if (!padraoNome.test(nome)) erro(`${colecao.pasta_fotos}/${nome}: nome fora do padrão ${colecao.prefixo_sku}-NNN-1-capa.png / -2-exibicao.png.`);
      else if (!esperados.has(nome)) aviso(`${colecao.pasta_fotos}/${nome}: foto sem arte no colecao.json (sobrando).`);
    }
  }
  const urls = c.lerIndiceUrls();
  const semUrl = [];
  for (const a of artes) for (const f of a.fotos) {
    const nomeRel = `${colecao.pasta_fotos}/${f.arquivo}`;
    if (!f.existe) { erro(`${a.sku}: falta a foto ${nomeRel} (${f.o_que_e})`); continue; }
    if (!c.NOME_ARQUIVO_SEGURO.test(f.arquivo)) erro(`${nomeRel}: nome com caracteres não seguros para URL.`);
    const tamanho = fs.statSync(f.caminho).size;
    if (tamanho > c.LIMITES.imagemMaxBytes) erro(`${nomeRel}: ${(tamanho / 1048576).toFixed(2)} MB; a Shopee aceita até 2 MB.`);
    const buf = Buffer.alloc(Math.min(tamanho, 65536));
    const fd = fs.openSync(f.caminho, "r"); fs.readSync(fd, buf, 0, buf.length, 0); fs.closeSync(fd);
    const dim = c.dimensoesImagem(buf);
    if (!dim) erro(`${nomeRel}: não é PNG nem JPG de verdade.`);
    else {
      if (`.${dim.formato}` !== path.extname(f.arquivo).toLowerCase()) erro(`${nomeRel}: o conteúdo é ${dim.formato.toUpperCase()}, mas a extensão diz outra coisa.`);
      if (dim.largura && (dim.largura < c.LIMITES.imagemMinLado || dim.altura < c.LIMITES.imagemMinLado)) erro(`${nomeRel}: ${dim.largura}x${dim.altura}; use pelo menos ${c.LIMITES.imagemMinLado}x${c.LIMITES.imagemMinLado} (o padrão é 1080x1080).`);
      else if (dim.largura && dim.largura !== dim.altura) aviso(`${nomeRel}: ${dim.largura}x${dim.altura} não é quadrada; o padrão é 1080x1080.`);
    }
    if (!urls.has(nomeRel)) semUrl.push(nomeRel);
  }
  if (semUrl.length) {
    const msg = `${semUrl.length} foto(s) ainda sem URL no urls/index.csv (ex.: ${semUrl[0]}). Faça o push e espere o GitHub Actions atualizar o índice (depois, git pull).`;
    opcoes.urls ? erro(msg) : aviso(msg);
  }

  // Mesma imagem em dois anúncios: a Shopee recusa. Confere no catálogo inteiro.
  const porHash = new Map();
  const nossas = new Set(artes.flatMap(a => a.fotos.filter(f => f.existe).map(f => f.caminho)));
  for (const arq of c.imagensDoCatalogo()) {
    const h = c.hashArquivo(arq);
    if (!porHash.has(h)) porHash.set(h, []);
    porHash.get(h).push(arq);
  }
  for (const lista of porHash.values()) {
    if (lista.length > 1 && lista.some(a => nossas.has(a))) erro(`Imagem repetida (a Shopee não aceita a mesma foto em dois anúncios): ${lista.map(c.rel).join(" = ")}`);
  }

  return { erros, avisos, colecao, artes, todas };
}

if (require.main === module) {
  try {
    const args = c.lerArgumentos();
    const r = validarColecao(args.colecao, { numeros: args.numeros, urls: !!args.urls });
    const enviados = r.artes.filter(a => a.enviado_shopee).length;
    console.log(`Coleção ${r.colecao.id} (${r.colecao.prefixo_sku}): ${r.artes.length} arte(s) conferida(s) de ${r.todas.length}; ${enviados} já enviada(s) para a Shopee.`);
    for (const a of r.avisos) console.log("AVISO: " + a);
    for (const e of r.erros) console.log("ERRO:  " + e);
    console.log(r.erros.length ? `\n${r.erros.length} erro(s). Corrija antes de seguir.` : "\nSem erros.");
    process.exit(r.erros.length ? 1 : 0);
  } catch (e) { c.sair("ERRO: " + e.message); }
}

module.exports = { validarColecao };
