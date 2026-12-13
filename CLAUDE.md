# AI-ERP: פרויקט גמר בקורס אוטומציה (n8n)

עונים למשתמש בעברית. הדרישות המלאות: [docs/requirements.md](docs/requirements.md).
המטרה: פשוט ואלגנטי. **לכל צומת ב-workflow יש פתקית (sticky note) ברורה בעברית.**

## מבנה

- `build/build_workflows.py` הוא **מקור האמת**. הוא יוצר את `workflows/*.json`. לא עורכים JSON ידנית.
  אחרי כל שינוי: `python build/build_workflows.py`, ומכניסים לקומיט גם את ה-JSON.
- סידור הקנבס (מיקומים, גודל פתקיות) נשמר ב-`build/layout.json` ומנצח את המיקומים שבסקריפט.
  אחרי סידור בעורך של n8n: לייצא ולהריץ `python build/pull_layout.py <תיקיית הייצוא>`.
- `templates/invoice.html` תבנית החשבונית. `docs/ai-electronics-faq.md` ו-`docs/policy-summary.md` מסמכי ה-RAG (WF6 קורא אותם).
- `dashboard.html` אפליקציית הניהול. מדברת רק עם WF13. `?demo` = נתונים בדויים בלי שרת.
- `site/` אתר החנות הציבורי (סטטי, בלי build). מדבר רק עם WF2 (בלי סוד). הגדרות ב-`site/config.js`; פלטה כחול ומנטה בראש `site/style.css`.
  הנחיות העיצוב ב-`docs/requirements.md` (Claymorphism, `#ED5416`, AA, ת"י 5568). סרגל נגישות מובנה רק באתר (בלי Userway, אין לו מסלול חינמי); באפליקציה אין סרגל, כי היא מערכת פנימית; הסוד ב-sessionStorage בלבד.
- `docs/architecture.md` התרשים המלא, `docs/setup-live.md` מדריך חיבור חי, `docs/demo.md` תסריט הדגמה, `docs/gap-analysis.md` פערים מול הדרישות.
- `build/server_*.py` כלי בדיקה שרצים רק על שרת ה-n8n של המשתמש.
- `build_workflows.py --copy` יוצר עותק בדיקה ב-`build/out-copy/` (מזהים `aierpCP…`). `build/diff_live.py` משווה export מ-n8n לקובץ ב-`workflows/`. הכללים ב-`docs/review-copy.md`: רק סט אחד מפורסם בכל רגע.

## ערכים פרטיים

ב-`workflows/` יש מצייני מקום: `OWNER_CHAT_ID`, `https://YOUR-CLUSTER.qdrant.io`, `DRIVE_FOLDER_ID`, `APP_SECRET_CRED_ID`, `SITE_ORIGIN`.
ב-`site/config.js`: `PUBLIC_WEBHOOK_URL`, `CUSTOMER_BOT_USERNAME` (נערכים ידנית, לא בבנייה).
הערכים האמיתיים נמצאים רק במחשב המשתמש (`build/local.json`, מחוץ ל-git), ושם הבנייה יוצרת `build/out/` לייבוא.
לא מכניסים לריפו מפתחות, Chat ID, כתובות שרת או אימייל אישי. הריפו עתיד להיות ציבורי.

## מצב (10.12.2026)

בנוי ונבדק על n8n 2.48.6: WF-Error, WF1, WF3, WF4a, WF4b, WF5, WF6, WF7, WF8.
**נכתבו בסביבת ענן ועוד לא נבדקו חי:** WF9 (18 צמתים: + חודש שעבר ומוצר מוביל), WF13 (10), WF2 (8, שער האתר),
WF5b (4, בדיקת הזמנה) והכלי order_lookup ב-WF5, WF8 עם תיקיות שנה/חודש (15, חשבונית אחת בדקה),
`dashboard.html` ו-`site/` (נבדקו בדפדפן מול שרת מדומה בלבד).
ייבוא בשרת ב-`n8n import:workflow` (שומר מזהים; WF13→WF9 ו-WF5→WF5b לפי מזהה). WF4b לא שולח ללקוח, ולכן אין בו קישור לאתר.
שומרים על רמת הסיבוך הנמוכה ביותר שעומדת בדרישות: לא מוסיפים צמתים או פיצ׳רים שהדרישות לא מבקשות.
כל ה-workflows כרגע **לא מפורסמים**. Airtable ו-Qdrant מוגדרים. 8 מוצרי דמו.
סטטוסים בחשבוניות: Queued, Invalid, Issued, PdfError, Paid (מסמנים ידנית ב-Airtable).
טבלאות חדשות שצריך ליצור ב-Airtable: Customers, Orders (שדות ב-README), ושדה `Interest` ב-Leads. WF13, WF5b ו-WF9 פונים אליהן לפי **שם** הטבלה.

## נשאר

הכול לפי `docs/setup-live.md`: טבלאות Customers ו-Orders ושדה Interest, credential ל-WF13, ייבוא ובדיקה חיה
(WF9, WF13, WF5+WF5b, WF8, WF2), `SITE_ORIGIN` ו-`site/config.js`, פרסום, צילומי n8n, GitHub Pages.
הפירוט ב-`docs/gap-analysis.md`.

## מה אפשר בסביבת ענן

אין גישה ל-n8n, ל-Airtable או ל-Qdrant. כותבים קוד ומוודאים שהבנייה רצה וה-JSON תקין.
מסמנים בבירור מה **לא נבדק חי**. ייבוא, בדיקות, Publish וצילומי מסך נעשים אחר כך במחשב המשתמש.
