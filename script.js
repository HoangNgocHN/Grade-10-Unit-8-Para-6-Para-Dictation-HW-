// ╔══════════════════════════════════════════════════════════════════╗
// ║  LISTENING GAP-FILL EXERCISE — script.js                        ║
// ║  Architecture: CONFIG → DATA → STATE → AUDIO → RENDER → LOGIC  ║
// ╚══════════════════════════════════════════════════════════════════╝


// ┌──────────────────────────────────────────────────────────────────┐
// │  SECTION 1 · CONFIG                                              │
// │  All env-level settings. Change once, affects everything.       │
// └──────────────────────────────────────────────────────────────────┘

const CONFIG = {
  sheetUrl:   "https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec",
  audioFile:  "Paragraph_6.mp3",
  skipSec:    10,
  minNameLen: 2,
  toastMs:    3500,
};


// ┌──────────────────────────────────────────────────────────────────┐
// │  SECTION 2 · EXERCISE DATA                                       │
// │  Edit EXERCISE_META and PARAGRAPH to reuse for any exercise.    │
// │  { text } = plain text  |  { blank, id, answer } = input field  │
// └──────────────────────────────────────────────────────────────────┘

const EXERCISE_META = {
  unit:      "Unit 8",
  paragraph: "Paragraph 6",
  title:     "New ways to learn",
};

const PARAGRAPH = [
  { text: "Technology allows teachers to remove the " },
  { blank: true, id: 1, answer: "physical" },
  { text: " difficulties of traditional classrooms, and " },
  { blank: true, id: 2, answer: "offer" },
  { text: " students a way to connect their programmes with the real world. For example, a history teacher can take her students on a " },
  { blank: true, id: 3, answer: "virtual tour" },
  { text: " of the Independence Palace. Many educational tools also offer a " },
  { blank: true, id: 4, answer: "variety" },
  { text: " of functions that promote teamwork. Students can hold online meetings with classmates from different places. They can also easily share and edit projects with each other. " },
  { blank: true, id: 5, answer: "Moreover" },
  { text: ", technology makes it easier for students to find information quickly and " },
  { blank: true, id: 6, answer: "accurately" },
  { text: ". Search engines and e-books are replacing " },
  { blank: true, id: 7, answer: "traditional" },
  { text: " textbooks. In the 21st century labour market, students need to have more computer skills. By adding these new technologies to the regular syllabus, schools want to " },
  { blank: true, id: 8, answer: "prepare" },
  { text: " their students for the modern " },
  { blank: true, id: 9, answer: "office" },
  { text: "." },
];

// Derived — do not edit
const BLANKS       = PARAGRAPH.filter(s => s.blank);
const TOTAL_BLANKS = BLANKS.length;


// ┌──────────────────────────────────────────────────────────────────┐
// │  SECTION 3 · APPLICATION STATE                                   │
// └──────────────────────────────────────────────────────────────────┘

function freshState() {
  return {
    studentName: "",
    startTime:   null,   // ISO timestamp when exercise begins
    endTime:     null,   // ISO timestamp when submitted
    audioPlays:  0,      // number of times play was pressed
    answers:     {},     // { [blankId]: typedString }
    editLog:     [],     // [{ blankId, before, after, at }]
    results:     {},     // { [blankId]: true | false }
  };
}

let T = freshState();


// ┌──────────────────────────────────────────────────────────────────┐
// │  SECTION 4 · AUDIO ENGINE                                        │
// └──────────────────────────────────────────────────────────────────┘

let audio     = null;
let isPlaying = false;

function initAudio() {
  audio = new Audio(CONFIG.audioFile);
  audio.addEventListener('ended',          onAudioEnded);
  audio.addEventListener('timeupdate',     updateSeekbar);
  audio.addEventListener('loadedmetadata', updateSeekbar);
}

function onAudioEnded() {
  isPlaying = false;
  updatePlayBtn();
}

function togglePlay() {
  if (!audio) return;
  if (isPlaying) {
    audio.pause();
    isPlaying = false;
  } else {
    audio.play();
    isPlaying = true;
    T.audioPlays++;
    updatePlayCount();
  }
  updatePlayBtn();
}

function skip(sec) {
  if (!audio) return;
  audio.currentTime = Math.max(0, Math.min(audio.duration || 0, audio.currentTime + sec));
  updateSeekbar();
}

function seekTo(pct) {
  if (!audio || !audio.duration) return;
  audio.currentTime = (pct / 100) * audio.duration;
}

function updatePlayBtn() {
  const btn = document.getElementById('playBtn');
  if (!btn) return;
  btn.classList.toggle('playing', isPlaying);
  btn.innerHTML = isPlaying ? pauseSVG() : playSVG();
}

