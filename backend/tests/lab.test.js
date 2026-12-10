const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes, randomUUID } = require('node:crypto');
const { Pool } = require('pg');
const express = require('express');
const jwt = require('jsonwebtoken');
const { createLabRouter, createDiagnosticTestsRouter, validateMaster, pdfContent } = require('../routes/lab.routes');
const env = require('dotenv').parse(fs.readFileSync(path.join(__dirname,'../.env')));
const config = {host:env.DB_HOST,port:env.DB_PORT,user:env.DB_USER,password:env.DB_PASSWORD,database:env.DB_NAME,connectionTimeoutMillis:10000};
const schema = 'lab_test_'+randomBytes(8).toString('hex');
const owner = new Pool(config), db = new Pool({...config,options:`-c search_path=${schema}`,max:5});
process.env.JWT_SECRET = randomBytes(32).toString('hex');
let server, base;
async function request(url,method='GET',body,user=1) {
 const response=await fetch(base+url,{method,headers:{'Content-Type':'application/json',...(user?{Authorization:'Bearer '+jwt.sign({userId:user},process.env.JWT_SECRET)}:{})},...(body?{body:JSON.stringify(body)}:{})});
 if(response.headers.get('content-type')?.includes('application/pdf'))return {status:response.status,body:Buffer.from(await response.arrayBuffer()),headers:response.headers};
 return {status:response.status,body:await response.json()};
}
before(async()=>{
 assert.match(schema,/^lab_test_[a-f0-9]{16}$/);
 await owner.query(`CREATE SCHEMA ${schema}`);
 await db.query('CREATE TABLE users(id bigint PRIMARY KEY,name text,email text,isadmin boolean)');
 await db.query(fs.readFileSync(path.join(__dirname,'../migrations/006_lab_module.sql'),'utf8'));
 await db.query(fs.readFileSync(path.join(__dirname,'../migrations/017_lab_sample_types_and_catalog.sql'),'utf8'));
 await db.query(fs.readFileSync(path.join(__dirname,'../migrations/018_lab_booking_collection_mode.sql'),'utf8'));
 await db.query(`INSERT INTO users VALUES(1,'Admin','admin@example.invalid',true),(2,'Patient','patient@example.invalid',false),(3,'Other','other@example.invalid',false),(4,'Collector','collector@example.invalid',false),(5,'Lab','lab@example.invalid',false)`);
 const app=express();app.use(express.json({limit:'8mb'}));app.use('/lab',createLabRouter(db));app.use('/diagnostic-tests',createDiagnosticTestsRouter(db));
 server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});base=`http://127.0.0.1:${server.address().port}/lab`;
});
after(async()=>{
 if(server)await new Promise(resolve=>server.close(resolve));
 await db.end();assert.match(schema,/^lab_test_[a-f0-9]{16}$/);
 await owner.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);await owner.end();
});
test('master validation and PDF upload validation reject malformed input',()=>{
 assert.throws(()=>validateMaster('constructor',{}),/Unknown/);
 assert.throws(()=>validateMaster('areas',{name:'Village',pincode:'xx',collection_fee:0}),/pincode/);
 assert.throws(()=>validateMaster('tests',{name:'CBC',kind:'test',price:-1}),/amount/);
 assert.throws(()=>pdfContent(Buffer.from('<html>not a report</html>').toString('base64')),/valid PDF/);
 assert.throws(()=>pdfContent('!@#$'),/PDF/);
});
test('lab workflow persists bookings, protects patient data, verifies samples and controls payments',async()=>{
 for(const route of ['/bookings','/admin/masters','/session'])assert.equal((await request(route,'GET',null,null)).status,401);
 assert.equal((await request('/admin/masters','GET',null,2)).status,403);
 assert.equal((await request('/catalog','GET',null,null)).status,200);
 const area=(await request('/admin/masters/areas','POST',{name:'Test Village',pincode:'110001',collection_fee:50})).body;
 const otherArea=(await request('/admin/masters/areas','POST',{name:'Other Village',pincode:'110002',collection_fee:50})).body;
 const lab=(await request('/admin/masters/laboratories','POST',{name:'Test Lab',phone:'9876543210',address:'Main Road'})).body;
 const collector=(await request('/admin/masters/collectors','POST',{name:'Collector',phone:'9876543211',area_id:area.id})).body;
 const wrongCollector=(await request('/admin/masters/collectors','POST',{name:'Other Collector',phone:'9876543212',area_id:otherArea.id})).body;
 const t=(await request('/admin/masters/tests','POST',{name:'CBC',kind:'test',price:300,sample_type:'Blood',turnaround_hours:24})).body;
 assert.ok(t.id);
 assert.equal((await request('/admin/access','POST',{user_id:4,collector_id:collector.id})).status,200);
 assert.equal((await request('/admin/access','POST',{user_id:5,laboratory_id:lab.id})).status,200);
 const payload={request_key:randomUUID(),patient_name:'Patient',phone:'9876543210',address:'House 1, Main Road',area_id:area.id,collection_at:new Date(Date.now()+86400000).toISOString(),test_ids:[t.id],total:1};
 const created=await Promise.all([request('/bookings','POST',payload,2),request('/bookings','POST',payload,2)]);
 assert.equal(created[0].status,201);assert.equal(created[1].body.id,created[0].body.id);
 const b=created[0].body;assert.equal(Number(b.total),350);
 assert.equal((await request('/bookings','GET',null,2)).body.length,1);
 assert.equal((await request('/bookings','GET',null,3)).body.length,0);
 assert.equal((await request(`/bookings/${b.id}/events`,'GET',null,3)).status,403);
 assert.equal((await request(`/bookings/${b.id}/report`,'GET',null,3)).status,403);
 const at=`/bookings/${b.id}`;
 assert.equal((await request(at+'/assign','POST',{collector_id:collector.id,laboratory_id:lab.id},2)).status,403);
 assert.equal((await request(at+'/assign','POST',{collector_id:wrongCollector.id,laboratory_id:lab.id})).status,400);
 assert.equal((await request(at+'/assign','POST',{collector_id:collector.id,laboratory_id:lab.id,collector_due:100,lab_due:200})).status,200);
 assert.equal((await request('/bookings','GET',null,4)).body.length,1);
 assert.equal((await request(at+'/status','POST',{status:'processing'},5)).status,409);
 assert.equal((await request(at+'/status','POST',{status:'collected',barcode:'wrong'},4)).status,400);
 assert.equal((await request(at+'/status','POST',{status:'collected',barcode:b.barcode},2)).status,403);
 assert.equal((await request(at+'/status','POST',{status:'collected',barcode:b.barcode},4)).status,200);
 assert.equal((await request(at+'/assign','POST',{collector_id:collector.id,laboratory_id:lab.id})).status,409);
 assert.equal((await request(at+'/status','POST',{status:'received',barcode:b.barcode},4)).status,403);
 assert.equal((await request(at+'/status','POST',{status:'received',barcode:b.barcode},5)).status,200);
 assert.equal((await request(at+'/status','POST',{status:'processing'},5)).status,200);
 assert.equal((await request(at+'/status','POST',{status:'report_ready'},5)).status,409);
 const pdf=Buffer.from('%PDF-1.4\n1 0 obj <</Type /Catalog>> endobj\n%%EOF');
 const report={filename:'report.pdf',content:pdf.toString('base64')};
 assert.equal((await request(at+'/report','PUT',report,4)).status,403);
 assert.equal((await request(at+'/report','PUT',report,5)).status,200);
 assert.equal((await request(at+'/report','GET',null,2)).status,403);
 assert.equal((await request(at+'/status','POST',{status:'report_ready'},5)).status,200);
 assert.deepEqual((await request(at+'/report','GET',null,2)).body,pdf);
 assert.equal((await request(at+'/report','GET',null,4)).status,403);
 assert.equal((await request(at+'/report','PUT',report,5)).status,409);
 assert.equal((await request(at+'/payment','POST',{paid_amount:350,note:'Cash receipt'},4)).status,403);
 assert.equal((await request(at+'/settle','POST',{party:'lab',note:'Transfer'})).status,409);
 assert.equal((await request(at+'/payment','POST',{paid_amount:351,note:'Cash receipt'})).status,400);
 assert.equal((await request(at+'/payment','POST',{paid_amount:350,note:'Cash receipt'})).status,200);
 assert.equal((await request(at+'/settle','POST',{party:'lab',note:'Bank transfer REF123'})).status,200);
 assert.equal((await request(at+'/settle','POST',{party:'lab',note:'Duplicate'})).status,409);
 assert.equal((await request(at+'/payment','POST',{paid_amount:0,note:'Refund'})).status,409);
 assert.ok((await request(at+'/events','GET',null,2)).body.some(e=>e.status==='report_ready'));
 await request('/admin/access/4','DELETE');assert.equal((await request('/bookings','GET',null,4)).body.length,0);
 assert.equal((await request('/bookings','POST',{...payload,request_key:randomUUID(),patient_user_id:3},2)).status,403);
 const adminBooking=await request('/bookings','POST',{...payload,request_key:randomUUID(),patient_user_id:3});
 assert.equal(adminBooking.status,201);
 assert.equal((await request('/bookings','GET',null,3)).body[0].id,adminBooking.body.id);
 const summary=await request('/admin/analytics');
 assert.equal(summary.body.summary.total,2);assert.equal(Number(summary.body.summary.cash_received),350);
 assert.equal(summary.body.tests[0].count,2);
 assert.equal((await request('/admin/analytics','GET',null,2)).status,403);
 const otherAt=`/bookings/${adminBooking.body.id}`;
 assert.equal((await request(otherAt+'/payment','POST',{paid_amount:50,note:'Deposit'})).status,200);
 assert.equal((await request(otherAt+'/status','POST',{status:'cancelled'},3)).status,409);
 assert.equal((await request(otherAt+'/payment','POST',{paid_amount:0,note:'Deposit refunded'})).status,200);
 assert.equal((await request(otherAt+'/status','POST',{status:'cancelled'},3)).status,200);
});
test('sample-types and test filtering endpoints return active published tests by sample type and support multi-sample booking',async()=>{
 const area=(await request('/admin/masters/areas','POST',{name:'Filter Area',pincode:'302001',collection_fee:40})).body;
 const customUnpub=(await request('/admin/masters/tests','POST',{name:'Unpublished Hair Assay',kind:'test',price:950,sample_type:'Hair Follicle',turnaround_hours:24,is_active:true,is_published:false})).body;
 const customInactive=(await request('/admin/masters/tests','POST',{name:'Archived Saliva Test',kind:'test',price:250,sample_type:'Saliva',turnaround_hours:24,is_active:false,is_published:true})).body;
 assert.ok(customUnpub.id && customInactive.id);

 const stRes=await request('/sample-types','GET',null,null);
 assert.equal(stRes.status,200);
 const serumSample=stRes.body.sample_types.find(s=>s.sample_type==='Serum');
 const urineSample=stRes.body.sample_types.find(s=>s.sample_type==='Urine');
 assert.ok(serumSample && serumSample.id && serumSample.test_count >= 8);
 assert.ok(urineSample && urineSample.id && urineSample.test_count >= 3);
 assert.ok(!stRes.body.sample_types.some(s=>s.sample_type==='Hair Follicle'));
 assert.ok(!stRes.body.sample_types.some(s=>s.sample_type==='Saliva'));

 // Publish Hair Follicle test -> should now appear in sample-types
 const pubRes=await request(`/admin/masters/tests/${customUnpub.id}`,'PUT',{...customUnpub,is_published:true});
 assert.equal(pubRes.status,200);
 const stRes2=await request('/sample-types','GET',null,null);
 assert.ok(stRes2.body.sample_types.some(s=>s.sample_type==='Hair Follicle'&&s.test_count===1));

 // Filter by sampleTypeId and sample_type
 const serumByIdRes=await request(`/tests?sampleTypeId=${serumSample.id}`,'GET',null,null);
 assert.equal(serumByIdRes.status,200);
 assert.ok(serumByIdRes.body.tests.length >= 8);
 assert.ok(serumByIdRes.body.tests.every(x=>x.sample_type==='Serum'));

 // Alias /api/diagnostic-tests endpoints
 const diagUrl=base.replace(/\/lab$/,'/diagnostic-tests');
 const diagSampleRes=await fetch(`${diagUrl}/sample-types`).then(r=>r.json());
 assert.ok(diagSampleRes.sample_types.some(s=>s.sample_type==='Serum'));
 const diagTestsRes=await fetch(`${diagUrl}?sampleTypeId=${urineSample.id}`).then(r=>r.json());
 assert.ok(diagTestsRes.tests.length >= 3 && diagTestsRes.tests.every(x=>x.sample_type==='Urine'));

 const searchRes=await request('/tests?sample_type=Serum&search=Liver','GET',null,null);
 assert.equal(searchRes.status,200);
 assert.ok(searchRes.body.tests.some(t=>t.name.includes('Liver Function Test')));

 const lft=searchRes.body.tests.find(t=>t.name.includes('Liver Function Test'));
 const urineTest=diagTestsRes.tests[0];
 assert.equal((await request(`/tests/${customInactive.id}`,'GET',null,null)).status,404);

 const multiBooking=await request('/bookings','POST',{
  request_key:randomUUID(),
  patient_name:'Multi Sample Patient',
  phone:'9876543210',
  address:'42 Vaishali Nagar',
  area_id:area.id,
  collection_at:new Date(Date.now()+86400000).toISOString(),
  test_ids:[lft.id,urineTest.id,lft.id],
 },2);
 assert.equal(multiBooking.status,201);
 assert.equal(Number(multiBooking.body.total),Number(lft.price)+Number(urineTest.price)+40);
 assert.equal(Number(multiBooking.body.collection_fee),40);
 assert.equal(multiBooking.body.collection_mode,'home');
});
test('collection fee is INR 0 for lab visit and ignores client fee manipulation',async()=>{
 const area=(await request('/admin/masters/areas','POST',{name:'Fee Check Area',pincode:'302002',collection_fee:200})).body;
 const serumRes=await request('/tests?sample_type=Serum&search=Liver','GET',null,null);
 const lft=serumRes.body.tests[0];
 const csfRes=await request('/tests?sample_type=CSF','GET',null,null);
 const csf=csfRes.body.tests[0];

 // Invalid collection_mode rejected
 const badMode=await request('/bookings','POST',{
  request_key:randomUUID(),patient_name:'Patient',phone:'9876543210',address:'Address',
  area_id:area.id,collection_mode:'drone',collection_at:new Date(Date.now()+86400000).toISOString(),test_ids:[lft.id]
 },2);
 assert.equal(badMode.status,400);

 // Lab-visit-only test rejected for Home Collection
 const homeBlocked=await request('/bookings','POST',{
  request_key:randomUUID(),patient_name:'Patient',phone:'9876543210',address:'Address',
  area_id:area.id,collection_mode:'home',collection_at:new Date(Date.now()+86400000).toISOString(),test_ids:[csf.id]
 },2);
 assert.equal(homeBlocked.status,400);

 // Home Collection adds INR 200 fee even if client passes total=1
 const homeOk=await request('/bookings','POST',{
  request_key:randomUUID(),patient_name:'Home Patient',phone:'9876543210',address:'42 Home Street',
  area_id:area.id,collection_mode:'home',collection_at:new Date(Date.now()+86400000).toISOString(),test_ids:[lft.id],total:1,collection_fee:0
 },2);
 assert.equal(homeOk.status,201);
 assert.equal(homeOk.body.collection_mode,'home');
 assert.equal(Number(homeOk.body.collection_fee),200);
 assert.equal(Number(homeOk.body.total),Number(lft.price)+200);

 // Lab Visit sets collection_fee=0 and allows lab-visit-only tests, ignoring client total/fee tampering
 const labOk=await request('/bookings','POST',{
  request_key:randomUUID(),patient_name:'Lab Visit Patient',phone:'9876543210',address:'[Lab Visit] Partner Lab',
  area_id:area.id,collection_mode:'lab',collection_at:new Date(Date.now()+86400000).toISOString(),test_ids:[lft.id,csf.id],total:99999,collection_fee:200
 },2);
 assert.equal(labOk.status,201);
 assert.equal(labOk.body.collection_mode,'lab');
 assert.equal(Number(labOk.body.collection_fee),0);
 assert.equal(Number(labOk.body.total),Number(lft.price)+Number(csf.price));
});
