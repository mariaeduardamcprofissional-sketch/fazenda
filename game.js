const canvas = document.getElementById("jogo");
const ctx = canvas.getContext("2d");

// Personagem
const jogador = { x: 320, y: 240, tamanho: 32, velocidade: 160, direcao: "baixo" };

// Teclas apertadas no momento
const teclas = {};
window.addEventListener("keydown", (e) => { teclas[e.key.toLowerCase()] = true; });
window.addEventListener("keyup", (e) => { teclas[e.key.toLowerCase()] = false; });

function atualizar(dt) {
  let dx = 0;
  let dy = 0;

  if (teclas["arrowup"] || teclas["w"]) dy -= 1;
  if (teclas["arrowdown"] || teclas["s"]) dy += 1;
  if (teclas["arrowleft"] || teclas["a"]) dx -= 1;
  if (teclas["arrowright"] || teclas["d"]) dx += 1;

  // Evita andar mais rápido na diagonal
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

  // Não deixa sair da tela
  jogador.x = Math.max(0, Math.min(canvas.width - jogador.tamanho, jogador.x));
  jogador.y = Math.max(0, Math.min(canvas.height - jogador.tamanho, jogador.y));
}

function desenhar() {
  // Chão em quadrados 32x32, alternando dois tons de verde
  for (let y = 0; y < canvas.height; y += 32) {
    for (let x = 0; x < canvas.width; x += 32) {
      ctx.fillStyle = (x / 32 + y / 32) % 2 === 0 ? "#7ec850" : "#74be46";
      ctx.fillRect(x, y, 32, 32);
    }
  }

  // Corpo do personagem
  ctx.fillStyle = "#e8a33d";
  ctx.fillRect(jogador.x, jogador.y, jogador.tamanho, jogador.tamanho);

  // Olhos mostram para onde ele está virado
  ctx.fillStyle = "#222";
  const cx = jogador.x + jogador.tamanho / 2;
  const cy = jogador.y + jogador.tamanho / 2;
  if (jogador.direcao === "baixo") {
    ctx.fillRect(cx - 9, cy + 2, 5, 5);
    ctx.fillRect(cx + 4, cy + 2, 5, 5);
  } else if (jogador.direcao === "esquerda") {
    ctx.fillRect(cx - 12, cy - 6, 5, 5);
  } else if (jogador.direcao === "direita") {
    ctx.fillRect(cx + 7, cy - 6, 5, 5);
  }
  // Para "cima" não desenha olhos (de costas)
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