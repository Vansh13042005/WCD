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
