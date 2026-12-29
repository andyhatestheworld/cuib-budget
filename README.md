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

Most budgeting apps want an account, a bank connection or a subscription, and they keep your finances on their servers. A spreadsheet keeps them at home, but you have to build it first. Cuib is a single page that answers one question, month by month: what comes in, what goes out, how to split the shared part fairly, and does this month work?

| The budget | The 50-30-20 rule, in the dark theme |
| --- | --- |
| ![The budget screen: two incomes, who pays what, and the list of expenses](preview.png) | ![The 50-30-20 screen: a donut of the real split and a verdict for each category](preview-dark.png) |

On a computer, the money is on the left (income, who pays what, what is left) and the expenses on the right. It works on a phone too: one column, buttons you can hit with a thumb, and what is left always in view, with the **+ Add** button next to it. You can install it like an app, and it opens without internet.

<img src="preview-mobile.png" alt="Cuib running on a phone" width="300">

## Why I built it

I needed something to organize my budget: to get my money in order, actually save, and see clearly what I spend on. I could not find a tool that just did that, simply, without an account or my data sitting on someone else's server.

It also does the one thing I kept wanting: split shared costs fairly between people and tell me, honestly, whether the month works.

## What's in it

| Part | What it does |
| --- | --- |
| **The budget** | One or more incomes, and expenses grouped as Needs, Wants and Savings, each group with its total. What is left and the warnings update as you go. |
| **My months** | Move between months with the arrows, or press the name of the month for the whole list. Start the next month from the last one, with the same expenses or with the income only. Every month stays there to look back at. |
| **Who pays what** | With two or more people, shared expenses are divided in proportion to income, and personal ones are paid in full by their owner. Exact to the last coin. |
| **The 50-30-20 screen** | A donut of your real split and a verdict in money, not just percentages: "700 too much", "put aside 400 more to reach 20%". |
| **Tips with sources** | Ten short, general budgeting tips, each with a link to the public institution it comes from. See [Sources](#sources-of-the-tips). |
| **PDF report** | A clean summary of the month (income, who pays what, expenses, the 50-30-20 rule), ready to save as PDF and send to anyone. |
| **Save / Load** | All your months as a `.json` file, to back it up or move it to another device. Anything loaded is checked first. |

### Editing

- **One window for everything**: adding and editing an expense look the same, with the name, the amount, the type and who pays, each explained in a few words. An amount can also be changed right in the list.
- **Parts**: break any expense into parts. Each one is taken out of the amount, and what is not split yet stays in "The rest", so adding or deleting parts never changes the total.
- **Several incomes for one person**: a job and a scholarship are two incomes, not two people, so nothing is split between them.
- **Who pays**: shared, or one person, for a whole expense or part by part.
- **Totals change while you type**, and nothing is lost if you close the page in the middle of a number.
- **Math in amount fields**: type `50+30+12` and the result, 92, shows up right under the field.
- **Amounts the way you write them**: `12.500`, `12,500` and `12 500` are all twelve thousand five hundred. A field says what is wrong ("The amount cannot be negative") and when it rounds. **Escape** brings back what was there before.
- **Undo and redo** for every change, even a reset or a loaded file, with `Ctrl+Z` and `Ctrl+Y` or `Ctrl+Shift+Z` (`Cmd` on a Mac). There is an undo button at the top too, and a message with **Undo** after something is deleted.
- **Fast entry**: Enter moves from the name to the amount, then adds the expense. **Add another** keeps the window open, to add many in a row.
- **Icons**: picked for you from the name ("Rent" gets a house), and changed to any emoji or short text (up to 4 characters).
- **Reorder, duplicate, delete** from the same window.

### Appearance

- **Light and dark theme**: follows your system until you choose one.
- **Romanian and English**: follows your browser until you choose one, including the report and the way numbers are written.
- **Currency**: RON, EUR, USD, GBP or CHF. It only changes the label; nothing is converted.

## Try it in 30 seconds

There is nothing to install: open the **[live demo](https://andyhatestheworld.github.io/cuib-budget/)**, press **Start with an empty budget** and put in your own data (or type straight over the example: the app offers to clear the rest), then look at the 50-30-20 tab. Add a second income to see who pays what.

To run it locally you need [Node.js](https://nodejs.org) 22.12 or newer:

```bash
git clone https://github.com/andyhatestheworld/cuib-budget
cd cuib-budget
npm install
npm run dev
```

Then open http://localhost:5173.

To host your own copy, run `npm run build` and put the contents of `dist/` on any static host, at the root of a domain or in a folder. On a fork, GitHub Pages works out of the box: set *Settings -> Pages -> Source* to **GitHub Actions**, and [the workflow](.github/workflows/pages.yml) tests, builds and publishes the app on every push to `main`.

To install it as an app, use **Install** in the address bar of Chrome or Edge, or **Share -> Add to Home Screen** on an iPhone.

> **Tip:** saved files are named `cuib-<date>.json` and they hold your real budget. Keep them out of public repositories; this repository's `.gitignore` already excludes them.

## How it works

1. **One state.** A small reactive store holds every month and the history for undo. The screens only call actions, and every change redraws the current screen from the state, so two numbers on it can never disagree.
2. **Pure math.** Totals, the split and the 50-30-20 verdicts are plain functions in [`src/core`](src/core), with no page and no storage in them, so they can be tested on their own.
3. **A fair split.** Shared expenses are divided by income and rounded down, then the units left over go to the largest remainders. 100 split three ways is 34 + 33 + 33, never 99.
4. **No `eval`.** Math in amount fields goes through a small hand-written parser that knows numbers and `+ - * /`, nothing else.
5. **Text stays text.** The page is built with DOM calls, not HTML strings, so a name that looks like HTML is shown, not run.
6. **Save.** Every change goes to `localStorage` at once, as you type. If the app is open in two tabs, they stay in step.
7. **Offline.** The build adds a small service worker that keeps a copy of the app itself. With internet you always get the latest version; without it, the copy.

## Your data

- **It stays in this browser.** It is saved in `localStorage` for this site only. Clearing the site's data, or using another browser, device or address, means starting over, so use **Save** to keep a copy.
- **No other server is contacted** unless you press a link, for example the source of a tip. Even the font is part of the app.
- **Loaded files are checked.** A `.json` file is rebuilt field by field: wrong types are repaired, unknown keys are dropped, and a color can only be a color. A file that is not a Cuib budget is refused without touching your data.
- **The format has a version** (`"version": 2`). Files from the first version, which had a single month, still load.
- **The app on an iPhone home screen has its own storage**, separate from Safari. Use **Save** in one and **Load** in the other to move your budget. Safari can also clear the data of a site you have not opened for a while, so keep a copy.

## Limits

- **No charts over time.** The list of months shows what was left in each one, nothing more.
- **Undo lasts until you close or reload the page.**
- **Whole amounts only.** Everything is rounded as you type it: a budget does not need coins.
- **Savings are not part of "who pays what".** Only Needs and Wants are split between people; Savings count in the total and in the 50-30-20 rule.
- **50-30-20 is a guideline, and nothing here is financial advice.** On a small income or in an expensive city, needs can go over 50% with nothing done wrong. The US consumer agency that teaches the rule says it too: "Not everyone can follow it" ([CFPB](https://files.consumerfinance.gov/f/documents/cfpb_building_block_activities_analyzing-budgets_guide.pdf)).

## Project structure

```text
cuib-budget/
+-- index.html            # the page: metadata and the theme, set before the first paint
+-- src/
|   +-- main.js           # header, navigation, theme, language, save and load
|   +-- i18n.js           # every text in the interface, one object per language
|   +-- styles.css        # design tokens, light and dark theme, components, print rules
|   +-- sw.js             # keeps a copy of the app, so it opens without internet
|   +-- core/             # budget math, month names, number formatting and parsing: no page, no storage
|   +-- state/store.js    # the state, the actions, and the check of loaded data
|   +-- lib/              # DOM helper, store with undo, render scheduling, dialogs, messages
|   +-- views/            # the budget, the add / edit window, the 50-30-20 screen, the report
|   +-- components/       # the fields you type in, small reusable pieces
|   +-- data/             # example budget, emoji list, icon suggestions, the sources of the tips
+-- test/                 # npm test
+-- public/               # copied as is into the build: app manifest, icons, the font's license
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
+-- vite.config.js        # relative paths, and the file list of the service worker
+-- LICENSE
```

## How it was tested

- **Automated tests**, run on every push: the split (including 2,000 random budgets that must add up exactly), the 50-30-20 verdicts, reading and writing amounts, months, undo and redo, saving and loading, and files that are broken, foreign or crafted.
- **By hand**, feature by feature and after every change: adding, editing and deleting, parts and owners, currency, theme, language, reorder and duplicate, the PDF report.
- **Edge cases**: zero income, very large numbers, an empty budget, one person versus several, a month that goes over.
- **In the browser**: widths from a 320 px phone to a 1920 px desktop, both themes, keyboard use, text contrast (4.5:1 or better), the size of touch targets, printed PDFs, opening with no connection, and a clean console with no request to any other server. This was done in Chrome; Firefox and Safari have not been tested yet.

## Sources of the tips

The tips are general education, written in our own words. Only public institutions count as a source: central banks, regulators, governments and the EU. Each page was opened and read on **29 December 2026**; figures can change, so check the page too.

| Tip | Source |
| --- | --- |
| Cover essentials first, then plan the rest | [EBA, ESMA and EIOPA](https://www.eba.europa.eu/sites/default/files/2024-10/85eadec5-f197-4909-b909-c13e3480c21a/2023.0815_RO_02.pdf), the EU financial supervisors, factsheet on inflation and interest rates (PDF, in Romanian) |
| 50/30/20 is a guide, not a rule for everyone | [ASF](https://edutime.ro/cum-sa-iti-echilibrezi-bugetul-personal/), the Romanian financial regulator (in Romanian); [CFPB](https://files.consumerfinance.gov/f/documents/cfpb_building_block_activities_analyzing-budgets_guide.pdf), USA, teacher guide (PDF) |
| Compare the plan with what you spent, every month | [FCAC](https://www.canada.ca/en/financial-consumer-agency/services/make-budget.html), Canada |
| Save when the money comes in | [FDIC](https://www.fdic.gov/consumer-resource-center/2024-01/starting-small-can-lead-big-savings), USA |
| Build a reserve of 3 to 6 months of expenses, starting small | [BNR](https://www.bnr.ro/23876-educatie-financiara-pe-intelesul-tuturor), the Romanian central bank, under "Cum ne organizăm bugetul personal?" (in Romanian); [CFPB](https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/), USA, on starting small |
| Divide yearly costs by 12 | [CCPC](https://www.ccpc.ie/manage-your-money/day-to-day-finances/budgeting-resources/building-your-personal-budget-plan), Ireland |
| With a changing income, save in the good months | [Office of the Superintendent of Bankruptcy](https://ised-isde.canada.ca/site/office-superintendent-bankruptcy/en/making-your-budget), Canada |
| Shared costs can be split 50/50 or by income | [FCAC](https://www.canada.ca/en/financial-consumer-agency/services/living-as-couple.html), Canada |
| Everyday expenses on credit are a warning sign | [CCPC](https://www.ccpc.ie/manage-your-money/financial-education-resources/money-matters/money-matters-short-course/taking-control-of-your-money/lesson-13-spot-the-signs-of-debt), Ireland |
| Bank deposits in Romania are guaranteed up to 100,000 euros per person, per bank | [FGDB](https://fgdb.ro/), the Romanian deposit guarantee fund (in Romanian) |

Free help in Romania: [CSALB](https://csalb.ro/proceduri-2/) for disputes with a bank or a lender, and [ANPC](https://www.anpc.ro/insolventa-persoane-fizice) for personal insolvency.

Two things worth knowing:

- **Official figures for a reserve differ.** BNR and [FCAC](https://www.canada.ca/en/financial-consumer-agency/services/savings-investments/setting-up-emergency-funds.html) say 3 to 6 months of expenses, while [ASF](https://edutime.ro/de-ce-ai-nevoie-de-un-fond-de-rezerva/) and the FDIC page above say at least 6. The app shows the figure of BNR.
- **Where 50/30/20 comes from.** The formula is in the book *All Your Worth* by Elizabeth Warren and Amelia Warren Tyagi, as the [Library of Congress](https://guides.loc.gov/personal-finance/Budgeting) guide to budgeting shows. A book is not an official source, so the app cites the institutions above instead.

## Contributing

Bug reports and ideas are welcome. If a number looks wrong, please attach a saved `.json` file with made-up data, **never your real budget**.

To add a language, copy one of the two objects in [`src/i18n.js`](src/i18n.js), translate it and add it to `locales`. The menu switches between two languages, so a third one also needs a small list there, like the one for the currency. A new tip needs a page of a public institution that says it: add the source to [`src/data/tips.js`](src/data/tips.js) and the text, in your own words, to both languages. Before opening a pull request, run `npm test` and `npm run build`.

## How it was built

Cuib is built in vanilla HTML, CSS and JavaScript, with no framework and no runtime dependencies. [Vite](https://vite.dev) puts the page together, and the tests run on the test runner that comes with Node.js.

## License

[MIT](LICENSE).

## Credits

- [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) by Tokotype, under the [SIL Open Font License 1.1](public/plus-jakarta-sans-LICENSE.txt), packaged by [Fontsource](https://fontsource.org).
- [Vite](https://vite.dev): the development server and the build.
