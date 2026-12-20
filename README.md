# 3D — Interactive Architectural Atlas
# אטלס אדריכלי תלת־ממדי

ספריית דפדפן של מודלים אדריכליים אינטראקטיביים. המערכת כוללת קטלוג מודולים, מציג תלת־ממד משותף, חיפוש וסינון, מועדפים, וייבוא/ייצוא של נתוני מודולים.

A browser-based library of interactive architectural models, with a searchable catalog, shared 3D viewer, favorites, and safe JSON module import/export.

## פתיחה | Open
- Live page (raw.githack): https://raw.githack.com/avtsye/3D/main/index.html
- Repository: https://github.com/avtsye/3D

היישום סטטי ואינו דורש התקנה או תהליך build. בשלב זה Three.js ו־OrbitControls נטענים מ־jsDelivr, ולכן נדרש חיבור לאינטרנט להצגת מודלים. שמירת מודולים מיובאים ומועדפים מתבצעת מקומית ב־localStorage של הדפדפן.

The app is static and requires no build step. Three.js and OrbitControls are currently loaded from jsDelivr, so an internet connection is required for 3D rendering. Imported modules and favorites are stored locally in browser localStorage.

## יכולות | Features
- קטלוג מודולים עם חיפוש לפי שם, מיקום ותיאור.
- סינון לפי קטגוריה ומועדפים.
- מציג תלת־ממד משותף עם סיבוב, זום, מבט קדמי/על, איפוס ותצוגת קווי מבנה.
- שכבות מודל נפרדות שניתן להציג ולהסתיר.
- ייבוא מודול JSON וייצוא מודול בודד או גיבוי הספרייה.
- מודולים מיובאים נשמרים מקומית במכשיר.
- ממשק עברי RTL ותצוגה רספונסיבית.

## מודולים | Modules
| מזהה | מבנה | מצב |
|---|---|---|
| 001 | מגדל אייפל, פריז | מודל תלת־ממדי פרוצדורלי מובנה |
| 002 | המגדל הנטוי של פיזה | מתוכנן |
| 003 | המבנה המרכזי של ישיבת פוניבז׳, בני ברק | מתוכנן |

## ייבוא וייצוא
קובץ מודול משתמש בפורמט JSON עם הסמן architectural-atlas-module וגרסת פורמט. אפשר לייבא קובץ מודול או גיבוי ספרייה, ולייצא מודול בודד או גיבוי מלא.

הייבוא מתייחס לקובץ כאל נתונים בלבד ואינו מריץ קוד מתוכו. בגרסה הנוכחית מודולים מיובאים נשמרים ומופיעים בקטלוג, אך יצירת תצוגת תלת־ממד עבור מודול מיובא עדיין אינה נתמכת. ראו docs/MODULE_FORMAT.md.

## מבנה קוד
- index.html — מעטפת הממשק.
- styles.css — עיצוב ורספונסיביות.
- app.js — קטלוג, ניהול מודולים, ייבוא/ייצוא ומציג משותף.
- modules/eiffel.js — גיאומטריית מודל מגדל אייפל.
- docs/MODULE_FORMAT.md — מפרט פורמט המודולים.

## דיוק המודל והגבלות
מגדל אייפל נוצר מגיאומטריה פרוצדורלית: רגלי תמיכה, סריגי חיזוק, קשתות, מפלסים ואנטנה. המודל נועד להמחשה ולבחינה חזותית; הוא אינו שרטוט הנדסי, מדידה מוסמכת או מודל מאומת לבנייה. לפני שימוש מדעי או הנדסי יש לאמת מידות ופרטים מול תיעוד אדריכלי מוסמך.

## תכנית המשך
1. בדיקת המודל בדפדפנים ובמכשירים שונים והשוואת הפרופורציות למקורות אדריכליים.
2. הוספת תמיכה בנתוני גיאומטריה הצהרתיים ובנכסי GLB, עם אימות קבצים.
3. יצירת מודול המגדל הנטוי של פיזה.
4. יצירת מודול המבנה המרכזי של ישיבת פוניבז׳.
5. הוספת מדידות, עץ רכיבים, מצבי פירוק וחתכים.
6. אריזת Three.js באופן מקומי כדי לאפשר תצוגת מודלים ללא תלות ב־CDN.

## English
The project is a static Hebrew RTL architectural atlas. It currently includes one built-in procedural Eiffel Tower model. Imported JSON modules are stored as data and are not allowed to execute scripts. Imported metadata is catalogued, but imported geometry rendering is not yet implemented. The current 3D dependency is loaded from a CDN, so full offline operation is not yet available.