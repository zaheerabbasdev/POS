# Mobile Shop POS — desktop edition

A Windows app that runs the whole system on one computer, without internet and
without terminal windows. It is the same screens (`frontend/`) and engine
(`backend/`) as the web version, plus a private copy of PostgreSQL, wrapped in
Electron.

## Using it

- Install with `MobileShopPOS-Setup-<version>.exe`, then open **Mobile Shop POS**.
- First sign-in: `admin` / `Admin@12345` — change it straight away.
- **File → Back up data…** saves everything to one `.posbackup` file. Do this
  often and keep a copy on a USB drive. **Restore from backup…** replaces the
  current data (a safety copy of it is kept in the data folder).
- Data lives in `%APPDATA%\Mobile Shop POS` (File → Open data folder).
  Uninstalling does not delete it.
- Photo uploads and password-reset emails need internet and your own accounts:
  fill in `settings.env` in the data folder and restart the app.

## Building the installer

Needs: Node, `npm install` done in `backend/`, `frontend/` and `desktop/`, an
up-to-date Prisma client (`npm run prisma:generate` in `backend/`), and
PostgreSQL 18 installed on the build computer (set `PG_DIR` if it isn't in
`C:/Program Files/PostgreSQL/18`).

```bash
cd desktop
npm run dist      # → desktop/release/MobileShopPOS-Setup-<version>.exe
npm run pack      # the app only, unpacked, in release/win-unpacked
npm start         # run from source, after `npm run stage`
```

Raise `version` in `package.json` before building an update (1.0.1 added the new side menu and button colours; 1.0.2 keeps the checkout panel on screen; 1.0.3 fixes repair device names,
warranty notes and the sale/purchase page wording). Installing the new
version over the old one keeps the data; new database migrations are applied the
next time the app starts.

`next build` is run again while staging, so don't build the web version at the
same time. A running `next dev` is not affected.

## How it works

| Part | Where | Port (127.0.0.1 only) |
|---|---|---|
| PostgreSQL | `resources/postgres` | 47813 |
| Engine | `resources/backend` | 47811 |
| Screens (Next.js standalone) | `resources/web` | 47812 |

- `main.js` — windows, menu, backup/restore dialogs.
- `lib/services.js` — starts and stops the three parts. On first run it creates
  the database, applies `prisma/migrations` (tracked in `desktop_migrations`,
  not Prisma's own table) and runs the seed once. Passwords and the sign-in
  secret are generated per installation (`secrets.json`).
- `scripts/stage.js` — gathers what ships. No `.env` file is included.
- The engine runs with `DESKTOP_APP=1`: plain-http sign-in cookie, no general
  rate limit (the login limit stays), and it listens on `HOST=127.0.0.1`.

## Limits

- One computer. Other computers on the shop network cannot connect.
- Roles and permissions are seeded once; a later version that adds a permission
  needs a migration that inserts it.
- The installer is not code-signed, so Windows SmartScreen warns on first run.
- No automatic backups or automatic updates.
