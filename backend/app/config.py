from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    port: int = 3000
    database_url: str = "postgresql+asyncpg://profitness:profitness@localhost:5433/profitness"
    client_origin: str = "http://localhost:5173"
    keycloak_issuer: str = ""
    keycloak_audience: str = ""
    keycloak_client_id: str = ""
    keycloak_client_secret: str = ""
    keycloak_token_url: str = ""
    keycloak_mcp_audience: str = ""
    keycloak_mcp_scope: str = ""
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"


@lru_cache
def get_settings() -> Settings:
    return Settings()
