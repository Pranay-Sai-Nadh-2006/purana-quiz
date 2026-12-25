"""Single-server quiz service. Run from this folder with python server.py."""
import hashlib, hmac, io, json, os, re, secrets, sqlite3, time, zipfile
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from http.cookies import SimpleCookie

root = Path(__file__).resolve().parent
os.chdir(root)
private = Path(os.getenv('QUIZ_DATA_DIR') or root.parent / '.purana-data').resolve()
if private.is_relative_to(root):
    raise RuntimeError('Choose a data directory outside the web root.')
private.mkdir(mode=0o700, exist_ok=True)
admin = os.getenv('QUIZ_ADMIN_KEY', '').strip()
if not admin:
    keyfile = private / 'admin-key.txt'
    if not keyfile.exists():
        keyfile.write_text(secrets.token_urlsafe(30))
    keyfile.chmod(0o600)
    admin = keyfile.read_text().strip()
import threading
lock=threading.Lock()
db=sqlite3.connect(private/"quiz.sqlite", check_same_thread=False)
db.executescript('''
CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY, salt BLOB, hash BLOB, avatar INTEGER);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, name TEXT, expires REAL);
CREATE TABLE IF NOT EXISTS results(name TEXT, stamp REAL, data TEXT);
CREATE TABLE IF NOT EXISTS edits(id TEXT PRIMARY KEY, data TEXT);
CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY, msg TEXT);
CREATE TABLE IF NOT EXISTS photos(topic INTEGER PRIMARY KEY, url TEXT);
''')
def rows(query,*args):
    return db.execute(query,args).fetchall()
def changes():
    return dict((k,json.loads(v)) for k,v in rows('select * from edits'))
def active():
    return {**original,**changes()}
original={q['id']:q for q in json.loads(Path('bank.json').read_text())}
rooms={}
attempts={}
def check(cond,msg='Invalid request'):
    if not cond: raise ValueError(msg)
def content(x):
    check(isinstance(x,str) and len(x.strip()) in range(1,451) and not re.search('[<>&]',x),'Use plain text without <, > or & (1–450 characters).')
    return x.strip()
def save(q):
    key=q.get('id') or secrets.token_hex(10)
    check(re.fullmatch('[a-z0-9-]{1,50}',key))
    old=active().get(key) or {}
    obj=dict(id=key,topic=int(q['topic']),level=int(q['level']),prompt=content(q['prompt']),options=[content(x) for x in q['options']],note=content(q['note']),source=content(q['source']),verified=bool(q.get('verified')))
    check(obj['topic'] in range(12) and obj['level'] in range(1,5) and len(set(obj['options']))==len(obj['options'])==4,'Check the topic, difficulty and four distinct answers.')
    if obj['topic']==old.get('topic') and 'unit' in old: obj['unit']=old['unit']
    base=original.get(key,{})
    if 'index' in base and all(obj[k]==base[k] for k in ('topic','prompt','options')):
        obj.update(index=base['index'],unit=base['unit'])
    db.execute('replace into edits values(?,?)',(key,json.dumps(obj)))
    db.execute('delete from reports where id=?',(key,))
def excel(data):
    import openpyxl
    f=io.BytesIO(data)
    with zipfile.ZipFile(f) as z:
        check(sum(x.file_size for x in z.infolist())<8000000,'Workbook too large')
        for x in z.namelist():
            check(b'<!DOCTYPE' not in z.read(x).upper())
    book=openpyxl.load_workbook(f,read_only=True,data_only=True,keep_links=False)
    count=0
    for line in book.active.iter_rows(min_row=2,max_col=9,max_row=502,values_only=True):
        if not any(line): continue
        count+=1
        check(count<=500 and all(v is not None for v in line),'Use 9 columns and at most 500 rows.')
        t,l,p,*rest=line
        save(dict(topic=int(t)-1,level=l,prompt=p,options=list(map(str,rest[:4])),note=rest[4],source=rest[5]))
    check(count,'No rows to import')
    return dict(count=count)
