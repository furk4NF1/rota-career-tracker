# Rota — Career Application Tracker

A local job and internship application tracker built with **Java 17, Spring Boot, React and H2**. Its Turkish interface brings opportunities, interview dates and preparation notes into one workspace.

## Features

- Create, edit and delete applications with company, role, job type, work mode, location, listing URL and notes.
- Track Saved, Applied, Interview, Offer and Rejected stages on a board or table.
- Move cards between stages with desktop drag and drop; the status menu provides the same action on touch devices and with a keyboard.
- Horizontal navigation, a navy/lavender theme, animated transitions and an interview timeline. Animations respect the device's reduced-motion preference.
- Combine Turkish-aware search with stage and job-type filters.
- View totals, active applications, offers and upcoming interviews.
- Plan one follow-up per application with a date and a short next step. Review overdue, today, upcoming and completed tasks, then complete or reopen them without changing the application stage.
- See follow-up badges on application cards and an attention summary on the overview. CSV exports include the follow-up date, note and completion status.
- Open an application card, list row's Details button or interview entry to see its company summary, listing link, interview, next step and an animated process timeline in one detail window.
- Record stage transitions automatically, whether changed on the board or in the edit form. Add timestamped development notes (up to 2,000 characters), filter notes/stages, and delete a note after confirmation. Automatic stage records cannot be deleted individually.
- Prepare for each application in its own Interview Preparation tab: a five-item checklist with progress, up to 12 editable question/answer cards, and three post-interview reflection fields. Suggested questions are starting prompts; answers are written by the user.
- Save preparation explicitly, retain drafts while switching detail tabs, and receive a warning before leaving unsaved work. Version checks reject conflicting saves while preserving the draft for copying or review.
- Export filtered applications to UTF-8 CSV with spreadsheet formula protection.
- Explore six explicitly fictional example applications; remove examples without deleting personal records.
- Keep data across restarts in a local database. Version checks prevent stale tabs from silently overwriting changes.
- Responsive layout, keyboard-accessible dialogs and a practical interview preparation guide.

## Windows quick start

Requirements: Java 17+, Node.js 22.18+ (or a newer supported major), npm and Maven 3.6.3+ on PATH.

1. Run `Derle.cmd` to build React and package it inside the Java application.
2. Run `Baslat.cmd` to open **http://127.0.0.1:8087**.
3. Keep the startup window open while using the app.

The first build needs internet access. No Docker or separate database server is required. The initial workspace is empty; **Örneklerle keşfet** adds fictional examples.

In the original development workspace, the build script also recognizes Maven under `../../tools/`. On other computers, install Maven on PATH. Stop the application and run `Derle.cmd` after editing source code. `Baslat.cmd` automatically builds only when the JAR is missing.

## Development

In separate terminals:

```sh
cd backend
mvn spring-boot:run
```

```sh
cd frontend
npm ci
npm run dev
```

React runs on `http://127.0.0.1:5178` and proxies `/api` to Java on port 8087. The packaged application serves both from port 8087.

Manual production build:

```sh
cd frontend
npm ci
npm run build
cd ..
node scripts/copy-frontend.mjs
cd backend
mvn package
java -jar target/career-tracker.jar
```

Do not run `mvn clean` between copying the frontend and packaging; it removes the copied assets. After a clean, repeat the frontend copy step.

## Architecture

```text
backend/src/main/java/com/furkan/rota/
  controller/    HTTP endpoints and API errors
  service/       Business rules, version checks, example-data operations
  repository/    Spring Data JPA persistence
  model/         Application entity and enums
  dto/           Validated request records
  config/        Local-host and browser-origin checks
backend/src/main/resources/
  schema.sql     Idempotent initial schema
  application.properties
frontend/src/
  main.jsx       Workspace, board, table and interview views
  components/    Dialog and application form
  domain.js      Search, dates, interview ordering and CSV conversion
  api.js         API client
  styles.css     Responsive design
scripts/         Frontend packaging and startup helpers
tests/           Isolated API integration checks
```

