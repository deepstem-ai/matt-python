# ใช้ deepdistrict.si เป็นที่อยู่เว็บ (Cloudflare ฟรี) — ช่องที่อยู่เป็น deepdistrict.si ตลอด

ผลลัพธ์: คนเปิด `deepdistrict.si` หรือ `www.deepdistrict.si` จะเห็นเว็บ DeepDistrict และช่องที่อยู่เป็น
**https://deepdistrict.si** ตลอด (เข้าสู่ระบบหลังบ้านได้ปกติ) · ฟรี · ทำครั้งเดียว ประมาณ 15 นาที + รอ DNS

เว็บจริงยังทำงานอยู่ที่ PythonAnywhere เหมือนเดิม — Cloudflare เป็นแค่ "ประตูหน้า" ที่รับคนเข้าเว็บด้วยชื่อ deepdistrict.si
อีเมล @deepdistrict.si ยังใช้ได้เหมือนเดิม

---

## ขั้นที่ 1 · สมัคร Cloudflare และเพิ่มโดเมน (5 นาที)

1. เปิด **https://dash.cloudflare.com/sign-up** → ใส่อีเมลและรหัสผ่าน → ยืนยันอีเมล
2. หน้าแรกกด **Add a domain** (หรือ **Onboard a domain**) → พิมพ์ `deepdistrict.si` → เลือก **Quick scan for DNS records** → **Continue**
3. เลือกแผน **Free** ($0) ด้านล่างสุด → **Continue**
4. หน้า **Review DNS records** (รายการที่ Cloudflare คัดลอกมาจาก Namecheap):
   - **ลบ** (ปุ่ม Delete / Edit → Delete) แถวที่ชื่อ `deepdistrict.si` หรือ `@` ชนิด **A** และแถว `www` ชนิด **CNAME** หรือ **A**
     (เป็นของหน้าว่างเดิมของ Namecheap)
   - **เก็บไว้ทุกแถวที่เป็น MX และ TXT** (อีเมล) — ต้องมี MX `mx1.privateemail.com` และ `mx2.privateemail.com`
     ถ้าไม่มี กด **Add record** → Type **MX** · Name `@` · Mail server `mx1.privateemail.com` · Priority `10` แล้วทำอีกแถว `mx2.privateemail.com` Priority `10`
   - กด **Continue to activation**

## ขั้นที่ 2 · ชี้โดเมนไปที่ Cloudflare (ใน Namecheap · 2 นาที)

1. Cloudflare จะแสดง **nameserver 2 ชื่อ** เช่น `ada.ns.cloudflare.com` และ `bob.ns.cloudflare.com` (ของคุณจะต่างไป) → คัดลอกไว้
2. เข้า **namecheap.com** → **Domain List** → แถว `deepdistrict.si` → **Manage**
3. หัวข้อ **NAMESERVERS** → เปลี่ยนจาก Namecheap BasicDNS เป็น **Custom DNS** → วางชื่อแรกในช่องที่ 1 ชื่อที่สองในช่องที่ 2 → กด **✓** สีเขียว
4. กลับไปที่ Cloudflare → กด **Check nameservers now**
5. รอจนได้อีเมลจาก Cloudflare ว่า **"deepdistrict.si is now active"** (ปกติ 10 นาที – ไม่กี่ชั่วโมง โดเมน .si บางครั้งถึง 24 ชม.)

## ขั้นที่ 3 · วางโค้ดประตูหน้า (Worker · 5 นาที)

1. Cloudflare เมนูซ้าย → **Compute (Workers)** → **Workers & Pages** → **Create** → **Start with Hello World!**
2. ตั้งชื่อ `deepdistrict-site` → **Deploy**
3. กด **Edit code** → ในกล่องโค้ด กด `Ctrl + A` แล้ว `Delete` → วางโค้ดจากไฟล์
   `_files\deepdistrict-web\tools\cloudflare\worker.js` ในชุด Kit (เปิดด้วย Notepad → `Ctrl + A` → `Ctrl + C`) → กด **Deploy**
4. กลับไปหน้า Worker `deepdistrict-site` → แท็บ **Settings** → **Domains & Routes** → **+ Add** → **Custom domain** → พิมพ์ `deepdistrict.si` → **Add domain**
5. ทำข้อ 4 อีกครั้งด้วย `www.deepdistrict.si`
   (ถ้าขึ้นว่ามี DNS record อยู่แล้ว ให้ไปที่ **DNS → Records** ลบแถว `deepdistrict.si` / `www` ที่เป็น A, AAAA หรือ CNAME แล้วทำใหม่ — อย่าลบ MX/TXT)

## ขั้นที่ 4 · ตรวจ

- เปิด **https://deepdistrict.si** → เห็นเว็บ DeepDistrict และช่องที่อยู่ยังเป็น deepdistrict.si
- เปิด **https://www.deepdistrict.si** → ไปที่ https://deepdistrict.si เอง
- เปิด **https://deepdistrict.si/admin/** → เข้าสู่ระบบด้วยอีเมลและรหัสผ่านเดิม
- ใบรับรอง HTTPS ทำให้เองฟรี อาจใช้เวลา 5–15 นาทีหลังขั้นที่ 3

## ถ้ามีปัญหา

| อาการ | ทำอย่างไร |
|---|---|
| ยังเห็นหน้าว่างของ Namecheap | ขั้นที่ 2 ยังไม่มีผล รอให้ Cloudflare ส่งอีเมล "is now active" |
| "This site can't be reached" / ใบรับรองไม่ถูกต้อง | รอ 15 นาทีหลังขั้นที่ 3 · ตรวจว่าเพิ่ม Custom domain ทั้ง 2 ชื่อแล้ว |
| Error 1101 / 1102 | เปิด Worker → Edit code → ตรวจว่าวางโค้ดครบทั้งไฟล์ → Deploy |
| อีเมล @deepdistrict.si รับไม่ได้ | Cloudflare → DNS → Records ต้องมี MX `mx1.privateemail.com` และ `mx2.privateemail.com` |

หมายเหตุ: ลิงก์ตัวตั้งเวลา (cron-job.org) และอัปเดตเว็บด้วยเมนู 7/8 ใช้ได้เหมือนเดิม ไม่ต้องเปลี่ยน
