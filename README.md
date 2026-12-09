# AI-ERP · איי.איי אלקטרוניקה

פרויקט גמר בקורס אוטומציה: מערכת ERP קטנה לעסק אלקטרוניקה ישראלי דמיוני, בנויה על **n8n**.
חשבוניות, לידים, שירות לקוחות ודיווח למנהל רצים לבד, וסוכני AI עונים ללקוחות ולבעל העסק.

**🔗 האפליקציה:** _(קישור יתווסף אחרי הפרסום)_ · **הדגמה בלי שרת:** אותו קישור עם `?demo` בסוף.

![הדשבורד במצב הדגמה](docs/screenshots/app-dashboard.png)

| שכבה | כלי |
|---|---|
| נתונים | Airtable (6 טבלאות) |
| לוגיקה וסוכנים | n8n: 11 workflows, **בלי אף צומת Code**, פתקית בעברית לכל צומת |
| AI | OpenAI (`gpt-4.1-mini`, `text-embedding-3-small`), מאגר וקטורי Qdrant |
| ממשקים | שני בוטים בטלגרם (לקוחות, מנהל), Gmail, Google Drive, אפליקציית ניהול [`dashboard.html`](dashboard.html) |

## תרשים המערכת

```mermaid
flowchart TB
  subgraph INV["① חשבוניות"]
    direction LR
    i0(["חשבונית חדשה<br/>אפליקציה / Airtable"]) --> WF1["WF1<br/>מע״מ ומספר רץ"] --> WF8["WF8<br/>PDF לדרייב"] --> i1[("Airtable<br/>PdfUrl, Issued")]
  end
  subgraph LEADS["② לידים"]
    direction LR
    l0(["ליד חדש<br/>אפליקציה / Airtable"]) --> WF3["WF3<br/>ניקוי וכפילויות"] --> WF4a["WF4a<br/>מייל ראשון ב-AI"] --> WF4b["WF4b<br/>סיווג תשובה ב-AI"] --> l1(["הודעה למנהל"])
  end
  subgraph RAG["③ שירות לקוחות"]
    direction LR
    WF6["WF6<br/>מדיניות"] --> Q[("Qdrant")]
    WF7["WF7<br/>מוצרים"] --> Q
    Q --> WF5["WF5<br/>סוכן לקוחות"]
    c0(["לקוח בטלגרם"]) --> WF5 --> c1(["תשובה"])
  end
  subgraph MGR["④ מנהל ואפליקציה"]
    direction LR
    app(["dashboard.html"]) -- "X-Api-Key" --> WF13["WF13<br/>שער האפליקציה"]
    WF13 -- "list / create" --> at[("Airtable")]
    WF13 -- "chat" --> WF9["WF9<br/>סוכן המנהל"]
    tg(["בוט המנהל"]) --> WF9 --> ans(["תשובה"])
  end
  WFE{{"WF-Error: התראה למנהל על כל כשל"}}
  MGR -. "create" .-> INV
  MGR -. "create" .-> LEADS
```

## ה-workflows

| Workflow | מה עושה | טריגר | טיפול בשגיאות |
|---|---|---|---|
| **WF1** אימות חשבונית | מע״מ 18% (17% לפני 01/01/2025), מספר רץ `INV-000001`, `Status = Queued` | רשומה חדשה ב-Invoices | לא תקינה: `Invalid` והתראה |
| **WF3** קליטת ליד | ניקוי מייל, זיהוי כפילות, `New` / `Duplicate` / `Invalid` | רשומה חדשה ב-Leads | התראה על ליד לא תקין |
| **WF4a** מייל ראשון | ליד `New` אחד בכל הרצה: מייל שנוסח ב-AI, ב-Gmail, ואז `Contacted` | כל 3 שעות | `EmailError` והתראה |
| **WF4b** בדיקת תשובות | תשובה ב-Gmail, סיווג ב-AI (`Interested` / `NotInterested` / `Replied`), הודעה למנהל | כל 30 דקות | 3 ניסיונות |
| **WF5** סוכן לקוחות | בוט שעונה רק לפי המדיניות והקטלוג ב-Qdrant (RAG) | הודעה בבוט הלקוחות | התנצלות ללקוח והתראה |
| **WF6** מדיניות למאגר | [מסמכי המדיניות](docs/) לקטעים, ל-Qdrant | ידני | 3 ניסיונות |
| **WF7** מוצרים למאגר | טבלת Products ל-Qdrant | ידני | 3 ניסיונות |
| **WF8** הפקת חשבונית | [תבנית HTML](templates/invoice.html) ל-PDF בדרייב, קישור ב-`PdfUrl`, `Issued` | כל דקה | `PdfError` והתראה |
| **WF9** סוכן המנהל | עונה לבעל העסק על הכנסות, מספר חשבוניות וסכומים שלא שולמו | בוט המנהל, או הצ׳אט באפליקציה | המספרים עצמם כשהמודל לא זמין |
| **WF13** שער האפליקציה | כל קריאה וכתיבה של האפליקציה, עם אימות | Webhook | 400 / 409 / 502 והתראה |
| **WF-Error** | התראת טלגרם על כל תהליך שנכשל | כשל בכל תהליך | — |

