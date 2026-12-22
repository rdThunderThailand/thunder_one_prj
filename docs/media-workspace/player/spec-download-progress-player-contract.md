# Spec ส่งทีม Player: รายงานความคืบหน้าการดาวน์โหลดผ่าน heartbeat

- **สถานะ:** ข้อเสนอ รอทีม Player ยืนยัน (22 ธ.ค. 2026) ยังไม่มีฝั่งไหนเริ่มทำ
- **การ์ด:** https://app.clickup.com/t/14ynqxzr39f
- **เหตุผลที่เลือกแบบนี้:** `docs/adr/0141-download-progress-comes-from-the-player-heartbeat.md`

## ทำไปทำไม

หลังกด Publish ลูกค้าไม่รู้ว่าจอโหลดไฟล์ถึงไหนแล้ว เราจึงอยากแสดงแถบ % ในหน้า Program

ตอนนี้ Player Windows ส่ง `sync_status: "Downloading: 45%"` มาอยู่แล้ว แต่เป็น % ของไฟล์เดียว ถ้ามี 5 ไฟล์ เลขจะวิ่ง 0→100 ซ้ำ 5 รอบ และส่งแค่ทุก 60 วินาที จึงใช้ทำแถบรวมไม่ได้

## ขาส่ง: เพิ่ม `status.download`

`POST /api/core/v1/media/player/heartbeat` endpoint เดิม token เดิม field เดิมทุกตัวส่งเหมือนเดิม รวมถึง `sync_status`

```json
{
  "status": {
    "sync_status": "Downloading: 40%",
    "download": {
      "target_id": "a1b2c3d4-0000-4000-8000-000000000000",
      "files_done": 1,
      "files_total": 5,
      "current_file_percent": 40
    }
  }
}
```

ตัวอย่างนี้แสดงเฉพาะส่วนที่เกี่ยวข้อง หน้าเว็บจะแสดง (1 + 0.40) ÷ 5 = **28%**

| field | ชนิด | ความหมาย |
|---|---|---|
| `target_id` | uuid | `target_id` ของ slot ที่กำลังโหลด ค่าเดียวกับที่ใช้ ack |
| `files_done` | จำนวนเต็ม 0 ถึง `files_total` | ไฟล์ของ target นี้ที่พร้อมใช้แล้ว นับไฟล์ที่มีในเครื่องอยู่ก่อนด้วย |
| `files_total` | จำนวนเต็ม 1 ขึ้นไป | ไฟล์ทั้งหมดของ target นี้ นับ `media_asset_id` ที่ไม่ซ้ำ ไม่นับ slot ที่เป็นเว็บหรือ YouTube |
| `current_file_percent` | จำนวนเต็ม 0–100 | % ของไฟล์ที่กำลังโหลด ถ้าไม่รู้ขนาดไฟล์ให้ส่ง 0 |

กติกา:

1. ส่ง `download` เฉพาะตอนกำลังโหลดไฟล์จริง ถ้าไม่ได้โหลด หรือใช้ไฟล์ในเครื่องได้ครบ ให้ตัด key นี้ออก
2. ถ้ารอบเดียวโหลดหลาย target ให้รายงาน target ของไฟล์ที่กำลังโหลดอยู่
3. นับไฟล์เข้า `files_done` หลังตรวจ checksum ผ่านแล้ว จากนั้น `current_file_percent` เริ่มที่ 0 สำหรับไฟล์ถัดไป
4. ack (`downloading`, `playing`, `failed`) และ Publication Download Report ทำเหมือนเดิม `download` ใช้แสดงผลเท่านั้น ไม่ได้แปลว่าได้ไฟล์ครบ

## ขาตอบ: เพิ่ม `next_heartbeat_after_seconds`

```json
{
  "success": true,
  "data": {
    "profile_required": false,
    "next_heartbeat_after_seconds": 15
  }
}
```

field เดิมใน `data` อยู่ครบ Core จะตอบ 15 เมื่อรอบนั้นมี `download` และตอบ 60 เมื่อไม่มี

## จังหวะการส่ง