def api(handler,action,p):
    now=time.time()
    cookie=SimpleCookie(handler.headers.get('Cookie',''))
    token=cookie['pq'].value if 'pq' in cookie else ''
    found=rows('select name from sessions where token=? and expires>?',token,now)
    user=found[0][0] if found else ''
    if action in ('login','register'):
        name=p['name'].strip().lower()
        check(re.fullmatch('[a-z0-9_]{3,22}',name),'Use 3–22 letters, numbers or underscores.')
        check(8<=len(p['password'])<=128,'Use a password of 8–128 characters.')
        attempts[name]=[x for x in attempts.get(name,[]) if x>now-300]
        check(len(attempts[name])<10,'Try again in five minutes.')
        attempts[name].append(now)
        record=rows('select salt,hash from users where name=?',name)
        salt=record[0][0] if record else os.urandom(16)
        digest=hashlib.scrypt(p['password'].encode(),salt=salt,n=16384,r=8,p=1)
        if action=='register':
            check(not record,'Name already in use.')
            db.execute('insert into users values(?,?,?,?)',(name,salt,digest,0))
        else: check(record and hmac.compare_digest(record[0][1],digest),'Check your login.')
        attempts.pop(name)
        handler.session=secrets.token_urlsafe()
        db.execute('insert into sessions values(?,?,?)',(handler.session,name,now+2592000))
        user=name
        action='boot'
    if action=='logout':
        db.execute('delete from sessions where token=?',(token,))
        user=''
        action='boot'
    if action=='boot':
        return dict(temporary=private==Path('/tmp/purana-data'),user=user,edits=changes(),photos=dict(rows('select * from photos')),avatar=rows('select avatar from users where name=?',user)[0][0] if user else 0,history=[json.loads(r[0]) for r in rows('select data from results where name=? order by stamp desc limit 500',user)])
    if action=='avatar':
        check(user and p['avatar'] in range(6))
        db.execute('update users set avatar=? where name=?',(p['avatar'],user))
    elif action=='board':
        days=7 if p['days']==7 else 30
        return rows("select name,sum(json_extract(data,'$.score')),count(*) from results where stamp>? and json_extract(data,'$.mode')!='Practice' group by name order by 2 desc limit 25",now-days*86400)
    elif action=='report':
        check(active().get(p['id']))
        db.execute('replace into reports values(?,?)',(p['id'],content(p['msg'])))
    elif action in ['create','join','poll','play','result']:
        if action!='result':
            for old in list(rooms):
                if rooms[old]['created']<now-1800: del rooms[old]
            if action=='create':
                code=secrets.token_hex(3).upper()
                eligible=[k for k,v in active().items() if v and 'index' in v and v['level']<=2]
                check(len(eligible)>=5,'Multiplayer needs five translated easy or medium questions.')
                ids=secrets.SystemRandom().sample(eligible,5)
                rooms[code]=dict(ids=ids,created=now,start=0,players={})
            else: code=p['code'].upper()
            check(code in rooms,'Room closed or code not found.')
            room=rooms[code]
            players=room['players']
            if action in ['create','join']:
                check(len(players)<2,'This room is full.')
                seat=secrets.token_urlsafe()
                players[seat]=dict(name=user or 'Guest '+str(len(players)+1),score=0,index=0)
                if len(players)==2: room['start']=now+4
            else: seat=p['seat']
            check(seat in players)
            if action=='play':
                player=players[seat]
                i=player['index']
                check(i<5 and i==p['index'] and now>=room['start']>0)
                player['index']+=1
                player['score']+=int(p.get('pick')==active()[room['ids'][i]]['options'][0])
            return dict(code=code,seat=seat,wait=round(room['start']-now,1) if room['start'] else None,ids=room['ids'],players=list(players.values()))
        check(user,'Sign in first.')
        items=active()
        ids=p['ids']
        check(0<len(ids)<=len(items) and len(ids)==len(set(ids))==len(p['picks']))
        check(p['topic'] in range(13) and p['mode'] in ('Practice','Timed','Daily','Live','Challenge'))
        score=sum(items[k]['options'][0]==v for k,v in zip(ids,p['picks']))
        result=dict(topic=p['topic'],time=int(now*1000),score=score,total=len(ids),mode=p['mode'],miss=[k for k,v in zip(ids,p['picks']) if items[k]['options'][0]!=v])
        db.execute('insert into results values(?,?,?)',(user,now,json.dumps(result)))
    elif action=='admin':
        check(hmac.compare_digest(handler.headers.get('X-Admin',''),admin),'Invalid admin key.')
        op=p.get('op')
        if op=='import':return excel(p['data'])
        if op=='save':save(p['q'])
        if op=='delete':
            check(p['id'] in active())
            db.execute('replace into edits values(?,?)',(p['id'],'null'))
            db.execute('delete from reports where id=?',(p['id'],))
        if op=='photo':
            check(p['topic'] in range(12) and re.fullmatch('data:image/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+',p['url']))
            db.execute('replace into photos values(?,?)',(p['topic'],p['url']))
        return dict(reports=dict(rows('select * from reports')),users=rows('select count(*) from users')[0][0],activity=rows('select count(*),count(distinct name) from results where stamp>?',now-604800)[0])
    else: raise ValueError('Unknown action')
    return {}
class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        super().end_headers()
    timeout = 20
    def send_head(self):
        if self.path == '/healthz':
            with lock:
                db.execute('SELECT 1')
            self.send_response(200)
            self.send_header('Content-Length', '0')
            self.end_headers()
            return None
        if not re.fullmatch(r'/(template.xlsx|index.html|style.css|app.js|questions.js|library.js|plus.js|manifest.webmanifest|sw.js|assets/[a-zA-Z0-9_.-]+)?',self.path.split('?')[0]):
            self.send_error(404)
            return
        return super().send_head()
    def do_POST(self):
        try:
            check(self.headers.get('X-Quiz')=='1')
            size=int(self.headers['Content-Length'])
            check(0<size<2400000,'Use a file under 2 MB.')
            body=self.rfile.read(size)
            data=dict(op='import',data=body) if self.headers.get('Content-Type')=='application/octet-stream' else json.loads(body)
            with lock,db: result=api(self,self.path.split('/')[-1],data)
        except Exception as exc:
            result=dict(error=str(exc) if type(exc)==ValueError else 'Check the details and try again.')
        self.send_response(200)
        if hasattr(self,'session'): self.send_header('Set-Cookie','pq='+self.session+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000'+('; Secure' if self.headers.get('X-Forwarded-Proto')=='https' else ''))
        self.send_header('Content-Type','application/json')
        self.end_headers()
        self.wfile.write(json.dumps(result).encode())
if __name__=='__main__':
    ThreadingHTTPServer(('0.0.0.0',int(os.getenv('PORT','3000'))),Handler).serve_forever()
