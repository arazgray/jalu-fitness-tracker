(() => {
  'use strict';

  const categories = {
    strength: { title: 'Strength Workout', short: 'Strength', caption: 'Lift & build', icon: 'heart', goal: 2, unit: 'days' },
    cardio: { title: 'Cardio Workout', short: 'Cardio', caption: 'Move & build stamina', icon: 'bolt', goal: 150, unit: 'min' },
    focus: { title: 'Focus', short: 'Focus', caption: 'Make time for mindfulness', icon: 'eye', goal: 3, unit: 'days' },
  };

  const plans = {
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

  // Earlier releases stored the exercise index instead of an exercise name.
  const legacyStrengthMoves = [
    ['Goblet squat', 'Dumbbell floor press', 'Dumbbell Romanian deadlift', 'One-arm dumbbell row', 'Dumbbell curl'],
    ['Chair squat', 'Incline push-up', 'Glute bridge', 'Prone W raise', 'Bird dog'],
  ];

  function strengthSetName(session, set) {
    return set.name ?? legacyStrengthMoves[session.plan]?.[set.move] ?? '';
  }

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

  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const defaultDailyCardio = 30;
  const maxDailyCardio = 1440;
  const validTrainingTime = value => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
  const validCardioMinutes = value => Number.isInteger(value) && value >= 0 && value <= maxDailyCardio;
  const weekdayIndex = date => (date.getDay() + 6) % 7;

  function normalizeSchedule(value) {
    if (!Array.isArray(value) || value.length !== 7) return null;
    const days = value.map(day => {
      const time = typeof day === 'string' ? day : day?.time;
      if (!validTrainingTime(time)) return null;
      const cardio = validCardioMinutes(day?.cardio) ? day.cardio : defaultDailyCardio;
      return { time, cardio };
    });
    return days.some(Boolean) ? days : null;
  }

  const defaultGoals = Object.fromEntries(Object.entries(categories).map(([key, value]) => [key, value.goal]));

  function scheduleGoals(schedule) {
    if (!schedule) return { strength: defaultGoals.strength, cardio: defaultGoals.cardio };
    return {
      strength: schedule.filter(Boolean).length,
      cardio: schedule.reduce((sum, day) => sum + (day?.cardio || 0), 0),
    };
  }

  function normalizeTargetHistory(value) {
    if (!Array.isArray(value)) return [];
    const weeks = new Map();
    for (const entry of value) {
      if (!entry || typeof entry.week !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.week)) continue;
      const date = new Date(`${entry.week}T12:00:00`);
      if (!Number.isFinite(date.getTime()) || weekKey(date) !== entry.week) continue;
      if (!Number.isInteger(entry.strength) || entry.strength < 1 || entry.strength > weekDays.length ||
        !Number.isInteger(entry.cardio) || entry.cardio < 0 || entry.cardio > weekDays.length * maxDailyCardio) continue;
      weeks.set(entry.week, { week: entry.week, strength: entry.strength, cardio: entry.cardio });
    }
    return [...weeks.values()].sort((a, b) => a.week.localeCompare(b.week));
  }

  function recordWeekTargets(history, week, schedule) {
    return normalizeTargetHistory([...history, { week, ...scheduleGoals(schedule) }]);
  }

  function goalsForWeek(week, history) {
    for (let index = history.length - 1; index >= 0; index--) {
      const entry = history[index];
      if (entry.week <= week) return { strength: entry.strength, cardio: entry.cardio, focus: defaultGoals.focus };
    }
    return defaultGoals;
  }

  function weeklySchedule(schedule, now = Date.now()) {
    if (!schedule) return null;
    const date = new Date(now);
    const today = weekdayIndex(date);
    let next = null;
    for (let offset = 0; offset <= weekDays.length; offset++) {
      const index = (today + offset) % weekDays.length;
      if (!schedule[index]) continue;
      const [hour, minute] = schedule[index].time.split(':').map(Number);
      const session = new Date(date);
      session.setDate(date.getDate() + offset);
      session.setHours(hour, minute, 0, 0);
      if (session.getTime() + 60000 > now) {
        next = { index, date: session, today: offset === 0 };
        break;
      }
    }
    return { today, training: Boolean(schedule[today]), count: schedule.filter(Boolean).length, next };
  }

  function isStrengthDay(session) {
    return session.category === 'strength' && (session.seconds > 0 || session.sets.length > 0);
  }

  function tally(week, session) {
    if (isStrengthDay(session)) week.strength.add(session.day);
    if (session.category === 'cardio') week.cardio += session.moderateSeconds + 2 * session.vigorousSeconds;
    if (session.category === 'focus' && session.seconds >= 300) week.focus.add(session.day);
  }

  function progress(sessions, now = Date.now(), targetHistory = []) {
    const empty = () => ({ strength: new Set(), cardio: 0, focus: new Set() });
    const weeks = new Map();
    for (const session of sessions) {
      if (!weeks.has(session.week)) weeks.set(session.week, empty());
      tally(weeks.get(session.week), session);
    }
    const amount = (week, key) => key === 'cardio' ? week.cardio / 60 : week[key].size;
    const currentWeek = weekKey(now);
    const current = weeks.get(currentWeek) || empty();
    const goals = goalsForWeek(currentWeek, targetHistory);
    const completedBy = { strength: 0, cardio: 0, focus: 0 };
    for (const [week, counts] of weeks) {
      const targets = goalsForWeek(week, targetHistory);
      for (const key of Object.keys(completedBy)) {
        if (targets[key] > 0 && amount(counts, key) >= targets[key]) completedBy[key]++;
      }
    }
    return Object.fromEntries(Object.keys(categories).map(key => {
      const completed = completedBy[key];
      const level = levelThresholds.filter(threshold => completed >= threshold).length;
      const next = levelThresholds[level] ?? null;
      const previous = levelThresholds[level - 1];
      const value = amount(current, key);
      const goal = goals[key];
      const weekRatio = goal > 0 ? Math.min(1, value / goal) : 0;
      // A slice of the current week counts toward the ring but never awards a level.
      const fraction = next === null ? 1 : Math.min(1,
        (completed - previous + (weekRatio === 1 ? 0 : weekRatio)) / (next - previous),
      );
      return [key, { completed, level, next, value, goal, weekRatio, fraction }];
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
    const last = sessions.find(isStrengthDay);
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
    recovery, recoveryTime, clock, longDate, strengthSetName, weekDays, validTrainingTime, normalizeSchedule, weeklySchedule,
    defaultDailyCardio, maxDailyCardio, validCardioMinutes, scheduleGoals, normalizeTargetHistory, recordWeekTargets,
  };
})();
