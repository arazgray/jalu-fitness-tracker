(() => {
  'use strict';

  const categories = {
    strength: { title: 'Strength Workout', short: 'Strength', caption: 'Lift & build', icon: 'heart', goal: 2, unit: 'days' },
    cardio: { title: 'Cardio Workout', short: 'Cardio', caption: 'Move & build stamina', icon: 'bolt', goal: 150, unit: 'min' },
    focus: { title: 'Focus', short: 'Focus', caption: 'Make time for mindfulness', icon: 'eye', goal: 3, unit: 'days' },
  };

  const plans = {
    strength: [
      { name: 'Dumbbell full body', subtitle: 'Dumbbells · 5 exercises', weighted: true, exercises: [
        ['Goblet squat', 'Hold one dumbbell at your chest. Sit between your hips and drive through your feet.'],
        ['Dumbbell floor press', 'Lie on your back. Lower until your upper arms gently touch the floor.'],
        ['Dumbbell Romanian deadlift', 'Push your hips back with soft knees. Keep the weights close to your legs.'],
        ['One-arm dumbbell row', 'Brace against a sturdy surface. Pull your elbow back. Repeat on each side.'],
        ['Dumbbell curl', 'Keep your elbows close. Raise and lower the weight without swinging.'],
      ] },
      { name: 'Bodyweight full body', subtitle: 'No weights · 5 exercises', weighted: false, exercises: [
        ['Chair squat', 'Tap a sturdy chair with your hips, then stand up without rocking forward.'],
        ['Incline push-up', 'Use a stable counter or wall. Lower your chest while keeping your body straight.'],
        ['Glute bridge', 'Press through your heels to raise your hips without arching your low back.'],
        ['Prone W raise', 'Lie face down with elbows bent like a W. Gently lift your arms and lower slowly.'],
        ['Bird dog', 'From hands and knees, extend the opposite arm and leg. Alternate sides; log reps per side.'],
      ] },
    ],
    cardio: [
      { name: 'Walking', subtitle: 'Outdoors or indoors', cue: 'Start at an easy pace. Pick it up until you can talk but not sing, then slow down to cool down.' },
      { name: 'Running', subtitle: 'Jog or alternate with walking', cue: 'Walk to warm up. If you’re new to running, alternate short easy jogs with walks instead of pushing for speed.' },
      { name: 'Cycling', subtitle: 'Outdoors or stationary bike', cue: 'Pedal easily to warm up. Add resistance or pace gradually, then finish with easy pedaling.' },
      { name: 'Treadmill', subtitle: 'Walk or jog at your pace', cue: 'Begin at a low speed and incline. Change one at a time, and slow down before stepping off.' },
    ],
    focus: [
      { name: 'Breath awareness', subtitle: 'Seated mindfulness', prompts: [
        'Let your breath settle into its natural rhythm.',
        'Notice where you feel the breath most clearly.',
        'When your mind wanders, gently return to the breath.',
        'Let each breath come and go without trying to change it.',
      ] },
      { name: 'Body scan', subtitle: 'Seated or lying down', prompts: [
        'Notice the points where your body meets the seat or floor.',
        'Bring your attention to your feet and legs.',
        'Notice sensations through your back, shoulders, and hands.',
        'Soften your jaw and notice how your whole body feels.',
      ] },
    ],
  };

  const levelThresholds = [0, 2, 4, 8];
  const levelNames = ['Foundation', 'Building', 'Consistent', 'Established'];
  const recoveryMs = 48 * 60 * 60 * 1000;
  const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
  const longDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

  function dayKey(value) {
    const date = new Date(value);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  function weekKey(value) {
    const date = new Date(value);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - (date.getDay() + 6) % 7);
    return dayKey(date);
  }

  function tally(week, session) {
    if (session.category === 'strength' && session.sets.length) week.strength.add(session.day);
    if (session.category === 'cardio') week.cardio += session.moderateSeconds + 2 * session.vigorousSeconds;
    if (session.category === 'focus' && session.seconds >= 300) week.focus.add(session.day);
  }

  function progress(sessions, now = Date.now()) {
    const empty = () => ({ strength: new Set(), cardio: 0, focus: new Set() });
    const weeks = new Map();
    for (const session of sessions) {
      if (!weeks.has(session.week)) weeks.set(session.week, empty());
      tally(weeks.get(session.week), session);
    }
    const amount = (week, key) => key === 'cardio' ? week.cardio / 60 : week[key].size;
    const current = weeks.get(weekKey(now)) || empty();
    return Object.fromEntries(Object.entries(categories).map(([key, category]) => {
      const completed = [...weeks.values()].filter(week => amount(week, key) >= category.goal).length;
      const level = levelThresholds.filter(threshold => completed >= threshold).length;
      const next = levelThresholds[level] ?? null;
      const previous = levelThresholds[level - 1];
      const value = amount(current, key);
      const weekRatio = Math.min(1, value / category.goal);
      // A slice of the current week counts toward the ring but never awards a level.
      const fraction = next === null ? 1 : Math.min(1,
        (completed - previous + (weekRatio === 1 ? 0 : weekRatio)) / (next - previous),
      );
      return [key, { completed, level, next, value, weekRatio, fraction }];
    }));
  }

  function elapsed(active, now = Date.now()) {
    return Math.max(0, active.elapsed + (active.runningSince === null ? 0 : now - active.runningSince));
  }

  function duration(seconds) {
    const value = Math.floor(Math.max(0, seconds));
    if (value < 60) return `${value} sec`;
    const hours = Math.floor(value / 3600);
    const minutes = Math.floor(value / 60) % 60;
    if (!hours) return `${minutes} min${value % 60 ? ` ${value % 60} sec` : ''}`;
    return `${hours} hr${minutes ? ` ${minutes} min` : ''}`;
  }

  function timer(milliseconds) {
    const s = Math.max(0, Math.floor(milliseconds / 1000));
    const h = Math.floor(s / 3600);
    const pair = n => String(n).padStart(2, '0');
    return `${h ? `${h}:` : ''}${pair(Math.floor(s / 60) % 60)}:${pair(s % 60)}`;
  }

  function recovery(sessions, now = Date.now()) {
    const last = sessions.find(session => session.category === 'strength' && session.sets.length);
    if (!last) return null;
    const left = last.ended + recoveryMs - now;
    return left > 0 ? { left, fraction: Math.max(0, Math.min(1, 1 - left / recoveryMs)) } : null;
  }

  function recoveryTime(ms) {
    const minutes = Math.ceil(ms / 60000);
    return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`;
  }

  window.JaluTraining = {
    categories, plans, levelNames, dayKey, weekKey, progress, elapsed, timer, duration,
    recovery, recoveryTime, clock, longDate,
  };
})();
