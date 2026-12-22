const passages = {
  easy: [
    "Typing fast comes with steady practice and calm focus. Keep your eyes on the line ahead, relax your shoulders, and let your fingers find a smooth rhythm across the keyboard without looking down.",
    "Small daily habits build real skill over time. Spend a few minutes each morning typing clean words, paying attention to spacing, and keeping your posture comfortable so your hands stay fresh.",
    "Good code is easy to read and simple to maintain. Clear variable names, short functions, and honest comments save hours of debugging whenever a project grows larger.",
    "A quiet desk, a good chair, and a clear goal make studying much easier. Break big tasks into small steps and finish one piece before jumping to the next.",
    "Reading books and articles every day expands your vocabulary naturally. When you type ideas in your own words, you remember them much better during exams or interviews.",
    "Patience matters when learning any new craft. Mistakes are normal at the start, and every slow, careful line you write today prepares you for higher speed tomorrow."
  ],
  medium: [
    "Responsive interfaces adapt smoothly across mobile screens, tablets, and desktops while keeping typography legible, spacing balanced, and interactive controls effortless to reach with one hand.",
    "Browser storage lets lightweight web apps remember user preferences, high scores, and unfinished drafts locally without requiring a backend server or forcing visitors to create an account.",
    "Consistent accuracy matters more than short bursts of speed. Fixing mistakes early and maintaining an even tempo keeps your momentum steady until the countdown timer reaches zero.",
    "Clean version control makes teamwork far less stressful. Writing descriptive commit messages and pushing small, focused updates helps you track down bugs quickly and roll back safely.",
    "Good user experience hides complexity behind simple layouts. Clear labels, helpful empty states, and fast keyboard feedback make everyday tools feel dependable and pleasant to use.",
    "Testing your work in real browsers often catches surprises that look fine on paper. Check narrow viewports, keyboard focus states, and print layouts before publishing a portfolio project.",
    "Building complete projects from scratch teaches more than watching tutorials alone. Every layout issue, state bug, and deployment error gives you practical problem-solving confidence."
  ],
  hard: [
    "Asynchronous workflows, strict input validation, and predictable state transitions prevent subtle regressions in interactive client-side applications, especially when users trigger rapid actions.",
    "Optimizing layout shifts, minimizing unnecessary DOM reflows, and measuring real-world latency turn a functional prototype into a dependable production tool across low-powered devices.",
    "Edge cases—such as rapid backspaces, pasted text, IME composition, and resized viewports—immediately reveal whether a typing engine truly handles real human input without losing accuracy.",
    "Accessible software respects keyboard navigation, contrast ratios, semantic landmarks, and screen-reader announcements so everyone can complete tasks without friction or hidden barriers.",
    "Separating presentation, state management, and persistence keeps vanilla JavaScript maintainable as features grow, making future refactors safer without rewriting the entire codebase.",
    "Performance budgets encourage disciplined engineering decisions: fewer external dependencies, smaller asset payloads, and thoughtful caching directly improve first paint and perceived responsiveness.",
    "Documentation bridges the gap between code and collaborators. Concise setup notes, clear trade-offs, and working demos help reviewers evaluate your engineering judgment in seconds."
  ]
};

const BEST_WPM_KEY = "typing_test_best_wpm_v1";

// Elements
const textDisplay = document.getElementById("textDisplay");
const hiddenInput = document.getElementById("hiddenInput");
const timerValue = document.getElementById("timerValue");
const wpmValue = document.getElementById("wpmValue");
const accuracyValue = document.getElementById("accuracyValue");
const errorsValue = document.getElementById("errorsValue");
const bestWpmValue = document.getElementById("bestWpmValue");
const resultCard = document.getElementById("resultCard");
const finalWpm = document.getElementById("finalWpm");
const finalAccuracy = document.getElementById("finalAccuracy");
const finalCorrect = document.getElementById("finalCorrect");
const finalErrors = document.getElementById("finalErrors");
const difficultySelect = document.getElementById("difficultySelect");
const restartBtn = document.getElementById("restartBtn");
const tryAgainBtn = document.getElementById("tryAgainBtn");
const durationPills = document.querySelectorAll(".pill");

// State
let duration = 30;
let timeLeft = 30;
let timerId = null;
let isRunning = false;
let isFinished = false;
let currentText = "";
let totalTyped = 0;
let totalErrors = 0;
let lastPassage = "";
let bestWpm = loadBestWpm();

function loadBestWpm() {
  try {
    const saved = Number(localStorage.getItem(BEST_WPM_KEY));
    return Number.isFinite(saved) && saved > 0 ? saved : 0;
  } catch {
    return 0;
  }
}

