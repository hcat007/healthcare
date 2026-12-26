const $ = id => document.getElementById(id);
const KEY = 'mcq-progress';
let state = { current: 1, done: {} }; // done[n] = true if right on the first try
let tried = {};                       // wrong picks for unfinished questions

try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved && saved.done && QUESTIONS[saved.current - 1]) state = saved;
} catch (e) { /* storage unavailable: start fresh */ }

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };
const current = () => QUESTIONS[state.current - 1];
const inModule = m => QUESTIONS.filter(q => q.m === m);

MODULES.forEach((name, i) => $('module').add(new Option(`${i + 1}. ${name}`, i + 1)));
$('jump').max = QUESTIONS.length;

function render() {
  const q = current(), list = inModule(q.m), done = q.n in state.done;
  const finished = list.filter(x => x.n in state.done);

  $('module').value = q.m;
  $('jump').value = q.n;
  $('position').textContent = `Question ${q.n} of ${QUESTIONS.length} (${finished.length}/${list.length} done in this module)`;
  $('score').textContent = `Right first time: ${finished.filter(x => state.done[x.n]).length}/${finished.length}`;
  $('progress').max = list.length;
  $('progress').value = finished.length;
  $('topic').textContent = q.t;
  $('question').textContent = q.q;

  $('options').replaceChildren(...q.o.map((text, i) => {
    const b = document.createElement('button');
    b.textContent = `${'ABCD'[i]}. ${text}`;
    const wrong = (tried[q.n] || []).includes(i);
    if (done && i === q.a) b.className = 'right';
    if (wrong) b.className = 'wrong';
    b.disabled = done || wrong;
    b.onclick = () => choose(i);
    return b;
  }));

  setFeedback(done ? 'good' : tried[q.n] ? 'bad' : '',
    done ? 'Correct.' : tried[q.n] ? 'This answer is wrong. Please correct it.' : '');

  $('explanation').hidden = !done;
  if (done) {
    $('answer').textContent = `${'ABCD'[q.a]}. ${q.o[q.a]}`;
    $('principle').textContent = q.p;
    $('why').textContent = q.w;
    $('takeaway').textContent = q.k;
  }
  $('prev').disabled = q.n === 1;
  $('next').disabled = q.n === QUESTIONS.length;
}

function setFeedback(type, text) {
  $('feedback').className = type;
  $('feedback').textContent = text;
}

function choose(i) {
  const q = current();
  if (i === q.a) {
    state.done[q.n] = !tried[q.n];
    save();
  } else {
    (tried[q.n] ||= []).push(i);
  }
  render();
}

function go(n) {
  if (QUESTIONS[n - 1]) state.current = n;
  save();
  render();
}

$('module').onchange = e => go(inModule(Number(e.target.value))[0].n);
$('jump').onchange = e => go(Number(e.target.value));
$('prev').onclick = () => { go(state.current - 1); $('question').focus(); };
$('next').onclick = () => { go(state.current + 1); $('question').focus(); };

let armed = false; // second click confirms the reset
$('reset').onclick = () => {
  if (!armed) {
    armed = true;
    $('reset').textContent = 'Click again to reset';
    setTimeout(() => { armed = false; $('reset').textContent = 'Reset module'; }, 3000);
    return;
  }
  const list = inModule(current().m);
  list.forEach(q => { delete state.done[q.n]; delete tried[q.n]; });
  armed = false;
  $('reset').textContent = 'Reset module';
  go(list[0].n);
};

render();
