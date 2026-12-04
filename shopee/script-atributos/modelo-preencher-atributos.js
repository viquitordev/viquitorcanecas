// Preenche a especificação dos rascunhos na Ferramenta dos Atributos da Shopee
// (seller.shopee.com.br/portal/tools/list/unpublished), só na página aberta.
// Modelo v11.1 (histórico das versões em shopee/script-atributos/HISTORICO.md).
//
// /*__CABECALHO__*/
//
// O que faz em cada anúncio da página (só nos SKUs desta coleção; os outros ficam como estão):
//   1. "Contém Bluetooth, Wi-fi e/ou Tecnologia de Radio Frequência?" -> Não
//   2. Tira os valores errados que a Shopee pôs sozinha (VALORES_ERRADOS em qualquer campo e
//      ERRADOS_NO_MATERIAL no Material)
//   3. Marca -> MARCA (se a Shopee não oferecer essa marca, fica "Sem marca", que também publica)
//   4. Preenche os demais campos com os valores da tabela CAMPOS. Se o valor não existir na lista,
//      cria pelo "Adicionar um novo item" (escreve o texto e clica no ✓). A Estampa vem da tabela
//      ESTAMPA_POR_SKU (uma linha por arte).
//   5. Se der problema num campo, limpa o campo e refaz do zero (lista primeiro, depois "Adicionar item"),
//      até 2 vezes. Se nem assim der, ou se o campo depende de uma decisão sua, o script PARA e espera:
//      põe uma borda vermelha no campo e uma faixa vermelha no alto da página dizendo o que escolher.
//      Você escolhe na lista da própria Shopee e ele continua sozinho. A escolha fica guardada.
//   6. Modo lote: responde "Sim" à pergunta da Shopee "Aplique o mesmo valor… a outro produto nesta
//      página?" nos campos iguais para todos, e "Não" na Estampa.
//
// O que NÃO faz: não clica em "Salvar todos", não publica, não troca de página.
// Tudo o que ele muda fica só na tela até você conferir e clicar em "Salvar todos".
// Se algo sair errado, "Desfazer tudo" volta a página ao que estava salvo.
// Botão vermelho "⏹ Parar script" no canto superior direito: para a qualquer momento e gera o relatório.
//
// Progresso: os anúncios já completos são conferidos e pulados (sem cliques), então cada rodada
// continua de onde a anterior parou. O relatório do fim diz o que foi feito, o que faltou e qual
// é o próximo anúncio da fila; ele já fica copiado para colar na conversa.
//
// Como usar: abra a página, aperte F12, vá na aba Console, cole este texto e aperte Enter.
// Ele pergunta quantos anúncios preencher: 1 na primeira vez, depois 20, depois "tudo".

