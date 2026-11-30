# AI log

How AI was used to build CoCongruo. Commit messages don't mention AI, so this file is the record.

- **Tool:** Claude Code (Anthropic's coding assistant), in the Claude desktop app, running Claude Opus.
- **Who's who:** "I" is me, the student building the project. "Claude" is the AI.
- **Commits:** Claude ran the `git commit` and `git push` commands each time, after I asked it to commit every change. The ideas, design choices and testing were mine. Who wrote the code itself changed partway through (see the table).
- **Full transcripts:** Claude Code saves every session in `~/.claude/projects/` (one folder per project). There were two sessions for this project:
  - 18–23 Nov 2026: the front end, demo mode, and the first database connection
  - 25–29 Nov 2026: branding, and the back end, which I wrote myself in lessons

  The desktop app can export a session as a zip (session menu → Export).

## Summary

| Dates | Work | Who wrote the code |
|---|---|---|
| 17–18 Nov | Repo, login and sign-up pages, front page, facilitator dashboard, demo mode | Claude, from my requests and feedback |
| 22 Nov | Student sign-up, student home, questionnaires, personality profile (front end) | Claude, from my requests and feedback |
| 23 Nov | Connecting to a database | Claude explained it and improved an error message; I set up the database |
| 25 Nov | Wichita State colours, wheat mascot, CoCongruo name and logo | Claude, from my requests |
| 26–29 Nov | Database tables and every student/teacher API (Lessons 1–6) | **Me.** Claude taught each step, reviewed my code, fixed spacing, added tests and updated the README |

## Entries

### 17–18 Nov 2026 · Repo and facilitator front end

- **I asked for:**
  - help creating the GitHub repo and inviting teammates;
  - a login page with only "Log in", plus Google, Apple and Microsoft buttons;
  - usernames, and dropping the invite-code and school-email fields;
  - a front page asking "Are you a student or a teacher?";
  - a drifting team-dots background;
  - a "Forgot password?" page;
  - a facilitator dashboard with a slide-out class panel, including a Students tab showing who has and hasn't joined;
  - a demo mode so I could see the dashboard without logging in.
- **Claude did:** wrote the pages and styles, suggested login pages and app templates to learn from, and committed each change.
- **I did:** chose the design (e.g. students join with a class code instead of making accounts), set up the repo and invites, and tested each page and asked for changes.
- **Commits:** `e5c9739` to `f18f4ad`. The first commit, `e5c9739`, holds the starting MVP code.

### 22 Nov 2026 · Student pages and questionnaires (front end only)

- **I asked for:**
  - a student sign-up page after entering a class code;
  - a student home page;
  - students logging in with only their student email;
  - the question pages, with 30 Work style questions;
  - the personality result split into short pages with smooth transitions, because it had too much text.
- **Claude did:**
  - wrote the pages and the mascot;
  - wrote the Big Five questions (IPIP items, which are public domain) and the personality scoring with 8 archetypes.
- **I did:** made the design decisions, tested the flow from start to finish in demo mode, and asked for changes.
- **Commits:** `b4766f9` to `f86610c`

### 23 Nov 2026 · First database connection

- **I asked for:** how to point the app at a hosted database, and where the Supabase URL goes.
- **Claude did:** explained the setup, and made the API say *why* a database connection failed.
- **I did:** created the Supabase project and pasted the connection string into my local `.env` file (never committed).
- **Commit:** `9500558`

### 25 Nov 2026 · Branding

- **I asked for:** a wheat mascot, Wichita State colours (yellow and black), and renaming the app to CoCongruo with my poster's logo.
- **Claude did:** drew the mascot and logo as code (SVG), recoloured the app and renamed it. It also took demo screenshots and wrote a design document for loading questionnaire content. Neither is in the repo.
- **I did:** chose the name, the logo (from my poster) and the look, and reviewed the result.
- **Commits:** `0b2a973`, `b49f1b3`

### 26 Nov 2026 · Lesson: database tables

- **I asked:** to learn to set up the database myself, step by step.
- **Claude did:** explained schemas, tables, keys and relations, gave me each model to write, and made me a diagram of the `answers` table.
- **I did:**
  - wrote the Prisma models for `answers` and `student_sessions`, and the school ID field on `students`;
  - created and ran the migrations on Supabase;
  - checked the tables in Supabase.
- **Commits:** `c603445`, `9cc7f5f` (the school ID migration is in `686a136`)

### 26 Nov 2026 · Lessons 1–2: joining a class with its code

- **Claude did:** explained NestJS controllers, services and modules, and how session cookies work (only a hash of the token is stored). It reviewed my code and gave me a corrected `join.service.ts` after I pasted one part over another.
- **I did:**
  - wrote `GET /api/join/:code` and `POST /api/join/:code`;
  - fixed the mistakes Claude found in review: a duplicated type, and a misplaced `}`;
  - tested with `curl`: 404 and 200 for the lookup, 201 to join, and 400 for a duplicate.
- **Commits:** `a6bbf44`, `686a136`

### 27 Nov 2026 · Lessons 3–4: student login and saving answers

- **Claude did:** explained guards and custom decorators, and Prisma `upsert`. It reviewed my code, and helped fix git after macOS removed my developer tools: we used Homebrew git instead.
- **I did:**
  - wrote the student login, home (`/api/student/me`) and logout routes, and the guard;
  - wrote the routes that load a questionnaire and save one answer at a time;
  - tested with `curl`: 401 without a cookie, 200 with one, 204 on logout, and 400 or 404 for bad answers;
  - checked the saved answer in Supabase.
- **Commits:** `d3149c9`, `9a0f409`

### 27 Nov 2026 · README and roadmap

- **I asked for:** the README and MVP roadmap to be brought up to date.
- **Claude did:** rewrote those sections: the database diagram, the Supabase setup steps, and the API table.
- **Commit:** `69aa06c`

### 29 Nov 2026 · Lesson 5: the teacher sees who joined

- **Claude did:** explained the ownership check, where another teacher's class gives a 404. It reviewed my code and fixed spacing.
- **I did:** wrote `GET /api/cohorts/:id/students`, created a teacher account and a test class, and checked the Students tab in the app.
- **Commit:** `65912aa`

### 29 Nov 2026 · Lesson 6: class lists

- **Claude did:**
  - explained `createMany` with `skipDuplicates`, transactions and reusing a pipe;
  - found my errors: a relation on the wrong model, missing imports, and an outdated Prisma client;
  - tidied the spacing, added 3 automated tests for the email validator, and updated the README.
- **I did:**
  - wrote the `class_list_entries` table and its migration, the email validator, the service methods, and the add and remove routes;
  - fixed my errors;
  - tested all six steps in the app.
- **Commit:** `1fd9532`
