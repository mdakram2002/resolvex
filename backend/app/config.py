from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "ResolveX | Banking Automation"
    environment: str = "development"
    database_url: str = "sqlite:///./resolvex.db"
    jwt_secret: str = "local-development-secret-change-before-deployment"
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 60
    cors_origins: str = "http://localhost:5173,https://resolvex-banking.vercel.app"
    bootstrap_admin_email: str = ""
    bootstrap_admin_password: str = ""
    ibm_assistant_url: str = ""
    ibm_assistant_id: str = ""
    ibm_assistant_api_key: str = ""
    ibm_assistant_version: str = "2021-11-27"
    ibm_orchestrate_workflow_url: str = ""
    ibm_orchestrate_api_key: str = ""
    ibm_orchestrate_auth_scheme: str = "Bearer"
    ibm_request_timeout_seconds: float = 10.0

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
