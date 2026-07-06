
const GRID_SIZE = 25;
const GRID_COLUMNS = 5;
const HOUSE_EDGE = 0.01; // ~1% house edge


const betAmountInput = document.getElementById('bet-amount');
const mineCountInput = document.getElementById('mine-count');
const startBtn = document.getElementById('start-btn');
const cashoutBtn = document.getElementById('cashout-btn');
const multiplierValueEl = document.getElementById('multiplier-value');
const payoutValueEl = document.getElementById('payout-value');
const statusEl = document.getElementById('status');
const boardEl = document.getElementById('board');


let state = {
  isActive: false,
  betAmount: 0,
  mineCount: 0,
  mines: new Set(),      
  revealed: new Set(),   
  tileButtons: [],
};


function init() {
  startBtn.addEventListener('click', handleStartGame);
  cashoutBtn.addEventListener('click', handleCashOut);
  renderEmptyBoard();
}


function renderEmptyBoard() {
  boardEl.innerHTML = '';
  state.tileButtons = [];

  for (let i = 0; i < GRID_SIZE; i++) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    tile.setAttribute('aria-label', `Tile ${i + 1}`);
    tile.disabled = true;
    tile.addEventListener('click', () => handleTileClick(i));
    boardEl.appendChild(tile);
    state.tileButtons.push(tile);
  }
}


function getValidatedBet() {
  const value = Number(betAmountInput.value);
  if (!Number.isFinite(value) || value < 1) {
    return null;
  }
  return value;
}

function getValidatedMineCount() {
  const value = Number(mineCountInput.value);
  if (!Number.isInteger(value) || value < 1 || value > 24) {
    return null;
  }
  return value;
}


function handleStartGame() {
  const bet = getValidatedBet();
  const mineCount = getValidatedMineCount();

  if (bet === null) {
    setStatus('Please enter a valid bet amount (minimum 1).');
    return;
  }

  if (mineCount === null) {
    setStatus('Please enter a valid number of mines (1 to 24).');
    return;
  }

  resetGameState(bet, mineCount);
  placeMines(mineCount);
  renderEmptyBoard();
  enableAllTiles();

  cashoutBtn.disabled = true;
  updateMultiplierAndPayout();
  setStatus('Game started. Pick a tile.');
  state.isActive = true;
}

function resetGameState(bet, mineCount) {
  state.isActive = false;
  state.betAmount = bet;
  state.mineCount = mineCount;
  state.mines = new Set();
  state.revealed = new Set();
}

function placeMines(mineCount) {
  const positions = Array.from({ length: GRID_SIZE }, (_, i) => i);


  for (let i = positions.length - 1; i > 0 && mineCount > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }

  const minePositions = positions.slice(0, mineCount);
  state.mines = new Set(minePositions);
}

function enableAllTiles() {
  state.tileButtons.forEach((tile) => {
    tile.disabled = false;
    tile.className = 'tile';
    tile.textContent = '';
  });
}


function handleTileClick(index) {
  if (!state.isActive) return;
  if (state.revealed.has(index)) return;

  if (state.mines.has(index)) {
    handleMineHit(index);
    return;
  }

  revealSafeTile(index);

  if (hasWonGame()) {
    handleWin();
  } else {
    updateMultiplierAndPayout();
    cashoutBtn.disabled = false;
    setStatus('Safe! Keep going or cash out.');
  }
}

function revealSafeTile(index) {
  state.revealed.add(index);
  const tile = state.tileButtons[index];
  tile.classList.add('safe');
  tile.textContent = 'SAFE';
  tile.disabled = true;
}

function hasWonGame() {
  const safeTileCount = GRID_SIZE - state.mineCount;
  return state.revealed.size === safeTileCount;
}


function handleMineHit(hitIndex) {
  state.isActive = false;
  revealAllMines(hitIndex);
  disableBoard();
  cashoutBtn.disabled = true;
  setStatus('Game Over. You hit a mine.');
}

function revealAllMines(hitIndex) {
  state.mines.forEach((mineIndex) => {
    const tile = state.tileButtons[mineIndex];
    tile.classList.add('mine');
    tile.textContent = 'MINE';
  });

  if (hitIndex !== undefined) {
    state.tileButtons[hitIndex].classList.add('mine');
  }
}

function disableBoard() {
  state.tileButtons.forEach((tile) => {
    tile.disabled = true;
  });
}


function handleCashOut() {
  if (!state.isActive) return;
  if (state.revealed.size === 0) {
    setStatus('Reveal at least one safe tile before cashing out.');
    return;
  }

  state.isActive = false;
  const payout = calculatePayout();
  revealAllMines();
  disableBoard();
  cashoutBtn.disabled = true;
  setStatus(`Cashed out! You won ${payout.toFixed(2)}.`);
}


function handleWin() {
  state.isActive = false;
  const payout = calculatePayout();
  revealAllMines();
  disableBoard();
  cashoutBtn.disabled = true;
  updateMultiplierAndPayout();
  setStatus(`You revealed every safe tile! Final payout: ${payout.toFixed(2)}.`);
}


function calculateFairMultiplier(mineCount, revealedCount) {
  if (revealedCount === 0) return 1;

  const safeTiles = GRID_SIZE - mineCount;
  let probability = 1;

  for (let i = 0; i < revealedCount; i++) {
    probability *= (safeTiles - i) / (GRID_SIZE - i);
  }

  return 1 / probability;
}

function calculateMultiplier() {
  const fairMultiplier = calculateFairMultiplier(state.mineCount, state.revealed.size);
  const adjustedMultiplier = fairMultiplier * (1 - HOUSE_EDGE);
  return adjustedMultiplier;
}

function calculatePayout() {
  const multiplier = calculateMultiplier();
  return state.betAmount * multiplier;
}

function updateMultiplierAndPayout() {
  const multiplier = calculateMultiplier();
  const payout = state.betAmount * multiplier;

  multiplierValueEl.textContent = `${multiplier.toFixed(2)}x`;
  payoutValueEl.textContent = payout.toFixed(2);
}


function setStatus(message) {
  statusEl.textContent = message;
}


init();
