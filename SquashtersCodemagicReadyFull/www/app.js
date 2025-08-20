// Squashters Court Fitness — PWA
let timer = null;
let phase = 'prepare';
let remaining = 10;
let setIndex = 0;
let repIndex = 0;
let startedAt = null;

const el = (id) => document.getElementById(id);

function speak(text) {
  if (!el('voiceToggle').checked) return;
  try {
    const msg = new SpeechSynthesisUtterance(text);
    msg.rate = 0.95; msg.pitch = 1.0;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(msg);
  } catch(e) {}
}

function beep() {
  if (!el('beepToggle').checked) return;
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = 890; g.gain.value = 0.1;
  o.connect(g); g.connect(ctx.destination); o.start(); setTimeout(() => o.stop(), 160);
}

function getPattern(type) {
  if (type === 'sixPoint')  return ['Front-Left','Front-Right','Middle-Left','Middle-Right','Back-Left','Back-Right'];
  if (type === 'fourCorner')return ['Front-Left','Front-Right','Back-Left','Back-Right'];
  if (type === 'star')      return ['Front-Left','Middle-Right','Back-Left','Front-Right','Middle-Left','Back-Right'];
  if (type === 'custom') {
    const raw = el('customPattern').value.trim();
    if (!raw) return ['Front-Left','Front-Right','Middle-Left','Middle-Right','Back-Left','Back-Right'];
    return raw.split(',').map(s => s.trim()).filter(Boolean);
  }
  return ['Run baseline to service line','Run service line to back wall'];
}

function currentCue() {
  const type = el('workoutType').value;
  if (type === 'random') {
    const opt = ['Front-Left','Front-Right','Back-Left','Back-Right','Middle-Left','Middle-Right','Split step','Recover to the T'];
    return opt[Math.floor(Math.random()*opt.length)];
  }
  const pattern = getPattern(type);
  const absoluteRep = setIndex * parseInt(el('reps').value) + repIndex;
  return pattern[absoluteRep % pattern.length];
}

function updateChips() {
  el('chipSet').textContent = `Set ${setIndex+1}/${parseInt(el('sets').value)}`;
  el('chipRep').textContent = `Rep ${Math.min(repIndex+1, parseInt(el('reps').value))}/${parseInt(el('reps').value)}`;
  el('chipPhase').textContent = phase[0].toUpperCase()+phase.slice(1);
}

function updateTimer() {
  el('timer').textContent = remaining.toString();
}

function updateCue() {
  const cue = (phase === 'work') ? currentCue() : 'Recover to the T';
  el('instruction').textContent = cue;
}

function setPhase(next, seconds) {
  phase = next; remaining = seconds;
  updateChips(); updateTimer(); updateCue();
  if (next === 'work') { speak('Work'); beep(); speak(currentCue()); }
  else if (next === 'rest') speak('Rest');
  else if (next === 'setRest') speak('Set rest');
}

function tick() {
  if (remaining > 0) {
    remaining -= 1;
    updateTimer();
    if (phase === 'work' && remaining === Math.floor(parseInt(el('workTime').value)/2)) {
      speak(currentCue());
    }
    return;
  }
  const reps = parseInt(el('reps').value);
  const sets = parseInt(el('sets').value);
  const workTime = parseInt(el('workTime').value);
  const restTime = parseInt(el('restTime').value);
  const setRest = parseInt(el('setRest').value);

  if (phase === 'prepare') {
    setPhase('work', workTime);
  } else if (phase === 'work') {
    if (repIndex < reps - 1) {
      if (restTime > 0) { setPhase('rest', restTime); }
      else { repIndex++; setPhase('work', workTime); }
    } else {
      if (setIndex < sets - 1) {
        if (setRest > 0) { setPhase('setRest', setRest); }
        else { setIndex++; repIndex = 0; setPhase('work', workTime); }
      } else {
        stopTimer();
        phase = 'done'; updateChips(); el('chipPhase').textContent = 'Done';
        el('instruction').textContent = 'Workout complete 🎉';
        speak('Workout complete');
        saveHistory();
      }
    }
  } else if (phase === 'rest') {
    repIndex++;
    setPhase('work', workTime);
  } else if (phase === 'setRest') {
    setIndex++; repIndex = 0;
    setPhase('work', workTime);
  }
}

function startTimer() { if (!timer) { if (!startedAt) startedAt = new Date(); timer = setInterval(tick, 1000); } }
function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

function startWorkout() {
  beep();
  stopTimer();
  setIndex = 0; repIndex = 0; startedAt = new Date();
  setPhase('prepare', 10);
  startTimer();
}
function pauseWorkout() { stopTimer(); }
function skipPhase() { remaining = 0; tick(); }
function resetWorkout() {
  stopTimer(); phase = 'prepare'; remaining = 10;
  setIndex = 0; repIndex = 0; startedAt = null;
  updateChips(); updateTimer(); updateCue();
}

function saveHistory() {
  const endedAt = new Date();
  const rec = {
    date: endedAt.toISOString(),
    workout: el('workoutType').value,
    sets: parseInt(el('sets').value),
    reps: parseInt(el('reps').value),
    work: parseInt(el('workTime').value),
    rest: parseInt(el('restTime').value),
    setRest: parseInt(el('setRest').value),
    durationSec: Math.max(1, Math.floor((endedAt - startedAt)/1000))
  };
  const list = JSON.parse(localStorage.getItem('scf_history') || '[]');
  list.unshift(rec);
  localStorage.setItem('scf_history', JSON.stringify(list));
  renderHistory();
}

function renderHistory() {
  const list = JSON.parse(localStorage.getItem('scf_history') || '[]');
  const ul = document.getElementById('historyList');
  ul.innerHTML = '';
  list.forEach((s) => {
    const li = document.createElement('li');
    const left = document.createElement('div');
    left.textContent = `${new Date(s.date).toLocaleString()} — ${s.workout}`;
    const right = document.createElement('div');
    right.textContent = `${s.sets}×${s.reps}  •  ${s.durationSec}s`;
    li.append(left, right);
    ul.appendChild(li);
  });
}

function exportCSV() {
  const rows = JSON.parse(localStorage.getItem('scf_history') || '[]');
  const header = ['Date','Workout','Sets','Reps','Work(s)','Rest(s)','SetRest(s)','Duration(s)'];
  const csv = [header.join(',')].concat(rows.map(s => [
    new Date(s.date).toISOString(),
    s.workout, s.sets, s.reps, s.work, s.rest, s.setRest, s.durationSec
  ].join(','))).join('\\n');
  const blob = new Blob([csv], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'squashters_history.csv'; a.click();
  URL.revokeObjectURL(url);
}

function toggleCustomPattern() {
  const v = document.getElementById('workoutType').value;
  const wrap = document.getElementById('customPatternWrap');
  wrap.classList.toggle('hidden', v !== 'custom');
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('startBtn').addEventListener('click', startWorkout);
  document.getElementById('pauseBtn').addEventListener('click', pauseWorkout);
  document.getElementById('skipBtn').addEventListener('click', skipPhase);
  document.getElementById('resetBtn').addEventListener('click', resetWorkout);
  document.getElementById('exportBtn').addEventListener('click', exportCSV);
  document.getElementById('clearHistoryBtn').addEventListener('click', () => { localStorage.removeItem('scf_history'); renderHistory(); });
  document.getElementById('workoutType').addEventListener('change', toggleCustomPattern);
  toggleCustomPattern();
  renderHistory();
  resetWorkout();
});
