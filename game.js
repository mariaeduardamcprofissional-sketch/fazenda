const canvas = document.getElementById("jogo");
const ctx = canvas.getContext("2d");

const TAM = 32;
const COLUNAS = canvas.width / TAM;
const LINHAS = canvas.height / TAM;

// Configurações fáceis de ajustar
const DURACAO_DIA = 60;      // segundos reais que dura um dia
const DIAS_PARA_CRESCER = 3; // dias até o trigo ficar pronto
const PRECO_SEMENTE = 5;
const PRECO_TRIGO = 12;

// Tempo
let dia = 1;
let tempo = 0; // segundos passados no dia atual

// Personagem
const jogador = { x: 320, y: 240, velocidade: 160, direcao: "baixo" };

// Inventário
const inventario = { enxada: false, sementes: 0, trigo: 0, dinheiro: 10 };

// Itens soltos no chão
const itens = [
  { nome: "enxada", x: 96, y: 96 },
  { nome: "sementes", x: 480, y: 96 },
];

// Barraca onde vende trigo e compra sementes
const barraca = { x: 540, y: 380, largura: 80, altura: 64 };

// Terreno: 0 = grama, 1 = terra arada, 2 = trigo plantado
// diasPlantado guarda há quantos dias cada trigo foi plantado
const terreno = [];
const diasPlantado = [];
for (let l = 0; l < LINHAS; l++) {
  terreno.push(new Array(COLUNAS).fill(0));
  diasPlantado.push(new Array(COLUNAS).fill(0));
}

// Mensagem curta na tela
let mensagem = "";
let mensagemTempo = 0;
function avisar(texto) {
  mensagem = texto;
  mensagemTempo = 2.5;
}

// Para onde cada direção aponta
const frente = { cima: [0, -1], baixo: [0, 1], esquerda: [-1, 0], direita: [1, 0] };

// Teclas
const teclas = {};
window.addEventListener("keydown", (e) => {
  const tecla = e.key.toLowerCase();
  teclas[tecla] = true;
  if (e.repeat) return;
  if (tecla === "e") interagir();
  if (tecla === "b") comprarSemente();
});
window.addEventListener("keyup", (e) => { teclas[e.key.toLowerCase()] = false; });

// Tile que o personagem está olhando
function tileDaFrente() {
  const [dx, dy] = frente[jogador.direcao];
  const coluna = Math.floor((jogador.x + TAM / 2) / TAM) + dx;
  const linha = Math.floor((jogador.y + TAM / 2) / TAM) + dy;
  return { coluna, linha };
}

function pertoDaBarraca() {
  const distX = barraca.x + barraca.largura / 2 - (jogador.x + TAM / 2);
  const distY = barraca.y + barraca.altura / 2 - (jogador.y + TAM / 2);
  return Math.hypot(distX, distY) < 70;
}

function comprarSemente() {
  if (!pertoDaBarraca()) return;
  if (inventario.dinheiro < PRECO_SEMENTE) {
    avisar("Dinheiro insuficiente");
    return;
  }
  inventario.dinheiro -= PRECO_SEMENTE;
  inventario.sementes++;
  avisar("Comprou 1 semente");
}

function interagir() {
  // 1) Pegar item que está perto
  for (let i = 0; i < itens.length; i++) {
    const distX = itens[i].x - jogador.x;
    const distY = itens[i].y - jogador.y;
    if (Math.hypot(distX, distY) < 40) {
      if (itens[i].nome === "enxada") inventario.enxada = true;
      if (itens[i].nome === "sementes") inventario.sementes += 5;
      itens.splice(i, 1);
      return;
    }
  }

  // 2) Vender trigo na barraca
  if (pertoDaBarraca()) {
    if (inventario.trigo === 0) {
      avisar("Você não tem trigo para vender");
      return;
    }
    const ganho = inventario.trigo * PRECO_TRIGO;
    avisar("Vendeu " + inventario.trigo + " trigo por " + ganho);
    inventario.dinheiro += ganho;
    inventario.trigo = 0;
    return;
  }

  // 3) Usar no tile da frente
  const { coluna, linha } = tileDaFrente();
  if (coluna < 0 || coluna >= COLUNAS || linha < 0 || linha >= LINHAS) return;

  const tile = terreno[linha][coluna];
  if (tile === 0 && inventario.enxada) {
    terreno[linha][coluna] = 1; // arar a grama
  } else if (tile === 1 && inventario.sementes > 0) {
    terreno[linha][coluna] = 2; // plantar trigo
    diasPlantado[linha][coluna] = 0;
    inventario.sementes--;
  } else if (tile === 2 && diasPlantado[linha][coluna] >= DIAS_PARA_CRESCER) {
    terreno[linha][coluna] = 1; // colher
    inventario.trigo++;
  }
}

