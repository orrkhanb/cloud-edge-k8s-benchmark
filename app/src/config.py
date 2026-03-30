from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Geographic identity — set differently per deployment
    region: str = "local"                    # e.g. "eu-frankfurt", "us-east-virginia"
    zone: str = "unknown"
    deployment_tier: str = "cloud"           # "cloud" | "edge"
    location_label: str = "Local"            # Human-readable, shown in frontend
    latitude: float = 0.0
    longitude: float = 0.0
    node_name: str = "unknown"

    # Service
    enable_swagger: bool = True
    log_level: str = "INFO"
    host: str = "0.0.0.0"
    port: int = 8080

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
