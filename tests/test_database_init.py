from app.init_database import database_name_from_url, server_url_from_database_url


def test_builds_mysql_server_url_from_configured_database_url():
    configured_url = "mysql+pymysql://data_map:secret@127.0.0.1:3306/data_map?charset=utf8mb4"

    assert server_url_from_database_url(configured_url) == "mysql+pymysql://data_map:secret@127.0.0.1:3306"
    assert database_name_from_url(configured_url) == "data_map"


def test_keeps_sqlite_url_for_schema_initialization():
    configured_url = "sqlite:////tmp/data_map.db"

    assert server_url_from_database_url(configured_url) == configured_url
    assert database_name_from_url(configured_url) is None
