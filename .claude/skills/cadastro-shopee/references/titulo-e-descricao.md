# Título e descrição

Os dois são montados a partir de modelos com `{{variáveis}}`. Não escreva o título nem a descrição à mão: mude o modelo ou as variáveis.

## Título

O modelo fica em `padrao.json` > `titulo`. Para a caneca de 320 ml:

```
{{tipo_titulo}} {{nome_arte}} - Porcelana 320ml
```

Exemplo: `Caneca de Natal Papai Noel de Boia Ho Ho Ho Fundo Quadriculado - Porcelana 320ml`. O `tipo_titulo` vem da coleção ("Caneca de Natal", "Caneca de Páscoa", "Caneca Dia das Mães").

## Descrição

O modelo fica em `shopee/padroes/<padrao>/descricao.txt` e tem 10 seções:

1. Chamada
2. Arte nº
3. Abertura
4. Como funciona
5. Ficha técnica
6. Funcionalidades
7. Por que escolher
8. Prazo
9. Cuidados
10. Despedida

| Variável | De onde vem | Exemplo |
|---|---|---|
| `{{emoji}}` | `textos.emoji` da coleção (padrão ☕) | 🎄 |
| `{{CHAMADA}}` | `textos.chamada`, em maiúsculas | CANECA DE NATAL |
| `{{NOME_ARTE}}` / `{{nome_arte}}` | `nome` da arte (em maiúsculas / como está) | PAPAI NOEL ESPIANDO FELIZ NATAL |
| `{{numero}}` | número da arte com 3 dígitos | 002 |
| `{{catalogo}}` / `{{catalogo_minusculo}}` | `textos.catalogo` | Catálogo de Natal 2026 / catálogo de Natal 2026 |
| `{{texto_arte}}` | `texto` da arte; se não houver, `texto` do contexto | O Papai Noel é a cara do Natal! … |
| `{{passo_2}}` | `passo_2_com_foto` se o contexto tem `"foto": true`, senão `passo_2_sem_foto` | 2. Envie a sua foto … |
| `{{total_artes}}` | quantidade de artes da coleção | 136 |
| `{{garantia_texto}}` | `textos.garantia_texto` do padrão | 3 dias de garantia a partir do recebimento |
| `{{despedida}}` | `textos.despedida` da coleção (padrão "Boas compras!") | Boas compras e um Feliz Natal! |
| `{{sku}}`, `{{contexto}}` | calculados | NAT26-002, Papai Noel |

A ordem de prioridade dos textos é: `padrao.textos`, depois `colecao.textos`, depois `arte.textos`. Uma arte pode substituir qualquer variável com `"textos": { ... }`. Use `"texto"` para trocar só o parágrafo de abertura.

## Como escrever o `texto` de um contexto (abertura)

- Uma ou duas frases, de 120 a 200 caracteres, que vendem o tema e terminam convidando a presentear.
- Tom: carinhoso, direto, em segunda pessoa ("você"), sem exageros nem promessas que o produto não cumpre.
- Não repita o nome da arte: ele já está na chamada e na ficha.
- O modelo continua com "Na Viquitor Canecas, cada caneca é confeccionada…", então não fale da loja.
- Exemplos de Natal:
  - "O Papai Noel é a cara do Natal! Esta arte traz o bom velhinho com todo o clima de festa para deixar o seu cafezinho ainda mais especial e presentear quem você ama."
  - "Uma arte com espaço para a sua foto: Natal também é lembrança! Perfeita para transformar uma memória querida em presente." (contexto com `"foto": true`)

## Textos da coleção

| Campo | Regra |
|---|---|
| `tipo_titulo` | "Caneca de <Tema>"; entra no título |
| `chamada` | Igual ao `tipo_titulo`, na maioria das vezes; vai em maiúsculas na primeira linha |
| `catalogo` | "Catálogo de <Tema> <Ano>", com C maiúsculo; aparece também com c minúsculo |
| `emoji` | Um emoji do tema (🎄, 🐰, 💐, 🎓) |
| `despedida` | "Boas compras e um(a) <votos do tema>!" |

## Conferência

O `validar-colecao.js` monta todos os títulos e descrições e confere os tamanhos e as repetições. Para ver um exemplo:

```
node -e "const c=require('./shopee/ferramentas/lib/comum');const a=c.carregarColecao('natal-2026').artes[0];console.log(a.titulo+'\n\n'+a.descricao)"
```
