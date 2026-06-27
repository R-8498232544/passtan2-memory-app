const SAMPLE_WORDS = [
  {
    word: "admire",
    meaning: "を称賛する、に感心する",
    example: "I admire her courage and patience.",
    unit: "sample-1",
    phonetic: "/ədˈmaɪər/"
  },
  {
    word: "attempt",
    meaning: "を試みる、試み",
    example: "He made an attempt to solve the problem.",
    unit: "sample-1",
    phonetic: "/əˈtempt/"
  },
  {
    word: "benefit",
    meaning: "利益、恩恵、に利益をもたらす",
    example: "Daily practice will benefit your vocabulary.",
    unit: "sample-1",
    phonetic: "/ˈbenəfɪt/"
  },
  {
    word: "concern",
    meaning: "心配、関心事、に関係する",
    example: "Climate change is a global concern.",
    unit: "sample-2",
    phonetic: "/kənˈsɜːrn/"
  },
  {
    word: "decline",
    meaning: "減少する、を断る、減少",
    example: "The number of visitors declined last year.",
    unit: "sample-2",
    phonetic: "/dɪˈklaɪn/"
  },
  {
    word: "evidence",
    meaning: "証拠、根拠",
    example: "There is clear evidence of improvement.",
    unit: "sample-2",
    phonetic: "/ˈevɪdəns/"
  },
  {
    word: "frequent",
    meaning: "頻繁な",
    example: "Frequent review helps memory last longer.",
    unit: "sample-3",
    phonetic: "/ˈfriːkwənt/"
  },
  {
    word: "increase",
    meaning: "増える、を増やす、増加",
    example: "Reading can increase your vocabulary.",
    unit: "sample-3",
    phonetic: "/ɪnˈkriːs/"
  }
];

const DEFAULT_WORDS = Array.isArray(window.PASSTAN2_WORDS) && window.PASSTAN2_WORDS.length ? window.PASSTAN2_WORDS : SAMPLE_WORDS;
const STORAGE_KEY = "passtan2-deck-v2";
const PROGRESS_KEY = "passtan2-progress-v2";

const state = {
  deck: loadDeck(),
  progress: loadProgress(),
  view: "cards",
  filtered: [],
  index: 0,
  answerShown: false,
  quizCurrent: null,
  quizAnswered: false,
  touchStartX: 0,
  touchStartY: 0
};

const els = {
  deckMeta: document.querySelector("#deckMeta"),
  todayCount: document.querySelector("#todayCount"),
  knownCount: document.querySelector("#knownCount"),
  weakCount: document.querySelector("#weakCount"),
  rangeSelect: document.querySelector("#rangeSelect"),
  statusSelect: document.querySelector("#statusSelect"),
  shuffleToggle: document.querySelector("#shuffleToggle"),
  searchInput: document.querySelector("#searchInput"),
  cardIndex: document.querySelector("#cardIndex"),
  cardStatus: document.querySelector("#cardStatus"),
  wordText: document.querySelector("#wordText"),
  phoneticText: document.querySelector("#phoneticText"),
  meaningText: document.querySelector("#meaningText"),
  exampleText: document.querySelector("#exampleText"),
  answerArea: document.querySelector("#answerArea"),
  hintText: document.querySelector("#hintText"),
  flashcard: document.querySelector("#flashcard"),
  prevBtn: document.querySelector("#prevBtn"),
  showBtn: document.querySelector("#showBtn"),
  nextBtn: document.querySelector("#nextBtn"),
  weakBtn: document.querySelector("#weakBtn"),
  knownBtn: document.querySelector("#knownBtn"),
  speakBtn: document.querySelector("#speakBtn"),
  resetSessionBtn: document.querySelector("#resetSessionBtn"),
  exportBtn: document.querySelector("#exportBtn"),
  quizWord: document.querySelector("#quizWord"),
  quizChoices: document.querySelector("#quizChoices"),
  quizResult: document.querySelector("#quizResult"),
  newQuizBtn: document.querySelector("#newQuizBtn"),
  wordList: document.querySelector("#wordList"),
  listCount: document.querySelector("#listCount"),
  csvFile: document.querySelector("#csvFile"),
  downloadTemplateBtn: document.querySelector("#downloadTemplateBtn"),
  restoreSampleBtn: document.querySelector("#restoreSampleBtn"),
  updateNotice: document.querySelector("#updateNotice")
};

