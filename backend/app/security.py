import asyncio
from typing import Any

import httpx
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import get_settings

bearer = HTTPBearer(auto_error=False)


async def verify_token(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> dict[str, Any]:
    if not credentials:
        raise HTTPException(401, "Missing bearer token", headers={"WWW-Authenticate": "Bearer"})
    return await verify_raw_token(credentials.credentials)


async def verify_raw_token(token: str, audience: str | None = None) -> dict[str, Any]:
    settings = get_settings()
    if not settings.keycloak_issuer or not settings.keycloak_audience:
        raise HTTPException(503, "Keycloak is not configured")
    try:
        jwks = jwt.PyJWKClient(f"{settings.keycloak_issuer.rstrip('/')}/protocol/openid-connect/certs")
        signing_key = await asyncio.to_thread(jwks.get_signing_key_from_jwt, token)
        claims = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            issuer=settings.keycloak_issuer.rstrip("/"),
            options={"verify_aud": False},
        )
        audiences = claims.get("aud", [])
        if isinstance(audiences, str):
            audiences = [audiences]
        expected_audience = audience or settings.keycloak_audience
        if expected_audience not in audiences and claims.get("azp") != expected_audience:
            raise jwt.InvalidAudienceError("Token is not intended for this API")
        if not claims.get("sub"):
            raise jwt.InvalidTokenError("Missing subject")
        return claims
    except (jwt.PyJWTError, httpx.HTTPError, ValueError) as exc:
        raise HTTPException(401, "Invalid or expired access token", headers={"WWW-Authenticate": "Bearer"}) from exc


async def exchange_for_mcp(subject_token: str) -> str:
    settings = get_settings()
    if not all((settings.keycloak_token_url, settings.keycloak_client_id, settings.keycloak_client_secret,
                settings.keycloak_mcp_audience)):
        raise HTTPException(503, "Keycloak MCP token exchange is not configured")
    data = {
        "grant_type": "urn:ietf:params:oauth:grant-type:token-exchange",
        "client_id": settings.keycloak_client_id,
        "client_secret": settings.keycloak_client_secret,
        "subject_token": subject_token,
        "subject_token_type": "urn:ietf:params:oauth:token-type:access_token",
        "requested_token_type": "urn:ietf:params:oauth:token-type:access_token",
        "audience": settings.keycloak_mcp_audience,
    }
    if settings.keycloak_mcp_scope:
        data["scope"] = settings.keycloak_mcp_scope
    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.post(settings.keycloak_token_url, data=data)
    if response.is_error:
        raise HTTPException(502, "Keycloak token exchange failed")
    return response.json()["access_token"]
