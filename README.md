# CARE

Web application with an Angular frontend, a Spring Boot REST backend and a PostgreSQL + PostGIS database.

## What is CARE?

C.A.R.E. is a web-based platform that connects family caretakers of people with dementia directly with helpful volunteers from the immediate local area.
Caring for people with dementia presents the immediate family with immense day-to-day challenges. C.A.R.E. creates a local network of helpers to provide occasional relief for caretakers and re-enables those affected to participate in social life.

## Project structure most important

```
care/backend/                                           Spring Boot app (Gradle)
care/backend/src/main/resources/application.yml         Spring configuration
care/backend/src/main/resources/db/migration/           Flyway SQL migrations
care/frontend/                                          Angular app
care/frontend/proxy.conf.json                           forwards /api to the backend in dev
care/docker-compose.yml                                 local PostgreSQL + PostGIS
```

## Required

- **JDK 21**
- **Node.js** (current LTS) and npm
- **Docker** with Docker Compose
- I use **IntelliJ**, so I'm not sure if there are no problems with other IDEs

## Start

```bash
git clone https://github.com/rakija-rabauke/care.git care
cd care/frontend
npm ci
```

## Run locally

### Database + backend

Backend has Docker Compose support, which starts the backend automatically starts the database from `docker-compose.yml`.

```bash
cd backend
./gradlew bootRun
```

Or in IntelliJ, run `BackendApplication`.

The backend runs on http://localhost:8080 (with test http://localhost:8080/api/test).


### Frontend

```bash
cd frontend
npm start
```

Open http://localhost:4200.

Dev server forwards every request starting with `/api` to `localhost:8080` (no cors config needed)

### Demo accounts

Created once on the first start, with example requests around that day. The password is `care.demo.password` in `application.yml` (locally `demo1234`), on the server `CARE_DEMO_PASSWORD` in `.env`.

| E-mail | Role |
|---|---|
| `admin@beispiel.at` | admin, approves volunteers and organisations, blocks and deletes accounts (only locally, see `CARE_DEMO_ADMIN`) |
| `james.s@beispiel.at` | relative, cares for Eva and Josef |
| `eva@beispiel.at` | person with dementia, connected to James |
| `anna.f@beispiel.at`, `walter.b@beispiel.at` | relatives |
| `isabella.m@beispiel.at`, `thomas.k@beispiel.at`, `sabine.r@beispiel.at` | checked volunteers |
| `peter.w@beispiel.at` | relative without requests, cares for Rosa in Traun |
| `lisa.h@beispiel.at`, `markus.b@beispiel.at` | checked volunteers in Traun without visits |
| `organisation@beispiel.at` | approved care organisation |
| `neu@beispiel.at` | care organisation that still waits for the approval |

Use Peter, Lisa and Markus to start without example data: they only see the requests that Peter creates.

The activities, certificates, FAQs and training of the organisations are still only saved in the browser (mock backend).

For new dates, delete the local database with `docker compose down -v` and start again.

### Local database access

| Setting         | Value |
|-----------------|---|
| Host + Port     | `localhost:5432` |
| Database        | `care` |
| User / Password | `care` / `secret` |

## Testing

### Backend

```bash
cd backend
./gradlew test
```

With Testcontainers, so no database running needed, but Docker **MUST BE** running.

### Frontend

```bash
cd frontend
npm test
```

## Flyway

- Migrations in `backend/src/main/resources/db/migration/`.
- Naming: `V<number>__<description>.sql` (**two** underscores)
- Migrations run automatically on backend startup.

**Important for migrations:**

1. Just don't, leave it to me if possible. If not possible:
2. **Never edit a migration that has already been committed or run.**
3. Use the next free version number. 
4. When you add or change a JPA entity, write the matching migration in the same commit.

If your local database broken, reset it with `docker compose down -v` and restart the backend.

## Config and secrets

- Backend config: `backend/src/main/resources/application.yml`.
- Right now all passwords are dev only.
- If anyone commits any actual secret later on, I **WILL** hurt you
