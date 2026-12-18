# PMS: Team Task Management System (V1)

Backend for a team task management tool: Admins create teams and assign leads,
leads add members and manage tasks, members move the tasks assigned to them on
a Kanban board (To Do, In Progress, In Review, Done).

## Tech stack

Java 25, Spring Boot 4, Spring Security (JWT), Spring Data JPA, H2 (development),
PostgreSQL (demo), Maven.

## Requirements

- JDK 25 (`java -version`)
- PostgreSQL 14+ (only for the postgres profile)

## Setup

1. Copy `.env.example` to `.env` and fill in the values:
   - `JWT_SECRET`: at least 32 random characters
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD`: the first Admin account, created at startup
   - `DB_URL`, `DB_USER`, `DB_PASSWORD`: PostgreSQL settings (postgres profile only)
   - `CORS_ORIGIN`: the frontend URL (default `http://localhost:5173`)
2. Run from the project folder (the one containing `pom.xml`).

## Run

Development, with H2 in memory (data is lost on restart):

```
.\mvnw.cmd spring-boot:run
```

PostgreSQL (data is kept):

```
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=postgres"
```

Jar:

```
.\mvnw.cmd clean package -DskipTests
java -jar target\pms-0.0.1-SNAPSHOT.jar --spring.profiles.active=postgres
```

The API runs on http://localhost:9090. The H2 console (dev profile only) is at
`/h2-console` with JDBC URL `jdbc:h2:mem:pms`, user `sa`, empty password.

## Roles

| Role        | Where it lives                | What it can do                                                          |
| ----------- | ----------------------------- | ----------------------------------------------------------------------- |
| Admin       | `users.role = ADMIN` (seeded) | Create teams, assign leads (including himself), add members to any team |
| Team Lead   | `teams.lead_id` (per team)    | Add members to his team, create, edit and delete tasks, move any task   |
| Team Member | row in `team_members`         | View the team's tasks, move tasks assigned to him                       |

An Admin has no task rights in a team unless he is that team's lead or a member.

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

With the app running on a fresh database:

```
.\smoke-test.ps1
```

It runs every role and permission rule end to end and prints PASS or FAIL for each check.

## Project structure

Organised by feature: `auth`, `user`, `team`, `task`, `security`, `common`.
Each feature holds its entities, repositories, services, controllers and DTOs.

## Not in V1

Invite links and join requests, removing members, renaming or deleting teams,
comments, notifications, multiple projects per team.
