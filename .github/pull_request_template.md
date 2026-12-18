<!-- Title: conventional commit ภาษาอังกฤษ เช่น fix(media-workspace): open Publish menu on first click · CU-id อยู่ในชื่อ branch ไม่ต้องใส่ใน title -->
<!-- เขียน body เป็นภาษาไทย ชื่อไฟล์ คำสั่ง และ identifier เป็นอังกฤษ · ใส่ label ws:* ของ Workspace ที่แตะ · เปิดเป็น Draft จนกว่าจะ verify บน layer ที่ผู้ใช้ใช้จริง (docs/agents/git-workflow.md) -->
<!-- ไม่ใส่บรรทัด "Generated with" หรือ Co-Authored-By · PR docs/build ล้วน: เหลือ Description + Verification + Docs ได้ -->

## 📝 รายละเอียด (Description)
<!-- 1–3 ประโยค: เดิมผู้ใช้เจออะไร PR นี้เปลี่ยนอะไร เพราะอะไร · bug ใส่บรรทัด "สาเหตุ:" -->

<!-- ตารางใส่เมื่อสิ่งที่ผู้ใช้เห็นหรือพฤติกรรมเปลี่ยน ไม่มีก็ลบ -->
| จุด | ก่อน | หลัง |
|---|---|---|
|  |  |  |

- Ticket: <ClickUp task url>   CU-<task id>
<!-- ไม่มี task → Ticket: N/A · หลาย task ใส่บรรทัดละอัน · มี PR คู่ฝั่ง Core → - คู่กับ Core: rdThunderThailand/Thunder_Core#<n> -->

## 🛠 สิ่งที่แก้ไข/เพิ่มเติม (Changes)
- [x] `path/to/file.ts` — แก้อะไร เพราะอะไร
<!-- มีเรื่องที่เลือกไปแล้วและ reviewer ควรรู้ → เพิ่ม **ตัดสินใจไว้:** ตามด้วย bullet -->

## ✅ ที่ verify แล้ว (Verification)
<!-- ใส่เฉพาะที่รันจริง ห้ามเขียนว่าผ่านถ้าไม่ได้รัน · บอกเครื่อง/environment และข้อมูลที่ใช้ -->
- `tsc --noEmit` ✅ · `eslint` ไฟล์ที่แก้ ✅
- เบราว์เซอร์ (<localhost:port → backend ไหน>, ข้อมูล <ชุดไหน>): <ลองอะไร ได้อะไร> ✅
- **ยังไม่ได้เทส:** <อะไร และเพราะอะไร> <!-- เทสครบทุก layer → "ไม่มี" -->

## 🧪 วิธีการทดสอบ (How to Test)
<!-- ขั้นตอนให้ reviewer ทำตาม คนละเรื่องกับ Verification อย่ารวมกัน · หรือชี้ไปไฟล์ UAT checklist -->
1. 

## ⚠️ ผลกระทบที่อาจเกิดขึ้น (Impact & Risks)
<!-- regression · migration · compatibility · security · performance · ไม่มีก็เขียน "ไม่มี" -->
- 

## 📸 Screenshots (optional)
<!-- optional: ใส่เมื่อ UI เปลี่ยนเท่านั้น ถ้า UI ไม่เปลี่ยนให้ลบหัวข้อนี้ทิ้ง ไม่ต้องเขียน "ไม่มี" (AI ข้ามได้เลย ประหยัด token) -->

## 📚 Docs
- [x] <doc ที่แก้: ADR / CONTEXT.md / plan / UAT checklist / docs/agents> <!-- หรือ "N/A — เหตุผล" (docs/agents/docs-sop.md) -->
