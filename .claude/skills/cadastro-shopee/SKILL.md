---
name: cadastro-shopee
description: Cadastra uma coleção de artes de caneca na Shopee de ponta a ponta, do recebimento das artes ao script de atributos. Valida e numera as fotos no padrão PREFIXO-NNN-1-capa.png / -2-exibicao.png, monta o colecao.json com contextos, nomes, títulos, descrições e estampas, sobe as fotos no GitHub e gera a planilha de Adicionar em Massa e o script de console da Ferramenta dos Atributos. Use quando o usuário trouxer artes novas para publicar na Shopee, pedir planilha de cadastro em massa, pedir para numerar ou renomear artes, ajustar títulos, descrições ou estampas, ou gerar ou corrigir o script de atributos. Vale para qualquer coleção (Natal, Páscoa, Dia das Mães, temas livres), não só a de Natal 2026.
---

# Cadastro de coleções na Shopee

Fluxo único para publicar qualquer coleção de canecas na Shopee. Tudo o que é específico de uma coleção fica em `shopee/colecoes/<id>/colecao.json`. Tudo o que é igual para o mesmo tipo de produto fica em `shopee/padroes/<padrao>/`. As ferramentas em `shopee/ferramentas/` são Node puro, sem dependências: `node shopee/ferramentas/<ferramenta>.js`. Python não está instalado na máquina do usuário.

Responda sempre em português do Brasil.

## Regras fixas (ler antes de qualquer passo)

Leia [references/regras-e-limites.md](references/regras-e-limites.md). Resumo:

1. **Não automatize nada no site da Shopee.** Ela já bloqueou a página por tráfego automatizado. Quem envia a planilha, cola o script no Console e clica em "Salvar todos" é o usuário. O Claude não abre nem clica na Shopee.
2. **Não digite nem peça senhas.**
3. **Peça confirmação antes de publicar ou apagar**: push, mudar a visibilidade do repositório, apagar arquivos ou rascunhos.
4. **Nunca reenvie uma planilha com SKUs já enviados**, porque cria anúncios duplicados. O `gerar-planilha.js` recusa artes com `enviado_shopee`.
5. **Nunca renomeie, mova nem sobrescreva uma foto que já está em `catalogo/`**, porque a URL de um anúncio pode apontar para ela.
6. **O repositório `viquitordev/viquitorcanecas` é privado.** Fica público só durante o upload da planilha, e quem muda a visibilidade é o usuário.
7. **Não use o computador do usuário (controle de tela) sem uma nova autorização.**

## Fluxo

Siga na ordem e pare onde o usuário precisa agir. Em cada passo, diga ao usuário o que foi feito e o que falta.

### 1. Receber as artes e o contexto

Pergunte ou deduza das informações do usuário:

- o nome da coleção;
- o tema de cada grupo de artes (o **contexto**);
- se algum contexto é "com foto do cliente".

Se a coleção é nova, crie-a:

```
node shopee/ferramentas/nova-colecao.js --id pascoa-2027 --prefixo PAS27 --nome "Páscoa 2027" --tipo-titulo "Caneca de Páscoa" --catalogo "Catálogo de Páscoa 2027" --emoji "🐰" --despedida "Boas compras e uma Feliz Páscoa!" --estampa-padrao "Páscoa"
```

As regras do id, do prefixo e dos contextos estão em [references/nomes-e-numeracao.md](references/nomes-e-numeracao.md).

### 2. Pôr as fotos na entrada e numerar

As fotos novas vão para `entrada/<id>/<NN-contexto>/`, pasta fora do git. Cada arte tem duas fotos, `...-capa` (a caneca com a arte) e `...-exibicao` (a arte em exibição). Elas podem estar soltas, como `nome-da-arte-capa.png`, ou numa subpasta por arte. Primeiro mostre o plano e confira com o usuário. Depois aplique:

```
node shopee/ferramentas/nomear-artes.js --colecao pascoa-2027 --entrada entrada/pascoa-2027
node shopee/ferramentas/nomear-artes.js --colecao pascoa-2027 --entrada entrada/pascoa-2027 --aplicar
```

