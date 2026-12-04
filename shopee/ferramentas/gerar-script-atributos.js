#!/usr/bin/env node
// Gera o script de console que preenche a especificação (atributos) dos rascunhos de uma coleção
// na Ferramenta dos Atributos da Shopee. Junta o modelo versionado (shopee/script-atributos/) com
// os valores do padrão do produto (padrao.json) e as estampas de cada arte (colecao.json).
//
// Uso:
//   node shopee/ferramentas/gerar-script-atributos.js --colecao natal-2026
//   node shopee/ferramentas/gerar-script-atributos.js --colecao natal-2026 --numeros 137-150   (só essas artes)
//
// Saída: shopee/colecoes/<coleção>/preencher-atributos.js (versionado no git). Não edite esse arquivo:
// mude o colecao.json ou o padrao.json e gere de novo.
"use strict";
const fs = require("fs");
const path = require("path");
const c = require("./lib/comum");

const ARQUIVO_MODELO = path.join(c.PASTA_SHOPEE, "script-atributos", "modelo-preencher-atributos.js");
const IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

// Valor em JavaScript legível: chaves sem aspas quando possível, listas numa linha.
function js(v) {
  if (Array.isArray(v)) return "[" + v.map(js).join(", ") + "]";
  if (v && typeof v === "object") return "{ " + Object.entries(v).map(([k, x]) => (IDENT.test(k) ? k : JSON.stringify(k)) + ": " + js(x)).join(", ") + " }";
  return JSON.stringify(v);
}
const comentario = (texto, recuo) => texto.match(/.{1,100}(\s|$)/g).map(l => `${recuo}// ${l.trim()}`).join("\n");

function gerarConfig(colecao, padrao, artes) {
  const at = padrao.atributos;
  const L = [];
  L.push(`// ===== Configuração gerada de shopee/padroes/${padrao.id}/padrao.json e shopee/colecoes/${colecao.id}/colecao.json =====`);
  L.push(`  const VERSAO_SCRIPT = ${js(versaoDoModelo())};`);
  L.push(`  const COLECAO = ${js(colecao.id)};`);
  L.push(`  // Só mexe nos anúncios cujo SKU começa com estes prefixos (os de outras coleções ficam como estão).`);
  L.push(`  const PREFIXOS_SKU = ${js([colecao.prefixo_sku])};`);
  L.push(`  const MARCA = ${js(at.marca)};`);
  L.push(`  const VALORES_ERRADOS = ${js(at.valores_errados || [])};  // tirados de qualquer campo`);
  L.push(`  const ERRADOS_NO_MATERIAL = ${js(at.errados_no_material || [])};  // tirados só do Material`);
  L.push(`  // Nos campos de várias escolhas, true = deixa só os valores da tabela (ou os que você escolheu)`);
  L.push(`  // e tira o que a Shopee pôs sozinha (ex.: Classic, Modern), para todos os anúncios ficarem iguais.`);
  L.push(`  const SO_VALORES_DA_TABELA = ${js(at.so_valores_da_tabela !== false)};`);
  L.push(`  // Modo lote: responde Sim à pergunta "Aplique o mesmo valor de atributo (X) a outro produto nesta página…?"`);
  L.push(`  // nos campos iguais para todas as canecas e Não na Estampa, que muda conforme a arte. false = desliga.`);
  L.push(`  const USAR_LOTE = ${js(at.usar_lote !== false)};`);
  L.push(`  const MEMORIA = ${js(at.memoria || "viquitor-atributos-shopee")};  // nome da memória guardada neste navegador`);
  L.push(``);
  L.push(`  // Estampa de cada arte (campo "estampas" do colecao.json). Valores curtos: a Shopee recusa nomes longos`);
  L.push(`  // no "Adicionar item". Até 3 por arte; o primeiro é o tema principal.`);
  if (at.estampas_que_ja_existem_na_shopee?.length)
    L.push(`  // Já existem na lista da Shopee (não são criados): ${at.estampas_que_ja_existem_na_shopee.join(", ")}.`);
  L.push(`  const ESTAMPA_POR_SKU = {`);
  for (const a of artes.filter(a => a.estampas.length)) L.push(`    ${js(a.sku)}: ${js(a.estampas)},  // ${a.nome}`);
  L.push(`  };`);
  L.push(``);
  L.push(`  // Valores de cada campo. Cada lista entre colchetes é um valor, com os nomes que ele pode ter`);
  L.push(`  // na Shopee; o primeiro que existir na lista é escolhido. Se nenhum existir, o script cria o`);
  L.push(`  // primeiro nome pelo "Adicionar um novo item" (a não ser que o campo tenha novo: false).`);
  L.push(`  // perguntar: true = o script espera você escolher (a primeira vez; depois repete a escolha).`);
  L.push(`  // fixo: true = ignora escolhas guardadas e troca o que estiver diferente nos anúncios.`);
  L.push(`  // "Número de Registro da FDA" fica vazio de propósito: a própria Shopee diz para não preencher`);
  L.push(`  // quando o produto não precisa de registro, e qualquer texto ali seria um número de registro falso.`);
  L.push(`  const CAMPOS = [`);
  for (const campo of at.campos) {
    const { nota, porSku, ...resto } = campo;
    if (nota) L.push(comentario(nota, "    "));
    if (porSku) {
      const padraoEstampa = colecao.atributos?.estampa_padrao || resto.valores?.flat() || [];
      const valores = padraoEstampa.map(v => [v]);
      L.push(`    { campo: ${js(resto.campo)}, porSku: ESTAMPA_POR_SKU, valores: ${js(valores)} },  // valores = só se o SKU não estiver na tabela`);
    } else {
      L.push(`    ${js(resto)},`);
    }
  }
  L.push(`  ];`);
  L.push(`  // ===== Fim da configuração =====`);
  return L.join("\n");
}

