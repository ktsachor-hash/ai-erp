/* הגדרות האתר. אין כאן סודות: כל מה שבקובץ הזה גלוי לכל מבקר באתר.
   ממלאים לפי docs/setup-live.md (חלק יא). כל עוד יש כאן מציין מקום, האתר מציג הודעה ידידותית, ו-?demo עובד תמיד. */
window.SITE_CONFIG = {
  // כתובת ה-Production של WF2 ב-n8n (נגמרת ב-/webhook/ai-erp-site). לפרסם אותה באתר ציבורי זו החלטה שלך.
  PUBLIC_WEBHOOK_URL: "https://my-server-1.tail7112e2.ts.net/webhook/ai-erp-site",
  // שם המשתמש של בוט הלקוחות בטלגרם, בלי @ (למשל AiElectronicsBot).
  CUSTOMER_BOT_USERNAME: "BryceElectroagentBot",
  // מזהה חשבון Userway (לא סוד). נטען רק במצב הדגמה; אחרת מוצג סרגל הנגישות המובנה.
  USERWAY_ACCOUNT: "USERWAY_ACCOUNT_ID"
};
