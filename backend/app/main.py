from contextlib import asynccontextmanager
from typing import Any

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import get_settings
from app.security import exchange_for_mcp, verify_raw_token, verify_token

settings = get_settings()
database_url = settings.database_url.replace("postgresql://", "postgresql+asyncpg://", 1)
database_url = database_url.split("?schema=", 1)[0]
engine = create_async_engine(database_url, pool_pre_ping=True)
Session = async_sessionmaker(engine, expire_on_commit=False)
mcp = None


async def db_session():
    async with Session() as session:
        yield session


@asynccontextmanager
async def lifespan(_: FastAPI):
    if mcp is None:
        yield
    else:
        async with mcp.session_manager.run():
            yield
    await engine.dispose()


app = FastAPI(title="PRO FITNESS API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=[settings.client_origin], allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])


@app.get("/api/health")
async def health():
    return {"status": "ok", "services": {"api": "ok"}}


@app.post("/api/auth/logout")
async def logout(_: dict[str, Any] = Depends(verify_token)):
    # Access tokens are bearer credentials; the OIDC client performs the Keycloak logout.
    return {"success": True}


class ProfileUpdate(BaseModel):
    fullName: str | None = None
    gender: str | None = None
    height: float | None = None
    weight: float | None = None
    age: int | None = None
    level: str | None = None
    trainingDay: int | None = None
    searchVisible: bool | None = None


async def current_user(claims: dict[str, Any], db: AsyncSession) -> dict[str, Any]:
    subject = claims["sub"]
    result = await db.execute(text('SELECT * FROM "User" WHERE id = :id'), {"id": subject})
    user = result.mappings().first()
    if user:
        return dict(user)
    # Keycloak owns credentials. New application profiles are keyed by the immutable OIDC subject.
    email = claims.get("email")
    name = claims.get("name") or claims.get("preferred_username") or "PRO FITNESS user"
    if email:
        result = await db.execute(text('SELECT * FROM "User" WHERE email = :email'), {"email": email})
        user = result.mappings().first()
        if user:
            return dict(user)
    await db.execute(text('''INSERT INTO "User" (id, "fullName", email, password)
        VALUES (:id, :name, :email, :password) ON CONFLICT (id) DO NOTHING'''),
        {"id": subject, "name": name, "email": email, "password": "!keycloak-managed"})
    await db.commit()
    result = await db.execute(text('SELECT * FROM "User" WHERE id = :id'), {"id": subject})
    return dict(result.mappings().one())


@app.get("/api/profile")
async def get_profile(claims: dict[str, Any] = Depends(verify_token), db: AsyncSession = Depends(db_session)):
    user = await current_user(claims, db)
    user.pop("password", None)
    return user


@app.patch("/api/profile")
async def update_profile(body: ProfileUpdate, claims: dict[str, Any] = Depends(verify_token),
                         db: AsyncSession = Depends(db_session)):
    await current_user(claims, db)
    values = body.model_dump(exclude_none=True)
    allowed = {"fullName", "gender", "height", "weight", "age", "level", "trainingDay", "searchVisible"}
    values = {key: value for key, value in values.items() if key in allowed}
    if values:
        assignments = ", ".join(f'"{key}" = :{key}' for key in values)
        await db.execute(text(f'UPDATE "User" SET {assignments} WHERE id = :id'), {**values, "id": user["id"]})
        await db.commit()
    return await get_profile(claims, db)


@app.get("/api/training-day")
async def training_day(claims: dict[str, Any] = Depends(verify_token), db: AsyncSession = Depends(db_session)):
    user = await current_user(claims, db)
    return {"trainingDay": user["trainingDay"]}


@app.get("/api/trainings/custom")
async def custom_trainings(claims: dict[str, Any] = Depends(verify_token), db: AsyncSession = Depends(db_session)):
    user = await current_user(claims, db)
    rows = await db.execute(text('''SELECT id, title, content, duration, "createdAt" FROM "Workout"
      WHERE "userId" = :uid AND "completedAt" IS NULL AND "exerciseId" IS NULL ORDER BY "createdAt" DESC'''),
      {"uid": user["id"]})
    return [dict(row) for row in rows.mappings()]


class TrainingBody(BaseModel):
    title: str
    content: str = ""


@app.post("/api/trainings/custom")
async def save_training(body: TrainingBody, claims: dict[str, Any] = Depends(verify_token),
                        db: AsyncSession = Depends(db_session)):
    user = await current_user(claims, db)
    import uuid
    key = str(uuid.uuid4())
    await db.execute(text('''INSERT INTO "Workout" (id, "userId", title, content)
    VALUES (:id, :uid, :title, :content)'''), {"id": key, "uid": user["id"], **body.model_dump()})
    await db.commit()
    return {"id": key, **body.model_dump()}


@app.get("/api/progress")
async def progress(claims: dict[str, Any] = Depends(verify_token), db: AsyncSession = Depends(db_session)):
    user = await current_user(claims, db)
    rows = await db.execute(text('''SELECT id, title, duration, "completedAt", "createdAt" FROM "Workout"
      WHERE "userId" = :uid AND "completedAt" IS NOT NULL ORDER BY "completedAt" DESC'''), {"uid": user["id"]})
    weights = await db.execute(text('''SELECT weight, "recordedAt" FROM "WeightEntry"
      WHERE "userId" = :uid ORDER BY "recordedAt"'''), {"uid": user["id"]})
    return {"workouts": [dict(r) for r in rows.mappings()], "weightEntries": [dict(r) for r in weights.mappings()]}


@app.post("/api/mcp/token")
async def mcp_token(claims: dict[str, Any] = Depends(verify_token),
                    credentials: HTTPAuthorizationCredentials = Depends(HTTPBearer())):
    token = await exchange_for_mcp(credentials.credentials)
    return {"access_token": token, "token_type": "Bearer"}


class ChatBody(BaseModel):
    content: str
    mode: str | None = None


@app.get("/api/chat/messages")
async def chat_messages(claims: dict[str, Any] = Depends(verify_token), db: AsyncSession = Depends(db_session)):
    user = await current_user(claims, db)
    rows = await db.execute(text('''SELECT id, role, content, "createdAt" FROM "ChatMessage"
      WHERE "userId" = :uid ORDER BY "createdAt"'''), {"uid": user["id"]})
    return [dict(row) for row in rows.mappings()]


@app.get("/api/chat/suggestions")
async def chat_suggestions(_: dict[str, Any] = Depends(verify_token)):
    return []


@app.post("/api/chat/messages")
async def send_chat(body: ChatBody, claims: dict[str, Any] = Depends(verify_token),
                    db: AsyncSession = Depends(db_session)):
    await current_user(claims, db)
    raise HTTPException(503, "AI chat provider migration is not configured")


@app.get("/api/exercises")
async def exercises(muscleGroup: str | None = None, db: AsyncSession = Depends(db_session)):
    query = 'SELECT id, name, "muscleGroup", duration, calories, image FROM "Exercise"'
    params: dict[str, Any] = {}
    if muscleGroup:
        query += ' WHERE "muscleGroup" = :group'
        params["group"] = muscleGroup
    rows = await db.execute(text(query), params)
    return [dict(row) for row in rows.mappings()]


@app.get("/api/feed/posts")
async def feed(guestId: str = "guest-browser", db: AsyncSession = Depends(db_session)):
    rows = await db.execute(text('''SELECT p.id, p.content, p."mediaUrl", p."mediaType", p."createdAt",
      u.id AS "userId", u."fullName", u."avatarUrl" FROM "FeedPost" p JOIN "User" u ON u.id = p."userId"
      ORDER BY p."createdAt" DESC LIMIT 100'''))
    return [dict(row) for row in rows.mappings()]


# The MCP transport is mounted independently and checks the bearer token itself;
# FastAPI dependencies do not run for mounted ASGI applications.
try:
    from mcp.server.fastmcp import FastMCP
    from starlette.responses import JSONResponse

    mcp = FastMCP("pro-fitness", streamable_http_path="/")

    @mcp.tool()
    async def search_exercises(query: str, muscle_group: str | None = None) -> list[dict[str, Any]]:
        """Search the read-only exercise catalogue."""
        async with Session() as db:
            statement = 'SELECT id, name, "muscleGroup", duration, calories, image FROM "Exercise" WHERE name ILIKE :q'
            params: dict[str, Any] = {"q": f"%{query}%"}
            if muscle_group:
                statement += ' AND "muscleGroup" = :group'
                params["group"] = muscle_group
            result = await db.execute(text(statement + ' ORDER BY name LIMIT 30'), params)
            return [dict(row) for row in result.mappings()]

    class ProtectedMCP:
        def __init__(self, inner):
            self.inner = inner

        async def __call__(self, scope, receive, send):
            if scope["type"] == "http":
                headers = dict(scope.get("headers", []))
                raw = headers.get(b"authorization", b"").decode("latin1")
                token = raw[7:].strip() if raw.lower().startswith("bearer ") else ""
                try:
                    if not token:
                        raise ValueError("missing token")
                    claims = await verify_raw_token(token, settings.keycloak_mcp_audience)
                    required = set(settings.keycloak_mcp_scope.split())
                    granted = set(str(claims.get("scope", "")).split())
                    if required and not required.issubset(granted):
                        raise ValueError("insufficient scope")
                except Exception:
                    response = JSONResponse({"error": "unauthorized"}, status_code=401,
                                            headers={"WWW-Authenticate": 'Bearer resource_metadata="/.well-known/oauth-protected-resource/mcp"'})
                    await response(scope, receive, send)
                    return
            await self.inner(scope, receive, send)

    app.mount("/mcp", ProtectedMCP(mcp.streamable_http_app()))
except ImportError:
    # requirements.txt pins the MCP SDK; this keeps API import errors explicit in dev installs.
    pass
