# viquitorcanecas

Repositório central das fotos e imagens da Viquitor Canecas.
Cada arquivo tem uma URL pública estável, listada automaticamente em [`urls/index.csv`](urls/index.csv).

## Estrutura

```
<tipo>/<colecao-ano>/<arquivo>
```

As pastas dizem **o que a imagem é**, nunca **onde ela será usada**. Shopee, TikTok Shop, Mercado Livre ou qualquer outro canal não viram pasta: a mesma foto serve a todos.

| Pasta | Conteúdo |
|---|---|
| `catalogo/natal-2026/` | Fotos dos produtos: `NAT26-NNN-1-capa.png` (caneca com a arte aplicada) e `NAT26-NNN-2-exibicao.png` (exibição da arte). O número depois do código é a ordem no anúncio (1 = capa) |
| `social/` | Posts, capas e stories (uma pasta por campanha, ex.: `social/natal-2026/`) |
| `marca/` | Logo, fundos e identidade visual |
| `scripts/` | Script que gera o índice de URLs |
| `urls/` | Índice gerado pela automação. Não editar à mão |

Nova coleção ou campanha? Basta criar a pasta e colocar os arquivos. O índice acompanha sozinho.

## Como adicionar fotos (dia a dia)

1. Copie os arquivos para a pasta certa, ex.: `catalogo/natal-2026/`.
2. No GitHub Desktop, escreva uma mensagem curta e clique em **Commit to main**.
3. Clique em **Push origin**.
4. Em cerca de 1 minuto, `urls/index.csv` é atualizado. Clique em **Fetch origin** (ou **Pull origin**) para baixá-lo, ou abra o arquivo no site do GitHub.

## URLs

Cada linha do `urls/index.csv` traz três formas da mesma URL:

| Coluna | Formato | Quando usar |
|---|---|---|
| `url_pages` | `https://viquitordev.github.io/viquitorcanecas/<pasta>/<arquivo>` | Padrão. Exige o GitHub Pages ligado (configuração única abaixo) |
| `url_raw` | `https://raw.githubusercontent.com/viquitordev/viquitorcanecas/main/<pasta>/<arquivo>` | Funciona assim que o repositório é público |
| `url_cdn` | `https://cdn.jsdelivr.net/gh/viquitordev/viquitorcanecas@main/<pasta>/<arquivo>` | Alternativa com cache |

O CSV usa `;` como separador e abre direto no Excel. A coluna `avisos` aponta nomes fora do padrão e imagens acima de 2 MB.

## Regras para os arquivos

- **Nome:** só letras, números, hífen, ponto e sublinhado. Sem espaços nem acentos.
- **Nunca renomeie ou mova** um arquivo já usado em anúncio: a URL muda e a foto some do anúncio.
- **Tamanho:** até 2 MB por imagem. É o limite da Shopee, o mais baixo que usamos, e assim a mesma foto serve em qualquer canal.
- **Formato:** PNG ou JPG. Para fotos, JPG a 85% fica de 3 a 5 vezes menor e mantém o repositório leve.
- **Anúncios:** a Shopee não aceita a mesma imagem em dois anúncios. Mantenha uma foto por anúncio e confira a regra de cada canal.
- **Tamanho do repositório:** o GitHub recomenda ficar abaixo de 1 GB. Acompanhe em Settings.

## Configuração única (primeira vez)

1. Primeiro envio: no GitHub Desktop, **Commit to main** e depois **Push origin** (leva alguns minutos por causa das fotos).
2. No site do GitHub, confirme que o repositório é **público** (Settings > General > Danger Zone > Change visibility). Sem isso, as URLs não abrem para os canais de venda.
3. Em **Add file > Create new file**, use o nome `.github/workflows/update-urls.yml`, cole o conteúdo do arquivo de automação e faça o commit.
4. Em **Settings > Pages > Build and deployment**, em *Source* escolha **Deploy from a branch**, branch **main**, pasta **/ (root)** e salve.
5. Em **Actions**, confirme que o fluxo "Atualizar índice de URLs" rodou com sucesso.
