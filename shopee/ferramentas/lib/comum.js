// Funções comuns às ferramentas do cadastro na Shopee: caminhos, coleção, padrão, textos e imagens.
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const RAIZ = path.resolve(__dirname, "..", "..", "..");          // raiz do repositório
const PASTA_SHOPEE = path.join(RAIZ, "shopee");
const PASTA_COLECOES = path.join(PASTA_SHOPEE, "colecoes");
const PASTA_PADROES = path.join(PASTA_SHOPEE, "padroes");
const PASTA_SAIDA = path.join(PASTA_SHOPEE, "saida");            // fora do git (.gitignore)

// Regras fixas. Ver .claude/skills/cadastro-shopee/references/regras-e-limites.md.
const LIMITES = {
  tituloMin: 2, tituloMax: 120,
  descricaoMin: 10, descricaoMax: 5000,
  imagemMaxBytes: 2 * 1024 * 1024,
  imagemMinLado: 500,
  estampaAviso: 20,      // acima disso a Shopee pode recusar no "Adicionar item"
  estampaMax: 28,        // 28 caracteres funcionou; 37 deu erro
  estampasPorArte: 3,
};
const PREFIXO_VALIDO = /^[A-Z]{2,5}[0-9]{0,4}$/;
const NOME_ARQUIVO_SEGURO = /^[A-Za-z0-9._-]+$/;

// ---------- argumentos de linha de comando ----------
// --chave valor, --chave=valor e --sinal (true). O resto vai em _.
function lerArgumentos(argv = process.argv.slice(2)) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) { args._.push(a); continue; }
    const [chave, valor] = a.slice(2).split(/=(.*)/s);
    if (valor !== undefined) args[chave] = valor;
    else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith("--")) args[chave] = argv[++i];
    else args[chave] = true;
  }
  return args;
}

// "1-2,5,10-12" -> Set {1,2,5,10,11,12}
function lerIntervalo(texto) {
  const numeros = new Set();
  for (const parte of String(texto).split(",").map(s => s.trim()).filter(Boolean)) {
    const m = parte.match(/^(\d+)\s*-\s*(\d+)$/);
    if (m) { for (let n = +m[1]; n <= +m[2]; n++) numeros.add(n); }
    else if (/^\d+$/.test(parte)) numeros.add(+parte);
    else throw new Error(`Intervalo inválido: "${parte}". Use, por exemplo, 1-2,5,10-12.`);
  }
  return numeros;
}

// [1,2,3,5] -> "1-3, 5"
function resumirNumeros(lista) {
  const ns = [...new Set(lista)].sort((a, b) => a - b);
  const partes = [];
  for (let i = 0; i < ns.length; i++) {
    let j = i;
    while (j + 1 < ns.length && ns[j + 1] === ns[j] + 1) j++;
    partes.push(i === j ? `${ns[i]}` : `${ns[i]}-${ns[j]}`);
    i = j;
  }
  return partes.join(", ");
}

// ---------- textos ----------
const semAcento = t => String(t).normalize("NFD").replace(/[̀-ͯ]/g, "");
const slug = t => semAcento(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const primeiraMinuscula = t => t ? t[0].toLocaleLowerCase("pt-BR") + t.slice(1) : t;

// Troca {{chave}} pelos valores. {{CHAVE}} (em maiúsculas) devolve o valor em maiúsculas.
function preencherModelo(modelo, valores) {
  return modelo.replace(/\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g, (inteiro, chave) => {
    if (chave in valores) return String(valores[chave]);
    const minuscula = chave.toLowerCase();
    if (chave === chave.toUpperCase() && minuscula in valores) return String(valores[minuscula]).toLocaleUpperCase("pt-BR");
    throw new Error(`O modelo usa {{${chave}}}, mas esse valor não foi definido no padrão nem na coleção.`);
  });
}

// ---------- JSON ----------
function lerJson(arquivo) {
  try { return JSON.parse(fs.readFileSync(arquivo, "utf8").replace(/^﻿/, "")); }
  catch (e) { throw new Error(`Não consegui ler ${path.relative(RAIZ, arquivo)}: ${e.message}`); }
}
function gravarJson(arquivo, dados) {
  fs.writeFileSync(arquivo, JSON.stringify(dados, null, 2) + "\n", "utf8");
}
// Grava o colecao.json legível: cada arte numa linha só, o resto com recuo normal.
function gravarColecao(arquivo, colecao) {
  const { arquivo: _ignorado, artes = [], ...resto } = colecao;
  const valor = v => Array.isArray(v) ? "[" + v.map(valor).join(", ") + "]"
    : v && typeof v === "object" ? "{" + Object.entries(v).map(([k, x]) => JSON.stringify(k) + ": " + valor(x)).join(", ") + "}"
    : JSON.stringify(v);
  const linhaArte = a => "    " + valor(a);
  const corpo = JSON.stringify({ ...resto, artes: "__ARTES__" }, null, 2)
    .replace(/\[\s+("[^"\n]*"(?:,\s+"[^"\n]*")*)\s+\]/g, (m, itens) => `[${itens.split(/,\s+/).join(", ")}]`);
  const artesTxt = artes.length ? "[\n" + artes.map(linhaArte).join(",\n") + "\n  ]" : "[]";
  fs.writeFileSync(arquivo, corpo.replace('"__ARTES__"', artesTxt) + "\n", "utf8");
}

