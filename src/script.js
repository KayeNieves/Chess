const boardElement = document.getElementById("board");
const statusText = document.getElementById("status");
const controlInfo = document.getElementById("control-info");
const timeSelect = document.getElementById("time-control");
const customBox = document.getElementById("custom-box");
const customMinutes = document.getElementById("custom-minutes");
const customIncrement = document.getElementById("custom-increment");
const whiteClock = document.getElementById("white-clock");
const blackClock = document.getElementById("black-clock");
const whiteBar = document.getElementById("white-bar");
const blackBar = document.getElementById("black-bar");
const whiteInfo = document.getElementById("white-info");
const blackInfo = document.getElementById("black-info");
const startBtn = document.getElementById("start-btn");
const resignWhiteBtn = document.getElementById("resign-white-btn");
const resignBlackBtn = document.getElementById("resign-black-btn");
const drawBtn = document.getElementById("draw-btn");
const newGameBtn = document.getElementById("new-game-btn");

const symbols = {
  K: "♚",
  Q: "♛",
  R: "♜",
  B: "♝",
  N: "♞",
  P: "♟"
};

function getCategory(seconds) {
  if (seconds < 180) return "Bullet";
  if (seconds <= 600) return "Blitz";
  return "Rapid";
}

function simpleControl(label, seconds, increment) {
  return {
    category: getCategory(seconds),
    label: label,
    stages: [{ moves: 0, seconds: seconds }],
    increment: increment,
    incrementFrom: 1,
    delay: 0
  };
}

const presets = {
  "30s": simpleControl("30 sec", 30, 0),
  "1-0": simpleControl("1 | 0", 60, 0),
  "2-1": simpleControl("2 | 1", 120, 1),
  "3-0": simpleControl("3 | 0", 180, 0),
  "3-2": simpleControl("3 | 2", 180, 2),
  "5-0": simpleControl("5 | 0", 300, 0),
  "5-5": simpleControl("5 | 5", 300, 5),
  "15-10": simpleControl("15 | 10", 900, 10),
  "30-0": simpleControl("30 | 0", 1800, 0),
  "60-0": simpleControl("60 | 0", 3600, 0),
  "fide": {
    category: "Classical",
    label: "FIDE World Championship",
    stages: [
      { moves: 40, seconds: 7200 },
      { moves: 20, seconds: 3600 },
      { moves: 0, seconds: 900 }
    ],
    increment: 30,
    incrementFrom: 61,
    delay: 0
  },
  "uscf": {
    category: "Classical",
    label: "40/2, SD/1",
    stages: [
      { moves: 40, seconds: 7200 },
      { moves: 0, seconds: 3600 }
    ],
    increment: 0,
    incrementFrom: 1,
    delay: 0
  },
  "g60d5": {
    category: "Classical",
    label: "G/60 d5",
    stages: [{ moves: 0, seconds: 3600 }],
    increment: 0,
    incrementFrom: 1,
    delay: 5
  }
};

let board;
let turn;
let selected;
let legalMoves;
let gameState = "setup";

let control = null;
let timeLeft = { w: 0, b: 0 };
let movesMade = { w: 0, b: 0 };
let delayLeft = 0;
let lastTick = 0;
let timerId = null;

function buildTimeSelect() {
  const categories = ["Bullet", "Blitz", "Rapid", "Classical"];

  categories.forEach(function (category) {
    const group = document.createElement("optgroup");
    group.label = category;

    Object.keys(presets).forEach(function (key) {
      if (presets[key].category === category) {
        const option = document.createElement("option");
        option.value = key;
        option.textContent = presets[key].label;
        group.appendChild(option);
      }
    });

    timeSelect.appendChild(group);
  });

  const custom = document.createElement("option");
  custom.value = "custom";
  custom.textContent = "Custom";
  timeSelect.appendChild(custom);

  timeSelect.value = "5-0";
}

function prepareControl(raw) {
  const limits = [];
  const bonuses = [];
  let total = 0;

  for (let i = 0; i < raw.stages.length - 1; i++) {
    total += raw.stages[i].moves;
    limits.push(total);
    bonuses.push(raw.stages[i + 1].seconds * 1000);
  }

  return {
    category: raw.category,
    label: raw.label,
    startTime: raw.stages[0].seconds * 1000,
    stageLimits: limits,
    stageBonus: bonuses,
    increment: raw.increment * 1000,
    incrementFrom: raw.incrementFrom,
    delay: raw.delay * 1000
  };
}

