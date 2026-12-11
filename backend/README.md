# PROFITNESS API

NestJS API for the React client. It uses PostgreSQL through Prisma, Redis for profile caching, and RabbitMQ for workout and chat events.

## Run with Docker

Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey), then put `GEMINI_API_KEY=your-key` in the project root `.env` file (next to `docker-compose.yml`). The key stays on the server and is never sent to the browser. The app uses Gemini 3.5 Flash Lite by default; set `GEMINI_MODEL` in `.env` to select another model available to your key. Google currently lists a free tier for Gemini API models; quotas and model availability can change.

From the project root, run `docker compose up --build`. The API listens on `http://localhost:3000/api`; PostgreSQL is exposed on port `5433`, Redis on `6379`, and RabbitMQ management is at `http://localhost:15672` (guest / guest). The API container applies Prisma migrations before starting. After changing `.env`, recreate the API container with `docker compose up -d --build api` so it receives the key.

Create an account with `POST /api/auth/register` using `{ "fullName": "Anna", "email": "anna@example.com", "password": "at-least-8-characters" }`. Then use the returned bearer access token for profile, workouts, progress, chat, and subscription endpoints. Exercise listing and `/api/health` are public.

Password recovery uses `POST /api/auth/forgot-password` with `{ "email": "..." }` and `POST /api/auth/reset-password` with `{ "token": "...", "password": "..." }`. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` in the API environment to deliver recovery emails. Reset tokens expire after one hour.

## Local HTTPS / VK OAuth

For local VK OAuth, keep the API on HTTP and expose it through an HTTPS tunnel such as ngrok (`ngrok http 3000`). Set `API_PUBLIC_URL` to the tunnel HTTPS URL plus `/api`, and register `${API_PUBLIC_URL}/auth/vk/callback` with VK. TLS certificate paths are optional; set them only when terminating TLS directly in the API. Keep private keys out of source control.

## Run the API locally

Start PostgreSQL, Redis and RabbitMQ, copy `.env.example` to `.env`, then run `npm install`, `npm run db:generate`, `npm run db:deploy`, and `npm run dev` from this directory. Set `DATABASE_URL`, `REDIS_URL`, `RABBITMQ_URL`, `JWT_SECRET`, `PORT` and `CLIENT_ORIGIN` for your environment. Use a unique, long `JWT_SECRET` outside local development.

Redis and RabbitMQ are optional when developing locally: the API logs connection errors and continues without cache or event publishing. PostgreSQL is required for account and workout endpoints. Set `GEMINI_API_KEY` in `backend/.env` to enable AI chat when running the API locally. Without the key, the chat endpoint returns a setup error instead of a placeholder response.
