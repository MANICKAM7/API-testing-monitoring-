# APIWatch — Complete Project & Architecture Guide

This guide explains how **APIWatch** works end-to-end, lists every REST API endpoint in the backend, walks through what happens during API monitoring, and explains every backend module and frontend component in the project.

---

## 1. How the Project Works (End-to-End Flow)

APIWatch is a MERN stack (MongoDB, Express.js, React.js, Node.js) application split into two folders:

- `backend/` — Express REST API server, MongoDB/Mongoose models, JWT authentication, SSRF-protected HTTP checker, and `node-cron` scheduler.
- `frontend/` — React + Vite single-page application using Bootstrap 5, Chart.js, Axios, React Router DOM, and CSS variables for Light/Dark mode.

### High-Level Request & Monitoring Flow
1. **Authentication**: A user registers or logs in from the React UI. The backend hashes passwords with `bcryptjs`, verifies credentials, and issues a signed JWT token (`7d` expiry by default). The frontend stores the token in `localStorage` (`apiwatch_token`) and attaches it to every request via an Axios request interceptor (`Authorization: Bearer <token>`).
2. **Adding an API**: The user submits an API Name and URL in the Add API modal. The backend validates that the URL uses `http://` or `https://` and blocks `localhost` or private/internal IP addresses (SSRF protection). It saves the `ApiEndpoint` in MongoDB and immediately runs an initial monitoring check.
3. **Monitoring (Manual & Automatic)**:
   - **Manual**: Clicking **Check** on an API sends `POST /api/apis/:id/check`, which runs `checkApiEndpoint(api)` immediately.
   - **Automatic (Every 5 Minutes)**: On server startup, `startMonitoringCron()` schedules `runAllApiChecks()` using `node-cron` (`'*/5 * * * *'`). Every 5 minutes, it checks all APIs in MongoDB in batches of 5.
4. **Dashboard & Details**: The Dashboard fetches real user-specific statistics (`totalApis`, `successApis`, `failureApis`, `pendingApis`, `avgResponseTime`) and the 10 most recent status-change events. Clicking an API opens its Details page with a Chart.js response-time graph and full status-change history.

---

## 2. Complete List of Backend REST APIs

The backend exposes **10 REST API endpoints** under the `/api` prefix (configured in `backend/server.js`):

### System Health (1 endpoint)
| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns `{ success: true, message, timestamp }` to verify the server is running. |

### Authentication Routes — `/api/auth` (4 endpoints)
Defined in `backend/routes/authRoutes.js` and handled by `backend/controllers/authController.js`:

| Method | Endpoint | Access | Request Body / Params | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | `{ name, email, password }` | Validates input, hashes password, creates `User`, sets JWT cookie, and returns `{ success, token, user }`. |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | Verifies email & password with `matchPassword`, sets JWT cookie, and returns `{ success, token, user }`. |
| `POST` | `/api/auth/logout` | Public | None | Clears the `token` cookie and returns `{ success: true, message }`. |
| `GET` | `/api/auth/me` | Protected | `Bearer` token or cookie | Uses `protect` middleware and returns the authenticated `req.user` profile. |

### API Management & Monitoring Routes — `/api/apis` (5 endpoints)
Defined in `backend/routes/apiRoutes.js` (all protected by `protect` middleware) and handled by `backend/controllers/apiController.js`:

| Method | Endpoint | Access | Query / Body | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/apis` | Protected | Query: `?search=&status=ALL\|SUCCESS\|FAILURE\|PENDING` | Lists all APIs owned by `req.user._id`, filtered by name/URL search and status, sorted newest first. |
| `POST` | `/api/apis` | Protected | Body: `{ name, url }` | Validates URL with SSRF protection (`validatePublicUrl`), saves `ApiEndpoint`, runs initial `checkApiEndpoint`, and returns `201`. |
| `GET` | `/api/apis/:id` | Protected | Param: `id` | Verifies API ownership and returns `{ api, history }` (sorted by `checkedAt` descending). |
| `POST` | `/api/apis/:id/check` | Protected | Param: `id` | Verifies ownership and manually runs `checkApiEndpoint(api)`, returning `{ api, historySaved, checkResult }`. |
| `DELETE` | `/api/apis/:id` | Protected | Param: `id` | Verifies ownership, deletes all `MonitoringHistory` records for that API, and deletes the `ApiEndpoint`. |

### Dashboard Route — `/api/dashboard` (1 endpoint)
Defined in `backend/routes/dashboardRoutes.js` and handled by `backend/controllers/dashboardController.js`:

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/dashboard` | Protected | Computes real user stats (`totalApis`, `successApis`, `failureApis`, `pendingApis`, `avgResponseTime`) and returns the latest 10 `MonitoringHistory` entries populated with API `name` and `url`. |

*(Total: 11 endpoints if counting `/api/health`, or 10 feature REST endpoints across Auth, APIs, and Dashboard.)*

---

## 3. What Happens During API Monitoring (Cron & Manual Checks)

All monitoring logic lives in `backend/services/monitorService.js`:

