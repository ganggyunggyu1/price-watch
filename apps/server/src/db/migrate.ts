import { DatabaseSync } from 'node:sqlite'
export const openDb = (path: string) => {
  const db = new DatabaseSync(path)
  db.exec(`
 PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS items(
 id INTEGER PRIMARY KEY,name TEXT NOT NULL,target INTEGER,dropPercent INTEGER DEFAULT 10,
 disabled TEXT DEFAULT '[]',paid INTEGER,purchasedAt INTEGER);
 CREATE TABLE IF NOT EXISTS offers(
 id INTEGER PRIMARY KEY,itemId INTEGER NOT NULL REFERENCES items ON DELETE CASCADE,
 mall TEXT,url TEXT,productId TEXT,name TEXT,option TEXT,quantity INTEGER,
 source TEXT,shipping INTEGER,intervalMs INTEGER,misses INTEGER DEFAULT 0,checkedAt INTEGER,
 decision TEXT DEFAULT '{"status":"ok","rules":[],"reasons":[]}');
 CREATE TABLE IF NOT EXISTS prices(
 id INTEGER PRIMARY KEY,offerId INTEGER NOT NULL REFERENCES offers ON DELETE CASCADE,
 at INTEGER,price INTEGER,payment INTEGER,shipping INTEGER,inStock INTEGER,source TEXT,
 listPrice INTEGER,discountRate REAL);
 CREATE INDEX IF NOT EXISTS prices_offer ON prices(offerId,at);
 CREATE TABLE IF NOT EXISTS checks(
 id INTEGER PRIMARY KEY,offerId INTEGER NOT NULL REFERENCES offers ON DELETE CASCADE,
 at INTEGER,ok INTEGER,error TEXT,durationMs INTEGER);
 CREATE INDEX IF NOT EXISTS checks_at ON checks(at);
 CREATE TABLE IF NOT EXISTS perks(
 id INTEGER PRIMARY KEY,mall TEXT,kind TEXT,amount INTEGER,percent INTEGER,minimum INTEGER,
 cap INTEGER,expiresAt INTEGER);
 CREATE TABLE IF NOT EXISTS alerts(
 id INTEGER PRIMARY KEY,itemId INTEGER NOT NULL REFERENCES items ON DELETE CASCADE,
 offerId INTEGER NOT NULL REFERENCES offers ON DELETE CASCADE,rules TEXT,amount INTEGER,
 reasons TEXT,createdAt INTEGER,sentAt INTEGER,openedAt INTEGER,rearmedAt INTEGER);
 CREATE TABLE IF NOT EXISTS push_subs(
 endpoint TEXT PRIMARY KEY,subscription TEXT NOT NULL);
 `)
  return db
}
