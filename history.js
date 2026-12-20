(() => {
  'use strict';

  const { categories, plans } = window.JaluTraining;
  const format = 'jalu-fitness.activities';
  const version = 3;
  const maxBackupBytes = 8 * 1024 * 1024;
  const maxNoteLength = 1500;
  const validDate = (time) => Number.isSafeInteger(time) && Number.isFinite(new Date(time).getTime());
  const inRange = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
  const integerInRange = (value, min, max) => Number.isInteger(value) && inRange(value, min, max);
  const orderedSessions = sessions => [...sessions].sort((a, b) => b.ended - a.ended);

  function mondayOfDay(day) {
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
    const date = new Date(`${day}T12:00:00Z`);
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) return null;
    date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
    return date.toISOString().slice(0, 10);
  }

  function validateSet(set, plan) {
    if (!set || !integerInRange(set.reps, 1, 1000) ||
      (set.load !== null && !inRange(set.load, 0, 1000))) throw new Error('Invalid strength set');
    const { reps, load } = set;
    if (typeof set.name === 'string' && set.name.length <= 60) return { name: set.name, reps, load };
    if (set.name === undefined && (plan === 0 || plan === 1) && integerInRange(set.move, 0, 4)) {
      return { move: set.move, reps, load };
    }
    throw new Error('Invalid strength exercise');
  }

  function validateSession(session) {
    if (!session || typeof session !== 'object') throw new Error('Invalid session');
    const { id, category, plan, started, ended, day, week, seconds, sets, moderateSeconds, vigorousSeconds, distance, manual, notes, updatedAt } = session;
    const monday = mondayOfDay(day);
    if (typeof id !== 'string' || !/^[a-z0-9-]{1,80}$/i.test(id) ||
      typeof category !== 'string' || !Object.hasOwn(categories, category) ||
      !validDate(started) || !validDate(ended) || started > ended || !monday || week !== monday ||
      !integerInRange(seconds, 0, Number.MAX_SAFE_INTEGER) || !Array.isArray(sets) ||
      (manual !== undefined && manual !== true && manual !== false) ||
      (notes !== undefined && (typeof notes !== 'string' || notes.length > maxNoteLength)) ||
      (updatedAt !== undefined && (!Number.isSafeInteger(updatedAt) || updatedAt < 0))) throw new Error('Invalid session');

    const strength = category === 'strength';
    const cardio = category === 'cardio';
    const maxEffort = cardio ? seconds : 0;
    const validPlan = manual ? plan === null && seconds > 0 && !sets.length
      : plan === null || (strength ? plan === 0 || plan === 1 : integerInRange(plan, 0, plans[category].length - 1));
    if (!validPlan || (!strength && sets.length) ||
      !integerInRange(moderateSeconds, 0, maxEffort) || !integerInRange(vigorousSeconds, 0, maxEffort - moderateSeconds) ||
      (distance !== null && (!cardio || !inRange(distance, 0, 1000)))) throw new Error('Invalid session details');

    return {
      id, category, plan, started, ended, day, week, seconds,
      sets: sets.map(set => validateSet(set, plan)), moderateSeconds, vigorousSeconds, distance,
      ...(manual ? { manual: true } : {}),
      ...(notes ? { notes } : {}),
      ...(updatedAt ? { updatedAt } : {}),
    };
  }

  function encodeHistory(sessions) {
    return JSON.stringify({ format, version, exportedAt: new Date().toISOString(), sessions });
  }

  function decodeHistory(text) {
    const result = JSON.parse(text);
    if (result?.format !== format || ![1, 2, version].includes(result.version) || !Array.isArray(result.sessions)) {
      throw new Error('Not a supported Jalu activity backup');
    }
    return result.sessions.map(validateSession);
  }

  function mergeHistory(existing, incoming) {
    const unique = new Map();
    for (const session of incoming) {
      const saved = unique.get(session.id);
      if (!saved || (session.updatedAt || 0) > (saved.updatedAt || 0)) unique.set(session.id, session);
    }
    const merged = new Map(existing.map(session => [session.id, session]));
    let added = 0;
    let updated = 0;
    for (const [id, session] of unique) {
      const saved = merged.get(id);
      if (!saved) added++;
      else if ((session.updatedAt || 0) > (saved.updatedAt || 0)) updated++;
      else continue;
      merged.set(id, session);
    }
    return {
      sessions: orderedSessions(merged.values()),
      added, updated, skipped: incoming.length - added - updated,
    };
  }

  window.JaluHistory = { encodeHistory, decodeHistory, mergeHistory, maxBackupBytes, maxNoteLength, orderedSessions };
})();
