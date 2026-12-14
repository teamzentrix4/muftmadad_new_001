const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const {
 validatePersonName,
 validateMobileNumber,
 validateEmailAddress,
 validateStrongPassword,
} = require('../utils/validation');
const fail = (status, message, field = null) => { throw Object.assign(new Error(message), { status, ...(field ? { field } : {}) }); };
const text = (v, max = 500) => { if (typeof v !== 'string' || !v.trim() || v.trim().length > max) fail(400, 'Enter all required details within the length limit.'); return v.trim(); };
const id = v => { if (!/^\d+$/.test(String(v)) || !Number.isSafeInteger(Number(v)) || Number(v)<1) fail(400,'Invalid selection.'); return Number(v); };
const amount = v => { if (v === '' || v == null || !Number.isFinite(Number(v)) || Number(v)<0 || Number(v)>10000000 || Math.abs(Number(v)*100-Math.round(Number(v)*100))>0.00001) fail(400,'Enter a valid amount with up to two decimals.'); return Number(v); };
const uuid = v => { if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v || '')) fail(400,'Invalid booking reference.'); return v; };
const transitions = { confirmed:['assigned','cancelled'], assigned:['collected','cancelled'], collected:['received'], received:['processing'], processing:['report_ready'], report_ready:[], cancelled:[] };
const masters = {
 laboratories: { table:'lab_laboratories', fields:['name','phone','address'] },
 areas: { table:'lab_areas', fields:['name','pincode','collection_fee'] },
 tests: { table:'lab_tests', fields:['name','kind','price','sample_type','preparation','includes','turnaround_hours','home_collection'] },
 collectors: { table:'lab_collectors', fields:['name','phone','area_id'] },
};
function validateMaster(kind, body) {
 const config=Object.hasOwn(masters,kind) && masters[kind]; if(!config) fail(404,'Unknown catalogue.');
 const values=config.fields.map(key=>{
  if(['price','collection_fee'].includes(key)) return amount(body[key]);
  if(['area_id','turnaround_hours'].includes(key)) return id(body[key]);
  if(['preparation','includes'].includes(key)) return body[key] ? text(body[key],2000) : '';
  if(key==='kind' && !['test','package'].includes(body[key])) fail(400,'Choose test or package.');
  if(key==='home_collection') return body[key] === undefined ? true : Boolean(body[key]);
  const value=text(body[key]);
  if(key==='phone' && !/^\+?[0-9 ()-]{8,20}$/.test(value)) fail(400,'Enter a valid phone number.');
  if(key==='pincode' && !/^\d{6}$/.test(value)) fail(400,'Enter a six digit pincode.');
  return value;
 });
 if(body.is_active !== undefined && typeof body.is_active !== 'boolean') fail(400,'Invalid active status.');
 if(kind==='tests' && body.is_published !== undefined && typeof body.is_published !== 'boolean') fail(400,'Invalid publish status.');
 return [...values,body.is_active ?? true];
}
function pdfContent(value) {
 if(typeof value!=='string' || value.length>7*1024*1024 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) fail(400,'Upload a PDF up to 5 MB.');
 const bytes=Buffer.from(value,'base64');
 if(bytes.length>5*1024*1024 || bytes.subarray(0,5).toString()!=='%PDF-') fail(400,'Upload a valid PDF up to 5 MB.');
 return bytes;
}
function createLabRouter(db) {
 const router=express.Router();
 const route=fn=>async(req,res,next)=>{try{await fn(req,res);}catch(e){next(e);}};
 const tx=async fn=>{const c=await db.connect();try{await c.query('BEGIN');const result=await fn(c);await c.query('COMMIT');return result;}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}};
 const event=(c,b,actor,status,note='')=>c.query('INSERT INTO lab_events(booking_id,actor_id,status,note) VALUES($1,$2,$3,$4)',[b,actor,status,note]);
 const admin=(req,res,next)=>req.user.isadmin?next():res.status(403).json({message:'Administrator access required.'});
 const canRead=(req,b)=>req.user.isadmin || String(b.user_id)===String(req.user.id) || (req.member.collector_id && String(b.collector_id)===String(req.member.collector_id)) || (req.member.laboratory_id && String(b.laboratory_id)===String(req.member.laboratory_id));
 const booking=async(c,req,lock=false)=>{const b=(await c.query(`SELECT * FROM lab_bookings WHERE id=$1${lock?' FOR UPDATE':''}`,[uuid(req.params.id)])).rows[0];if(!b)fail(404,'Booking not found.');if(!canRead(req,b))fail(403,'You cannot access this booking.');return b;};
 const fetchSampleTypes=async()=>{
  const r=await db.query(`SELECT st.id,st.name,st.name AS sample_type,st.description,COUNT(t.id)::integer AS test_count
   FROM lab_sample_types st
   JOIN lab_tests t ON (t.sample_type_id=st.id OR LOWER(TRIM(t.sample_type))=LOWER(TRIM(st.name)))
   WHERE st.is_active AND t.is_active AND t.is_published
   GROUP BY st.id,st.name,st.description
   ORDER BY st.name`);
  return r.rows;
 };
 const fetchTests=async(query={})=>{
  const conditions=['t.is_active','t.is_published'];
  const params=[];
  if(query.sampleTypeId && String(query.sampleTypeId).trim()){
   params.push(id(query.sampleTypeId));
   conditions.push(`(t.sample_type_id = $${params.length} OR LOWER(TRIM(t.sample_type)) = (SELECT LOWER(TRIM(name)) FROM lab_sample_types WHERE id = $${params.length}))`);
  }else if(query.sample_type && String(query.sample_type).trim() && String(query.sample_type).trim().toLowerCase()!=='all'){
   params.push(String(query.sample_type).trim());
   conditions.push(`(LOWER(TRIM(t.sample_type)) = LOWER(TRIM($${params.length})) OR LOWER(TRIM(st.name)) = LOWER(TRIM($${params.length})))`);
  }
  if(query.kind && ['test','package'].includes(String(query.kind).trim())){
   params.push(String(query.kind).trim());
   conditions.push(`t.kind = $${params.length}`);
  }
  if(query.search && String(query.search).trim()){
   params.push(`%${String(query.search).trim()}%`);
   conditions.push(`(t.name ILIKE $${params.length} OR t.includes ILIKE $${params.length})`);
  }
  const r=await db.query(`SELECT t.id,t.name,t.kind,t.price,COALESCE(st.name,t.sample_type) AS sample_type,t.sample_type_id,t.preparation,t.includes,t.turnaround_hours,t.home_collection,t.is_active,t.is_published
   FROM lab_tests t LEFT JOIN lab_sample_types st ON st.id=t.sample_type_id
   WHERE ${conditions.join(' AND ')} ORDER BY t.name`,params);
  return r.rows;
 };
 router.get('/catalog',route(async(req,res)=>{
  const [tests,areas,sampleTypes]=await Promise.all([
   fetchTests(),
   db.query('SELECT * FROM lab_areas WHERE is_active ORDER BY name'),
   fetchSampleTypes()
  ]);
  res.json({tests,areas:areas.rows,sample_types:sampleTypes});
 }));
 router.get('/sample-types',route(async(req,res)=>{
  res.json({sample_types:await fetchSampleTypes()});
 }));
 router.get('/tests',route(async(req,res)=>{
  res.json({tests:await fetchTests(req.query)});
 }));
 router.get('/tests/:id',route(async(req,res)=>{
  const testId=id(req.params.id);
  const r=await db.query('SELECT id,name,kind,price,sample_type,sample_type_id,preparation,includes,turnaround_hours,home_collection,is_active,is_published FROM lab_tests WHERE id=$1 AND is_active AND is_published',[testId]);
  if(!r.rows[0])fail(404,'Diagnostic test not found.');
  res.json({test:r.rows[0]});
 }));
 router.use(async (req,res,next)=>{
  try {
   const token=req.headers.authorization?.replace(/^Bearer /,'') || req.cookies?.authToken;
   if(!token)fail(401,'Please log in.');
   let decoded;try{decoded=jwt.verify(token,process.env.JWT_SECRET);}catch{fail(401,'Please log in again.');}
   req.user=(await db.query('SELECT id,name,isadmin FROM users WHERE id=$1',[decoded.userId])).rows[0];
   if(!req.user)fail(401,'Please log in again.');
   req.member=(await db.query(`SELECT m.* FROM lab_memberships m
    LEFT JOIN lab_collectors c ON c.id=m.collector_id LEFT JOIN lab_laboratories l ON l.id=m.laboratory_id
    WHERE m.user_id=$1 AND (c.is_active OR l.is_active)`,[req.user.id])).rows[0] || {};
   next();
  }catch(e){next(e);}
 });
 router.get('/session',(req,res)=>res.json({user:req.user,membership:req.member}));
 router.get('/admin/analytics',admin,route(async(req,res)=>{
  const [summary,areas,tests]=await Promise.all([
   db.query(`SELECT count(*)::integer AS total,
    count(*) FILTER(WHERE status='confirmed')::integer AS confirmed,
    count(*) FILTER(WHERE status='assigned')::integer AS assigned,
    count(*) FILTER(WHERE status='collected')::integer AS collected,
    count(*) FILTER(WHERE status='received')::integer AS received,
    count(*) FILTER(WHERE status='processing')::integer AS processing,
    count(*) FILTER(WHERE status='report_ready')::integer AS report_ready,
    COALESCE(sum(total) FILTER(WHERE status<>'cancelled'),0) AS booking_value,
    COALESCE(sum(paid_amount),0) AS cash_received,
    COALESCE(sum((CASE WHEN collector_settled THEN 0 ELSE collector_due END)+(CASE WHEN lab_settled THEN 0 ELSE lab_due END)) FILTER(WHERE status='report_ready'),0) AS unsettled
    FROM lab_bookings`),
   db.query('SELECT area_id,count(*)::integer AS count FROM lab_bookings GROUP BY area_id'),
   db.query('SELECT test_id,count(*)::integer AS count FROM lab_booking_items GROUP BY test_id'),
  ]);res.json({summary:summary.rows[0],areas:areas.rows,tests:tests.rows});
 }));
 router.get('/admin/masters',admin,route(async(req,res)=>{
  const result={};for(const [key,c] of Object.entries(masters)) result[key]=(await db.query(`SELECT * FROM ${c.table} ORDER BY name`)).rows;
  result.sample_types=(await db.query('SELECT id,name,description,is_active FROM lab_sample_types ORDER BY name')).rows;
  result.memberships=(await db.query('SELECT m.*,u.name,u.email,u.phone FROM lab_memberships m JOIN users u ON u.id=m.user_id ORDER BY u.name')).rows;
  result.users=(await db.query('SELECT id,name,email FROM users ORDER BY name LIMIT 1000')).rows;
  res.json(result);
 }));
 async function resolveTestSampleAndPublish(body, values) {
  let sampleTypeName=values[3];
  let sampleTypeId=null;
  if(body.sample_type_id){
   const stRow=(await db.query('SELECT id,name FROM lab_sample_types WHERE id=$1',[id(body.sample_type_id)])).rows[0];
   if(!stRow)fail(400,'Selected sample type does not exist.');
   sampleTypeId=stRow.id;
   sampleTypeName=stRow.name;
  }else{
   const upserted=(await db.query('INSERT INTO lab_sample_types(name,is_active) VALUES($1,true) ON CONFLICT(name) DO UPDATE SET is_active=true RETURNING id,name',[sampleTypeName])).rows[0];
   sampleTypeId=upserted.id;
   sampleTypeName=upserted.name;
  }
  values[3]=sampleTypeName;
  const isPublished=body.is_published===undefined?true:Boolean(body.is_published);
  return {sampleTypeId,isPublished};
 }
 router.post('/admin/masters/:kind',admin,route(async(req,res)=>{
  const c=masters[req.params.kind];
  let body=req.body;
  if(req.params.kind==='tests' && body.sample_type_id && !body.sample_type){
   const stRow=(await db.query('SELECT name FROM lab_sample_types WHERE id=$1',[id(body.sample_type_id)])).rows[0];
   if(stRow)body={...body,sample_type:stRow.name};
  }
  const values=validateMaster(req.params.kind,body);
  const fields=[...c.fields,'is_active'];
  if(req.params.kind==='tests'){
   const {sampleTypeId,isPublished}=await resolveTestSampleAndPublish(body,values);
   fields.push('sample_type_id','is_published');
   values.push(sampleTypeId,isPublished);
  }
  res.status(201).json((await db.query(`INSERT INTO ${c.table}(${fields.join(',')}) VALUES(${values.map((_,i)=>'$'+(i+1)).join(',')}) RETURNING *`,values)).rows[0]);
 }));
 router.put('/admin/masters/:kind/:id',admin,route(async(req,res)=>{
  const c=masters[req.params.kind];
  let body=req.body;
  if(req.params.kind==='tests' && body.sample_type_id && !body.sample_type){
   const stRow=(await db.query('SELECT name FROM lab_sample_types WHERE id=$1',[id(body.sample_type_id)])).rows[0];
   if(stRow)body={...body,sample_type:stRow.name};
  }
  const values=validateMaster(req.params.kind,body);
  const fields=[...c.fields,'is_active'];
  if(req.params.kind==='tests'){
   const {sampleTypeId,isPublished}=await resolveTestSampleAndPublish(body,values);
   fields.push('sample_type_id','is_published');
   values.push(sampleTypeId,isPublished);
  }
  values.push(id(req.params.id));
  const r=await db.query(`UPDATE ${c.table} SET ${fields.map((f,i)=>f+'=$'+(i+1)).join(',')} WHERE id=$${values.length} RETURNING *`,values);
  if(!r.rowCount)fail(404,'Record not found.');res.json(r.rows[0]);
 }));
 router.post('/admin/access',admin,route(async(req,res)=>{
  let userId;
  if (req.body.create_user) {
    const name = validatePersonName(text(req.body.name, 100), { label: 'Name', field: 'name' });
    const email = validateEmailAddress(req.body.email, { required: true, field: 'email' });
    const phone = validateMobileNumber(req.body.phone, { required: true, allowInternational: true, field: 'phone' });
    const password = validateStrongPassword(String(req.body.password || ''), { field: 'password' });
    
    const existingUser = (await db.query('SELECT id FROM users WHERE email = $1', [email])).rows[0];
    const hash = await bcrypt.hash(password, 10);
    if (existingUser) {
      userId = existingUser.id;
      await db.query('UPDATE users SET name = $1, phone = $2, hash_password = $3, updated_at = NOW() WHERE id = $4', [name, phone, hash, userId]);
    } else {
      const inserted = (await db.query(
        'INSERT INTO users (name, email, phone, hash_password, isadmin) VALUES ($1, $2, $3, $4, false) RETURNING id',
        [name, email, phone, hash]
      )).rows[0];
      userId = inserted.id;
    }
  } else {
    userId = id(req.body.user_id);
  }

  const lab = req.body.laboratory_id ? id(req.body.laboratory_id) : null;
  const collector = req.body.collector_id ? id(req.body.collector_id) : null;
  if (!!lab === !!collector) fail(400, 'Select exactly one lab or collector role.');

  await db.query(
    'INSERT INTO lab_memberships(user_id, laboratory_id, collector_id) VALUES($1, $2, $3) ON CONFLICT(user_id) DO UPDATE SET laboratory_id = $2, collector_id = $3',
    [userId, lab, collector]
  );
  res.json({ success: true, user_id: userId });
 }));
 router.delete('/admin/access/:id',admin,route(async(req,res)=>{await db.query('DELETE FROM lab_memberships WHERE user_id=$1',[id(req.params.id)]);res.json({success:true});}));
 router.post('/bookings',route(async(req,res)=>{
  const body=req.body,key=uuid(body.request_key),area=id(body.area_id),name=validatePersonName(body.patient_name,{label:'Patient name',field:'patient_name'}),phone=validateMobileNumber(body.phone,{required:true,allowInternational:true,field:'phone'}),address=text(body.address,1000);
  const collectionMode=body.collection_mode===undefined?'home':String(body.collection_mode).trim().toLowerCase();
  if(!['home','lab'].includes(collectionMode))fail(400,'Choose home collection or lab visit.','collection_mode');
  if(body.patient_user_id && !req.user.isadmin)fail(403,'Only an administrator can book for another account.');
  const patientUser=body.patient_user_id?id(body.patient_user_id):req.user.id;
  const when=new Date(body.collection_at);if(!Number.isFinite(when.getTime()) || when<=new Date() || when>Date.now()+90*86400000)fail(400,'Choose a collection time within the next 90 days.','collection_at');
  if(!Array.isArray(body.test_ids)||!body.test_ids.length||body.test_ids.length>30)fail(400,'Select 1–30 tests or packages.');
  const ids=[...new Set(body.test_ids.map(id))];
  const result=await tx(async c=>{
   await c.query('SELECT pg_advisory_xact_lock(hashtext($1))',[`${patientUser}:${key}`]);
   const prior=(await c.query('SELECT * FROM lab_bookings WHERE user_id=$1 AND request_key=$2',[patientUser,key])).rows[0];if(prior)return prior;
   const a=(await c.query('SELECT * FROM lab_areas WHERE id=$1 AND is_active FOR SHARE',[area])).rows[0];if(!a)fail(409,'This area is unavailable.');
   const tests=(await c.query('SELECT * FROM lab_tests WHERE id=ANY($1::bigint[]) AND is_active AND is_published FOR SHARE',[ids])).rows;
   if(tests.length!==ids.length)fail(409,'A selected test is unavailable. Refresh and select again.');
   if(collectionMode==='home'){
    const noHome=tests.find(t=>t.home_collection===false);
    if(noHome)fail(400,`Yeh service home available nahi hai "${noHome.name}" ke liye. Kripya nearest diagnostic lab me jaakar test karwayen.`);
   }
   const collectionFee=collectionMode==='lab'?0:Number(a.collection_fee);
   const total=(tests.reduce((sum,t)=>sum+Math.round(Number(t.price)*100),Math.round(collectionFee*100)))/100;
   const b=(await c.query('INSERT INTO lab_bookings(user_id,request_key,patient_name,phone,address,area_id,collection_at,total,collection_fee,collection_mode) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *',[patientUser,key,name,phone,address,area,when,total,collectionFee,collectionMode])).rows[0];
   for(const t of tests)await c.query('INSERT INTO lab_booking_items(booking_id,test_id,name,price) VALUES($1,$2,$3,$4)',[b.id,t.id,t.name,t.price]);
   await event(c,b.id,req.user.id,'confirmed',collectionMode==='lab'?'Booking confirmed (Lab Visit - No Home Collection Charges). Pay at lab.':'Booking confirmed. Cash on collection.');return b;
  });res.status(201).json(result);
 }));
 router.get('/bookings',route(async(req,res)=>{
  const r=await db.query(`SELECT b.*,a.name AS area_name,c.name AS collector_name,l.name AS laboratory_name,
   (SELECT json_agg(json_build_object('test_id',i.test_id,'name',i.name,'price',i.price,'sample_type',t.sample_type,'preparation',t.preparation,'turnaround_hours',t.turnaround_hours,'kind',t.kind,'home_collection',t.home_collection))
    FROM lab_booking_items i LEFT JOIN lab_tests t ON t.id=i.test_id WHERE i.booking_id=b.id) AS items,
   EXISTS(SELECT 1 FROM lab_reports r WHERE r.booking_id=b.id) AS has_report,
   (SELECT r.filename FROM lab_reports r WHERE r.booking_id=b.id LIMIT 1) AS report_filename,
   (SELECT r.uploaded_at FROM lab_reports r WHERE r.booking_id=b.id LIMIT 1) AS report_uploaded_at
   FROM lab_bookings b JOIN lab_areas a ON a.id=b.area_id LEFT JOIN lab_collectors c ON c.id=b.collector_id LEFT JOIN lab_laboratories l ON l.id=b.laboratory_id
   WHERE $1::boolean OR b.user_id=$2 OR b.collector_id=$3 OR b.laboratory_id=$4 ORDER BY b.created_at DESC LIMIT 500`,[!!req.user.isadmin,req.user.id,req.member.collector_id||null,req.member.laboratory_id||null]);res.json(r.rows);
 }));
 router.get('/bookings/:id/events',route(async(req,res)=>{await booking(db,req);res.json((await db.query('SELECT status,note,created_at FROM lab_events WHERE booking_id=$1 ORDER BY id',[req.params.id])).rows);}));
 router.post('/bookings/:id/assign',admin,route(async(req,res)=>{
  const result=await tx(async c=>{
   const b=await booking(c,req,true);if(!['confirmed','assigned'].includes(b.status))fail(409,'Only uncollected bookings can be assigned.');
   const collector=id(req.body.collector_id),lab=id(req.body.laboratory_id);
   if(!(await c.query('SELECT 1 FROM lab_collectors WHERE id=$1 AND area_id=$2 AND is_active',[collector,b.area_id])).rowCount)fail(400,'Choose an active collector serving this area.');
   if(!(await c.query('SELECT 1 FROM lab_laboratories WHERE id=$1 AND is_active',[lab])).rowCount)fail(400,'Choose an active lab.');
   const cd=amount(req.body.collector_due??0),ld=amount(req.body.lab_due??0);if(cd+ld>Number(b.total))fail(400,'Settlements cannot exceed the booking total.');
   const updated=(await c.query("UPDATE lab_bookings SET collector_id=$2,laboratory_id=$3,status='assigned',collector_due=$4,lab_due=$5 WHERE id=$1 RETURNING *",[b.id,collector,lab,cd,ld])).rows[0];
   await event(c,b.id,req.user.id,'assigned','Collector and laboratory assigned. Notification sent to collector.');return updated;
  });res.json(result);
 }));
 router.post('/bookings/:id/status',route(async(req,res)=>{
  res.json(await tx(async c=>{
   const b=await booking(c,req,true),next=req.body.status;
   if(!transitions[b.status]?.includes(next) || next==='assigned')fail(409,'This status change is not allowed.');
   const collector=req.member.collector_id && String(req.member.collector_id)===String(b.collector_id);
   const lab=req.member.laboratory_id && String(req.member.laboratory_id)===String(b.laboratory_id);
   const owner=String(b.user_id)===String(req.user.id);
   if(!req.user.isadmin && !(next==='collected' && collector) && !(['received','processing','report_ready'].includes(next)&&lab) && !(next==='cancelled'&&owner))fail(403,'This action is not available for your role.');
   if(['collected','received'].includes(next) && req.body.barcode!==b.barcode)fail(400,'Scan or enter the matching sample barcode.');
   if(next==='report_ready' && !(await c.query('SELECT 1 FROM lab_reports WHERE booking_id=$1',[b.id])).rowCount)fail(409,'Upload a PDF report first.');
   const defaultNotes = {
    collected: 'Sample collected from patient. Labelled with barcode. Notification sent to lab for intake.',
    received: 'Sample received at diagnostic lab. Barcode scanned and patient details verified.',
    processing: 'Tests running under standard NABL-compliant diagnostic procedures.',
    report_ready: 'Report verified and released. Automatic notification sent to patient via SMS/WhatsApp/App.',
    cancelled: 'Booking cancelled.'
   };
   const note=req.body.note?text(req.body.note,1000):(defaultNotes[next]||'');
   if(next==='cancelled' && Number(b.paid_amount)>0)fail(409,'Ask the administrator to record a refund before cancellation.');
   const r=(await c.query('UPDATE lab_bookings SET status=$2 WHERE id=$1 RETURNING *',[b.id,next])).rows[0];await event(c,b.id,req.user.id,next,note);return r;
  }));
 }));
 router.put('/bookings/:id/report',route(async(req,res)=>{
  const bytes=pdfContent(req.body.content);
  res.json(await tx(async c=>{
   const b=await booking(c,req,true);
   if(!req.user.isadmin && (!req.member.laboratory_id || String(req.member.laboratory_id)!==String(b.laboratory_id)))fail(403,'Laboratory access required.');
   if(b.status!=='processing')fail(409,'Reports can be uploaded only while processing.');
   const name=text(req.body.filename,150).replace(/[^a-zA-Z0-9._-]/g,'_');
   await c.query('INSERT INTO lab_reports(booking_id,filename,content,uploaded_by) VALUES($1,$2,$3,$4) ON CONFLICT(booking_id) DO UPDATE SET filename=$2,content=$3,uploaded_by=$4,uploaded_at=now()',[b.id,name,bytes,req.user.id]);
   await event(c,b.id,req.user.id,b.status,`Digital report (${name}) uploaded. Ready for final verification and release.`);return {success:true};
  }));
 }));
 router.get('/bookings/:id/report',route(async(req,res)=>{
  const b=await booking(db,req);
  const staff=req.user.isadmin || (req.member.laboratory_id && String(req.member.laboratory_id)===String(b.laboratory_id));
  if(!staff && (String(b.user_id)!==String(req.user.id)||b.status!=='report_ready'))fail(403,'Report is not available.');
  const r=(await db.query('SELECT filename,content FROM lab_reports WHERE booking_id=$1',[b.id])).rows[0];if(!r)fail(404,'Report not uploaded yet.');
  res.set({'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${r.filename}"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}).send(r.content);
 }));
 router.post('/bookings/:id/payment',admin,route(async(req,res)=>{
  res.json(await tx(async c=>{
   const b=await booking(c,req,true),paid=amount(req.body.paid_amount);
   if(paid>Number(b.total) || b.status==='cancelled')fail(400,'Invalid payment for this booking.');
   if(paid<Number(b.paid_amount) && (b.collector_settled || b.lab_settled))fail(409,'Settled bookings require reconciliation before refund.');
   const note=text(req.body.note,500);
   const r=(await c.query('UPDATE lab_bookings SET paid_amount=$2 WHERE id=$1 RETURNING *',[b.id,paid])).rows[0];
   await event(c,b.id,req.user.id,b.status,`Payment recorded: INR ${paid}. ${note}`);return r;
  }));
 }));
 router.post('/bookings/:id/settle',admin,route(async(req,res)=>{
  const party=req.body.party;if(!['collector','lab'].includes(party))fail(400,'Choose a settlement party.');
  res.json(await tx(async c=>{
   const b=await booking(c,req,true);if(b.status!=='report_ready' || Number(b.paid_amount)<Number(b.total))fail(409,'Complete the booking and collect payment before settlement.');
   if(b[party+'_settled'])fail(409,'Already settled.');
   const note=text(req.body.note,500);
   await c.query(`UPDATE lab_bookings SET ${party}_settled=true WHERE id=$1`,[b.id]);await event(c,b.id,req.user.id,b.status,`${party} settlement recorded: INR ${b[party+'_due']}. ${note}`);return {success:true};
  }));
 }));
 router.use((error,req,res,next)=>{if(res.headersSent)return next(error);const status=error.status || (['23503','23514','23505'].includes(error.code)?400:500);if(status>=500)console.error('Lab API:',error.code||error.message,error.stack||'');res.status(status).json({message:error.status?error.message:status===400?'Check the selected records and values.':'Lab service could not complete the request.',...(error.field?{field:error.field}:{})});});
 return router;
}
function createDiagnosticTestsRouter(db) {
 const router=express.Router();
 const route=fn=>async(req,res,next)=>{try{await fn(req,res);}catch(e){next(e);}};
 router.get('/sample-types',route(async(req,res)=>{
  const r=await db.query(`SELECT st.id,st.name,st.name AS sample_type,st.description,COUNT(t.id)::integer AS test_count
   FROM lab_sample_types st
   JOIN lab_tests t ON (t.sample_type_id=st.id OR LOWER(TRIM(t.sample_type))=LOWER(TRIM(st.name)))
   WHERE st.is_active AND t.is_active AND t.is_published
   GROUP BY st.id,st.name,st.description
   ORDER BY st.name`);
  res.json({sample_types:r.rows});
 }));
 router.get('/',route(async(req,res)=>{
  const conditions=['t.is_active','t.is_published'];
  const params=[];
  if(req.query.sampleTypeId && String(req.query.sampleTypeId).trim()){
   params.push(id(req.query.sampleTypeId));
   conditions.push(`(t.sample_type_id = $${params.length} OR LOWER(TRIM(t.sample_type)) = (SELECT LOWER(TRIM(name)) FROM lab_sample_types WHERE id = $${params.length}))`);
  }else if(req.query.sample_type && String(req.query.sample_type).trim() && String(req.query.sample_type).trim().toLowerCase()!=='all'){
   params.push(String(req.query.sample_type).trim());
   conditions.push(`(LOWER(TRIM(t.sample_type)) = LOWER(TRIM($${params.length})) OR LOWER(TRIM(st.name)) = LOWER(TRIM($${params.length})))`);
  }
  if(req.query.kind && ['test','package'].includes(String(req.query.kind).trim())){
   params.push(String(req.query.kind).trim());
   conditions.push(`t.kind = $${params.length}`);
  }
  if(req.query.search && String(req.query.search).trim()){
   params.push(`%${String(req.query.search).trim()}%`);
   conditions.push(`(t.name ILIKE $${params.length} OR t.includes ILIKE $${params.length})`);
  }
  const r=await db.query(`SELECT t.id,t.name,t.kind,t.price,COALESCE(st.name,t.sample_type) AS sample_type,t.sample_type_id,t.preparation,t.includes,t.turnaround_hours,t.home_collection,t.is_active,t.is_published
   FROM lab_tests t LEFT JOIN lab_sample_types st ON st.id=t.sample_type_id
   WHERE ${conditions.join(' AND ')} ORDER BY t.name`,params);
  res.json({tests:r.rows});
 }));
 router.get('/:id',route(async(req,res)=>{
  const testId=id(req.params.id);
  const r=await db.query('SELECT id,name,kind,price,sample_type,sample_type_id,preparation,includes,turnaround_hours,home_collection,is_active,is_published FROM lab_tests WHERE id=$1 AND is_active AND is_published',[testId]);
  if(!r.rows[0])fail(404,'Diagnostic test not found.');
  res.json({test:r.rows[0]});
 }));
 router.use((error,req,res,next)=>{if(res.headersSent)return next(error);const status=error.status||500;if(status>=500)console.error('Diagnostic Tests API:',error.code||error.message);res.status(status).json({message:error.status?error.message:'Diagnostic tests service could not complete the request.'});});
 return router;
}
module.exports={createLabRouter,createDiagnosticTestsRouter,transitions,validateMaster,pdfContent};