function readControl() {
  if (timeSelect.value !== "custom") {
    return prepareControl(presets[timeSelect.value]);
  }

  const minutes = Number(customMinutes.value);
  const increment = Number(customIncrement.value);

  const validMinutes = Number.isFinite(minutes) && minutes >= 0.5 && minutes <= 180;
  const validIncrement = Number.isInteger(increment) && increment >= 0 && increment <= 180;

  if (!validMinutes || !validIncrement) return null;

  return prepareControl(simpleControl(minutes + " | " + increment, Math.round(minutes * 60), increment));
}

function createBoard() {
  return [
    ["bR", "bN", "bB", "bQ", "bK", "bB", "bN", "bR"],
    ["bP", "bP", "bP", "bP", "bP", "bP", "bP", "bP"],
    ["", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", ""],
    ["wP", "wP", "wP", "wP", "wP", "wP", "wP", "wP"],
    ["wR", "wN", "wB", "wQ", "wK", "wB", "wN", "wR"]
  ];
}

function isInside(row, col) {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function getPseudoMoves(b, row, col) {
  const piece = b[row][col];
  const color = piece[0];
  const type = piece[1];
  const enemy = color === "w" ? "b" : "w";
  const moves = [];

  if (type === "P") {
    const dir = color === "w" ? -1 : 1;
    const startRow = color === "w" ? 6 : 1;

    if (isInside(row + dir, col) && b[row + dir][col] === "") {
      moves.push([row + dir, col]);
      if (row === startRow && b[row + 2 * dir][col] === "") {
        moves.push([row + 2 * dir, col]);
      }
    }

    for (const dc of [-1, 1]) {
      const nr = row + dir;
      const nc = col + dc;
      if (isInside(nr, nc) && b[nr][nc] !== "" && b[nr][nc][0] === enemy) {
        moves.push([nr, nc]);
      }
    }
  }
  else if (type === "N" || type === "K") {
    const steps = type === "N"
      ? [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]
      : [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];

    for (const [dr, dc] of steps) {
      const nr = row + dr;
      const nc = col + dc;
      if (isInside(nr, nc) && (b[nr][nc] === "" || b[nr][nc][0] === enemy)) {
        moves.push([nr, nc]);
      }
    }
  }
  else {
    const straight = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    const diagonal = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    let directions = [];

    if (type === "R") directions = straight;
    else if (type === "B") directions = diagonal;
    else directions = straight.concat(diagonal);

    for (const [dr, dc] of directions) {
      let nr = row + dr;
      let nc = col + dc;

      while (isInside(nr, nc)) {
        if (b[nr][nc] === "") {
          moves.push([nr, nc]);
        }
        else {
          if (b[nr][nc][0] === enemy) moves.push([nr, nc]);
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  }

  return moves;
}

function findKing(b, color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (b[r][c] === color + "K") return [r, c];
    }
  }
  return null;
}

function isInCheck(b, color) {
  const king = findKing(b, color);
  if (king === null) return false;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (b[r][c] !== "" && b[r][c][0] !== color) {
        const attacks = getPseudoMoves(b, r, c);
        if (attacks.some(m => m[0] === king[0] && m[1] === king[1])) return true;
      }
    }
  }
  return false;
}

function getLegalMoves(row, col) {
  const color = board[row][col][0];

  return getPseudoMoves(board, row, col).filter(function (move) {
    const copy = board.map(r => r.slice());
    copy[move[0]][move[1]] = copy[row][col];
    copy[row][col] = "";
    return !isInCheck(copy, color);
  });
}

function hasAnyLegalMove(color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] !== "" && board[r][c][0] === color) {
        if (getLegalMoves(r, c).length > 0) return true;
      }
    }
  }
  return false;
}

function hasMatingMaterial(color) {
  let minorPieces = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece !== "" && piece[0] === color) {
        if (piece[1] === "P" || piece[1] === "R" || piece[1] === "Q") return true;
        if (piece[1] === "N" || piece[1] === "B") minorPieces++;
      }
    }
  }
  return minorPieces >= 2;
}

function colorName(color) {
  return color === "w" ? "White" : "Black";
}

