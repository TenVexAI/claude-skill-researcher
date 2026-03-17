from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    anthropic_api_key: str = ""
    database_url: str = "sqlite+aiosqlite:///skill_researcher.db"
    skill_store_path: str = "./skill_store"
    skills_dir: str = "./skills"  # directory containing skill folders
    adapt_interval: int = 5  # ADAPT every K iterations
    plateau_threshold: int = 10  # stop after N iterations without improvement

    # Default models for each task (overridable per experiment)
    model_mutation: str = "claude-sonnet-4-6"
    model_judge: str = "claude-sonnet-4-6"
    model_research: str = "claude-sonnet-4-6"

    model_config = {"env_prefix": "SKILL_RESEARCHER_"}


settings = Settings()