// ---------- coleção e padrão ----------
const arquivoColecao = id => path.join(PASTA_COLECOES, id, "colecao.json");

function listarColecoes() {
  if (!fs.existsSync(PASTA_COLECOES)) return [];
  return fs.readdirSync(PASTA_COLECOES).filter(id => fs.existsSync(arquivoColecao(id))).sort();
}

function carregarPadrao(id) {
  const pasta = path.join(PASTA_PADROES, id);
  const arquivo = path.join(pasta, "padrao.json");
  if (!fs.existsSync(arquivo)) throw new Error(`Padrão de produto "${id}" não existe (esperado em ${path.relative(RAIZ, arquivo)}).`);
  const padrao = lerJson(arquivo);
  padrao.pasta = pasta;
  padrao.modeloDescricao = fs.readFileSync(path.join(pasta, padrao.descricao_arquivo || "descricao.txt"), "utf8")
    .replace(/^﻿/, "").replace(/\r\n/g, "\n").replace(/\n+$/, "");
  return padrao;
}

const codigoDaArte = (colecao, n) => String(n).padStart(colecao.digitos || 3, "0");
const skuDaArte = (colecao, n) => `${colecao.prefixo_sku}-${codigoDaArte(colecao, n)}`;

// Nome do arquivo de cada foto da arte, procurando a extensão que existir (png, depois jpg).
function arquivosDaArte(colecao, padrao, n) {
  const pasta = path.join(RAIZ, colecao.pasta_fotos);
  return padrao.fotos.map(foto => {
    const base = `${skuDaArte(colecao, n)}-${foto.sufixo}`;
    const ext = [".png", ".jpg"].find(e => fs.existsSync(path.join(pasta, base + e))) || ".png";
    return { ...foto, arquivo: base + ext, caminho: path.join(pasta, base + ext), existe: fs.existsSync(path.join(pasta, base + ext)) };
  });
}

// Carrega a coleção com o padrão e calcula SKU, título, descrição e fotos de cada arte.
function carregarColecao(id) {
  if (!id) throw new Error("Informe a coleção: --colecao <id> (ex.: --colecao natal-2026). Coleções: " + (listarColecoes().join(", ") || "nenhuma"));
  const arquivo = arquivoColecao(id);
  if (!fs.existsSync(arquivo)) throw new Error(`Coleção "${id}" não existe. Crie com: node shopee/ferramentas/nova-colecao.js --id ${id} ...`);
  const colecao = lerJson(arquivo);
  colecao.arquivo = arquivo;
  const padrao = carregarPadrao(colecao.padrao);
  const contextos = new Map((colecao.contextos || []).map(c => [c.id, c]));
  const total = (colecao.artes || []).length;
  const artes = (colecao.artes || []).map(arte => {
    const contexto = contextos.get(arte.contexto) || {};
    const textos = {
      ...padrao.textos,
      ...colecao.textos,
      total_artes: total,
      numero: codigoDaArte(colecao, arte.n),
      sku: skuDaArte(colecao, arte.n),
      nome_arte: arte.nome,
      contexto: contexto.nome || arte.contexto,
      texto_arte: arte.texto || contexto.texto || "",
      ...(arte.textos || {}),
    };
    textos.catalogo_minusculo = primeiraMinuscula(textos.catalogo || "");
    textos.passo_2 = contexto.foto ? textos.passo_2_com_foto : textos.passo_2_sem_foto;
    let titulo = "", descricao = "", erroTexto = null;
    try {
      titulo = preencherModelo(padrao.titulo, textos);
      descricao = preencherModelo(padrao.modeloDescricao, textos);
    } catch (e) { erroTexto = e.message; }
    return {
      ...arte,
      codigo: textos.numero,
      sku: textos.sku,
      contextoInfo: contexto,
      estampas: arte.estampas || [],
      titulo, descricao, erroTexto,
      fotos: arquivosDaArte(colecao, padrao, arte.n),
    };
  });
  return { colecao, padrao, artes };
}

