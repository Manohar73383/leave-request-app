# Employee Self-Service Portal

Employees apply for leave and claim expenses. A manager approves or rejects them and sees a dashboard.

**[Live demo](https://employee-portal-uuz9.onrender.com)**: log in as `asha` (employee) or `meera` (manager), password `demo123`. The first load can be slow.

**Stack:** SAPUI5 (OpenUI5) · Node.js · Express · SQL (SQLite)

![Home page](home.png)

![Manager view](screenshot.png)

![Manager dashboard](dashboard.png)

![Expense claims](expenses.png)

## Features

- Side menu with Home, Apply and Requests pages (UI5 routing)
- Home page with request counts, and status filters on the list
- Login with separate employee and manager access
- Employees see only their own requests
- Managers see all requests and approve or reject them, but never their own
- Expense claims with manager approval
- Overlapping requests are refused
- Manager dashboard with bar charts by status, leave type and employee
- Casual, sick and earned leave with yearly balances; requests above the balance are refused

## Run

Needs Node.js 22.13 or later.

```bash
npm install
npm start
```

After `npm start`, open `http://localhost:8080/index.html` on the computer running the app.

Demo accounts (password `demo123`):

| Username | Role |
|---|---|
| `asha` | Employee |
| `ravi` | Employee |
| `meera` | Manager |

```bash
npm test
```

## Deploy an online demo

`render.yaml` describes a free web service on [Render](https://render.com). Create a new Blueprint there and select this repository. The free database is temporary, so sample data is added again after a restart.

## API

All routes except login need an `Authorization: Bearer <token>` header.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/login` | Get a token |
| POST | `/api/logout` | End the session |
| GET | `/api/balances?year=2027` | My leave balances |
| GET | `/api/dashboard?year=2027` | Totals for charts (manager) |
| GET, POST | `/api/expenses` | List or submit expense claims |
| PATCH | `/api/expenses/:id` | Approve or reject a claim (manager) |
| GET | `/api/leaves` | List requests |
| POST | `/api/leaves` | Apply for leave |
| PATCH | `/api/leaves/:id` | Approve or reject (manager) |

## Security notes

- Passwords are stored as salted scrypt hashes, session tokens as SHA-256 hashes.
- Sessions expire after 8 hours. All SQL uses bound parameters.
- This is a demo: the accounts are public and there is no login rate limit. SQLite stands in for SAP HANA.

## Roadmap

- [x] Login and roles
- [x] Side menu and multiple pages
- [x] Leave types and balances
- [x] Manager dashboard
- [x] Expense claims
- [x] Online demo
