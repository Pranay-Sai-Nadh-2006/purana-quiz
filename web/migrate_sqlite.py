"""Import one offline quiz.sqlite snapshot into an empty PostgreSQL database."""
import os
import sqlite3
import sys
from pathlib import Path
from contextlib import closing
from storage import Storage

TABLES = ('users', 'results', 'edits', 'reports', 'photos')

def migrate(source, url):
    if not url:
        raise ValueError('Set DATABASE_URL to the empty PostgreSQL destination.')
    with closing(sqlite3.connect(Path(source).resolve().as_uri()+'?mode=ro', uri=True)) as old:
        old.execute('BEGIN')
        with closing(Storage(url, None)) as new, new.transaction():
            new.execute('LOCK TABLE users, results, edits, reports, photos, sessions IN EXCLUSIVE MODE')
            for table in (*TABLES, 'sessions'):
                if new.execute(f'SELECT 1 FROM {table} LIMIT 1').fetchone():
                    raise ValueError('Destination is not empty. No rows imported.')
            counts = {}
            for table in TABLES:
                for record in old.execute(f'SELECT * FROM {table}'):
                    markers = ','.join('?' for _ in record)
                    new.execute(f'INSERT INTO {table} VALUES ({markers})',record)
                counts[table] = new.execute(f'SELECT COUNT(*) FROM {table}').fetchone()[0]
                if counts[table] != old.execute(f'SELECT COUNT(*) FROM {table}').fetchone()[0]:
                    raise RuntimeError('Row count mismatch. Rolling back.')
    return counts

if __name__=='__main__':
    if len(sys.argv)!=2:
        sys.exit('Usage: python migrate_sqlite.py /path/to/quiz.sqlite')
    print(migrate(sys.argv[1],os.environ.get('DATABASE_URL')))
