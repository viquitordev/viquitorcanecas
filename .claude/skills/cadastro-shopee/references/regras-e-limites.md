# Regras e limites

## Regras do usuário (fixas)

| Regra | Por quê | Como aplicar |
|---|---|---|
| Nada automatizado no site da Shopee | A Shopee bloqueou a página uma vez por tráfego automatizado | O Claude não abre nem clica na Shopee. O usuário envia a planilha e cola o script no Console. O script roda no navegador dele, só quando ele colar |
| Não digitar nem pedir senhas | Segurança | Login, verificação e senha ficam com o usuário |
| Confirmar antes de publicar ou apagar | Ações difíceis de desfazer | Push, PR, mudar a visibilidade do repositório e apagar arquivos ou rascunhos só depois de um "sim" explícito |
| Nunca reenviar SKUs já enviados | Cria anúncios duplicados na loja | `enviado_shopee` no `colecao.json`. O `gerar-planilha.js` recusa essas artes; `--forcar` só se o usuário confirmar que apagou os rascunhos |
| Nunca renomear, mover ou sobrescrever fotos de `catalogo/` | A URL de um anúncio pode apontar para a foto | Foto nova recebe um número novo. Uma foto errada ganha outro SKU, ou é trocada só se a arte nunca foi enviada (`enviado_shopee` vazio) |
| Repositório privado fora do upload | As fotos são do catálogo da loja | O usuário deixa público só durante o envio da planilha. A Shopee copia as fotos para o servidor dela (`down-br.img.susercontent.com`), então elas continuam no anúncio depois |
| Não usar o computador do usuário sem nova autorização | Pedido do usuário | Nada de controle de tela. Só arquivos e terminal |
| Respostas em português do Brasil | Pedido do usuário | Inclusive os resumos finais |

## Limites da Shopee (Brasil, modelo básico de Adicionar em Massa)

| Item | Limite | Onde é conferido |
|---|---|---|
| Título | 2 a 120 caracteres; não repetir na loja | `validar-colecao.js` (também entre coleções) |
| Descrição | 10 a 5.000 caracteres | `validar-colecao.js` |
| SKU principal | Único na loja | Prefixo único por coleção e número único por arte |
| Imagem | URL pública; JPG ou PNG; até 2 MB; a mesma imagem não pode estar em dois anúncios | `validar-colecao.js` (tamanho, formato real e repetição por hash) |
| Imagem (padrão da casa) | 1080x1080, quadrada; mínimo de 500x500 | `validar-colecao.js` |
| Valor criado em "Adicionar item" (Estampa, Estilo) | 28 caracteres funcionaram e 37 deram erro; o campo aceita no máximo 80 | Estampa até 20 caracteres (aviso) e até 28 (erro) |
| Estampas por anúncio | O campo aceita até 5 | Combinado: até 3 por arte |
| Duração da Garantia | Só aceita valores da lista (não aceita "3 dias") | Atributo `fixo` "Sem garantia" |

## O que a planilha básica não cobre

A Shopee só libera para esta loja o modelo `basic`. Ele não tem colunas de especificação (atributos), atacado nem vídeo. Por isso:

- a especificação é preenchida pelo script de atributos, colado pelo usuário;
- o atacado e o vídeo são configurados à mão;
- a marca (Livesub) é escolhida pelo script. A planilha não tem coluna de marca.

O **Editar em Massa** (Produtos > Ferramentas em massa, conferido em 06/12/2026) também não tem modelo de especificação. Ele oferece Informações básicas (nome, descrição), Informações de vendas (preço, estoque, GTIN), Informação de Envio (peso e caixa), Prazo de Postagem, Mídia (imagens), Informações Fiscais, Anatel, Compatibilidade e Anvisa. O filtro só lista produtos "Publicado e/ou esgotado" ou "Inativo", então ele não alcança os rascunhos que acabaram de subir pela planilha. Serve para corrigir em massa anúncios já publicados (por exemplo, a caixa de envio ou a descrição) sem apagar nem reenviar.

## Pendências e decisões em aberto

- Garantia (decisão de 04/12/2026): "Sem garantia" nos atributos (a Shopee não aceita 3 dias; o mínimo da lista é 10) e nenhuma linha de garantia na descrição. As descrições de Natal 2026 já enviadas ainda dizem "3 dias de garantia" e só mudam editando na Shopee (não reenviar planilha).
- BPA Free: o script pergunta. Só marque "Sim" se o fornecedor confirmar.
- "Especificações inválidas" apareceu em alguns rascunhos de Natal depois de salvar. O principal suspeito era o Tamanho Do Pacote em 320 L, corrigido no script v11 para 320 ML. Se o aviso continuar depois do `refazer` e de "Salvar todos", peça ao usuário o HTML do anúncio com o aviso.
