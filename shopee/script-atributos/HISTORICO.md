# Histórico do script de atributos

O script de console que preenche a especificação dos rascunhos na Ferramenta dos Atributos da Shopee (`seller.shopee.com.br/portal/tools/list/unpublished`). O modelo versionado é `modelo-preencher-atributos.js`; o script de cada coleção é gerado a partir dele por `shopee/ferramentas/gerar-script-atributos.js`.

Ao mudar o modelo: suba o número na linha `// Modelo vN`, registre a mudança aqui, gere de novo o script das coleções em andamento e teste com 1 anúncio antes de rodar em lote.

| Versão | Data | O que mudou |
|---|---|---|
| v11.1 | 04/12/2026 | Modo `refazer` mais rápido: os campos de texto (Tamanho Do Pacote) só são limpos no 1º anúncio da rodada, porque o "Sim" da Shopee já os espalha pela página. Nos outros anúncios, só a Estampa é limpa e refeita. |
| v11 | 04/12/2026 | Tamanho Do Pacote: a unidade (ML) é escolhida na lista que abre fora da linha do campo, e a unidade é conferida mesmo quando o número já está certo. Se não der para escolher ML, o número é apagado (nunca fica 320 L). Modo `refazer` (ou `refazer 20`): limpa os campos e coloca de novo os valores combinados; no 1º anúncio da rodada limpa todos, e o "Sim" da Shopee espalha pela página; nos outros, limpa a Estampa e os campos de texto e confere o resto. |
| v10 | 04/12/2026 | Modelo genérico: a configuração (marca, campos, estampas por SKU) vem do `padrao.json` e do `colecao.json`. Só mexe nos SKUs do prefixo da coleção; os de outras coleções aparecem no relatório como "fora da coleção". Relatório mostra a versão e a coleção. |
| v9 | 04/12/2026 | Antes de parar num campo com problema, limpa o campo e refaz do zero (lista primeiro, depois "Adicionar item"), até 2 vezes. Botão vermelho fixo "⏹ Parar script". |
| v8 | 04/12/2026 | Modo lote: responde "Sim" à pergunta da Shopee de aplicar o mesmo valor à página (campos comuns) e "Não" na Estampa. Aceita "tudo". Pausa entre anúncios de 0,2 a 0,5 s. |
| v7 | 04/12/2026 | Capacidade: escolhe a unidade ml antes de digitar, procurando a lista na página inteira; tira valores errados como 320L. Guarda em `memoria.criar` os valores que precisaram ser criados, para ir direto ao "Adicionar item". Tempo por anúncio no relatório. Campos `fixo` (Garantia e Capacidade) e Estampa por SKU. |
| v6 | 04/12/2026 | "Adicionar um novo item" automático: digita com `execCommand("insertText")` (eventos confiáveis) com a caixa em foco, espera o ✓ ser liberado e confirma. Funcionou na Shopee real (NAT26-113). |
| v5 | 04/12/2026 | Grava os cliques do usuário quando ele adiciona à mão (seção "Gravação") e lista os campos que a Shopee marca como inválidos. |
| v4 | 04/12/2026 | Para e espera o usuário escolher quando não consegue (borda vermelha no campo e faixa no alto); guarda escolhas e progresso no `localStorage` (`viquitor-atributos-shopee`). |
| v1–v3 | 03/12/2026 | Bluetooth "Não", marca, valores errados que a Shopee pôs sozinha (bobbie goods, Plástico) e os primeiros campos da tabela. |

## Comportamento que não pode mudar sem combinar com o usuário

- Nunca clica em "Salvar todos", não publica e não troca de página.
- Roda só quando o usuário cola no Console; o Claude não opera o site da Shopee.
- Capacidade de Volume só 320 ml; Tamanho Do Pacote 320 ML; nunca litros.
- Garantia: "Sem garantia" nos dois campos (decisão de 04/12/2026, "inicialmente").
- Estampa por arte, valores curtos (até 20 caracteres; 37 deram erro na Shopee).
