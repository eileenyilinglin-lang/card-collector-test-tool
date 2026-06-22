const albumColors = [
  "#ff4d6d",
  "#ff9f1c",
  "#ffc928",
  "#28a86b",
  "#20b7b5",
  "#3182ce",
  "#8b5cf6",
  "#e84a8a"
];

const defaultConfig = {
  drawCost: 285,
  albums: [
    { name: "Album_1", reward: 100, cards: makeCards(1, [0.0600, 0.0600, 0.0550, 0.0550, 0.0150, 0.0100]) },
    { name: "Album_2", reward: 200, cards: makeCards(7, [0.0575, 0.0575, 0.0500, 0.0500, 0.0075, 0.0045]) },
    { name: "Album_3", reward: 300, cards: makeCards(13, [0.0450, 0.0450, 0.0375, 0.0375, 0.0075, 0.0025]) },
    { name: "Album_4", reward: 400, cards: makeCards(19, [0.0400, 0.0400, 0.0375, 0.0275, 0.0045, 0.0015]) },
    { name: "Album_5", reward: 500, cards: makeCards(25, [0.0350, 0.0350, 0.0250, 0.0145, 0.0033, 0.0012]) },
    { name: "Album_6", reward: 1000, cards: makeCards(31, [0.0125, 0.0125, 0.0125, 0.0075, 0.0028, 0.0007]) },
    { name: "Album_7", reward: 2500, cards: makeCards(37, [0.0050, 0.0050, 0.0050, 0.0030, 0.0016, 0.0004]) },
    { name: "Album_8", reward: 5000, cards: makeCards(43, [0.0025, 0.0025, 0.0025, 0.0015, 0.0003, 0.0002]) }
  ],
  fullSetReward: 10000
};

const valueConfigV2 = {
  drawCost: 285,
  albums: [
    { name: "Album_1", reward: 100, cards: makeCards(1, [0.0600, 0.0600, 0.0550, 0.0550, 0.0175, 0.0075]) },
    { name: "Album_2", reward: 200, cards: makeCards(7, [0.0575, 0.0575, 0.0500, 0.0500, 0.0090, 0.0030]) },
    { name: "Album_3", reward: 300, cards: makeCards(13, [0.0450, 0.0450, 0.0375, 0.0375, 0.0085, 0.0015]) },
    { name: "Album_4", reward: 400, cards: makeCards(19, [0.0400, 0.0400, 0.0375, 0.0275, 0.0050, 0.0010]) },
    { name: "Album_5", reward: 500, cards: makeCards(25, [0.0350, 0.0350, 0.0250, 0.0145, 0.0038, 0.0007]) },
    { name: "Album_6", reward: 1000, cards: makeCards(31, [0.0125, 0.0125, 0.0125, 0.0075, 0.0028, 0.0004]) },
    { name: "Album_7", reward: 2500, cards: makeCards(37, [0.0050, 0.0050, 0.0050, 0.0030, 0.0018, 0.0002]) },
    { name: "Album_8", reward: 5000, cards: makeCards(43, [0.0025, 0.0025, 0.0025, 0.0015, 0.00068, 0.00012]) }
  ],
  fullSetReward: 20000
};

const testConfig = buildTestConfig();

let config = structuredClone(defaultConfig);
let state = createInitialState();
let autoTimer = null;
let autoMode = null;
let autoPausedForCelebration = false;
let celebrationTimer = null;
let activityCompleteTimer = null;

const elements = {
  appShell: document.querySelector("#appShell"),
  albums: document.querySelector("#albums"),
  drawButton: document.querySelector("#drawButton"),
  autoButton: document.querySelector("#autoButton"),
  turboButton: document.querySelector("#turboButton"),
  resetButton: document.querySelector("#resetButton"),
  eventPanel: document.querySelector("#eventPanel"),
  eventToggleButton: document.querySelector("#eventToggleButton"),
  drawCount: document.querySelector("#drawCount"),
  collectionCount: document.querySelector("#collectionCount"),
  totalCost: document.querySelector("#totalCost"),
  totalReward: document.querySelector("#totalReward"),
  rtpValue: document.querySelector("#rtpValue"),
  latestCard: document.querySelector("#latestCard"),
  eventLog: document.querySelector("#eventLog"),
  toastHost: document.querySelector("#toastHost"),
  activityCompleteOverlay: document.querySelector("#activityCompleteOverlay"),
  activityCompleteReward: document.querySelector("#activityCompleteReward"),
  activityCompleteClose: document.querySelector("#activityCompleteClose"),
  configInput: document.querySelector("#configInput"),
  applyConfigButton: document.querySelector("#applyConfigButton"),
  defaultConfigButton: document.querySelector("#defaultConfigButton"),
  testConfigButton: document.querySelector("#testConfigButton"),
  drawCostInput: document.querySelector("#drawCostInput"),
  overallProgressBar: document.querySelector("#overallProgressBar")
};

