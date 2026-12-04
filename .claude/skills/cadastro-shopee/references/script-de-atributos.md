# Script de atributos (especificação)

## O que é

É um script de console que o usuário cola no Firefox (F12 > Console) na Ferramenta dos Atributos da Shopee (`seller.shopee.com.br/portal/tools/list/unpublished`, 50 rascunhos por página). Ele preenche a especificação de cada rascunho da coleção. Ele nunca clica em "Salvar todos", não publica e não troca de página.

- O modelo versionado fica em `shopee/script-atributos/modelo-preencher-atributos.js`, com histórico em `HISTORICO.md`.
- Os valores vêm de `padrao.json` > `atributos` (marca, campos, valores errados a tirar) e do `colecao.json` (prefixo, estampas por arte, `estampa_padrao`).
- O script gerado fica em `shopee/colecoes/<id>/preencher-atributos.js` e entra no git. Não edite esse arquivo: gere de novo.

```
node shopee/ferramentas/gerar-script-atributos.js --colecao <id>
```

## Como o usuário roda

1. Abra a página de rascunhos, F12, aba Console. Cole o conteúdo do arquivo e aperte Enter.
2. Na pergunta, responda:
   - `1` na primeira vez, para testar;
   - depois `20`;
   - depois `tudo`;
   - `refazer` (ou `refazer 20`) para limpar os campos e colocar tudo de novo;
   - `zerar` para apagar a memória do navegador.
3. O botão vermelho "⏹ Parar script", no alto à direita, para a qualquer momento e gera o relatório.
4. Se o script parar com uma faixa vermelha, o usuário escolhe na lista da própria Shopee e clica em Continuar ou Pular. A escolha fica guardada.
5. No fim, o relatório já está copiado: o usuário cola na conversa. Ele confere a página e clica em "Salvar todos" antes de ir para a próxima página.

Velocidade: o modo lote responde "Sim" à pergunta da Shopee "Aplique o mesmo valor de atributo … a outro produto nesta página?". Assim, o primeiro anúncio preenche a página inteira nos campos comuns, e os outros anúncios só recebem a Estampa (cerca de 6 s cada). Não dá para fazer "20 de uma vez" de outro jeito: o "Sim" da Shopee vale para a página toda, e a Estampa muda por arte.

## Campos (caneca 320 ml)

| Campo | Valor |
|---|---|
| Contém Bluetooth… | Não (obrigatório; sem ele o rascunho não publica) |
| Marca | Livesub (se não existir na lista, fica "Sem marca") |
| País de Origem | Brasil |
| Duração e Tipo de Garantia | Sem garantia (`fixo`) |
| Funcionalidades | Resistente ao calor, Seguro na geladeira, Seguro para micro-ondas |
| Material | Porcelana; tira "Plástico" |
| Estampa | Por arte (`ESTAMPA_POR_SKU`); a Shopee responde "Não" ao lote |
| Estilo | Personalizado |
| Capacidade de Volume | 320ml (`fixo`; nunca 320L) |
| Tipos de Copos… | Canecas |
| Tipo de Copo | Caneca |
| Número de Pedaços / Quantidade por Pacote / Quantidade da embalagem | 1 |
| Produto personalizado | Sim |
| Cup/Saucer Type | Caneca sem pires |
| Tamanho Do Pacote | 320 com a unidade ML (se a unidade não puder ser ML, o número é apagado) |
| BPA Free | O script pergunta; só "Sim" se o fornecedor confirmar |
| Número de Registro da FDA | Vazio de propósito |

Valores tirados de qualquer campo: "bobbie goods" e "cartoon figures" (marca de terceiros que a Shopee pôs sozinha).

## Detalhes da página que o script usa (eds/Vue)

- Item: `.tools-product-list-item` dentro de `.product-list-item-box`. SKU: `.parent-sku .parent-sku-item`.
- Linhas: `.attribute-warpper .row`, com o rótulo em `.attribute-name`.
- Seletor: `.eds-select .eds-selector`. Menu: `.eds-popper`. Opções: `.eds-option`. Etiquetas: `.eds-selector--tag .text` e `.delete-icon`. Para limpar: `.eds-selector__clear-btn`.
- "Adicionar um novo item": `.eds-option-add` > `.eds-option-add__text`. Dentro, a caixa "Inserir" (até 80 caracteres), o ✓ `.eds-option-add__add-confirm-icon` e o fechar `.eds-option-add__add-close-icon`.
  - O ✓ só é liberado com a caixa em foco e digitação confiável (`document.execCommand("insertText")`).
- Unidade (L / ml / ML): `.listing-unit-input-unit`. A lista de unidades abre **fora** da linha, no fim da página. Procure em `document`.
- Lote: `.quick-batch`, com o rótulo em `.quick-batch-tip b` e os botões `.quick-batch-btn` (Sim / Não).
- Aviso do anúncio: `.item-validate-error .eds-alert-title`.
- Memória: `localStorage["viquitor-atributos-shopee"]` = `{ escolhas, pulados, feitos, criar }`.

## Como testar uma mudança no modelo

Não teste na Shopee real com automação. Monte uma página simulada a partir do HTML que o usuário colar (Ctrl+U, ou copiando o elemento) e sirva em `127.0.0.1`. Rode o script pelo navegador embutido, com `prompt` e `copy` substituídos. Depois peça ao usuário um teste com 1 anúncio e o relatório.

## Leitura do relatório

- `preencheu`: o que mudou. `(criado)` = veio do "Adicionar item".
- `tirou`: valores errados removidos.
- `limpou e refez`: campos que foram limpos e preenchidos de novo.
- `FALTARAM`: campos que não ficaram certos. Diz o motivo.
- `AVISO DA SHOPEE` e `CAMPOS QUE A SHOPEE MARCOU`: o que a Shopee diz estar errado.
- `Fora da coleção`: SKUs de outras coleções na mesma página (não mexidos). Atenção: o "Sim" do lote vale para a página toda, então não misture na mesma página coleções de tipos de produto diferentes.
- `Diagnóstico` e `Gravação`: HTML para corrigir o script quando a Shopee muda a página.
