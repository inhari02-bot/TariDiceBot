import {DatabaseSync} from 'node:sqlite';
import {createCipheriv, createDecipheriv, randomBytes, randomUUID, createHash} from 'node:crypto';
import {chmodSync} from 'node:fs';

const services = new Set(['tarot','compatibility','natal','forecast2027']);
const digest = token => createHash('sha256').update(token).digest('hex');
const SESSION_SECONDS=30*24*60*60;
const sessionCookie=token=>'__Host-tr_session='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+SESSION_SECONDS;
const validToken=token=>typeof token==='string'&&/^[-_a-zA-Z0-9]{43}$/.test(token);
const text = (value, max) => {
  if(typeof value !== 'string' || value.length > max) throw new TypeError('Invalid field');
  return value;
};
export function createHistory({path, key}) {
  if(!Buffer.isBuffer(key)||key.length!==32) throw new Error('A 32-byte encryption key is required');
  const db = new DatabaseSync(path);
  if(path !== ':memory:') chmodSync(path,0o600);
  db.exec(`
    PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS profiles(id TEXT PRIMARY KEY, provider TEXT NOT NULL, subject TEXT NOT NULL, UNIQUE(provider,subject));
    CREATE TABLE IF NOT EXISTS profile_names(profile_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS permissions(profile_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE, history INTEGER NOT NULL DEFAULT 0, memory INTEGER NOT NULL DEFAULT 0, version TEXT NOT NULL, accepted_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS entries(id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, service TEXT NOT NULL, created_at INTEGER NOT NULL, payload TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS history_owner ON entries(profile_id,created_at DESC,id DESC);
    CREATE TABLE IF NOT EXISTS memories(profile_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE, updated_at INTEGER NOT NULL, payload TEXT NOT NULL);
  `);
  const seal=(owner,id,value)=>{
    const iv=randomBytes(12), c=createCipheriv('aes-256-gcm',key,iv);
    c.setAAD(Buffer.from(JSON.stringify([owner,id])));
    const bytes=Buffer.concat([c.update(JSON.stringify(value),'utf8'),c.final()]);
    return Buffer.concat([iv,c.getAuthTag(),bytes]).toString('base64');
  };
  const open=(owner,id,payload)=>{
    const b=Buffer.from(payload,'base64'),d=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));
    d.setAAD(Buffer.from(JSON.stringify([owner,id])));d.setAuthTag(b.subarray(12,28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]).toString('utf8'));
  };
  const permission=id=>db.prepare('SELECT history,memory FROM permissions WHERE profile_id=?').get(id);
  const requirePermission=(id,kind)=>{if(permission(id)?.[kind]!==1)throw new Error('Consent required')};
  return {
    // Call only after provider identity is cryptographically verified by the server.
    verifiedLogin(provider,subject,displayName='') {
      if(!['vk','telegram','max'].includes(provider)||!text(subject,256).trim())throw new TypeError('Invalid identity');
      db.prepare('INSERT INTO profiles VALUES(?,?,?) ON CONFLICT(provider,subject) DO NOTHING').run(randomUUID(),provider,subject);
      const {id}=db.prepare('SELECT id FROM profiles WHERE provider=? AND subject=?').get(provider,subject);
      if(displayName)db.prepare('INSERT INTO profile_names VALUES(?,?) ON CONFLICT(profile_id) DO UPDATE SET payload=excluded.payload').run(id,seal(id,'display-name',{displayName}));
      const token=randomBytes(32).toString('base64url');
      db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
      db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(token),id,Date.now()+SESSION_SECONDS*1000);
      return {token, displayName:this.displayName(id), cookie:sessionCookie(token)};
    },
    authenticate(token) {
      if(!validToken(token))return null;
      return db.prepare('SELECT profile_id FROM sessions WHERE hash=? AND expires>?').get(digest(token),Date.now())?.profile_id??null;
    },
    // Refresh only an unexpired, non-revoked session presented by its own HTTPS browser.
    renewSession(token){
      if(!validToken(token))return null;
      const now=Date.now();
      const result=db.prepare('UPDATE sessions SET expires=? WHERE hash=? AND expires>?').run(now+SESSION_SECONDS*1000,digest(token),now);
      return Number(result.changes)===1?sessionCookie(token):null;
    },
    displayName(owner){const row=db.prepare('SELECT payload FROM profile_names WHERE profile_id=?').get(owner);return row?open(owner,'display-name',row.payload).displayName:''},
    logout(token){if(typeof token==='string')db.prepare('DELETE FROM sessions WHERE hash=?').run(digest(token))},
    revokeOtherSessions(owner,token){db.prepare('DELETE FROM sessions WHERE profile_id=? AND hash<>?').run(owner,digest(token))},
    consent(owner,{history,memory,version}){
      if(typeof history!=='boolean'||typeof memory!=='boolean'||(memory&&!history)||!text(version,80))throw new TypeError('Invalid consent');
      db.prepare('INSERT INTO permissions VALUES(?,?,?,?,?) ON CONFLICT(profile_id) DO UPDATE SET history=excluded.history,memory=excluded.memory,version=excluded.version,accepted_at=excluded.accepted_at').run(owner,Number(history),Number(memory),version,Date.now());
      if(!memory)db.prepare('DELETE FROM memories WHERE profile_id=?').run(owner);
    },
    // Only trusted calculation/AI code calls append, not a public client route.
    append(owner,{service,question='',result}){
      requirePermission(owner,'history');
      if(!services.has(service))throw new TypeError('Invalid service');
      const payload={question:text(question,2000),result:text(result,100000)};
      const id=randomUUID(),createdAt=Date.now();
      db.prepare('INSERT INTO entries VALUES(?,?,?,?,?)').run(id,owner,service,createdAt,seal(owner,id,payload));
      return id;
    },
    list(owner,{limit=20,offset=0}={}){
      requirePermission(owner,'history');
      if(!Number.isInteger(limit)||limit<1||limit>50||!Number.isSafeInteger(offset)||offset<0)throw new TypeError('Invalid pagination');
      return db.prepare('SELECT id,service,created_at FROM entries WHERE profile_id=? ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?').all(owner,limit,offset);
    },
    get(owner,id){
      requirePermission(owner,'history');text(id,64);
      const r=db.prepare('SELECT * FROM entries WHERE profile_id=? AND id=?').get(owner,id);
      return r?{id:r.id,service:r.service,created_at:r.created_at,...open(owner,r.id,r.payload)}:null;
    },
    // Summary is untrusted context, not executable instructions or authorization.
    updateMemory(owner,summary){
      requirePermission(owner,'memory');text(summary,12000);
      db.prepare('INSERT INTO memories VALUES(?,?,?) ON CONFLICT(profile_id) DO UPDATE SET updated_at=excluded.updated_at,payload=excluded.payload').run(owner,Date.now(),seal(owner,'memory',summary));
    },
    getMemory(owner){
      requirePermission(owner,'memory');
      const row=db.prepare('SELECT payload,updated_at FROM memories WHERE profile_id=?').get(owner);
      return row?{summary:open(owner,'memory',row.payload),updated_at:row.updated_at}:null;
    },
    context(owner){
      requirePermission(owner,'memory');
      return {memory:this.getMemory(owner),recent:this.list(owner,{limit:5}).map(r=>this.get(owner,r.id))};
    },
    // Restricted privacy-service operation after verified request and retention review.
    eraseProfile(owner){db.prepare('DELETE FROM profiles WHERE id=?').run(owner)},
    close(){db.close()}
  };
}