function saveBestWpm(wpm) {
  if (wpm > bestWpm) {
    bestWpm = wpm;
    bestWpmValue.textContent = String(bestWpm);
    try {
      localStorage.setItem(BEST_WPM_KEY, String(bestWpm));
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }
}

function pickPassage(level) {
  const pool = passages[level] || passages.medium;
  const candidates = pool.filter((item) => item !== lastPassage);
  const list = candidates.length ? candidates : pool;
  const chosen = list[Math.floor(Math.random() * list.length)];
  lastPassage = chosen;
  return chosen;
}

function renderPassage(typed = "") {
  const chars = currentText.split("");
  textDisplay.innerHTML = chars
    .map((char, index) => {
      let cls = "char";
      if (index < typed.length) {
        cls += typed[index] === char ? " correct" : " incorrect";
      } else if (index === typed.length && !isFinished) {
        cls += " current";
      }
      const safeChar = escapeHtml(char);
      return `<span class="${cls}">${safeChar}</span>`;
    })
    .join("");
}

function escapeHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function getElapsedSeconds() {
  return Math.max(duration - timeLeft, 1);
}

function computeStats(typed) {
  let correct = 0;
  for (let i = 0; i < typed.length; i++) {
    if (typed[i] === currentText[i]) {
      correct++;
    }
  }

  const elapsedMinutes = isRunning || isFinished ? getElapsedSeconds() / 60 : duration / 60;
  const grossWpm = isRunning || isFinished ? Math.round((correct / 5) / elapsedMinutes) : 0;
  const accuracy = totalTyped > 0 ? Math.max(0, Math.round(((totalTyped - totalErrors) / totalTyped) * 100)) : 100;

  return { grossWpm, accuracy, correct };
}

function updateLiveStats(typed = hiddenInput.value) {
  const { grossWpm, accuracy } = computeStats(typed);
  timerValue.textContent = `${timeLeft}s`;
  wpmValue.textContent = String(grossWpm);
  accuracyValue.textContent = `${accuracy}%`;
  errorsValue.textContent = String(totalErrors);
  bestWpmValue.textContent = String(bestWpm);
}

function startTimer() {
  if (isRunning || isFinished) return;
  isRunning = true;
  timerId = setInterval(() => {
    timeLeft -= 1;
    updateLiveStats();

    if (timeLeft <= 0) {
      timeLeft = 0;
      finishTest();
    }
  }, 1000);
}

function finishTest() {
  clearInterval(timerId);
  timerId = null;
  isRunning = false;
  isFinished = true;
  hiddenInput.disabled = true;

  const typed = hiddenInput.value;
  const { grossWpm, accuracy, correct } = computeStats(typed);

  saveBestWpm(grossWpm);
  updateLiveStats(typed);
  renderPassage(typed);

  finalWpm.textContent = String(grossWpm);
  finalAccuracy.textContent = `${accuracy}%`;
  finalCorrect.textContent = String(correct);
  finalErrors.textContent = String(totalErrors);
  resultCard.classList.remove("hidden");
}

function resetTest(newPassage = true) {
  clearInterval(timerId);
  timerId = null;
  isRunning = false;
  isFinished = false;
  timeLeft = duration;
  totalTyped = 0;
  totalErrors = 0;

  if (newPassage || !currentText) {
    currentText = pickPassage(difficultySelect.value);
  }

  hiddenInput.disabled = false;
  hiddenInput.value = "";
  resultCard.classList.add("hidden");

  renderPassage("");
  updateLiveStats("");
  focusInput();
}

function focusInput() {
  if (!hiddenInput.disabled) {
    hiddenInput.focus({ preventScroll: true });
  }
}

// Events
hiddenInput.addEventListener("input", () => {
  if (isFinished) return;

  let typed = hiddenInput.value;
  if (typed.length > currentText.length) {
    typed = typed.slice(0, currentText.length);
    hiddenInput.value = typed;
  }

  if (typed.length > 0 && !isRunning) {
    startTimer();
  }

  const latestIndex = typed.length - 1;
  if (latestIndex >= 0) {
    totalTyped += 1;
    if (typed[latestIndex] !== currentText[latestIndex]) {
      totalErrors += 1;
    }
  }

  renderPassage(typed);
  updateLiveStats(typed);

  if (typed.length === currentText.length) {
    finishTest();
  }
});

textDisplay.addEventListener("click", focusInput);
textDisplay.addEventListener("focus", focusInput);

durationPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    duration = Number(pill.dataset.time);
    durationPills.forEach((btn) => btn.classList.toggle("active", btn === pill));
    resetTest(false);
  });
});

difficultySelect.addEventListener("change", () => {
  resetTest(true);
});

restartBtn.addEventListener("click", () => {
  resetTest(true);
});

tryAgainBtn.addEventListener("click", () => {
  resetTest(true);
});

// Init
resetTest(true);