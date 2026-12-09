# AI-ERP: פרויקט גמר בקורס אוטומציה (n8n)

עונים למשתמש בעברית. הדרישות המלאות: [docs/requirements.md](docs/requirements.md).
המטרה: פשוט ואלגנטי. **לכל צומת ב-workflow יש פתקית (sticky note) ברורה בעברית.**

## מבנה

- `build/build_workflows.py` הוא **מקור האמת**. הוא יוצר את `workflows/*.json`. לא עורכים JSON ידנית.
  אחרי כל שינוי: `python build/build_workflows.py`, ומכניסים לקומיט גם את ה-JSON.
- `templates/invoice.html` תבנית החשבונית. `docs/ai-electronics-faq.md` מסמך המדיניות ל-RAG.
- `dashboard.html` אפליקציית הניהול. מדברת רק עם WF13.
- `build/server_*.py` כלי בדיקה שרצים רק על שרת ה-n8n של המשתמש.

## ערכים פרטיים

ב-`workflows/` יש מצייני מקום: `OWNER_CHAT_ID`, `https://YOUR-CLUSTER.qdrant.io`, `DRIVE_FOLDER_ID`, `APP_SECRET_CRED_ID`.
הערכים האמיתיים נמצאים רק במחשב המשתמש (`build/local.json`, מחוץ ל-git), ושם הבנייה יוצרת `build/out/` לייבוא.
לא מכניסים לריפו מפתחות, Chat ID, כתובות שרת או אימייל אישי. הריפו עתיד להיות ציבורי.

## מצב (10.12.2026)

בנוי ונבדק על n8n 2.48.6: WF-Error, WF1, WF3, WF4a, WF4b, WF5, WF6, WF7, WF8.
**נכתבו בסביבת ענן ועוד לא נבדקו חי:** WF9, WF13, `dashboard.html` (נבדק בדפדפן מול שרת מדומה בלבד).
כל ה-workflows כרגע **לא מפורסמים**. Airtable ו-Qdrant מוגדרים. 8 מוצרי דמו.
סטטוסים בחשבוניות: Queued, Invalid, Issued, PdfError, Paid (מסמנים ידנית ב-Airtable).
טבלאות חדשות שצריך ליצור ב-Airtable: Customers, Orders (שדות ב-README). WF13 פונה אליהן ול-Tasks לפי **שם** הטבלה.

## נשאר

1. לייבא ולבדוק חי את WF9 ו-WF13, ליצור credential Header Auth ל-WF13, ולפרסם.
2. לפרסם את האפליקציה, לצלם מסכים ל-`docs/screenshots/`, ולעדכן קישורים ב-README.

## מה אפשר בסביבת ענן

אין גישה ל-n8n, ל-Airtable או ל-Qdrant. כותבים קוד ומוודאים שהבנייה רצה וה-JSON תקין.
מסמנים בבירור מה **לא נבדק חי**. ייבוא, בדיקות, Publish וצילומי מסך נעשים אחר כך במחשב המשתמש.
