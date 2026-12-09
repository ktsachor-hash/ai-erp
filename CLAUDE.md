# AI-ERP: פרויקט גמר בקורס אוטומציה (n8n)

עונים למשתמש בעברית. הדרישות המלאות: [docs/requirements.md](docs/requirements.md).
המטרה: פשוט ואלגנטי. **לכל צומת ב-workflow יש פתקית (sticky note) ברורה בעברית.**

## מבנה

- `build/build_workflows.py` הוא **מקור האמת**. הוא יוצר את `workflows/*.json`. לא עורכים JSON ידנית.
  אחרי כל שינוי: `python build/build_workflows.py`, ומכניסים לקומיט גם את ה-JSON.
- `templates/invoice.html` תבנית החשבונית. `docs/ai-electronics-faq.md` ו-`docs/policy-summary.md` מסמכי ה-RAG (WF6 קורא אותם).
- `dashboard.html` אפליקציית הניהול. מדברת רק עם WF13. `?demo` = נתונים בדויים בלי שרת.
  הנחיות העיצוב ב-`docs/requirements.md` (Claymorphism, `#ED5416`, AA, ת"י 5568). Userway רק בהדגמה; הסוד ב-sessionStorage בלבד.
- `docs/architecture.md` התרשים המלא, `docs/setup-live.md` מדריך חיבור חי, `docs/demo.md` תסריט הדגמה, `docs/gap-analysis.md` פערים מול הדרישות.
- `build/server_*.py` כלי בדיקה שרצים רק על שרת ה-n8n של המשתמש.

## ערכים פרטיים

ב-`workflows/` יש מצייני מקום: `OWNER_CHAT_ID`, `https://YOUR-CLUSTER.qdrant.io`, `DRIVE_FOLDER_ID`, `APP_SECRET_CRED_ID`.
הערכים האמיתיים נמצאים רק במחשב המשתמש (`build/local.json`, מחוץ ל-git), ושם הבנייה יוצרת `build/out/` לייבוא.
לא מכניסים לריפו מפתחות, Chat ID, כתובות שרת או אימייל אישי. הריפו עתיד להיות ציבורי.

## מצב (10.12.2026)

בנוי ונבדק על n8n 2.48.6: WF-Error, WF1, WF3, WF4a, WF4b, WF5, WF6, WF7, WF8.
**נכתבו בסביבת ענן ועוד לא נבדקו חי:** WF9 (12 צמתים), WF13 (10 צמתים), `dashboard.html` (נבדק בדפדפן מול שרת מדומה בלבד).
שומרים על רמת הסיבוך הנמוכה ביותר שעומדת בדרישות: לא מוסיפים צמתים או פיצ׳רים שהדרישות לא מבקשות.
כל ה-workflows כרגע **לא מפורסמים**. Airtable ו-Qdrant מוגדרים. 8 מוצרי דמו.
סטטוסים בחשבוניות: Queued, Invalid, Issued, PdfError, Paid (מסמנים ידנית ב-Airtable).
טבלאות חדשות שצריך ליצור ב-Airtable: Customers, Orders (שדות ב-README). WF13 פונה אליהן ול-Tasks לפי **שם** הטבלה.

## נשאר

הכול לפי `docs/setup-live.md`: טבלאות Customers ו-Orders, credential ל-WF13, ייבוא ובדיקה חיה של WF9 ו-WF13, פרסום,
צילומי n8n, GitHub Pages, ופרטי איש קשר ו-Userway ב-`dashboard.html`. הפירוט ב-`docs/gap-analysis.md`.

## מה אפשר בסביבת ענן

אין גישה ל-n8n, ל-Airtable או ל-Qdrant. כותבים קוד ומוודאים שהבנייה רצה וה-JSON תקין.
מסמנים בבירור מה **לא נבדק חי**. ייבוא, בדיקות, Publish וצילומי מסך נעשים אחר כך במחשב המשתמש.