function buildTestConfig() {
  let cardIndex = 0;

  return {
    drawCost: defaultConfig.drawCost,
    fullSetReward: defaultConfig.fullSetReward,
    albums: defaultConfig.albums.map(album => ({
      name: album.name,
      reward: album.reward,
      cards: album.cards.map(card => {
        cardIndex += 1;

        return {
          id: card.id,
          name: card.name,
          probability: cardIndex <= 4 ? 0.03 : 0.02
        };
      })
    }))
  };
}

function makeCards(startId, probabilities) {
  return probabilities.map((probability, index) => ({
    id: startId + index,
    name: `C${String(startId + index).padStart(2, "0")}`,
    probability
  }));
}

function createInitialState() {
  return {
    draws: 0,
    ownedCards: new Set(),
    completedAlbums: new Set(),
    fullSetCompleted: false,
    totalReward: 0,
    latestCard: null,
    flashCardId: null,
    flashMode: null,
    flashNonce: 0,
    eventItems: []
  };
}

function allCards() {
  return config.albums.flatMap((album, albumIndex) =>
    album.cards.map(card => ({
      ...card,
      albumName: album.name,
      albumIndex
    }))
  );
}

function normalizeConfig(nextConfig) {
  if (!Array.isArray(nextConfig.albums) || nextConfig.albums.length === 0) {
    throw new Error("albums must be a non-empty array");
  }

  const normalized = {
    drawCost: Number(nextConfig.drawCost ?? config.drawCost ?? 0),
    fullSetReward: Number(nextConfig.fullSetReward ?? 0),
    albums: nextConfig.albums.map((album, albumIndex) => {
      if (!Array.isArray(album.cards) || album.cards.length === 0) {
        throw new Error(`album ${albumIndex + 1} cards must be a non-empty array`);
      }

      return {
        name: String(album.name ?? `Album ${albumIndex + 1}`),
        reward: Number(album.reward ?? 0),
        cards: album.cards.map((card, cardIndex) => ({
          id: card.id ?? `${albumIndex + 1}-${cardIndex + 1}`,
          name: String(card.name ?? `C${cardIndex + 1}`),
          probability: Number(card.probability ?? 1)
        }))
      };
    })
  };

  const totalProbability = normalized.albums
    .flatMap(album => album.cards)
    .reduce((sum, card) => sum + card.probability, 0);

  if (!Number.isFinite(totalProbability) || totalProbability <= 0) {
    throw new Error("total card probability must be greater than 0");
  }

  return normalized;
}

function weightedDraw() {
  const cards = allCards();
  const totalWeight = cards.reduce((sum, card) => sum + Math.max(card.probability, 0), 0);
  let roll = Math.random() * totalWeight;

  for (const card of cards) {
    roll -= Math.max(card.probability, 0);
    if (roll <= 0) {
      return card;
    }
  }

  return cards[cards.length - 1];
}

function drawCards(count) {
  let renderedDuringDraw = false;

  for (let index = 0; index < count; index += 1) {
    renderedDuringDraw = drawOneCard() || renderedDuringDraw;
  }

  if (!renderedDuringDraw) {
    render();
  }
}

function toggleAutoDraw(mode) {
  if ((autoTimer || autoPausedForCelebration) && autoMode === mode) {
    stopAutoDraw();
    return;
  }

  if (autoTimer || autoPausedForCelebration) {
    stopAutoDraw();
  }

  startAutoDraw(mode);
}

function startAutoDraw(mode = autoMode || "auto") {
  if (autoTimer) {
    return;
  }

  autoMode = mode;
  autoPausedForCelebration = false;
  updateAutoButtons("running");
  autoTimer = window.setInterval(() => {
    drawCards(1);
  }, getAutoDelay());
  drawCards(1);
}

function getAutoDelay() {
  return autoMode === "turbo" ? 100 : 1000;
}