function updatePlayCount() {
  const el = document.getElementById('playCount');
  if (el) el.textContent = T.audioPlays;
}

function updateSeekbar() {
  if (!audio) return;
  const cur = audio.currentTime || 0;
  const dur = audio.duration    || 0;
  const pct = dur ? (cur / dur) * 100 : 0;

  const bar = document.getElementById('seekbar');
  if (bar) { bar.value = pct; bar.style.backgroundSize = pct + '% 100%'; }

  const ct = document.getElementById('currentTime');
  const dt = document.getElementById('duration');
  if (ct) ct.textContent = fmtTime(cur);
  if (dt) dt.textContent = fmtTime(dur);
}


// ┌──────────────────────────────────────────────────────────────────┐
// │  SECTION 5 · SCREENS                                             │
// └──────────────────────────────────────────────────────────────────┘

const app = document.getElementById('app');

// ── 5a · LOGIN ────────────────────────────────────────────────────
function renderLogin() {
  app.innerHTML = `
    <div class="login-wrap">
      <div class="login-badge">${EXERCISE_META.unit} · ${EXERCISE_META.paragraph} · Homework</div>
      <h1 class="login-title">Listening &<br>Gap-fill Exercise</h1>
      <p class="login-sub">Listen to the audio and fill in the blanks</p>
      <div class="login-card">
        <label class="field-label" for="nameInput">Your name</label>
        <input class="field-input" id="nameInput" type="text"
          placeholder="Enter your full name…"
          autocomplete="name" autocorrect="off"
          onkeydown="if(event.key==='Enter') startExercise()">
        <button class="start-btn" id="startBtn" onclick="startExercise()" disabled>
          ${arrowSVG()} Start exercise
        </button>
      </div>
    </div>
  `;
  const input = document.getElementById('nameInput');
  const btn   = document.getElementById('startBtn');
  input.addEventListener('input', () => {
    btn.disabled = input.value.trim().length < CONFIG.minNameLen;
  });
  input.focus();
}

function startExercise() {
  const name = document.getElementById('nameInput').value.trim();
  if (name.length < CONFIG.minNameLen) return;
  T             = freshState();
  T.studentName = name;
  T.startTime   = new Date().toISOString();
  renderExercise();
  initAudio();
}

// ── 5b · EXERCISE ─────────────────────────────────────────────────
function renderExercise() {
  app.innerHTML = `
    ${headerHTML()}
    ${audioPlayerHTML()}
    ${progressBarHTML()}
    <div class="paragraph-wrap">${buildParagraphHTML()}</div>
    ${submitRowHTML()}
  `;
  attachBlankListeners();
  document.getElementById('blank1')?.focus();
}

function headerHTML() {
  return `
    <div class="ex-header">
      <div class="ex-meta">
        <div class="ex-badge">${EXERCISE_META.unit} · ${EXERCISE_META.paragraph}</div>
        <div class="ex-title">${EXERCISE_META.title}</div>
      </div>
      <div class="student-chip"><span class="dot"></span>${T.studentName}</div>
    </div>`;
}

function audioPlayerHTML() {
  return `
    <div class="audio-wrap">
      <div class="audio-controls">
        <button class="skip-btn" onclick="skip(-${CONFIG.skipSec})" title="Back ${CONFIG.skipSec}s">
          ${skipBackSVG()}<span class="skip-label">${CONFIG.skipSec}</span>
        </button>
        <button class="play-btn" id="playBtn" onclick="togglePlay()">
          ${playSVG()}
        </button>
        <button class="skip-btn" onclick="skip(${CONFIG.skipSec})" title="Forward ${CONFIG.skipSec}s">
          ${skipFwdSVG()}<span class="skip-label">${CONFIG.skipSec}</span>
        </button>
        <div class="audio-info">
          <div class="audio-label">Audio · ${EXERCISE_META.paragraph}</div>
          <div class="audio-name">${CONFIG.audioFile}</div>
        </div>
        <div class="audio-counter">Plays: <span id="playCount">0</span></div>
      </div>
      <div class="audio-seek-row">
        <span class="audio-time" id="currentTime">0:00</span>
        <input class="seekbar" id="seekbar" type="range" min="0" max="100" value="0" step="0.1"
          oninput="seekTo(this.value)" style="background-size:0% 100%">
        <span class="audio-time right" id="duration">0:00</span>
      </div>
    </div>`;
}

function progressBarHTML() {
  return `
    <div class="progress-strip">
      <span class="prog-label">Filled</span>
      <div class="prog-bar"><div class="prog-fill" id="progFill" style="width:0%"></div></div>
      <span class="prog-count" id="progCount">0 / ${TOTAL_BLANKS}</span>
    </div>`;
}

