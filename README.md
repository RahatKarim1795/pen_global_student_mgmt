# Registry

Student Management System, registry module, for the PEN Global technical assessment. Staff enrol students, record fees and payments, open assessments, and publish marks. Students hand in coursework and read published results.

This demo switches role with a cookie. It does not sign anyone in.

## Run locally

Requires Node.js 22 and a Supabase project with Postgres and Storage.

```powershell
npm install
copy .env.example .env
npm run db:deploy
npm run storage:setup
npm run db:seed
npm run dev
```


Open http://localhost:3000. Choose **Staff**, or choose a student and continue as that student. Use **Switch role** in the header to go back.

`npm install` generates the Prisma client. `db:deploy` applies the committed migration. `storage:setup` creates the private `submissions` bucket (10 MB, PDF and DOCX only). `db:seed` loads the demo registry.

Re-running `db:seed` deletes students, fees, payments, programmes, assessments, submissions, and grades, then inserts the demo set again. The Settings row is kept, including currency and timezone.

## Environment variables

Copy `.env.example` to `.env`. Real values stay out of git (`.env*` is ignored; `.env.example` is not).

| Variable | Used by | What to put |
|---|---|---|
| `DATABASE_URL` | The running app | Supabase transaction pooler, port 6543, with `pgbouncer=true`. Prisma uses this for queries. |
| `DIRECT_URL` | Prisma CLI | Supabase session pooler, port 5432. Migrations cannot go through the transaction pooler. |
| `SUPABASE_URL` | Server only | Project URL from Supabase, `https://<project-ref>.supabase.co`. |
| `SUPABASE_SECRET_KEY` | Server only | Secret API key. Never prefix it with `NEXT_PUBLIC_` and never import it from a Client Component. |
| `SUPABASE_STORAGE_BUCKET` | Server only | Bucket name. Defaults to `submissions` when unset. |

Both Postgres URLs are under Supabase **Connect → ORMs → Prisma**. The storage values are under **Project Settings → Data API** and **API Keys**.

## What the demo contains

Two programmes: BSc Computer Science (3 years, £9,250) and MSc Data Science (1 year, £12,000). Eight students cover all four enrolment statuses. Fees cover paid, part-paid, overdue, not yet due, and in credit, including one adjusted fee. Assessments are open, closed, and draft. Submissions are on time, late, and missing. Grades cover Fail, Pass, Merit, and Distinction, and include a published mark, a draft, and one withheld result.

## Product decisions

- A student number is `SMS-YYYY-NNNN`. The year is the current year in the timezone from Settings. The sequence is per year.
- A new or returning **Enrolled** student is charged the programme fee for their current year, due in 30 days, if that year has no fee yet. Other statuses are not charged automatically.
- One account per student. Balance is total fees minus total payments. A negative balance is credit, not a new charge. Overdue is the part of fees already due that payments have not covered.
- Payments are not tied to a single year's fee. A reference must be unique. The amount must be greater than zero, and the date cannot be in the future.
- A fee amount can be edited, including down to zero, with an optional adjustment note.
- Students must be at least 16. The date of birth cannot be in the future or before 1900. The year of study cannot pass the length of the programme.
- An assessment deadline is entered in the Settings timezone and stored as that instant.
- A student can upload one PDF or DOCX, up to 10 MB, while the assessment is open, they are Enrolled, and the module is for their programme and year. Replacing the file keeps one row, increments the attempt count, recalculates Late, and deletes the previous file.
- A mark is a whole number from 0 to 100. Below 40 is Fail, 40 is Pass, 60 is Merit, 70 is Distinction. The classification is calculated from the score and is not stored.
- Publish and withhold are per student. A withheld result needs a reason. Students see a score only after it is published. A draft or withheld mark shows "Results not yet published." The reason stays on the staff screen.
- A mark can be saved when the student has not submitted. The marksheet says "No submission". Overdue fees are flagged and do not block a mark or a publish.
- Editing a published or withheld mark returns it to Draft, so it has to be published again.
- Currency relabels amounts. It does not convert them. The timezone menu offers common IANA names; the server rejects a name that is not a real timezone.

## Known limitations

- The role toggle is not authentication. Anyone who can open the app can act as staff or as any seeded student.
- Changes to fees, payments, and marks are not audited.
- There are no instalments, refunds, or currency conversion.
- Only the latest submission file is kept.
- There is no bulk import, export, or email.
- `npm audit` reports high-severity issues in Prisma's CLI dependencies. The suggested fix downgrades Prisma, so those were left as they are.

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run lint` | ESLint |
| `npm run build` | Production build |
| `npm run db:deploy` | Apply migrations |
| `npm run db:seed` | Replace the demo registry |
| `npm run storage:setup` | Create or update the private submissions bucket |
| `npm run db:studio` | Prisma Studio |

## How AI was used

Implementation was done in Cursor with the Grok 4.7 agent. The brief, the data model, and the design system were given by the author. The agent wrote the schema, seed, API routes, and screens, and the author reviewed each phase before the next one started.

Corrections made during that work:

- The first migration failed on Prisma's shadow database because it enabled row-level security on `_prisma_migrations` before that table existed. The statement now runs only when the table is already there.
- Date-and-time formatting crashed. Node rejects `dateStyle` together with `timeZoneName`. Deadlines are formatted with explicit date and time fields instead.
- On dynamic routes, Next.js 16 refused to render the header because it read the current URL outside `<Suspense>`. The active nav link now waits inside that boundary.
- A missing form field came back as Zod's "expected string, received undefined". Those messages were replaced with plain sentences such as "Choose a programme."
- A red ring was added to a student's fees card and then removed. That ring is only used on the dashboard overdue summary.
- The design system was applied to the screens already built, and later screens were required to follow it rather than the default shadcn theme.
