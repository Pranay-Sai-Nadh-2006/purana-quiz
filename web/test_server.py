import sqlite3,json,http.client,threading,time,sys,openpyxl,io
sys.path.insert(0,'.')
import tempfile, os
temp=tempfile.TemporaryDirectory()
os.environ['QUIZ_DATA_DIR']=temp.name
# Never use the live deployment's database or admin key for tests.
os.environ.pop('DATABASE_URL', None)
os.environ.pop('QUIZ_ADMIN_KEY', None)
if os.getenv('TEST_DATABASE_URL'):
    os.environ['DATABASE_URL']=os.environ['TEST_DATABASE_URL']
import server as s
test=s.ThreadingHTTPServer(('127.0.0.1',0),s.Handler)
threading.Thread(target=test.serve_forever,daemon=True).start()
def call(action,p={},cookie='',key=''):
    conn=http.client.HTTPConnection('127.0.0.1',test.server_port)
    binary=isinstance(p,bytes)
    conn.request('POST','/api/'+action,p if binary else json.dumps(p),{'X-Quiz':'1','X-Admin':key,'Cookie':cookie,'Content-Type':'application/octet-stream' if binary else 'application/json'})
    res=conn.getresponse()
    obj=json.loads(res.read())
    if res.getheader('Set-Cookie'):obj['session']=res.getheader('Set-Cookie').split(';')[0]
    conn.close()
    assert 'error' not in obj if isinstance(obj,dict) else True,obj
    return obj
creds=dict(name='tester',password='example-only')
sess=call('register',creds)['session']
assert call('boot',cookie=sess)['user']=='tester'
call('logout',cookie=sess)
assert not call('boot',cookie=sess)['user']
sess=call('login',creds)['session']
r1=call('create',cookie=sess)
r2=call('join',{'code':r1['code']})
assert r1['ids']==r2['ids']
time.sleep(4.2)
def active_records():
    with s.db.transaction():
        return s.active()
picks=[active_records()[k]['options'][0] for k in r1['ids']]
for i,pick in enumerate(picks):
    for r in [r1,r2]:
        result=call('play',dict(code=r['code'],seat=r['seat'],index=i,pick=pick if r is r1 else None))
assert [x['score'] for x in result['players']]==[5,0]
call('result',dict(ids=r1['ids'],topic=12,mode='Live',picks=picks),sess)
# Simulate a restart using the same database and a fresh connection.
s.db.close()
s.db=s.Storage(os.getenv('DATABASE_URL'),s.private/'quiz.sqlite')
assert call('boot',cookie=sess)['history'][0]['score']==5
call('result',dict(ids=r1['ids'],topic=12,mode='Practice',picks=picks),sess)
assert call('board',{'days':7})==[['tester',5,1]]
def admin(**p):return call('admin',p,key=s.admin)
translated=s.original['l1-0-0'].copy()
translated.update(verified=True,level=2)
admin(op='save',q=translated)
assert active_records()[translated['id']]['index']==0
translated['prompt']='Who played dice for Duryodhana?'
admin(op='save',q=translated)
assert 'index' not in active_records()[translated['id']]
q=s.original['o0-0'].copy()
call('report',dict(id=q['id'],msg='sample'))
assert admin()['reports']
q['verified']=True
admin(op='save',q=q)
assert not admin()['reports']
assert active_records()[q['id']]['verified']
if s.db.url and s.db.private_schema:
    with s.db.transaction(): assert s.rows("select current_schema()")[0][0]=="purana_quiz"
admin(op='delete',id=q['id'])
assert not active_records()[q['id']]
wb=openpyxl.load_workbook('template.xlsx')
wb.active.append([1,1,q['prompt'],*q['options'],q['note'],q['source']])
raw=io.BytesIO()
wb.save(raw)
assert call('admin',raw.getvalue(),key=s.admin)['count']==1
print('Account, ranking, two-client race, report, review, delete and Excel import OK')
test.shutdown()
s.db.close()
temp.cleanup()
