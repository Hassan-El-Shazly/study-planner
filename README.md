# Study Planner

A small study planner I built to practise JavaScript. You add your subjects and exam dates, say how many hours a day you can study, and it spreads the hours over the days before your exams.

**Live:** https://hassan-el-shazly.github.io/study-planner/

![Screenshot of the planner with a plan for one subject](screenshot.jpg)

*Screenshot note: `screenshot.jpg` shows the planner with one subject. When the layout changes, take a new screenshot of the page and replace the file.*

## What it does
- Add subjects with an exam date and a difficulty
- Builds a plan from today to your last exam
- Harder subjects and closer exams get more hours, and the day before an exam is a review day
- Pick your days off and nothing gets planned on them
- Tick tasks as you finish them, with a progress bar
- Keyboard-friendly: skip link, visible focus outlines, named buttons
- Arabic and English, and the page flips to right-to-left
- Everything saved in the browser with `localStorage`

## How the plan is made
Every hour of every day goes to the subject with the highest priority:

```
priority = difficulty / daysLeft / (hoursAlreadyGiven + 1)
```

So a harder subject, a closer exam, or fewer hours given so far all push it up. It's a simple rule and it's all in `script.js`.

## How to run it

Nothing to install.

```bash
git clone https://github.com/Hassan-El-Shazly/study-planner.git
cd study-planner
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Known limits
It doesn't know how much of a subject you've already revised. It's a practice project, not a replacement for a real calendar.

Fonts from Google Fonts.