function updateAutoButtons(status = "idle") {
  const buttons = [elements.autoButton, elements.turboButton];

  buttons.forEach(button => {
    button.classList.remove("is-running", "is-paused");
  });

  elements.autoButton.textContent = "Auto";
  elements.turboButton.textContent = "Turbo";
  document.body.classList.toggle("turbo-active", autoMode === "turbo" && status !== "idle");

  if (status === "idle" || !autoMode) {
    document.body.classList.remove("turbo-active");
    return;
  }

  const activeButton = autoMode === "turbo" ? elements.turboButton : elements.autoButton;

  if (status === "paused") {
    activeButton.textContent = "Paused";
    activeButton.classList.add("is-paused");
  } else {
    activeButton.textContent = "Stop";
    activeButton.classList.add("is-running");
  }
}

function stopAutoDraw() {
  if (!autoTimer && !autoPausedForCelebration) {
    return;
  }

  if (autoTimer) {
    window.clearInterval(autoTimer);
  }

  if (celebrationTimer) {
    window.clearTimeout(celebrationTimer);
  }

  autoTimer = null;
  celebrationTimer = null;
  autoMode = null;
  autoPausedForCelebration = false;
  updateAutoButtons("idle");
}

function stopAutoControlsOnly() {
  if (autoTimer) {
    window.clearInterval(autoTimer);
  }

  autoTimer = null;
  autoMode = null;
  autoPausedForCelebration = false;
  updateAutoButtons("idle");
}

function pauseAutoForCelebration() {
  if (!autoTimer) {
    return;
  }

  window.clearInterval(autoTimer);
  autoTimer = null;
  autoPausedForCelebration = true;
  updateAutoButtons("paused");

  if (celebrationTimer) {
    window.clearTimeout(celebrationTimer);
  }

  celebrationTimer = window.setTimeout(() => {
    celebrationTimer = null;

    if (autoPausedForCelebration) {
      autoPausedForCelebration = false;
      startAutoDraw();
    }
  }, 1800);
}

function drawOneCard() {
  const card = weightedDraw();
  const wasNew = !state.ownedCards.has(card.id);

  state.draws += 1;
  state.latestCard = { ...card, wasNew };

  if (wasNew) {
    state.ownedCards.add(card.id);
    state.flashCardId = card.id;
    state.flashMode = "new";
    state.flashNonce += 1;
    addEvent(`第 ${state.draws} 抽：新卡 ${card.name}（${card.albumName}）`);
  } else {
    state.flashCardId = card.id;
    state.flashMode = "duplicate";
    state.flashNonce += 1;
    addEvent(`第 ${state.draws} 抽：重複卡 ${card.name}（${card.albumName}）`);
  }

  const playedAlbumCelebration = checkAlbumCompletion();
  checkFullSetCompletion(playedAlbumCelebration);
  return playedAlbumCelebration;
}

function checkAlbumCompletion() {
  let playedCelebration = false;

  config.albums.forEach(album => {
    if (state.completedAlbums.has(album.name)) {
      return;
    }

    const completed = album.cards.every(card => state.ownedCards.has(card.id));

    if (completed) {
      state.completedAlbums.add(album.name);
      state.totalReward += album.reward;
      addEvent(`${album.name} 收集完成，獲得 ${formatNumber(album.reward)}`);
      showToast("卡冊完成", `${album.name} 已收集滿，獲得 ${formatNumber(album.reward)}`, "reward");
      render();
      playAlbumCelebration(album.name);
      playedCelebration = true;
      pauseAutoForCelebration();

      if (!autoPausedForCelebration) {
        if (celebrationTimer) {
          window.clearTimeout(celebrationTimer);
        }

        celebrationTimer = window.setTimeout(() => {
          celebrationTimer = null;
        }, 1800);
      }
    }
  });

  return playedCelebration;
}

function checkFullSetCompletion(waitForAlbumCelebration = false) {
  if (state.fullSetCompleted) {
    return;
  }

  const completed = allCards().every(card => state.ownedCards.has(card.id));

  if (completed) {
    state.fullSetCompleted = true;
    state.totalReward += config.fullSetReward;
    addEvent(`全冊收集完成，獲得 ${formatNumber(config.fullSetReward)}`);
    stopAutoControlsOnly();
    renderSummary();
    renderEvents();

    if (waitForAlbumCelebration) {
      activityCompleteTimer = window.setTimeout(() => {
        activityCompleteTimer = null;
        showActivityCompleteOverlay();
      }, 1800);
    } else {
      showActivityCompleteOverlay();
    }
  }
}