(async () => {
  /*__CONFIG__*/

  // Memória guardada neste navegador: escolhas que você fez, campos que mandou pular e SKUs completos.
  const lerMemoria = () => { try { return JSON.parse(localStorage.getItem(MEMORIA)) || {}; } catch (e) { return {}; } };
  const memoria = Object.assign({ escolhas: {}, pulados: {}, feitos: {}, criar: {} }, lerMemoria());
  const guardar = () => { try { localStorage.setItem(MEMORIA, JSON.stringify(memoria)); } catch (e) {} };
  // Campos fixos e os da tabela por SKU (Estampa) não usam escolha guardada nem "pular".
  for (const c of CAMPOS) if (c.fixo || c.porSku) {
    delete memoria.escolhas[c.campo];
    delete memoria.pulados[c.campo];
    // esquece valores criados que não são os da tabela (ex.: 320L)
    if (c.fixo && memoria.criar?.[c.campo])
      memoria.criar[c.campo] = memoria.criar[c.campo].filter(v => (c.valores || []).flat()
        .some(p => p.replace(/\s/g, "").toLowerCase() === String(v).replace(/\s/g, "").toLowerCase()));
  }
  guardar();

  // Quantos anúncios mexer nesta rodada: a primeira vez, responda 1; depois aumente aos poucos.
  let resposta = prompt("Quantos anúncios desta página o script deve preencher? Na primeira vez, responda 1 para testar.\n" +
    "Para a página inteira, responda: tudo\n" +
    "Para LIMPAR os campos e colocar tudo de novo: refazer (página inteira) ou refazer 20\n" +
    "(Para apagar as escolhas guardadas e começar do zero, responda: zerar)", "1");
  if (resposta && resposta.trim().toLowerCase() === "zerar") {
    localStorage.removeItem(MEMORIA);
    Object.assign(memoria, { escolhas: {}, pulados: {}, feitos: {}, criar: {} });
    console.log("Memória apagada.");
    resposta = prompt("Memória apagada. Quantos anúncios desta página o script deve preencher?", "1");
  }
  // "refazer" limpa cada campo antes de colocar o valor combinado (no 1º anúncio da rodada, que o "Sim" da
  // Shopee espalha pela página; nos outros, só limpa e refaz a Estampa e confere o resto sem cliques).
  const REFAZER = /^\s*refaz/i.test(resposta || "");
  if (REFAZER) resposta = resposta.replace(/^\s*refaz\w*\s*/i, "") || "tudo";
  const LIMITE = /^\s*(tud|tod)/i.test(resposta || "") ? Infinity : Number(resposta) || 0;
  if (!LIMITE) { console.log("Cancelado: nada foi mexido."); return; }
  const inicio = Date.now();

  // Botão fixo no alto da tela para parar o script a qualquer momento. Ele termina o que está fazendo
  // (sem deixar campo pela metade), para, e ainda gera o relatório.
  let pararAgora = false;
  document.getElementById("viquitor-parar")?.remove();
  const botaoParar = document.createElement("button");
  botaoParar.id = "viquitor-parar";
  botaoParar.type = "button";
  botaoParar.textContent = "⏹ Parar script";
  Object.assign(botaoParar.style, {
    position: "fixed", top: "12px", right: "12px", zIndex: 2147483647, padding: "10px 18px",
    background: "#d50000", color: "#fff", border: "2px solid #fff", borderRadius: "8px", cursor: "pointer",
    font: "bold 15px/1.2 Arial, sans-serif", boxShadow: "0 2px 10px rgba(0,0,0,.45)",
  });
  botaoParar.addEventListener("click", ev => {
    ev.stopPropagation();
    pararAgora = true;
    botaoParar.textContent = "Parando… (gerando o relatório)";
    botaoParar.style.background = "#555";
    console.log("Parar script: pedido recebido. O script vai parar e mostrar o relatório.");
  }, true);
  document.body.append(botaoParar);

  const espera = ms => new Promise(r => setTimeout(r, ms));
  const norm = t => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  const igual = (a, b) => norm(a).replace(/ /g, "") === norm(b).replace(/ /g, "");
  const visivel = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  const mouse = (el, tipos) => tipos.forEach(tipo =>
    el.dispatchEvent(new MouseEvent(tipo, { bubbles: true, cancelable: true, view: window })));
  const escrever = (campo, valor) => {
    campo.focus();
    const proto = campo instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(campo, valor);
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  };
  async function aguardar(teste, ms) {
    const fim = Date.now() + ms;
    while (Date.now() < fim && !pararAgora) { const r = teste(); if (r) return r; await espera(150); }
    return null;
  }
  async function fecharMenus() {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    mouse(document.body, ["mousedown", "mouseup", "click"]);
    await espera(150);
  }

  // Linha de um atributo dentro do anúncio, pelo nome que aparece à esquerda.
  function linhaDoCampo(item, nome, exato = true) {
    return [...item.querySelectorAll(".attribute-warpper .row")].find(linha => {
      const rotulo = norm(linha.querySelector(".attribute-name")?.textContent);
      return exato ? rotulo === norm(nome) : rotulo.includes(norm(nome));
    });
  }
  const seletorDe = linha => linha.querySelector(".eds-select .eds-selector");
  const ehMultiplo = linha => {
    const s = seletorDe(linha);
    return !!s && (s.classList.contains("multiple") || /\d+\s*\/\s*\d+/.test(s.querySelector(".eds-selector__suffix")?.textContent || ""));
  };
  function valoresAtuais(linha) {
    const s = seletorDe(linha);
    if (!s) return [];
    const etiquetas = [...s.querySelectorAll(".eds-selector--tag .text")].map(e => e.textContent.trim());
    if (etiquetas.length) return etiquetas;
    const texto = s.querySelector(".eds-selector__inner:not(.placeholder)")?.textContent.trim();
    return texto ? [texto] : [];
  }
  const temValor = (linha, nomes) => valoresAtuais(linha).some(v => nomes.some(n => igual(v, n)));

  function menusAbertos(linha) {
    const proprio = linha.querySelector(".eds-select .eds-popper");
    if (visivel(proprio)) return [proprio];
    return [...document.querySelectorAll(".eds-popper")].filter(visivel);
  }
  function opcoesVisiveis(menus) {
    const todas = menus.flatMap(m => [...m.querySelectorAll(".eds-option, .eds-dropdown-item, li, [class*='option']")]).filter(visivel);
    return todas.filter(e => !todas.some(o => o !== e && e.contains(o)));  // só as opções, não as caixas
  }

  async function abrir(linha) {
    const s = seletorDe(linha);
    if (!s) return false;
    if (menusAbertos(linha).length) await fecharMenus();
    s.click();
    if (await aguardar(() => menusAbertos(linha).length, 1500)) return true;
    mouse(s, ["mousedown", "mouseup"]);
    return !!await aguardar(() => menusAbertos(linha).length, 1500);
  }
  const caixaDeBusca = linha =>
    menusAbertos(linha).map(m => m.querySelector("input")).find(visivel) ||
    [...seletorDe(linha).querySelectorAll("input")].find(visivel);

  // Escolhe na lista do campo a primeira opção que tiver um dos nomes. Devolve o nome escolhido,
  // ou null e, nesse caso, guarda as opções que a Shopee mostrou.
  async function selecionar(linha, nomes, opcoesVistas, campo) {
    if (!await abrir(linha)) { opcoesVistas[campo] ??= ["(a lista não abriu)"]; return null; }
    const achar = () => opcoesVisiveis(menusAbertos(linha)).find(o => nomes.some(n => igual(o.textContent, n)));
    // Mais rápido: espera só a lista aparecer, e não um tempo fixo.
    await aguardar(() => opcoesVisiveis(menusAbertos(linha)).length, 800);
    let opcao = achar() || await aguardar(achar, 250);
    const busca = caixaDeBusca(linha);
    for (const nome of nomes) {
      if (opcao || !busca) break;
      escrever(busca, nome);
      opcao = await aguardar(achar, 1200);
    }
    if (!opcao) {
      if (busca) { escrever(busca, ""); await espera(300); }
      const vistas = [...new Set(opcoesVisiveis(menusAbertos(linha)).map(o => o.textContent.trim()).filter(Boolean))];
      opcoesVistas[campo] ??= vistas.length ? vistas.slice(0, 60) : ["(nenhuma opção visível)"];
      await fecharMenus();
      return null;
    }
    const escolhido = opcao.textContent.trim();
    opcao.click();
    if (!await aguardar(() => temValor(linha, [escolhido]), 600)) {
      mouse(opcao, ["mousedown", "mouseup"]);
      await aguardar(() => temValor(linha, [escolhido]), 600);
    }
    await fecharMenus();
    return temValor(linha, [escolhido]) ? escolhido : null;
  }

  // Trecho do HTML de um menu, para diagnóstico quando algo não funciona.
  const htmlCurto = (el, max = 4000) => el
    ? el.outerHTML.replace(/<svg[\s\S]*?<\/svg>/g, "<svg/>").replace(/ data-v-[0-9a-f]+(-s)?=""/g, "")
        .replace(/ data-ls-upload-cmpt=""/g, "").replace(/\s+/g, " ").slice(0, max)
    : "(nenhum menu aberto)";

  // Botão "Confirmar" que aparece ao lado da caixa de texto do "Adicionar um novo item".
  // Só vale o que está na mesma altura da caixa e à direita dela (as opções da lista ficam acima).
  function botaoConfirmar(caixa) {
    const rc = caixa.getBoundingClientRect();
    const meioY = rc.top + rc.height / 2;
    let raiz = caixa;
    for (let i = 0; i < 5 && raiz.parentElement; i++) raiz = raiz.parentElement;
    const texto = b => norm(b.textContent) + " " + norm(String(b.className?.baseVal ?? b.className)) + " " +
      norm(b.getAttribute("aria-label") || b.getAttribute("title") || "");
    const clicaveis = [...raiz.querySelectorAll("*")].filter(b => {
      if (!visivel(b) || b.contains(caixa) || b.querySelector("input, textarea")) return false;
      if (!(b.matches("button, [role='button'], .eds-button") || getComputedStyle(b).cursor === "pointer")) return false;
      const r = b.getBoundingClientRect();
      return r.width > 0 && Math.abs(r.top + r.height / 2 - meioY) <= Math.max(rc.height, 24) && r.left >= rc.left;
    });
    // só os de fora (um ícone dentro de um botão conta como o próprio botão)
    const botoes = clicaveis.filter(b => !clicaveis.some(o => o !== b && o.contains(b)));
    const naoCancelar = botoes.filter(b => !/cancel|fechar|close|excluir|delete|remov/.test(texto(b)));
    return naoCancelar.find(b => /confirm|adicionar|salvar|save|check|submit|concluir|aplicar|(^|\s)ok(\s|$)/.test(texto(b))) ||
      // sem nome: com até 3 botões ao lado, o de confirmar costuma ser o da direita
      (naoCancelar.length && botoes.length <= 3
        ? naoCancelar.sort((a, b) => b.getBoundingClientRect().left - a.getBoundingClientRect().left)[0]
        : null);
  }

  // Digita como se fosse pelo teclado. Primeiro com execCommand (o navegador trata como digitação de verdade);
  // se não der, letra por letra, com as teclas.
  async function digitar(caixa, valor, letraPorLetra = false) {
    caixa.focus();
    caixa.select?.();
    if (!letraPorLetra) {
      let ok = false;
      try { ok = document.execCommand("insertText", false, valor); } catch (e) {}
      if (ok && caixa.value === valor) return "digitou";
    }
    escrever(caixa, "");
    for (const letra of valor) {
      const tecla = { key: letra, bubbles: true, cancelable: true };
      caixa.dispatchEvent(new KeyboardEvent("keydown", tecla));
      caixa.dispatchEvent(new KeyboardEvent("keypress", tecla));
      const proto = caixa instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(caixa, caixa.value + letra);
      caixa.dispatchEvent(new InputEvent("input", { inputType: "insertText", data: letra, bubbles: true }));
      caixa.dispatchEvent(new KeyboardEvent("keyup", tecla));
      await espera(40);
    }
    return "letra-por-letra";
  }

  // Escolhe a unidade (L / ml) no seletorzinho ao lado da caixa do "Adicionar item".
  // A lista de unidades pode abrir fora do seletor (a Shopee a move para o fim da página), então procura em toda a página.
  async function escolherUnidadeDaCaixa(seletorUnidade, unidade) {
    const atual = () => norm(seletorUnidade.querySelector(".eds-selector__inner")?.textContent);
    if (atual() === norm(unidade)) return true;
    const sel = seletorUnidade.querySelector(".eds-selector");
    if (!sel) return false;
    const acharOpcao = () => [...seletorUnidade.querySelectorAll(".eds-option"),
      ...document.querySelectorAll(".eds-popper .eds-option, .eds-select__options .eds-option")]
      .find(o => visivel(o) && norm(o.textContent) === norm(unidade));
    for (const jeito of ["clique", "mouse"]) {
      if (!acharOpcao()) {
        if (jeito === "clique") sel.click();
        else mouse(sel.querySelector(".eds-selector__inner") || sel, ["mousedown", "mouseup", "click"]);
      }
      const opcao = await aguardar(acharOpcao, 1000);
      if (!opcao) continue;
      opcao.click();
      if (await aguardar(() => atual() === norm(unidade), 600)) return true;
      mouse(opcao, ["mousedown", "mouseup", "click"]);
      if (await aguardar(() => atual() === norm(unidade), 600)) return true;
    }
    return atual() === norm(unidade);
  }

  // "Adicionar um novo item" do jeito que a Shopee monta a lista (aprendido com a sua gravação):
  //   .eds-option-add__text (clicar) → caixa "Inserir" + botão ✓ (.eds-option-add__add-confirm-icon).
  //   O ✓ só é liberado quando a caixa está com foco e recebe digitação. Em campos com unidade
  //   (Capacidade), a caixa só aceita números e o seletor ao lado vem em L: é preciso trocar para ml.
  async function adicionarNaShopee(linha, area, valor, diagnostico, campo) {
    const tentativas = [];
    const pronto = () => temValor(linha, [valor]);
    const antes = valoresAtuais(linha);

    // Se o valor já está na lista (criado antes neste anúncio, por exemplo), só escolher.
    const jaExiste = opcoesVisiveis(menusAbertos(linha)).find(o => igual(o.textContent, valor) && !o.closest(".eds-option-add"));
    if (jaExiste) {
      if (!jaExiste.classList.contains("selected")) jaExiste.click();
      if (await aguardar(pronto, 800)) { await fecharMenus(); return valor; }
    }

    const textoAbrir = area.querySelector(".eds-option-add__text");
    if (textoAbrir) {
      textoAbrir.click();
      tentativas.push("abriu");
      if (!await aguardar(() => area.querySelector(".eds-option-add__input input"), 1000)) {
        mouse(area.querySelector(".eds-option-add__text .label") || textoAbrir, ["mousedown", "mouseup", "click"]);
        tentativas.push("abriu-com-mouse");
      }
    }
    const caixa = await aguardar(() => [...area.querySelectorAll(".eds-option-add__input input")].find(visivel), 1500);
    const confirmar = () => area.querySelector(".eds-option-add__add-confirm-icon");
    const fechar = () => area.querySelector(".eds-option-add__add-close-icon");
    const liberado = () => { const b = confirmar(); return b && !b.disabled && !b.classList.contains("eds-button--disabled"); };
    const falhar = async motivo => {
      const erro = area.querySelector(".eds-input__error-msg")?.textContent.trim();
      diagnostico[campo] ??= `[${tentativas.join(", ")}; ${motivo}${erro ? `; a Shopee disse: "${erro}"` : ""}] ` +
        htmlCurto(area.querySelector(".eds-option-add__input") || area, 1500);
      fechar()?.click();
      await fecharMenus();
      return null;
    };
    if (!caixa) return falhar("a caixa de texto não apareceu");

    // Campo com unidade: separa número e unidade ("320ml" → 320 + ml) e escolhe a unidade ANTES de digitar,
    // para a caixa terminar com foco (é assim que o ✓ fica liberado).
    let texto = valor;
    const seletorUnidade = area.querySelector(".listing-unit-input-unit");
    const partes = String(valor).match(/^\s*(\d+(?:[.,]\d+)?)\s*([^\d\s].*)$/);
    if (seletorUnidade && partes) {
      texto = partes[1];
      const unidade = partes[2].trim();
      const ok = await escolherUnidadeDaCaixa(seletorUnidade, unidade);
      tentativas.push(ok ? `unidade ${unidade}` : `unidade ${unidade} não escolhida`);
      if (!ok) return falhar(`não deu para trocar a unidade para ${unidade} (ficou "${seletorUnidade.textContent.trim().slice(0, 10)}")`);
    }

    // Clica na caixa como você faz (ela ganha foco) e digita.
    const focar = () => { mouse(caixa, ["mousedown", "mouseup", "click"]); caixa.focus(); };
    focar();
    tentativas.push(await digitar(caixa, texto));
    if (!await aguardar(liberado, 1000)) {
      focar();
      tentativas.push(await digitar(caixa, texto, true));
      await aguardar(liberado, 1200);
    }
    if (!liberado()) {
      // Último empurrão: com foco, digita um espaço e apaga, para a Shopee validar de novo.
      focar();
      try { document.execCommand("insertText", false, " "); document.execCommand("delete"); } catch (e) {}
      tentativas.push("espaço-e-apaga");
      await aguardar(liberado, 1000);
    }
    if (seletorUnidade && partes && norm(seletorUnidade.querySelector(".eds-selector__inner")?.textContent) !== norm(partes[2]))
      return falhar("a unidade voltou para outra antes do ✓");
    if (!liberado()) return falhar(`o ✓ continuou desativado com "${caixa.value}"`);

    caixa.focus();
    confirmar().click();
    tentativas.push("✓");
    let ok = !!await aguardar(pronto, 1200);
    if (!ok) {
      // O valor virou opção ("Opção de preenchimento manual"), mas não ficou escolhido: escolher.
      if (!menusAbertos(linha).length) await abrir(linha);
      const opcao = await aguardar(() => opcoesVisiveis(menusAbertos(linha)).find(o => igual(o.textContent, valor)), 1000);
      if (opcao && !opcao.classList.contains("selected")) { opcao.click(); tentativas.push("escolheu a opção criada"); }
      ok = !!await aguardar(pronto, 1000);
    }
    if (!ok) {
      // Entrou um valor diferente (ex.: 320L em vez de 320ml): tira, para não ficar errado.
      await fecharMenus();
      const errados = valoresAtuais(linha).filter(v => !antes.some(a => igual(a, v)) && !igual(v, valor));
      if (errados.length) { await tirarEtiquetas(linha, t => errados.some(e => igual(e, t))); tentativas.push(`tirou ${errados.join(", ")}`); }
      return falhar("o valor foi criado mas não ficou certo no campo");
    }
    await fecharMenus();
    return valor;
  }

  // Cria um valor que não existe na lista, pelo "Adicionar um novo item" da Shopee:
  // clica nele, escreve o texto na caixa que aparece embaixo e clica em Confirmar.
  async function adicionarNovo(linha, valor, diagnostico, campo) {
    if (!await abrir(linha)) return null;
    const pronto = () => temValor(linha, [valor]);
    const ehBotaoNovo = o => /adicionar.{0,12}item/.test(norm(o.textContent)) && norm(o.textContent).length < 40;
    const acharBotaoNovo = () => opcoesVisiveis(menusAbertos(linha)).find(ehBotaoNovo) ||
      [...linha.querySelectorAll("*"), ...menusAbertos(linha).flatMap(m => [...m.querySelectorAll("*")])]
        .find(e => visivel(e) && ehBotaoNovo(e) && ![...e.children].some(ehBotaoNovo));
    const retrato = () => {
      const menu = menusAbertos(linha)[0];
      return menu ? htmlCurto(menu) : "(menu fechado) " + htmlCurto(linha.querySelector(".eds-select"));
    };
    const tentativas = [];

    const busca = caixaDeBusca(linha);
    if (busca && busca.value) { escrever(busca, ""); await espera(400); }
    // Estrutura real da Shopee (gravada em 04/12): .eds-option-add no fim da lista.
    const areaNova = await aguardar(() => menusAbertos(linha).map(m => m.querySelector(".eds-option-add")).find(visivel), 1000);
    if (areaNova) return await adicionarNaShopee(linha, areaNova, valor, diagnostico, campo);
    const botaoNovo = await aguardar(acharBotaoNovo, 1500);
    if (!botaoNovo) { diagnostico[campo] ??= `[sem "Adicionar um novo item"] ${retrato()}`; await fecharMenus(); return null; }

    const antes = new Set([...document.querySelectorAll("input, textarea")].filter(visivel));
    const novaCaixa = () => {
      const ativo = document.activeElement;
      if (ativo && /^(INPUT|TEXTAREA)$/.test(ativo.tagName) && !antes.has(ativo) && visivel(ativo)) return ativo;
      return [...document.querySelectorAll("input, textarea")].find(i => visivel(i) && !antes.has(i) && !["checkbox", "radio"].includes(i.type));
    };
    botaoNovo.click();
    tentativas.push("clique");
    let caixa = await aguardar(novaCaixa, 1200);
    if (!caixa && visivel(botaoNovo)) {
      mouse(botaoNovo, ["mousedown", "mouseup"]);
      tentativas.push("mousedown");
      caixa = await aguardar(novaCaixa, 1200);
    }
    if (!caixa) {
      diagnostico[campo] ??= `[tentou: ${tentativas.join(", ")}; a caixa de texto não apareceu] ${retrato()}`;
      await fecharMenus();
      return null;
    }
    escrever(caixa, valor);
    caixa.dispatchEvent(new Event("change", { bubbles: true }));
    await espera(300);
    const depoisDeEscrever = retrato();

    let ok = false;
    const confirmar = botaoConfirmar(caixa);
    if (confirmar) {
      confirmar.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
      tentativas.push("confirmar:" + (norm(confirmar.textContent) || norm(String(confirmar.className?.baseVal ?? confirmar.className)) || confirmar.tagName));
      ok = !!await aguardar(pronto, 1500);
      if (!ok && confirmar.isConnected) {
        // alguns botões reagem ao apertar do mouse, não ao clique
        for (const tipo of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
          const Evento = tipo.startsWith("pointer") && window.PointerEvent ? PointerEvent : MouseEvent;
          confirmar.dispatchEvent(new Evento(tipo, { bubbles: true, cancelable: true, view: window }));
        }
        tentativas.push("confirmar-com-mouse");
        ok = !!await aguardar(pronto, 1500);
      }
    }
    if (!ok && visivel(caixa)) {
      ["keydown", "keypress", "keyup"].forEach(tipo =>
        caixa.dispatchEvent(new KeyboardEvent(tipo, { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true })));
      tentativas.push("enter");
      ok = !!await aguardar(pronto, 1000);
    }
    if (!ok) {
      // O valor pode ter virado uma opção da lista sem ser escolhido: escolher.
      if (!menusAbertos(linha).length) await abrir(linha);
      const opcao = opcoesVisiveis(menusAbertos(linha)).find(o => igual(o.textContent, valor));
      if (opcao) { opcao.click(); tentativas.push("opcao"); ok = !!await aguardar(pronto, 800); }
    }
    if (!ok) diagnostico[campo] ??= `[tentou: ${tentativas.join(", ")}] ${depoisDeEscrever}`;
    await fecharMenus();
    return ok ? valor : null;
  }

  // Para o script e pede para você escolher o valor do campo, com borda vermelha e faixa no alto.
  // Devolve "escolheu", "pulou" ou "parar".
  async function pedirEscolha(sku, linha, campo, motivo) {
    await fecharMenus();
    linha.scrollIntoView({ block: "center" });
    const alvo = linha.querySelector(".col-10") || linha;
    const antesOutline = [alvo.style.outline, alvo.style.outlineOffset];
    alvo.style.outline = "4px solid #ff1744";
    alvo.style.outlineOffset = "4px";
    const tituloAntes = document.title;
    document.title = "⚠ Escolha: " + campo;

    let acao = null;
    document.getElementById("viquitor-faixa")?.remove();
    const faixa = document.createElement("div");
    faixa.id = "viquitor-faixa";
    Object.assign(faixa.style, {
      position: "fixed", top: "0", left: "0", right: "0", zIndex: "2147483647", background: "#c62828",
      color: "#fff", font: "15px/1.45 Arial, sans-serif", padding: "12px 16px", display: "flex",
      gap: "10px", alignItems: "center", flexWrap: "wrap", boxShadow: "0 2px 10px rgba(0,0,0,.45)",
    });
    const msg = document.createElement("div");
    msg.style.flex = "1 1 420px";
    msg.textContent = `${sku}: escolha o valor de "${campo}" na lista com a borda vermelha. ${motivo} ` +
      "Se o valor não estiver na lista, use \"Adicionar item\" no fim dela (o script grava como você faz). " +
      "Quando terminar, clique fora da lista para fechá-la: o script continua sozinho e repete essa escolha nos próximos anúncios.";
    faixa.append(msg);
    const botoes = [["Pular este campo", "pulou"], ["Parar o script", "parar"]];
    if (valoresAtuais(linha).length) botoes.unshift([`Manter "${valoresAtuais(linha).join(" + ")}"`, "manter"]);
    for (const [rotulo, valorAcao] of botoes) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = rotulo;
      Object.assign(b.style, { padding: "6px 12px", border: "0", borderRadius: "4px", cursor: "pointer",
        background: "#fff", color: "#c62828", fontWeight: "bold" });
      b.addEventListener("click", () => { acao = valorAcao; });
      faixa.append(b);
    }
    document.body.append(faixa);
    console.log(`Esperando você escolher "${campo}" em ${sku}...`);

    // Grava o que você faz (cliques, Enter e o menu depois de cada clique), para o script aprender
    // como funciona o "Adicionar item" da Shopee. Vai para o relatório, em "Gravação".
    const registro = [];
    let ultimoMenu = "";
    const descrever = el => !el?.tagName ? "?" :
      `<${el.tagName.toLowerCase()}${el.getAttribute("class") ? ` class="${el.getAttribute("class").slice(0, 90)}"` : ""}>` +
      norm(el.textContent).slice(0, 40);
    const ouvir = e => {
      if (faixa.contains(e.target) || registro.length > 60) return;
      if (e.type === "keydown" && !["Enter", "Escape", "Tab"].includes(e.key)) return;
      const t = e.target;
      registro.push(`${e.type}${e.type === "keydown" ? " " + e.key : ""}: ${descrever(t)} < ${descrever(t.parentElement)} < ${descrever(t.parentElement?.parentElement)}` +
        (e.type === "click" ? `\n      HTML: ${htmlCurto(t.parentElement || t, 450)}` : ""));
      setTimeout(() => {
        const menu = menusAbertos(linha)[0];
        // O "Adicionar item" fica no fim da lista: guarda o final do HTML do menu.
        const html = menu ? htmlCurto(menu, 1e6).slice(-3000) : "";
        if (html && html !== ultimoMenu && registro.length < 60) { ultimoMenu = html; registro.push(`MENU depois do ${e.type}: ${html}`); }
      }, 500);
    };
    const tiposOuvidos = ["mousedown", "click", "keydown"];
    tiposOuvidos.forEach(t => document.addEventListener(t, ouvir, true));

    const inicial = JSON.stringify(valoresAtuais(linha));
    const menuProprio = () => visivel(linha.querySelector(".eds-select .eds-popper"));
    while (!acao) {
      await espera(300);
      if (pararAgora) { acao = "parar"; break; }
      const agora = valoresAtuais(linha);
      if (JSON.stringify(agora) !== inicial && agora.length && !menuProprio()) {
        await espera(800);  // dá tempo de terminar de escolher
        if (!menuProprio() && valoresAtuais(linha).length) acao = "escolheu";
      }
    }
    await espera(600);
    tiposOuvidos.forEach(t => document.removeEventListener(t, ouvir, true));
    if (registro.length) gravacoes[campo] ??= registro.join("\n    ");
    faixa.remove();
    [alvo.style.outline, alvo.style.outlineOffset] = antesOutline;
    document.title = tituloAntes;
    return acao === "manter" ? "escolheu" : acao;
  }

  // Clica no "x" das etiquetas (campos de várias escolhas) cujo texto deveTirar(texto) aprovar.
  async function tirarEtiquetas(linha, deveTirar) {
    const tirados = [];
    for (const etiqueta of [...linha.querySelectorAll(".eds-selector--tag")]) {
      const texto = etiqueta.querySelector(".text")?.textContent || "";
      const x = etiqueta.querySelector(".delete-icon");
      if (x && deveTirar(texto)) {
        x.click();
        tirados.push(texto.trim());
        await espera(250);
      }
    }
    if (tirados.length) await fecharMenus();
    return tirados;
  }

  // Limpa um campo de lista: tira todas as etiquetas (várias escolhas) ou usa o "x" de limpar (uma escolha).
  async function limparCampo(linha) {
    await fecharMenus();
    if (ehMultiplo(linha)) await tirarEtiquetas(linha, () => true);
    else {
      const s = seletorDe(linha);
      if (s && valoresAtuais(linha).length) {
        mouse(s, ["mouseenter", "mouseover", "mousemove"]);  // o "x" aparece ao passar o mouse
        const x = await aguardar(() => s.querySelector(".eds-selector__clear-btn"), 500);
        if (x) { x.click(); await aguardar(() => !valoresAtuais(linha).length, 800); }
        if (valoresAtuais(linha).length && x) { mouse(x, ["mousedown", "mouseup", "click"]); await aguardar(() => !valoresAtuais(linha).length, 800); }
      }
    }
    await fecharMenus();
    return !valoresAtuais(linha).length;
  }

  // Escolhe a unidade (ML, L, G...) no seletorzinho ao lado de um campo de digitar (ex.: Tamanho Do Pacote).
  // A lista de unidades abre fora da linha do campo, então usa a mesma busca na página inteira do "Adicionar item".
  const unidadeAtual = linha => linha.querySelector(".listing-unit-input-unit .eds-selector__inner")?.textContent.trim() || "";
  async function escolherUnidade(linha, unidade) {
    const caixa = linha.querySelector(".listing-unit-input-unit");
    if (!caixa || !caixa.querySelector(".eds-selector")) return true;  // o campo não tem unidade
    if (igual(unidadeAtual(linha), unidade)) return true;
    await fecharMenus();
    const ok = await escolherUnidadeDaCaixa(caixa, unidade) || igual(unidadeAtual(linha), unidade);
    await fecharMenus();
    return ok || igual(unidadeAtual(linha), unidade);
  }

  async function preencherTexto(linha, valor) {
    const input = linha.querySelector("input.eds-input__input");
    if (!input) return null;
    if (input.value.trim() === valor) return "ok";
    escrever(input, valor);
    input.dispatchEvent(new Event("change", { bubbles: true }));
    input.blur();
    await espera(200);
    return input.value.trim() === valor ? "novo" : null;
  }

  const itens = [...document.querySelectorAll(".tools-product-list-item")].filter(i => i.querySelector(".parent-sku"));
  console.log(`Anúncios nesta página: ${itens.length}. Limite desta rodada: ${LIMITE}.`);
  const relatorio = [];
  const opcoesVistas = {};  // campo -> opções que a Shopee mostrou quando o valor não existia
  const diagnostico = {};   // campo -> HTML do menu quando "Adicionar um novo item" não funcionou
  const gravacoes = {};     // campo -> o que você fez quando o script pediu a sua escolha
  const precisouNovo = {};  // campo -> em quantos anúncios o valor teve de ser criado
  const falhasMarca = { n: 0 };
  const lote = {};          // campo -> já foi aplicado à página pelo "Sim" da Shopee
  const tentouLote = {};    // campo -> quantas vezes esperou a pergunta da Shopee
  const loteAplicado = [];  // para o relatório

  // Responde a pergunta de aplicar em massa da Shopee para o campo que acabou de ser editado.
  async function lotear(item, linhaCampo, porSku = false) {
    if (!USAR_LOTE || !linhaCampo) return;
    const rotulo = linhaCampo.querySelector(".attribute-name")?.textContent.trim() || "";
    if (!porSku && (lote[rotulo] || (tentouLote[rotulo] || 0) >= 2)) return;
    tentouLote[rotulo] = (tentouLote[rotulo] || 0) + 1;
    const caixa = item.closest(".product-list-item-box") || item.parentElement || document;
    const achar = () => [...caixa.querySelectorAll(".quick-batch"), ...document.querySelectorAll(".quick-batch")]
      .find(q => visivel(q) && igual(q.querySelector(".quick-batch-tip b")?.textContent || "", rotulo));
    const pergunta = await aguardar(achar, porSku ? 600 : 1500);
    if (!pergunta) return;
    const botao = [...pergunta.querySelectorAll("button")].find(b => norm(b.textContent) === (porSku ? "nao" : "sim"));
    if (!botao) return;
    botao.click();
    await aguardar(() => !pergunta.isConnected || !visivel(pergunta), 1500);
    if (!porSku) { lote[rotulo] = true; loteAplicado.push(rotulo.replace(/\?$/, "")); }
  }
  let mexidos = 0;
  let parar = false;
  let proximo = null;       // primeiro anúncio que ficou para a próxima rodada
  const deOutraColecao = [];  // SKUs da página que não são desta coleção (não mexidos)
  const ehDaColecao = sku => !PREFIXOS_SKU.length || PREFIXOS_SKU.some(p => sku.toUpperCase().startsWith(p.toUpperCase() + "-"));

  for (const [indice, item] of itens.entries()) {
    if (pararAgora) parar = true;
    if (parar) break;
    const sku = item.querySelector(".parent-sku .parent-sku-item")?.textContent.trim() || "?";
    if (!ehDaColecao(sku)) { deOutraColecao.push(sku); continue; }
    if (mexidos >= LIMITE) {
      // Acha o próximo anúncio que ainda não está completo, para dizer onde continuar.
      proximo = itens.slice(indice).map(i => i.querySelector(".parent-sku .parent-sku-item")?.textContent.trim())
        .find(s => s && ehDaColecao(s) && !memoria.feitos[s]) || null;
      break;
    }
    item.scrollIntoView({ block: "center" });
    (item.querySelector(".attribute-warpper") || item).scrollIntoView({ block: "center" });
    // Os campos só aparecem quando o anúncio entra na tela.
    const linhaBt = await aguardar(() => linhaDoCampo(item, "Bluetooth", false), 10000);
    if (!linhaBt && pararAgora) { parar = true; break; }
    if (!linhaBt) { relatorio.push({ sku, bluetooth: "campos não carregaram", preenchidos: [], faltaram: ["tudo"], pulados: [] }); continue; }

    const primeiroDaRodada = relatorio.length === 0;
    const linha = { sku, bluetooth: "", marca: "", tirados: "", preenchidos: [], faltaram: [], pulados: [], refeitos: [] };
    let mexeu = false;

    if (temValor(linhaBt, ["Não"])) linha.bluetooth = "já estava Não";
    else {
      linha.bluetooth = await selecionar(linhaBt, ["Não"], opcoesVistas, "Bluetooth") ? "Não" : "FALHOU"; mexeu = true;
      if (linha.bluetooth === "Não") await lotear(item, linhaBt);
    }

    const tirados = [];
    for (const l of item.querySelectorAll(".attribute-warpper .row"))
      tirados.push(...await tirarEtiquetas(l, t => VALORES_ERRADOS.some(v => igual(v, t))));
    const linhaMat = linhaDoCampo(item, "Material");
    if (linhaMat) tirados.push(...await tirarEtiquetas(linhaMat, t => ERRADOS_NO_MATERIAL.some(v => igual(v, t))));
    linha.tirados = tirados.join(", ");
    if (tirados.length) mexeu = true;

    const linhaMarca = linhaDoCampo(item, "Marca");
    if (!linhaMarca) linha.marca = "campo não achado";
    else if (temValor(linhaMarca, [MARCA])) linha.marca = `já estava ${MARCA}`;
    else if (falhasMarca.n >= 2) linha.marca = `não tentou (${MARCA} não apareceu nos primeiros)`;
    else if (await selecionar(linhaMarca, [MARCA], opcoesVistas, "Marca")) { linha.marca = MARCA; mexeu = true; await lotear(item, linhaMarca); }
    else { linha.marca = `${MARCA} não apareceu; ficou ${valoresAtuais(linhaMarca)[0] || "?"}`; falhasMarca.n++; }

    for (const cfg of CAMPOS) {
      if (pararAgora) parar = true;
      if (parar) break;
      const { campo, texto, unidade, novo = true, perguntar = false, ajuda = "" } = cfg;
      const l = linhaDoCampo(item, campo);
      if (!l) { linha.faltaram.push(`${campo} (campo não existe)`); continue; }
      if (memoria.pulados[campo]) { linha.pulados.push(campo); continue; }

      if (texto !== undefined) {
        const unidadeAntes = unidadeAtual(l);
        if (REFAZER && (!USAR_LOTE || primeiroDaRodada)) {
          const inp0 = l.querySelector("input.eds-input__input");
          if (inp0 && inp0.value) { escrever(inp0, ""); inp0.dispatchEvent(new Event("change", { bubbles: true })); await espera(200); linha.refeitos.push(campo); }
        }
        let r = await preencherTexto(l, texto);
        if (!r) {
          // Limpa e digita de novo, como pelo teclado.
          const inp = l.querySelector("input.eds-input__input");
          if (inp) {
            escrever(inp, ""); await espera(200);
            mouse(inp, ["mousedown", "mouseup", "click"]);
            await digitar(inp, texto);
            inp.dispatchEvent(new Event("change", { bubbles: true })); inp.blur(); await espera(250);
            if (inp.value.trim() === texto) { r = "novo"; linha.refeitos.push(campo); }
          }
        }
        let unidadeOk = !r || !unidade || await escolherUnidade(l, unidade);
        if (!unidadeOk) { await espera(300); unidadeOk = await escolherUnidade(l, unidade); }
        const trocouUnidade = unidade && unidadeOk && !igual(unidadeAntes, unidade);
        if (r && !unidadeOk) {
          // Nunca deixar o número com a unidade errada (ex.: 320 L em vez de 320 ML): apaga o número.
          const inp = l.querySelector("input.eds-input__input");
          if (inp) { escrever(inp, ""); inp.dispatchEvent(new Event("change", { bubbles: true })); inp.blur(); }
          linha.faltaram.push(`${campo} (não deu para escolher ${unidade}; ficou "${unidadeAtual(l)}", o número foi apagado para não ficar errado)`);
          mexeu = true;
        } else if (r === "novo" || trocouUnidade) {
          linha.preenchidos.push(`${campo}=${texto}${unidade ? " " + unidade : ""}${trocouUnidade ? ` (unidade era ${unidadeAntes || "vazia"})` : ""}`);
          mexeu = true;
          await lotear(item, l);
        }
        if (!r) linha.faltaram.push(campo);
        continue;
      }

      // Campo por SKU (Estampa): usa a linha da caneca e ignora a escolha guardada.
      const daTabela = cfg.porSku?.[sku];
      const guardada = daTabela || cfg.fixo ? null : memoria.escolhas[campo];
      const valores = daTabela ? daTabela.map(v => [v]) : guardada ? guardada.map(v => [v]) : (cfg.valores || []);
      const multiplo = ehMultiplo(l);
      const valoresAntes = JSON.stringify(valoresAtuais(l));
      let precisaDeVoce = perguntar && !guardada;
      let motivo = ajuda;

      // Pode criar se o campo permite, ou se o valor é uma escolha sua (você mesmo já o criou antes).
      const podeCriar = novo || !!guardada;
      memoria.criar ??= {};
      // Coloca os valores combinados. Devolve null se deu certo, ou o motivo da falha.
      // semAtalho: procura primeiro na lista e só depois usa o "Adicionar item".
      const colocar = async semAtalho => {
        if (multiplo && SO_VALORES_DA_TABELA) {
          const permitidos = valores.flat();
          const fora = await tirarEtiquetas(l, t => !permitidos.some(p => igual(p, t)));
          if (fora.length) { linha.tirados += (linha.tirados ? ", " : "") + fora.join(", "); mexeu = true; }
        }
        for (const nomes of (multiplo ? valores : valores.slice(0, 1))) {
          if (temValor(l, nomes)) continue;
          if (multiplo && valoresAtuais(l).length >= 5) return "O campo já tem 5 valores.";
          // Mais rápido: valor que já precisou ser criado antes vai direto ao "Adicionar item".
          const jaCriado = (memoria.criar[campo] || []).some(v => igual(v, nomes[0]));
          const direto = !semAtalho && podeCriar && (jaCriado || (!daTabela && (precisouNovo[campo] || 0) >= 2));
          let escolhido = direto ? null : await selecionar(l, nomes, opcoesVistas, campo);
          if (!escolhido && podeCriar && await adicionarNovo(l, nomes[0], diagnostico, campo)) {
            escolhido = `${nomes[0]} (criado)`;
            precisouNovo[campo] = (precisouNovo[campo] || 0) + 1;
            if (!jaCriado) { (memoria.criar[campo] ??= []).push(nomes[0]); guardar(); }
            delete opcoesVistas[campo];
          }
          if (!escolhido && direto) escolhido = await selecionar(l, nomes, opcoesVistas, campo);
          if (escolhido) { linha.preenchidos.push(`${campo}=${escolhido}`); mexeu = true; }
          else return `"${nomes[0]}" não existe na lista` + (podeCriar ? " e não deu para criar." : ".") + " " + ajuda;
        }
        return null;
      };

      const limparAntes = REFAZER && !precisaDeVoce && (!USAR_LOTE || primeiroDaRodada || !!cfg.porSku);
      if (limparAntes && valoresAtuais(l).length) {
        const limpou = await limparCampo(l);  // campo de uma escolha que não limpa: o valor é conferido igual
        mexeu = true;
        if (limpou && !cfg.porSku) linha.refeitos.push(campo);
      }
      if (!precisaDeVoce) {
        let falha = await colocar(false);
        // Deu problema: limpa o campo e refaz do zero (lista, depois "Adicionar item"), até 2 vezes.
        for (let vez = 1; falha && vez <= 2 && !pararAgora; vez++) {
          await limparCampo(l);
          mexeu = true;
          await espera(300 * vez);
          falha = await colocar(true);
          if (!falha) linha.refeitos.push(campo);
        }
        if (falha) { precisaDeVoce = true; motivo = falha + " (o script já limpou o campo e tentou de novo 2 vezes)"; }
      }

      if (precisaDeVoce) {
        const acao = await pedirEscolha(sku, l, campo, motivo.trim());
        if (acao === "escolheu") {
          memoria.escolhas[campo] = valoresAtuais(l);
          guardar();
          linha.preenchidos.push(`${campo}=${valoresAtuais(l).join(" + ")} (você escolheu)`);
          mexeu = true;
        } else if (acao === "pulou") {
          memoria.pulados[campo] = true;
          guardar();
          linha.pulados.push(campo);
        } else {
          parar = true;
          linha.faltaram.push(campo);
        }
      }
      if (!parar && (limparAntes || JSON.stringify(valoresAtuais(l)) !== valoresAntes)) await lotear(item, l, !!cfg.porSku);
    }

    // Aviso vermelho que a Shopee mostra no anúncio (ex.: "Especificações inválidas").
    await espera(300);
    linha.aviso = (item.closest(".product-list-item-box") || item)
      .querySelector(".item-validate-error .eds-alert-title")?.textContent.trim() || "";
    // Quais campos a Shopee marca como errados (mensagem embaixo do campo ou campo com classe de erro).
    linha.invalidos = [];
    for (const row of item.querySelectorAll(".attribute-warpper .row")) {
      const nome = norm(row.querySelector(".attribute-name")?.textContent || "").replace(/^\*\s*/, "");
      const msgs = [...row.querySelectorAll("[class*='error'], [class*='invalid'], [class*='danger']")]
        .filter(visivel).map(e => e.textContent.trim()).filter(t => t && t.length < 150);
      const marcado = row.querySelector(".eds-form-item--error, .is-error, .has-error, .eds-selector--error, .eds-input--error");
      if (msgs.length || marcado) linha.invalidos.push(`${nome}${msgs.length ? ` ("${[...new Set(msgs)].join(" / ")}")` : ""}`);
    }

    const btOk = linha.bluetooth === "Não" || linha.bluetooth === "já estava Não";
    if (btOk && !linha.faltaram.length && !parar) memoria.feitos[sku] = new Date().toISOString().slice(0, 16).replace("T", " ");
    else delete memoria.feitos[sku];
    guardar();

    relatorio.push(linha);
    if (mexeu) { mexidos++; await espera(200 + Math.random() * 300); }
  }

  if (pararAgora) parar = true;
  botaoParar.remove();
  await fecharMenus();
  console.table(relatorio.map(l => ({ ...l, preenchidos: l.preenchidos.join("; "), faltaram: l.faltaram.join("; "), pulados: l.pulados.join("; ") })));

  const totalFeitos = Object.keys(memoria.feitos).length;
  if (parar && relatorio.length) proximo = relatorio[relatorio.length - 1].sku;
  const incompletos = relatorio.filter(l => l.faltaram.length).map(l => l.sku);
  const texto = [
    `Script de atributos ${VERSAO_SCRIPT}, coleção ${COLECAO}.` + (REFAZER ? " Modo REFAZER (limpou os campos e colocou de novo)." : ""),
    `Anúncios mexidos nesta rodada: ${mexidos} (limite ${LIMITE === Infinity ? "todos" : LIMITE}; ${itens.length} anúncios na página).` + (parar ? " PARADO POR VOCÊ." : ""),
    `Tempo: ${Math.round((Date.now() - inicio) / 1000)} s` + (mexidos ? ` (${Math.round((Date.now() - inicio) / 1000 / mexidos)} s por anúncio mexido).` : "."),
    ...(deOutraColecao.length ? [`Fora da coleção ${COLECAO} (não mexidos): ${deOutraColecao.join(", ")}.`] : []),
    ...(loteAplicado.length ? [`Aplicado a toda a página pelo "Sim" da Shopee: ${loteAplicado.join(", ")}.`] : []),
    `Anúncios completos guardados neste navegador: ${totalFeitos}.` +
      (proximo ? ` Próximo da fila nesta página: ${proximo}.`
        : incompletos.length ? ` Ficaram incompletos: ${incompletos.join(", ")}.`
        : " Todos os anúncios desta página estão completos."),
    "",
    ...relatorio.map(l => `${l.sku}: Bluetooth ${l.bluetooth}; Marca ${l.marca}` +
      (l.preenchidos.length ? `; preencheu: ${l.preenchidos.join(", ")}` : "; nada novo (já estava completo)") +
      (l.tirados ? `; tirou: ${l.tirados}` : "") +
      (l.pulados.length ? `; pulados: ${l.pulados.join(", ")}` : "") +
      (l.refeitos?.length ? `; limpou e refez: ${l.refeitos.join(", ")}` : "") +
      (l.faltaram.length ? `; FALTARAM: ${l.faltaram.join(", ")}` : "") +
      (l.aviso ? `; AVISO DA SHOPEE: ${l.aviso}` : "") +
      (l.invalidos?.length ? `; CAMPOS QUE A SHOPEE MARCOU: ${l.invalidos.join(", ")}` : "")),
    "",
    "Escolhas guardadas (o script repete nos próximos anúncios):",
    ...(Object.keys(memoria.escolhas).length || Object.keys(memoria.pulados).length
      ? [...Object.entries(memoria.escolhas).map(([c, v]) => `- ${c}: ${v.join(" + ")}`),
         ...Object.keys(memoria.pulados).map(c => `- ${c}: pular`)]
      : ["(nenhuma)"]),
    ...(Object.keys(opcoesVistas).length
      ? ["", "Opções que a Shopee mostrou nos campos em que o valor não existia:",
         ...Object.entries(opcoesVistas).map(([campo, ops]) => `- ${campo}: ${ops.join(" | ")}`)]
      : []),
    ...(Object.keys(diagnostico).length
      ? ["", "Diagnóstico (\"Adicionar um novo item\" não funcionou):",
         ...Object.entries(diagnostico).map(([campo, html]) => `- ${campo}: ${html}`)]
      : []),
    ...(Object.keys(gravacoes).length
      ? ["", "Gravação (o que você fez à mão quando o script pediu):",
         ...Object.entries(gravacoes).map(([campo, passos]) => `- ${campo}:\n    ${passos}`)]
      : []),
  ].join("\n");
  console.log(texto);
  let copiado = false;
  try { if (typeof copy === "function") { copy(texto); copiado = true; } } catch (e) {}
  console.log("Confira os anúncios na tela e clique em \"Salvar todos\" antes de mudar de página." +
    (copiado ? "\nO relatório acima já foi copiado: é só colar (Ctrl+V) na conversa." : ""));
})();
