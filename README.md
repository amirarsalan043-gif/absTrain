# CoreBurn — Daily Progressive Abs & Fat-Burn Trainer

A clean, mobile-first React web app designed for daily fat-loss + abs training that automatically scales harder every day, saves your progress locally on your phone, and deploys straight to GitHub Pages.

## Features
- **Real Fat-Loss + Core Training**: Pairs metabolic HIIT intervals (high knees, mountain climbers, skaters, burpees, plank jacks) with targeted upper abs, lower abs, obliques, and deep core circuits, plus active recovery every 7th day.
- **Automatic Daily Progression**: Each completed day scales work time, tightens rest, increases rounds/moves, unlocks harder exercise tiers, and adapts to your post-workout effort rating.
- **Guided Phone Workout Player**: Full-screen countdown timer, minimalist exercise illustrations & form cues, offline audio beeps, and Screen Wake Lock so your phone stays awake mid-plank.
- **Day Tracking & Weight Log**: Monthly calendar, current/best streaks, 30-day progression map, daily fat-loss habits (Calorie Goal, 2L+ Water, 8k Steps), weight trend chart, and JSON backup/restore.

## Run Locally
```bash
npm install
npm run dev
```

## Deploy Always-Online on GitHub Pages
1. Create a new repository on GitHub (e.g. `coreburn`).
2. Push this folder:
   ```bash
   git remote add origin https://github.com/<your-username>/coreburn.git
   git push -u origin main
   ```
3. In your GitHub repo, open **Settings → Pages** and set **Source** to **GitHub Actions**.
4. Your app will be live in ~1 minute at `https://<your-username>.github.io/coreburn/`.
5. On your phone, open the link and tap **Share → Add to Home Screen** (iPhone) or **Install App** (Android).
