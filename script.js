const MAX_HP = 5000;
const BASE_AUTO_DAMAGE_MIN = 20;
const BASE_AUTO_DAMAGE_MAX = 44;
const AUTO_DAMAGE_STEP = 6;
const TICK_MS = 120;
const STAGES = [600, 800, 1000, 1200, 1400];

const champions = [
  { id: "LeeSin", name: "리 신" },
  { id: "Vi", name: "바이" },
  { id: "JarvanIV", name: "자르반 4세" },
  { id: "Elise", name: "엘리스" },
  { id: "Nidalee", name: "니달리" },
  { id: "MasterYi", name: "마스터 이" },
  { id: "Rammus", name: "람머스" },
  { id: "Khazix", name: "카직스" },
  { id: "Sejuani", name: "세주아니" },
  { id: "Belveth", name: "벨베스" },
];

const startButton = document.querySelector("#start-button");
const resetButton = document.querySelector("#reset-button");
const smiteButtons = document.querySelectorAll(".smite-level");
const player1Grid = document.querySelector("#player1-grid");
const player2Grid = document.querySelector("#player2-grid");
const player1PreviewImg = document.querySelector("#player1-preview-img");
const player1PreviewName = document.querySelector("#player1-preview-name");
const player2PreviewImg = document.querySelector("#player2-preview-img");
const player2PreviewName = document.querySelector("#player2-preview-name");
const player1NameInput = document.querySelector("#player1-name-input");
const player2NameInput = document.querySelector("#player2-name-input");
const battlePlayer1Img = document.querySelector("#battle-player1-img");
const battlePlayer1Name = document.querySelector("#battle-player1-name");
const battlePlayer2Img = document.querySelector("#battle-player2-img");
const battlePlayer2Name = document.querySelector("#battle-player2-name");
const battlePlayer1User = document.querySelector("#battle-player1-user");
const battlePlayer2User = document.querySelector("#battle-player2-user");
const battlePlayer1Score = document.querySelector("#battle-player1-score");
const battlePlayer2Score = document.querySelector("#battle-player2-score");
const stateText = document.querySelector("#state-text");
const hpText = document.querySelector("#hp-text");
const hpFill = document.querySelector("#hp-fill");
const drainText = document.querySelector("#drain-text");
const smiteText = document.querySelector("#smite-text");
const logList = document.querySelector("#log-list");
const playerOneStatus = document.querySelector("#player-one-status");
const playerTwoStatus = document.querySelector("#player-two-status");
const smiteFlash = document.querySelector("#smite-flash");
const smiteBurst = document.querySelector("#smite-burst");
const smiteHitText = document.querySelector("#smite-hit-text");
const stageBadge = document.querySelector("#stage-badge");
const scoreText = document.querySelector("#score-text");
const finalResultText = document.querySelector("#final-result-text");

const game = {
  hp: MAX_HP,
  running: false,
  ended: false,
  timer: null,
  stageIndex: 0,
  smiteDamage: STAGES[0],
  playerOneUsed: false,
  playerTwoUsed: false,
  playerOneChampion: champions[0],
  playerTwoChampion: champions[1],
  playerOneName: "플레이어 1",
  playerTwoName: "플레이어 2",
  scoreOne: 0,
  scoreTwo: 0,
};

function championImage(id) {
  return `./assets/champions/${id}.svg`;
}

function currentAutoMin() {
  return BASE_AUTO_DAMAGE_MIN + game.stageIndex * AUTO_DAMAGE_STEP;
}

function currentAutoMax() {
  return BASE_AUTO_DAMAGE_MAX + game.stageIndex * AUTO_DAMAGE_STEP;
}

function syncPlayerNames() {
  game.playerOneName = player1NameInput.value.trim() || "플레이어 1";
  game.playerTwoName = player2NameInput.value.trim() || "플레이어 2";
  battlePlayer1User.textContent = game.playerOneName;
  battlePlayer2User.textContent = game.playerTwoName;
  updateScoreUi();
}

function renderChampionGrid(target, playerKey) {
  target.innerHTML = "";

  for (const champion of champions) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "champion-card";
    button.dataset.id = champion.id;
    button.innerHTML = `
      <img src="${championImage(champion.id)}" alt="${champion.name}" />
      <span>${champion.name}</span>
    `;
    button.addEventListener("click", () => {
      const otherChampion =
        playerKey === "playerOneChampion" ? game.playerTwoChampion : game.playerOneChampion;

      if (otherChampion.id === champion.id) {
        addLog(`중복 선택 불가: ${champion.name}은(는) 상대가 이미 선택했습니다.`);
        return;
      }

      if (playerKey === "playerOneChampion") {
        game.playerOneChampion = champion;
      } else {
        game.playerTwoChampion = champion;
      }

      updateChampionUi();
      highlightSelected();
    });
    target.appendChild(button);
  }
}

