# Salary Manager: Architecture and Build Plan

## 1. Goal
A web, Android and iOS app where any working person can record salary and other income, EMIs, bills and daily expenses, see analysis, get reminders and receive a monthly email report.

**Roles**
| Role | Can do |
|---|---|
| user | Manage only their own money data |
| admin | Manage accounts (block, unblock), categories and app health. Cannot read anyone's finances |

## 2. Tech stack
| Layer | Choice |
|---|---|
| Web | React + Vite, React Router, TanStack Query, Tailwind CSS, Recharts |
| Mobile | React Native with Expo (one codebase for Android and iOS) |
| API | Node.js + Express |
| Database | MongoDB Atlas + Mongoose |
| Validation | Zod (shared by API, web and mobile) |
| Background jobs | Agenda or BullMQ (BullMQ needs Redis) |
| Email | Resend, Amazon SES or SendGrid |
| Push alerts | Expo Notifications |
| Hosting | Web: Vercel or Netlify. API: Render, Railway or AWS. App builds: Expo EAS |

## 3. System architecture
```mermaid
flowchart TB
  subgraph C["1. Client layer"]
    W["Web app<br/>React + Vite"]
    M["Android and iOS app<br/>React Native + Expo"]
  end
    subgraph G["2. Security layer"]
    H["HTTPS, Helmet, CORS, rate limit"] --> A["Login check, role check, input validation"]
  end
  subgraph B["3. Business layer: Express API"]
    AU[Auth and users]
    MO[Income, expenses, EMIs, budgets]
    AN[Analysis and reports]
    AD[Admin]
  end
  subgraph D["4. Data layer"]
    DB[("MongoDB Atlas")]
  end
  subgraph J["5. Background jobs"]
    WK["Worker: monthly report and EMI reminders"]
  end
  subgraph X["6. Outside services"]
    EM[Email service]
    PU[Push alerts to phone]
  end
  W --> H
  M --> H
  A --> AU & MO & AN & AD
  AU & MO & AN & AD --> DB
  DB --> WK
  WK --> EM
  WK --> PU
```

**How a request flows:** app → security layer → controller → service → database → response. Web and mobile use the same API, so the rules live in one place.

### Login flow
```mermaid
sequenceDiagram
  participant U as Web or mobile app
  participant A as API
  participant D as Database
  U->>A: Email and password
  A->>D: Find user, check password hash
  A->>D: Save hashed refresh token
  A-->>U: Access token (15 min) + refresh token
  U->>A: Request with access token
  A->>D: Read only this user's data
  A-->>U: Result
  U->>A: Access token expired, send refresh token
  A->>D: Replace old refresh token
  A-->>U: New tokens
```

### Database relationships
```mermaid
erDiagram
  USER ||--o{ SESSION : has
  USER ||--o{ INCOME : records
  USER ||--o{ EXPENSE : records
  USER ||--o{ EMI : pays
  USER ||--o{ BUDGET : sets
  USER ||--o{ REPORT : receives
  CATEGORY ||--o{ EXPENSE : groups
  CATEGORY ||--o{ BUDGET : limits
  EMI ||--o{ PAYMENT : "paid by month"
```

## 4. Folder structure
```
salary-manager/
  apps/
    api/src/
      config/        env, db
      models/        Mongoose schemas
      modules/       auth, users, income, expenses, emis, budgets, reports, admin
                     (each: routes, controller, service, validation)
      middleware/    auth, role, validate, rateLimit, error
      jobs/          monthlyReport, emiReminder
      app.js, server.js, worker.js
    web/src/         pages, components, features, hooks, api
    mobile/          app (screens), components, api
  packages/shared/   Zod schemas, money helpers, constants
```

## 5. Database design
Every money record has `userId`. Store money as **whole paise** (integers) to avoid rounding errors.

| Collection | Main fields | Index |
|---|---|---|
| users | name, email, passwordHash, role, currency, timezone, emailVerified, status, reportEmailOn | unique email |
| sessions | userId, refreshTokenHash, familyId, device, expiresAt, revokedAt | userId, TTL on expiresAt |
| incomes | userId, source, amount, date, recurring | userId + date |
| expenses | userId, categoryId, amount, date, note, paymentMode | userId + date |
| categories | userId (empty for default), name, icon | userId + name |
| emis | userId, name, amount, dueDay, startDate, endDate, active | userId + active |
| payments | userId, emiId, month, paidAt | unique emiId + month |
| budgets | userId, categoryId, month, limit | unique userId + categoryId + month |
| reports | userId, month, income, emiTotal, expenseTotal, savings, byCategory, emailedAt | unique userId + month |
| pushTokens | userId, token, platform | unique token |
| auditLogs | actorId, action, target, ip, at | at |

