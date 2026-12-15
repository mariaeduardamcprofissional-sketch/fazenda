const canvas = document.getElementById("jogo");
const ctx = canvas.getContext("2d");

const TAM = 32;
const COLUNAS = canvas.width / TAM;
const LINHAS = canvas.height / TAM;

// Personagem
const jogador = { x: 320, y: 240, velocidade: 160, direcao: "baixo" };

// Inventário
const inventario = { enxada: false, sementes: 0 };

// Itens soltos no chão
const itens = [
  { nome: "enxada", x: 96, y: 96 },
  { nome: "sementes", x: 480, y: 96 },
];

// Terreno: 0 = grama, 1 = terra arada, 2 = trigo plantado
const terreno = [];
for (let l = 0; l < LINHAS; l++) {
  terreno.push(new Array(COLUNAS).fill(0));
}

// Para onde cada direção aponta
const frente = { cima: [0, -1], baixo: [0, 1], esquerda: [-1, 0], direita: [1, 0] };

// Teclas
const teclas = {};
window.addEventListener("keydown", (e) => {
  teclas[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === "e" && !e.repeat) interagir();
});
window.addEventListener("keyup", (e) => { teclas[e.key.toLowerCase()] = false; });

// Tile que o personagem está olhando
function tileDaFrente() {
  const [dx, dy] = frente[jogador.direcao];
  const coluna = Math.floor((jogador.x + TAM / 2) / TAM) + dx;
  const linha = Math.floor((jogador.y + TAM / 2) / TAM) + dy;
  return { coluna, linha };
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

  // 2) Usar no tile da frente
  const { coluna, linha } = tileDaFrente();
  if (coluna < 0 || coluna >= COLUNAS || linha < 0 || linha >= LINHAS) return;

  const tile = terreno[linha][coluna];
  if (tile === 0 && inventario.enxada) {
    terreno[linha][coluna] = 1; // arar a grama
  } else if (tile === 1 && inventario.sementes > 0) {
    terreno[linha][coluna] = 2; // plantar trigo
    inventario.sementes--;
  }
}

function atualizar(dt) {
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
      } else {
        ctx.fillStyle = "#8b5a2b";
        ctx.fillRect(x, y, TAM, TAM);
        ctx.fillStyle = "#74481f";
        ctx.fillRect(x, y + 10, TAM, 3);
        ctx.fillRect(x, y + 22, TAM, 3);
      }

      if (tile === 2) {
        ctx.fillStyle = "#d9c13b";
        ctx.fillRect(x + 14, y + 8, 4, 16);
        ctx.fillRect(x + 8, y + 12, 4, 10);
        ctx.fillRect(x + 20, y + 12, 4, 10);
      }
    }
  }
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

function desenharHud() {
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.fillRect(8, 8, 230, 52);
  ctx.fillStyle = "#fff";
  ctx.font = "14px sans-serif";
  ctx.fillText("Enxada: " + (inventario.enxada ? "sim" : "não"), 16, 28);
  ctx.fillText("Sementes de trigo: " + inventario.sementes, 16, 46);
  ctx.fillText("E: pegar / usar", 520, 20);
}

function desenhar() {
  desenharTerreno();
  desenharDestaque();
  desenharItens();
  desenharJogador();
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