function loadDeck() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return DEFAULT_WORDS;
  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_WORDS;
  } catch {
    return DEFAULT_WORDS;
  }
}

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY)) || {};
  } catch {
    return {};
  }
}

function saveDeck() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.deck));
}

function saveProgress() {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(state.progress));
}

function wordId(entry) {
  return `${entry.unit || "unit"}::${entry.word}`;
}

function getWordStatus(entry) {
  return state.progress[wordId(entry)]?.status || "new";
}

function setWordStatus(entry, status) {
  const id = wordId(entry);
  state.progress[id] = {
    ...state.progress[id],
    status,
    lastStudied: new Date().toISOString()
  };
  saveProgress();
  render();
}

function recordWordStatus(entry, status) {
  const id = wordId(entry);
  state.progress[id] = {
    ...state.progress[id],
    status,
    lastStudied: new Date().toISOString()
  };
  saveProgress();
}

function todayKey(dateString) {
  return new Date(dateString).toLocaleDateString("ja-JP");
}

function updateRanges() {
  const units = [...new Set(state.deck.map((item) => item.unit || "未分類"))];
  const current = els.rangeSelect.value || "all";
  els.rangeSelect.innerHTML = `<option value="all">すべて</option>${units
    .map((unit) => `<option value="${escapeHtml(unit)}">${escapeHtml(unit)}</option>`)
    .join("")}`;
  els.rangeSelect.value = units.includes(current) ? current : "all";
}

function buildFiltered() {
  const query = els.searchInput.value.trim().toLowerCase();
  const range = els.rangeSelect.value;
  const status = els.statusSelect.value;
  let items = state.deck.filter((entry) => {
    const unitOk = range === "all" || (entry.unit || "未分類") === range;
    const statusOk = status === "all" || getWordStatus(entry) === status;
    const searchOk =
      !query ||
      [entry.word, entry.meaning, entry.example, entry.unit]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query));
    return unitOk && statusOk && searchOk;
  });
  if (els.shuffleToggle.checked) items = seededShuffle(items);
  state.filtered = items;
  if (state.index >= items.length) state.index = Math.max(0, items.length - 1);
}

function seededShuffle(items) {
  return [...items].sort((a, b) => hashString(wordId(a)) - hashString(wordId(b)));
}

function hashString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function renderStats() {
  const values = Object.values(state.progress);
  const today = new Date().toLocaleDateString("ja-JP");
  els.todayCount.textContent = values.filter((item) => item.lastStudied && todayKey(item.lastStudied) === today).length;
  els.knownCount.textContent = state.deck.filter((entry) => getWordStatus(entry) === "known").length;
  els.weakCount.textContent = state.deck.filter((entry) => getWordStatus(entry) === "weak").length;
  els.deckMeta.textContent = `${state.deck.length}語`;
}

function renderCard() {
  const entry = state.filtered[state.index];
  const hasEntry = Boolean(entry);
  [els.prevBtn, els.showBtn, els.nextBtn, els.weakBtn, els.knownBtn, els.speakBtn].forEach((button) => {
    button.disabled = !hasEntry;
  });
  if (!entry) {
    els.cardIndex.textContent = "0 / 0";
    els.cardStatus.textContent = "該当なし";
    els.wordText.textContent = "No words";
    els.phoneticText.textContent = "";
    els.meaningText.textContent = "";
    els.exampleText.textContent = "";
    els.hintText.textContent = "条件に合う単語がありません";
    els.answerArea.classList.add("hidden");
    return;
  }
  const status = getWordStatus(entry);
  els.cardIndex.textContent = `${state.index + 1} / ${state.filtered.length}${entry.no ? ` ・ No.${entry.no}` : ""}`;
  els.cardStatus.textContent = statusLabel(status);
  els.wordText.textContent = entry.word;
  els.phoneticText.textContent = entry.phonetic || "";
  els.meaningText.textContent = entry.meaning;
  els.exampleText.textContent = entry.example || "";
  els.answerArea.classList.toggle("hidden", !state.answerShown);
  els.hintText.textContent = state.answerShown ? "評価して次へ進む" : "カードをクリックして答えを表示";
}

