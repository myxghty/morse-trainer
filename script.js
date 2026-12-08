// ---------- Elements ----------
const key = document.getElementById("key");
const codeEl = document.getElementById("code");
const textEl = document.getElementById("text");
const freeBox = document.getElementById("freeBox");
const learnBox = document.getElementById("learnBox");
const listenBox = document.getElementById("listenBox");
const freeBtn = document.getElementById("freeBtn");
const learnBtn = document.getElementById("learnBtn");
const listenBtn = document.getElementById("listenBtn");
const clearBtn = document.getElementById("clearBtn");
const targetEl = document.getElementById("target");
const hintEl = document.getElementById("hint");
const feedbackEl = document.getElementById("feedback");
const progressEl = document.getElementById("progress");
const playBtn = document.getElementById("playBtn");
const choicesEl = document.getElementById("choices");
const listenFeedbackEl = document.getElementById("listenFeedback");
const listenScoreEl = document.getElementById("listenScore");

// ---------- Settings ----------
const DOT_MAX = 200;
const LETTER_GAP = 600;
const WORD_GAP = 1400;
const STREAK_TO_UNLOCK = 5;
const UNIT = 90;

// ---------- Morse tables ----------
const MORSE = {
  ".-": "A", "-...": "B", "-.-.": "C", "-..": "D", ".": "E",
  "..-.": "F", "--.": "G", "....": "H", "..": "I", ".---": "J",
  "-.-": "K", ".-..": "L", "--": "M", "-.": "N", "---": "O",
  ".--.": "P", "--.-": "Q", ".-.": "R", "...": "S", "-": "T",
  "..-": "U", "...-": "V", ".--": "W", "-..-": "X", "-.--": "Y",
  "--..": "Z"
};

const LETTER_TO_MORSE = {};
for (const [pattern, letter] of Object.entries(MORSE)) {
  LETTER_TO_MORSE[letter] = pattern;
}

const ORDER = "ETIANMSURWDKGOHVFLPJBXCYZQ";

// ---------- State ----------
let mode = "free";
let pressStart = 0;
let isDown = false;
let current = "";
let gapTimer;
let spaceTimer;

let unlocked = Number(localStorage.getItem("morse-unlocked")) || 2;
let streak = 0;
let targetLetter = "";
let waiting = false;

let listenLetter = "";
let listenCorrect = 0;
let listenTotal = 0;

// ---------- Sound ----------
const audio = new AudioContext();
let osc = null;

function beepOn() {
  osc = audio.createOscillator();
  const volume = audio.createGain();
  osc.frequency.value = 600;
  volume.gain.value = 0.2;
  osc.connect(volume);
  volume.connect(audio.destination);
  osc.start();
}

function beepOff() {
  if (osc) {
    osc.stop();
    osc = null;
  }
}

function playPattern(pattern) {
  audio.resume();
  let t = audio.currentTime + 0.1;

  for (const symbol of pattern) {
    const length = symbol === "." ? UNIT : UNIT * 3;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = 600;
    g.gain.value = 0.2;
    o.connect(g);
    g.connect(audio.destination);
    o.start(t);
    o.stop(t + length / 1000);
    t += (length + UNIT) / 1000;
  }
}

// ---------- Pressing and releasing ----------
function press() {
  if (mode === "listen") return;
  if (isDown || waiting) return;
  isDown = true;
  audio.resume();
  clearTimeout(gapTimer);
  clearTimeout(spaceTimer);
  pressStart = Date.now();
  key.classList.add("down");
  beepOn();
}

function release() {
  if (!isDown) return;
  isDown = false;
  beepOff();
  key.classList.remove("down");

  const held = Date.now() - pressStart;
  current += held < DOT_MAX ? "." : "-";
  codeEl.textContent = prettify(current);

  gapTimer = setTimeout(finishLetter, LETTER_GAP);

  if (mode === "free") {
    spaceTimer = setTimeout(addSpace, WORD_GAP);
  }
}

function prettify(pattern) {
  return pattern.replaceAll(".", "·").replaceAll("-", "–").split("").join(" ");
}

// ---------- Finishing a letter ----------
function finishLetter() {
  const letter = MORSE[current];

  if (mode === "learn") {
    checkAnswer(letter);
  } else {
    textEl.textContent += letter || "?";
  }

  current = "";
  codeEl.textContent = "";
}

function addSpace() {
  if (textEl.textContent && !textEl.textContent.endsWith(" ")) {
    textEl.textContent += " ";
  }
}

// ---------- Learn mode ----------
function pickTarget() {
  const pool = ORDER.slice(0, unlocked);
  let next;
  do {
    next = pool[Math.floor(Math.random() * pool.length)];
  } while (next === targetLetter && pool.length > 1);

  targetLetter = next;
  targetEl.textContent = targetLetter;
  hintEl.textContent = prettify(LETTER_TO_MORSE[targetLetter]);
  feedbackEl.textContent = "";
  feedbackEl.className = "feedback";
  updateProgress();
}