| ตอนไหน | ทำอะไร |
|---|---|
| ปกติ | ทุก 60 วินาทีเหมือนเดิม |
| เริ่มโหลดไฟล์แรกของรอบ | ส่งเพิ่ม 1 ครั้ง โดยสุ่มหน่วง 0–5 วินาที |
| กำลังโหลด | รอตาม `next_heartbeat_after_seconds` |
| ตัวเลขไม่ขยับจากครั้งก่อน | รอ 60 วินาที |
| ไม่มีค่าตอบกลับ (Core รุ่นเก่า) | ใช้ 60 วินาที |
| ส่งไม่สำเร็จ | รอ 60 วินาที **ห้าม retry ทันที** |

ให้จำกัดค่าที่รับมาไว้ที่ 10–300 วินาที กันค่าผิดปกติ

ที่ต้องระวังเรื่องความถี่เพราะ DB prod เครื่องเล็ก และถ้า heartbeat ขาดเกิน 5 นาที จอที่ทำงานปกติจะขึ้นว่าออฟไลน์

## จุดที่น่าจะต้องแก้ใน Player Windows

อ้างจากโค้ดชุดวันที่ 1 ธ.ค. 2026 ถ้ารุ่นล่าสุดเปลี่ยนไปแล้วให้ยึดของทีม

| ไฟล์ | งาน |
|---|---|
| `Models/PlayerApiContracts.cs` | เพิ่ม `download` ใน `PlayerHeartbeatStatus` และ `next_heartbeat_after_seconds` ใน `PlayerHeartbeatData` |
| `Services/SyncService.cs` | นับ `files_done` และ `files_total` ต่อ `target_id` |
| `Services/MediaDownloadService.cs` | ส่งต่อ % ของไฟล์ปัจจุบัน |
| `Services/HeartbeatService.cs`, `App.xaml.cs` | แนบ `download` และเปลี่ยนรอบเวลาจาก 60 ตายตัวเป็นตามตารางข้างบน |

## รุ่นเก่ากับใหม่ใช้ปนกันได้

| Player | Core | ผล |
|---|---|---|
| เก่า | ใหม่ | ทำงานเหมือนเดิม เว็บไม่แสดงแถบ |
| ใหม่ | เก่า | Core เก็บ `download` ไว้เฉยๆ Player ใช้ 60 วินาที |
| ใหม่ | ใหม่ | เห็นแถบ % |

ลำดับที่จะปล่อย: Core → เว็บ → Player

## ถือว่าเสร็จเมื่อ

- [ ] Program 5 ไฟล์ที่ไม่มีในเครื่อง: `files_done` เพิ่มจาก 0 ไปทีละไฟล์ ไม่ถอยหลัง
- [ ] มีในเครื่องแล้ว 3 จาก 5 ไฟล์: พอเริ่มโหลดไฟล์ที่ขาด `files_done` นับรวม 3 ไฟล์นั้นเมื่อผ่านการตรวจแล้ว
- [ ] มีครบทุกไฟล์อยู่แล้ว: ไม่ส่ง `download` และไม่ส่ง heartbeat เพิ่ม
- [ ] โหลดเสร็จ: heartbeat รอบถัดไปไม่มี `download` และกลับไป 60 วินาที
- [ ] เน็ตหลุดระหว่างโหลด: ไม่ยิง heartbeat ถี่ พอเน็ตกลับมาก็รายงานต่อ
- [ ] ต่อกับ Core ที่ไม่ตอบ `next_heartbeat_after_seconds`: ใช้ 60 วินาที

## คำถามถึงทีม Player

1. field และกติกาข้างบนทำได้ครบไหม มีข้อไหนติดบ้าง
2. Player Windows รุ่นล่าสุดยังส่ง `sync_status` และ ack `downloading` ทีละไฟล์แบบชุดวันที่ 1 ธ.ค. อยู่ไหม
3. Player Android ส่ง % อยู่หรือเปล่า และจะทำพร้อมกันหรือทำ Windows ก่อน
4. คาดว่าจะเข้ารุ่นไหน
