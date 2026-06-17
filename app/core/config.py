from functools import lru_cache
import os

try:
    from pydantic_settings import BaseSettings, SettingsConfigDict
except ModuleNotFoundError:
    BaseSettings = object
    SettingsConfigDict = None


class Settings(BaseSettings):
    app_name: str = "Data Map Platform"
    database_url: str = "mysql+pymysql://data_map:data_map@127.0.0.1:3306/data_map"
    mysql_admin_url: str = ""
    worker_id: str = "local-worker"
    worker_poll_interval_seconds: float = 2.0
    connection_secret_key: str = "change-me-in-production"
    log_dir: str = "logs"
    log_level: str = "INFO"
    log_rotation: str = "100 MB"
    log_retention: str = "14 days"

    if SettingsConfigDict is not None:
        model_config = SettingsConfigDict(env_prefix="DATA_MAP_", env_file=".env")

    def __init__(self, **values):
        if BaseSettings is not object:
            super().__init__(**values)
            return
        for name, default in {
            "app_name": self.app_name,
            "database_url": self.database_url,
            "mysql_admin_url": self.mysql_admin_url,
            "worker_id": self.worker_id,
            "worker_poll_interval_seconds": self.worker_poll_interval_seconds,
            "connection_secret_key": self.connection_secret_key,
            "log_dir": self.log_dir,
            "log_level": self.log_level,
            "log_rotation": self.log_rotation,
            "log_retention": self.log_retention,
        }.items():
            env_name = "DATA_MAP_" + name.upper()
            value = values.get(name, os.environ.get(env_name, default))
            if name == "worker_poll_interval_seconds":
                value = float(value)
            setattr(self, name, value)


@lru_cache
def get_settings() -> Settings:
    return Settings()
