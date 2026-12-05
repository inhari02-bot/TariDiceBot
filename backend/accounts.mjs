import {DatabaseSync} from 'node:sqlite';
import {randomBytes,createHash} from 'node:crypto';
import {PLANS} from './bot-core.mjs';
const random=()=>randomBytes(32).toString('base64url');
const hash=s=>createHash('sha256').update(s).digest('hex');
export function createAccounts(path,{clock=Date.now}={}){
 const db=new DatabaseSync(path);
 db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY, ticket INTEGER NOT NULL DEFAULT 0, subscription_until INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS identities(provider TEXT NOT NULL, subject TEXT NOT NULL, account_id TEXT NOT NULL REFERENCES accounts(id), PRIMARY KEY(provider,subject), UNIQUE(account_id,provider));
 CREATE TABLE IF NOT EXISTS consents(account_id TEXT NOT NULL REFERENCES accounts(id), provider TEXT NOT NULL, subject TEXT NOT NULL, kind TEXT NOT NULL, version TEXT NOT NULL, accepted_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(digest TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL);`);
 const one=(sql,...args)=>db.prepare(sql).get(...args);
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 function identity(provider,subject){return one('SELECT account_id FROM identities WHERE provider=? AND subject=?',provider,subject)?.account_id??null}
 function access(id){const a=one('SELECT * FROM accounts WHERE id=?',id);if(!a)return null;const active=!!a.ticket&&a.subscription_until>clock();const plan=active?'subscription':a.ticket?'ticket':'trial';return {id,plan,ticket:!!a.ticket,subscriptionActive:active,subscriptionUntil:a.subscription_until||null,limits:PLANS[plan]}}
 function complete(r,owner=null){
  db.exec('BEGIN IMMEDIATE');
  try{
   const existing=identity(r.provider,r.subject);let id;
   if(r.purpose==='login'){id=existing||random();if(!existing){run('INSERT INTO accounts(id) VALUES(?)',id);run('INSERT INTO identities VALUES(?,?,?)',r.provider,r.subject,id)}}
   else if(r.purpose==='link'&&owner&&r.owner===owner&&access(owner)){id=owner;if(existing&&existing!==owner)throw Error('Identity belongs to another account');if(!existing)run('INSERT INTO identities VALUES(?,?,?)',r.provider,r.subject,id)}
   else throw Error('Invalid account binding');
   for(const kind of ['agreement','privacy']){const c=r.agreements[kind];run('INSERT INTO consents VALUES(?,?,?,?,?,?)',id,r.provider,r.subject,kind,c.version,c.at)}
   const token=random();run('INSERT INTO sessions VALUES(?,?,?)',hash(token),id,clock()+30*86400000);db.exec('COMMIT');return {token,account:access(id)};
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 function session(token){if(typeof token!=='string'||token.length!==43)return null;return one('SELECT account_id FROM sessions WHERE digest=? AND expires>?',hash(token),clock())?.account_id??null}
 function logout(token){if(typeof token==='string')run('DELETE FROM sessions WHERE digest=?',hash(token))}
 return {identity,access,complete,session,logout,close:()=>db.close()};
}
