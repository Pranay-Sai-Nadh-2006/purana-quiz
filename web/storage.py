"""One database connection per service, serialized by the server request lock."""
import sqlite3
import os
from urllib.parse import urlsplit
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
        host = (urlsplit(url).hostname or '').lower() if url else ''
        self.supabase = host.endswith(('.supabase.co', '.supabase.com'))
        self.private_schema = self.supabase or os.getenv('QUIZ_PRIVATE_SCHEMA') == '1'
        with self.transaction():
            if url and self.private_schema:
                # A restricted runtime role uses tables provisioned by the owner.
                if self.execute("SELECT current_schema()").fetchone()[0] == 'purana_quiz':
                    if not self.execute("SELECT has_schema_privilege(current_user, 'purana_quiz', 'CREATE')").fetchone()[0]:
                        for table in ('users', 'sessions', 'results', 'edits', 'reports', 'photos'):
                            self.execute(f'SELECT 1 FROM {table} LIMIT 0')
                        return
                else:
                    self.execute('CREATE SCHEMA IF NOT EXISTS purana_quiz')
                self.execute('REVOKE ALL ON SCHEMA purana_quiz FROM PUBLIC')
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
            options = {}
            if self.supabase:
                from psycopg.conninfo import conninfo_to_dict
                mode = conninfo_to_dict(self.url).get('sslmode')
                options['sslmode'] = mode if mode in ('verify-ca', 'verify-full') else 'require'
            self.connection = psycopg.connect(self.url, autocommit=True, connect_timeout=8,
                                              prepare_threshold=None, **options)
        with self.connection.transaction() if self.url else self.connection:
            if self.url and self.private_schema:
                self.execute('SET LOCAL search_path TO purana_quiz')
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