function buildParagraphHTML() {
  return PARAGRAPH.map(seg => {
    if (!seg.blank) return seg.text;
    const width = Math.max(80, seg.answer.length * 12 + 40);
    return `
      <span class="blank-group">
        <span class="blank-num">(${seg.id})</span>
        <input class="blank-input" id="blank${seg.id}" data-id="${seg.id}"
          type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"
          style="width:${width}px"
          placeholder="${'_'.repeat(Math.max(4, seg.answer.length))}">
      </span>`;
  }).join('');
}

function submitRowHTML() {
  return `
    <div class="submit-wrap">
      <div class="hint-text">${infoSVG()} Fill in all ${TOTAL_BLANKS} blanks to submit</div>
      <button class="submit-btn" id="submitBtn" onclick="submitExercise()" disabled>
        ${checkSVG()} Submit
      </button>
    </div>`;
}

function attachBlankListeners() {
  BLANKS.forEach(seg => {
    const input = document.getElementById(`blank${seg.id}`);
    if (!input) return;

    input.addEventListener('input', () => {
      T.answers[seg.id] = input.value;
      updateProgress();
    });

    let prevVal = '';
    input.addEventListener('keydown', () => { prevVal = input.value; });
    input.addEventListener('keyup', e => {
      const cur = input.value;
      if ((e.key === 'Backspace' || e.key === 'Delete') && prevVal.length > cur.length && prevVal.trim()) {
        T.editLog.push({ blankId: seg.id, before: prevVal, after: cur, at: new Date().toISOString() });
      }
    });

    input.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const ids = BLANKS.map(s => s.id);
      const idx = ids.indexOf(seg.id);
      if (idx < ids.length - 1) document.getElementById(`blank${ids[idx + 1]}`)?.focus();
      else document.getElementById('submitBtn')?.focus();
    });
  });
}

function updateProgress() {
  const filled = BLANKS.filter(s => T.answers[s.id]?.trim()).length;
  const pct    = filled / TOTAL_BLANKS * 100;
  const pf = document.getElementById('progFill');
  const pc = document.getElementById('progCount');
  const sb = document.getElementById('submitBtn');
  if (pf) pf.style.width = pct + '%';
  if (pc) pc.textContent = `${filled} / ${TOTAL_BLANKS}`;
  if (sb) sb.disabled    = filled < TOTAL_BLANKS;
}

// ── 5c · RESULT ───────────────────────────────────────────────────
function renderResult({ correct, wrong }) {
  const pct   = Math.round(correct / TOTAL_BLANKS * 100);
  const emoji = pct === 100 ? '🏆' : pct >= 78 ? '⭐' : pct >= 56 ? '📖' : '💪';
  const msg   = pct === 100 ? 'Outstanding! Every blank correct!'
    : pct >= 78 ? 'Great job! Just a few more to polish.'
    : pct >= 56 ? 'Good effort! Keep practising.'
    : 'Keep going — practice makes perfect!';

  const dur = Math.round((new Date(T.endTime) - new Date(T.startTime)) / 1000);

  const rows = BLANKS.map(s => `
    <div class="detail-row ${T.results[s.id] ? 'correct' : 'wrong'}">
      <div class="detail-num">(${s.id})</div>
      <div class="detail-student">${T.answers[s.id] || '—'}</div>
      <div class="detail-correct">Answer: <strong>${s.answer}</strong></div>
      <div class="detail-icon">${T.results[s.id] ? '✅' : '❌'}</div>
    </div>`).join('');

  app.innerHTML = `
    <div class="result-header">
      <span class="result-icon">${emoji}</span>
      <div class="result-title">${T.studentName}</div>
      <div class="result-sub">
        ${msg} · ${formatDuration(dur)} · ${T.audioPlays} play${T.audioPlays !== 1 ? 's' : ''} · ${T.editLog.length} edit${T.editLog.length !== 1 ? 's' : ''}
      </div>
    </div>
    <div class="score-grid">
      <div class="score-box correct"><div class="sb-val">${correct}</div><div class="sb-label">✅ Correct</div></div>
      <div class="score-box wrong">  <div class="sb-val">${wrong}</div>  <div class="sb-label">❌ Wrong</div></div>
      <div class="score-box pct">   <div class="sb-val">${pct}%</div>   <div class="sb-label">Score</div></div>
    </div>
    <div class="result-detail">${rows}</div>
    <div class="result-actions">
      <button class="action-btn secondary" onclick="retryExercise()">🔁 Try again</button>
      <button class="action-btn primary"   onclick="newStudent()">👤 New student</button>
    </div>
  `;
}


