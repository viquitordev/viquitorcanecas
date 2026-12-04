#!/usr/bin/env node
// Gera a planilha de "Adicionar em massa" da Shopee (modelo básico) para uma coleção.
// Edita o XML do modelo direto, sem perder as validações e os estilos da Shopee.
//
// Uso:
//   node shopee/ferramentas/gerar-planilha.js --colecao pascoa-2027 --numeros 1-2      (teste com 2 anúncios)
//   node shopee/ferramentas/gerar-planilha.js --colecao pascoa-2027                    (todas as artes ainda não enviadas)
//   node shopee/ferramentas/gerar-planilha.js --colecao pascoa-2027 --numeros 3-40 --saida C:/caminho/arquivo.xlsx
// Opções:
//   --forcar      inclui artes já marcadas como enviadas (CRIA ANÚNCIOS DUPLICADOS se os rascunhos ainda existirem)
//   --sem-indice  monta a URL das fotos pelo remote do git em vez de exigir o urls/index.csv (só para conferência)
//
// A planilha vai para shopee/saida/<coleção>/ (fora do git). Ela não é enviada a lugar nenhum: quem sobe
// na Shopee é você. Depois de subir, marque as artes com: node shopee/ferramentas/marcar-enviados.js
"use strict";
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const c = require("./lib/comum");
const { lerZip, gravarZip } = require("./lib/zip");
const { validarColecao } = require("./validar-colecao");

const NS_REL = /<Relationship [^>]*>/g;
const escaparXml = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  // caracteres de controle não são válidos em XML (exceto tab e quebra de linha)
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
const atributo = (tag, nome) => (tag.match(new RegExp(`\\s${nome}="([^"]*)"`)) || [])[1];
const letraParaNumero = l => [...l].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
const numeroParaLetra = n => { let s = ""; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };

function urlBaseDoRemote() {
  const remote = execFileSync("git", ["config", "--get", "remote.origin.url"], { cwd: c.RAIZ, encoding: "utf8" }).trim();
  const m = remote.match(/github\.com[:/]([^/]+)\/([^/]+?)(?:\.git)?$/);
  if (!m) throw new Error("Não reconheci o remote do GitHub.");
  return `https://raw.githubusercontent.com/${m[1]}/${m[2]}/main`;
}

