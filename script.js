// Study Planner - plain JavaScript, no libraries.
//
// How it works, in 4 steps:
//   1. You add subjects (name, exam date, difficulty). They are saved in localStorage.
//   2. buildPlan() walks every day from today until the last exam.
//   3. For each study hour of the day it picks the subject with the highest priority:
//        priority = difficulty / daysLeft / (hoursAlreadyGiven + 1)
//      - harder subject -> higher priority
//      - closer exam    -> higher priority (fewer days left)
//      - already studied a lot -> lower priority, so the time is shared
//   4. render() draws the page. Ticking a task is saved in localStorage too.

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
    daysLeft: (n) => (n === 1 ? '1 day left' : n + ' days left'),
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
    daysLeft: (n) => (n === 1 ? 'فاضل يوم' : 'فاضل ' + n + ' يوم'),
    done: (a, b) => 'خلصت ' + a + ' من ' + b + ' ساعة', confirmClear: 'تمسح كل المواد والتقدم؟', lang: 'ar-EG', btn: 'English',
  },
};

// The dot color of each subject, in order. Starts again after 6 subjects.
const COLORS = ['#ffd84d', '#7fd6b2', '#ff9f80', '#9db4ff', '#e3a7ff', '#b7e36a'];

// ---------- Saved data ----------
const STORAGE_KEY = 'planner';

// What we save: subjects, ticks, hours per day, language, days off.
// The default values cover a first visit and data saved by an older version of the page.
// If the saved data is damaged or storage is blocked, start fresh instead of breaking the page.
function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch (error) {
    return {};
  }
}
const SAVED = loadSaved();
let state = { lang: 'en', hours: 3, subjects: [], done: {}, daysOff: [], ...SAVED };

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    // Storage full or blocked: the page still works, the change just is not kept after reload.
  }
}

// ---------- Small helpers ----------
const $ = (id) => document.getElementById(id);
const text = (key) => TEXT[state.lang][key];
const DAY_MS = 24 * 60 * 60 * 1000;

// Build one element: make('span', 'dot', '3 h')
function make(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

// Dates are kept as "YYYY-MM-DD" strings built from local time, so there are
// no timezone surprises.
function toKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

// Today's date as a "YYYY-MM-DD" key.
function getTodayKey() {
  return toKey(new Date());
}

function fromKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function daysBetween(start, end) {
  return Math.round((fromKey(end) - fromKey(start)) / DAY_MS);
}

function addDays(key, amount) {
  const date = fromKey(key);
  date.setDate(date.getDate() + amount);
  return toKey(date);
}

function formatDate(key) {
  return fromKey(key).toLocaleDateString(text('lang'), { day: 'numeric', month: 'short', year: 'numeric' });
}

// ---------- The planning algorithm ----------
function buildPlan() {
  const todayKey = getTodayKey();
  const upcoming = state.subjects.filter((subject) => subject.exam >= todayKey);
  if (upcoming.length === 0) return [];

  const lastExam = upcoming.map((subject) => subject.exam).sort().pop();
  const hoursGiven = {}; // hours each subject already got in this plan
  upcoming.forEach((subject) => (hoursGiven[subject.id] = 0));

  // How much a subject wants the next hour: harder and closer means a bigger number.
  function priority(subject, dayKey) {
    return subject.difficulty / daysBetween(dayKey, subject.exam) / (hoursGiven[subject.id] + 1);
  }

  const days = [];
  for (let dayKey = todayKey; dayKey <= lastExam; dayKey = addDays(dayKey, 1)) {
    const exams = upcoming.filter((subject) => subject.exam === dayKey); // exams on this day
    const open = upcoming.filter((subject) => subject.exam > dayKey);    // subjects still to study
    const isDayOff = state.daysOff.includes(fromKey(dayKey).getDay());
    const tasks = [];

    if (open.length > 0 && !isDayOff) {
      // The day before an exam is "last review" for that subject
      const eve = open.filter((subject) => daysBetween(dayKey, subject.exam) === 1);
      const hoursToday = {}; // subject id -> hours on this day

      for (let hour = 0; hour < state.hours; hour++) {
        // The first hour of an exam eve always goes to that subject
        const pick =
          hour === 0 && eve.length > 0
            ? eve[0]
            : open.reduce((best, subject) => (priority(subject, dayKey) > priority(best, dayKey) ? subject : best));

        hoursGiven[pick.id]++;
        hoursToday[pick.id] = (hoursToday[pick.id] || 0) + 1;
      }

      for (const subjectId of Object.keys(hoursToday)) {
        const subject = open.find((item) => item.id === subjectId);
        tasks.push({ subject, hours: hoursToday[subjectId], review: eve.includes(subject) });
      }
    }

    days.push({ date: dayKey, exams, tasks });
  }

  return days;
}

// ---------- Drawing the page ----------
function render() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((element) => (element.textContent = text(element.dataset.i18n)));
  $('lang-btn').textContent = text('btn');
  $('lang-btn').setAttribute('aria-label', state.lang === 'en' ? 'Switch to Arabic' : 'Switch to English');
  $('hours').value = state.hours;
  document.title = text('title');
  renderDaysOff();
  renderSubjects();
  renderPlan();
}