function otherColor(color) {
  return color === "w" ? "b" : "w";
}

function formatTime(ms) {
  if (ms <= 0) return "0:00.0";

  if (ms < 10000) {
    const seconds = Math.floor(ms / 1000);
    const tenths = Math.floor((ms % 1000) / 100);
    return "0:0" + seconds + "." + tenths;
  }

  const totalSeconds = Math.ceil(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const secondsText = (seconds < 10 ? "0" : "") + seconds;

  if (hours > 0) {
    return hours + ":" + (minutes < 10 ? "0" : "") + minutes + ":" + secondsText;
  }
  return minutes + ":" + secondsText;
}

function playerInfo(color) {
  if (control === null) return "";

  const moves = movesMade[color];
  const parts = [];
  const nextLimit = control.stageLimits.find(limit => moves < limit);

  if (nextLimit !== undefined) {
    parts.push("Moves " + moves + "/" + nextLimit);
  }
  else {
    parts.push("Moves " + moves);
  }

  if (control.increment > 0) {
    const seconds = control.increment / 1000;
    if (control.incrementFrom > 1) {
      parts.push("+" + seconds + "s from move " + control.incrementFrom);
    }
    else {
      parts.push("+" + seconds + "s");
    }
  }

  if (control.delay > 0) {
    parts.push("Delay " + control.delay / 1000 + "s");
  }

  return parts.join(" · ");
}

function updateClocks() {
  const playing = gameState === "playing";

  whiteClock.textContent = formatTime(timeLeft.w);
  blackClock.textContent = formatTime(timeLeft.b);

  whiteClock.className = "clock" + (playing && timeLeft.w < 10000 ? " low" : "");
  blackClock.className = "clock" + (playing && timeLeft.b < 10000 ? " low" : "");

  whiteBar.className = "player-bar bottom" + (playing && turn === "w" ? " active" : "");
  blackBar.className = "player-bar top" + (playing && turn === "b" ? " active" : "");

  whiteInfo.textContent = playerInfo("w");
  blackInfo.textContent = playerInfo("b");

  timeSelect.disabled = playing;
  customMinutes.disabled = playing;
  customIncrement.disabled = playing;
  customBox.hidden = timeSelect.value !== "custom";

  startBtn.hidden = gameState !== "setup";
  startBtn.disabled = control === null;
  resignWhiteBtn.hidden = !playing;
  resignBlackBtn.hidden = !playing;
  drawBtn.hidden = !playing;
  newGameBtn.hidden = gameState !== "over";

  controlInfo.textContent = control === null ? "" : control.category + " · " + control.label;
}

function startClock() {
  lastTick = Date.now();
  if (timerId === null) {
    timerId = setInterval(checkTime, 100);
  }
}

function stopClock() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function checkTime() {
  if (gameState !== "playing") return false;

  const now = Date.now();
  let elapsed = now - lastTick;
  lastTick = now;

  if (delayLeft > 0) {
    const usedDelay = Math.min(delayLeft, elapsed);
    delayLeft -= usedDelay;
    elapsed -= usedDelay;
  }

  timeLeft[turn] -= elapsed;

  if (timeLeft[turn] > 0) {
    updateClocks();
    return false;
  }

  timeLeft[turn] = 0;
  const winner = otherColor(turn);

  if (hasMatingMaterial(winner)) {
    endGame("Time's up! " + colorName(winner) + " wins on time.");
  }
  else {
    endGame("Time's up! Draw (not enough material to checkmate).");
  }

  render();
  return true;
}

function endGame(message) {
  gameState = "over";
  stopClock();
  selected = null;
  legalMoves = [];
  statusText.textContent = message;
  updateClocks();
}

function updateStatus() {
  const inCheck = isInCheck(board, turn);

  if (!hasAnyLegalMove(turn)) {
    if (inCheck) {
      endGame("Checkmate! " + colorName(otherColor(turn)) + " wins.");
    }
    else {
      endGame("Stalemate. It's a draw.");
    }
  }
  else if (inCheck) {
    statusText.textContent = colorName(turn) + "'s turn (check)";
  }
  else {
    statusText.textContent = colorName(turn) + "'s turn";
  }
}

function addBonusTime(color) {
  const moves = movesMade[color];
  const stageIndex = control.stageLimits.indexOf(moves);

  if (stageIndex !== -1) {
    timeLeft[color] += control.stageBonus[stageIndex];
  }

  if (control.increment > 0 && moves >= control.incrementFrom) {
    timeLeft[color] += control.increment;
  }
}

function movePiece(fromRow, fromCol, toRow, toCol) {
  const piece = board[fromRow][fromCol];
  const mover = turn;

  board[toRow][toCol] = piece;
  board[fromRow][fromCol] = "";

  if (piece[1] === "P" && (toRow === 0 || toRow === 7)) {
    board[toRow][toCol] = piece[0] + "Q";
  }

  selected = null;
  legalMoves = [];

  movesMade[mover]++;
  addBonusTime(mover);

  turn = otherColor(turn);
  delayLeft = control.delay;
  lastTick = Date.now();

  updateStatus();
  updateClocks();
}

function onSquareClick(row, col) {
  if (gameState !== "playing") return;
  if (checkTime()) return;

  if (selected !== null) {
    const isLegal = legalMoves.some(m => m[0] === row && m[1] === col);
    if (isLegal) {
      movePiece(selected[0], selected[1], row, col);
      render();
      return;
    }
  }

  if (board[row][col] !== "" && board[row][col][0] === turn) {
    selected = [row, col];
    legalMoves = getLegalMoves(row, col);
  }
  else {
    selected = null;
    legalMoves = [];
  }
  render();
}

function render() {
  boardElement.innerHTML = "";

  const kingInCheck = isInCheck(board, turn) ? findKing(board, turn) : null;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const square = document.createElement("div");
      let classes = "square " + ((r + c) % 2 === 0 ? "light" : "dark");

      if (selected !== null && selected[0] === r && selected[1] === c) {
        classes += " selected";
      }

      if (legalMoves.some(m => m[0] === r && m[1] === c)) {
        classes += board[r][c] === "" ? " move" : " capture";
      }

      if (kingInCheck !== null && kingInCheck[0] === r && kingInCheck[1] === c) {
        classes += " in-check";
      }

      square.className = classes;

      if (board[r][c] !== "") {
        const piece = document.createElement("span");
        piece.className = "piece " + (board[r][c][0] === "w" ? "white" : "black");
        piece.textContent = symbols[board[r][c][1]] + "\uFE0E";
        square.appendChild(piece);
      }

      square.addEventListener("click", function () {
        onSquareClick(r, c);
      });

      boardElement.appendChild(square);
    }
  }
}