function checkAnswer(letter) {
  waiting = true;

  if (letter === targetLetter) {
    streak++;
    feedbackEl.textContent = `✅ Correct! (${streak}/${STREAK_TO_UNLOCK})`;
    feedbackEl.className = "feedback good";

    if (streak >= STREAK_TO_UNLOCK && unlocked < ORDER.length) {
      unlocked++;
      streak = 0;
      localStorage.setItem("morse-unlocked", unlocked);
      const newLetter = ORDER[unlocked - 1];
      feedbackEl.textContent = `🎉 New letter unlocked: ${newLetter}  (${prettify(LETTER_TO_MORSE[newLetter])})`;
    }
  } else {
    streak = 0;
    feedbackEl.textContent = `❌ That was ${letter || "not a letter"}. Try again!`;
    feedbackEl.className = "feedback bad";
  }

  setTimeout(() => {
    waiting = false;
    pickTarget();
  }, 1200);
}

function updateProgress() {
  progressEl.textContent = `Letters learned: ${unlocked} / ${ORDER.length}`;
}

// ---------- Listen mode ----------
function newListenRound() {
  const pool = ORDER.slice(0, unlocked);
  let next;
  do {
    next = pool[Math.floor(Math.random() * pool.length)];
  } while (next === listenLetter && pool.length > 1);

  listenLetter = next;
  listenFeedbackEl.textContent = "";
  listenFeedbackEl.className = "feedback";
  buildChoices(pool);
  playPattern(LETTER_TO_MORSE[listenLetter]);
}

function buildChoices(pool) {
  choicesEl.innerHTML = "";
  for (const letter of pool) {
    const btn = document.createElement("button");
    btn.className = "choice";
    btn.textContent = letter;
    btn.addEventListener("click", () => checkListen(letter));
    choicesEl.appendChild(btn);
  }
}

function checkListen(guess) {
  if (waiting) return;
  waiting = true;
  listenTotal++;

  if (guess === listenLetter) {
    listenCorrect++;
    listenFeedbackEl.textContent = `✅ Yes! ${listenLetter} = ${prettify(LETTER_TO_MORSE[listenLetter])}`;
    listenFeedbackEl.className = "feedback good";
  } else {
    listenFeedbackEl.textContent = `❌ It was ${listenLetter} (${prettify(LETTER_TO_MORSE[listenLetter])})`;
    listenFeedbackEl.className = "feedback bad";
  }
  listenScoreEl.textContent = `Score: ${listenCorrect} / ${listenTotal}`;

  setTimeout(() => {
    waiting = false;
    newListenRound();
  }, 1500);
}

// ---------- Switching modes ----------
function setMode(newMode) {
  mode = newMode;
  current = "";
  codeEl.textContent = "";
  clearTimeout(gapTimer);
  clearTimeout(spaceTimer);
  waiting = false;

  freeBox.hidden = mode !== "free";
  learnBox.hidden = mode !== "learn";
  listenBox.hidden = mode !== "listen";
  key.hidden = mode === "listen";
  codeEl.hidden = mode === "listen";

  freeBtn.classList.toggle("active", mode === "free");
  learnBtn.classList.toggle("active", mode === "learn");
  listenBtn.classList.toggle("active", mode === "listen");

  if (mode === "learn") {
    streak = 0;
    pickTarget();
  }
  if (mode === "listen") {
    listenCorrect = 0;
    listenTotal = 0;
    listenScoreEl.textContent = "Score: 0 / 0";
    newListenRound();
  }
}

// ---------- Buttons ----------
freeBtn.addEventListener("click", () => setMode("free"));
learnBtn.addEventListener("click", () => setMode("learn"));
listenBtn.addEventListener("click", () => setMode("listen"));
clearBtn.addEventListener("click", () => { textEl.textContent = ""; });
playBtn.addEventListener("click", () => playPattern(LETTER_TO_MORSE[listenLetter]));

// ---------- Key and keyboard input ----------
key.addEventListener("pointerdown", press);
key.addEventListener("pointerup", release);
key.addEventListener("pointerleave", release);
key.addEventListener("pointercancel", release);
key.addEventListener("contextmenu", (e) => e.preventDefault());

document.addEventListener("keydown", (e) => {
  if (mode === "listen") {
    const letter = e.key.toUpperCase();
    if (/^[A-Z]$/.test(letter) && ORDER.slice(0, unlocked).includes(letter)) {
      checkListen(letter);
    }
    if (e.key === " ") {
      e.preventDefault();
      playBtn.click();
    }
    return;
  }
  if (e.key === " ") {
    e.preventDefault();
    if (!e.repeat) press();
  }
});

document.addEventListener("keyup", (e) => {
  if (e.key === " ") {
    e.preventDefault();
    release();
  }
});

// ---------- Start ----------
updateProgress();