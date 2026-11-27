// Study Planner - plain JavaScript, no libraries.
//
// How it works, in 4 steps:
//   1. You add subjects (name, exam date, difficulty). They are saved in localStorage.
//   2. buildPlan() goes through every day from today until the last exam.
//   3. For each study hour of the day it picks the subject with the highest priority:
//         priority = difficulty / daysLeft / (hoursAlreadyGiven + 1)
//      - harder subject  -> higher priority
//      - closer exam     -> higher priority (smaller daysLeft)
//      - already studied a lot -> lower priority, so time gets shared
//   4. render() draws the days. Ticking a task saves it in localStorage too.

// ---------- Text in two languages ----------
const TEXT = {
  en: {
    title: 'Study Planner', addTitle: 'Add a subject', subject: 'Subject', examDate: 'Exam date',
    difficulty: 'How hard is it for you?', easy: 'Easy', medium: 'Medium', hard: 'Hard',
    addBtn: 'Add subject', settings: 'Your study time', hours: 'Hours per day', subjectsTitle: 'Subjects',
    clearAll: 'Clear everything', planTitle: 'Your plan', daysOff: 'Days off (no studying)',
    empty: 'Add a subject and its exam date. Your plan shows up here.',
    footer: 'A practice project by Hassan El Shazly. HTML, CSS and plain JavaScript. Your data stays in your browser (localStorage).',
    today: 'Today', exam: 'Exam', review: 'last review', h: 'h',
    errName: 'Please type a subject name.', errDate: 'Pick an exam date.', errPast: 'The exam date must be after today.',
    examOn: 'Exam', daysLeft: (n) => (n === 1 ? '1 day left' : n + ' days left'),
    done: (a, b) => a + ' of ' + b + ' hours done', confirmClear: 'Delete all subjects and progress?', lang: 'en-GB', btn: 'عربي',
  },
  ar: {
    title: 'مخطط المذاكرة', addTitle: 'أضف مادة', subject: 'المادة', examDate: 'تاريخ الامتحان',
    difficulty: 'صعوبتها عليك', easy: 'سهلة', medium: 'متوسطة', hard: 'صعبة',
    addBtn: 'أضف المادة', settings: 'وقت مذاكرتك', hours: 'ساعات المذاكرة في اليوم', subjectsTitle: 'المواد',
    clearAll: 'مسح كل شيء', planTitle: 'خطتك', daysOff: 'أيام إجازة (من غير مذاكرة)',
    empty: 'أضف مادة وتاريخ امتحانها وهتظهر خطتك هنا.',
    footer: 'مشروع تدريبي بواسطة حسن الشاذلي. HTML وCSS وJavaScript عادي. بياناتك بتفضل في متصفحك (localStorage).',
    today: 'النهارده', exam: 'امتحان', review: 'مراجعة أخيرة', h: 'س',
    errName: 'اكتب اسم المادة.', errDate: 'اختار تاريخ الامتحان.', errPast: 'تاريخ الامتحان لازم يكون بعد النهارده.',
    examOn: 'الامتحان', daysLeft: (n) => (n === 1 ? 'فاضل يوم' : 'فاضل ' + n + ' يوم'),
    done: (a, b) => 'خلصت ' + a + ' من ' + b + ' ساعة', confirmClear: 'تمسح كل المواد والتقدم؟', lang: 'ar-EG', btn: 'English',
  },
};

const COLORS = ['#ffd84d', '#7fd6b2', '#ff9f80', '#9db4ff', '#e3a7ff', '#b7e36a'];

// ---------- Saved data ----------
let state = JSON.parse(localStorage.getItem('planner') || 'null') || {
  lang: 'en',
  hours: 3,
  subjects: [], // { id, name, exam: 'YYYY-MM-DD', difficulty: 1-3, color }
  done: {},     // { 'date|subjectId': true }
};
// Older saved data has no daysOff yet
if (!Array.isArray(state.daysOff)) state.daysOff = []; // weekday numbers, 0 = Sunday ... 6 = Saturday
function save() {
  localStorage.setItem('planner', JSON.stringify(state));
}

// ---------- Helpers ----------
const $ = (id) => document.getElementById(id);
const t = (key) => TEXT[state.lang][key];
const DAY = 24 * 60 * 60 * 1000;

