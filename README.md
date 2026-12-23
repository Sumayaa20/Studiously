# Studiously

A study planner for students: organise subjects, track tasks and deadlines, run focus sessions and review with flashcards, all in one place.

**Stack:** HTML · CSS · JavaScript · Node.js (Express) · SQL Server

## Features

- **Home**: daily study goal, streak, weekly hours and upcoming tasks
- **Focus**: Pomodoro-style timer with focus and break modes that logs each session to a subject
- **Tasks**: add, complete, filter (to do, this week, overdue, done) and search tasks with due dates
- **Planner**: week view of what's due and how long you studied each day
- **Flashcards**: flip-card decks per subject with "got it" and "study again"
- **Subjects**: colour-coded classes with hours studied, open tasks and card counts
- **Stats**: total and average study time, time per subject and a 12-week activity grid
- Light and dark mode, and a mobile layout with a bottom tab bar

## How it works

```
Browser (public/js/app.js)  →  Node.js + Express (server.js)  →  SQL Server
```

The front end calls a REST API. The server turns each request into a parameterised SQL query and returns JSON.

| Method | Endpoint                                                   | Description                            |
| ------ | ---------------------------------------------------------- | -------------------------------------- |
| GET    | `/api/subjects`, `/api/tasks`, `/api/sessions`             | List all records                       |
| POST   | `/api/subjects`, `/api/tasks`, `/api/sessions`             | Create a record                        |
| PATCH  | `/api/tasks/:id`                                           | Update a record, e.g. mark a task done |
| DELETE | `/api/subjects/:id`, `/api/tasks/:id`, `/api/sessions/:id` | Delete a record                        |

Deleting a subject also deletes its tasks and sessions (`ON DELETE CASCADE`). Input is validated on the server, and all queries use parameters to prevent SQL injection. If the server is unavailable, the app keeps working and saves to the browser instead. Flashcards are currently stored in the browser.

## Project structure

```
studiously/
├── public/            Front end
│   ├── index.html
│   ├── css/style.css
│   └── js/app.js
├── db/schema.sql      Database and tables
├── server.js          Express server and API routes
├── package.json
└── .env               Database settings (not committed)
```

## Running it locally

**You'll need:** Node.js and SQL Server. On a Mac, run SQL Server in Docker.

1. **Start SQL Server** in Docker, for example:
   ```
   docker run -e "ACCEPT_EULA=Y" -e "MSSQL_SA_PASSWORD=YourStrong!Passw0rd" -p 1433:1433 --name studiously-sql -d mcr.microsoft.com/mssql/server:2022-latest
   ```
   On Apple Silicon, turn on Rosetta in Docker Desktop's settings first.
2. **Create the database** by running `db/schema.sql`, for example with the VS Code SQL Server (mssql) extension.
3. **Add a `.env` file** in the project folder:
   ```
   DB_SERVER=localhost
   DB_PORT=1433
   DB_NAME=Studiously
   DB_USER=sa
   DB_PASSWORD=YourStrong!Passw0rd
   PORT=3000
   ```
4. **Install and start:**
   ```
   npm install
   npm run dev
   ```
5. Open **http://localhost:3000**.