function passarDia() {
  dia++;
  for (let l = 0; l < LINHAS; l++) {
    for (let c = 0; c < COLUNAS; c++) {
      if (terreno[l][c] === 2) diasPlantado[l][c]++;
    }
  }
  avisar("Amanheceu! Dia " + dia);
}

function atualizar(dt) {
  // Tempo
  tempo += dt;
  if (tempo >= DURACAO_DIA) {
    tempo -= DURACAO_DIA;
    passarDia();
  }
  if (mensagemTempo > 0) mensagemTempo -= dt;

  // Movimento
  let dx = 0;
  let dy = 0;

  if (teclas["arrowup"] || teclas["w"]) dy -= 1;
  if (teclas["arrowdown"] || teclas["s"]) dy += 1;
  if (teclas["arrowleft"] || teclas["a"]) dx -= 1;
  if (teclas["arrowright"] || teclas["d"]) dx += 1;

  if (dx !== 0 && dy !== 0) {
    dx *= Math.SQRT1_2;
    dy *= Math.SQRT1_2;
  }

  if (dy < 0) jogador.direcao = "cima";
  if (dy > 0) jogador.direcao = "baixo";
  if (dx < 0) jogador.direcao = "esquerda";
  if (dx > 0) jogador.direcao = "direita";

  jogador.x += dx * jogador.velocidade * dt;
  jogador.y += dy * jogador.velocidade * dt;

  jogador.x = Math.max(0, Math.min(canvas.width - TAM, jogador.x));
  jogador.y = Math.max(0, Math.min(canvas.height - TAM, jogador.y));
}

function desenharTerreno() {
  for (let l = 0; l < LINHAS; l++) {
    for (let c = 0; c < COLUNAS; c++) {
      const x = c * TAM;
      const y = l * TAM;
      const tile = terreno[l][c];

      if (tile === 0) {
        ctx.fillStyle = (c + l) % 2 === 0 ? "#7ec850" : "#74be46";
        ctx.fillRect(x, y, TAM, TAM);
        continue;
      }

      // Terra arada
      ctx.fillStyle = "#8b5a2b";
      ctx.fillRect(x, y, TAM, TAM);
      ctx.fillStyle = "#74481f";
      ctx.fillRect(x, y + 10, TAM, 3);
      ctx.fillRect(x, y + 22, TAM, 3);

      // Trigo: muda de aparência conforme os dias
      if (tile === 2) {
        const dias = diasPlantado[l][c];
        if (dias === 0) {
          ctx.fillStyle = "#4caf50";
          ctx.fillRect(x + 14, y + 16, 4, 8);
        } else if (dias < DIAS_PARA_CRESCER) {
          ctx.fillStyle = "#4caf50";
          ctx.fillRect(x + 14, y + 8, 4, 16);
          ctx.fillRect(x + 8, y + 14, 4, 10);
          ctx.fillRect(x + 20, y + 14, 4, 10);
        } else {
          ctx.fillStyle = "#d9c13b";
          ctx.fillRect(x + 14, y + 6, 4, 18);
          ctx.fillRect(x + 8, y + 10, 4, 14);
          ctx.fillRect(x + 20, y + 10, 4, 14);
        }
      }
    }
  }
}