A ferramenta numera na ordem dos contextos e, dentro de cada um, em ordem alfabética. Ela só copia: o original fica na entrada. Ela nunca sobrescreve uma foto do catálogo e pula fotos já importadas. As artes entram no `colecao.json` com `"revisar": true`.

### 3. Escrever nomes, textos e estampas

Edite o `colecao.json`:

- o `nome` de cada arte;
- o `texto` de cada contexto;
- as `estampas` de cada arte, no máximo 3, curtas.

Depois apague `"revisar"`. Siga [references/titulo-e-descricao.md](references/titulo-e-descricao.md) e [references/colecao-json.md](references/colecao-json.md). Olhe as fotos (com Read) para dar nomes fiéis à arte. Depois valide:

```
node shopee/ferramentas/validar-colecao.js --colecao pascoa-2027
```

Corrija todo ERRO e leia os AVISOS. O validador confere:

- título de 2 a 120 caracteres, sem repetir entre coleções;
- descrição de 10 a 5.000 caracteres;
- estampas;
- as duas fotos de cada arte: nome, até 2 MB, pelo menos 500x500, PNG ou JPG de verdade;
- nenhuma imagem repetida no catálogo.

### 4. Subir as fotos no GitHub

Siga [references/planilha-e-fotos.md](references/planilha-e-fotos.md). Crie um branch ou commit com as fotos e o `colecao.json`. **Peça confirmação antes do push.** Depois do push na `main`, o GitHub Actions atualiza `urls/index.csv`. Rode `git pull` e valide com `--urls`.

### 5. Gerar a planilha

Gere primeiro um teste com 2 anúncios e depois o resto:

```
node shopee/ferramentas/gerar-planilha.js --colecao pascoa-2027 --numeros 1-2
node shopee/ferramentas/gerar-planilha.js --colecao pascoa-2027
```

A planilha sai em `shopee/saida/<id>/`, fora do git. Entregue o arquivo ao usuário. Ele deixa o repositório público, envia a planilha em Central do Vendedor > Adicionar em massa e volta o repositório a privado. Quando ele confirmar o envio, marque as artes:

```
node shopee/ferramentas/marcar-enviados.js --colecao pascoa-2027 --numeros 1-2
```

### 6. Gerar o script de atributos

A planilha básica não tem a especificação: os atributos são preenchidos pelo script. Gere com:

```
node shopee/ferramentas/gerar-script-atributos.js --colecao pascoa-2027
```

O resultado é `shopee/colecoes/<id>/preencher-atributos.js`, que entra no git. Entregue o arquivo e explique as rodadas:

1. um anúncio, para testar;
2. 20 anúncios;
3. `tudo`.

Para limpar os campos e refazer, a resposta é `refazer` (ou `refazer 20`). Ao fim de cada página, o usuário confere e clica em "Salvar todos". Os detalhes e a leitura do relatório estão em [references/script-de-atributos.md](references/script-de-atributos.md).

### 7. O que fica com o usuário, na Shopee

- Atacado: 10 a 20 unidades por R$ 34,50; 21 ou mais por R$ 33,99.
- Vídeo.
- Revisão dos avisos "Especificações inválidas".
- Publicação.

## Quando algo muda

| Mudança | Onde mexer |
|---|---|
| Preço, estoque, peso, medidas, dados fiscais ou textos da ficha técnica de um tipo de produto | `shopee/padroes/<padrao>/padrao.json` e `descricao.txt` |
| Valores dos atributos (garantia, material, capacidade e outros) | `padrao.json` > `atributos.campos`; depois gere de novo o script |
| Comportamento do script de atributos | `shopee/script-atributos/modelo-preencher-atributos.js`. Suba a versão `// Modelo vN`, registre em `HISTORICO.md`, gere de novo e teste com 1 anúncio |
| Produto novo (outro tamanho, outro material) | Crie `shopee/padroes/<novo-padrao>/` copiando o atual e use `"padrao": "<novo-padrao>"` na coleção |
| Modelo da planilha da Shopee atualizado | Troque `shopee/modelos/planilha-basica-shopee.xlsx`. As colunas são achadas pela chave da linha 1, como `ps_product_name` |

Depois de mudar uma regra combinada com o usuário, atualize também as referências desta habilidade.