1. **Schedule (Every 5 Minutes)**:
   - `startMonitoringCron()` runs `cron.schedule('*/5 * * * *', runAllApiChecks)` as soon as the server connects to MongoDB.
   - *(Note: The automatic cron interval is **5 minutes**, while each individual HTTP check has a **10-second** (`10000ms`) request timeout.)*
   - `runAllApiChecks()` loads all `ApiEndpoint` documents and processes them in batches of 5 using `Promise.allSettled`.

2. **Step-by-Step Inside `checkApiEndpoint(apiDoc)`**:
   - **Step 1 — SSRF Re-validation**: Calls `validatePublicUrl(apiDoc.url)` before every request to block `localhost`, `.local`/`.internal` hostnames, raw private/loopback IPv4/IPv6 addresses, and domains whose DNS lookup resolves to private IPs.
   - **Step 2 — Real HTTP Request**: Uses `axios.get(apiDoc.url)` with:
     - `timeout: 10000` (10 seconds)
     - `maxRedirects: 3`
     - `maxContentLength` & `maxBodyLength`: `2 * 1024 * 1024` (2 MB limit)
     - `validateStatus: () => true` (so 4xx/5xx responses are captured instead of throwing)
   - **Step 3 — Response Time Measurement**: Uses `process.hrtime.bigint()` before and after the request to compute latency in milliseconds (`Math.max(1, Math.round(Number(endTime - startTime) / 1e6))`).
   - **Step 4 — Status Calculation**:
     - HTTP `200–399` → `status = 'SUCCESS'`, `result = 'SUCCESS'`, `errorMessage = ''`
     - HTTP `400+` → `status = 'FAILURE'`, `result = 'FAILURE'`, `errorMessage = 'HTTP <code> <statusText>'`
     - Network error / timeout / size limit exceeded → `status = 'FAILURE'`, `result = 'FAILURE'`, `statusCode = null`, descriptive `errorMessage`
   - **Step 5 — Update API Document**: Updates `status`, `result`, `lastStatusCode`, `lastResponseTime`, `lastErrorMessage`, `lastCheckedAt`, and appends `{ responseTime, status, statusCode, checkedAt }` to `recentResponseTimes` (capped at the latest 20 samples for the Chart.js graph).
   - **Step 6 — Status-Change-Only History**:
     - Compares `previousStatus` with the new `status`.
     - Creates a `MonitoringHistory` document **only if** `previousStatus === 'PENDING'` (initial check, saved with `previousStatus: 'INITIAL'`) **or** `previousStatus !== status` (e.g., `SUCCESS → FAILURE` or `FAILURE → SUCCESS`).
     - If the status did not change, **no duplicate history record is created**.

---

## 4. Full Component Explanation

### A. Backend Files (`backend/`)

- **`server.js`**: Initializes `dotenv`, configures CORS (`CLIENT_URL` with `credentials: true`), JSON/URL-encoded body parsers, `cookie-parser`, mounts `/api/health`, `/api/auth`, `/api/apis`, `/api/dashboard`, attaches `notFound` & `errorHandler`, connects to MongoDB, and starts the 5-minute cron job.
- **`config/db.js`**: `connectDB()` connects Mongoose to `process.env.MONGO_URI` and exits the process if connection fails.
- **`models/User.js`**: Mongoose schema for `name`, `email` (unique, lowercase), and `password` (`select: false`). Includes a `pre('save')` hook using `bcryptjs` to hash passwords and a `matchPassword()` instance method.
- **`models/ApiEndpoint.js`**: Mongoose schema storing `user` (ref `User`), `name`, `url`, `status` (`PENDING | SUCCESS | FAILURE`), `result` (`PENDING | SUCCESS | FAILURE`), `lastStatusCode`, `lastResponseTime`, `lastErrorMessage`, `lastCheckedAt`, and `recentResponseTimes` (array of `{ responseTime, status, statusCode, checkedAt }`).
- **`models/MonitoringHistory.js`**: Mongoose schema storing `api` (ref `ApiEndpoint`), `user` (ref `User`), `previousStatus` (`INITIAL | SUCCESS | FAILURE`), `status` (`SUCCESS | FAILURE`), `result` (`SUCCESS | FAILURE`), `statusCode`, `responseTime`, `errorMessage`, and `checkedAt`.
- **`middleware/authMiddleware.js`**: `protect` middleware extracts the JWT from `Authorization: Bearer <token>` or `req.cookies.token`, verifies it with `JWT_SECRET`, loads the user without password, and attaches `req.user`.
- **`middleware/errorMiddleware.js`**: `notFound` creates a 404 error for unknown routes; `errorHandler` formats Mongoose `CastError`, duplicate key (`11000`), `ValidationError`, and general errors into clean JSON.
- **`services/monitorService.js`**: Contains `isPrivateIPv4`, `isPrivateIPv6`, `isPrivateIp`, `validatePublicUrl`, `checkApiEndpoint`, `runAllApiChecks`, and `startMonitoringCron`.
- **`controllers/authController.js`**: Implements `register`, `login`, `logout`, and `getMe` with JWT generation and cookie/JSON response helper `sendAuthResponse`.
- **`controllers/apiController.js`**: Implements `getApis`, `addApi`, `getApiDetails`, `checkApi`, and `deleteApi`, enforcing user ownership (`user: req.user._id`) on every query.
- **`controllers/dashboardController.js`**: Implements `getDashboardData` to compute summary statistics and fetch the 10 most recent status changes.

