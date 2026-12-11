# Nomes e numeração

## Coleção

| Item | Regra | Exemplo |
|---|---|---|
| `id` | Letras minúsculas, números e hífen; tema e ano | `natal-2026`, `pascoa-2027`, `dia-das-maes-2027`, `flork-2027` |
| `prefixo_sku` | 2 a 5 letras maiúsculas e até 4 números; único entre as coleções; nunca muda depois do primeiro envio | `NAT26`, `PAS27`, `MAE27`, `FLK27` |
| `pasta_fotos` | `catalogo/<id>` | `catalogo/pascoa-2027` |
| `digitos` | 3 (até 999 artes por coleção) | `001` |

## SKU e arquivos

- SKU: `PREFIXO-NNN`, por exemplo `PAS27-001`.
- Capa: `PREFIXO-NNN-1-capa.png`, a caneca com a arte (mockup). Vai na coluna "Imagem de capa".
- Exibição: `PREFIXO-NNN-2-exibicao.png`, a arte em exibição. Vai na coluna "Imagem do produto 1".
- Também vale `.jpg`. Só use `[A-Za-z0-9._-]` no nome: nada de espaço, acento ou maiúscula fora do prefixo.
- O número é da **arte**, não da foto. As duas fotos de uma arte têm o mesmo número.

## Numeração por contexto

O **contexto** é o tema do grupo de artes. Ele vem das informações do usuário, por exemplo "estas são de Papai Noel, estas de presépio, estas com espaço para foto". O contexto define:

- a ordem da numeração: o primeiro contexto recebe os primeiros números;
- o parágrafo de abertura da descrição (`texto` do contexto);
- o passo 2 da descrição: com `"foto": true`, o cliente envia a foto pelo chat.

A ferramenta `nomear-artes.js` numera assim:

1. Percorre os contextos na ordem do `colecao.json`. Os contextos novos vêm depois, na ordem das pastas `01-`, `02-`...
2. Dentro de cada contexto, segue a ordem alfabética dos nomes. Ponha `01-`, `02-` na frente para mandar na ordem.
3. Começa no maior número já usado mais 1. Artes novas nunca renumeram as antigas, mesmo que sejam de um contexto anterior.

Exemplo da coleção de Natal 2026, com 7 contextos:

| Faixa | Contexto |
|---|---|
| 001–037 | Papai Noel |
| 038–056 | Fé e presépio |
| 057–073 | Personagens fofos |
| 074–099 | Moldura para foto (`foto: true`) |
| 100–120 | Lettering e frases |
| 121–132 | Natal em família |
| 133–136 | Diversos |

## Pasta de entrada (fora do git)

```
entrada/pascoa-2027/
  01-coelhos/
    01-coelho-de-oculos-capa.png
    01-coelho-de-oculos-exibicao.png
    Coelho Pulando/            (ou uma subpasta por arte)
      capa.png
      exibicao.png
  02-ovos/
    ...
```

- O fim do nome diz qual foto é: `capa` (ou `mockup`, `cover`) e `exibicao` (ou `exib`, `arte`, `display`).
- O id do contexto é a pasta sem o número, convertida para slug: `01-Coelhos Fofos` vira `coelhos-fofos`.
- Rodar de novo é seguro. Um par já importado é pulado; uma foto igual a outra do catálogo dá erro.

## Nome da arte

O nome vira o título e a descrição.

- Descreva o que se vê, com o elemento principal primeiro, depois a frase ou o detalhe, e por último o fundo ou a cor quando é isso que diferencia. Exemplos: "Papai Noel de Boia Ho Ho Ho Fundo Quadriculado" e "Presépio Natal em Família Azul com Flocos".
- Use Iniciais Maiúsculas, com preposições e artigos em minúsculas ("de", "da", "e", "com", "para").
- Cada nome é único na coleção. Artes parecidas se diferenciam pela cor ou pelo fundo.
- Não use nome de marca, personagem ou produto de terceiros (por exemplo Bobbie Goods, Disney, Flork™ registrada), porque a Shopee pode marcar o anúncio como possível violação. Use uma descrição genérica, como "para Colorir" ou "Bonequinho Palito".
- Sem os caracteres `| < > { } [ ]`, sem espaços duplos e sem emoji.
- O título final, com o prefixo e o sufixo do padrão, deve ficar entre 60 e 100 caracteres. O limite da Shopee é 120.

## Estampas (atributo "Estampa")

- De 1 a 3 por arte. A primeira é o tema principal e as outras são elementos de destaque.
- Curtas: até 20 caracteres. O limite de 28 dá erro no validador, porque nomes longos falham no "Adicionar item" da Shopee.
- Reaproveite os mesmos termos em toda a coleção: na de Natal, foram 40 termos para 136 artes. Cada termo novo é criado uma vez na Shopee, e depois o script vai direto a ele.
- Termos que já existem na lista da Shopee ficam em `padrao.json` > `atributos.estampas_que_ja_existem_na_shopee` (ex.: Watercolor, Letters, Xadrez / Quadriculada) e são isentos do aviso de tamanho.
- Exemplos de Natal: Papai Noel, Frase de Natal, Presépio, Natal Religioso, Moldura para Foto, Boneco de Neve, Pinguim, Árvore de Natal, Para Colorir, Panetone.