function renderQuiz() {
  if (!state.quizCurrent || !state.filtered.includes(state.quizCurrent)) {
    makeQuiz();
    return;
  }
  els.quizWord.textContent = state.quizCurrent.word;
}

function makeQuiz() {
  if (!state.filtered.length) {
    els.quizWord.textContent = "No words";
    els.quizChoices.innerHTML = "";
    els.quizResult.textContent = "条件に合う単語がありません";
    state.quizCurrent = null;
    return;
  }
  state.quizAnswered = false;
  state.quizCurrent = state.filtered[Math.floor(Math.random() * state.filtered.length)];
  const distractors = state.deck
    .filter((entry) => wordId(entry) !== wordId(state.quizCurrent))
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  const choices = seededShuffle([state.quizCurrent, ...distractors]);
  els.quizWord.textContent = state.quizCurrent.word;
  els.quizChoices.innerHTML = choices
    .map((entry) => `<button class="choice" type="button" data-id="${escapeHtml(wordId(entry))}">${escapeHtml(entry.meaning)}</button>`)
    .join("");
  els.quizResult.textContent = "";
}

function answerQuiz(choiceId, button) {
  if (state.quizAnswered || !state.quizCurrent) return;
  state.quizAnswered = true;
  const correctId = wordId(state.quizCurrent);
  const correct = choiceId === correctId;
  button.classList.add(correct ? "correct" : "wrong");
  document.querySelectorAll(".choice").forEach((choice) => {
    if (choice.dataset.id === correctId) choice.classList.add("correct");
    choice.disabled = true;
  });
  recordWordStatus(state.quizCurrent, correct ? "known" : "weak");
  renderStats();
  renderList();
  els.quizResult.textContent = correct ? "正解" : `正解は「${state.quizCurrent.meaning}」`;
}

function renderList() {
  els.listCount.textContent = `${state.filtered.length}語`;
  els.wordList.innerHTML = state.filtered
    .map((entry) => {
      const status = getWordStatus(entry);
      return `<article class="word-item">
        <strong>${escapeHtml(entry.word)}</strong>
        <span>${escapeHtml(entry.meaning)}</span>
        <span class="status-pill">${statusLabel(status)}</span>
      </article>`;
    })
    .join("");
}

function render() {
  updateRanges();
  buildFiltered();
  renderStats();
  renderCard();
  renderList();
  if (state.view === "quiz") renderQuiz();
}

function statusLabel(status) {
  return { new: "未学習", weak: "苦手", known: "覚えた" }[status] || "未学習";
}

function showAnswer() {
  state.answerShown = true;
  renderCard();
}

function move(delta) {
  if (!state.filtered.length) return;
  state.index = (state.index + delta + state.filtered.length) % state.filtered.length;
  state.answerShown = false;
  renderCard();
}

function speakCurrent() {
  const entry = state.filtered[state.index];
  if (!entry || !("speechSynthesis" in window)) return;
  const utterance = new SpeechSynthesisUtterance(entry.word);
  utterance.lang = "en-US";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function parseCsv(text) {
  const rows = [];
  let field = "";
  let row = [];
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];
    if (char === '"' && inQuotes && next === '"') {
      field += '"';
      i += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      row.push(field);
      field = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") i += 1;
      row.push(field);
      if (row.some((value) => value.trim())) rows.push(row);
      field = "";
      row = [];
    } else {
      field += char;
    }
  }
  row.push(field);
  if (row.some((value) => value.trim())) rows.push(row);
  const headers = rows.shift()?.map((value) => value.trim().toLowerCase()) || [];
  return rows
    .map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index]?.trim() || ""])))
    .filter((entry) => entry.word && entry.meaning)
    .map((entry, index) => ({
      word: entry.word,
      meaning: entry.meaning,
      example: entry.example || "",
      unit: entry.unit || `unit-${Math.floor(index / 100) + 1}`,
      phonetic: entry.phonetic || ""
    }));
}

