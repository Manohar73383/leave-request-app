# Leave Request App

Employees raise leave requests and a manager approves or rejects them.

**Stack:** SAPUI5 (OpenUI5) · Node.js · Express · SQL (SQLite)

![App screen](screenshot.png)

## Run

Needs Node.js 22.13 or later.

```bash
npm install
npm start
```

Open http://localhost:8080/index.html

```bash
npm test
```

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/leaves` | List requests |
| POST | `/api/leaves` | Create a request |
| PATCH | `/api/leaves/:id` | Approve or reject a pending request |

## Design notes

- Overlapping requests for the same employee are refused.
- All SQL uses bound parameters.
- This is a demo: there is no login, so anyone can approve. SQLite stands in for SAP HANA.