// ---------- índice de URLs (urls/index.csv, gerado pelo GitHub Actions depois do push) ----------
function lerIndiceUrls() {
  const arquivo = path.join(RAIZ, "urls", "index.csv");
  const mapa = new Map();
  if (!fs.existsSync(arquivo)) return mapa;
  const linhas = fs.readFileSync(arquivo, "utf8").replace(/^﻿/, "").split(/\r?\n/).filter(Boolean);
  const cab = linhas.shift().split(";");
  const iPasta = cab.indexOf("pasta"), iArq = cab.indexOf("arquivo"), iRaw = cab.indexOf("url_raw");
  for (const l of linhas) {
    const c = l.split(";");
    mapa.set(`${c[iPasta]}/${c[iArq]}`, c[iRaw]);
  }
  return mapa;
}

// ---------- imagens ----------
// Largura e altura de PNG ou JPEG lendo só o cabeçalho. null se não reconhecer.
function dimensoesImagem(buf) {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) {
    return { formato: "png", largura: buf.readUInt32BE(16), altura: buf.readUInt32BE(20) };
  }
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marcador = buf[i + 1];
      if (marcador === 0xd8 || marcador === 0x01 || (marcador >= 0xd0 && marcador <= 0xd7)) { i += 2; continue; }
      const tamanho = buf.readUInt16BE(i + 2);
      if (marcador >= 0xc0 && marcador <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marcador)) {
        return { formato: "jpg", altura: buf.readUInt16BE(i + 5), largura: buf.readUInt16BE(i + 7) };
      }
      i += 2 + tamanho;
    }
    return { formato: "jpg", largura: 0, altura: 0 };
  }
  return null;
}
const hashArquivo = arquivo => crypto.createHash("sha1").update(fs.readFileSync(arquivo)).digest("hex");

// Todas as imagens de catalogo/ (para achar a mesma imagem em dois anúncios).
function imagensDoCatalogo() {
  const lista = [];
  const visitar = pasta => {
    if (!fs.existsSync(pasta)) return;
    for (const nome of fs.readdirSync(pasta)) {
      const c = path.join(pasta, nome);
      if (fs.statSync(c).isDirectory()) visitar(c);
      else if (/\.(png|jpe?g)$/i.test(nome)) lista.push(c);
    }
  };
  visitar(path.join(RAIZ, "catalogo"));
  return lista;
}

const rel = c => path.relative(RAIZ, c).split(path.sep).join("/");
const sair = (msg, codigo = 1) => { console.error(msg); process.exit(codigo); };

module.exports = {
  RAIZ, PASTA_SHOPEE, PASTA_COLECOES, PASTA_PADROES, PASTA_SAIDA, LIMITES, PREFIXO_VALIDO, NOME_ARQUIVO_SEGURO,
  lerArgumentos, lerIntervalo, resumirNumeros, semAcento, slug, primeiraMinuscula, preencherModelo,
  lerJson, gravarJson, gravarColecao, arquivoColecao, listarColecoes, carregarPadrao, carregarColecao,
  codigoDaArte, skuDaArte, arquivosDaArte, lerIndiceUrls, dimensoesImagem, hashArquivo, imagensDoCatalogo, rel, sair,
};
