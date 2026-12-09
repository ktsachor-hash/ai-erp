# ארכיטקטורה: התרשים המלא

כל ה-workflows לפי תחום. ב-README יש [גרסה מקוצרת](../README.md#הזרימה-העיקרית).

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


- **① חשבוניות:** WF1 מחשב מע״מ ומספר רץ, WF8 מפיק PDF לדרייב ושומר קישור.
- **② לידים:** WF3 מנקה ומזהה כפילות, WF4a שולח מייל ראשון, WF4b מסווג את התשובה ומודיע למנהל.
- **③ שירות לקוחות:** WF6 ו-WF7 טוענים את המדיניות והמוצרים ל-Qdrant, ו-WF5 עונה ללקוחות רק לפי המאגר.
- **④ מנהל ואפליקציה:** WF13 הוא הכניסה היחידה של האפליקציה (עם סוד), ו-WF9 עונה למנהל מטלגרם או מהאפליקציה.
- **WF-Error** מקבל כשל מכל workflow ושולח התראה למנהל.