function showActivityCompleteOverlay() {
  elements.activityCompleteReward.textContent = formatNumber(config.fullSetReward);
  elements.activityCompleteOverlay.hidden = false;
}

function hideActivityCompleteOverlay() {
  elements.activityCompleteOverlay.hidden = true;
}

function addEvent(message) {
  state.eventItems.unshift(message);
  state.eventItems = state.eventItems.slice(0, 80);
}

function resetGame() {
  stopAutoDraw();
  if (activityCompleteTimer) {
    window.clearTimeout(activityCompleteTimer);
    activityCompleteTimer = null;
  }
  hideActivityCompleteOverlay();
  state = createInitialState();
  render();
  addEvent("已重置");
  renderEvents();
}

function applyConfigFromTextarea() {
  try {
    stopAutoDraw();
    const parsed = JSON.parse(elements.configInput.value);
    config = normalizeConfig({
      ...parsed,
      drawCost: Number(elements.drawCostInput.value)
    });
    elements.drawCostInput.value = config.drawCost;
    resetGame();
    syncConfigText();
    showToast("設定已套用", "抽卡池與卡冊設定已更新", "reward");
  } catch (error) {
    showToast("設定錯誤", error.message, "duplicate");
  }
}

function applyValueConfigV2() {
  applyPresetConfig(valueConfigV2, "數值設定v2已套用", "已套用 cost 285、最新卡片機率與全冊獎勵");
}

function applyTestConfig() {
  applyPresetConfig(testConfig, "測試設定已套用", "前 4 張 3%，其餘 44 張 2%");
}

function applyDefaultConfig() {
  applyPresetConfig(defaultConfig, "數值設定已套用", "已恢復目前正式機率設定");
}

function applyPresetConfig(preset, title, message) {
  stopAutoDraw();
  config = normalizeConfig(structuredClone(preset));
  elements.drawCostInput.value = config.drawCost;
  resetGame();
  syncConfigText();
  showToast(title, message, "reward");
}

function render() {
  renderSummary();
  renderAlbums();
  renderLatestCard();
  renderEvents();
}

function renderSummary() {
  const totalCards = allCards().length;
  const ownedCount = state.ownedCards.size;
  const progress = totalCards === 0 ? 0 : ownedCount / totalCards;

  elements.drawCount.textContent = formatNumber(state.draws);
  elements.collectionCount.textContent = `${ownedCount} / ${totalCards}`;
  elements.totalCost.textContent = formatNumber(state.draws * config.drawCost);
  elements.totalReward.textContent = formatNumber(state.totalReward);
  elements.rtpValue.textContent = formatPercent(calculateRtp());
  elements.overallProgressBar.style.width = `${Math.min(progress * 100, 100)}%`;
}

function calculateRtp() {
  const cost = state.draws * config.drawCost;

  if (cost <= 0) {
    return 0;
  }

  return state.totalReward / cost;
}

function renderAlbums() {
  elements.albums.innerHTML = "";

  config.albums.forEach((album, albumIndex) => {
    const ownedCount = album.cards.filter(card => state.ownedCards.has(card.id)).length;
    const isComplete = ownedCount === album.cards.length;
    const albumNode = document.createElement("article");
    albumNode.className = `album${isComplete ? " complete" : ""}`;
    albumNode.style.setProperty("--album-color", albumColors[albumIndex % albumColors.length]);
    albumNode.dataset.albumName = album.name;

    albumNode.innerHTML = `
      <div class="album-head">
        <div>
          <div class="album-title">${escapeHtml(album.name)}</div>
          <span>${ownedCount} / ${album.cards.length}</span>
        </div>
        <div class="album-reward">${formatNumber(album.reward)}</div>
      </div>
      <div class="card-grid">
        ${album.cards.map(card => {
          const owned = state.ownedCards.has(card.id);
          const reveal = owned && card.id === state.flashCardId
            ? ` ${state.flashMode === "new" ? "new-reveal" : "duplicate-reveal"}`
            : "";
          return `
            <div class="card-slot${owned ? " owned" : ""}${reveal}" data-flash="${state.flashNonce}" title="${escapeHtml(card.name)}">
              ${escapeHtml(card.name)}
            </div>
          `;
        }).join("")}
      </div>
    `;

    elements.albums.appendChild(albumNode);
  });
}

