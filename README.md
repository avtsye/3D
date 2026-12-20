# 3D — Interactive Architectural Atlas
# אטלס אדריכלי תלת־ממדי

A browser-based collection of interactive 3D architectural models. The first module is a procedural, explorable model of the Eiffel Tower.

אוסף דפדפני של מודלים אדריכליים תלת־ממדיים ואינטראקטיביים. המודול הראשון הוא מודל פרוצדורלי של מגדל אייפל, שאפשר לסובב, להגדיל ולבחון בשכבות.

## Open the project | פתיחת הפרויקט

- Live page (raw.githack): https://raw.githack.com/avtsye/3D/main/index.html
- Repository: https://github.com/avtsye/3D

The page is static and requires no build step. An internet connection is currently required to load Three.js from jsDelivr.

האתר סטטי ואינו דורש תהליך בנייה. בשלב זה נדרש חיבור לאינטרנט כדי לטעון את ספריית Three.js מ־jsDelivr.

## Current module | המודול הנוכחי

### 001 — Eiffel Tower | מגדל אייפל

- Interactive 3D scene built with Three.js.
- Orbit, zoom, automatic rotation, reset, front and top views.
- Independent visibility controls for support legs, lattice bracing, base arches, observation decks and spire.
- Wireframe inspection mode.
- Responsive Hebrew RTL interface.
- Procedural geometry intended for architectural visualization, not engineering or fabrication.

### Controls | פקדי תצוגה

- Drag to orbit / גרירה לסיבוב.
- Mouse wheel to zoom / גלגלת להתקרבות ולהתרחקות.
- Use the layer checkboxes to show or hide model groups / תיבות הסימון להצגה ולהסתרה של שכבות.
- Use the view buttons to change camera angle / הכפתורים לשינוי זווית המצלמה.

## Roadmap | תכנית המשך

1. Eiffel Tower — current first module.
2. Leaning Tower of Pisa.
3. Main building of Ponevezh Yeshiva, Bnei Brak.

The modules will share a consistent viewer, navigation, controls and documentation structure.

## Technical notes | הערות טכניות

- Plain HTML, CSS and JavaScript modules; no npm or bundler.
- Three.js 0.160.0 and its OrbitControls module are loaded from jsDelivr.
- The model is generated from parametric beams, decks and curved segments at runtime.
- The current model is a proportional visual interpretation. It is not a surveyed, dimensionally certified or structurally validated model.
- For future modules, place each model in its own module directory and register it in the shared atlas navigation.

## Project status | מצב הפרויקט

The repository currently contains the first interactive model and this project guide. The next development pass should validate the model against architectural references, refine its proportions and details, and then establish the reusable module loader before adding the next building.
