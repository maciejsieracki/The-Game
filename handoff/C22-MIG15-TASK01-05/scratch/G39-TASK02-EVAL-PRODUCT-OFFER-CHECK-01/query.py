import sqlite3
c=sqlite3.connect('scratch/C22-MIGRATION-20261227.sqlite')
for seq in (8386,8387):
 print('\nSEQ',seq)
 for r in c.execute('select seq,k,kind,detail,path,bytes,sha256,utc,received,thread from event where seq=?',(seq,)): print(r)
