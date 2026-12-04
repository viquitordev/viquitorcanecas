# Formato do colecao.json e do padrao.json

## shopee/colecoes/<id>/colecao.json

```json
{
  "id": "natal-2026",
  "nome": "Natal 2026",
  "padrao": "caneca-porcelana-320ml",
  "prefixo_sku": "NAT26",
  "digitos": 3,
  "pasta_fotos": "catalogo/natal-2026",
  "textos": {
    "tipo_titulo": "Caneca de Natal",
    "chamada": "Caneca de Natal",
    "emoji": "🎄",
    "catalogo": "Catálogo de Natal 2026",
    "despedida": "Boas compras e um Feliz Natal!"
  },
  "atributos": { "estampa_padrao": ["Natal"] },
  "contextos": [
    { "id": "papai-noel", "nome": "Papai Noel", "texto": "O Papai Noel é a cara do Natal! …" },
    { "id": "moldura-para-foto", "nome": "Moldura para foto", "foto": true, "texto": "…" }
  ],
  "artes": [
    {"n": 1, "nome": "Papai Noel de Boia Ho Ho Ho Fundo Quadriculado", "contexto": "papai-noel", "estampas": ["Papai Noel", "Frase de Natal", "Xadrez / Quadriculada"], "enviado_shopee": "2026-12-03"}
  ]
}
```

| Campo | Obrigatório | Significado |
|---|---|---|
| `id` | sim | Igual ao nome da pasta |
| `padrao` | sim | Pasta em `shopee/padroes/` |
| `prefixo_sku`, `digitos` | sim | SKU = `PREFIXO-NNN` |
| `pasta_fotos` | sim | Dentro de `catalogo/` |
| `textos` | sim | Variáveis do título e da descrição (ver `titulo-e-descricao.md`); `tipo_titulo` e `catalogo` são obrigatórios |
| `atributos.estampa_padrao` | não | Estampa usada quando a arte não tem `estampas` |
| `contextos[]` | sim | `id`, `nome`, `texto`; `foto: true` muda o passo 2; `estampas` (opcional) pré-preenche as artes novas do contexto |
| `artes[]` | sim | Uma linha por arte |
| `artes[].n` | sim | Número da arte; único, nunca reutilizado |
| `artes[].nome` | sim | Vira o título e a descrição |
| `artes[].contexto` | sim | `id` de um contexto |
| `artes[].estampas` | recomendado | 1 a 3 valores curtos para o atributo Estampa |
| `artes[].texto` | não | Substitui o `texto` do contexto nesta arte |
| `artes[].textos` | não | Substitui qualquer variável nesta arte |
| `artes[].enviado_shopee` | — | Data do envio (AAAA-MM-DD); preencha com `marcar-enviados.js` |
| `artes[].revisar` | — | Posto pelo `nomear-artes.js`; apague depois de escrever o nome |
| `artes[].origem` | — | Arquivo de origem na pasta de entrada (só para rastrear) |

As ferramentas gravam o arquivo com uma arte por linha. Ao editar à mão, mantenha o JSON válido e rode o `validar-colecao.js`.

## shopee/padroes/<padrao>/

- `padrao.json`:
  - `titulo`: modelo do título;
  - `textos`: variáveis padrão, como `garantia_texto`, `passo_2_com_foto` e `passo_2_sem_foto`;
  - `fotos`: sufixo e coluna de cada foto;
  - `planilha`: modelo, aba, primeira linha, colunas da arte e `constantes` por chave de coluna;
  - `atributos`: tudo o que o script de atributos usa.
- `descricao.txt`: modelo da descrição.

Para um produto novo (por exemplo, uma caneca de 450 ml ou uma xícara), copie a pasta, mude o que for diferente e aponte a coleção para o novo `padrao`. Os atributos têm o formato:

```json
{ "campo": "Nome exato do campo na Shopee", "valores": [["Opção", "outro nome da mesma opção"]], "novo": true, "fixo": false, "perguntar": false, "nota": "comentário que vai para o script" }
```

- `texto` e `unidade` são para campos de digitar.
- `porSku: true` marca o campo que vem das estampas da coleção.