React sends a request to the controller; the service validates the workflow and record version; the repository persists it to H2. The refreshed list updates the board and summary cards.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Service identity and health |
| GET / POST | `/api/applications` | List / create |
| GET | `/api/applications/{id}` | Application and newest-first process events |
| GET / PUT | `/api/applications/{id}/preparation` | Read / save the application's interview preparation using current application `version` |
| POST | `/api/applications/{id}/notes` | Add a dated note using `body` and current `version`; returns refreshed detail |
| DELETE | `/api/applications/{id}/notes/{noteId}?version=...` | Remove only a note belonging to that application; returns refreshed detail |
| PUT | `/api/applications/{id}` | Edit using current `version` |
| PATCH | `/api/applications/{id}/status` | Change `status` with `version` |
| PATCH | `/api/applications/{id}/follow-up` | Set `completed` (boolean) with the current `version` |
| DELETE | `/api/applications/{id}?version=...` | Delete with a version check |
| POST | `/api/examples` | Add examples only to an empty workspace |
| DELETE | `/api/examples` | Remove example records only |

Writes require `X-Rota-Client: web`. Untrusted browser origins and host names are rejected. These are local-app protections, not user authentication.

## Verification

```sh
cd frontend
npm test
npm run build
cd ..
node --test tests/api.test.mjs
```

Build the JAR before running API tests. They start Java on an available port with a temporary database, check CRUD, validation, conflicts, browser-origin restrictions, persistence after restart and selective example deletion. They stop their own server and clean up their temporary database. Do not rebuild the JAR while these tests run.

Frontend tests cover Turkish search, combined filters, interview ordering, local dates, follow-up buckets and CSV escaping. API tests also verify follow-up validation, completion/reopening, stale updates, persistence and upgrading an old table layout in a disposable database. The migration test uses the JDK `jar` tool to run the packaged H2 utility. `mvn package` alone does not run the Node-based API tests.

Timeline checks cover both stage-change paths, unchanged stages, old-schema snapshots, note validation, note/application ownership, immutable automatic events, restart persistence, and competing note writes (one succeeds, one conflicts). UI checks include note creation, stage changes through the editor, timeline filters, literal HTML-like text and a mobile layout without horizontal overflow.

Preparation checks cover empty defaults, nested question validation, application isolation, checklist and question replacement, concurrent writes, restart persistence and removal of prepared demo applications. Frontend tests check checklist percentages and draft comparison. Browser checks cover saving and reopening preparation and warning before leaving unsaved work.

## Scope and data

This is a **single-user local application**, bound to `127.0.0.1`. It has no accounts, cloud sync, automatic applications, email reminders or external job-board integration. Interview times use the computer's local timezone; notifications are not sent.

The launcher stores records in `backend/data/`. Stop the app before backing up that directory. Database files, build outputs, dependencies and logs are ignored by Git. Do not commit personal application notes or database files.

The schema uses `CREATE TABLE IF NOT EXISTS` and is validated at startup. The follow-up upgrade adds nullable `follow_up_on`, a blank `follow_up_note` and false `follow_up_done` using idempotent `ADD COLUMN IF NOT EXISTS` statements. Existing applications and notes are preserved. Stop the application and back up `backend/data/` before upgrading. Future schema changes also need data-preserving migrations. Multi-user hosting would require authentication, ownership checks, HTTPS and production infrastructure.

Follow-ups are an in-app checklist, not automatic email or operating-system reminders. They use the computer's calendar date, refresh as the day changes and remain independent of application stages. Editing a follow-up's date or note in the form reopens it; clearing the follow-up leaves the application intact. Each application stores only its current follow-up, not a task history.

Process history is stored separately in `application_events`. The additive upgrade creates the table and one current-state snapshot for each existing application without events. It does not invent past stage transitions or infer when an application entered its current stage. New records receive a creation event; later stage changes and development notes receive server-local timestamps. Editing other fields does not create a stage event. General notes remain editable in the application form; dated notes are separate, append-only entries that may be deleted and replaced if needed. CSV exports still contain the current application summary, not the process timeline. Back up the entire database to preserve history. Deleting an application (including a demo application) also deletes its events through a foreign-key cascade.

Türkçe başlangıç: [KURULUM.md](KURULUM.md).

Interview preparation uses three additive tables (`interview_preparations`, `preparation_tasks`, `preparation_questions`), with cascading deletion when the parent application is removed. Existing applications start with an empty preparation workspace; reading it does not create a row or change application history. Each application has one current preparation workspace, not a separate archive for every interview round. Checklist progress measures only five fixed tasks, not interview performance or the completeness of written answers. Questions are limited to 300 characters, answers to 2,000, and each reflection to 3,000. Preparation is saved explicitly and is not included in summary CSV exports; a full database backup includes it.
