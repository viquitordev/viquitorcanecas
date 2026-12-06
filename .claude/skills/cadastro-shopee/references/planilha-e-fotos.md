# Fotos no GitHub e planilha da Shopee

## Fotos no GitHub

A Shopee lê as fotos pela URL. As fotos ficam no repositório `viquitordev/viquitorcanecas`, em `catalogo/<id>/`, e a URL usada é a `url_raw`:

```
https://raw.githubusercontent.com/viquitordev/viquitorcanecas/main/catalogo/<id>/<arquivo>
```

Depois de cada push na `main`, o GitHub Actions (`.github/workflows/update-urls.yml`) roda `scripts/generate_urls.py` e grava `urls/index.csv`, separado por `;`, com as colunas `pasta`, `arquivo`, `url_pages`, `url_raw`, `url_cdn`, `tamanho_kb` e `avisos`. O `gerar-planilha.js` só usa fotos que estão nesse índice, o que prova que elas chegaram ao GitHub.

Passo a passo (o Claude prepara e o usuário confirma):

1. Rode `validar-colecao.js` sem erros.
2. Faça `git checkout -b colecao/<id>`, se estiver na `main`. Dê `git add catalogo/<id> shopee/colecoes/<id>` e crie o commit.
3. **Peça confirmação** e faça o push. As fotos precisam estar na `main` para a URL `.../main/...` funcionar. Por isso, faça o merge do PR na `main` (o usuário aprova) ou o push direto na `main`, se o usuário pedir.
4. Espere o Actions terminar (`gh run list --workflow update-urls.yml`) e rode `git pull`.
5. Rode `node shopee/ferramentas/validar-colecao.js --colecao <id> --urls`. Ele deve terminar sem erros.

Cuidados:

- O push com cerca de 200 MB de fotos demora. Rode em segundo plano.
- Quem muda a visibilidade do repositório é o usuário, no GitHub: Settings > General > Danger Zone > Change visibility. Ele deixa público só durante o envio da planilha. Se o usuário pedir para o Claude fazer isso com `gh repo edit --visibility public --accept-visibility-change-consequences`, peça confirmação antes, e de novo para voltar a privado.

## Planilha (modelo básico de Adicionar em Massa)

- O modelo fica em `shopee/modelos/planilha-basica-shopee.xlsx`. É o arquivo baixado da Central do Vendedor, e a célula D2 tem o id da loja.
- As colunas são achadas pela chave da linha 1 da aba "Modelo" (por exemplo `ps_product_name|1|0` vira `ps_product_name`). Se a Shopee mudar a ordem das colunas, não é preciso mudar o código.
- Os dados começam na linha 7 (`primeira_linha`). As linhas 1 a 6 do modelo ficam intactas, com validações e estilos.

| Coluna (chave) | Valor |
|---|---|
| `ps_product_name` | título |
| `ps_product_description` | descrição |
| `ps_sku_parent_short` | SKU |
| `ps_item_cover_image` | URL da capa (`-1-capa`) |
| `ps_item_image_1` | URL da exibição (`-2-exibicao`) |
| demais | `padrao.json` > `planilha.constantes` (categoria 101240, preço 34,99, estoque 8, peso 0,35 kg, caixa 15x12x12 cm, Correios "Ligado", prazo 4, NCM 69111010, CFOP 5102/6102, CEST 1400700 e outros) |

Comandos:

```
node shopee/ferramentas/gerar-planilha.js --colecao <id> --numeros 1-2     # teste com 2 anúncios
node shopee/ferramentas/gerar-planilha.js --colecao <id>                   # todas as artes não enviadas
```

- A saída vai para `shopee/saida/<id>/shopee-<id>-<N>-anuncios-<ini>-a-<fim>.xlsx`, pasta fora do git. Ela não sobrescreve arquivos (para isso existe `--sobrescrever`).
- `--sem-indice` monta a URL pelo remote do git, sem exigir o índice. Use só para conferir, nunca para enviar.
- `--forcar` inclui artes já enviadas. Use **só** se o usuário confirmar que apagou os rascunhos desses SKUs na Shopee.

Depois de gerar:

1. Entregue o arquivo ao usuário.
2. O usuário envia primeiro a planilha de teste. Confira com ele se as 2 fotos apareceram no rascunho.
3. Ele envia o resto.
4. Quando ele confirmar cada envio, rode `marcar-enviados.js --colecao <id> --numeros <faixa>` e faça o commit do `colecao.json`.
5. O usuário volta o repositório a privado.

## Conferência feita com Natal 2026

A planilha gerada pelo `gerar-planilha.js` para NAT26-003 a 136 foi comparada célula a célula com a planilha enviada à Shopee em 03/12/2026 (`shopee-natal-2026-134-anuncios-003-a-136-garantia-3-dias.xlsx`). As 3.350 células eram iguais em valor, tipo e estilo. Depois disso, a linha "Tipo de Garantia" saiu do modelo da descrição (decisão de 04/12/2026); por isso, uma planilha gerada hoje difere da enviada só nessa linha.
