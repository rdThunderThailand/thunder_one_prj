# Runbook — ซ้อม backfill verdict บน thunder_qa (การ์ด #292)

การ์ด: https://app.clickup.com/t/14ynqxzn8f9 · แผนหลัก: `plan-upload-throughput.md` หัวข้อ Backfill
เขียน 2026-12-08 · ทุกขั้นที่เขียนลง prod = **R0** ต้องอนุมัติทีละขั้น (thunder_qa อยู่บน prod DB `sfiefevtxalqjizdkcsw`)

## จะพิสูจน์อะไร

| # | คำถาม | ดูจาก |
|---|---|---|
| P1 | ไฟล์ต้นฉบับ `44e04e67` ล้มบน testwindow เหมือนเครื่องลูกค้าไหม | `playback_logs` ช่วงก่อนแปลง |
| P2 | ตั้ง `processing` แล้ว จอยังเล่นต้นฉบับต่อ ไม่ดับ | ดูจอ + log |
| P3 | Rendition ติดตั้งระหว่างที่กำลังเล่น จอสลับไปเล่นได้ | ดูจอ + job `done` |
| P4 | หลังแปลง ไม่ล้ม | `playback_logs` หลังติดตั้ง |
| P5 | rollback แล้วจอกลับไปเล่นต้นฉบับ | ดูจอ + log |

P1 ไม่ reproduce → P4 พิสูจน์ไม่ได้ (testwindow เป็น Windows build 17763 ส่วนเครื่องที่ล้มเป็น 26300) แต่ P2, P3, P5 ยังได้ผล

## ข้อมูลที่ใช้ (query อ่านอย่างเดียว 2026-12-08)

| | ค่า |
|---|---|
| tenant `thunder_qa` | `ab253896-095e-46fe-b7f1-1f5a620d2487` · storage prefix `videos/THUNDER_QA/` |
| เครื่อง | `testwindow 1` = `61922b9e-0c5c-41ac-bd4d-1f7138ea691f` · online · Windows 10.0.17763 (`testwindow 2` offline ตั้งแต่ 30 พ.ย.) |
| ไฟล์ต้นทาง | asset `5dd89f90-6bc8-4a70-ab64-01f8c199b328` · file `44e04e67-ab8f-50b3-8b13-1e080db363b1` · `media/videos/siam-franchise-ea03/44e04e67-ab8f-50b3-8b13-1e080db363b1.mp4` · 702,404 bytes · 15 s · tenant ลูกค้า `2a3846fe-…` |
| อาการบนเครื่องลูกค้า | "55296 Vendi Suwannabhumi" Windows 10.0.26300 · 29 ต.ค.–4 พ.ย. ล้ม 796/6,517 (12.2%) `playback_stalled` · เครื่องเงียบตั้งแต่ 4 พ.ย. |

## กลไกที่อ้างอิง (Core `origin/main`)

- `media_job_poll` ส่ง `COALESCE(ma.rendition_storage_key, …, f.storage_key)` และไม่กรองตาม `ma.status` → ระหว่าง `processing` จอยังเล่นต้นฉบับ
- cron `/api/core/v1/media/transcode/sweep` รันทุกนาที: claim → encode → `media_transcode_finalize(p_allow_active_swap => false)`
- `finalize`: ถ้า asset เป็น `ready` และ on air → รอเป็น `ready_to_install` · ถ้าเป็น `processing` → ติดตั้งทันทีแม้ on air → `status = 'ready'` + ใส่ `rendition_storage_key`
- rollback: ล้าง `rendition_storage_key` / `rendition_checksum` → poll กลับไปส่งต้นฉบับ

## ขั้นตอน

ตัวแปร: `:qa = 'ab253896-095e-46fe-b7f1-1f5a620d2487'` · `:new_file` และ `:qa_asset` ได้จากขั้นก่อนหน้า