function triggerSmiteEffect(player) {
  smiteFlash.classList.remove("active");
  smiteBurst.classList.remove("active");
  smiteHitText.classList.remove("active");

  smiteHitText.textContent = player === 1 ? "BLUE SMITE!" : "RED SMITE!";

  void smiteFlash.offsetWidth;
  void smiteBurst.offsetWidth;
  void smiteHitText.offsetWidth;

  smiteFlash.classList.add("active");
  smiteBurst.classList.add("active");
  smiteHitText.classList.add("active");
}

function highlightSelected() {
  const player1Cards = player1Grid.querySelectorAll(".champion-card");
  const player2Cards = player2Grid.querySelectorAll(".champion-card");

  player1Cards.forEach((card) => {
    card.classList.toggle("selected-blue", card.dataset.id === game.playerOneChampion.id);
  });

  player2Cards.forEach((card) => {
    card.classList.toggle("selected-red", card.dataset.id === game.playerTwoChampion.id);
  });
}

function updateChampionUi() {
  player1PreviewImg.src = championImage(game.playerOneChampion.id);
  player1PreviewName.textContent = game.playerOneChampion.name;
  player2PreviewImg.src = championImage(game.playerTwoChampion.id);
  player2PreviewName.textContent = game.playerTwoChampion.name;

  battlePlayer1Img.src = championImage(game.playerOneChampion.id);
  battlePlayer1Name.textContent = game.playerOneChampion.name;
  battlePlayer2Img.src = championImage(game.playerTwoChampion.id);
  battlePlayer2Name.textContent = game.playerTwoChampion.name;
}

function updateSmiteButtons() {
  smiteButtons.forEach((button) => {
    const stage = Number(button.dataset.stage) - 1;
    button.classList.toggle("active", stage === game.stageIndex);
    button.classList.toggle("done", stage < game.stageIndex);
  });

  smiteText.textContent = String(game.smiteDamage);
  drainText.textContent = `${currentAutoMin()}~${currentAutoMax()}`;
  stageBadge.textContent = `STAGE ${game.stageIndex + 1}`;
}

function updateScoreUi() {
  scoreText.textContent = `${game.playerOneName} ${game.scoreOne} : ${game.scoreTwo} ${game.playerTwoName}`;
  battlePlayer1Score.textContent = String(game.scoreOne);
  battlePlayer2Score.textContent = String(game.scoreTwo);
}

function randomDamage() {
  return Math.floor(Math.random() * (currentAutoMax() - currentAutoMin() + 1)) + currentAutoMin();
}

function updateHpUi() {
  hpText.textContent = Math.max(0, game.hp);
  hpFill.style.width = `${(Math.max(0, game.hp) / MAX_HP) * 100}%`;
}

function addLog(message) {
  const line = document.createElement("p");
  line.textContent = message;
  logList.prepend(line);
}

function setState(text) {
  stateText.textContent = text;
}

function clearTimer() {
  if (game.timer) {
    clearInterval(game.timer);
    game.timer = null;
  }
}

function finishGame(result) {
  if (game.ended) return;

  game.running = false;
  game.ended = true;
  clearTimer();
  updateHpUi();

  if (result === "p1") {
    game.scoreOne += 1;
    setState(`${game.playerOneName} 라운드 승리`);
    playerOneStatus.textContent = `${game.playerOneName} 승리 · ${game.playerOneChampion.name}`;
    playerOneStatus.className = "status win";
    playerTwoStatus.textContent = `${game.playerTwoName} 패배 · ${game.playerTwoChampion.name}`;
    playerTwoStatus.className = "status lose";
    addLog(`${game.playerOneName}(${game.playerOneChampion.name})가 ${game.stageIndex + 1}단계 막타를 가져갔습니다.`);
  } else if (result === "p2") {
    game.scoreTwo += 1;
    setState(`${game.playerTwoName} 라운드 승리`);
    playerTwoStatus.textContent = `${game.playerTwoName} 승리 · ${game.playerTwoChampion.name}`;
    playerTwoStatus.className = "status win";
    playerOneStatus.textContent = `${game.playerOneName} 패배 · ${game.playerOneChampion.name}`;
    playerOneStatus.className = "status lose";
    addLog(`${game.playerTwoName}(${game.playerTwoChampion.name})가 ${game.stageIndex + 1}단계 막타를 가져갔습니다.`);
  } else {
    setState("무승부");
    playerOneStatus.textContent = `${game.playerOneName} 막타 실패`;
    playerTwoStatus.textContent = `${game.playerTwoName} 막타 실패`;
    playerOneStatus.className = "status lose";
    playerTwoStatus.className = "status lose";
    addLog(`${game.stageIndex + 1}단계는 무승부입니다.`);
  }

  updateScoreUi();
  window.setTimeout(nextStageOrEndMatch, 1400);
}

function autoDrainTick() {
  if (!game.running || game.ended) return;

  game.hp -= randomDamage();
  updateHpUi();

  if (game.hp <= 0) {
    game.hp = 0;
    finishGame("draw");
  }
}

