# 3D — Interactive Architectural Atlas
# אטלס אדריכלי תלת־ממדי

ספריית דפדפן של מודלים אדריכליים אינטראקטיביים. המערכת כוללת קטלוג מודולים, מציג תלת־ממד משותף, חיפוש וסינון, מועדפים, וייבוא/ייצוא של נתוני מודולים.

A browser-based library of interactive architectural models, with a searchable catalog, shared 3D viewer, favorites, and safe JSON module import/export.

## פתיחה | Open
- Live page (raw.githack): https://raw.githack.com/avtsye/3D/main/index.html
- Repository: https://github.com/avtsye/3D

היישום סטטי ופועל ללא התקנה, ללא תהליך build וללא חיבור לאינטרנט. ספריית Three.js r160 ו־OrbitControls נשמרות בתוך המאגר בתיקיית vendor, וכל קובצי הריצה נטענים מקומית. לאחר הורדת המאגר פעם אחת, מפעילים ב־Windows את start-local.bat. הקובץ מפעיל שרת HTTP מקומי באמצעות Windows PowerShell המובנה (127.0.0.1) ופותח את הדפדפן; אין צורך ב־Python, בהתקנה או בתעבורת רשת החוצה. אין לפתוח את index.html ישירות באמצעות file://, משום שדפדפנים חוסמים לעיתים טעינת ES modules מקומיים בדרך זו. שמירת מודולים מיובאים ומועדפים מתבצעת מקומית ב־localStorage של הדפדפן.

The app is fully self-contained and offline-capable after the repository has been downloaded. Three.js r160 and OrbitControls are vendored under vendor/ and loaded locally; no CDN, remote font, API, or runtime network request is required. On Windows, run start-local.bat. It starts a loopback-only HTTP server using built-in Windows PowerShell (127.0.0.1) and opens the browser. No Python, extra installation, or external network access is required. Do not open index.html directly through file:// because browsers commonly block local ES module imports in that mode. Imported modules and favorites are stored in browser localStorage.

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
| 002 | המגדל הנטוי של פיזה | מודל תלת־ממדי פרוצדורלי מובנה |
| 003 | מבנה ישיבת פוניבז׳ – גוש מרכזי ושני אגפים | שחזור חזותי פרוצדורלי מובנה |
| 004 | בני ברק – מודל עירוני | מודול Three.js מקומי הטוען טביעות רגל מבנים מ־GeoJSON ומייצר extruded mesh |

## ייבוא וייצוא
קובץ מודול משתמש בפורמט JSON עם הסמן architectural-atlas-module וגרסת פורמט. אפשר לייבא קובץ מודול או גיבוי ספרייה, ולייצא מודול בודד או גיבוי מלא.

הייבוא מתייחס לקובץ כאל נתונים בלבד ואינו מריץ קוד מתוכו. בגרסה הנוכחית מודולים מיובאים נשמרים ומופיעים בקטלוג, אך יצירת תצוגת תלת־ממד עבור מודול מיובא עדיין אינה נתמכת. ראו docs/MODULE_FORMAT.md.

## מבנה קוד
- start-local.bat ו־start-local.ps1 — שרת HTTP מקומי המבוסס על PowerShell המובנה ב־Windows.
- index.html — מעטפת הממשק.
- styles.css — עיצוב ורספונסיביות.
- app.js — קטלוג, ניהול מודולים, ייבוא/ייצוא ומציג משותף.
- modules/eiffel.js — גיאומטריית מודל מגדל אייפל.\n- modules/pisa.js — גיאומטריית מודל המגדל הנטוי של פיזה.\n- modules/ponevezh.js — שחזור חזותי של המבנה המרכזי ושני האגפים הצדדיים של ישיבת פוניבז׳.\n- docs/PONEVEZH_REFERENCES.md — תיעוד מקורות חזותיים והנחות המודל.
- vendor/three.module.js ו־vendor/OrbitControls.js — ספריית התלת־ממד ובקרי התצוגה המקומיים.
- vendor/LICENSE — רישיון Three.js.
- docs/MODULE_FORMAT.md — מפרט פורמט המודולים.

## דיוק המודל והגבלות
מגדל אייפל נוצר מגיאומטריה פרוצדורלית: רגלי תמיכה, סריגי חיזוק, קשתות, מפלסים ואנטנה. המודל נועד להמחשה ולבחינה חזותית; הוא אינו שרטוט הנדסי, מדידה מוסמכת או מודל מאומת לבנייה. לפני שימוש מדעי או הנדסי יש לאמת מידות ופרטים מול תיעוד אדריכלי מוסמך.

## תכנית המשך
1. בדיקת המודל בדפדפנים ובמכשירים שונים והשוואת הפרופורציות למקורות אדריכליים.
2. הוספת תמיכה בנתוני גיאומטריה הצהרתיים ובנכסי GLB, עם אימות קבצים.
3. יצירת מודול המגדל הנטוי של פיזה.
4. יצירת מודול המבנה המרכזי של ישיבת פוניבז׳.
5. הוספת מדידות, עץ רכיבים, מצבי פירוק וחתכים.
6. בדיקת פתיחה כשהמחשב מנותק מהרשת, כולל ייבוא/ייצוא ושמירת נתונים.

## English
The project is a static Hebrew RTL architectural atlas. It currently includes one built-in procedural Eiffel Tower model. Imported JSON modules are stored as data and are not allowed to execute scripts. Imported metadata is catalogued, but imported geometry rendering is not yet implemented. Three.js r160 and OrbitControls are bundled locally under vendor/ and loaded without a CDN. After downloading the repository, the Windows launcher serves the app from 127.0.0.1, so normal use does not require an internet connection.

## נתוני בני ברק לא מקוונים | Bnei Brak offline data

נוסף תהליך איסוף מקדים של נתוני GIS עבור מודול בני ברק:
- `scripts/download_bnei_brak.py` — הורדה מקוונת חד־פעמית של חלקות, שכונות, כתובות ושכבת תכנון, וניסיון ייצוא רשמי של חבילות תצלום אוויר ואריחי מבנים.
- `docs/BNEI_BRAK_OFFLINE_DATA.md` — הוראות הפעלה, מקורות, מבנה תיקיות, מגבלות וייחוס.

להפעלה ב־Windows (נדרשת Python 3.10+ לשלב ההורדה בלבד):

```powershell
py scripts\download_bnei_brak.py
```

היישום התלת־ממדי עצמו נשאר מקומי ואינו דורש Python או חיבור אינטרנט. שים לב: קובצי TPKX/VTPK הם חבילות אריחים ולא מודלים תלת־ממדיים מוכנים; המרתם לגאומטריית Three.js ושילובם במציג הם שלב המשך. גם נתוני גובה אינם כלולים במפת המקור.


להורדת נתוני GIS של בני ברק ב־Windows: `py -m pip install -r requirements-bnei-brak.txt` ולאחר מכן `py scripts\\download_bnei_brak.py`. החיבור משתמש באימות תעודות האבטחה של Windows באמצעות truststore.