### 0. ตัดสินใจก่อนเริ่ม
- [ ] owner โอเคไหมที่จะก๊อปไฟล์โปรโมชันของลูกค้า (Vendi, 15 วินาที) เข้า tenant ทดสอบ ถ้าไม่โอเค ซ้อมได้แค่ P2/P3/P5 ด้วยไฟล์ High ที่ทำเอง

### 1. ก๊อปไฟล์เข้า thunder_qa — R0 (Storage)
Storage API copy (header `apikey: <service key>` ไม่ใช่ Bearer — กับดักในข้อ §6):
```
POST https://sfiefevtxalqjizdkcsw.supabase.co/storage/v1/object/copy
{"bucketId":"media","sourceKey":"videos/siam-franchise-ea03/44e04e67-ab8f-50b3-8b13-1e080db363b1.mp4",
 "destinationKey":"videos/THUNDER_QA/<new_file>.mp4"}
```
`<new_file>` = uuid ใหม่ (`gen_random_uuid()`) ใช้เป็นทั้งชื่อไฟล์และ `files.id`

### 2. สร้างแถว files + register แบบไม่มี verdict (เหมือน Aurora) — R0 (DB)
```sql
BEGIN;
INSERT INTO public.files (id, tenant_id, module_key, bucket_name, storage_key, original_filename,
       stored_filename, file_extension, mime_type, file_size_bytes, checksum, visibility, status)
SELECT :new_file, :qa, f.module_key, f.bucket_name, 'videos/THUNDER_QA/' || :new_file || '.mp4',
       'zz-r292-44e04e67.mp4', :new_file || '.mp4', f.file_extension, f.mime_type, f.file_size_bytes,
       f.checksum, f.visibility, f.status
FROM public.files f WHERE f.id = '44e04e67-ab8f-50b3-8b13-1e080db363b1';
SELECT public.media_video_register(:qa, :new_file, 'zz-r292 44e04e67 (rehearsal)', 15);
-- ต้องได้ status = 'ready' และไม่มีแถวใน media_transcode_jobs ของ asset นี้
COMMIT;
```
จด `media_asset_id` ที่ได้เป็น `:qa_asset`

### 3. Publish ลง testwindow 1 — ทำผ่าน UI (คนทำ)
login thunder_qa บน app.thunderone.asia → Approve asset `zz-r292 …` (ถ้าต้อง) → Playlist `zz-r292-playlist` (มีไฟล์นี้ไฟล์เดียว) → Program `zz-r292` → Channel `testwindow 1` → เริ่มตอนนี้ → Publish
- ถ้า testwindow 1 มี Program อื่นที่ Active อยู่ ให้ตั้ง priority High

### 4. วัดก่อนแปลง (P1) — อ่านอย่างเดียว · รอ ~1 ชั่วโมง
คลิป 15 วินาที วนประมาณ 240 ครั้ง/ชั่วโมง ถ้าล้ม 12% แบบเครื่องลูกค้าจะเห็นประมาณ 29 ครั้ง
```sql
SELECT outcome, failure_reason, count(*), min(played_at), max(played_at)
FROM media_core.playback_logs WHERE media_asset_id = :qa_asset GROUP BY 1, 2;
```

### 5. Probe ไฟล์หา verdict — ต้องขออนุญาตดาวน์โหลด (702 KB)
ดาวน์โหลดไฟล์ลง scratchpad แล้วรัน `probeMp4` ของ Core (`src/lib/media-codec/probe.ts`) ได้ JSON เช่น
`{"code":"unsupported_profile","codec":"h264","profile":"High",…,"predicate_set":…}` (ค่าจริงจาก probe ห้ามเดา)

