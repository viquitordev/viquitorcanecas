// Leitura e gravação de arquivos .zip (o .xlsx é um zip), sem dependências: só o zlib do Node.
// Basta para o modelo da Shopee: entradas guardadas (método 0) ou comprimidas com deflate (método 8),
// sem criptografia e sem zip64.
"use strict";
const zlib = require("zlib");

// Devolve as entradas na ordem do diretório central: [{ nome, dados (Buffer), data, hora }].
function lerZip(buffer) {
  let fim = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { fim = i; break; }
  }
  if (fim < 0) throw new Error("Arquivo não parece ser um zip/xlsx (sem diretório central).");
  const total = buffer.readUInt16LE(fim + 10);
  let pos = buffer.readUInt32LE(fim + 16);
  const entradas = [];
  for (let i = 0; i < total; i++) {
    if (buffer.readUInt32LE(pos) !== 0x02014b50) throw new Error("Diretório central do zip corrompido.");
    const metodo = buffer.readUInt16LE(pos + 10);
    const hora = buffer.readUInt16LE(pos + 12);
    const data = buffer.readUInt16LE(pos + 14);
    const tamComprimido = buffer.readUInt32LE(pos + 20);
    const tamNome = buffer.readUInt16LE(pos + 28);
    const tamExtra = buffer.readUInt16LE(pos + 30);
    const tamComentario = buffer.readUInt16LE(pos + 32);
    const local = buffer.readUInt32LE(pos + 42);
    const nome = buffer.toString("utf8", pos + 46, pos + 46 + tamNome);
    const inicioDados = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    const bruto = buffer.subarray(inicioDados, inicioDados + tamComprimido);
    let dados;
    if (metodo === 0) dados = Buffer.from(bruto);
    else if (metodo === 8) dados = zlib.inflateRawSync(bruto);
    else throw new Error(`Método de compressão ${metodo} não suportado em ${nome}.`);
    entradas.push({ nome, dados, data, hora });
    pos += 46 + tamNome + tamExtra + tamComentario;
  }
  return entradas;
}

// Grava as entradas (mesma ordem) num novo zip com deflate. Nomes em UTF-8.
function gravarZip(entradas) {
  const agora = new Date();
  const horaDos = (agora.getHours() << 11) | (agora.getMinutes() << 5) | Math.floor(agora.getSeconds() / 2);
  const dataDos = ((agora.getFullYear() - 1980) << 9) | ((agora.getMonth() + 1) << 5) | agora.getDate();
  const locais = [];
  const centrais = [];
  let deslocamento = 0;
  for (const e of entradas) {
    const dados = Buffer.isBuffer(e.dados) ? e.dados : Buffer.from(e.dados, "utf8");
    const comprimido = zlib.deflateRawSync(dados, { level: 9 });
    const crc = zlib.crc32(dados);
    const nome = Buffer.from(e.nome, "utf8");
    const hora = e.hora ?? horaDos;
    const data = e.data ?? dataDos;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(hora, 10);
    local.writeUInt16LE(data, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comprimido.length, 18);
    local.writeUInt32LE(dados.length, 22);
    local.writeUInt16LE(nome.length, 26);
    locais.push(local, nome, comprimido);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(hora, 12);
    central.writeUInt16LE(data, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(comprimido.length, 20);
    central.writeUInt32LE(dados.length, 24);
    central.writeUInt16LE(nome.length, 28);
    central.writeUInt32LE(deslocamento, 42);
    centrais.push(central, nome);

    deslocamento += local.length + nome.length + comprimido.length;
  }
  const tamCentral = centrais.reduce((s, p) => s + p.length, 0);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0);
  fim.writeUInt16LE(entradas.length, 8);
  fim.writeUInt16LE(entradas.length, 10);
  fim.writeUInt32LE(tamCentral, 12);
  fim.writeUInt32LE(deslocamento, 16);
  return Buffer.concat([...locais, ...centrais, fim]);
}

module.exports = { lerZip, gravarZip };
