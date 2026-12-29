import sqlite3

db = sqlite3.connect("file:scratch/C22-MIGRATION-20261227.sqlite?mode=ro", uri=True)
tables = db.execute("select name from sqlite_master where type='table'").fetchall()
print("tables", tables)
for (table,) in tables:
    cols = [row[1] for row in db.execute(f"pragma table_info('{table}')")]
    if any("seq" in name.lower() for name in cols):
        print("sequence table", table, cols)
        rows = db.execute(f"select * from '{table}' where seq between 9021 and 9031").fetchall()
        for row in rows:
            print(row)
