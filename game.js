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
const PRECO_GALINHA = 25;
const PRECO_OVO = 8;
const MAX_GALINHAS = 4;

// Tempo
let dia = 1;
let tempo = 0; // segundos passados no dia atual

// Personagem
const jogador = { x: 320, y: 240, velocidade: 160, direcao: "baixo" };

// Inventário
const inventario = { enxada: false, sementes: 0, trigo: 0, ovos: 0, dinheiro: 10 };

// Itens soltos no chão (enxada, sementes e ovos)
const itens = [
  { nome: "enxada", x: 96, y: 96 },
  { nome: "sementes", x: 480, y: 96 },
];

// Lugares fixos do mapa
const barraca = { x: 540, y: 380, largura: 80, altura: 64 };
const cama = { x: 40, y: 390, largura: 64, altura: 40 };
const curral = { x: 416, y: 192, largura: 160, altura: 128 };

// Galinhas: começam sem nenhuma, compra-se na loja
const galinhas = [];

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

function sortear(min, max) {
  return min + Math.random() * (max - min);
}

// Salvamento (fica no navegador, via localStorage)
const CHAVE_SAVE = "fazenda-save";
const INTERVALO_SAVE = 5; // segundos entre salvamentos automáticos
let tempoDesdeSave = 0;
let apagando = false;

function salvar() {
  if (apagando) return;
  const dados = { dia, tempo, jogador, inventario, itens, galinhas, terreno, diasPlantado };
  try {
    localStorage.setItem(CHAVE_SAVE, JSON.stringify(dados));
  } catch (e) {}
}

function carregar() {
  try {
    const texto = localStorage.getItem(CHAVE_SAVE);
    if (!texto) return;
    const dados = JSON.parse(texto);
    if (dados.terreno.length !== LINHAS || dados.terreno[0].length !== COLUNAS) return;

    dia = dados.dia;
    tempo = dados.tempo;
    Object.assign(jogador, dados.jogador);
    Object.assign(inventario, dados.inventario);
    itens.length = 0;
    itens.push(...dados.itens);
    galinhas.length = 0;
    galinhas.push(...dados.galinhas);
    for (let l = 0; l < LINHAS; l++) {
      terreno[l] = dados.terreno[l];
      diasPlantado[l] = dados.diasPlantado[l];
    }
    avisar("Jogo carregado: Dia " + dia);
  } catch (e) {}
}

function novoJogo() {
  if (!confirm("Começar um novo jogo? O progresso salvo será apagado.")) return;
  apagando = true;
  localStorage.removeItem(CHAVE_SAVE);
  location.reload();
}

// Salva também ao fechar ou trocar de aba
window.addEventListener("beforeunload", salvar);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) salvar();
});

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
  if (tecla === "g") comprarGalinha();
  if (tecla === "r") novoJogo();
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

function pertoDaCama() {
  const distX = cama.x + cama.largura / 2 - (jogador.x + TAM / 2);
  const distY = cama.y + cama.altura / 2 - (jogador.y + TAM / 2);
  return Math.hypot(distX, distY) < 60;
}