## 6. API (prefix `/api/v1`)
| Area | Endpoints |
|---|---|
| Auth | POST register, verify-email, login, refresh, logout, forgot-password, reset-password |
| Profile | GET, PATCH, DELETE /me; GET /me/export |
| Money | CRUD /incomes, /expenses, /emis, /budgets, /categories |
| EMI | POST /emis/:id/pay |
| Analysis | GET /analytics/summary, /analytics/trend, /analytics/categories |
| Reports | GET /reports, /reports/:month, /reports/:month/pdf |
| Admin | GET /admin/users; PATCH /admin/users/:id/status |

List endpoints support `page`, `limit`, `from`, `to` and `category`.

## 7. Authentication
- Hash passwords with **argon2id**. Require email verification.
- **Access token:** JWT, about 15 minutes.
- **Refresh token:** random, stored only as a hash, replaced on every use. If an old one is reused, revoke the whole family.
- **Web:** refresh token in an `HttpOnly`, `Secure`, `SameSite` cookie; access token in memory. Never localStorage.
- **Mobile:** tokens in Expo SecureStore; optional fingerprint or face unlock.
- Reset and verification links are single-use and expire.
- Later: Google sign-in and two-step verification. If you offer Google sign-in on iOS, check Apple's login rules too.

## 8. Middleware order
1. Request ID and logging (never log passwords or tokens)
2. `helmet` security headers
3. CORS allowlist (your web domain only)
4. Rate limit (stricter on login and password reset)
5. Body parser with a size limit, cookie parser
6. `requireAuth`: verify JWT, attach `req.user`
7. `requireRole('admin')` for admin routes
8. `validate(schema)`: Zod on body, params and query
9. Controller
10. Central error handler (no stack traces to users)

**Most important rule:** every query filters by the logged-in user.
```js
const expense = await Expense.findOne({ _id: req.params.id, userId: req.user.id });
if (!expense) return res.status(404).json({ message: 'Not found' });
```

## 9. Security checklist
- [ ] HTTPS everywhere
- [ ] Secrets in environment variables, never in Git or in the app bundle
- [ ] Block NoSQL injection: strict Zod types, Mongoose `sanitizeFilter`
- [ ] Never save `req.body` directly (a user could set `role: "admin"`)
- [ ] CSRF protection on cookie-based routes
- [ ] No `dangerouslySetInnerHTML` with user text
- [ ] Database user with least privilege and restricted network access
- [ ] Automatic backups, with a restore test
- [ ] Dependency scanning (`npm audit`, Dependabot)
- [ ] Test that user A cannot read or change user B's data
- [ ] Account deletion and data export
- [ ] Privacy policy; review India's DPDP Act duties

## 10. Salary analysis
- **Savings** = income - EMIs and bills - expenses
- **Savings rate** = savings / income
- **EMI ratio** = loan EMIs / income (warn above 40%)
- **Safe daily limit** = (income - EMIs - bills - savings goal - spent) / days left
- Category share, month-to-month change and budget alerts at 80% and 100%
- Handle zero income without dividing by zero

## 11. Reminders and monthly report
- A daily job sends EMI reminders 3 days and 1 day before the due date.
- On the 1st, in the user's timezone, build last month's report, save it and email it.
- The unique `userId + month` index prevents duplicate reports. Mark `emailedAt` after sending and retry failures.

## 12. User-friendly design
**Screens:** Onboarding, Login, Dashboard, Add Expense, History, EMIs, Budgets, Reports, Settings, Admin (web only).

- Add an expense in 3 taps: amount, category, save
- Dashboard shows balance, safe daily limit and next EMI first
- Clear charts, light and dark mode, Hindi and English
- Large touch targets, readable contrast, screen reader labels
- Helpful empty states and an undo after delete
- Savings streaks and goal progress to keep people coming back
- Offline entry on mobile (later), with a client-generated ID to avoid duplicates

## 13. Testing and deployment
- Jest or Vitest + Supertest for the API; Playwright for web; Maestro for mobile
- Separate development, staging and production environments
- GitHub Actions: lint, test, build, deploy
- Error monitoring with Sentry
- Store release needs developer accounts (Google Play and Apple), a privacy policy and in-app account deletion

## 14. Build order
| Phase | Deliverable |
|---|---|
| 1 | Project setup, database, authentication, middleware |
| 2 | Income, expense and EMI APIs with ownership tests |
| 3 | Web dashboard and charts |
| 4 | Monthly email report and reminders |
| 5 | Mobile app |
| 6 | Security review, admin panel, store release |

Later ideas: receipt scanning, bank statement CSV import, shared family budgets.
