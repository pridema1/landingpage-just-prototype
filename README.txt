JUST — protótipo HTML com motion
Paleta e comportamentos inspirados em sohub.digital (Awwwards SOTD, jun/2026).

Como abrir:
1. Extraia a pasta inteira.
2. Abra index.html no Chrome/Edge.
3. Mantenha os arquivos dentro de assets/ — vídeos, CSS e JS são carregados de lá.

Não precisa de internet nem de servidor: o GSAP está em assets/js/, e todo o
JavaScript usa <script> clássico porque file:// bloqueia ES modules.

Arquivos:
  index.html                markup
  assets/css/site.css       paleta e estilos
  assets/js/gsap.min.js     GSAP 3.13.0 (local)
  assets/js/site.js         base: smooth scroll, cursor, hero, menu, modal
  assets/js/motion.js       os quatro efeitos SOHub
  assets/Prancheta 100.png  símbolo J usado no favicon
  assets/blank-residence.png
  assets/neo-house.jpg       capas oficiais dos empreendimentos
  assets/traveza.jpg
  assets/cipriano.jpg
  assets/projects/             renders oficiais dos catálogos por empreendimento
  empreendimentos/              páginas Blank Residence, Matera, NEO House e Travéza

Efeitos vindos do SOHub:
- loader reveal: painel claro abre por clip-path sobre vídeo em tela cheia,
  com contador 000→100 e corte casado no vídeo do hero; o logo do loader viaja
  até a marca do header e para sobre ela, então a troca lê como um só logo;
- transição de seção: cortina de vídeo com borda curva cobre a tela, o scroll
  salta sem inércia e a cortina sai por cima;
- next project: bloco fixado por scroll em que o card de vídeo cresce até
  preencher a viewport, trocando título e contador;
- footer playground: palavras de serviço fogem do cursor com mola;
- smooth scroll com inércia no site inteiro;
- barra de rolagem própria: a nativa é ocultada e substituída por um trilho de
  1px à direita, com um traço por seção, polegar proporcional arrastável e o
  nome da seção atual no hover;
- paleta binária #0C1016 / #f0f6f8, sem azuis.

Efeitos preservados do protótipo original:
- 3 vídeos no hero com thumbnails, setas e drag lateral;
- 4 empreendimentos com capas oficiais: Blank Residence, Neo House, Travéza e Cipriano;
- transição de vídeo com crossfade e deslocamento lateral suave;
- parallax do hero pelo mouse;
- cursor contextual;
- botões magnéticos;
- scroll reveal;
- cards de projetos com vídeo no hover;
- modal de empreendimento com transição;
- menu fullscreen com reveal circular;
- responsivo desktop/mobile.

Acessibilidade:
Com prefers-reduced-motion: reduce o site cai para scroll nativo, sem loader,
sem cortina e sem pin — o conteúdo aparece estático. O playground só monta em
ponteiro fino; em touch as palavras ficam ocultas.