// Dates are handled as "YYYY-MM-DD" strings, built from local time (no timezone surprises)
function toKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}
function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function daysBetween(a, b) {
  return Math.round((fromKey(b) - fromKey(a)) / DAY);
}
function addDays(key, n) {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

// ---------- The planning algorithm ----------
function buildPlan() {
  const todayKey = toKey(new Date());
  const upcoming = state.subjects.filter((s) => s.exam >= todayKey);
  if (upcoming.length === 0) return [];

  const lastExam = upcoming.map((s) => s.exam).sort().pop();
  const given = {}; // hours given so far to each subject
  upcoming.forEach((s) => (given[s.id] = 0));

  const days = [];
  for (let key = todayKey; key <= lastExam; key = addDays(key, 1)) {
    const day = { date: key, tasks: [], exams: [] };

    // Subjects whose exam is today are shown as exams, no studying for them
    day.exams = upcoming.filter((s) => s.exam === key);

    // Subjects we can still study: exam is after this day
    const open = upcoming.filter((s) => s.exam > key);
    const isDayOff = state.daysOff.includes(fromKey(key).getDay());
    if (open.length > 0 && !isDayOff) {
      // The day before an exam is "last review" day for that subject
      const eve = open.filter((s) => daysBetween(key, s.exam) === 1);
      const counts = {};

      for (let h = 0; h < state.hours; h++) {
        // On the eve of an exam, the first hour always goes to that subject
        let pick;
        if (h === 0 && eve.length > 0) {
          pick = eve[0];
        } else {
          pick = open
            .map((s) => ({ s, p: s.difficulty / daysBetween(key, s.exam) / (given[s.id] + 1) }))
            .sort((a, b) => b.p - a.p)[0].s;
        }
        given[pick.id]++;
        counts[pick.id] = (counts[pick.id] || 0) + 1;
      }

      Object.keys(counts).forEach((id) => {
        const subject = open.find((s) => s.id === id);
        day.tasks.push({ subject, hours: counts[id], review: eve.includes(subject) });
      });
    }
    days.push(day);
  }
  return days;
}

// ---------- Drawing the page ----------
function render() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
  $('lang-btn').textContent = t('btn');
  $('lang-btn').setAttribute('aria-label', state.lang === 'en' ? 'Switch to Arabic' : 'Switch to English');
  $('hours').value = state.hours;
  document.title = t('title');
  renderDaysOff();
  renderSubjects();
  renderPlan();
}

// One small toggle per weekday. Starts on Sunday, labels follow the chosen language.
function renderDaysOff() {
  const box = $('days-off');
  box.innerHTML = '';
  for (let wd = 0; wd < 7; wd++) {
    const label = document.createElement('label');
    label.className = 'dow';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = state.daysOff.includes(wd);
    const span = document.createElement('span');
    // 2023-01-01 was a Sunday, so day number wd + 1 gives the right weekday
    span.textContent = new Date(2023, 0, wd + 1).toLocaleDateString(t('lang'), { weekday: 'short' });
    input.addEventListener('change', () => {
      state.daysOff = input.checked ? state.daysOff.concat(wd) : state.daysOff.filter((d) => d !== wd);
      save();
      renderPlan();
    });
    label.append(input, span);
    box.appendChild(label);
  }
}

function renderSubjects() {
  const list = $('subject-list');
  list.innerHTML = '';
  const todayKey = toKey(new Date());
  state.subjects
    .slice()
    .sort((a, b) => a.exam.localeCompare(b.exam))
    .forEach((s) => {
      const li = document.createElement('li');
      const left = daysBetween(todayKey, s.exam);
      li.innerHTML =
        '<span class="swatch"></span><div class="info"><strong></strong><small></small></div>' +
        '<button class="remove" type="button" aria-label="Remove">&times;</button>';
      li.querySelector('.swatch').style.background = s.color;
      li.querySelector('strong').textContent = s.name; // textContent keeps user text safe
      li.querySelector('small').textContent = formatDate(s.exam) + (left >= 0 ? ' \u00b7 ' + t('daysLeft')(left) : '');
      li.querySelector('.remove').addEventListener('click', () => {
        state.subjects = state.subjects.filter((x) => x.id !== s.id);
        // Also forget the ticks of this subject, so old data does not pile up in localStorage
        Object.keys(state.done).forEach((key) => {
          if (key.endsWith('|' + s.id)) delete state.done[key];
        });
        save();
        render();
      });
      list.appendChild(li);
    });
}

