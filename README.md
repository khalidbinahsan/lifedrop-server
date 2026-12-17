# Lifedrop: Blood Donation Platform (Server)

REST API for Lifedrop, built with Express and MongoDB in a modular structure. Users and sessions are created by Better Auth in the Next.js client, which shares the same database. This API verifies the JWTs it issues.

**Live API:** _add your deployed URL here_
**Client repository:** _add the client repo URL here_

## Key features

- JWT verification through Better Auth's JWKS endpoint (`jose`). The user's role and status are loaded fresh from the database on every request.
- Role-based access: `donor`, `volunteer`, `admin`. Blocked users cannot create requests or donate.
- Donation requests: CRUD, status rules (only the requester can mark an in-progress request done or canceled; staff can set any status), and pagination with status filters.
- Admin user management: block or unblock users, change roles.
- Public donor search and the public list of pending requests.
- Stripe PaymentIntents. Each payment is confirmed with Stripe before the fund is saved.
- Dashboard statistics with daily, weekly and monthly request counts.
- AI chatbot (`POST /api/chat`) using Groq, with a built-in offline knowledge base as a fallback.

## Structure

```
src/
  config/        env + MongoDB connection
  middlewares/   verifyToken, allowRoles, requireActive, errors
  modules/       users, donations, fundings, stats, chat, contact (routes + controllers)
  app.js         Express app
  index.js       local server / Vercel handler
```

## Main endpoints (prefix `/api`)

| Method | Path | Access |
| --- | --- | --- |
| GET | `/donation-requests/public` | Public |
| GET | `/donors/search` | Public |
| GET | `/stats/public` | Public |
| POST | `/chat`, `/contact` | Public |
| GET, PATCH | `/users/me` | Logged in |
| GET | `/donation-requests/mine` | Logged in |
| POST | `/donation-requests` | Active users |
| GET, PUT, DELETE | `/donation-requests/:id` | Owner or admin (GET: logged in) |
| PATCH | `/donation-requests/:id/status` | Owner, volunteer, admin |
| PATCH | `/donation-requests/:id/donate` | Active users |
| GET | `/donation-requests` | Admin, volunteer |
| GET | `/stats/dashboard` | Admin, volunteer |
| GET | `/users`; PATCH `/users/:id/status`, `/users/:id/role` | Admin |
| POST | `/payments/create-intent`; GET/POST `/fundings` | Logged in |

## npm packages

`express`, `cors`, `dotenv`, `mongodb`, `jose`, `stripe`, `groq-sdk`

## Run locally

```bash
cp .env.example .env   # then fill in the values
npm install
npm run dev
```

`CLIENT_URL` must point to the client, because the API reads the signing keys from `CLIENT_URL/api/auth/jwks`. `GROQ_API_KEY` is optional (free at console.groq.com). `GROQ_MODEL` defaults to `openai/gpt-oss-120b`.
