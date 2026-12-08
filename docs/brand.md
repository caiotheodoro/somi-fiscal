# Marca e figuras do README

A marca é a do Somi. Nada aqui a redesenha.

## Paleta

| Papel | Fundo claro | Fundo escuro | Uso |
|---|---|---|---|
| Vermelho | `#ff3333` | `#ff3333` | só os cinco pontos da marca |
| Forte | `#111111` | `#fffff5` | linhas, palavras e pontos acesos |
| Massa | `#d9d8cb` | `#2f3742` | pontos de fundo e trilho da figura |
| Médio | `#b9b8ab` | `#4d5662` | ligação entre os dois pontos da figura |
| Apagado | `#666660` | `#9a9a90` | rótulos secundários, anéis e traços |

Fundos de referência: `#ffffff` e `#0d1117`, transparentes no arquivo. Sem degradê, sombra ou animação. O hero e a figura não usam cor de destaque: o vermelho fica só na marca.

## Marca

`docs/assets/mark-light.svg` e `mark-dark.svg` são cópias byte a byte de `public/brand/logo/somi-mark.svg`: cinco pontos em cruz numa grade `3x3`, diâmetro `29.88`, passo `36`, cada linha `8.64` à direita da linha de baixo. Regras de uso em `public/brand/README.md`.

## Hero

O ponto e a inclinação da marca, em passo `22`. Cada ano de `2025` a `2033` é um bloco de dez pontos de massa; as duas faixas usam as mesmas colunas.

- Ponto aceso (miolo forte): o tributo novo já ocupa aquele décimo. Faixa de cima: PIS/Cofins e CBS. Faixa de baixo: ICMS/ISS e IBS.
- Os décimos vêm dos passos de prova do preset `industria-moveis` em `public/data/presets.json` (`ibs_ramp` e as regras de `2027` e `2033`). Os valores de teste de `2026` a `2028` são menores que um ponto e não aparecem.
- Levam número o primeiro ano, o último e o ano em que cada tributo novo ganha o primeiro ponto.
- Nomes antigos à esquerda, apagados; nomes novos à direita, fortes. Um tamanho só, em contornos de Satoshi Medium minúscula. A fonte não entra no repositório.
- No arquivo escuro o miolo é um pouco menor, para não ofuscar.

## Figura

`fig-scorecard-light.svg` e `fig-scorecard-dark.svg` mostram `centavo_accuracy` de `public/data/eval-scorecard.json`. Cada modelo e split tem um par (semente `0`, prompt `0`) no trilho e nas duas colunas de números; as demais execuções são traços. A linha forte é o motor. Os números saem do arquivo sem arredondar.

## Regenerar

`python3 scripts/make_readme_figure.py` reescreve o hero e a figura, nos dois temas. A saída é determinística.

`somi-fiscal-preview-dark.png` não tem passo de build: é `somi-fiscal-preview.png` sem alterar um pixel, sobre uma moldura `#212830`. O app só tem tema claro.
