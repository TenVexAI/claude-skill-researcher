from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    anthropic_api_key: str = ""
    database_url: str = "sqlite+aiosqlite:///skill_researcher.db"
    skill_store_path: str = "./skill_store"
    adapt_interval: int = 5  # ADAPT every K iterations
    plateau_threshold: int = 10  # stop after N iterations without improvement

    model_config = {"env_prefix": "SKILL_RESEARCHER_"}


settings = Settings()
