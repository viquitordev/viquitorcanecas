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
| `shopee/` | Cadastro na Shopee: coleções (`colecao.json`), padrões de produto, modelo da planilha, ferramentas e script de atributos. Ver [`shopee/README.md`](shopee/README.md) |
| `.claude/skills/cadastro-shopee/` | Habilidade do Claude Code com o fluxo completo e as regras do cadastro |
| `entrada/` | Fotos novas antes de numerar (fora do git) |
| `urls/` | Índice gerado pela automação. Não editar à mão |
| `.github/workflows/` | Automação que roda o script a cada envio e salva o índice |

Nova coleção ou campanha? Basta criar a pasta e colocar os arquivos. O índice acompanha sozinho.

Para uma coleção que vai para a Shopee, use o fluxo de [`shopee/README.md`](shopee/README.md): ele numera as fotos no padrão `PREFIXO-NNN-1-capa.png` / `-2-exibicao.png`, gera a planilha de cadastro em massa e o script de atributos.

## Como adicionar fotos (dia a dia)

1. Copie os arquivos para a pasta certa, ex.: `catalogo/natal-2026/`.
2. No GitHub Desktop, escreva uma mensagem curta e clique em **Commit to main**.
3. Clique em **Push origin**.
4. Em cerca de 1 minuto, `urls/index.csv` é atualizado. Clique em **Fetch origin** (ou **Pull origin**) para baixá-lo, ou abra o arquivo no site do GitHub.

## URLs

Cada linha do `urls/index.csv` traz três formas da mesma URL:

| Coluna | Formato | Quando usar |
|---|---|---|
| `url_raw` | `https://raw.githubusercontent.com/viquitordev/viquitorcanecas/main/<pasta>/<arquivo>` | **Padrão**, usada nas planilhas da Shopee. Abre só enquanto o repositório está público |
| `url_pages` | `https://viquitordev.github.io/viquitorcanecas/<pasta>/<arquivo>` | Não usada hoje. Exige o GitHub Pages ligado, o que no plano gratuito pede repositório público o tempo todo |
| `url_cdn` | `https://cdn.jsdelivr.net/gh/viquitordev/viquitorcanecas@main/<pasta>/<arquivo>` | Não usada hoje. Só funciona com repositório público e guarda cópia em cache |

O CSV usa `;` como separador e abre direto no Excel. A coluna `avisos` aponta nomes fora do padrão e imagens acima de 2 MB.

## Privacidade

O repositório fica **privado**. Ele só fica **público** durante o envio de uma planilha à Shopee, por 30 a 60 minutos, e volta a privado em seguida (Settings > General > Danger Zone > Change visibility).

Não existe URL que abra só para a Shopee: enquanto o repositório está público, qualquer pessoa com o endereço vê e baixa todos os arquivos. Por isso ele guarda apenas as fotos 1080x1080 que já aparecem nos anúncios, nunca arquivos de impressão nem artes em alta resolução.

O plano supõe que a Shopee guarda a própria cópia de cada foto no cadastro. O teste com 2 anúncios confirma isso: depois de voltar o repositório a privado, as fotos têm de continuar nos anúncios.

## Regras para os arquivos

- **Nome:** só letras, números, hífen, ponto e sublinhado. Sem espaços nem acentos.
- **Nunca renomeie ou mova** um arquivo já usado em anúncio: a URL muda e a foto some do anúncio.
- **Tamanho:** até 2 MB por imagem. É o limite da Shopee, o mais baixo que usamos, e assim a mesma foto serve em qualquer canal.
- **Formato:** PNG ou JPG. Para fotos, JPG a 85% fica de 3 a 5 vezes menor e mantém o repositório leve.
- **Anúncios:** a Shopee não aceita a mesma imagem em dois anúncios. Mantenha uma foto por anúncio e confira a regra de cada canal.
- **Tamanho do repositório:** o GitHub recomenda ficar abaixo de 1 GB. Acompanhe em Settings.

## Automação do índice

A automação (`.github/workflows/update-urls.yml`) já vem no repositório e funciona com ele privado. Ela roda a cada push na `main` e grava `urls/index.csv`. O GitHub Pages não é necessário.

Em **Actions**, confira se o fluxo "Atualizar índice de URLs" rodou com sucesso. Para rodar de novo sem enviar fotos, abra o fluxo e clique em **Run workflow**.