### WF9: סוכן המנהל

- רק בעל העסק נענה: צומת IF בודק את ה-Chat ID, וכל אחד אחר לא מקבל תשובה.
- המספרים **מחושבים מראש** על 100 החשבוניות האחרונות: Edit Fields מסמן כל חשבונית, ו-Summarize מחבר.
- הסוכן (LLM בלי כלים, הנחיות ב-System Message) רק מנסח בעברית.

| מושג | חשבוניות |
|---|---|
| הכנסות | `Issued` + `Paid` |
| שולם / לא שולם | `Paid` / `Issued` |
| בתהליך | `Queued`, `PdfError` |
| נדחו | `Invalid` |

כדי לסמן תשלום משנים את ה-Status ל-`Paid` ב-Airtable.

### WF13: שער האפליקציה

גוף הבקשה: `{ "action": "list" | "create", "table": "...", "payload": { ... } }`, ולצ׳אט `{ "action": "chat", "message": "..." }` (התשובה ב-`reply`).

- **אימות:** סוד בכותרת `X-Api-Key` (credential מסוג Header Auth). בלי הסוד n8n מחזיר 403.
- **רשימה סגורה:** `list` על 6 הטבלאות (100 הרשומות החדשות), `create` על Invoices, Leads, Customers, Orders, Tasks. אין עדכון ואין מחיקה.
- **בדיקת קלט:** לכל טבלה רשימת שדות מותרים ובדיקות (פורמט, מייל, סכום, כמות, אורך). שדה אחר לא נכתב,
  כך שאי אפשר לקבוע `Status` או `InvoiceNumber` מבחוץ. אובייקט או מערך במקום טקסט נדחה.
- **מזהה כפול:** לפני יצירת לקוח או הזמנה בודקים שהמזהה לא קיים (409).
- יצירה ב-Invoices וב-Leads מפעילה את WF1 ו-WF3.

## טבלאות (Airtable)

| טבלה | שדות |
|---|---|
| Invoices | InvoiceNumber, CustomerId, Amount, VatAmount, Total, Status, PdfUrl, Created |
| Leads | Name, Email, Company, Status, Created |
| Products | Name, Category, Price, Description, InStock |
| Tasks | Title, Status (`Open`, `In Progress`, `Done`) |
| **Customers** | CustomerId, Name, Email, Phone, Created |
| **Orders** | OrderNumber, CustomerId, Product, Quantity, Total, Status, Created |

**לקוחות והזמנות:** המסמך דורש 4 טבלאות, אבל האפליקציה צריכה מסכים וטפסים ללקוחות ולהזמנות, ולכן נוספו שתיים באותו סגנון:
מפתחות טקסט (`CUST-0001`, `ORD-0001`), `Status` טקסט, `Created` מסוג Created time.
"משימות להיום" הן המשימות שלא סומנו `Done`, כי ל-Tasks אין שדה תאריך.

## האפליקציה

[`dashboard.html`](dashboard.html): קובץ אחד (כ-19KB דחוס), בלי ספריות, בלי גופנים חיצוניים ובלי שרת.

| | |
|---|---|
| ![חשבוניות](docs/screenshots/app-invoices.png) | ![צ׳אט עם הסוכן](docs/screenshots/app-chat.png) |
| ![אימות שדות בזמן ההקלדה](docs/screenshots/app-form-validation.png) | ![טלפון](docs/screenshots/app-phone.png) |

