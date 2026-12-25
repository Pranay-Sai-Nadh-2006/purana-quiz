"""One database connection per service, serialized by the server request lock."""
import sqlite3
from contextlib import contextmanager

SCHEMA = (
    "CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY, salt BYTEA, hash BYTEA, avatar INTEGER)",
    "CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, name TEXT, expires DOUBLE PRECISION)",
    "CREATE TABLE IF NOT EXISTS results(name TEXT, stamp DOUBLE PRECISION, data TEXT)",
    "CREATE TABLE IF NOT EXISTS edits(id TEXT PRIMARY KEY, data TEXT)",
    "CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY, msg TEXT)",
    "CREATE TABLE IF NOT EXISTS photos(topic INTEGER PRIMARY KEY, url TEXT)",
    "CREATE INDEX IF NOT EXISTS results_player_time ON results(name, stamp DESC)",
    "CREATE INDEX IF NOT EXISTS results_time ON results(stamp)",
)

class Storage:
    def __init__(self, url, local_file):
        self.url = url
        self.connection = None
        if url is None:
            self.connection = sqlite3.connect(local_file, check_same_thread=False)
        elif not url.startswith(('postgres://', 'postgresql://')):
            raise ValueError("DATABASE_URL must be a PostgreSQL connection URL")
        with self.transaction():
            for statement in SCHEMA:
                self.execute(statement)

    def execute(self, sql, args=()):
        # Bind values through the driver. All SQL here uses ? as parameter markers.
        if self.url:
            sql = sql.replace('?', '%s')
        return self.connection.execute(sql, args)

    @contextmanager
    def transaction(self):
        if self.url and (self.connection is None or self.connection.closed):
            import psycopg
            self.connection = psycopg.connect(self.url, autocommit=True, connect_timeout=8)
        with self.connection.transaction() if self.url else self.connection:
            yield

    def rankings(self, since):
        if self.url:
            score, mode = "(data::jsonb->>'score')::integer", "data::jsonb->>'mode'"
        else:
            score, mode = "json_extract(data,'$.score')", "json_extract(data,'$.mode')"
        return self.execute(f"""SELECT name, SUM({score}), COUNT(*) FROM results
            WHERE stamp > ? AND {mode} != 'Practice'
            GROUP BY name ORDER BY 2 DESC, name LIMIT 25""", (since,)).fetchall()

    def close(self):
        self.connection.close()
