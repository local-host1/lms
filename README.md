# ClassPulse — Student Learning Progress & Class Management PWA

An Android-first, **100% offline-capable** Student Learning Progress & Class Management app built with **React + TypeScript + Vite + Tailwind CSS**, ready to install on Android Home Screen as a PWA or wrap into a native `.apk` using **Capacitor**.

## Key Features
- **4 Roles:**
  - **System Admin** (Default PIN: `1234`): Create Grades 1–12 classes, assign subjects & syllabus modes, manage teachers & student/parent profiles, backup/restore JSON database.
  - **Teacher** (Demo PINs: `1111` for Ms. Priya Sharma, `2222` for Mr. Daniel Brooks): 1-tap daily attendance, 3-mode Subject Syllabus Manager (`Unit → Chapter → Topic`, `Chapter → Topic`, or `Simple Checklist`), Assignments/Quizzes/Exams with auto-calculated Marks `%`, Letter Grades & Skill Mastery Levels, Private vs Shared teacher notes, CSV & printable report cards, and **Instant Student Offline QR Generator**.
  - **Student & Parent**: Scan Teacher's student-specific QR code (**100% offline, zero internet required**) using the camera or a saved QR image to view and accumulate progress charts, attendance, syllabus topics, grades, and shared teacher remarks locally on their phone. Supports multiple children per parent device.
- **Settings → Visual Style:** Switch live between **Material You**, **Colorful & Playful**, and **Minimal & Compact**, plus **Light / Dark / Auto** theme, **5 Accent Colors**, and **Grading Display Mode**.

## Running Locally on Android (VSCodroid)
```bash
cd /data/user/0/com.vscodroid/files/projects/classpulse
npm run dev
```
Then open `http://localhost:5173` in Chrome on your Android device (tap Chrome menu → **Add to Home screen** to install as a full-screen Android app).

## Packaging as a Native Android `.apk` (Later with Capacitor)
```bash
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init ClassPulse com.classpulse.app --web-dir dist
npx cap add android
npx cap sync android
# Open android/ in Android Studio to build the signed .apk
```
