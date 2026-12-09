# AI-ERP: פרויקט גמר בקורס אוטומציה (n8n)

עונים למשתמש בעברית. הדרישות המלאות: [docs/requirements.md](docs/requirements.md).
המטרה: פשוט ואלגנטי. **לכל צומת ב-workflow יש פתקית (sticky note) ברורה בעברית.**

## מבנה

- `build/build_workflows.py` הוא **מקור האמת**. הוא יוצר את `workflows/*.json`. לא עורכים JSON ידנית.
  אחרי כל שינוי: `python build/build_workflows.py`, ומכניסים לקומיט גם את ה-JSON.
- `templates/invoice.html` תבנית החשבונית. `ai-electronics-faq.md` מסמך המדיניות ל-RAG.
- `build/server_*.py` כלי בדיקה שרצים רק על שרת ה-n8n של המשתמש.

## ערכים פרטיים

ב-`workflows/` יש מצייני מקום: `OWNER_CHAT_ID`, `https://YOUR-CLUSTER.qdrant.io`, `DRIVE_FOLDER_ID`.
הערכים האמיתיים נמצאים רק במחשב המשתמש (`build/local.json`, מחוץ ל-git), ושם הבנייה יוצרת `build/out/` לייבוא.
לא מכניסים לריפו מפתחות, Chat ID, כתובות שרת או אימייל אישי. הריפו עתיד להיות ציבורי.

## מצב (10.12.2026)

בנוי ונבדק על n8n 2.48.6: WF-Error, WF1, WF3, WF4a, WF4b, WF5, WF6, WF7, WF8.
כל ה-workflows כרגע **לא מפורסמים**. Airtable ו-Qdrant מוגדרים. 8 מוצרי דמו.
סטטוסים בשימוש בחשבוניות: Queued, Invalid, Issued, PdfError. את Paid צריך להכיר ב-WF9.

## נשאר

1. **WF9** סוכן מנהל. משתמשים ב-`TG_MANAGER`, `OWNER_CHAT` ו-`workflow()` הקיימים, עם `errorWorkflow`.
2. **WF13** webhook לאפליקציה. הכתובת ציבורית באינטרנט, ולכן **חובה אימות** (סוד בכותרת, מוגדר כ-credential
   ב-n8n), רשימה סגורה של טבלאות ופעולות, ובדיקת קלט.
3. **האפליקציה**: `dashboard.html` יחיד או `app/`. הסוד של WF13 לא נכתב בקוד: המשתמש מזין אותו בדפדפן.
4. **README** להגשה, ו-`docs/` עם מסמכי ה-RAG.

## מה אפשר בסביבת ענן

אין גישה ל-n8n, ל-Airtable או ל-Qdrant. כותבים קוד ומוודאים שהבנייה רצה וה-JSON תקין.
מסמנים בבירור מה **לא נבדק חי**. ייבוא, בדיקות, Publish וצילומי מסך נעשים אחר כך במחשב המשתמש.
