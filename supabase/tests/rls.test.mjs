// Veritabanı güvenlik testleri: dükkanlar arası erişim, roller, davet kodu, saklama, denetim kaydı.
// Çalıştırma: npm run test:db   (PGlite ile gerçek PostgreSQL motorunda, sunucu gerekmez)
import { PGlite } from "@electric-sql/pglite";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const schema = fs.readFileSync(path.join(dir, "../schema.sql"), "utf8");
const old = fs.readFileSync(path.join(dir, "old-schema.sql"), "utf8");
const A = "00000000-0000-0000-0000-00000000000a", B = "00000000-0000-0000-0000-00000000000b", C = "00000000-0000-0000-0000-00000000000c", D = "00000000-0000-0000-0000-00000000000d";
let failed = 0, total = 0;
const check = (name, ok) => { total++; if (!ok) failed++; console.log(ok ? "PASS" : "FAIL", name); };

async function make() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true),'')::uuid $$;
  create schema storage; create table storage.buckets(id text primary key, name text, public boolean);
  create table storage.objects(id serial, bucket_id text, name text); alter table storage.objects enable row level security;
  create function storage.foldername(n text) returns text[] language sql immutable as $$ select (string_to_array(n,'/'))[1:array_length(string_to_array(n,'/'),1)-1] $$;
  grant usage on schema auth, public, storage to authenticated, anon; grant all on storage.objects to authenticated; grant usage on all sequences in schema storage to authenticated;
  insert into auth.users values ('${A}'),('${B}'),('${C}'),('${D}')`);
  return db;
}
let db = await make();
const as = (u) => db.exec(`reset role; set test.uid='${u}'; set role authenticated`);
const admin = () => db.exec(`reset role`);
const q = async (s, p) => (await db.query(s, p)).rows;
const affected = async (s) => (await db.query(s)).affectedRows;
const fails = (s, p) => db.query(s, p).then(() => false, () => true);
const n = async (t) => (await q(`select count(*)::int n from ${t}`))[0].n;
const input = (id) => JSON.stringify({ recordId: id, serviceDate: new Date().toISOString(), plate: "06 ABC 123", customerName: "Ayşe", salutation: "Hanım", phone: "0500 000 00 01", brand: "", model: "", year: "", services: ["Genel Kontrol"], note: "", km: null, price: 100, paid: 0, status: "teslim", nextServiceDate: null, photos: ["p1"], parts: "Castrol", nextKm: 94200 });
const R1 = "11111111-1111-1111-1111-111111111111", R2 = "22222222-2222-2222-2222-222222222222";

await db.exec(schema); await db.exec(schema); check("schema runs twice", true);

// --- Dükkan izolasyonu ---
await as(A); await db.query(`insert into shops(name, dpa_version) values ('A','t1')`);
const [{ id: shopA }] = await q(`select id from shops`);
await db.query(`select save_service($1::jsonb)`, [input(R1)]); await db.query(`select save_service($1::jsonb)`, [input(R1)]);
check("same recordId twice makes one record", await n("service_records") === 1 && await n("vehicles") === 1);
const [{ code }] = await q(`select code from shop_invites`);
check("invite code is 16 chars", code.length === 16);
await as(B); await db.query(`insert into shops(name, dpa_version) values ('B','t1')`);
check("other shop sees nothing of A", await n("vehicles") === 0 && await n("service_records") === 0 && await n("shops") === 1 && await n("shop_members") === 1);
check("other shop cannot read A's audit log", await n("audit_log") === 0);
// --- Sözleşme kabulü ---
const [dpa] = await q(`select dpa_version, dpa_accepted_at, dpa_accepted_by from shops`);
check("dpa acceptance stamped server-side", dpa.dpa_version === "t1" && dpa.dpa_accepted_at && dpa.dpa_accepted_by === B);
await db.query(`update shops set dpa_accepted_at = '2000-01-01', dpa_version = 't1'`);
check("client cannot forge acceptance time", new Date((await q(`select dpa_accepted_at from shops`))[0].dpa_accepted_at).getFullYear() > 2000);
await db.query(`update shops set dpa_version = null`);
check("acceptance cannot be withdrawn", (await q(`select dpa_version from shops`))[0].dpa_version === "t1");
check("other shop cannot write photos into A", await fails(`insert into storage.objects(bucket_id,name) values ('photos','${shopA}/x.jpg')`));
check("other shop cannot insert vehicle for A", await fails(`insert into vehicles(shop_id,plate,customer_name,phone) values ('${shopA}','06 X 1','x','0500 000 00 00')`));
const [{ id: shopB }] = await q(`select id from shops`);
await admin(); // RLS'yi aşan bir yazma bile başka dükkanın aracına bağlanamamalı (bileşik yabancı anahtar)
check("record cannot reference another shop's vehicle (FK)", await fails(`insert into service_records(shop_id,vehicle_id) select '${shopB}', id from vehicles where shop_id='${shopA}'`));
await as(B);

// --- Davet kodu ---
await as(C);
check("no-shop user cannot read invites", await n("shop_invites") === 0);
for (let i = 0; i < 5; i++) check("bad code " + i + " -> gecersiz", (await q(`select join_shop('YANLIS' || ${i},'x') r`))[0].r === "gecersiz");
check("6th attempt locked", (await q(`select join_shop('YANLIS9','x') r`))[0].r === "cok_deneme");
check("right code blocked while locked", (await q(`select join_shop($1,'x') r`, [code]))[0].r === "cok_deneme");
check("attempts table not readable", await fails(`select * from join_attempts`));
check("cannot self-insert membership", await fails(`insert into shop_members(user_id,shop_id,role) values ('${C}','${shopA}','usta')`));
await admin(); await db.exec(`update shop_invites set expires_at = now() - interval '1 minute'; delete from join_attempts`); await as(C);
check("expired code rejected", (await q(`select join_shop($1,'x') r`, [code]))[0].r === "gecersiz");
await admin(); await db.exec(`delete from join_attempts; update shop_invites set expires_at = now() + interval '7 days'`); await as(C);
check("valid code joins (case-insensitive)", (await q(`select join_shop($1,'Çırak') r`, [code.toLowerCase()]))[0].r === "ok");
await as(A);
const [{ code: code2 }] = await q(`select code from shop_invites`);
check("code rotated after join", code2 !== code && code2.length === 16);
check("joining own shop is a no-op", (await q(`select join_shop($1,'x') r`, [code2]))[0].r === "ok" && (await q(`select code from shop_invites`))[0].code === code2);
await as(D);
check("old code no longer works", (await q(`select join_shop($1,'x') r`, [code]))[0].r === "gecersiz");

// --- Çırak yetkileri ---
await as(C);
check("apprentice reads shop data", await n("vehicles") === 1 && await n("service_records") === 1);
await db.query(`select save_service($1::jsonb)`, [input(R2)]);
check("apprentice adds and edits", await n("service_records") === 2 && await affected(`update service_records set paid=100 where id='${R2}'`) === 1);
check("apprentice cannot delete", await affected(`delete from service_records`) === 0 && await affected(`delete from vehicles`) === 0);
check("apprentice cannot see code, edit shop or audit log", await n("shop_invites") === 0 && await affected(`update shops set name='x'`) === 0 && await n("audit_log") === 0);
check("apprentice cannot promote self", await fails(`update shop_members set role='usta'`));
await db.query(`insert into storage.objects(bucket_id,name) values ('photos','${shopA}/p.jpg')`);
check("apprentice uploads but cannot delete photo", await affected(`delete from storage.objects`) === 0);
check("apprentice purge does nothing", (await q(`select purge_expired() r`))[0].r.length === 0);

// --- Denetim kaydı ---
await as(A);
check("owner sees audit log", await n("audit_log") >= 3);
check("audit log has no direct write", await fails(`insert into audit_log(shop_id,table_name,op) values ('${shopA}','x','y')`) && await fails(`delete from audit_log`) && await fails(`update audit_log set op='x'`));
check("audit records who", (await q(`select count(*)::int n from audit_log where user_id='${C}'`))[0].n >= 1);

// --- Silme ve çıkarma ---
check("owner removes apprentice", await affected(`delete from shop_members where role='cirak'`) === 1);
await as(C); check("removed apprentice sees nothing", await n("vehicles") === 0);

// --- Saklama süresi ---
await as(A); await db.query(`select renew_invite()`);
await admin();
await db.exec(`update service_records set service_date = now() - interval '11 years' where id='${R2}'; update service_records set service_date = now() - interval '2 years' where id='${R1}'`);
await as(A);
const gone = (await q(`select purge_expired() r`))[0].r;
check("owner purge removes only expired record and returns photos", gone.length >= 1 && await n("service_records") === 1);
check("vehicle with remaining record kept", await n("vehicles") === 1);
await admin();
await db.exec(`update service_records set service_date = now() - interval '12 years'; update vehicles set created_at = now() - interval '12 years'; update audit_log set at = now() - interval '3 years'`);
await as(A); await q(`select purge_expired()`);
check("old vehicle with no records removed", await n("vehicles") === 0 && await n("service_records") === 0);
check("old audit rows purged (new ones from purge remain)", (await q(`select count(*)::int n from audit_log where at < now() - interval '2 years'`))[0].n === 0);
await admin();
check("retention_years bounded", await fails(`update shops set retention_years = 99`));

await as(C); check("cannot create shop without accepting dpa", await fails(`insert into shops(name) values ('Kabulsuz')`));
// --- Anonim ---
await db.exec(`reset role; set test.uid=''; set role anon`);
check("anon blocked", await fails(`select * from vehicles`) && await fails(`select save_service('{}'::jsonb)`) && await fails(`select purge_expired()`) && await fails(`select join_shop('x','y')`) && await fails(`select * from audit_log`));

// --- Önceki sürümden yükseltme ---
db = await make();
await db.exec(old); await as(A); await db.query(`insert into shops(name) values ('Eski')`);
await db.query(`select save_service('06 ABC 123','Ali','Bey','0500 000 00 01',array['Genel Kontrol'],'',null)`);
await admin(); await db.exec(schema); await as(A);
check("upgrade keeps data and owner access", await n("vehicles") === 1 && await n("service_records") === 1 && await n("shop_invites") === 1);
check("upgrade: invite code regenerated to 16 chars", (await q(`select code from shop_invites`))[0].code.length === 16);
await db.query(`select save_service($1::jsonb)`, [input(R1)]);
check("save works after upgrade", await n("service_records") === 2);

// --- Birden fazla dükkan (şube) ---
const [{ id: eski }] = await q(`select id from shops`);
await db.query(`insert into shops(name, dpa_version) values ('Sube 2','t1')`);
const shops2 = await q(`select * from my_shops()`);
check("owner can own two shops", shops2.length === 2);
check("new shop becomes active", shops2.find((x) => x.name === "Sube 2").active === true);
check("active shop hides other shop's data", await n("vehicles") === 0 && await n("service_records") === 0);
await db.query(`select save_service($1::jsonb)`, [input("99999999-9999-4999-8999-999999999999")]);
check("record goes to active shop", await n("vehicles") === 1);
await db.query(`select switch_shop($1)`, [eski]);
check("switching back shows old shop data", await n("vehicles") === 1 && await n("service_records") === 2);
check("cannot switch to a shop you are not in", await fails(`select switch_shop('${shopA}')`));
check("renew_invite works with several shops", (await q(`select renew_invite() c`))[0].c.length === 16);
check("invite select limited to active shop", await n("shop_invites") === 1);
await as(B); check("other user does not see these shops", (await q(`select * from my_shops()`)).length === 0);

console.log(`\n${total - failed}/${total} geçti`);
process.exit(failed ? 1 : 0);
