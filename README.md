# צ׳קליסט ממונה בטיחות – אתר שטח

אפליקציית וב (PWA) לממונה בטיחות בשטח.  
עובדת אופליין, שומרת מקומית בטאבלט, ומאפשרת ייצוא דוח ליקויים.

## תכונות

- 85 פריטי בדיקה מבוססי תקנות ישראליות
- עבודה מלאה ללא חיבור אינטרנט (PWA + Service Worker)
- שמירה מקומית אוטומטית (localStorage)
- צילום תמונות ליקויים ישירות מהאפליקציה
- ייצוא JSON / CSV / הדפסה ל-PDF
- ייבוא בדיקה קודמת
- מותאם לטאבלט ולנייד (RTL, עברית)
- טבלת ערכי סף מהירה

## התקנה ב-GitHub Pages

1. **צור ריפו חדש** ב-GitHub
2. **העלה את כל הקבצים** מהתיקייה הזו (כולל תיקיית `assets/`)
3. **הפעל GitHub Pages**:
   - Settings → Pages → Source: "Deploy from a branch"
   - Branch: `main` → `/root`
   - Save
4. **גש לכתובת**: `https://YOUR-USERNAME.github.io/REPO-NAME/`

## התקנה כאפליקציה בטאבלט

לאחר פתיחת הכתובת בדפדפן:

### Android (Chrome):
- לחץ על תפריט ⋮ → "Add to Home Screen" / "הוסף למסך הבית"
- האפליקציה תעבוד כאפליקציה עצמאית

### iPad (Safari):
- לחץ על כפתור השיתוף ⬆ → "Add to Home Screen" / "הוסף למסך הבית"

### Windows/Mac:
- Chrome יציע "Install app" בשורת הכתובת

## יצירת APK (אנדרואיד)

ליצירת קובץ APK להתקנה ישירה:

1. **גש ל-[PWABuilder.com](https://www.pwabuilder.com/)**
2. הזן את כתובת ה-GitHub Pages שלך
3. לחץ "Package for stores" → Android
4. הורד את קובץ ה-APK

**חלופה – Bubblewrap (למפתחים):**
```bash
npm i -g @aspect-build/aspect
npx @nicolo-ribaudo/pwa-to-twa init
npx @nicolo-ribaudo/pwa-to-twa build
```

## מבנה קבצים

```
├── index.html          # דף ראשי
├── app.js              # לוגיקת האפליקציה
├── styles.css          # עיצוב רספונסיבי
├── data.json           # נתוני הבדיקה (85 פריטים)
├── sw.js               # Service Worker לאופליין
├── manifest.webmanifest # הגדרות PWA
├── .nojekyll           # לתמיכה ב-GitHub Pages
└── assets/
    ├── icon.svg        # אייקון SVG
    ├── icon-192.png    # אייקון 192px
    └── icon-512.png    # אייקון 512px
```

## רישיון

לשימוש פנימי. הנתונים מבוססים על תקנות ותקנים ישראליים – יש לאמת מול המקור המחייב.