// One small checkbox per weekday, starting on Sunday. Labels follow the chosen language.
function renderDaysOff() {
  const box = $('days-off');
  box.innerHTML = '';

  for (let weekday = 0; weekday < 7; weekday++) {
    const label = make('label', 'dow');
    const checkbox = make('input');
    checkbox.type = 'checkbox';
    checkbox.checked = state.daysOff.includes(weekday);

    // 2023-01-01 was a Sunday, so weekday + 1 gives the right day of the week
    const dayName = new Date(2023, 0, weekday + 1).toLocaleDateString(text('lang'), { weekday: 'short' });

    checkbox.addEventListener('change', () => {
      state.daysOff = checkbox.checked
        ? state.daysOff.concat(weekday)
        : state.daysOff.filter((day) => day !== weekday);
      save();
      renderPlan(); // only the plan changes, the rest of the page stays as it is
    });

    label.append(checkbox, make('span', '', dayName));
    box.appendChild(label);
  }
}

// The list of subjects, earliest exam first.
function renderSubjects() {
  const list = $('subject-list');
  list.innerHTML = '';
  const todayKey = getTodayKey();

  const byExamDate = state.subjects.slice().sort((a, b) => a.exam.localeCompare(b.exam));

  for (const subject of byExamDate) {
    const daysLeftCount = daysBetween(todayKey, subject.exam);
    const swatch = make('span', 'swatch');
    swatch.style.background = subject.color;

    const info = make('div', 'info');
    info.append(
      make('strong', '', subject.name), // textContent, so the user's own text stays safe
      make('small', '', formatDate(subject.exam) + (daysLeftCount >= 0 ? ' \u00b7 ' + text('daysLeft')(daysLeftCount) : ''))
    );

    const removeButton = make('button', 'remove', '\u00d7');
    removeButton.type = 'button';
    removeButton.setAttribute('aria-label', 'Remove ' + subject.name); // name it, so screen readers know which subject
    removeButton.addEventListener('click', () => {
      state.subjects = state.subjects.filter((item) => item.id !== subject.id);
      dropTicksFor(subject.id); // forget its ticks, so old data does not pile up
      save();
      render();
      $('subject').focus(); // the removed button is gone, so move focus somewhere useful
    });

    const row = make('li');
    row.append(swatch, info, removeButton);
    list.appendChild(row);
  }
}

// Forget the ticked tasks of a subject that was deleted.
function dropTicksFor(subjectId) {
  for (const key of Object.keys(state.done)) {
    if (key.endsWith('|' + subjectId)) delete state.done[key];
  }
}

