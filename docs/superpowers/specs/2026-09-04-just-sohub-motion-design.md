# JUST × SOHub — Design de Motion

Data: 2026-09-04
Projeto: `just_html_motion_v1`
Referência: [SOHub](https://sohub.digital) — Awwwards SOTD 07/06/2026 (Next.js + GSAP + Sanity)

## Objetivo

Trazer para o protótipo JUST os quatro comportamentos de motion destacados no
SOHub, junto com sua paleta binária, mantendo o protótipo abrindo offline por
duplo-clique em `file://`.

A implementação é uma reconstrução a partir do comportamento observado. O código
do SOHub não foi inspecionado — o site é renderizado por JavaScript e não expõe
suas animações ao fetch estático.

## Restrições

1. Abre por `file://`, sem servidor e sem build.
2. Funciona offline: nenhuma dependência de CDN em tempo de execução.
3. Sem mídia nova — os 3 vídeos e 3 posters em `assets/` atendem todos os efeitos.
4. Todo efeito respeita `prefers-reduced-motion: reduce`.

A restrição 1 proíbe ES modules: `import` é bloqueado pela política de origem em
`file://`. Todo JavaScript é carregado por `<script>` clássico.

## Arquitetura de arquivos

Estado atual: um `index.html` de 428 linhas com CSS e JS inline. Os efeitos novos
somam volume suficiente para tornar esse arquivo impraticável de editar.

Estrutura destino:

```
index.html                    markup apenas
assets/css/site.css           tokens, base, componentes
assets/js/gsap.min.js         GSAP 3.13.0, baixado
assets/js/site.js             base: cursor, header, menu, hero, modal
assets/js/motion.js           os quatro efeitos SOHub
```

`site.js` e `motion.js` são scripts clássicos que compartilham um namespace
global `window.JUST`. `site.js` publica os utilitários (`$`, `$$`, `reduce`,
`scroller`) e `motion.js` os consome. `motion.js` carrega depois.

### Contratos entre unidades

`window.JUST` expõe:

- `JUST.reduce` — booleano, resultado de `prefers-reduced-motion`.
- `JUST.scroller.scrollTo(alvo, opções)` — rolagem programática pelo smooth scroll.
- `JUST.hero.showSlide(indice)` — troca o vídeo do hero sem disparar o wipe.
- `JUST.onLoaderDone(callback)` — dispara quando o Loader Reveal termina.

Cada efeito de `motion.js` é uma função autocontida que recebe apenas seu
elemento raiz e retorna uma função de desmontagem. Nenhum efeito lê o estado
interno de outro.

## Paleta

Substituição direta dos tokens em `:root`:

| Token | De | Para |
|---|---|---|
| `--navy` | `#001429` | `#0C1016` |
| `--off` | `#f8f7f4` | `#f0f6f8` |

A paleta passa a ser estritamente binária. A hierarquia visual vem de opacidade
sobre esses dois tons, não de matiz. Consequência: os azuis são eliminados.

Azuis a remover, com seus usos atuais:

- `--blue #1f5fa8` — fundo do `.btn-primary`, sombra do `.orbit`
- `#6ea7e8` / `#4f8dd2` — texto e traço do `.eyebrow`
- `#69a8ef` — borda do `.thumb.active`
- `--navy-2 #002248` e `#325f94` — gradiente do `.video-wipe`

Cores cravadas fora do `:root` que também entram na varredura: `#071424`
(fundo do thumb), `#06111c` (fundo do vídeo do hero), `#8f9baa` (segunda linha
do `h1`), `#8ea0b1`, `#bac4cf`, `#bfc8d1`, `#c9d2dc`, `#7c8997`.

Todas passam a ser derivadas de `--off` com opacidade.

## Smooth scroll

Implementação própria, sem Lenis, em `site.js`.

O `<body>` recebe `position: fixed` numa camada transladada; um espaçador
mantém a altura real do documento. Um laço em `requestAnimationFrame`
interpola a posição atual em direção ao `scrollY` nativo com fator ~0.1 e
aplica `transform: translate3d(0, -y, 0)`.

A rolagem programática desconta a altura do header fixo, para que a seção de
destino não nasça escondida atrás dele.

ScrollTrigger não é usado — o plugin foi baixado e depois descartado. Seu `pin`
aplica `position: fixed`, que não sobrevive dentro de um container transformado,
que é exatamente o que este smooth scroll produz. Os efeitos que dependem de
scroll leem o `getBoundingClientRect()` do próprio elemento no mesmo frame do
laço: mais simples e sem conflito com o transform.

Com `prefers-reduced-motion: reduce`, o laço não inicia e o scroll nativo
permanece intacto.

### Barra de rolagem própria

A barra nativa é ocultada (`scrollbar-width: none` e o pseudo-elemento do
WebKit). Só o desenho da barra é removido: a rolagem continua sendo a nativa,
então roda do mouse, teclado e trackpad seguem funcionando.

No lugar dela, um trilho fixo de 1px à direita, na mesma linguagem das bordas
do site. Um traço por seção marca as posições no trilho e o traço da seção
atual acende. O polegar tem altura proporcional à fração visível do documento
e é arrastável; durante o arrasto a inércia é cortada, senão ele fica atrás do
cursor. No hover, o nome da seção atual aparece à esquerda do trilho.

A barra lê a posição interpolada do smooth scroll, não a nativa, para
acompanhar o movimento que está na tela. Em ponteiro grosso ela não é montada.

## Os quatro efeitos

### Loader Reveal

Substitui o preloader atual (painel sólido com `clip-path: inset`).

`video-01` roda em tela cheia atrás de um painel `--off`. Sobre o painel:
a logo e um contador numérico de `000` a `100`. Ao completar, o painel abre
por `clip-path` revelando o vídeo, e o vídeo do loader dá corte casado no
vídeo do hero — mesmo arquivo, `currentTime` copiado, sem piscada.

O logo não desaparece junto com o painel: ele viaja do centro até o centro da
marca do header, na escala dela, e para ali. Quando o loader se apaga, a versão
branca já está exatamente naquele ponto, então a troca lê como um único logo em
movimento e não como dois logos distintos.

Timeline GSAP. Dispara `JUST.onLoaderDone` no final.

Com reduce: painel some com fade de 200ms, sem contador e sem vídeo.

### Transição de seção com vídeo

O protótipo é one-page, então a transição do SOHub entre páginas vira
transição entre seções, acionada pelos links do menu fullscreen.

Sequência: uma cortina de vídeo sobe cobrindo a viewport, com a borda superior
curva — reaproveitando a linguagem do `.video-wipe` que já existe no hero.
Com a tela coberta, `JUST.scroller.scrollTo` pula para a seção destino sem
animação. A cortina então sai por cima, com a curva invertida para a base.

A posição de repouso da cortina é definida em JavaScript, não no CSS: o GSAP lê
um `translateY(%)` vindo da folha de estilo como base em pixels e soma o
`yPercent` por cima, o que deixaria a cortina fora da tela no auge da cobertura.

O rótulo no centro da cortina é o nome da seção de destino, em texto — exceto
para o topo, acionado pelo clique na marca, onde o rótulo é a própria imagem do
logo. Escrever "JUST" em Arial ao lado do logo real do header lê como logo
faltando, não como tipografia.

Enquanto a cortina corre, o header sobe acima dela (`body.in-transition`). Sem
isso a borda curva da cortina corta o logo ao meio. No repouso o header volta
para baixo do menu e do modal, que têm seus próprios controles de fechar.

Com reduce: `scrollTo` direto, sem cortina.

### Next Project

Seção nova, inserida depois de `#empreendimentos` e antes de `#pilares`.

A seção é fixada por transform durante um trecho de scroll equivalente a um
viewport. `position: sticky` não resolve aqui: o `overflow: hidden` do
`#smooth-wrapper` vira o scrollport do sticky, e esse scrollport nunca rola — o
bloco escapa da tela. O pin aplica ao bloco um `translateY` igual ao quanto o
track já subiu, limitado ao comprimento do trecho.

Durante o pin, um card de vídeo pequeno e centralizado escala até preencher a
viewport, enquanto o título do projeto troca e um contador avança. Ao soltar, a
página segue para os pilares.

Com reduce: a seção não é fixada; o card aparece em tamanho fixo, estático.

### Footer playground

As palavras de serviço no footer viram elementos posicionados em absoluto que
reagem ao cursor.

Cada palavra guarda sua posição de repouso. Um laço em `requestAnimationFrame`
calcula a distância ao cursor; dentro de um raio, a palavra é empurrada na
direção oposta com intensidade proporcional à proximidade, aplicada por
`gsap.quickTo`. No `mouseleave` do footer, todas retornam ao repouso.

Com reduce: as palavras ficam estáticas em layout de fluxo normal. Em ponteiro
grosso (touch) elas são ocultadas — o efeito depende de cursor e, sem ele, as
palavras apenas competem com o título.

## Preservado

A identidade JUST permanece na estrutura: logo oficial, tipografia, layout do
hero, o `.orbit`, o wipe curvo do hero, os thumbnails com drag lateral, o
cursor contextual, os botões magnéticos, o modal de empreendimento e o menu
fullscreen com reveal circular. Muda a paleta e somam-se os quatro efeitos.

## Fora de escopo

- Novos vídeos, imagens ou fontes.
- Novas seções de conteúdo além do bloco Next Project.
- Reescrever o modal, o menu ou o carrossel do hero.
- Qualquer ferramenta de build.