function smite(player) {
  if (!game.running || game.ended) return;
  if (player === 1 && game.playerOneUsed) return;
  if (player === 2 && game.playerTwoUsed) return;

  const champion = player === 1 ? game.playerOneChampion : game.playerTwoChampion;
  const userName = player === 1 ? game.playerOneName : game.playerTwoName;

  if (player === 1) {
    game.playerOneUsed = true;
    playerOneStatus.textContent = `${game.playerOneName} 강타 사용 · ${champion.name}`;
    playerOneStatus.className = "status used";
  } else {
    game.playerTwoUsed = true;
    playerTwoStatus.textContent = `${game.playerTwoName} 강타 사용 · ${champion.name}`;
    playerTwoStatus.className = "status used";
  }

  game.hp -= game.smiteDamage;
  triggerSmiteEffect(player);
  addLog(`${userName}(${champion.name})이(가) ${game.smiteDamage} 강타를 사용했습니다.`);
  updateHpUi();

  if (game.hp <= 0) {
    game.hp = 0;
    finishGame(player === 1 ? "p1" : "p2");
  }
}

function startStage() {
  clearTimer();
  game.hp = MAX_HP;
  game.running = true;
  game.ended = false;
  game.playerOneUsed = false;
  game.playerTwoUsed = false;
  game.smiteDamage = STAGES[game.stageIndex];

  playerOneStatus.textContent = `${game.playerOneName} 준비 완료 · ${game.playerOneChampion.name}`;
  playerTwoStatus.textContent = `${game.playerTwoName} 준비 완료 · ${game.playerTwoChampion.name}`;
  playerOneStatus.className = "status ready";
  playerTwoStatus.className = "status ready";

  setState(`${game.stageIndex + 1}단계 진행 중`);
  addLog(
    `${game.stageIndex + 1}단계 시작. 강타 ${game.smiteDamage}, 자동 감소 ${currentAutoMin()}~${currentAutoMax()}`
  );
  updateSmiteButtons();
  updateHpUi();

  game.timer = setInterval(autoDrainTick, TICK_MS);
}

function nextStageOrEndMatch() {
  if (game.stageIndex < STAGES.length - 1) {
    game.stageIndex += 1;
    startStage();
    return;
  }

  setState("매치 종료");

  if (game.scoreOne > game.scoreTwo) {
    finalResultText.textContent = `최종 승리 플레이어: ${game.playerOneName}`;
    addLog(`최종 승리 플레이어: ${game.playerOneName} (${game.scoreOne}:${game.scoreTwo})`);
  } else if (game.scoreTwo > game.scoreOne) {
    finalResultText.textContent = `최종 승리 플레이어: ${game.playerTwoName}`;
    addLog(`최종 승리 플레이어: ${game.playerTwoName} (${game.scoreTwo}:${game.scoreOne})`);
  } else {
    finalResultText.textContent = `최종 결과: 무승부`;
    addLog(`최종 결과: 무승부 (${game.scoreOne}:${game.scoreTwo})`);
  }
}

function startGame() {
  clearTimer();
  syncPlayerNames();
  game.stageIndex = 0;
  game.smiteDamage = STAGES[0];
  game.scoreOne = 0;
  game.scoreTwo = 0;
  logList.innerHTML = "";
  finalResultText.textContent = "매치 진행 중입니다.";
  updateScoreUi();

  addLog(`매치 시작. 1단계부터 5단계까지 계단식으로 진행됩니다.`);
  addLog(`${game.playerOneName}: ${game.playerOneChampion.name} / ${game.playerTwoName}: ${game.playerTwoChampion.name}`);

  startStage();
}

function resetGame() {
  clearTimer();
  game.hp = MAX_HP;
  game.running = false;
  game.ended = false;
  game.playerOneUsed = false;
  game.playerTwoUsed = false;
  game.stageIndex = 0;
  game.smiteDamage = STAGES[0];
  game.scoreOne = 0;
  game.scoreTwo = 0;
  game.playerOneChampion = champions[0];
  game.playerTwoChampion = champions[1];

  syncPlayerNames();
  playerOneStatus.textContent = `${game.playerOneName} 준비 완료`;
  playerTwoStatus.textContent = `${game.playerTwoName} 준비 완료`;
  playerOneStatus.className = "status ready";
  playerTwoStatus.className = "status ready";

  logList.innerHTML = "";
  addLog("이름, 챔피언을 고른 뒤 게임을 시작하세요.");
  setState("대기 중");
  finalResultText.textContent = "아직 매치가 시작되지 않았습니다.";
  updateChampionUi();
  updateSmiteButtons();
  highlightSelected();
  updateHpUi();
  updateScoreUi();
}

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "a") smite(1);
  if (key === "l") smite(2);
});

startButton.addEventListener("click", startGame);
resetButton.addEventListener("click", resetGame);
player1NameInput.addEventListener("input", syncPlayerNames);
player2NameInput.addEventListener("input", syncPlayerNames);

renderChampionGrid(player1Grid, "playerOneChampion");
renderChampionGrid(player2Grid, "playerTwoChampion");
resetGame();
