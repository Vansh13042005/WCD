# Daily Trip Report

## Chalane ka tarika
1. Node.js install karo (nodejs.org, LTS version)
2. Is folder mein terminal kholo
3. `npm install` (sirf pehli baar)
4. `npm run dev` aur browser mein dikhaye hue link (http://localhost:5173) kholo
5. Raw data (.xlsx / .csv) upload karo, report apne aap ban jayegi
6. "Excel download" ya "Print / PDF" se client ko bhejo

## Raw data mein ye columns hone chahiye
Plant Name, LR No, Block Name 1, Created At, Vehicle Number, Transporter, trip_status, delivery_status

## Formulas (src/report.js)
- Total Trips = LR No ke unique count
- Block Covered = unique (LR No + Block Name 1) ki ginti; duplicate rows hata di jaati hain
- Tracking Compliance = Tracked / Grand Total
- Delivery Ratio = Delivered / Grand Total

## Google Sheet mein asli pivot (click karke data dekhne ke liye)
Software se download hui Excel mein summary tab static table hai. Asli pivot ke liye:
1. Excel file ko Google Sheet mein kholo
2. Extensions > Apps Script mein `google-apps-script/pivot.gs` ka code paste karo
3. `createPivot` chalao, "Plant Block Pivot" naam ki sheet banegi
4. Kisi number par right-click > "View details" se us number ka data dikhega

## Distance Report ki Excel download
3 sheet aati hain: Sheet1 (raw data), Bucketed Data, Plant Block Summary (asli pivot table).
Pivot file kholte hi Bucketed Data se khud bharta hai; kisi number par double-click (Excel) ya right-click > View details (Google Sheet) se data dikhta hai.
Pivot mein COUNTA chalta hai (Excel ke pivot mein COUNTUNIQUE nahi hota).

## Dashboard
Pehla tab Dashboard hai (Amul jaisa blue/red theme): KPI cards, plant-wise charts, transporter pending, distance bucket chart.
Logo: `public/amul-logo.png` rakho ya dashboard par "Logo lagao" dabao. Dono report tabs ka data upload karte hi dashboard bhar jaata hai.

## Layout aur Status Pivot
Left sidebar se pages badalte hain: Dashboard, Daily Trip Report, Status Pivot, Distance Report.
Status Pivot: Plant > LR No > Block, columns Delivered/Pending ya Tracked/Untracked (ya dono). Number par click karke rows aur Excel.