// ┌──────────────────────────────────────────────────────────────────┐
// │  SECTION 6 · GRADING & SUBMIT                                    │
// └──────────────────────────────────────────────────────────────────┘

function normalise(s) {
  return (s || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function submitExercise() {
  if (audio) { audio.pause(); isPlaying = false; }
  T.endTime = new Date().toISOString();

  let correct = 0, wrong = 0;
  BLANKS.forEach(seg => {
    const ok = normalise(T.answers[seg.id]) === normalise(seg.answer);
    T.results[seg.id] = ok;
    ok ? correct++ : wrong++;
    const inp = document.getElementById(`blank${seg.id}`);
    if (inp) { inp.disabled = true; inp.classList.add(ok ? 'correct' : 'wrong'); }
  });

  document.getElementById('submitBtn').disabled = true;
  sendToSheet({ correct, wrong });
}

function retryExercise() {
  T = { ...freshState(), studentName: T.studentName, startTime: new Date().toISOString() };
  renderExercise();
  initAudio();
}

function newStudent() {
  T = freshState();
  renderLogin();
}


// ┌──────────────────────────────────────────────────────────────────┐
// │  SECTION 7 · GOOGLE SHEET INTEGRATION                           │
// │  Add new tracked fields here → they appear as sheet columns.    │
// └──────────────────────────────────────────────────────────────────┘

function sendToSheet({ correct, wrong }) {
  showSending(true);
  const dur = Math.round((new Date(T.endTime) - new Date(T.startTime)) / 1000);

  const payload = {
    // Identity
    studentName:  T.studentName,
    unit:         EXERCISE_META.unit,
    paragraph:    EXERCISE_META.paragraph,
    // Timing
    startTime:    formatDate(T.startTime),
    endTime:      formatDate(T.endTime),
    durationSec:  dur,
    // Engagement
    audioPlays:   T.audioPlays,
    hesitations:  T.editLog.length,
    editLog:      JSON.stringify(T.editLog),
    // Score
    totalBlanks:  TOTAL_BLANKS,
    correct,
    wrong,
    score:        Math.round(correct / TOTAL_BLANKS * 100),
    // Per-blank
    ...Object.fromEntries(BLANKS.map(s => [`blank${s.id}`,    T.answers[s.id] || ''])),
    ...Object.fromEntries(BLANKS.map(s => [`blank${s.id}_ok`, T.results[s.id] ? 'YES' : 'NO'])),
  };

  fetch(CONFIG.sheetUrl, {
    method: 'POST', mode: 'no-cors',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
    .then(()  => { showSending(false); showToast('✅ Submitted successfully!', 'success'); renderResult({ correct, wrong }); })
    .catch(() => { showSending(false); showToast('⚠️ Sheet send failed — results still shown', 'error'); renderResult({ correct, wrong }); });
}


// ┌──────────────────────────────────────────────────────────────────┐
// │  SECTION 8 · UI UTILITIES                                        │
// └──────────────────────────────────────────────────────────────────┘

function showSending(show) {
  let el = document.getElementById('sendingOverlay');
  if (show && !el) {
    el = document.createElement('div');
    el.id = 'sendingOverlay'; el.className = 'sending-overlay';
    el.innerHTML = `
      <div class="sending-spinner"></div>
      <div class="sending-text">Submitting…</div>
      <div class="sending-sub">Please do not close the page</div>`;
    document.body.appendChild(el);
  } else if (!show && el) { el.remove(); }
}

let toastTimer = null;
function showToast(msg, type = '') {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = msg; el.className = `toast ${type}`;
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), CONFIG.toastMs);
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
}
function formatDuration(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
function fmtTime(s) {
  if (!s || isNaN(s)) return '0:00';
  return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
}


// ┌──────────────────────────────────────────────────────────────────┐
// │  SECTION 9 · SVG ICONS                                           │
// └──────────────────────────────────────────────────────────────────┘

function playSVG()     { return `<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>`; }
function pauseSVG()    { return `<svg viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>`; }
function skipBackSVG() { return `<svg viewBox="0 0 24 24"><path d="M11.99 5V1l-5 5 5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6h-2c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg>`; }
function skipFwdSVG()  { return `<svg viewBox="0 0 24 24"><path d="M12 5V1l5 5-5 5V7c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6h2c0 4.42-3.58 8-8 8s-8-3.58-8-8 3.58-8 8-8z"/></svg>`; }
function checkSVG()    { return `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>`; }
function arrowSVG()    { return `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/></svg>`; }
function infoSVG()     { return `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>`; }


// ┌──────────────────────────────────────────────────────────────────┐
// │  BOOT                                                            │
// └──────────────────────────────────────────────────────────────────┘

renderLogin();