function renderPlan() {
  const plan = buildPlan();
  const box = $('plan');
  box.innerHTML = '';
  $('empty').style.display = plan.length ? 'none' : 'block';

  const todayKey = toKey(new Date());
  let total = 0;
  let finished = 0;

  plan.forEach((day, i) => {
    const date = fromKey(day.date);
    const el = document.createElement('div');
    el.className = 'day' + (day.date === todayKey ? ' today' : '') + (day.exams.length ? ' exam-day' : '');
    el.style.animationDelay = Math.min(i * 30, 400) + 'ms';

    const chip = document.createElement('div');
    chip.className = 'date-chip';
    chip.innerHTML = '<span class="dwd"></span><span class="dnum"></span><span class="dmon"></span>';
    chip.querySelector('.dwd').textContent = date.toLocaleDateString(t('lang'), { weekday: 'short' });
    chip.querySelector('.dnum').textContent = date.getDate();
    chip.querySelector('.dmon').textContent = date.toLocaleDateString(t('lang'), { month: 'short' });
    if (day.date === todayKey) {
      chip.insertAdjacentHTML('beforeend', '<span class="today-badge"></span>');
      chip.querySelector('.today-badge').textContent = t('today');
    }
    el.appendChild(chip);

    const tasks = document.createElement('div');
    tasks.className = 'tasks';

    day.exams.forEach((s) => {
      const row = document.createElement('div');
      row.className = 'exam-tag';
      row.textContent = t('exam') + ': ' + s.name;
      tasks.appendChild(row);
    });

    day.tasks.forEach((task) => {
      const id = day.date + '|' + task.subject.id;
      total += task.hours;
      if (state.done[id]) finished += task.hours;

      const label = document.createElement('label');
      label.className = 'task' + (state.done[id] ? ' done' : '');
      label.innerHTML = '<input type="checkbox" /><span class="dot"></span><span class="name"></span><span class="hrs"></span>';
      const box2 = label.querySelector('input');
      box2.checked = !!state.done[id];
      label.querySelector('.dot').style.background = task.subject.color;
      label.querySelector('.name').textContent = task.subject.name;
      if (task.review) {
        label.querySelector('.name').insertAdjacentHTML('beforeend', '<span class="review-tag"></span>');
        label.querySelector('.review-tag').textContent = t('review');
      }
      label.querySelector('.hrs').textContent = task.hours + ' ' + t('h');
      box2.addEventListener('change', () => {
        if (box2.checked) state.done[id] = true;
        else delete state.done[id];
        save();
        renderPlan();
      });
      tasks.appendChild(label);
    });

    el.appendChild(tasks);
    box.appendChild(el);
  });

  const pct = total ? Math.round((finished / total) * 100) : 0;
  $('bar-fill').style.width = pct + '%';
  $('progress-text').textContent = total ? t('done')(finished, total) : '';
}

function formatDate(key) {
  return fromKey(key).toLocaleDateString(t('lang'), { day: 'numeric', month: 'short', year: 'numeric' });
}

// ---------- Events ----------
$('subject-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('subject').value.trim();
  const exam = $('exam').value;
  const error = $('form-error');
  error.textContent = '';

  if (!name) return (error.textContent = t('errName'));
  if (!exam) return (error.textContent = t('errDate'));
  if (exam <= toKey(new Date())) return (error.textContent = t('errPast'));

  state.subjects.push({
    id: 's' + Date.now(),
    name,
    exam,
    difficulty: Number($('difficulty').value),
    color: COLORS[state.subjects.length % COLORS.length],
  });
  save();
  $('subject-form').reset();
  render();
});

$('hours').addEventListener('change', () => {
  const n = Math.min(8, Math.max(1, Number($('hours').value) || 1));
  state.hours = n;
  save();
  render();
});

$('lang-btn').addEventListener('click', () => {
  state.lang = state.lang === 'en' ? 'ar' : 'en';
  save();
  render();
});

$('clear-btn').addEventListener('click', () => {
  if (!confirm(t('confirmClear'))) return;
  state.subjects = [];
  state.done = {};
  save();
  render();
});

// Date input: the earliest allowed day is tomorrow
$('exam').min = addDays(toKey(new Date()), 1);

render();
