# Secondary School Management Suite — Setup, Security & Recovery Playbook

**Version:** `2.8.3` (Opinion Upgrade 1)  
**Hosting:** GitHub Pages (Zero-Build Static PWA)  
**Backend:** Supabase PostgreSQL + Auth + Private Storage (`school-assets`)

---

## 1. Exact SQL Migration Order (Fresh Setup or New Supabase Project)

Run these scripts **in exact order** inside **Supabase Dashboard → SQL Editor** whenever setting up a fresh database:

1. `sql/schema.sql` — Core tables (`schools`, `staff`, `classes`, `subjects`, `class_subject_map`, `timetables`, `students`, `tarij_overrides`, `res_exam_plans`, `res_marks`, `res_student_meta`), RLS policies, and `school-assets` private storage bucket policies.
2. `sql/phase7_finance.sql` — Finance & Dead Stock (`fin_grants`, `fin_bills`, `fin_donors`, `fin_transactions`, `fin_assets`, `fin_consumables`, `fin_reconciliations`).
3. `sql/phase8_ops.sql` — Daily Attendance, Class Notes & Principal Registers (`att_student_daily`, `att_holidays`, `att_staff_daily`, `cls_notes`, `prn_circulars`, `prn_meetings`, `prn_logs`).
4. `sql/phase8_5_patch.sql` — Performance, Notices, Visitors & Movement (`cls_performance`, `prn_notices`, `prn_visitors`, `prn_movements`).
5. `sql/phase9_v2_academic_staff.sql` — Divyang, Staff Leaves, Trainings & Auto-Proxy (`gr_divyang`, `staff_leaves`, `staff_trainings`, `tt_proxies`).
6. `sql/phase10_v2_committees_compoff.sql` — Comp-Off, SMC, Bal Samiti & PTA (`staff_comp_offs`, `smc_members`, `smc_meetings`, `smc_resolutions`, `smc_work_plan`, `bal_samitis`, `pta_meetings`).
7. `sql/phase11_v23_activities_omr.sql` — Annual Activities & OMR SnapGrade (`act_events`, `act_awards`, `omr_tests`, `omr_results`).
8. `sql/phase13_1_school_tours.sql` — Shala Pravas (`school_tours`).

> **Storage Check:** Confirm the private bucket **`school-assets`** exists under **Supabase → Storage** and that folder-level RLS restricts read/write strictly to `auth.uid()::text = (storage.foldername(name))[1]`.

---

## 2. Securing Your Live Supabase Project (2-Minute Lock)

Once your own school UDISE account is registered and verified:

1. Open **Supabase Dashboard → Authentication → Providers → Email**.
2. Toggle **OFF** *"Allow new users to sign up"* (or disable public sign-ups under **Authentication → Settings**).
3. **Why this matters:** Prevents unknown visitors on your public GitHub Pages URL from registering fake UDISE codes or consuming your free Supabase quota.
4. Whenever you intentionally want to onboard another school later, temporarily toggle sign-up ON, register that school, and toggle it back OFF.

---

## 3. Four Mandatory Live Verification Checks (Year-1 Trial)

Run these once before relying on the app for official records:

1. **Automated 11-Point Health Check:** Open **Settings → PIN, Sync, Backup & Year → `▶ Run All Tests`**. Confirm **11 / 11 PASS** (Result Blank/0/AB/0.5/Grades/Rank, GR Tarij, 31-July Age, Timetable Clash, Auto-Proxy, Finance 8/8, Ops 8/8, and Academic-Year Rollover).
2. **Dummy-UDISE Isolation Check (RLS Proof):** Temporarily register one dummy UDISE (School B), log in, and confirm it sees **0** students, **0** finance rows, and **0** photos from your real school (School A). Delete the dummy user from Supabase Auth afterward.
3. **Offline Airplane Mode Sync Check:** Turn on Airplane Mode on your phone, mark 1 attendance entry and 1 Principal note, confirm the top badge turns Offline, turn internet back on, tap **Sync**, and verify both records appear on PC.
4. **Real Printer & OMR Physical Check:**
   * Print 1 Gujarati PDF (GR / Marksheet / Cashbook) on your actual school printer and open 1 exported `.xlsx` in MS Excel to verify clean Gujarati rendering.
   * Test **20–30 physically printed OMR sheets** against manual checking across normal lighting, dim lighting, and photocopies before using camera OMR for formal marks.

---

## 4. Shared-PC Privacy Rule

* On your **personal locked phone/PC**, offline caching keeps morning operations instant.
* On any **shared computer** (computer lab / office PC), always exit using **Settings → `🧹 Wipe Cache & Logout (Shared PC)`**.
* Even on normal Logout, once pending cloud writes are `0`, `store.js` automatically wipes cached `localStorage` records and cached IndexedDB photos for that UDISE.

---

## 5. Five-Step Disaster Recovery Procedure

If records are ever accidentally deleted or corrupted:

1. **Do NOT panic or clear backups.** Locate your latest weekly `SchoolSuite_Backup_<UDISE>_YYYY-MM-DD.json` (or `PreRestore_Safety_*.json` / `SchoolSuite_YearArchive_*.json`).
2. Log in with the **exact matching UDISE code** (cross-UDISE restores are blocked automatically).
3. Go to **Settings → PIN, Sync, Backup & Year → `📤 Restore JSON Backup`** and select your backup file.
4. Review the confirmation preview (class count, student count, total rows, and ghost rows to clean) and confirm. A fresh `PreRestore_Safety_*.json` snapshot will auto-download before overwriting.
5. Check the **Green Verification Banner** confirming `Pending: 0` and matched row counts. If internet drops mid-restore (Amber banner), reconnect and tap **`🔄 Sync Cloud Now`** until the banner turns green.

---

## 6. External CDN Dependencies (Pinned Versions)

All external scripts in `index.html` are pinned to exact versions with `crossorigin="anonymous" referrerpolicy="no-referrer"`:
* `@supabase/supabase-js@2.49.1`
* `html2canvas@1.4.1`
* `jspdf@2.5.1`
* `xlsx@0.18.5`

*(Optional Year-2 Hardening: If adding Subresource Integrity `integrity="sha384-..."` attributes later, generate verified hashes directly from the exact live CDN URLs via `srihash.org` or `curl | openssl dgst -sha384 -binary | openssl base64 -A`—never enter unverified hashes.)*