function download(filename, text, type = "text/plain") {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function exportProgress() {
  const rows = [["word", "meaning", "unit", "status", "lastStudied"]];
  state.deck.forEach((entry) => {
    const progress = state.progress[wordId(entry)] || {};
    rows.push([entry.word, entry.meaning, entry.unit || "", progress.status || "new", progress.lastStudied || ""]);
  });
  download("passtan2-progress.csv", rows.map(toCsvRow).join("\n"), "text/csv");
}

function toCsvRow(values) {
  return values.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    state.view = tab.dataset.view;
    document.querySelectorAll(".tab, .view").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    document.querySelector(`#${state.view}View`).classList.add("active");
    if (state.view === "quiz") makeQuiz();
    render();
  });
});

[els.rangeSelect, els.statusSelect, els.shuffleToggle, els.searchInput].forEach((input) => {
  input.addEventListener("input", () => {
    state.index = 0;
    state.answerShown = false;
    state.quizCurrent = null;
    render();
  });
});

els.flashcard.addEventListener("click", showAnswer);
els.flashcard.addEventListener(
  "touchstart",
  (event) => {
    const touch = event.changedTouches[0];
    state.touchStartX = touch.clientX;
    state.touchStartY = touch.clientY;
  },
  { passive: true }
);
els.flashcard.addEventListener(
  "touchend",
  (event) => {
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - state.touchStartX;
    const deltaY = touch.clientY - state.touchStartY;
    if (Math.abs(deltaX) > 54 && Math.abs(deltaY) < 42) {
      event.preventDefault();
      move(deltaX < 0 ? 1 : -1);
    }
  },
  { passive: false }
);
els.flashcard.addEventListener("keydown", (event) => {
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    showAnswer();
  }
});
els.showBtn.addEventListener("click", showAnswer);
els.prevBtn.addEventListener("click", () => move(-1));
els.nextBtn.addEventListener("click", () => move(1));
els.weakBtn.addEventListener("click", () => {
  const entry = state.filtered[state.index];
  if (entry) setWordStatus(entry, "weak");
  move(1);
});
els.knownBtn.addEventListener("click", () => {
  const entry = state.filtered[state.index];
  if (entry) setWordStatus(entry, "known");
  move(1);
});
els.speakBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  speakCurrent();
});
els.resetSessionBtn.addEventListener("click", () => {
  state.index = 0;
  state.answerShown = false;
  state.quizCurrent = null;
  render();
});
els.exportBtn.addEventListener("click", exportProgress);
els.newQuizBtn.addEventListener("click", makeQuiz);
els.quizChoices.addEventListener("click", (event) => {
  const button = event.target.closest(".choice");
  if (button) answerQuiz(button.dataset.id, button);
});
els.csvFile.addEventListener("change", async () => {
  const file = els.csvFile.files[0];
  if (!file) return;
  const text = await file.text();
  const deck = parseCsv(text);
  if (!deck.length) {
    alert("word と meaning を含むCSVを読み込めませんでした。");
    return;
  }
  state.deck = deck;
  state.progress = {};
  state.index = 0;
  saveDeck();
  saveProgress();
  render();
});
els.downloadTemplateBtn.addEventListener("click", () => {
  const template = "word,meaning,example,unit,phonetic\nexample,例・実例,This is an example sentence.,unit-1,/ɪɡˈzæmpəl/";
  download("passtan2-template.csv", template, "text/csv");
});
els.restoreSampleBtn.addEventListener("click", () => {
  state.deck = DEFAULT_WORDS;
  state.progress = {};
  state.index = 0;
  saveDeck();
  saveProgress();
  render();
});

document.addEventListener("keydown", (event) => {
  if (event.target.matches("input, select, button")) return;
  if (event.key === "ArrowRight") move(1);
  if (event.key === "ArrowLeft") move(-1);
  if (event.key === " ") {
    event.preventDefault();
    showAnswer();
  }
});

render();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("sw.js")
      .then((registration) => {
        if (registration.waiting) {
          els.updateNotice.hidden = false;
        }
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              els.updateNotice.hidden = false;
            }
          });
        });
      })
      .catch(() => {});
  });

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    window.location.reload();
  });

  els.updateNotice.addEventListener("click", async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    registration?.waiting?.postMessage({ type: "SKIP_WAITING" });
    els.updateNotice.hidden = true;
  });
}