function versaoDoModelo() {
  const m = fs.readFileSync(ARQUIVO_MODELO, "utf8").match(/^\/\/ Modelo (v[\d.]+)/m);
  if (!m) throw new Error("O modelo do script não tem a linha \"// Modelo vN\".");
  return m[1];
}

function gerarScript(id, numeros) {
  const { colecao, padrao, artes: todas } = c.carregarColecao(id);
  const filtro = numeros ? c.lerIntervalo(numeros) : null;
  const artes = filtro ? todas.filter(a => filtro.has(a.n)) : todas;
  const modelo = fs.readFileSync(ARQUIVO_MODELO, "utf8");
  if (!modelo.includes("/*__CONFIG__*/") || !modelo.includes("/*__CABECALHO__*/")) throw new Error("Modelo sem as marcas /*__CONFIG__*/ e /*__CABECALHO__*/.");
  const cabecalho = `GERADO para a coleção ${colecao.id} (${colecao.prefixo_sku}, ${artes.length} artes) por shopee/ferramentas/gerar-script-atributos.js.\n` +
    `// Não edite este arquivo: mude shopee/colecoes/${colecao.id}/colecao.json ou o padrão e gere de novo.`;
  return modelo.replace("/*__CABECALHO__*/", () => cabecalho).replace("/*__CONFIG__*/", () => gerarConfig(colecao, padrao, artes));
}

if (require.main === module) {
  try {
    const args = c.lerArgumentos();
    const texto = gerarScript(args.colecao, args.numeros);
    // Confere se o resultado é JavaScript válido antes de gravar.
    new Function(texto);
    const destino = args.saida ? path.resolve(args.saida)
      : path.join(c.PASTA_COLECOES, args.colecao, args.numeros ? `preencher-atributos-${args.numeros.replace(/[^0-9-]+/g, "_")}.js` : "preencher-atributos.js");
    fs.writeFileSync(destino, texto, "utf8");
    console.log(`Script gerado: ${c.rel(destino)} (${versaoDoModelo()}, ${(texto.length / 1024).toFixed(0)} KB).`);
    console.log("Como usar: abra a Ferramenta dos Atributos na Shopee, F12 > Console, cole o conteúdo do arquivo e Enter.");
    console.log("Rodadas: 1 anúncio (teste) > 20 > tudo. Confira e clique em \"Salvar todos\" em cada página.");
  } catch (e) { c.sair("ERRO: " + e.message); }
}
module.exports = { gerarScript };