function playAlbumCelebration(albumName) {
  const albumIndex = config.albums.findIndex(album => album.name === albumName);
  const albumNode = elements.albums.querySelector(`[data-album-name="${cssEscape(albumName)}"]`);

  if (!albumNode) {
    return;
  }

  albumNode.classList.add("celebrating");
  albumNode.querySelector(".album-reward")?.classList.add("reward-pop");
  albumNode.querySelector(".album-complete-burst")?.remove();
  albumNode.insertAdjacentHTML("beforeend", renderAlbumCelebration(albumIndex));

  window.setTimeout(() => {
    albumNode.classList.remove("celebrating");
    albumNode.querySelector(".album-reward")?.classList.remove("reward-pop");
    albumNode.querySelector(".album-complete-burst")?.remove();
  }, 1800);
}

function cssEscape(value) {
  if (window.CSS && typeof window.CSS.escape === "function") {
    return window.CSS.escape(value);
  }

  return String(value).replaceAll('"', '\\"');
}

function renderAlbumCelebration(albumIndex) {
  const colors = ["#ff4d6d", "#ffc928", "#28a86b", "#3182ce", "#8b5cf6", "#ff9f1c"];
  const confetti = Array.from({ length: 18 }, (_, index) => {
    const angle = (index / 18) * Math.PI * 2;
    const distance = 42 + (index % 4) * 14;
    const x = Math.round(Math.cos(angle) * distance);
    const y = Math.round(42 + Math.sin(angle) * distance * 0.65);
    const color = colors[(index + albumIndex) % colors.length];
    const rotate = (index * 37) % 180;

    return `<span class="confetti" style="--confetti-x:${x}px; --confetti-y:${y}px; --confetti-color:${color}; --confetti-rotate:${rotate}deg"></span>`;
  }).join("");

  return `
    <div class="album-complete-burst">
      ${confetti}
      <div class="album-complete-text">恭喜集滿！</div>
    </div>
  `;
}

function renderLatestCard() {
  if (!state.latestCard) {
    elements.latestCard.className = "latest-card";
    elements.latestCard.textContent = "尚未抽卡";
    return;
  }

  const marker = state.latestCard.wasNew ? "新卡" : "重複卡";
  elements.latestCard.className = `latest-card ${state.latestCard.wasNew ? "is-new" : "is-duplicate"}`;
  elements.latestCard.textContent = `${marker}：${state.latestCard.name}（${state.latestCard.albumName}）`;
}

function renderEvents() {
  elements.eventLog.innerHTML = state.eventItems
    .map(item => `<li>${escapeHtml(item)}</li>`)
    .join("");
}

function showToast(title, body, type) {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `<strong>${escapeHtml(title)}</strong><span>${escapeHtml(body)}</span>`;
  elements.toastHost.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, 3600);
}

function syncConfigText() {
  elements.configInput.value = JSON.stringify(config, null, 2);
}

function formatNumber(value) {
  return Number(value).toLocaleString("zh-TW", {
    maximumFractionDigits: 2
  });
}

function formatPercent(value) {
  return `${(Number(value) * 100).toLocaleString("zh-TW", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}%`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

elements.drawButton.addEventListener("click", () => drawCards(1));
elements.autoButton.addEventListener("click", () => toggleAutoDraw("auto"));
elements.turboButton.addEventListener("click", () => toggleAutoDraw("turbo"));
elements.resetButton.addEventListener("click", resetGame);
elements.activityCompleteClose.addEventListener("click", hideActivityCompleteOverlay);
elements.eventToggleButton.addEventListener("click", () => {
  const collapsed = elements.eventPanel.classList.toggle("collapsed");
  elements.appShell.classList.toggle("event-open", !collapsed);
});
elements.applyConfigButton.addEventListener("click", applyValueConfigV2);
elements.defaultConfigButton.addEventListener("click", applyDefaultConfig);
elements.testConfigButton.addEventListener("click", applyTestConfig);
elements.drawCostInput.addEventListener("change", () => {
  config.drawCost = Number(elements.drawCostInput.value);
  syncConfigText();
  renderSummary();
});

config = normalizeConfig(defaultConfig);
syncConfigText();
render();