function desenharBarraca() {
  ctx.fillStyle = "#8b5a2b"; // balcão
  ctx.fillRect(barraca.x, barraca.y + 24, barraca.largura, barraca.altura - 24);
  ctx.fillStyle = "#c0392b"; // telhado
  ctx.fillRect(barraca.x - 4, barraca.y, barraca.largura + 8, 24);
  ctx.fillStyle = "#fff";
  ctx.font = "12px sans-serif";
  ctx.fillText("LOJA", barraca.x + 24, barraca.y + 44);
}

function desenharItens() {
  for (const item of itens) {
    if (item.nome === "enxada") {
      ctx.fillStyle = "#a0702f"; // cabo
      ctx.fillRect(item.x + 14, item.y + 2, 4, 28);
      ctx.fillStyle = "#9a9a9a"; // ferro
      ctx.fillRect(item.x + 6, item.y + 2, 14, 5);
    } else if (item.nome === "sementes") {
      ctx.fillStyle = "#d8c08a"; // saquinho
      ctx.fillRect(item.x + 6, item.y + 10, 20, 18);
      ctx.fillStyle = "#b89b5e";
      ctx.fillRect(item.x + 10, item.y + 6, 12, 5);
    }
  }
}

function desenharJogador() {
  ctx.fillStyle = "#e8a33d";
  ctx.fillRect(jogador.x, jogador.y, TAM, TAM);

  ctx.fillStyle = "#222";
  const cx = jogador.x + TAM / 2;
  const cy = jogador.y + TAM / 2;
  if (jogador.direcao === "baixo") {
    ctx.fillRect(cx - 9, cy + 2, 5, 5);
    ctx.fillRect(cx + 4, cy + 2, 5, 5);
  } else if (jogador.direcao === "esquerda") {
    ctx.fillRect(cx - 12, cy - 6, 5, 5);
  } else if (jogador.direcao === "direita") {
    ctx.fillRect(cx + 7, cy - 6, 5, 5);
  }
}

function desenharDestaque() {
  const { coluna, linha } = tileDaFrente();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
  ctx.lineWidth = 2;
  ctx.strokeRect(coluna * TAM + 1, linha * TAM + 1, TAM - 2, TAM - 2);
}

// Escuridão do dia: 0 = claro, 0.6 = noite
function escuridao() {
  const t = tempo / DURACAO_DIA;
  if (t < 0.5) return 0;
  if (t < 0.7) return ((t - 0.5) / 0.2) * 0.6;
  if (t < 0.9) return 0.6;
  return ((1 - t) / 0.1) * 0.6;
}

function desenharNoite() {
  ctx.fillStyle = "rgba(10, 10, 50, " + escuridao() + ")";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function desenharHud() {
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.fillRect(8, 8, 190, 106);
  ctx.fillStyle = "#fff";
  ctx.font = "14px sans-serif";
  ctx.fillText("Dia " + dia, 16, 28);
  ctx.fillText("Dinheiro: " + inventario.dinheiro, 16, 46);
  ctx.fillText("Enxada: " + (inventario.enxada ? "sim" : "não"), 16, 64);
  ctx.fillText("Sementes: " + inventario.sementes, 16, 82);
  ctx.fillText("Trigo colhido: " + inventario.trigo, 16, 100);
  ctx.fillText("E: pegar / usar / colher", 440, 20);

  if (pertoDaBarraca()) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.fillRect(330, 340, 300, 28);
    ctx.fillStyle = "#fff";
    ctx.fillText("E: vender trigo (" + PRECO_TRIGO + ")   B: comprar semente (" + PRECO_SEMENTE + ")", 338, 359);
  }

  if (mensagemTempo > 0) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.fillRect(200, 430, 240, 30);
    ctx.fillStyle = "#fff";
    ctx.fillText(mensagem, 210, 450);
  }
}

function desenhar() {
  desenharTerreno();
  desenharDestaque();
  desenharBarraca();
  desenharItens();
  desenharJogador();
  desenharNoite();
  desenharHud();
}

// Loop principal
let ultimo = performance.now();
function loop(agora) {
  const dt = (agora - ultimo) / 1000;
  ultimo = agora;

  atualizar(dt);
  desenhar();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);