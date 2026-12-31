# PRO FITNESS API (FastAPI)

The API runtime is Python/FastAPI with asyncio, PostgreSQL via SQLAlchemy's async driver, Keycloak-issued JWTs, and a separately protected Streamable HTTP MCP endpoint at `/mcp`. The existing Prisma schema remains the source of the PostgreSQL table layout; Python uses the same quoted table and column names.

## Configure Keycloak

Set `KEYCLOAK_ISSUER` to the realm issuer URL (the value of the token `iss` claim), and configure `KEYCLOAK_AUDIENCE` as an audience mapper on access tokens issued to the API. Register the frontend as a public OIDC client with Authorization Code + PKCE. Registration, password reset, social identity providers, and browser login now belong in Keycloak; legacy `/api/auth/login`, `/register`, and provider callback flows are not provided by this API.

For token exchange, configure a confidential API client and enable Keycloak's token-exchange permissions for the requested MCP audience. The exchanged token must include `KEYCLOAK_MCP_AUDIENCE` in `aud`. The client secret is server-only. The API offers `POST /api/mcp/token` for exchanging a verified API access token and serves MCP at `/mcp`.

## Run

Copy `backend/.env.example` to `backend/.env`, set Keycloak and database values, then run `docker compose up --build`. The API listens on port 3000. For local Python development:

```sh
python -m venv .venv
pip install -r requirements.txt
uvicorn app.main:app --reload --port 3000
```

Do not put Keycloak client secrets or database credentials in frontend environment variables.

## Migration status

The Python runtime currently covers health, Keycloak JWT verification, profile read/update, training day, custom training creation/listing, progress reads, chat history reads, exercise catalogue reads, and the read-only `search_exercises` MCP tool. Chat generation, file/media handling, feed mutations, exercise-provider integrations, subscriptions, and the remaining legacy endpoints still need their business logic ported before this can be considered a complete drop-in replacement. Existing users can be matched by the Keycloak `email` claim; without a matching email a profile is provisioned with the immutable Keycloak subject as its ID. Existing credentials are not imported; users must authenticate through Keycloak.