// The plan itself: one card per day, with a checkbox per task.
function renderPlan() {
  const plan = buildPlan();
  const box = $('plan');
  box.innerHTML = '';
  $('empty').style.display = plan.length ? 'none' : 'block';

  let totalHours = 0;
  let finishedHours = 0;
  plan.forEach((day, index) => {
    box.appendChild(renderDayCard(day, index));
    for (const task of day.tasks) {
      totalHours += task.hours;
      if (state.done[taskIdFor(day.date, task)]) finishedHours += task.hours;
    }
  });

  const percent = totalHours ? Math.round((finishedHours / totalHours) * 100) : 0;
  $('bar-fill').style.width = percent + '%';
  $('progress-text').textContent = totalHours ? text('done')(finishedHours, totalHours) : '';
}

// One day of the plan: date chip, exam labels, then the study tasks.
function renderDayCard(day, index) {
  const isToday = day.date === getTodayKey();
  const dayCard = make('div', 'day' + (isToday ? ' today' : '') + (day.exams.length ? ' exam-day' : ''));
  dayCard.style.animationDelay = Math.min(index * 30, 400) + 'ms'; // days slide in one after another
  dayCard.appendChild(renderDateChip(fromKey(day.date), isToday));

  const taskBox = make('div', 'tasks');
  // Exams on this day are shown as a label, with no study time.
  for (const subject of day.exams) {
    taskBox.appendChild(make('div', 'exam-tag', text('exam') + ': ' + subject.name));
  }
  for (const task of day.tasks) {
    taskBox.appendChild(renderTask(day.date, task));
  }

  dayCard.appendChild(taskBox);
  return dayCard;
}

// Date chip: short weekday, day number, short month. Today gets a badge.
function renderDateChip(date, isToday) {
  const chip = make('div', 'date-chip');
  chip.append(
    make('span', 'dwd', date.toLocaleDateString(text('lang'), { weekday: 'short' })),
    make('span', 'dnum', String(date.getDate())),
    make('span', 'dmon', date.toLocaleDateString(text('lang'), { month: 'short' }))
  );
  if (isToday) chip.append(make('span', 'today-badge', text('today')));
  return chip;
}

// The key that saves one tick: the day and the subject.
function taskIdFor(dayKey, task) {
  return dayKey + '|' + task.subject.id;
}

// One study task: a checkbox, the subject colour dot, the name and the hours.
function renderTask(dayKey, task) {
  const taskId = taskIdFor(dayKey, task);
  const isDone = Boolean(state.done[taskId]);

  const checkbox = make('input');
  checkbox.type = 'checkbox';
  checkbox.checked = isDone;
  checkbox.dataset.taskId = taskId;
  checkbox.addEventListener('change', () => toggleTask(taskId, checkbox.checked));

  const dot = make('span', 'dot');
  dot.style.background = task.subject.color;

  const name = make('span', 'name', task.subject.name);
  if (task.review) name.appendChild(make('span', 'review-tag', text('review')));

  const row = make('label', 'task' + (isDone ? ' done' : ''));
  row.append(checkbox, dot, name, make('span', 'hrs', task.hours + ' ' + text('h')));
  return row;
}

// Save a tick, redraw the plan, and put keyboard focus back on the same checkbox.
function toggleTask(taskId, checked) {
  if (checked) state.done[taskId] = true;
  else delete state.done[taskId];
  save();
  renderPlan();
  const again = $('plan').querySelector('input[data-task-id="' + taskId + '"]');
  if (again) again.focus();
}

// ---------- Events ----------
$('subject-form').addEventListener('submit', (event) => {
  event.preventDefault();

  const name = $('subject').value.trim();
  const exam = $('exam').value;
  const error = $('form-error');
  const problem = checkNewSubject(name, exam);
  error.textContent = problem ? text(problem) : '';
  if (problem) return;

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
  state.hours = Math.min(8, Math.max(1, Number($('hours').value) || 1));
  save();
  render();
});

$('lang-btn').addEventListener('click', () => {
  state.lang = state.lang === 'en' ? 'ar' : 'en';
  save();
  render();
});

$('clear-btn').addEventListener('click', () => {
  if (!confirm(text('confirmClear'))) return;
  state.subjects = [];
  state.done = {};
  save();
  render();
});

// The date input only accepts tomorrow or later.
$('exam').min = addDays(getTodayKey(), 1);

render();
