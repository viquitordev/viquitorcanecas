# Cadastro na Shopee

Ferramentas e dados para publicar qualquer coleção de canecas na Shopee pelo **Adicionar em massa** (modelo básico) e preencher a **especificação** com o script de console. Vale para qualquer tema: Natal, Páscoa, Dia das Mães e outros.

O fluxo completo, com as regras, está na habilidade do Claude Code [`.claude/skills/cadastro-shopee/`](../.claude/skills/cadastro-shopee/SKILL.md). No Claude Code, basta pedir algo como "cadastrar as artes novas de Páscoa na Shopee".

## Estrutura

```
shopee/
  colecoes/<id>/colecao.json            dados de cada coleção: prefixo, contextos, artes (nome, estampas), envios
  colecoes/<id>/preencher-atributos.js  script de atributos GERADO para a coleção (colar no Console da Shopee)
  padroes/<padrao>/padrao.json          tipo de produto: preço, estoque, peso, fiscais, fotos, atributos
  padroes/<padrao>/descricao.txt        modelo da descrição, com {{variáveis}}
  modelos/planilha-basica-shopee.xlsx   modelo de Adicionar em massa baixado da Shopee
  script-atributos/                     modelo versionado do script de atributos e HISTORICO.md
  ferramentas/                          ferramentas em Node (sem dependências)
  saida/                                planilhas geradas (fora do git)
entrada/<id>/<NN-contexto>/             fotos novas antes de numerar (fora do git)
catalogo/<id>/                          fotos finais: PREFIXO-NNN-1-capa.png e PREFIXO-NNN-2-exibicao.png
```

## Passo a passo

Rode os comandos na raiz do repositório. É preciso o Node 18 ou mais novo.

| # | Quem | O quê | Comando |
|---|---|---|---|
| 1 | Claude | Criar a coleção | `node shopee/ferramentas/nova-colecao.js --id pascoa-2027 --prefixo PAS27 --nome "Páscoa 2027" --tipo-titulo "Caneca de Páscoa" --catalogo "Catálogo de Páscoa 2027" --emoji "🐰"` |
| 2 | Você | Pôr as fotos em `entrada/pascoa-2027/01-<contexto>/`, com `nome-capa.png` e `nome-exibicao.png` por arte | — |
| 3 | Claude | Numerar e copiar para `catalogo/` (primeiro só o plano) | `node shopee/ferramentas/nomear-artes.js --colecao pascoa-2027 --entrada entrada/pascoa-2027 [--aplicar]` |
| 4 | Claude | Escrever nomes, textos e estampas no `colecao.json` e validar | `node shopee/ferramentas/validar-colecao.js --colecao pascoa-2027` |
| 5 | Claude, com o seu ok | Commit e push das fotos; esperar o `urls/index.csv` | `git pull` e depois `validar-colecao.js --urls` |
| 6 | Claude | Planilha de teste (2) e completa | `node shopee/ferramentas/gerar-planilha.js --colecao pascoa-2027 [--numeros 1-2]` |
| 7 | Você | Repositório público; enviar a planilha na Central do Vendedor; repositório privado | — |
| 8 | Claude | Marcar as artes enviadas (evita duplicar) | `node shopee/ferramentas/marcar-enviados.js --colecao pascoa-2027 --numeros 1-2` |
| 9 | Claude | Gerar o script de atributos | `node shopee/ferramentas/gerar-script-atributos.js --colecao pascoa-2027` |
| 10 | Você | Colar o script no Console da Ferramenta dos Atributos: 1, depois 20, depois `tudo`; "Salvar todos" em cada página | — |
| 11 | Você | Atacado, vídeo e publicação | — |

## Garantias das ferramentas

- **Não duplica anúncios.** A planilha recusa artes com `enviado_shopee`.
- **Não quebra URLs.** As ferramentas nunca renomeiam, movem ou sobrescrevem fotos de `catalogo/`. Uma arte nova recebe sempre um número novo.
- **Não sobe foto repetida.** A mesma imagem em dois anúncios é recusada, conferida por hash em todo o catálogo.
- **Não toca na Shopee.** A planilha é enviada por você, e o script roda só quando você cola no Console. Ele nunca salva, publica nem troca de página.
- **Confere antes.** Antes de gerar a planilha, o `validar-colecao.js` confere títulos, descrições, estampas, fotos (até 2 MB, mínimo 500x500, formato real) e URLs.

A planilha gerada para Natal 2026 (NAT26-003 a 136) foi conferida célula por célula com a que foi enviada à Shopee em 03/12/2026. Depois, a linha de garantia saiu da descrição, e essa é a única diferença hoje.
