# Orbit

A mastery-based practice site for AMC 8 basics. Thirteen planets: negative numbers, notation, substitution, combining expressions, function machines and made-up operations, fractions, equations and word problems, exponents, percent/ratio/rates, number theory, counting and probability, geometry, and factor tricks (SFFT).

- **Student** (`index.html`): sign in, then work a 20-problem session. Each new skill opens with a guided lesson first: the big idea with an animated picture, why the method works and its key words, the method and how to check an answer, a worked example for each kind of problem in the skill (2 or 3, revealed one step at a time, each with a common wrong answer and why it's wrong), a practice checkpoint after each example, the most common traps, and a one-page summary. Checkpoints are practice only, so they don't count toward mastery and aren't saved. Tapping a skill on the map opens its lesson again. A skill counts as mastered after 4 correct answers in a row, each on the first try with no hints. Mastered skills come back for review after 1, 3 and 7 days. He can't skip a problem: hints appear after 2 wrong tries. After all 3 hints and one more miss he can open a step-by-step solution, and then must solve a fresh problem of the same kind on his own. When Thomas opens more than one planet, sessions rotate between them in blocks of 5 problems.
- **Tutor** (`tutor.html`): this week's numbers, live status, skill map (open or lock planets, mark a skill mastered, reset it), sessions, a mistake log with "Replay" links, a backup download and a privacy note.
- **Weekly report** (`report.html`): a two-page Letter report built from the database. Add a note, then click **Download PDF**.

There is no build step and no framework: plain HTML, CSS and JavaScript modules. The only outside script is the Supabase client, loaded from jsDelivr.

## Hosting

Any static host works: GitHub Pages, Netlify or Vercel. Serve the folder as it is. To try it locally:

```
python3 -m http.server 8080   # then open http://localhost:8080
```

## Database (Supabase)

The project is `stanleylevels` in the San Francisco Math Academy org. Its URL and publishable key are in `js/config.js`. Both are public by design: the row-level security rules in `supabase/schema.sql` decide what each login can see.

- A student sees and writes only his own data. Attempts are an append-only log.
- The tutor sees every student and can change progress, module access and report notes.
- Nobody can create accounts or change passwords from the website. That is done in the SQL editor.

To set up a new project from scratch, run `supabase/schema.sql` in the SQL editor, then `supabase/create_accounts.sql` with real passwords filled in, then put the new URL and key in `js/config.js`.

### Accounts

Logins are a username plus a password. Behind the scenes Supabase stores them as `username@stanleylevels.app`; no email is ever sent. In the Supabase SQL editor:

```sql
select public.create_app_user('newstudent', 'a-password', 'student', 'Firstname');
select public.set_app_password('stanley', 'new-password');   -- reset a password
```

### Backup

Use **Tutor → Data & privacy → Download backup**, which saves a JSON file with every table. With the Supabase CLI you can also run `supabase db dump --data-only > backup.sql`.

## Preview mode

If `js/config.js` has no URL, the site runs in a clearly labelled preview mode that saves to the browser only. Preview logins are `student` / `123456` and `thomas` / `123456`. Use it only to try the site out.

## Adding content

Skills live in `js/skills/*.js`, kept separate from the UI. Each template has:

- a seeded generator
- the answer
- known wrong answers, each with a targeted message and a mistake code (listed in `js/mistakes.js`)
- 3 hints that never give the answer
- worked-solution lines

Each skill also needs a lesson in `js/lessons.js`: the big idea, why it works, 2 or more method steps, how to check an answer, the common trap, and optionally key words and a picture (helpers are in `js/visuals.js`). The worked examples and checkpoints come from the skill's own templates.

Add a module to `MODULES` in `js/skills/index.js`, then run:

```
npm test
```

This checks every template against 1000 seeds. The checker has to accept the generated answer and reject every listed wrong answer, and answers have to be clean integers.

## Layout

```
index.html, tutor.html, report.html
css/                 style.css (student), tutor.css, report.css (print)
js/engine/           rational numbers, expression parser + checker, seeded RNG, mastery rules
js/skills/           curriculum content (N, M0 to M11)
js/lessons.js        guided-lesson text and pictures for every skill
js/lesson.js         guided lesson: stages, worked examples, checkpoints
js/visuals.js        pictures (tiles, number lines, bars, diagrams)
js/anim.js           picture animations (off when the device asks for reduced motion)
js/ui.js             on-screen keypad
js/app.js            student app
js/tutor.js          tutor dashboard
js/report.js         weekly report
js/db.js             Supabase + offline write queue + preview store
supabase/            schema.sql, create_accounts.sql
tests/               generator tests
```
