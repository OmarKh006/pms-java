# P.M.S: Project Management System

A team task management tool. Admins create teams and assign leads, leads add
members and manage tasks, and members move the tasks assigned to them across a
Kanban board (To Do, In Progress, In Review, Done).

> Made by **Omar Khairy, Zyad Emad, and Yusuf Rafat**.

## Repository layout

```
.
├── README.md      this file
├── backend/       Spring Boot REST API (Java 25, port 9090)
└── frontend/      React single-page app (Vite, port 5173)
```

## Tech stack

| Part     | Stack                                                                                          |
| -------- | ---------------------------------------------------------------------------------------------- |
| Backend  | Java 25, Spring Boot 4, Spring Security (JWT), Spring Data JPA, H2 (dev), PostgreSQL, Maven    |
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 8, TanStack Query 5, dnd-kit, Axios, Lucide     |

## Quick start

Run the two apps in two terminals. Start the backend first.

### 1. Backend

Requirements: JDK 25. PostgreSQL 14+ is only needed for the `postgres` profile.

```
cd backend
copy .env.example .env        # macOS/Linux: cp .env.example .env
```

Fill in `backend/.env`:

- `JWT_SECRET`: at least 32 random characters
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`: the first Admin account, created at startup
- `DB_URL`, `DB_USER`, `DB_PASSWORD`: PostgreSQL settings (postgres profile only)
- `CORS_ORIGIN`: the frontend URL (default `http://localhost:5173`)

Run it from the `backend/` folder (the one containing `pom.xml`; the `.env` file is read from there):

```
.\mvnw.cmd spring-boot:run                                              # H2 in memory, data lost on restart
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=postgres"        # PostgreSQL, data kept
```

Jar:

```
.\mvnw.cmd clean package -DskipTests
java -jar target\pms-0.0.1-SNAPSHOT.jar --spring.profiles.active=postgres
```

The API runs on http://localhost:9090. The H2 console (dev profile only) is at
`/h2-console` with JDBC URL `jdbc:h2:mem:pms`, user `sa`, empty password.

### 2. Frontend

Requirements: Node.js 22.22 or newer.

```
cd frontend
copy .env.example .env        # optional, only if the API is not on http://localhost:9090
npm install
npm run dev
```

Open http://localhost:5173. Keep this exact port: the backend's CORS setting
only allows `http://localhost:5173`. Vite is configured with `strictPort`, so it
fails loudly instead of silently moving to another port.

Production build: `npm run build` (output in `frontend/dist`).

### First run

1. Sign in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `backend/.env`.
2. Other people create their own accounts on the **Sign up** page. Sign-up always creates a normal user.
3. As Admin, open **Teams** and create a team.
4. The API has no "list users" endpoint, so to pick a lead: open the team's **Members** page, **Invite** the person by email (or use **Add myself**), then click **Make lead** next to their name.
5. The lead creates tasks, invites members and assigns the work. Members drag their tasks across the board.

## Roles

| Role        | Where it lives                | What it can do                                                          |
| ----------- | ----------------------------- | ----------------------------------------------------------------------- |
| Admin       | `users.role = ADMIN` (seeded) | Create teams, assign leads (including himself), add members to any team |
| Team Lead   | `teams.lead_id` (per team)    | Add members to his team, create, edit and delete tasks, move any task   |
| Team Member | row in `team_members`         | View the team's tasks, move tasks assigned to him                       |

An Admin has no task rights in a team unless he is that team's lead or a member.
The frontend mirrors these rules: it hides or disables any action the API would refuse.

## Frontend

### Screens

| Route                    | Screen                | Notes                                                                                  |
| ------------------------ | --------------------- | -------------------------------------------------------------------------------------- |
| `/login`, `/signup`      | Authentication        | Sign-up logs you in automatically                                                      |
| `/`                      | Home                  | Your open, due-today and overdue counts, project progress, upcoming deadlines          |
| `/tasks`                 | My tasks              | Everything assigned to you across all projects, with status tabs                       |
| `/teams/:id`             | Project board         | Four-column Kanban with drag and drop, list view toggle, filters, task create/edit     |
| `/teams/:id/members`     | Members               | Admin and lead only. Invite by email, and (Admin) make a member the lead               |
| `/teams`                 | Teams                 | Admin only. Create teams and open their members                                        |
| `/settings`              | Settings              | Read-only profile and sign out                                                         |