- **דשבורד:** הכנסות החודש, חשבוניות פתוחות, לידים לפי סטטוס, משימות להיום, חשבוניות אחרונות.
- **מסכי טבלה** עם חיפוש וסינון: לקוחות, לידים, הזמנות, חשבוניות (עם קישור ל-PDF בדרייב), מוצרים, משימות.
- **טפסי יצירה** עם אימות בזמן ההקלדה: לקוח, ליד, הזמנה, חשבונית, משימה.
- **צ׳אט** עם סוכן המנהל (WF9 דרך WF13).
- **מצב הדגמה** (`?demo`): נתונים בדויים בדפדפן, בלי שרת ובלי סוד. מתאים למרצה.
- **עיצוב:** Claymorphism בצבע `#ED5416` וגווניו. כל טקסט עומד בניגודיות AA.
- **נגישות** (WCAG 2.1 AA, ת״י 5568): ניווט מקלדת, דילוג לתוכן, תוויות ו-ARIA, `prefers-reduced-motion`,
  [הצהרת נגישות](dashboard.html), סרגל נגישות. נבדק ב-axe-core בלי הפרות.
- **טלפון וטאבלט:** הטבלאות הופכות לכרטיסים, והצ׳אט למסך מלא.

### אבטחת האפליקציה

- הסוד של WF13 מוזן בדפדפן ונשמר ב-`sessionStorage` בלבד. מעבר להדגמה מוחק אותו. הכתובת חייבת להיות `https`.
- **CSP לפי מצב:** במצב האמיתי אף סקריפט חיצוני לא נטען. Userway (סרגל נגישות חיצוני) נטען **רק בהדגמה**, שבה אין סוד.
  במצב האמיתי יש סרגל נגישות מובנה.
- כל טקסט מהשרת מוצג כטקסט ולא כ-HTML. קישור PDF מוצג רק לכתובת Google Drive.

## טיפול בשגיאות

1. **WF-Error** הוא ה-Error workflow של כל התהליכים: התראת טלגרם עם התהליך, השלב והשגיאה.
2. **ניסיונות חוזרים:** 3 ניסיונות בהפרש 3 שניות לקריאות Airtable, Drive, OpenAI ו-Qdrant.
3. **מסלולי שגיאה:** `Invalid` (WF1), `PdfError` (WF8), `EmailError` (WF4a). הרשומה יוצאת מהתור, והמנהל מקבל הודעה.
4. **תמיד יש תשובה:** התנצלות בבוט הלקוחות (WF5), המספרים עצמם כשהסוכן לא זמין (WF9), ו-400 / 409 / 502 בעברית לאפליקציה (WF13).

## מבנה הריפו

```
workflows/          ייצוא JSON של כל ה-workflows (עם מצייני מקום במקום ערכים פרטיים)
templates/          תבנית החשבונית (HTML שהופך ל-PDF)
docs/               מסמכי ה-RAG, הדרישות, מדריך החיבור, תסריט ההדגמה וצילומי מסך
dashboard.html      אפליקציית הניהול
build/              הסקריפט שבונה את ה-JSON, וכלי בדיקה לשרת
```

`build/build_workflows.py` הוא מקור האמת: הוא כותב את `workflows/*.json`. לא עורכים את ה-JSON ידנית.

## מסמכים

- [docs/setup-live.md](docs/setup-live.md): חיבור ובדיקה חיה, צעד אחר צעד.
- [docs/demo.md](docs/demo.md): תסריט הדגמה של 5 דקות ורשימת צילומי מסך.
- [docs/gap-analysis.md](docs/gap-analysis.md): כל דרישה, איפה היא ממומשת, ומה עוד חסר.
- [docs/requirements.md](docs/requirements.md): הדרישות.
- [docs/ai-electronics-faq.md](docs/ai-electronics-faq.md), [docs/policy-summary.md](docs/policy-summary.md): מסמכי ה-RAG.

## צילומי מסך של האוטומציות

_(יתווספו ל-`docs/screenshots/` אחרי הבדיקה החיה. הרשימה ב-[docs/demo.md](docs/demo.md).)_

## אבטחה

בריפו אין מפתחות, טוקנים, סיסמאות, Chat ID או כתובות שרת. הערכים הפרטיים נמצאים רק ב-`build/local.json`
במחשב המקומי (מחוץ ל-git), וב-credentials של n8n.
