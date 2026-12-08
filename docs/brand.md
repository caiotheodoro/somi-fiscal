# Marca e figuras do README

A marca é a do Somi. Nada aqui a redesenha.

## Paleta

| Cor | Fundo claro | Fundo escuro | Uso |
|---|---|---|---|
| Vermelho | `#ff3333` | `#ff3333` | só os cinco pontos da marca |
| Tinta | `#111111` | `#fffff5` | pontos cheios e texto |
| Cinza | `#666660` | `#9a9a90` | anéis e rótulos secundários |
| Régua | `#e0e0d8` | `#3d3d38` | trilho da figura |

Fundos de referência: `#ffffff` e `#0d1117`. Sem degradê, sombra ou animação.

## Marca

`docs/assets/mark-light.svg` e `mark-dark.svg` são cópias byte a byte de `public/brand/logo/somi-mark.svg`. São cinco pontos em cruz numa grade `3x3`: diâmetro `29.88`, passo `36`, cada linha `8.64` à direita da linha de baixo. O mesmo vermelho serve nos dois fundos. Regras de uso em `public/brand/README.md`.

## Hero

Mesmo ponto, mesmo passo, mesma inclinação, em tinta. Cada ano de `2025` a `2033` é um bloco de dez pontos.

- Ponto cheio: o tributo novo já ocupa aquele décimo. Anel: o tributo atual ainda ocupa.
- Faixa de cima: PIS/Cofins e CBS. Faixa de baixo: ICMS/ISS e IBS.
- Os décimos vêm dos passos de prova do preset `industria-moveis` em `public/data/presets.json` (`ibs_ramp` e as regras de `2027` e `2033`).
- Os valores de teste de `2026` a `2028` são menores que um ponto e não aparecem.
- As palavras são contornos de Satoshi Medium em minúsculas. A fonte não entra no repositório.

## Figura

`fig-scorecard-light.svg` e `fig-scorecard-dark.svg` mostram `centavo_accuracy` de `public/data/eval-scorecard.json`. Cada modelo e split tem um par com rótulo (semente `0`, prompt `0`); as demais execuções são traços. Os números saem do arquivo sem arredondar.

## Regenerar

```bash
python3 scripts/make_readme_figure.py
```

Reescreve o hero e a figura, nos dois temas. A saída é determinística.