### 6. Backfill asset นี้ระหว่างที่กำลังเล่น (P2, P3) — R0 (DB)
```sql
BEGIN;
UPDATE media_core.media_assets
SET status = 'processing', codec = 'h264',
    metadata = metadata || jsonb_build_object('probe_verdict', :verdict::jsonb)
WHERE id = :qa_asset AND tenant_id = :qa AND status = 'ready' AND rendition_storage_key IS NULL;
-- ต้อง 1 แถว ไม่ใช่ → ROLLBACK
INSERT INTO media_core.media_transcode_jobs (asset_id) VALUES (:qa_asset);
COMMIT;
```
ดูทุกนาที (อ่านอย่างเดียว) จน job `done`:
```sql
SELECT j.status, j.attempt, j.error, j.updated_at, ma.status, ma.rendition_storage_key IS NOT NULL AS has_rendition,
       ma.metadata ->> 'rendition_completed_at' AS installed_at
FROM media_core.media_transcode_jobs j JOIN media_core.media_assets ma ON ma.id = j.asset_id
WHERE j.asset_id = :qa_asset ORDER BY j.created_at DESC LIMIT 1;
```
ระหว่างรอ: จอต้องเล่นต่อไม่ดับ (P2) · หลัง `done`: จอโหลดไฟล์ใหม่แล้วเล่นต่อ (P3)

### 7. วัดหลังแปลง (P4) — อ่านอย่างเดียว · รอ ~1 ชั่วโมง
query ข้อ 4 โดยเพิ่ม `AND played_at > :installed_at` · ผ่าน = ไม่มี `failed`

### 8. ซ้อม rollback (P5) — R0 (DB)
จด `rendition_storage_key` และ `rendition_checksum` ก่อน แล้ว:
```sql
UPDATE media_core.media_assets
SET rendition_storage_key = NULL, rendition_checksum = NULL
WHERE id = :qa_asset AND tenant_id = :qa;
```
ผ่าน = จอกลับไปเล่นต้นฉบับ (ถ้า P1 ล้ม log จะกลับมาล้มอีก) · ใส่สองค่าที่จดไว้กลับคืนเพื่อจบในสภาพแปลงแล้ว

### 9. จบ
- End Program `zz-r292` ผ่าน UI · ไฟล์ `zz-r292 …` เก็บไว้ใน thunder_qa (fixture ของ tenant ทดสอบ ไม่ลบ การลบ = R0)
- คอมเมนต์ผล P1–P5 ในการ์ด #292

## บันทึกการทำ

- **2026-12-08 ขั้น 1 ✅** copy ผ่าน supabase-js (`storage.from('media').copy`) · REST `/object/copy` ด้วย `apikey` อย่างเดียวได้ 400 `headers must have required property 'authorization'` · ปลายทาง `videos/THUNDER_QA/2b8f858b-94d8-4b92-9495-10cd6c523ede.mp4` 702,404 bytes `video/mp4`
- **2026-12-08 ขั้น 2 ✅** `:new_file = 2b8f858b-94d8-4b92-9495-10cd6c523ede` · `:qa_asset = 12e1bd90-fa92-44f8-84fa-2157f3f601f3` · title `zz-r292 44e04e67 (rehearsal)` · `status = ready` · `approval_status = approved` (ได้มาเอง) · `metadata = {}` · `codec = null` · ไม่มี transcode job → สภาพเดียวกับไฟล์ของลูกค้า
- **2026-12-08 ขั้น 3 ✅** owner publish ผ่าน UI · `media_asset_on_air = true` · log แรก 06:53:13 UTC (13:53 ICT) · ขั้น 4 วัดถึงประมาณ 07:53 UTC
- **2026-12-08 ขั้น 4 ✅ (P1 ❌ ไม่ reproduce)** 06:53–07:34 UTC (41 นาที) เล่น 164 ครั้ง ล้ม 0 · avg `duration_played_seconds` 13.0 · ถ้าล้ม 12.2% แบบเครื่องลูกค้า ควรเห็นประมาณ 20 ครั้ง (โอกาสได้ 0 ≈ 5×10⁻¹⁰) → testwindow (Windows 10.0.17763) เล่นไฟล์ High นี้ได้ อาการน่าจะผูกกับเครื่อง/build ของ Vendi (10.0.26300) · P4 พิสูจน์บน thunder_qa ไม่ได้ · หมายเหตุ query ที่กรองแค่ `media_asset_id` ชน statement timeout ให้กรอง `device_id` + `played_at` ด้วย
- **2026-12-08 ขั้น 5 ✅** ดาวน์โหลดสำเนาใน thunder_qa (702,404 bytes) ลง scratchpad แล้วรัน `probeMp4` จาก Core `origin/main` → `:verdict = {"code":"unsupported_profile","codec":"h264","profile":"High","profile_idc":100,"constraint_flags":0,"predicate_set":1}`