function resign(color) {
  if (gameState !== "playing") return;
  if (checkTime()) return;
  if (!confirm(colorName(color) + " resigns the game?")) return;

  endGame(colorName(color) + " resigned. " + colorName(otherColor(color)) + " wins.");
  render();
}

function offerDraw() {
  if (gameState !== "playing") return;
  if (checkTime()) return;
  if (!confirm("A draw has been offered. Does the other player accept?")) return;

  endGame("Draw by agreement.");
  render();
}

function startGame() {
  if (control === null) return;

  gameState = "playing";
  timeLeft = { w: control.startTime, b: control.startTime };
  movesMade = { w: 0, b: 0 };
  delayLeft = control.delay;

  updateStatus();
  updateClocks();
  startClock();
}

function newGame() {
  stopClock();

  control = readControl();
  board = createBoard();
  turn = "w";
  selected = null;
  legalMoves = [];
  gameState = "setup";
  movesMade = { w: 0, b: 0 };
  delayLeft = 0;

  if (control === null) {
    timeLeft = { w: 0, b: 0 };
    statusText.textContent = "Enter 0.5 to 180 minutes and 0 to 180 seconds of increment.";
  }
  else {
    timeLeft = { w: control.startTime, b: control.startTime };
    statusText.textContent = "Choose a time control, then press Start Game.";
  }

  updateClocks();
  render();
}

startBtn.addEventListener("click", startGame);
newGameBtn.addEventListener("click", newGame);
resignWhiteBtn.addEventListener("click", function () { resign("w"); });
resignBlackBtn.addEventListener("click", function () { resign("b"); });
drawBtn.addEventListener("click", offerDraw);
timeSelect.addEventListener("change", newGame);
customMinutes.addEventListener("input", newGame);
customIncrement.addEventListener("input", newGame);

buildTimeSelect();
newGame();