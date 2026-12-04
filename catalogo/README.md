# catalogo

Fotos dos produtos, organizadas por coleção: `catalogo/<colecao-ano>/`.

- `PREFIXO-NNN-1-capa.png`: caneca com a arte aplicada (imagem de capa).
- `PREFIXO-NNN-2-exibicao.png`: exibição da arte.

O código (ex.: `NAT26-001`) é o SKU do produto. O prefixo é único por coleção (`NAT26` = Natal 2026). As fotos servem a qualquer canal de venda: Shopee, TikTok Shop, Mercado Livre e outros.

Não copie fotos para cá à mão. Use `shopee/ferramentas/nomear-artes.js`, que numera, confere e nunca sobrescreve (ver [`shopee/README.md`](../shopee/README.md)). Uma foto já usada em anúncio nunca é renomeada nem trocada.

| Coleção | Prefixo | Artes | Dados |
|---|---|---|---|
| `natal-2026/` | NAT26 | 001–136 | [`shopee/colecoes/natal-2026/colecao.json`](../shopee/colecoes/natal-2026/colecao.json) |