### B. Frontend Contexts, Services & Styles (`frontend/src/`)

- **`main.jsx`**: Entry point loading Bootstrap 5 CSS, Bootstrap Icons, all 5 custom CSS files (`theme.css`, `global.css`, `auth.css`, `dashboard.css`, `apiDetails.css`), and mounting `<App />`.
- **`App.jsx`**: Wraps the app in `ThemeProvider` and `AuthProvider`, and defines routes via `BrowserRouter` (`/login`, `/register`, `/dashboard`, `/apis`, `/apis/:id`, `*`).
- **`services/api.js`**: Creates the Axios instance pointing to `VITE_API_BASE_URL` (`http://localhost:5000/api`), attaches `apiwatch_token` from `localStorage` on every request, and clears session + redirects to `/login` on `401` responses.
- **`context/AuthContext.jsx`**: Manages `user` and `loading` state; verifies existing tokens via `GET /api/auth/me` on startup; provides `login`, `register`, and `logout` functions.
- **`context/ThemeContext.jsx`**: Manages `'light'` / `'dark'` theme state, persists the choice in `localStorage` (`apiwatch-theme`), and sets `data-theme` on `<html>`.
- **`styles/`**:
  - `theme.css`: CSS custom properties (`--bg-app`, `--bg-surface`, `--accent-primary`, `--status-up`, `--status-down`, etc.) for `[data-theme='light']` and `[data-theme='dark']`.
  - `global.css`: Shared card, button, badge, input, and loading-screen styles.
  - `auth.css`: Centered authentication layout and card styles.
  - `dashboard.css`: Sidebar, top navbar, summary cards, table, recent changes list, modal, and responsive breakpoint styles.
  - `apiDetails.css`: Header card, metric boxes, error alert box, and Chart.js container styles.

### C. Frontend Components (`frontend/src/components/`)

- **`ProtectedRoute.jsx`**: Shows a loading spinner while `AuthContext` checks the session; redirects unauthenticated users to `/login`; otherwise renders the protected page.
- **`Sidebar.jsx`**: Left navigation sidebar with the APIWatch brand, `NavLink` items for **Dashboard** (`/dashboard`) and **API Monitors** (`/apis`), and a footer note indicating 5-minute auto-checks.
- **`TopNavbar.jsx`**: Sticky top bar displaying the current page title, Light/Dark theme toggle button, user avatar pill with name, and **Logout** button.
- **`SummaryCards.jsx`**: Renders the 4 dashboard KPI cards: **Total APIs**, **SUCCESS APIs**, **FAILURE APIs**, and **Avg Response Time** (in ms).
- **`AddApiModal.jsx`**: Modal dialog with client-side validation for API Name and HTTP/HTTPS URL; submits `POST /api/apis` and triggers a parent data refresh on success.
- **`ApiTable.jsx`**: Displays the monitored APIs table with live search input (name/URL), status dropdown filter (`ALL`, `SUCCESS`, `FAILURE`), `StatusBadge`, HTTP code, response time, last checked timestamp, **Check** button (manual check), **Details** link, and **Delete** button.
- **`RecentStatusChanges.jsx`**: Displays the latest 10 status-change transitions (e.g., `Initial check` or `SUCCESS → FAILURE`), HTTP code, response time, timestamp, and link to the API's details page.
- **`ResponseTimeChart.jsx`**: Uses `chart.js` and `react-chartjs-2` (`<Line />`) to plot up to the last 20 response-time samples, with green points for `SUCCESS`, red points for `FAILURE`, and theme-aware grid/tick colors.
- **`StatusBadge.jsx`**: Reusable pill badge with a colored dot indicator—green for `SUCCESS` (or `UP`), red for `FAILURE` (or `DOWN`), and amber for `PENDING`.

### D. Frontend Pages (`frontend/src/pages/`)

- **`Login.jsx`**: Sign-in form with validation, error banner, theme toggle, and redirect to `/dashboard` when authenticated.
- **`Register.jsx`**: Sign-up form (name, email, password, confirm password) with client-side validation, error banner, and theme toggle.
- **`Dashboard.jsx`**: Main overview page combining `Sidebar`, `TopNavbar`, Welcome header + **Add API** button, `SummaryCards`, `ApiTable` (8 columns), `RecentStatusChanges` (4 columns), and `AddApiModal`.
- **`Apis.jsx`**: Dedicated full-width API management page listing all monitored endpoints with search, filter, manual check, delete, and **Add API** modal.
- **`ApiDetails.jsx`**: Detailed view for a single API (`/apis/:id`) showing its name, URL, `StatusBadge`, **Manual Check API** and **Delete** buttons, latest error banner (if any), 4 metric cards (HTTP Status, Response Time, Last Checked, Status Changes Logged), `ResponseTimeChart`, and the full Status Change History table.
- **`NotFound.jsx`**: Clean 404 fallback page with a button returning to `/dashboard`.