- **2026-12-08 ขั้น 6 ✅** enqueue 07:38:10 UTC (job `89c4628a-9e94-43df-8ad9-ddde2bf10982`) → `done` 07:38:42 (32 วินาที, attempt 1) · ติดตั้งระหว่าง on air ตามคาด (asset เป็น `processing`) · `rendition_storage_key = videos/renditions/12e1bd90-…-89c4628a-…-1.mp4` · `rendition_checksum = sha256:be8e6ecd…26e9` · `metadata.rendition_recipe = cb-1080p30-v2` (คอลัมน์ `media_transcode_jobs.recipe` เป็น null เพราะใส่เฉพาะ job ที่ค้างจาก v1) · log: ก่อนติดตั้งเล่นล่าสุด 07:38:41.9 หลังติดตั้งเล่นแรก 07:38:56.9 = ห่างเท่ารอบปกติ 15 วินาที ไม่มีช่วงหาย · 07:30–07:41 เล่น 44 ครั้ง ล้ม 0 · **DB ไม่บอกว่าเครื่องเล่นไฟล์ไหน** (log ไม่มี storage key) P3 ฝั่งจอต้องยืนยันด้วยตา

## ผล
| | ผล | หลักฐาน |
|---|---|---|
| P1 | ❌ ไม่ reproduce | 164 ครั้ง ล้ม 0 บน Windows 10.0.17763 (ลูกค้า 10.0.26300 ล้ม 12.2%) |
| P2 | ✅ | log ต่อเนื่องทุก 15 วินาทีตลอดช่วง `processing` + owner ดูจอไม่เห็นผิดปกติ |
| P3 | ✅ (มีข้อจำกัด) | ติดตั้งระหว่าง on air ใน 32 วินาที log ไม่มีช่องว่าง owner ไม่เห็นกระตุก · ยังไม่ได้ยืนยันว่าเครื่องโหลด Rendition แล้ว (DB ไม่เก็บ และภาพเหมือนเดิม) |
| P4 | ⏭️ วัดไม่ได้ | P1 ไม่ reproduce · ต้องวัดบนเครื่องลูกค้าหลัง backfill จริง |
| P5 | ✅ (มีข้อจำกัด) | rollback 07:48:44 UTC: log ต่อเนื่อง (07:48:41 → 07:48:56) 12 ครั้งล้ม 0 · ใส่ค่ากลับ 07:52:03 · ข้อจำกัดเดียวกับ P3: ยังไม่ได้ยืนยันว่าเครื่องสลับไฟล์จริง |

## สรุปสำหรับ backfill บน prod
- กลไกตั้ง `processing` + insert job ใช้ได้ตามที่ออกแบบ: ไฟล์ 15 วินาทีแปลง 32 วินาที ติดตั้งระหว่าง on air ไม่ทำให้ log ขาด
- rollback ด้วย SQL บรรทัดเดียวใช้ได้ และใส่ค่ากลับได้ (ไฟล์ Rendition ยังอยู่ใน Storage)
- ยังไม่รู้: เครื่องลูกค้าหายล้มหลังแปลงไหม (P4) → ดู `playback_logs` บนเครื่องลูกค้าหลังไฟล์แรกตามแผน
- query `playback_logs` บน prod ต้องกรอง `device_id` + `played_at` ไม่งั้น timeout
- นับ recipe จาก `metadata.rendition_recipe` ไม่ใช่ `media_transcode_jobs.recipe`

## ค้างอยู่ (owner)
- ขั้น 9: End Program `zz-r292` ผ่าน UI · ไฟล์ `zz-r292 …` เก็บไว้ใน thunder_qa
