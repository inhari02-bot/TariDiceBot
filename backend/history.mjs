import {DatabaseSync} from 'node:sqlite';
import {createCipheriv, createDecipheriv, randomBytes, randomUUID, createHash} from 'node:crypto';
import {chmodSync} from 'node:fs';

const services = new Set(['tarot','compatibility','natal','forecast2027']);
const digest = token => createHash('sha256').update(token).digest('hex');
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
    CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS permissions(profile_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE, history INTEGER NOT NULL DEFAULT 0, memory INTEGER NOT NULL DEFAULT 0, version TEXT NOT NULL, accepted_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS entries(id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, service TEXT NOT NULL, created_at INTEGER NOT NULL, payload TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS history_owner ON entries(profile_id,created_at DESC,id DESC);
    CREATE TABLE IF NOT EXISTS chart_permissions(profile_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE, storage INTEGER NOT NULL, personalization INTEGER NOT NULL, version TEXT NOT NULL, accepted_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS natal_charts(id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, kind TEXT NOT NULL CHECK(kind IN ('self','other')), created_at INTEGER NOT NULL, payload TEXT NOT NULL);
    CREATE UNIQUE INDEX IF NOT EXISTS natal_self_unique ON natal_charts(profile_id) WHERE kind='self';
    CREATE INDEX IF NOT EXISTS natal_charts_owner ON natal_charts(profile_id,created_at DESC);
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
  const requireChart=(id,kind)=>{const row=db.prepare('SELECT storage,personalization FROM chart_permissions WHERE profile_id=?').get(id);if(row?.[kind]!==1)throw new Error('Chart consent required')};
  const normalizeName=value=>value.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]+/g,' ').trim();
  const validateChart=({name,relationship,birth,chart,kind})=>{
    const cleanName=text(name,100).trim();if(!cleanName)throw new TypeError('Invalid name');
    if(!birth||!chart||typeof birth.unknown!=='boolean'||chart.unknown!==birth.unknown)throw new TypeError('Invalid chart');
    const date=text(birth.date,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw new TypeError('Invalid birth date');
    const time=birth.unknown?'':text(birth.time,5);if(!birth.unknown&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new TypeError('Invalid birth time');
    const zone=text(birth.zone,100);try{new Intl.DateTimeFormat('en',{timeZone:zone})}catch{throw new TypeError('Invalid zone')}
    const latitude=birth.latitude,longitude=birth.longitude;if(!Number.isFinite(latitude)||Math.abs(latitude)>=89.9||!Number.isFinite(longitude)||Math.abs(longitude)>180)throw new TypeError('Invalid coordinates');
    const allowed=new Set(['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto']);
    if(!Array.isArray(chart.planets)||chart.planets.length!==10||new Set(chart.planets.map(p=>p.id)).size!==10)throw new TypeError('Invalid planets');
    const angle=v=>Number.isFinite(v)&&v>=0&&v<360;
    const planets=chart.planets.map(p=>{if(!allowed.has(p.id)||!angle(p.lon)||(!birth.unknown&&(!Number.isInteger(p.house)||p.house<1||p.house>12)))throw new TypeError('Invalid planet');return {id:p.id,lon:p.lon,sign:Math.floor(p.lon/30),house:birth.unknown?null:p.house,uncertain:birth.unknown&&p.uncertain===true}});
    if(!birth.unknown&&(!angle(chart.asc)||!angle(chart.mc)))throw new TypeError('Invalid angles');
    return {name:cleanName,relationship:kind==='self'?'':text(relationship,100).trim(),birth:{date,time,unknown:birth.unknown,city:text(birth.city,200),zone,latitude,longitude},chart:{unknown:birth.unknown,planets,asc:birth.unknown?null:chart.asc,mc:birth.unknown?null:chart.mc}};
  };
  return {
    // Call only after provider identity is cryptographically verified by the server.
    verifiedLogin(provider,subject) {
      if(!['vk','telegram','max'].includes(provider)||!text(subject,256).trim())throw new TypeError('Invalid identity');
      db.prepare('INSERT INTO profiles VALUES(?,?,?) ON CONFLICT(provider,subject) DO NOTHING').run(randomUUID(),provider,subject);
      const {id}=db.prepare('SELECT id FROM profiles WHERE provider=? AND subject=?').get(provider,subject);
      const token=randomBytes(32).toString('base64url');
      db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
      db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(token),id,Date.now()+86400000);
      return {token, cookie:'__Host-tr_session='+token+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=86400'};
    },
    authenticate(token) {
      if(typeof token!=='string'||!/^[-_a-zA-Z0-9]{43}$/.test(token))return null;
      return db.prepare('SELECT profile_id FROM sessions WHERE hash=? AND expires>?').get(digest(token),Date.now())?.profile_id??null;
    },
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
    // Server-only operations: call after verified authentication and explicit consent.
    chartConsent(owner,{storage,personalization,version}){
      if(typeof storage!=='boolean'||typeof personalization!=='boolean'||(personalization&&!storage)||!text(version,80).trim())throw new TypeError('Invalid chart consent');
      db.prepare('INSERT INTO chart_permissions VALUES(?,?,?,?,?) ON CONFLICT(profile_id) DO UPDATE SET storage=excluded.storage,personalization=excluded.personalization,version=excluded.version,accepted_at=excluded.accepted_at').run(owner,Number(storage),Number(personalization),version,Date.now());
      if(!storage)db.prepare('DELETE FROM natal_charts WHERE profile_id=?').run(owner);
    },
    saveChart(owner,{kind,name,relationship='',birth,chart,thirdPartyPermission=false}){
      requireChart(owner,'storage');
      if(!['self','other'].includes(kind)||kind==='other'&&thirdPartyPermission!==true)throw new TypeError('Consent required for third-party chart');
      const payload=validateChart({name,relationship,birth,chart,kind});
      if(kind==='other'&&db.prepare("SELECT COUNT(*) AS n FROM natal_charts WHERE profile_id=? AND kind='other'").get(owner).n>=6)throw new Error('Saved chart limit reached');
      const existing=kind==='self'?db.prepare("SELECT id FROM natal_charts WHERE profile_id=? AND kind='self'").get(owner):null;
      const id=existing?.id||randomUUID();
      db.prepare('INSERT INTO natal_charts VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET created_at=excluded.created_at,payload=excluded.payload').run(id,owner,kind,Date.now(),seal(owner,id,payload));
      return id;
    },
    getChart(owner,id){
      requireChart(owner,'storage');text(id,64);
      const r=db.prepare('SELECT * FROM natal_charts WHERE profile_id=? AND id=?').get(owner,id);
      return r?{id:r.id,kind:r.kind,created_at:r.created_at,...open(owner,r.id,r.payload)}:null;
    },
    listCharts(owner){
      requireChart(owner,'storage');
      return db.prepare('SELECT * FROM natal_charts WHERE profile_id=? ORDER BY created_at DESC LIMIT 100').all(owner).map(r=>{const p=open(owner,r.id,r.payload);return {id:r.id,kind:r.kind,name:p.name,relationship:p.relationship,created_at:r.created_at}});
    },
    deleteChart(owner,id){
      text(id,64);return db.prepare('DELETE FROM natal_charts WHERE profile_id=? AND id=?').run(owner,id).changes===1;
    },
    // Names are suggestions only. Never use another person's chart without explicit confirmation.
    suggestCharts(owner,question){
      requireChart(owner,'personalization');const words=normalizeName(text(question,2000));
      return this.listCharts(owner).filter(c=>c.kind==='other'&&normalizeName(c.name).split(' ').some(n=>n.length>=3&&words.split(' ').some(w=>w===n||(n.length>=4&&['а','у','ом','е','ы','и','ой','ю','я','ем'].some(s=>w===n+s)))));
    },
    chartContext(owner,{useSelf=false,confirmedOtherIds=[]}={}){
      requireChart(owner,'personalization');
      if(typeof useSelf!=='boolean'||!Array.isArray(confirmedOtherIds)||confirmedOtherIds.length>5)throw new TypeError('Invalid chart selection');
      const self=useSelf?this.listCharts(owner).find(c=>c.kind==='self'):null;
      const compact=c=>({kind:c.kind,relationship:c.relationship,chart:c.chart});
      const others=[...new Set(confirmedOtherIds)].map(id=>this.getChart(owner,id));
      if(others.some(c=>!c||c.kind!=='other'))throw new TypeError('Invalid chart selection');
      return {self:self?compact(this.getChart(owner,self.id)):null,others:others.map(compact)};
    },
    // Restricted privacy-service operation after verified request and retention review.
    eraseProfile(owner){db.prepare('DELETE FROM profiles WHERE id=?').run(owner)},
    close(){db.close()}
  };
}