// Devolve a galinha que está perto do jogador (ou undefined)
function galinhaPerto() {
  return galinhas.find((g) => {
    const distX = g.x + 10 - (jogador.x + TAM / 2);
    const distY = g.y + 10 - (jogador.y + TAM / 2);
    return Math.hypot(distX, distY) < 36;
  });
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

function comprarGalinha() {
  if (!pertoDaBarraca()) return;
  if (galinhas.length >= MAX_GALINHAS) {
    avisar("O curral está cheio");
    return;
  }
  if (inventario.dinheiro < PRECO_GALINHA) {
    avisar("Dinheiro insuficiente");
    return;
  }
  inventario.dinheiro -= PRECO_GALINHA;
  const x = sortear(curral.x, curral.x + curral.largura - 20);
  const y = sortear(curral.y, curral.y + curral.altura - 20);
  galinhas.push({ x: x, y: y, alvoX: x, alvoY: y, espera: 1, alimentada: false });
  avisar("Comprou uma galinha");
}

function dormir() {
  passarDia();
  tempo = 0;
  salvar();
}

function interagir() {
  // 1) Pegar item que está perto (enxada, sementes, ovos)
  for (let i = 0; i < itens.length; i++) {
    const distX = itens[i].x - jogador.x;
    const distY = itens[i].y - jogador.y;
    if (Math.hypot(distX, distY) < 40) {
      if (itens[i].nome === "enxada") inventario.enxada = true;
      if (itens[i].nome === "sementes") inventario.sementes += 5;
      if (itens[i].nome === "ovo") inventario.ovos++;
      itens.splice(i, 1);
      return;
    }
  }

  // 2) Dormir na cama
  if (pertoDaCama()) {
    dormir();
    return;
  }

  // 3) Vender na barraca
  if (pertoDaBarraca()) {
    const total = inventario.trigo * PRECO_TRIGO + inventario.ovos * PRECO_OVO;
    if (total === 0) {
      avisar("Você não tem nada para vender");
      return;
    }
    inventario.dinheiro += total;
    inventario.trigo = 0;
    inventario.ovos = 0;
    avisar("Vendeu tudo por " + total);
    return;
  }

  // 4) Alimentar galinha com trigo
  const galinha = galinhaPerto();
  if (galinha) {
    if (galinha.alimentada) {
      avisar("Ela já comeu hoje");
    } else if (inventario.trigo === 0) {
      avisar("Precisa de trigo para alimentar");
    } else {
      inventario.trigo--;
      galinha.alimentada = true;
      avisar("A galinha comeu");
    }
    return;
  }

  // 5) Usar no tile da frente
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

  // Trigo cresce
  for (let l = 0; l < LINHAS; l++) {
    for (let c = 0; c < COLUNAS; c++) {
      if (terreno[l][c] === 2) diasPlantado[l][c]++;
    }
  }

  // Galinhas alimentadas botam um ovo
  for (const g of galinhas) {
    if (g.alimentada) {
      itens.push({ nome: "ovo", x: g.x, y: g.y });
      g.alimentada = false;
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

  // Salvamento automático
  tempoDesdeSave += dt;
  if (tempoDesdeSave >= INTERVALO_SAVE) {
    tempoDesdeSave = 0;
    salvar();
  }

  // Galinhas passeiam pelo curral
  for (const g of galinhas) {
    if (g.espera > 0) {
      g.espera -= dt;
      continue;
    }
    const dx = g.alvoX - g.x;
    const dy = g.alvoY - g.y;
    const distancia = Math.hypot(dx, dy);
    if (distancia < 2) {
      g.espera = 1 + Math.random() * 2;
      g.alvoX = sortear(curral.x, curral.x + curral.largura - 20);
      g.alvoY = sortear(curral.y, curral.y + curral.altura - 20);
    } else {
      const passo = Math.min(40 * dt, distancia);
      g.x += (dx / distancia) * passo;
      g.y += (dy / distancia) * passo;
    }
  }

  // Movimento do jogador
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

function desenharCurral() {
  ctx.fillStyle = "rgba(160, 112, 47, 0.25)";
  ctx.fillRect(curral.x, curral.y, curral.largura, curral.altura);
  ctx.strokeStyle = "#a0702f";
  ctx.lineWidth = 4;
  ctx.strokeRect(curral.x, curral.y, curral.largura, curral.altura);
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

function desenharCama() {
  ctx.fillStyle = "#8b5a2b"; // estrutura
  ctx.fillRect(cama.x, cama.y, cama.largura, cama.altura);
  ctx.fillStyle = "#4a7fc1"; // cobertor
  ctx.fillRect(cama.x + 4, cama.y + 4, cama.largura - 8, cama.altura - 8);
  ctx.fillStyle = "#fff"; // travesseiro
  ctx.fillRect(cama.x + 6, cama.y + 8, 16, 24);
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
    } else if (item.nome === "ovo") {
      ctx.fillStyle = "#fffbe6";
      ctx.beginPath();
      ctx.ellipse(item.x + 10, item.y + 12, 5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function desenharGalinhas() {
  for (const g of galinhas) {
    ctx.fillStyle = "#fff"; // corpo
    ctx.fillRect(g.x, g.y + 4, 20, 14);
    ctx.fillStyle = "#e53935"; // crista
    ctx.fillRect(g.x + 14, g.y, 5, 5);
    ctx.fillStyle = "#f5a623"; // bico
    ctx.fillRect(g.x + 20, g.y + 7, 4, 3);
    ctx.fillStyle = "#222"; // olho
    ctx.fillRect(g.x + 15, g.y + 7, 2, 2);

    // Avisa que está com fome
    if (!g.alimentada) {
      ctx.fillStyle = "#e53935";
      ctx.font = "bold 14px sans-serif";
      ctx.fillText("!", g.x + 8, g.y - 4);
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
  ctx.fillRect(8, 8, 190, 124);
  ctx.fillStyle = "#fff";
  ctx.font = "14px sans-serif";
  ctx.fillText("Dia " + dia, 16, 28);
  ctx.fillText("Dinheiro: " + inventario.dinheiro, 16, 46);
  ctx.fillText("Enxada: " + (inventario.enxada ? "sim" : "não"), 16, 64);
  ctx.fillText("Sementes: " + inventario.sementes, 16, 82);
  ctx.fillText("Trigo colhido: " + inventario.trigo, 16, 100);
  ctx.fillText("Ovos: " + inventario.ovos, 16, 118);
  ctx.fillText("E: pegar / usar / colher", 440, 20);
  ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
  ctx.font = "11px sans-serif";
  ctx.fillText("R: novo jogo", 8, 472);
  ctx.fillStyle = "#fff";
  ctx.font = "14px sans-serif";

  // Dicas que aparecem quando está perto de algo
  const dicas = [];
  if (pertoDaBarraca()) {
    dicas.push("E: vender trigo e ovos");
    dicas.push("B: comprar semente (" + PRECO_SEMENTE + ")");
    dicas.push("G: comprar galinha (" + PRECO_GALINHA + ")");
  }
  if (pertoDaCama()) dicas.push("E: dormir e passar o dia");
  if (galinhaPerto()) dicas.push("E: alimentar com trigo");

  if (dicas.length > 0) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.fillRect(420, 30, 212, 10 + dicas.length * 18);
    ctx.fillStyle = "#fff";
    for (let i = 0; i < dicas.length; i++) {
      ctx.fillText(dicas[i], 428, 49 + i * 18);
    }
  }

  if (mensagemTempo > 0) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.fillRect(170, 430, 300, 30);
    ctx.fillStyle = "#fff";
    ctx.fillText(mensagem, 180, 450);
  }
}

function desenhar() {
  desenharTerreno();
  desenharDestaque();
  desenharCurral();
  desenharBarraca();
  desenharCama();
  desenharItens();
  desenharGalinhas();
  desenharJogador();
  desenharNoite();
  desenharHud();
}

// Loop principal
carregar();
let ultimo = performance.now();
function loop(agora) {
  const dt = Math.min((agora - ultimo) / 1000, 0.1);
  ultimo = agora;

  atualizar(dt);
  desenhar();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);