// Monta o .xlsx a partir do modelo. linhas = [{ chaveDaColuna: valor }]
function montarXlsx(arquivoModelo, nomeAba, primeiraLinha, linhas) {
  const entradas = lerZip(fs.readFileSync(arquivoModelo));
  const ler = nome => {
    const e = entradas.find(x => x.nome === nome);
    if (!e) throw new Error(`O modelo não tem ${nome}.`);
    return e;
  };
  // Acha o arquivo da aba pelo nome (o modelo da Shopee pode mudar a ordem das abas).
  const workbook = ler("xl/workbook.xml").dados.toString("utf8");
  const tagAba = (workbook.match(/<sheet [^>]*>/g) || []).find(t => atributo(t, "name") === nomeAba);
  if (!tagAba) throw new Error(`O modelo não tem a aba "${nomeAba}".`);
  const rid = atributo(tagAba, "r:id");
  const rels = ler("xl/_rels/workbook.xml.rels").dados.toString("utf8");
  const alvo = atributo((rels.match(NS_REL) || []).find(t => atributo(t, "Id") === rid), "Target");
  const nomeAbaXml = "xl/" + alvo.replace(/^\/?xl\//, "").replace(/^\//, "");
  const entradaAba = ler(nomeAbaXml);
  const entradaSst = ler("xl/sharedStrings.xml");
  let aba = entradaAba.dados.toString("utf8");
  let sst = entradaSst.dados.toString("utf8");

  // Textos compartilhados existentes (para ler a linha 1, com as chaves das colunas).
  const textos = [...sst.matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => m[1].replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&"));
  const linha1 = (aba.match(/<row [^>]*\br="1"[^>]*>([\s\S]*?)<\/row>/) || [])[1];
  if (!linha1) throw new Error("O modelo não tem a linha 1 com as chaves das colunas.");
  const colunaDaChave = {};
  for (const m of linha1.matchAll(/<c ([^>]*)>(?:<v>([^<]*)<\/v>)?<\/c>/g)) {
    const ref = atributo(" " + m[1], "r");
    const valor = / t="s"/.test(" " + m[1]) ? textos[+m[2]] : m[2];
    if (ref && valor) colunaDaChave[valor.split("|")[0]] = ref.replace(/\d+$/, "");
  }

  // Estilo de cada coluna, para as células novas ficarem iguais às do modelo.
  const estiloDaColuna = {};
  for (const tag of aba.match(/<col [^>]*>/g) || []) {
    const min = +atributo(tag, "min"), max = +atributo(tag, "max"), s = atributo(tag, "style");
    if (s) for (let i = min; i <= max; i++) estiloDaColuna[i] = s;
  }

  // Tira linhas de dados que já existam no modelo (a partir da primeira linha de dados).
  aba = aba.replace(/<row [^>]*\br="(\d+)"[^>]*>[\s\S]*?<\/row>|<row [^>]*\br="(\d+)"[^>]*\/>/g,
    (m, r1, r2) => (+(r1 || r2) >= primeiraLinha ? "" : m));

  let qtdTextos = textos.length;
  const novosTextos = [];
  const addTexto = t => { novosTextos.push(`<si><t xml:space="preserve">${escaparXml(t)}</t></si>`); return qtdTextos++; };

  let maiorColuna = 1;
  const xmlLinhas = linhas.map((valores, i) => {
    const r = primeiraLinha + i;
    const celulas = Object.entries(valores).map(([chave, valor]) => {
      const col = colunaDaChave[chave];
      if (!col) throw new Error(`A coluna "${chave}" não existe no modelo da Shopee (linha 1).`);
      return [letraParaNumero(col), col, valor];
    }).filter(([, , v]) => v !== undefined && v !== null && v !== "").sort((a, b) => a[0] - b[0]);
    return `<row r="${r}">` + celulas.map(([num, col, valor]) => {
      maiorColuna = Math.max(maiorColuna, num);
      const s = estiloDaColuna[num] ? ` s="${estiloDaColuna[num]}"` : "";
      if (typeof valor === "number") return `<c r="${col}${r}"${s}><v>${valor}</v></c>`;
      return `<c r="${col}${r}"${s} t="s"><v>${addTexto(valor)}</v></c>`;
    }).join("") + `</row>`;
  });
  aba = aba.replace("</sheetData>", xmlLinhas.join("") + "</sheetData>").replace("<sheetData/>", `<sheetData>${xmlLinhas.join("")}</sheetData>`);
  const ultima = primeiraLinha + linhas.length - 1;
  const ultimaColuna = Math.max(maiorColuna, ...Object.values(colunaDaChave).map(letraParaNumero));
  aba = aba.replace(/<dimension ref="[^"]*"\s*(\/>|><\/dimension>)/, `<dimension ref="A1:${numeroParaLetra(ultimaColuna)}${ultima}"$1`);

  const totalAntes = +(atributo(sst.match(/<sst [^>]*>/)[0], "count") || textos.length);
  sst = sst.replace(/<sst ([^>]*)>/, (m, attrs) => {
    let a = attrs.replace(/\scount="\d+"/, "").replace(/\suniqueCount="\d+"/, "").replace(/^count="\d+"\s*/, "").replace(/^uniqueCount="\d+"\s*/, "");
    return `<sst ${a.trim()} count="${totalAntes + novosTextos.length}" uniqueCount="${qtdTextos}">`;
  }).replace("</sst>", novosTextos.join("") + "</sst>");

  entradaAba.dados = Buffer.from(aba, "utf8");
  entradaSst.dados = Buffer.from(sst, "utf8");
  return gravarZip(entradas);
}

function main() {
  const args = c.lerArgumentos();
  const { colecao, padrao, artes: todas } = c.carregarColecao(args.colecao);
  const filtro = args.numeros ? c.lerIntervalo(args.numeros) : null;
  let artes = filtro ? todas.filter(a => filtro.has(a.n)) : todas.filter(a => !a.enviado_shopee);
  if (filtro) {
    const faltam = [...filtro].filter(n => !todas.some(a => a.n === n));
    if (faltam.length) c.sair(`ERRO: não há artes com os números ${c.resumirNumeros(faltam)} no colecao.json.`);
  }
  if (!artes.length) c.sair(filtro ? "ERRO: nenhuma arte nesse intervalo." : "Nada a gerar: todas as artes desta coleção já foram enviadas para a Shopee. (Use --numeros para escolher.)");

  // Regra fixa: nunca reenviar SKUs que já viraram anúncio/rascunho (cria duplicados).
  const jaEnviadas = artes.filter(a => a.enviado_shopee);
  if (jaEnviadas.length && !args.forcar) {
    c.sair(`ERRO: ${jaEnviadas.length} arte(s) já foram enviadas para a Shopee (${c.resumirNumeros(jaEnviadas.map(a => a.n))}, ` +
      `primeira em ${jaEnviadas[0].enviado_shopee}). Subir de novo cria anúncios DUPLICADOS.\n` +
      `Só use --forcar se os rascunhos desses SKUs foram apagados na Shopee.`);
  }
  if (jaEnviadas.length) console.log(`ATENÇÃO: --forcar incluiu ${jaEnviadas.length} arte(s) já enviadas. Apague os rascunhos desses SKUs na Shopee antes de subir.`);

  // Validação completa das artes escolhidas (inclui a URL de cada foto, se não for --sem-indice).
  const v = validarColecao(colecao.id, { numeros: c.resumirNumeros(artes.map(a => a.n)).replace(/ /g, ""), urls: !args["sem-indice"] });
  for (const a of v.avisos) console.log("AVISO: " + a);
  if (v.erros.length) c.sair(v.erros.map(e => "ERRO:  " + e).join("\n") + `\n\n${v.erros.length} erro(s): a planilha não foi gerada.`);

  const indice = c.lerIndiceUrls();
  const base = args["sem-indice"] ? urlBaseDoRemote() : null;
  const urlDa = f => base ? `${base}/${colecao.pasta_fotos}/${f.arquivo}` : indice.get(`${colecao.pasta_fotos}/${f.arquivo}`);

  const cfg = padrao.planilha;
  const linhas = artes.map(a => {
    const linha = { ...cfg.constantes };
    linha[cfg.colunas_da_arte.titulo] = a.titulo;
    linha[cfg.colunas_da_arte.descricao] = a.descricao;
    linha[cfg.colunas_da_arte.sku] = a.sku;
    for (const f of a.fotos) linha[f.coluna] = urlDa(f);
    return linha;
  });

  const nums = artes.map(a => a.n);
  const ini = c.codigoDaArte(colecao, Math.min(...nums)), fim = c.codigoDaArte(colecao, Math.max(...nums));
  const saida = args.saida ? path.resolve(args.saida)
    : path.join(c.PASTA_SAIDA, colecao.id, `shopee-${colecao.id}-${artes.length}-anuncios-${ini}-a-${fim}.xlsx`);
  if (fs.existsSync(saida) && !args.sobrescrever) c.sair(`ERRO: ${saida} já existe. Apague, use outro --saida ou passe --sobrescrever.`);
  fs.mkdirSync(path.dirname(saida), { recursive: true });
  const xlsx = montarXlsx(path.join(c.RAIZ, cfg.modelo), cfg.aba, cfg.primeira_linha, linhas);
  fs.writeFileSync(saida, xlsx);

  console.log(`\nPlanilha gerada: ${saida}`);
  console.log(`${artes.length} anúncio(s): ${artes[0].sku} … ${artes[artes.length - 1].sku} (artes ${c.resumirNumeros(nums)}).`);
  console.log(`Exemplo de título: ${artes[0].titulo}`);
  console.log("\nPróximos passos (você, na Shopee):");
  console.log("  1. Repositório público SÓ durante o upload (as fotos são lidas pelas URLs do GitHub).");
  console.log("  2. Central do Vendedor > Adicionar em massa > enviar esta planilha.");
  console.log(`  3. Depois do envio: node shopee/ferramentas/marcar-enviados.js --colecao ${colecao.id} --numeros ${c.resumirNumeros(nums).replace(/ /g, "")}`);
  console.log("  4. Repositório de volta a privado.");
}

if (require.main === module) {
  try { main(); } catch (e) { c.sair("ERRO: " + e.message); }
}
module.exports = { montarXlsx };
