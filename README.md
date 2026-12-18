# Jalu Fitness

The fitness app from the GTA VI phone, reimagined for your own workouts. Log a strength session, take the app on a walk, or spend five minutes on a body scan. Finish the session and it goes straight into your activity log.

**[Open Jalu Fitness ↗](https://arazgray.github.io/jalu-fitness-tracker/)**

<p align="center">
  <img src="docs/screenshots/home.png" width="224" alt="Home screen with Strength, Cardio, and Focus rings and the Strength workout window">
  <img src="docs/screenshots/strength.png" width="224" alt="Strength session timer with optional exercise name and load fields for logging sets">
  <img src="docs/screenshots/activities.png" width="224" alt="Activities screen showing example sessions, all-time stats, and a share button">
</p>

## From the workout window to your activity log

On **Home**, start the timer for any strength routine and log sets if you want. You can add your own exercise names and loads. Time a walk, run, ride, or treadmill session, or follow a guided meditation timer. Strength has a rest timer between sets and a recovery reminder after the workout. Cardio lets you log how many minutes you spent at moderate or vigorous effort and how far you went.

In **Activities**, tap **Add workout** to log something you already did. Choose Strength, Stamina, or Focus, then set the date and duration. Past workouts count toward the week you did them, even if you didn't start a timer. Add a note when saving a workout, or open an existing entry and tap **Edit activity** to update it.

Share a day or your all-time stats from **Activities**, or swipe through **Weekly targets** on Home to share a selected week. Each share includes a caption and a downloadable image with your profile name, avatar, and the Jalu logo. Workout notes stay out of shared stats.

To move your log from desktop to phone, use **Activities → Export**, transfer the JSON file, then open **Activities → Import** on your phone. Imports skip duplicates and replace older copies with newer edits. The file includes finished activities and their notes; your profile and any running timer stay on their original device.

In **Account**, give the player profile your own name and photo.

The four levels track how often you meet your weekly targets. A missed week won't erase a level. **How levels work** on Home explains what counts and links to CDC, ACSM, and NIH guidance. The levels aren't fitness or health scores.

The **Training note** on Home starts with a random tip and cycles through 21 notes. Use the arrows to browse or pause on one you'd like to keep reading.

## Take it offline

Open the [live app](https://arazgray.github.io/jalu-fitness-tracker/) once while online. **Account → Offline and privacy** shows when it's ready to open offline. To add it to your home screen, use Safari's **Share → Add to Home Screen** on iPhone, or your browser's install menu on Android or desktop.

To get the latest app files, pull down from the top of any screen while online, or use **Account → Check for updates**. Updates keep your training history and in-progress session.

Your profile, history, and in-progress session stay in the browser. Clearing the site's data removes them; they don't sync to another device.

## Run it locally

Jalu is plain HTML, CSS, and JavaScript. There's no Node.js, package install, or build step. Open `index.html` for a quick look, or use a static server to test the offline app:

```bash
python3 -m http.server 8000
```

Visit [http://localhost:8000/](http://localhost:8000/). The service worker needs HTTPS or localhost, so a plain HTTP link to your computer's LAN address won't enable offline mode on your phone. Bump the cache version in `sw.js` when publishing changes to the app files.

Inspired by the GTA VI in-game phone and [Superset's workout guide](https://www.supersetapp.com/blog/gta-6-workout-app). Jalu is a fan project and isn't affiliated with Rockstar Games. [MIT license](LICENSE).
