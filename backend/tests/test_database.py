import pytest

from app.database import normalize_database_url


@pytest.mark.parametrize(
    ("url", "expected"),
    [
        ("postgres://user:pass@host/db?sslmode=require", "postgresql+psycopg://user:pass@host/db?sslmode=require"),
        ("postgresql://user:pass@host/db?sslmode=require", "postgresql+psycopg://user:pass@host/db?sslmode=require"),
        ("postgresql+psycopg://user:pass@host/db", "postgresql+psycopg://user:pass@host/db"),
        ("sqlite:///./resolvex.db", "sqlite:///./resolvex.db"),
    ],
)
def test_normalize_database_url_uses_installed_postgresql_driver(url, expected):
    assert normalize_database_url(url) == expected