### How it maps to the API

- The token from `POST /api/auth/login` is kept in `localStorage` and sent as a Bearer header. Any `401` on a protected call signs the user out (tokens last 24 hours; there is no refresh endpoint).
- "Projects" in the sidebar are the teams from `GET /api/teams/mine`.
- Dragging a card calls `PATCH /api/tasks/{id}/status`. The card moves immediately and rolls back if the API refuses. Only the lead and the assignee can drag a card.
- Deadlines are sent as local date-times without a timezone (`2026-12-20T17:00:00`), which is what the API stores.
- Validation errors (`fieldErrors`) are shown under the matching form fields.
- **Search, filters (priority, assignee, due date) and the list/board toggle run in the browser** on the tasks already loaded, because the API has no query parameters in V1.

### Folder structure

```
frontend/src
├── api/          TanStack Query hooks for teams and tasks
├── auth/         AuthContext, route guards, per-team permission hook
├── components/   Shared UI (buttons, modal, menu, toast, logo, auth layout)
├── features/
│   ├── board/    Board, task card, filters, list view, task form and details
│   └── team/     Invite-member modal
├── layout/       App shell: sidebar, top bar, search context
├── lib/          Axios client, constants, date and filter helpers
└── pages/        One file per route
```

### Design

Layout, colours and typography follow the reference design: indigo `#5030E5`
primary, orange / blue / green status accents, soft lavender highlights, rounded
cards on a light grey board, and the Inter typeface. Colours are defined once as
Tailwind theme tokens in `frontend/src/index.css`. The layout is responsive:
the sidebar becomes a drawer on small screens and the board scrolls sideways.

## API

All endpoints except `/api/auth/**` need the header `Authorization: Bearer <token>`.

| Method | Path                        | Who                                     |
| ------ | --------------------------- | --------------------------------------- |
| POST   | `/api/auth/signup`          | anyone                                  |
| POST   | `/api/auth/login`           | anyone                                  |
| GET    | `/api/users/me`             | logged in                               |
| POST   | `/api/teams`                | Admin                                   |
| GET    | `/api/teams`                | Admin                                   |
| GET    | `/api/teams/mine`           | logged in (teams you lead or belong to) |
| GET    | `/api/teams/{id}`           | Admin, lead, members                    |
| PUT    | `/api/teams/{id}/lead`      | Admin                                   |
| POST   | `/api/teams/{id}/members`   | Admin, lead                             |
| GET    | `/api/teams/{id}/members`   | Admin, lead                             |
| POST   | `/api/teams/{teamId}/tasks` | lead                                    |
| GET    | `/api/teams/{teamId}/tasks` | lead, members                           |
| GET    | `/api/tasks/{id}`           | lead, members                           |
| PUT    | `/api/tasks/{id}`           | lead                                    |
| DELETE | `/api/tasks/{id}`           | lead                                    |
| PATCH  | `/api/tasks/{id}/status`    | lead, or the assignee                   |

Errors share one shape:

```json
{
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "fieldErrors": { "email": "..." }
}
```

## Tests

Backend, with the app running on a fresh database (run from `backend/`):

```
.\smoke-test.ps1
```

It runs every role and permission rule end to end and prints PASS or FAIL for each check.

## Backend structure

Organised by feature: `auth`, `user`, `team`, `task`, `security`, `common`.
Each feature holds its entities, repositories, services, controllers and DTOs.

## Not in V1

Invite links and join requests, removing members, renaming or deleting teams,
comments, notifications, multiple projects per team, a user list/search endpoint,
server-side search and filtering.

## Credits

© P.M.S. Made by Omar Khairy, Zyad Emad, and Yusuf Rafat.
