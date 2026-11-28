# Study Planner

A small tool I built while learning JavaScript. Add your subjects and exam dates, pick how many hours you can study per day, and it spreads the study time across the days you have left.

**Live:** https://hassan-el-shazly.github.io/study-planner/

![Screenshot of the Study Planner with a plan built for one subject](screenshot.jpg)

## What it does
- Add subjects with an exam date and a difficulty (easy, medium, hard)
- Builds a day-by-day plan from today to the last exam
- Harder subjects and closer exams get more hours; the day before an exam is a "last review" day
- Pick days off (for example Friday and Saturday) and no studying is planned on them
- Tick tasks as done, with a progress bar
- Arabic / English switch (the page flips to right-to-left)
- Everything is saved in your browser with `localStorage`. No server, no account.
- The language button tells screen readers what it switches to

## How the plan is made
For every study hour of every day, the app gives the hour to the subject with the highest priority:

```
priority = difficulty / daysLeft / (hoursAlreadyGiven + 1)
```

Harder subject, closer exam, and fewer hours given so far all push the number up. It is a simple rule, not a smart one, and it is easy to read in `script.js`.

## What it teaches
- Arrays and objects, `filter`, `map`, `sort`
- Working with dates safely (`YYYY-MM-DD` keys)
- `localStorage` and `JSON.parse` / `JSON.stringify`
- DOM updates with `createElement` and `textContent`
- Right-to-left layout with `dir="rtl"` and CSS logical properties
- CSS: a notebook look with grid, dotted background and hard shadows

## How to run it

Nothing to install and nothing to build.

```bash
git clone https://github.com/Hassan-El-Shazly/study-planner.git
cd study-planner
python3 -m http.server 8000
# http://localhost:8000
```

## Known limits
It does not know how much of a subject is already revised. It is a practice project, not a replacement for a real calendar.

Fonts from Google Fonts. Built by Hassan El Shazly as a learning project.
