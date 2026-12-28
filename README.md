<p align="center"><img src="docs/banner.svg" alt="cuib-budget: a monthly budget that lives entirely in your browser" width="100%"></p>

<p align="center">
  <a href="https://github.com/andyhatestheworld/cuib-budget/actions/workflows/ci.yml"><img src="https://github.com/andyhatestheworld/cuib-budget/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/andyhatestheworld/cuib-budget" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/runtime%20dependencies-none-3fb950" alt="Runtime dependencies: none">
  <img src="https://img.shields.io/badge/HTML%20%7C%20CSS%20%7C%20JS-vanilla-555" alt="Vanilla HTML, CSS and JavaScript">
</p>

# Cuib Budget

Add your income and expenses, and Cuib shows you, in real time, **who pays what**, whether the month adds up, and **how healthy your budget is** against the 50-30-20 rule. One static page, no framework, no server, no account and no tracking. Your data never leaves the browser. *Cuib* is Romanian for nest.

> If this saved you time, consider leaving a star - it helps others find it.

**[Live demo](https://andyhatestheworld.github.io/cuib-budget/)**: the whole app, running in your browser, in English and Romanian. Nothing you type is uploaded anywhere.

Most budgeting apps want an account, a bank connection or a subscription, and they keep your finances on their servers. A spreadsheet keeps them at home, but you have to build it first. Cuib is a single page that does one month well: what comes in, what goes out, how to split the shared part fairly, and an honest answer to "does this month work?".

| The budget | The 50-30-20 rule, in the dark theme |
| --- | --- |
| ![The budget screen: two incomes, who pays what, and the list of expenses](preview.png) | ![The 50-30-20 screen: a donut of the real split and a verdict for each category](preview-dark.png) |

It works on a phone too: one column, and every action fits the small screen.

<img src="preview-mobile.png" alt="Cuib running on a phone" width="300">

## Why I built it

I needed something to organize my budget: to get my money in order, actually save, and see clearly what I spend on. I could not find a tool that just did that, simply, without an account or my data sitting on someone else's server.

It also does the one thing I kept wanting: split shared costs fairly between people and tell me, honestly, whether the month works.

## What's in it

| Part | What it does |
| --- | --- |
| **The budget** | One or more incomes, and expenses tagged as Needs, Wants or Savings. The total, what is left and the warnings update as you go. |
| **Who pays what** | With two or more people, shared expenses are divided in proportion to income, and personal ones are paid in full by their owner. Exact to the last coin. |
| **The 50-30-20 screen** | A donut of your real split and a verdict in money, not just percentages: "over the cap by 700", "you are 400 short of 20%". |
| **PDF report** | A clean summary of the month (income, who pays what, expenses, the 50-30-20 rule), ready to save as PDF and send to anyone. |
| **Save / Load** | All your data as a `.json` file, to back it up or move it to another device. Anything loaded is checked first. |

### Editing

- **Parts**: break any expense into parts, and its amount becomes their sum. The amount it had is kept as the first part, with its owner, so no money is lost.
- **Owners**: for a whole expense or part by part. An expense with parts shows a person's color only when every part is theirs.
- **Math in amount fields**: `50+30+12` becomes 92, `3*15` becomes 45.
- **Amounts the way you write them**: `12.500`, `12,500` and `12 500` are all twelve thousand five hundred. Something that is not a number is refused, not turned into 0.
- **Fast entry**: Enter moves from name to amount, adds the expense and goes back to the name, so you can add many in a row.
- **Icons**: an emoji or a short text (up to 4 characters) for each expense.
- **Reorder, duplicate, delete** from the menu of each expense.

### Appearance

- **Light and dark theme**: follows your system until you choose one.
- **Romanian and English**: follows your browser until you choose one, including the report and the way numbers are written.
- **Currency**: RON, EUR, USD, GBP or CHF. It only changes the label; nothing is converted.

## Try it in 30 seconds

There is nothing to install: open the **[live demo](https://andyhatestheworld.github.io/cuib-budget/)**, replace the example data with yours, and look at the 50-30-20 tab. Add a second income to see who pays what.

To run it locally you need [Node.js](https://nodejs.org) 22.12 or newer:

```bash
git clone https://github.com/andyhatestheworld/cuib-budget
cd cuib-budget
npm install
npm run dev
```

Then open http://localhost:5173.

To host your own copy, run `npm run build` and put the contents of `dist/` on any static host, at the root of a domain or in a folder. On a fork, GitHub Pages works out of the box: set *Settings -> Pages -> Source* to **GitHub Actions**, and [the workflow](.github/workflows/pages.yml) tests, builds and publishes the app on every push to `main`.

> **Tip:** saved files are named `cuib-<date>.json` and they hold your real budget. Keep them out of public repositories; this repository's `.gitignore` already excludes them.

## How it works

1. **One state.** A small reactive store holds the whole budget. The screens only call actions, and every change redraws the current screen from the state, so two numbers on it can never disagree.
2. **Pure math.** Totals, the split and the 50-30-20 verdicts are plain functions in [`src/core`](src/core), with no page and no storage in them, so they can be tested on their own.
3. **A fair split.** Shared expenses are divided by income and rounded down, then the units left over go to the largest remainders. 100 split three ways is 34 + 33 + 33, never 99.
4. **No `eval`.** Math in amount fields goes through a small hand-written parser that knows numbers and `+ - * /`, nothing else.
5. **Text stays text.** The page is built with DOM calls, not HTML strings, so a name that looks like HTML is shown, not run.
6. **Save.** Every change goes to `localStorage` at once. If the app is open in two tabs, they stay in step.

## Your data

- **It stays in this browser.** It is saved in `localStorage` for this site only. Clearing the site's data, or using another browser, device or address, means starting over, so use **Save** to keep a copy.
- **No other server is contacted.** Even the font is part of the app.
- **Loaded files are checked.** A `.json` file is rebuilt field by field: wrong types are repaired, unknown keys are dropped, and a color can only be a color. A file that is not a Cuib budget is refused without touching your data.
- **The format has a version** (`"version": 1`), so a future version of Cuib can recognise files saved today and convert them.

## Limits

- **One month at a time.** There is no history. To keep a month, save its `.json` file or its report.
- **Whole amounts only.** Everything is rounded as you type it: a budget does not need coins.
- **Savings are not part of "who pays what".** Only Needs and Wants are split between people; Savings count in the total and in the 50-30-20 rule.
- **50-30-20 is a guideline, not financial advice.** On a small income or in an expensive city, needs can go over 50% with nothing done wrong.

## Project structure

```text
cuib-budget/
+-- index.html            # the page: metadata and the theme, set before the first paint
+-- src/
|   +-- main.js           # header, navigation, theme, language, save and load
|   +-- i18n.js           # every text in the interface, one object per language
|   +-- styles.css        # design tokens, light and dark theme, components, print rules
|   +-- core/             # budget math, number formatting and parsing: no page, no storage
|   +-- state/store.js    # the state, the actions, and the check of loaded data
|   +-- lib/              # DOM helper, generic store, render scheduling, dialogs
|   +-- views/            # the budget, the 50-30-20 screen, the report
|   +-- components/       # small reusable pieces
|   +-- data/             # example budget, emoji list
+-- test/                 # npm test
+-- public/               # copied as is into the build (the font's license)
+-- .github/workflows/
|   +-- ci.yml            # tests and builds every push and pull request
|   +-- pages.yml         # publishes the app to GitHub Pages on every push to main
+-- docs/
|   +-- banner.svg        # the image at the top of this README
|   +-- social-preview.svg  # the picture shown when the repository or the demo link is shared
|   +-- social-preview.png  # the same picture, as used by the demo page
+-- preview.png           # screenshots used in this README
+-- preview-dark.png
+-- preview-mobile.png
+-- vite.config.js
+-- LICENSE
```

## How it was tested

- **Automated tests**, run on every push: the split (including 2,000 random budgets that must add up exactly), the 50-30-20 verdicts, reading and writing amounts, saving and loading, and files that are broken, foreign or crafted.
- **By hand**, feature by feature and after every change: adding, editing and deleting, parts and owners, currency, theme, language, reorder and duplicate, the PDF report.
- **Edge cases**: zero income, very large numbers, an empty budget, one person versus several, a month that goes over.
- **In the browser**: widths from a 320 px phone to a desktop, both themes, keyboard use, printed PDFs, and a clean console with no request to any other server.

## Contributing

Bug reports and ideas are welcome. If a number looks wrong, please attach a saved `.json` file with made-up data, **never your real budget**.

To add a language, copy one of the two objects in [`src/i18n.js`](src/i18n.js), translate it and add it to `locales`. The button in the header switches between two languages, so a third one also needs a small menu there. Before opening a pull request, run `npm test` and `npm run build`.

## How it was built

The first version was written in vanilla HTML, CSS and JavaScript. Version 1.1 (bug fixes, tests, GitHub Pages) was made with the help of [Claude Code](https://claude.com/claude-code).

## License

[MIT](LICENSE).

## Credits

- [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) by Tokotype, under the [SIL Open Font License 1.1](public/plus-jakarta-sans-LICENSE.txt), packaged by [Fontsource](https://fontsource.org).
- [Vite](https://vite.dev): the development server and the build.
