(() => {
  'use strict';

  const {
    categories, plans, levelNames, dayKey, weekKey, progress, elapsed, timer, duration,
    recovery, recoveryTime, clock, longDate, strengthSetName, weekDays, validTrainingTime, normalizeSchedule, weeklySchedule,
    defaultDailyCardio, maxDailyCardio, validCardioMinutes, scheduleGoals, normalizeTargetHistory, recordWeekTargets,
  } = window.JaluTraining;
  const { encodeHistory, decodeHistory, mergeHistory, maxBackupBytes, maxNoteLength, orderedSessions, normalizeDeletedIds } = window.JaluHistory;
  const { makeShareImage } = window.JaluShareCards;
  const $ = (selector, root = document) => root.querySelector(selector);
  const main = $('#main');
  const nav = $('#nav');
  const sheet = $('#sheet');
  const sheetInner = $('#sheet-inner');
  const refreshIndicator = $('#refresh-indicator');
  const refreshLabel = $('#refresh-label');
  const storageKey = `jalu.fitness.v1:${new URL('./', location.href).pathname}`;
  const noteCarousel = window.JaluNotes.createCarousel(`${storageKey}:training-note`, () => !sheet.open);
  const dateLabel = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  const datedYearLabel = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const weekDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
  const sections = { home: ['Home', 'home'], activities: ['Activities', 'activity'], account: ['Account', 'person'] };
  const defaultProfile = { name: 'Jason', avatar: '' };
  const pastWorkoutTypes = { strength: 'Strength', cardio: 'Stamina', focus: 'Focus' };
  const pastDurations = [5, 10, 15, 20, 30, 45, 60, 90, 120, 150, 180];
  const appUrl = 'https://arazgray.github.io/jalu-fitness-tracker/';
  let storageOK = true;
  let offlineReady = false;
  let installPrompt = null;
  let filter = 'all';
  let page = '';
  let toastTimer;
  let homeStamp;
  let sheetReturn = null;
  let profileAvatar = '';
  let registrationRequest;
  let pageController;
  let refreshing = false;
  let importing = false;
  let pull = null;
  let selectedWeek = null;
  let weekSwipe = null;
  let sharePreview = null;

  const marks = {
    heart: '<path fill="currentColor" stroke="none" d="M12 21.1 3.5 13C-2.3 7.5 6.2 1 12 7c5.8-6 14.3.5 8.5 6L12 21.1Z"/>',
    bolt: '<path fill="currentColor" stroke="none" d="M14.1 1.8 2.7 14.2h7.5l-.9 8L21.4 9.7h-7.9l.6-7.9Z"/>',
    eye: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M.9 12s4-7 11.1-7 11.1 7 11.1 7-4 7-11.1 7S.9 12 .9 12Zm11.1 4.4a4.4 4.4 0 1 0 0-8.8 4.4 4.4 0 0 0 0 8.8Z"/>',
    home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6"/>',
    activity: '<path d="M2 12h5l3-7 4 14 3-7h5"/>',
    person: '<circle cx="12" cy="8" r="3.4"/><path d="M5 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    play: '<path fill="currentColor" stroke="none" d="M7 4.2a.7.7 0 0 1 1.05-.6l12 7.8a.7.7 0 0 1 0 1.2l-12 7.8a.7.7 0 0 1-1.05-.6Z"/>',
    pause: '<path d="M9 5v14m6-14v14" stroke-width="2.75"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7 3v3c0 3 5 6 5 6s5-3 5-6V3M7 21v-3c0-3 5-6 5-6s5 3 5 6v3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
    spark: '<path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"/>',
    share: '<path d="M12 16V3m-4 4 4-4 4 4M7 12H6a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2h-1"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    minus: '<path d="M5 12h14"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1"/><path d="m3 17 5-5 4 4 3-3 6 6"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
    upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="m13.5 6.5 4 4M4 20l1-5 11-11a2.8 2.8 0 0 1 4 4L9 19z"/>',
    trash: '<path d="M4 7h16m-14 0 1 13h10l1-13m-9 0V4h6v3m-5 4v5m4-5v5"/>',
    refresh: '<path d="M5 11a7 7 0 1 1 1 6m-1-6V5m0 6h6"/>',
  };

  const icon = (name, extra = '') => `<svg class="icon ${extra}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${marks[name]}</svg>`;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const plural = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;
  const displayAvatar = avatar => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(avatar) ? avatar : './assets/avatar.jpg';
  const activityPlan = session => plans[session.category]?.[session.plan] ?? { name: categories[session.category].title };
  const sessionId = now => globalThis.crypto?.randomUUID?.() ?? `${now}-${Math.random().toString(36).slice(2)}`;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      const schedule = normalizeSchedule(saved?.schedule);
      const deletedIds = normalizeDeletedIds(saved?.deletedIds);
      const deleted = new Set(deletedIds);
      const targetHistory = normalizeTargetHistory(saved?.targetHistory);
      const migrate = schedule && !targetHistory.length;
      const next = {
        profile: typeof saved?.profile?.name === 'string' ? saved.profile : { ...defaultProfile },
        sessions: Array.isArray(saved?.sessions) ? orderedSessions(saved.sessions.filter(session => !deleted.has(session.id))) : [],
        active: saved?.active || null,
        schedule, deletedIds,
        targetHistory: migrate ? recordWeekTargets([], weekKey(Date.now()), schedule) : targetHistory,
      };
      if (migrate) {
        try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { storageOK = false; }
      }
      return next;
    } catch {
      storageOK = false;
      return { profile: { ...defaultProfile }, sessions: [], active: null, schedule: null, targetHistory: [], deletedIds: [] };
    }
  }

  let state = loadState();
  const fitnessProgress = (now = Date.now()) => progress(state.sessions, now, state.targetHistory);

  function commit(changes, { requireStorage = false } = {}) {
    const next = { ...state, ...changes };
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      storageOK = true;
    } catch {
      storageOK = false;
    }
    if (storageOK || !requireStorage) state = next;
    renderDevice();
    return storageOK;
  }

  function deviceStatus() {
    if (!storageOK) return 'Device storage is unavailable. Changes may not be saved.';
    if (!navigator.onLine) return 'You’re offline. Your saved app and history are still available.';
    return offlineReady ? 'Offline ready. Jalu can open without a connection.'
      : 'After your first visit on HTTPS or localhost, Jalu can open offline.';
  }

  function renderDevice() {
    const status = $('#device-status', main);
    if (status) status.textContent = deviceStatus();
  }

  function toast(message) {
    const node = $('#toast');
    clearTimeout(toastTimer);
    node.textContent = message;
    toastTimer = setTimeout(() => { node.textContent = ''; }, 3500);
  }

  function showRefresh(mode, distance = 0) {
    if (!mode) {
      refreshIndicator.hidden = true;
      return;
    }
    const label = { pull: 'Pull to check for updates', ready: 'Release to check', checking: 'Checking for updates…' }[mode];
    if (refreshLabel.textContent !== label) refreshLabel.textContent = label;
    refreshIndicator.dataset.state = mode;
    refreshIndicator.style.setProperty('--pull-travel', `${Math.min(15, distance / 6)}px`);
    refreshIndicator.hidden = false;
  }

  function refreshBlock() {
    if (!storageOK) return 'Updates are paused because device storage is unavailable.';
    if (importing) return 'Wait for your history import to finish before updating.';
    if (sheet.open) return 'Close the open panel before updating.';
    const form = $('.profile-editor', main);
    if (form && (
      form.elements.name.value !== state.profile.name || profileAvatar !== state.profile.avatar ||
      $('[data-action="pick-photo"]', form).disabled
    )) return 'Save your profile changes before updating.';
    return '';
  }

  function withUpdateTimeout(promise) {
    let deadline;
    const timeout = new Promise((_, reject) => {
      deadline = setTimeout(() => reject(new Error('Update timed out')), 15000);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(deadline));
  }

  function waitForWorker(worker, states) {
    return new Promise((resolve, reject) => {
      const deadline = setTimeout(() => finish(new Error('Update timed out')), 15000);
      function finish(error) {
        clearTimeout(deadline);
        worker.removeEventListener('statechange', check);
        if (error) reject(error);
        else resolve();
      }
      function check() {
        if (states.includes(worker.state)) finish();
        else if (worker.state === 'redundant') finish(new Error('Update could not be installed'));
      }
      worker.addEventListener('statechange', check);
      check();
    });
  }

  async function refreshApp() {
    if (refreshing) return;
    const block = refreshBlock();
    if (block || !navigator.onLine || !registrationRequest) {
      showRefresh(null);
      toast(block || (!navigator.onLine ? 'You’re offline. Your saved app still works.' : 'App updates need HTTPS or localhost.'));
      return;
    }
    refreshing = true;
    showRefresh('checking');
    try {
      const registration = await withUpdateTimeout(registrationRequest);
      if (!registration) throw new Error('No app update service');
      // A first install already fetches all assets. Later, check the worker on the network.
      if (!registration.active && registration.installing) {
        await waitForWorker(registration.installing, ['activated']);
        toast('You’re up to date.');
        return;
      }
      await withUpdateTimeout(registration.update());
      const worker = registration.installing || registration.waiting;
      if (worker) {
        await waitForWorker(worker, ['installed', 'activating', 'activated']);
        const blocked = refreshBlock();
        if (blocked) { toast(`Update ready. ${blocked}`); return; }
        if (worker.state === 'installed') worker.postMessage({ type: 'ACTIVATE_UPDATE' });
        await waitForWorker(worker, ['activated']);
      }
      const changed = worker || (pageController && navigator.serviceWorker.controller !== pageController);
      if (changed) {
        const blocked = refreshBlock();
        if (blocked) { toast(`Update ready. ${blocked}`); return; }
        location.reload();
      } else {
        toast('You’re up to date.');
      }
    } catch {
      toast('Couldn’t check for updates. Try again while online.');
    } finally {
      refreshing = false;
      showRefresh(null);
    }
  }

  function watchPullToRefresh() {
    const threshold = 76;
    const cancel = () => {
      pull = null;
      if (!refreshing) showRefresh(null);
    };
    document.addEventListener('touchstart', event => {
      if (refreshing || sheet.open || scrollY > 1 || event.touches.length !== 1 ||
        window.visualViewport?.scale > 1.01 || event.target.closest('input, select, textarea, [contenteditable], .dock')) {
        cancel();
        return;
      }
      const touch = event.touches[0];
      pull = { x: touch.clientX, y: touch.clientY, distance: 0 };
    }, { passive: true });
    document.addEventListener('touchmove', event => {
      if (!pull) return;
      if (event.touches.length !== 1 || scrollY > 1 || sheet.open) { cancel(); return; }
      const touch = event.touches[0];
      const dy = touch.clientY - pull.y;
      const dx = Math.abs(touch.clientX - pull.x);
      if (dy < -6 || (dx > 10 && dx >= dy)) { cancel(); return; }
      if (!pull.distance && dy < 10) return;
      if (event.cancelable) event.preventDefault();
      pull.distance = Math.max(1, dy);
      showRefresh(dy >= threshold ? 'ready' : 'pull', dy);
    }, { passive: false });
    document.addEventListener('touchend', () => {
      const armed = pull && pull.distance >= threshold;
      cancel();
      if (armed) void refreshApp();
    }, { passive: true });
    document.addEventListener('touchcancel', cancel, { passive: true });
  }

  function ring(key, amount) {
    const showTip = amount > 0 && amount < 100;
    return `<span class="ring" aria-hidden="true">
      <svg viewBox="0 0 72 72" fill="none" stroke-width="5.7" aria-hidden="true">
        <g transform="rotate(-90 36 36)">
          <circle class="track" cx="36" cy="36" r="29" pathLength="100"/>
          <circle class="base-arc" cx="36" cy="36" r="29" pathLength="100" stroke-dasharray="${amount} 100"/>
          <circle class="fill-arc" cx="36" cy="36" r="29" pathLength="100" stroke-dasharray="${amount * .66} 100"/>
          ${showTip ? `<circle class="tip" cx="36" cy="36" r="29" pathLength="100" stroke-dasharray="2.4 100" stroke-dashoffset="${-amount + 2.4}"/>` : ''}
        </g>
      </svg>${icon(categories[key].icon)}
    </span>`;
  }

  function meter(ratio, label, data = '') {
    return `<div class="meter" role="meter" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(ratio * 100)}" ${data}><span style="--amount:${ratio * 100}%"></span></div>`;
  }

  function dateRange(start) {
    const monday = new Date(`${start}T12:00:00`);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const year = monday.getFullYear();
    const endYear = sunday.getFullYear();
    return `${weekDate.format(monday)}${year !== endYear ? `, ${year}` : ''} – ${weekDate.format(sunday)}${endYear !== new Date().getFullYear() || year !== endYear ? `, ${endYear}` : ''}`;
  }

  function shiftWeek(start, steps) {
    const date = new Date(`${start}T12:00:00`);
    date.setDate(date.getDate() + steps * 7);
    return dayKey(date);
  }

  function weekBounds() {
    const current = weekKey(Date.now());
    let first = shiftWeek(current, -1);
    for (const session of state.sessions) {
      if (session.week < first) first = session.week;
    }
    const firstPlan = state.targetHistory[0]?.week;
    if (firstPlan && firstPlan < first) first = firstPlan;
    const start = selectedWeek ? (selectedWeek < first ? first : selectedWeek > current ? current : selectedWeek) : current;
    return { first, current, start };
  }

  function statsForWeek(start) {
    return fitnessProgress(new Date(`${start}T12:00:00`).getTime());
  }

  function targetValue(stat, category) {
    const value = Math.floor(stat.value);
    return stat.goal > 0 ? `${value} / ${stat.goal} ${category.unit}` : `${value} ${category.unit} · No target`;
  }

  function weeklyPanel(direction = 0) {
    const { first, current, start } = weekBounds();
    const stats = statsForWeek(start);
    return `<div class="weekly-head">
      <div><p class="eyebrow">${start === current ? 'This week' : 'Past week'}</p><h2 id="weekly-title">Weekly targets</h2></div>
      <button class="icon-button" type="button" aria-label="Share weekly targets" data-action="share-week">${icon('share')}</button>
    </div>
    <div class="week-switcher" role="group" aria-label="Browse weekly targets">
      <button class="icon-button plain-icon" type="button" aria-label="Previous week" aria-disabled="${start <= first}" data-action="step-week" data-step="-1">${icon('chevron', 'note-previous')}</button>
      <span class="week-range" data-week-swipe>${esc(dateRange(start))}</span>
      <button class="icon-button plain-icon" type="button" aria-label="Next week" aria-disabled="${start >= current}" data-action="step-week" data-step="1">${icon('chevron')}</button>
    </div>
    <div class="weekly-swipe" data-week-swipe>
      <ul class="weekly-meters" ${direction ? `data-slide-from="${direction < 0 ? 'left' : 'right'}"` : ''}>
        ${Object.entries(categories).map(([key, cat]) => `<li class="${key}">
          <div class="metric-caption"><span class="metric-name">${icon(cat.icon)}${cat.short}</span>
            <span class="metric-value">${targetValue(stats[key], cat)}</span></div>
          ${stats[key].goal > 0 ? meter(stats[key].weekRatio, `${cat.short} weekly target`) : ''}
        </li>`).join('')}
      </ul>
    </div>
    <p class="weekly-foot">Cardio uses moderate-equivalent minutes.</p>`;
  }

  function stepWeek(direction, focusControl = false) {
    const content = $('[data-weekly-content]', main);
    if (!content) return;
    const { first, current, start } = weekBounds();
    const next = shiftWeek(start, direction);
    if (next < first || next > current) return;
    selectedWeek = next === current ? null : next;
    content.innerHTML = weeklyPanel(direction);
    $('[data-week-announcement]', main).textContent = `Weekly targets for ${dateRange(next)}`;
    if (focusControl) $(`[data-step="${direction}"]`, content).focus({ preventScroll: true });
  }

  function trainingDayText(schedule) {
    const next = schedule.next;
    return next ? `Next workout: ${next.today ? 'today' : weekDays[next.index]} at ${clock.format(next.date)}` : '';
  }

  function formatTrainingTime(time) {
    const [hour, minute] = time.split(':').map(Number);
    return clock.format(new Date(2000, 0, 1, hour, minute));
  }

  function scheduleSummary(days, cardio) {
    return `${plural(days, 'training day')} · ${plural(7 - days, 'rest day')} · ${cardio} cardio min`;
  }

  function schedulePanel(plan) {
    const targets = scheduleGoals(state.schedule);
    return `<section class="panel schedule-panel" aria-labelledby="schedule-title">
      <div class="panel-heading">
        <div><p class="eyebrow">Weekly schedule</p><h2 id="schedule-title">Workout mode</h2></div>
        <button class="button" type="button" data-action="edit-schedule">${icon('calendar')}${plan ? 'Edit plan' : 'Set plan'}</button>
      </div>
      ${plan ? `<p class="schedule-count">${scheduleSummary(targets.strength, targets.cardio)}</p>
        <ul class="schedule-days" aria-label="Training and rest days">
          ${state.schedule.map((day, index) => `<li class="${day ? 'is-training' : 'is-rest'} ${index === plan.today ? 'is-today' : ''}" ${index === plan.today ? 'aria-current="date"' : ''}>
            <span aria-hidden="true">${weekDays[index].slice(0, 2)}</span>
            <span class="visually-hidden">${weekDays[index]}: ${day ? `training at ${esc(formatTrainingTime(day.time))}, ${day.cardio} cardio minutes` : 'rest day'}</span>
            <span>${day ? 'Train' : 'Rest'}</span>
          </li>`).join('')}
        </ul>
        <p class="schedule-status">${plan.training ? `Today’s training time: ${esc(formatTrainingTime(state.schedule[plan.today].time))}` : 'Planned rest day today'}</p>
        <p class="schedule-next" data-schedule-next>${esc(trainingDayText(plan))}</p>` :
        '<p class="schedule-next">Choose training days, times, and cardio minutes. The other days become rest days.</p>'}
    </section>`;
  }

  function showSchedule() {
    const days = state.schedule || normalizeSchedule(['18:00', '18:00', null, '18:00', null, '18:00', null]);
    const targets = scheduleGoals(days);
    openSheet({
      title: 'Workout schedule', label: 'Workout mode',
      body: `<p class="sheet-intro">Training days set your Strength goal. Cardio minutes add up; enter 0 for none. Changes start this week.</p>
        <form class="sheet-form" data-form="schedule">
          <fieldset class="choice-set">
            <legend>Weekly training days</legend>
            ${days.map((day, index) => `<div class="schedule-row ${day ? 'is-training' : ''}">
              <label class="schedule-choice"><input type="checkbox" name="training-day" value="${index}" ${day ? 'checked' : ''}><span>${weekDays[index]}</span></label>
              <span class="schedule-rest" ${day ? 'hidden' : ''}>Rest day</span>
              <div class="schedule-fields" ${day ? '' : 'hidden'}>
                <label class="field schedule-time"><span>Time</span>
                  <input type="time" name="time-${index}" aria-label="${weekDays[index]} workout time" value="${day?.time || '18:00'}" required ${day ? '' : 'disabled'}>
                </label>
                <label class="field"><span>Cardio min</span>
                  <input type="number" name="cardio-${index}" aria-label="${weekDays[index]} cardio minutes" value="${day?.cardio ?? defaultDailyCardio}"
                    min="0" max="${maxDailyCardio}" step="1" inputmode="numeric" data-schedule-cardio required ${day ? '' : 'disabled'}>
                </label>
              </div>
            </div>`).join('')}
          </fieldset>
          <p class="schedule-count" data-schedule-count aria-live="polite">${scheduleSummary(targets.strength, targets.cardio)}</p>
          <p class="schedule-next">Unchecked days are rest days. Cardio goals use moderate-equivalent minutes.</p>
          <p class="form-error" role="alert" hidden></p>
          <div class="button-row">
            ${state.schedule ? '<button class="button" type="button" data-action="clear-schedule">Remove plan</button>' : ''}
            <button class="button primary" type="submit">${icon('check')} Save schedule</button>
          </div>
        </form>`,
    });
  }

  function changeScheduleDay(input) {
    const row = input.closest('.schedule-row');
    const fields = $('.schedule-fields', row);
    row.classList.toggle('is-training', input.checked);
    fields.hidden = !input.checked;
    for (const field of fields.querySelectorAll('input')) field.disabled = !input.checked;
    $('.schedule-rest', row).hidden = input.checked;
    updateScheduleSummary(input.form);
  }

  function updateScheduleSummary(form) {
    const days = form.querySelectorAll('[name="training-day"]:checked').length;
    const cardio = [...form.querySelectorAll('[data-schedule-cardio]:enabled')]
      .map(field => Number(field.value)).filter(validCardioMinutes).reduce((sum, minutes) => sum + minutes, 0);
    $('[data-schedule-count]', form).textContent = scheduleSummary(days, cardio);
  }

  function saveSchedule(form, clear = false) {
    const data = new FormData(form);
    const selected = new Set(data.getAll('training-day'));
    const days = weekDays.map((_, index) => {
      if (!selected.has(String(index))) return null;
      const time = data.get(`time-${index}`);
      const raw = data.get(`cardio-${index}`);
      const cardio = raw === null || raw === '' ? NaN : Number(raw);
      return validTrainingTime(time) && validCardioMinutes(cardio) ? { time, cardio } : null;
    });
    if (!clear && (!selected.size || days.filter(Boolean).length !== selected.size)) {
      formError(form, 'Choose at least one training day and enter a time and cardio minutes for each selected day.');
      return;
    }
    const schedule = clear ? null : normalizeSchedule(days);
    const targetHistory = recordWeekTargets(state.targetHistory, weekKey(Date.now()), schedule);
    if (!commit({ schedule, targetHistory }, { requireStorage: true })) {
      formError(form, 'Couldn’t update the schedule. Check that device storage is available.');
      return;
    }
    selectedWeek = null;
    refreshHome();
    sheetReturn = $('[data-action="edit-schedule"]', main);
    sheet.close();
    toast(clear ? 'Workout schedule removed.' : 'Workout schedule saved.');
  }

  function renderCard(key, stat, cooldown, plannedRest) {
    const cat = categories[key];
    const active = state.active?.category === key;
    const doneToday = state.sessions.some(session => session.category === key && session.day === dayKey(Date.now()));
    const prompt = active ? (state.active.finishedAt ? 'Ready to save' : 'Session in progress')
      : doneToday && key !== 'strength' ? 'Session complete today' : cat.caption;
    return `<article class="training-card ${key}">
      <h2 class="training-heading"><button class="training-launch" type="button" data-action="workout" data-key="${key}" aria-label="${active ? 'Open' : 'Start'} ${cat.title}, level ${stat.level} of 4">
        <span class="training-copy">
          <strong class="training-title">${cat.title}</strong>
          <span class="training-level">Level <b>${stat.level}/4</b></span>
          <span class="training-caption">${prompt}</span>
        </span>
        ${ring(key, stat.level === 4 ? 100 : stat.level * 25 + stat.fraction * 25)}
        ${icon(active ? 'chevron' : 'play', 'chevron')}
      </button></h2>
      ${key === 'strength' ? `<div class="workout-window ${(cooldown || plannedRest) && !active ? 'is-recovering' : ''}">
        <div>
          <p class="window-copy">${icon((cooldown || plannedRest) && !active ? 'clock' : 'hourglass')}
            ${plannedRest && !active ? 'Planned rest day' : cooldown && !active ? 'Workout complete' : 'Workout window'}</p>
          <p class="window-status" data-recovery-label>${active ? 'Your session is open' : cooldown
            ? `Rest and recover · ${recoveryTime(cooldown.left)} left` : plannedRest ? 'Training is still available' : 'Ready to lift'}</p>
        </div>
        <button class="window-action" type="button" data-action="workout" data-key="strength" aria-label="${active ? 'Open strength session' : 'Start strength workout'}">
          ${icon(active ? 'arrow' : 'play')}${active ? 'Open' : 'Start'}
        </button>
        ${meter(active ? 1 : cooldown?.fraction ?? (plannedRest ? 0 : 1), cooldown && !active ? 'Recovery progress' : 'Workout window', cooldown && !active ? 'data-recovery-meter' : '')}
      </div>` : ''}
    </article>`;
  }

  function renderHome() {
    const stats = fitnessProgress();
    const cooldown = recovery(state.sessions);
    const plan = weeklySchedule(state.schedule);
    const today = dayKey(Date.now());
    homeStamp = `${today}:${Boolean(cooldown)}`;
    return `<section class="player" aria-label="Your profile">
      <div>
        <p class="eyebrow">Player profile</p>
        <p class="player-name">${esc(state.profile.name)}</p>
        <p class="player-status ${!state.active && plan && !plan.training ? 'is-rest' : ''}"><span class="status-dot"></span>${state.active ? 'Session in progress' : plan && !plan.training ? 'Planned rest day' : 'Ready to train'}</p>
      </div>
      <a href="#account" class="avatar-link" aria-label="Edit your profile">
        <div class="avatar"><img src="${displayAvatar(state.profile.avatar)}" alt="" width="66" height="66"></div>
      </a>
    </section>
    <div class="home-grid">
      <section aria-labelledby="fitness-title">
        <div class="section-head">
          <h1 id="fitness-title">Fitness</h1><span class="eyebrow">Training levels</span>
        </div>
        <div class="training-stack">${Object.keys(categories).map(key => renderCard(key, stats[key], cooldown, plan && !plan.training)).join('')}</div>
      </section>
      <aside class="side-stack" aria-label="Workout schedule, weekly progress, and training notes">
        ${schedulePanel(plan)}
        <section class="panel weekly" aria-labelledby="weekly-title">
          <div data-weekly-content>${weeklyPanel()}</div>
          <span class="visually-hidden" data-week-announcement aria-live="polite"></span>
        </section>
        <section class="panel field-note" aria-labelledby="training-note-title" aria-roledescription="carousel" data-training-notes>
          <div class="note-header">
            <div class="note-label"><span class="note-icon">${icon('spark')}</span><h2 class="eyebrow" id="training-note-title">Training note</h2></div>
            <span class="note-count" data-note-count aria-hidden="true"></span>
          </div>
          <div class="note-viewport" data-note-viewport></div>
          <div class="note-footer">
            <button class="text-button" type="button" data-action="guide">How levels work ${icon('arrow')}</button>
            <div class="note-controls" role="group" aria-label="Training note controls">
              <button class="icon-button" type="button" data-note-step="-1" aria-label="Previous training note">${icon('chevron', 'note-previous')}</button>
              <button class="icon-button" type="button" data-note-toggle aria-label="Pause training notes"><span data-note-play hidden>${icon('play')}</span><span data-note-pause>${icon('pause')}</span></button>
              <button class="icon-button" type="button" data-note-step="1" aria-label="Next training note">${icon('chevron')}</button>
            </div>
          </div>
          <span class="visually-hidden" data-note-announcement aria-live="polite" aria-atomic="true"></span>
        </section>
      </aside>
    </div>`;
  }

  function totals(sessions = state.sessions) {
    return sessions.reduce((sum, session) => {
      sum.count++;
      sum.seconds += session.seconds;
      sum.by[session.category]++;
      sum.secondsBy[session.category] += session.seconds;
      sum.cardioSeconds += (session.moderateSeconds || 0) + 2 * (session.vigorousSeconds || 0);
      sum.sets += session.sets.length;
      return sum;
    }, {
      count: 0, seconds: 0, cardioSeconds: 0, sets: 0,
      by: { strength: 0, cardio: 0, focus: 0 }, secondsBy: { strength: 0, cardio: 0, focus: 0 },
    });
  }

  function visualActivityStats(sum) {
    return `<div class="stats-card">
      <div class="stats-identity">
        <span class="stats-brand"><img src="./assets/logo.svg" alt="" width="25" height="25"><span class="eyebrow">All time</span></span>
        <span class="stats-player"><img src="${displayAvatar(state.profile.avatar)}" alt="" width="26" height="26"><span>${esc(state.profile.name)}</span></span>
      </div>
      <div class="panel-heading stats-title">
        <div><h2>Total stats</h2><p>${plural(sum.count, 'session')} · ${duration(sum.seconds)} logged</p></div>
        <button class="icon-button" type="button" aria-label="Share total stats" data-action="share-total">${icon('share')}</button>
      </div>
      <ul class="stats-breakdown">
        ${Object.entries(categories).map(([key, cat]) => `<li class="${key}">
          <div class="stats-line">
            <span class="metric-name">${icon(cat.icon)}${cat.short}</span>
            <strong data-stat-time="${key}">${duration(sum.secondsBy[key])}</strong>
          </div>
          <p data-stat-sessions="${key}">${plural(sum.by[key], 'session')}${key === 'strength' ? ` · ${plural(sum.sets, 'set')}` : key === 'cardio' ? ` · ${duration(sum.cardioSeconds)} moderate-equivalent` : ''}</p>
          ${meter(sum.seconds ? sum.secondsBy[key] / sum.seconds : 0, `${cat.short} share of logged time`)}
        </li>`).join('')}
      </ul>
      <p class="stats-key">Bars show each category’s share of logged time.</p>
    </div>`;
  }

  function logRows() {
    const filtered = state.sessions.filter(session => filter === 'all' || session.category === filter);
    if (!filtered.length) return `<div class="empty">${icon('activity')}
      <h3>${state.sessions.length ? 'Nothing in this category yet' : 'Your log is empty'}</h3>
      <p>${state.sessions.length ? 'Try another filter to see your activities.' : 'Add a past workout or finish a session to start your log.'}</p>
      ${!state.sessions.length ? '<a class="text-button" href="#home">Go to Fitness →</a>' : ''}
    </div>`;
    const grouped = new Map();
    for (const session of filtered) {
      if (!grouped.has(session.day)) grouped.set(session.day, []);
      grouped.get(session.day).push(session);
    }
    const thisYear = new Date().getFullYear();
    return [...grouped].sort(([a], [b]) => b.localeCompare(a)).map(([day, sessions]) => `<section class="log-day">
      <div class="log-day-head">
        <h3 class="eyebrow">${esc((Number(day.slice(0, 4)) === thisYear ? dateLabel : datedYearLabel).format(new Date(`${day}T12:00:00`)))}</h3>
        <button class="icon-button plain-icon day-share" type="button" aria-label="Share stats for ${esc(longDate.format(new Date(`${day}T12:00:00`)))}" data-action="share-day" data-day="${esc(day)}">${icon('share')}<span>Share day</span></button>
      </div>
      ${sessions.map(session => {
        const cat = categories[session.category];
        return `<div class="log-row ${session.category}">
          <button class="log-open" type="button" data-action="details" data-id="${esc(session.id)}">
            <span class="log-icon">${icon(cat.icon)}</span>
            <span><strong>${activityPlan(session).name}</strong><small>${cat.short} · ${duration(session.seconds)} · ${esc(clock.format(session.ended))}${session.manual ? ' · Manual' : ''}</small></span>
          </button>
        </div>`;
      }).join('')}
    </section>`).join('');
  }

  function renderActivities() {
    const sum = totals();
    return `<header class="page-heading activity-heading"><p class="eyebrow">Your training log</p>
      <div class="activity-heading-row"><h1>Activities</h1>
        <button class="button primary" type="button" data-action="add-workout">${icon('plus')} Add workout</button>
      </div>
      <p>Add past workouts, check your totals, or share a day’s stats.</p>
    </header>
    <div class="page-layout activity-layout">
      <section class="panel summary-panel">
        ${visualActivityStats(sum)}
        <div class="history-transfer">
          <p>Move your activities and notes between devices with a JSON file.</p>
          <div class="button-row">
            <button class="button" type="button" data-action="export-history">${icon('download')} Export</button>
            <button class="button" type="button" data-action="import-history" ${importing ? 'disabled' : ''}>${icon('upload')} Import</button>
            <input class="file-input" type="file" id="history-file" accept=".json,application/json" tabindex="-1" aria-label="Choose a Jalu activity export">
          </div>
        </div>
      </section>
      <section class="panel list-panel">
        <div class="panel-heading"><div><h2>Session history</h2><p>Newest first</p></div></div>
        <div class="filter-bar" role="group" aria-label="Filter history">
          ${[['all', 'All'], ...Object.entries(categories).map(([key, cat]) => [key, cat.short])].map(([key, name]) =>
            `<button type="button" data-action="filter" data-key="${key}" aria-pressed="${key === filter}">${name}</button>`).join('')}
        </div>
        <div id="log-list">${logRows()}</div>
      </section>
    </div>`;
  }

  function renderAccount() {
    profileAvatar = state.profile.avatar;
    return `<header class="page-heading"><p class="eyebrow">Make it yours</p><h1>Account</h1>
      <p>Your profile and training history live on this device.</p></header>
    <div class="page-layout">
      <section class="panel settings-panel">
        <h2>Player profile</h2><p>Choose the name and photo you see on Home.</p>
        <form class="profile-editor" data-form="profile">
          <div class="avatar-editor">
            <div class="avatar"><img id="profile-preview" src="${displayAvatar(profileAvatar)}" alt="Avatar preview" width="68" height="68"></div>
            <input class="file-input" type="file" id="profile-photo" accept="image/jpeg,image/png,image/webp" tabindex="-1" aria-label="Choose an avatar image">
            <button class="button" type="button" data-action="pick-photo">${icon('image')} Choose photo</button>
            <button class="text-button" type="button" data-action="remove-photo" ${profileAvatar ? '' : 'hidden'}>Use default</button>
          </div>
          <span class="avatar-note" id="photo-notice" role="status">JPG, PNG or WebP · up to 15 MB</span>
          <label class="field"><span>Display name</span>
            <input name="name" value="${esc(state.profile.name)}" required maxlength="32" autocomplete="nickname" placeholder="Your name">
          </label>
          <div><button type="submit" class="button primary">Save profile</button></div>
        </form>
      </section>
      <section class="panel settings-panel">
        <h2>Offline and privacy</h2>
        <p id="device-status">${deviceStatus()}</p>
        <p>No account or sync server. Clearing site data removes your profile and training history. Nothing is shared unless you choose to share it.</p>
        <div class="settings-actions">
          <button class="text-button" type="button" data-action="install">${icon('download')} Install on your device</button>
          <button class="text-button" type="button" data-action="refresh">${icon('refresh')} Check for updates</button>
        </div>
      </section>
    </div>`;
  }

  function dateTimeLocal(value) {
    const date = new Date(value);
    const pad = number => String(number).padStart(2, '0');
    return `${dayKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function activityDateField(ended = Date.now()) {
    const limit = dateTimeLocal(Math.max(ended, Date.now()));
    return `<label class="field"><span>Date and time</span>
      <input name="ended" type="datetime-local" value="${dateTimeLocal(ended)}" min="1900-01-01T00:00" max="${limit}" required>
      <small>When the workout ended, in your local time.</small>
    </label>`;
  }

  function readActivityEnd(field, now, original) {
    const value = field.value;
    // A note-only edit shouldn't round the original timestamp or change its training day.
    if (original !== undefined && value === dateTimeLocal(original)) return original;
    const ended = new Date(value).getTime();
    return Number.isFinite(ended) && ended <= now && value >= field.min && dateTimeLocal(ended) === value ? ended : NaN;
  }

  function activityNotesField(notes = '') {
    return `<label class="field"><span>Workout notes (optional)</span>
      <textarea class="workout-notes-input" name="notes" maxlength="${maxNoteLength}" rows="3" placeholder="How did it go?">${esc(notes)}</textarea>
      <small>Included in history exports, but not when you share your stats.</small>
    </label>`;
  }

  const readNotes = form => form.elements.notes.value.trim().slice(0, maxNoteLength);

  function pastTypeField(category) {
    return `<label class="field"><span>Type</span>
      <select name="category">${Object.entries(pastWorkoutTypes).map(([key, label]) =>
        `<option value="${key}" ${key === category ? 'selected' : ''}>${label}</option>`).join('')}</select>
    </label>`;
  }

  function pastEffortField(category, effort = 'moderate') {
    const hidden = category !== 'cardio';
    return `<label class="field" data-past-effort ${hidden ? 'hidden' : ''}><span>Stamina effort</span>
      <select name="effort" ${hidden ? 'disabled' : ''}>${[['easy', 'Easy'], ['moderate', 'Moderate'], ['vigorous', 'Vigorous']].map(([key, label]) =>
        `<option value="${key}" ${key === effort ? 'selected' : ''}>${label}</option>`).join('')}</select>
      <small>Vigorous minutes count double toward the weekly target; easy minutes go in the log only.</small>
    </label>`;
  }

  const recordedEffort = session => session.category !== 'cardio' ? 'moderate'
    : session.vigorousSeconds ? 'vigorous' : session.moderateSeconds ? 'moderate' : 'easy';

  function formError(form, message) {
    const error = $('.form-error', form);
    error.hidden = false;
    error.textContent = message;
  }

  function showPastWorkout() {
    openSheet({
      key: 'strength', label: 'Activity log', title: 'Add past workout',
      body: `<form class="sheet-form" data-form="past-workout">
        <p class="sheet-intro">Manual workouts count toward your stats for the date you enter.</p>
        ${pastTypeField('strength')}
        ${activityDateField()}
        <label class="field"><span>Duration</span>
          <select name="minutes">${pastDurations.map(minutes => `<option value="${minutes}" ${minutes === 20 ? 'selected' : ''}>${duration(minutes * 60)}</option>`).join('')}</select>
        </label>
        ${pastEffortField('strength')}
        ${activityNotesField()}
        <p class="form-error" role="alert" hidden></p>
        <button class="button primary" type="submit">${icon('check')} Save workout</button>
      </form>`,
    });
  }

  function showPastEffort(form) {
    const key = form.elements.category.value;
    if (!Object.hasOwn(pastWorkoutTypes, key)) return;
    const cardio = key === 'cardio';
    $('[data-past-effort]', form).hidden = !cardio;
    form.elements.effort.disabled = !cardio;
    const content = form.closest('.sheet-content');
    content.classList.remove('strength', 'cardio', 'focus');
    content.classList.add(key);
    $('.sheet-head .eyebrow', content).innerHTML = `${icon(categories[key].icon)}Activity log`;
  }

  function savePastWorkout(form) {
    const data = new FormData(form);
    const category = data.get('category');
    const now = Date.now();
    const ended = readActivityEnd(form.elements.ended, now);
    const minutes = Number(data.get('minutes'));
    if (!Number.isFinite(ended)) {
      formError(form, 'Choose a valid date and time in the past or the current minute.');
      return;
    }
    if (!Object.hasOwn(pastWorkoutTypes, category) || !pastDurations.includes(minutes)) return;
    const seconds = minutes * 60;
    const effort = category === 'cardio' ? data.get('effort') : null;
    const session = {
      id: sessionId(now), category, plan: null, manual: true,
      started: ended - seconds * 1000, ended, day: dayKey(ended), week: weekKey(ended), seconds, sets: [],
      moderateSeconds: effort === 'moderate' ? seconds : 0, vigorousSeconds: effort === 'vigorous' ? seconds : 0, distance: null,
      notes: readNotes(form),
    };
    const oldLevel = fitnessProgress(now)[category].level;
    if (!commit({ sessions: orderedSessions([session, ...state.sessions]) }, { requireStorage: true })) {
      formError(form, 'Couldn’t save this workout. Check that device storage is available and try again.');
      return;
    }
    filter = 'all';
    main.innerHTML = renderActivities();
    sheetReturn = $('[data-action="add-workout"]', main);
    sheet.close();
    const level = fitnessProgress(now)[category].level;
    toast(level > oldLevel ? `Workout added. ${categories[category].short} level ${level}/4 unlocked.` : 'Workout added to Activities.');
  }

  function route() {
    const hash = location.hash.slice(1);
    const next = Object.hasOwn(sections, hash) ? hash : 'home';
    const previous = page;
    if (sheet.open) sheet.close();
    page = next;
    renderPage();
    if (previous && previous !== next) {
      window.scrollTo(0, 0);
      main.focus({ preventScroll: true });
    }
  }

  function renderPage() {
    nav.innerHTML = Object.entries(sections).map(([key, [name, symbol]]) => `<a href="#${key}" ${page === key ? 'aria-current="page"' : ''}>${icon(symbol)}${name}</a>`).join('');
    main.innerHTML = page === 'activities' ? renderActivities() : page === 'account' ? renderAccount() : renderHome();
    noteCarousel.mount($('[data-training-notes]', main));
  }

  function refreshHome() {
    if (page !== 'home') return;
    main.innerHTML = renderHome();
    noteCarousel.mount($('[data-training-notes]', main));
  }

  function openSheet({ title, label, key = '', body, minimize = false }) {
    clearSharePreview();
    const wasOpen = sheet.open;
    if (!wasOpen) sheetReturn = document.activeElement;
    sheetInner.innerHTML = `<div class="sheet-content ${key}">
      <header class="sheet-head"><div>
        <p class="eyebrow">${key ? icon(categories[key].icon) : ''}${label}</p>
        <h2 id="sheet-title" tabindex="-1">${title}</h2>
      </div>
      <button class="icon-button plain-icon" type="button" data-action="close" aria-label="${minimize ? 'Minimize session' : 'Close dialog'}">${icon(minimize ? 'minus' : 'close')}</button>
      </header>${body}
    </div>`;
    if (!wasOpen) sheet.showModal();
    noteCarousel.schedule();
    sheet.scrollTop = 0;
    $('#sheet-title').focus({ preventScroll: true });
  }

  function showWorkout(key) {
    if (state.active) {
      if (state.active.category === key) return showCurrentSession();
      return openSheet({
        title: 'One session at a time', label: categories[key].short, key,
        body: `<p class="sheet-intro">Your ${activityPlan(state.active).name.toLowerCase()} session is still open. Finish or discard it before you start another.</p>
          <button class="button primary full" type="button" data-action="open-active">Open current session ${icon('arrow')}</button>`,
      });
    }

    const now = Date.now();
    const active = {
      id: sessionId(now), category: key, plan: null,
      started: now, runningSince: now, elapsed: 0, restUntil: null, finishedAt: null, sets: [],
    };
    commit({ active });
    refreshHome();
    showCurrentSession();
  }

  function recentSets(active) {
    if (!active.sets.length) return '';
    return `${active.sets.slice(-3).map((set, index, recent) => {
      const number = active.sets.length - recent.length + index + 1;
      return `<span class="set-chip">${esc(setDescription(active, set, number))}</span>`;
    }).join('')}<button class="text-button" type="button" data-action="undo-set">Undo last set</button>`;
  }

  function renderStrengthLog(active) {
    const last = active.sets.at(-1);
    return `<form class="set-form" data-form="set">
      <label class="field"><span>Exercise name (optional)</span>
        <input name="exercise" maxlength="60" value="${esc(last ? strengthSetName(active, last) : '')}" placeholder="Name your exercise" autocomplete="off">
      </label>
      <div class="field-pair">
        <label class="field"><span>Reps</span><input name="reps" type="number" min="1" max="1000" step="1" value="${last?.reps ?? 10}" inputmode="numeric" required></label>
        <label class="field"><span>Load (kg, optional)</span><input name="load" type="number" min="0" max="1000" step="0.01" value="${last && typeof last.name === 'string' ? last.load ?? '' : ''}" placeholder="Optional" inputmode="decimal"></label>
      </div>
      <button type="submit" class="button">Log set</button>
    </form>
    <div class="set-list" data-recent-sets aria-live="polite">${recentSets(active)}</div>`;
  }

  function showCurrentSession() {
    if (!state.active) return sheet.close();
    // An older app may have been closed with a finished session still in review.
    if (state.active.finishedAt) return showReview();
    const active = state.active;
    const key = active.category;
    const plan = activityPlan(active);
    const schedule = weeklySchedule(state.schedule);
    const recoveryHint = key === 'strength' && recovery(state.sessions);
    openSheet({
      key, title: plan.name, label: `${categories[key].short} session`, minimize: true,
      body: `<div class="workout-clock">
          ${key === 'focus' ? `<div class="session-timer-icon">${icon('eye')}</div>` : ''}
          <time data-live-time aria-label="Elapsed time"></time><p data-live-label></p>
        </div>
        ${key === 'strength' ? (recoveryHint ? '<p class="sheet-intro">Give the same muscles about 48 hours between harder workouts. You can still train other muscle groups.</p>'
          : schedule && !schedule.training ? '<p class="sheet-intro">Today is a planned rest day. You can still finish and log this workout.</p>' : '')
          : `<p class="sheet-intro" data-live-cue>${key === 'cardio' ? 'Ease in and finish at a comfortable pace.' : 'Find a comfortable position and let your breath settle.'}</p>`}
        <div class="session-footer">
          <div class="button-row">
            <button class="button" type="button" data-action="pause"></button>
            <button class="button primary" type="button" data-action="finish">${icon('check')} Finish</button>
          </div>
          ${key === 'strength' ? `<details class="edit-sets session-sets" ${active.sets.length ? 'open' : ''}>
            <summary>Log sets (optional)</summary>
            <div class="session-extra">
              <div class="rest-row"><span data-live-rest></span><button class="text-button" type="button" data-action="skip-rest">Clear rest</button></div>
              ${renderStrengthLog(active)}
            </div>
          </details>` : ''}
          <button type="button" class="text-button" data-action="discard-confirm">Discard session</button>
        </div>`,
    });
    tickSession();
  }

  function tickSession() {
    const time = $('[data-live-time]', sheet);
    const active = state.active;
    if (!active || !sheet.open || !time) return;
    const ms = elapsed(active);
    const paused = active.runningSince === null;
    const setText = (node, text) => { if (node && node.textContent !== text) node.textContent = text; };
    setText(time, timer(ms));
    setText($('[data-action="pause"]', sheet), paused ? 'Resume' : 'Pause');
    if (active.category === 'strength') {
      const left = Math.max(0, (active.restUntil || 0) - Date.now());
      setText($('[data-live-rest]', sheet), left ? `Rest timer · ${timer(left + 999)}` : 'Log a set to start 90 sec of rest');
      $('[data-action="skip-rest"]', sheet).hidden = left === 0;
      setText($('[data-live-label]', sheet), `${plural(active.sets.length, 'set')} logged${paused ? ' · paused' : ''}`);
    } else {
      setText($('[data-live-label]', sheet), paused ? 'Paused' : 'Elapsed time');
      if (active.category === 'focus') {
        const prompts = plans.focus[0].prompts;
        setText($('[data-live-cue]', sheet), prompts[Math.floor(ms / 30000) % prompts.length]);
      }
    }
  }

  function updateMeter(node, ratio) {
    if (!node) return;
    node.setAttribute('aria-valuenow', Math.round(ratio * 100));
    node.firstElementChild.style.setProperty('--amount', `${ratio * 100}%`);
  }

  function updateSets() {
    const node = $('[data-recent-sets]', sheet);
    if (!node || !state.active) return;
    node.innerHTML = recentSets(state.active);
    tickSession();
  }

  function logSet(form) {
    const active = state.active;
    if (!active || active.category !== 'strength' || active.finishedAt) return;
    const data = new FormData(form);
    const set = { name: data.get('exercise').trim(), reps: Number(data.get('reps')), load: data.get('load') ? Number(data.get('load')) : null };
    commit({ active: { ...active, restUntil: Date.now() + 90000, sets: [...active.sets, set] } });
    updateSets();
  }

  function undoSet() {
    const active = state.active;
    if (!active?.sets.length) return;
    commit({ active: { ...active, sets: active.sets.slice(0, -1), restUntil: null } });
    updateSets();
    ($('[data-action="undo-set"]', sheet) || $('.set-form button', sheet)).focus({ preventScroll: true });
  }

  function togglePause() {
    const active = state.active;
    if (!active || active.finishedAt) return;
    const now = Date.now();
    const running = active.runningSince !== null;
    commit({ active: { ...active, elapsed: elapsed(active, now), runningSince: running ? null : now } });
    tickSession();
  }

  function finishSession() {
    const active = state.active;
    if (!active || active.finishedAt) return;
    const now = Date.now();
    saveCompletedSession(active, now, Math.floor(elapsed(active, now) / 1000), { notes: active.notes || '' });
  }

  function showReview() {
    const active = state.active;
    const key = active.category;
    const seconds = Math.floor(elapsed(active) / 1000);
    openSheet({
      key, title: 'Review session', label: categories[key].short, minimize: true,
      body: `<dl class="facts"><div><dt>Activity</dt><dd>${activityPlan(active).name}</dd></div>
        <div><dt>Logged time</dt><dd>${duration(seconds)}</dd></div>
        ${key === 'strength' ? `<div><dt>Sets</dt><dd>${active.sets.length}</dd></div>` : ''}</dl>
        <form class="sheet-form" data-form="save-session" data-id="${esc(active.id)}">
          ${key === 'cardio' ? `<p class="callout">Enter only the minutes you actually spent at each effort. Easy movement still counts in your logged time.</p>
            <div class="field-pair">
              <label class="field"><span>Moderate minutes</span><input type="number" name="moderate" min="0" max="${Math.floor(seconds / 60)}" step="1" value="0" inputmode="numeric"><small>Talk, but not sing</small></label>
              <label class="field"><span>Vigorous minutes</span><input type="number" name="vigorous" min="0" max="${Math.floor(seconds / 60)}" step="1" value="0" inputmode="numeric"><small>Only a few words at a time</small></label>
            </div>
            <label class="field"><span>Distance (km)</span><input type="number" name="distance" min="0" max="1000" step="0.01" placeholder="Optional" inputmode="decimal"></label>
            <p class="form-error" role="alert" hidden></p>` : ''}
          ${key === 'focus' && seconds < 300 ? '<p class="callout">Short practices still go in the log. A practice of at least five minutes counts toward the weekly app goal.</p>' : ''}
          ${activityNotesField(active.notes)}
          <div class="button-row"><button type="button" class="button" data-action="back-session">Back to session</button>
            <button type="submit" class="button primary">${icon('check')} Save activity</button></div>
          <div><button type="button" class="text-button" data-action="discard-confirm">Discard session</button></div>
        </form>`,
    });
  }

  function keepReviewNotes() {
    const form = $('[data-form="save-session"]', sheet);
    if (!form || state.active?.id !== form.dataset.id) return;
    const notes = readNotes(form);
    if (notes !== (state.active.notes || '')) commit({ active: { ...state.active, notes } });
  }

  function saveSession(form) {
    const active = state.active;
    if (!active?.finishedAt) return;
    const data = new FormData(form);
    const key = active.category;
    const seconds = Math.floor(elapsed(active) / 1000);
    const moderateSeconds = Number(data.get('moderate') || 0) * 60;
    const vigorousSeconds = Number(data.get('vigorous') || 0) * 60;
    if (moderateSeconds + vigorousSeconds > seconds) {
      const error = $('.form-error', form);
      error.hidden = false;
      error.textContent = 'The combined effort minutes can’t exceed your logged time.';
      return;
    }
    saveCompletedSession(active, active.finishedAt, seconds, {
      moderateSeconds, vigorousSeconds,
      distance: data.get('distance') ? Number(data.get('distance')) : null, notes: readNotes(form),
    });
  }

  function saveCompletedSession(active, ended, seconds, { moderateSeconds = 0, vigorousSeconds = 0, distance = null, notes = '' }) {
    const key = active.category;
    const session = {
      id: active.id, category: key, plan: active.plan, started: active.started, ended,
      day: dayKey(ended), week: weekKey(ended), seconds, sets: active.sets, moderateSeconds, vigorousSeconds,
      distance, notes,
    };
    const previousLevel = fitnessProgress()[key].level;
    commit({ active: null, sessions: orderedSessions([session, ...state.sessions]) });
    const stat = fitnessProgress()[key];
    refreshHome();
    if (page === 'activities') main.innerHTML = renderActivities();
    openSheet({
      key, label: storageOK ? 'Saved to activities' : 'Added for this visit only', title: key === 'focus' ? 'Practice complete' : 'Workout complete',
      body: `<p class="sheet-intro">${activityPlan(session).name} · ${duration(seconds)}${key === 'strength' && (seconds || session.sets.length) ? ' · Rest and recover.' : ''}</p>
        ${!storageOK ? '<p class="sheet-intro">Device storage is unavailable. This activity may be lost when you leave the page.</p>' : ''}
        ${stat.level > previousLevel ? `<p class="sheet-intro callout"><strong>Level ${stat.level}/4 unlocked.</strong> ${levelNames[stat.level - 1]}</p>` : ''}
        ${key === 'cardio' && seconds && !moderateSeconds && !vigorousSeconds ? '<p class="sheet-intro">You can add effort minutes in Edit activity if you want them to count toward your weekly cardio target.</p>' : ''}
        <div class="button-row">
          <button class="button" type="button" data-action="edit-activity" data-id="${esc(session.id)}">${icon('edit')} Edit or add a note</button>
          <a class="button primary" href="#activities" data-action="view-log">View activities ${icon('arrow')}</a>
        </div>`,
    });
  }

  function discardConfirm() {
    openSheet({
      title: 'Discard this session?', label: 'Not saved', key: state.active.category,
      body: `<p class="sheet-intro">Your time and any sets logged in this session will be lost. Nothing will be added to Activities.</p>
        <div class="button-row"><button type="button" class="button primary" data-action="open-active">Keep session</button>
        <button type="button" class="button danger" data-action="discard">Discard session</button></div>`,
    });
  }

  function sessionFacts(session) {
    const facts = [['Type', categories[session.category].short], ['Date', `${longDate.format(session.ended)} · ${clock.format(session.ended)}`],
      ['Logged time', duration(session.seconds)]];
    if (session.manual) facts.push(['Logged via', 'Manual entry']);
    if (session.category === 'strength' && !session.manual) facts.push(['Sets', session.sets.length]);
    if (session.category === 'cardio') {
      facts.push(['Moderate', duration(session.moderateSeconds)], ['Vigorous', duration(session.vigorousSeconds)]);
      if (session.distance !== null) facts.push(['Distance', `${session.distance} km`]);
    }
    return facts;
  }

  function setDescription(session, set, number) {
    const unit = set.move !== undefined && session.plan === 0 ? 'kg per dumbbell' : 'kg';
    return `${strengthSetName(session, set) || `Set ${number}`} · ${plural(set.reps, 'rep')}${set.load == null ? '' : ` · ${set.load} ${unit}`}`;
  }

  function showDetails(session, saved = false) {
    if (!session) return;
    openSheet({
      key: session.category, label: 'Activity log', title: activityPlan(session).name,
      body: `${saved ? '<p class="activity-saved" role="status">Changes saved.</p>' : ''}
        <dl class="facts">${sessionFacts(session).map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
        <div class="activity-actions">
          <button class="button primary full" type="button" data-action="edit-activity" data-id="${esc(session.id)}">${icon('edit')} Edit activity</button>
        </div>
        ${session.sets.length ? `<ul class="saved-sets">${session.sets.map((set, index) => `<li>${esc(setDescription(session, set, index + 1))}</li>`).join('')}</ul>` : ''}
        <section class="activity-notes">
          <h3>Workout notes</h3>
          ${session.notes ? `<p class="note-text">${esc(session.notes)}</p>` : '<p class="empty-note">No notes yet.</p>'}
        </section>`,
    });
  }

  function activityPlanField(session) {
    const key = session.category;
    if (key === 'strength' || session.plan === null) return `<p class="callout">${activityPlan(session).name}</p>`;
    return `<label class="field"><span>${key === 'focus' ? 'Practice' : 'Cardio activity'}</span>
      <select name="plan">${plans[key].map((plan, index) =>
        `<option value="${index}" ${session.plan === index ? 'selected' : ''}>${plan.name}</option>`).join('')}</select>
    </label>`;
  }

  function activitySetsFields(session) {
    if (!session.sets.length) return '';
    return `<details class="edit-sets">
      <summary>Edit ${plural(session.sets.length, 'logged set')}</summary>
      ${session.sets.map((set, index) => `<fieldset class="choice-set edit-set">
        <legend>Set ${index + 1}${set.move === undefined ? '' : ` · ${esc(strengthSetName(session, set))}`}</legend>
        ${set.move === undefined ? `<label class="field"><span>Exercise name (optional)</span><input name="set-name-${index}" value="${esc(set.name)}" maxlength="60"></label>` : ''}
        <div class="field-pair">
          <label class="field"><span>Reps</span><input name="set-reps-${index}" type="number" min="1" max="1000" step="1" value="${set.reps}" inputmode="numeric" required></label>
          <label class="field"><span>${set.move !== undefined && session.plan === 0 ? 'Load (kg per dumbbell)' : 'Load (kg, optional)'}</span>
            <input name="set-load-${index}" type="number" min="0" max="1000" step="any" value="${set.load ?? ''}" inputmode="decimal">
          </label>
        </div>
      </fieldset>`).join('')}
    </details>`;
  }

  function showEditActivity(session) {
    if (!session || importing) return;
    const category = session.category;
    openSheet({
      key: category, label: 'Activity log', title: 'Edit activity',
      body: `<form class="sheet-form" data-form="edit-activity" data-id="${esc(session.id)}">
        ${session.manual ? pastTypeField(category) : activityPlanField(session)}
        ${activityDateField(session.ended)}
        <fieldset class="choice-set">
          <legend>Duration</legend>
          <div class="field-pair">
            <label class="field"><span>Minutes</span><input name="minutes" type="number" min="0" step="1" value="${Math.floor(session.seconds / 60)}" inputmode="numeric" required></label>
            <label class="field"><span>Seconds</span><input name="seconds" type="number" min="0" max="59" step="1" value="${session.seconds % 60}" inputmode="numeric" required></label>
          </div>
        </fieldset>
        ${session.manual ? pastEffortField(category, recordedEffort(session)) : ''}
        ${!session.manual && category === 'cardio' ? `<div class="field-pair">
          <label class="field"><span>Moderate minutes</span><input name="moderate" type="number" min="0" step="any" value="${session.moderateSeconds / 60}" inputmode="decimal" required></label>
          <label class="field"><span>Vigorous minutes</span><input name="vigorous" type="number" min="0" step="any" value="${session.vigorousSeconds / 60}" inputmode="decimal" required></label>
        </div>
        <label class="field"><span>Distance (km, optional)</span><input name="distance" type="number" min="0" max="1000" step="any" value="${session.distance ?? ''}" inputmode="decimal"></label>` : ''}
        ${activitySetsFields(session)}
        ${activityNotesField(session.notes)}
        <p class="form-error" role="alert" hidden></p>
        <div class="button-row">
          <button class="button" type="button" data-action="details" data-id="${esc(session.id)}">Cancel</button>
          <button class="button primary" type="submit">${icon('check')} Save changes</button>
        </div>
        <div class="delete-zone">
          <button class="button danger" type="button" aria-controls="delete-activity-confirm" data-action="request-delete">${icon('trash')} Delete activity</button>
          <div class="delete-confirm" id="delete-activity-confirm" data-delete-confirm hidden>
            <h3>Delete this activity?</h3>
            <p>This removes the workout and its notes from your history and stats. It can’t be undone.</p>
            <p class="form-error" data-delete-error role="alert" hidden></p>
            <div class="button-row">
              <button class="button" type="button" data-action="cancel-delete">Keep activity</button>
              <button class="button danger-solid" type="button" data-action="confirm-delete">Delete permanently</button>
            </div>
          </div>
        </div>
      </form>`,
    });
  }

  function showDeleteConfirmation(form, visible) {
    const confirmation = $('[data-delete-confirm]', form);
    const trigger = $('[data-action="request-delete"]', form);
    confirmation.hidden = !visible;
    trigger.hidden = visible;
    $('[data-delete-error]', confirmation).hidden = true;
    (visible ? $('[data-action="cancel-delete"]', confirmation) : trigger).focus();
  }

  function deleteActivity(form) {
    const confirmation = $('[data-delete-confirm]', form);
    if (!confirmation || confirmation.hidden) return;
    const activity = state.sessions.find(session => session.id === form.dataset.id);
    if (!activity) return;
    const sessions = state.sessions.filter(session => session.id !== activity.id);
    const deletedIds = [...new Set([...state.deletedIds, activity.id])];
    if (!commit({ sessions, deletedIds }, { requireStorage: true })) {
      const error = $('[data-delete-error]', confirmation);
      error.textContent = 'Couldn’t delete this activity. Check that device storage is available.';
      error.hidden = false;
      return;
    }
    if (page === 'activities') {
      main.innerHTML = renderActivities();
      sheetReturn = $('[data-action="add-workout"]', main);
    } else {
      refreshHome();
      sheetReturn = $(`.training-launch[data-key="${activity.category}"]`, main);
    }
    sheet.close();
    toast('Activity deleted. Stats updated.');
  }

  function saveEditedActivity(form) {
    const original = state.sessions.find(session => session.id === form.dataset.id);
    if (!original) return;
    const data = new FormData(form);
    const now = Date.now();
    const ended = readActivityEnd(form.elements.ended, now, original.ended);
    const seconds = Number(data.get('minutes')) * 60 + Number(data.get('seconds'));
    const category = original.manual ? data.get('category') : original.category;
    if (!Object.hasOwn(categories, category)) return;
    if (!Number.isFinite(ended)) {
      formError(form, 'Choose a valid date and time in the past or the current minute.');
      return;
    }
    const started = seconds === original.seconds ? original.started + (ended - original.ended) : ended - seconds * 1000;
    if (!Number.isSafeInteger(seconds) || seconds < (original.manual ? 1 : 0) || !Number.isFinite(new Date(started).getTime())) {
      formError(form, original.manual ? 'Enter a valid duration of at least one second.' : 'Enter a valid duration.');
      return;
    }
    let moderateSeconds = 0;
    let vigorousSeconds = 0;
    let distance = null;
    if (category === 'cardio') {
      if (original.manual) {
        const effort = data.get('effort');
        if (original.category === 'cardio' && effort === recordedEffort(original) && seconds === original.seconds) {
          moderateSeconds = original.moderateSeconds;
          vigorousSeconds = original.vigorousSeconds;
        } else {
          moderateSeconds = effort === 'moderate' ? seconds : 0;
          vigorousSeconds = effort === 'vigorous' ? seconds : 0;
        }
        distance = original.category === 'cardio' ? original.distance : null;
      } else {
        moderateSeconds = Math.round(Number(data.get('moderate')) * 60);
        vigorousSeconds = Math.round(Number(data.get('vigorous')) * 60);
        distance = data.get('distance') === '' ? null : Number(data.get('distance'));
      }
    }
    if (moderateSeconds + vigorousSeconds > seconds) {
      formError(form, 'The combined effort minutes can’t exceed your logged time.');
      return;
    }
    const sets = original.sets.map((set, index) => ({
      ...set,
      ...(set.move === undefined ? { name: data.get(`set-name-${index}`).trim() } : {}),
      reps: Number(data.get(`set-reps-${index}`)),
      load: data.get(`set-load-${index}`) === '' ? null : Number(data.get(`set-load-${index}`)),
    }));
    const changedDate = ended !== original.ended;
    const plan = data.has('plan') ? Number(data.get('plan')) : original.plan;
    const changes = {
      category, plan, started, ended, seconds, sets, moderateSeconds, vigorousSeconds, distance,
      day: changedDate ? dayKey(ended) : original.day, week: changedDate ? weekKey(ended) : original.week,
      notes: readNotes(form),
    };
    const changed = Object.entries(changes).some(([key, value]) =>
      key === 'sets' ? JSON.stringify(value) !== JSON.stringify(original.sets) : value !== (key === 'notes' ? original.notes || '' : original[key]),
    );
    if (!changed) { showDetails(original); return; }
    const edited = { ...original, ...changes, updatedAt: Math.max(now, Math.min((original.updatedAt || 0) + 1, Number.MAX_SAFE_INTEGER)) };
    const sessions = orderedSessions(state.sessions.map(session => session.id === edited.id ? edited : session));
    if (!commit({ sessions }, { requireStorage: true })) {
      formError(form, 'Couldn’t save your changes. Check that device storage is available and try again.');
      return;
    }
    if (page === 'activities') {
      if (filter !== 'all' && filter !== edited.category) filter = 'all';
      main.innerHTML = renderActivities();
      sheetReturn = Array.from(main.querySelectorAll('[data-action="details"]')).find(button => button.dataset.id === edited.id);
    } else refreshHome();
    showDetails(edited, true);
  }

  function naturalList(items) {
    if (items.length < 2) return items[0] || '';
    if (items.length === 2) return items.join(' and ');
    return `${items.slice(0, -1).join(', ')}, and ${items.at(-1)}`;
  }

  function finishShareModel(model, text) {
    return {
      ...model,
      name: state.profile.name,
      avatar: displayAvatar(state.profile.avatar),
      url: appUrl,
      caption: `${text}\n\nRecord and share yours with #Jalu: ${appUrl}`,
    };
  }

  function sessionStatsShare(day) {
    const sessions = day ? state.sessions.filter(session => session.day === day) : state.sessions;
    if (day && !sessions.length) return;
    const sum = totals(sessions);
    const today = dayKey(Date.now());
    const period = day ? datedYearLabel.format(new Date(`${day}T12:00:00`)) : 'All time';
    const title = day ? day === today ? 'Today’s Jalu stats' : 'My Jalu day' : 'My all-time Jalu stats';
    const summary = `${plural(sum.count, 'session')} · ${duration(sum.seconds)} logged`;
    const description = key => {
      if (!sum.by[key]) return 'No sessions logged';
      const time = duration(sum.secondsBy[key]);
      if (key === 'strength' && sum.sets) return `${time} · ${plural(sum.sets, 'set')}`;
      if (key === 'cardio' && sum.cardioSeconds) return `${time} · ${duration(sum.cardioSeconds)} moderate-equivalent`;
      return time;
    };
    const rows = Object.entries(categories).map(([key, cat]) => ({
      key, label: cat.short, value: plural(sum.by[key], 'session'), detail: description(key),
    }));
    const breakdown = Object.entries(categories).filter(([key]) => sum.by[key]).map(([key, cat]) => {
      const details = description(key).replace(' · ', ', ');
      return `${plural(sum.by[key], `${cat.short.toLowerCase()} session`)} (${details})`;
    });
    const intro = day && day !== today ? `${title} · ${period}` : title;
    const text = breakdown.length
      ? `${intro}\nI logged ${naturalList(breakdown)}${day ? '.' : ` for ${duration(sum.seconds)} in all.`}`
      : `${intro}\nNo workouts logged yet.`;
    return finishShareModel({ title, period, summary, rows, filename: `jalu-${day || 'all-time'}.png` }, text);
  }

  function weeklyStatsShare() {
    const { start } = weekBounds();
    const stats = statsForWeek(start);
    const period = dateRange(start);
    const title = 'My Jalu week';
    const enabled = Object.values(stats).filter(value => value.goal > 0);
    const hit = enabled.filter(value => value.weekRatio >= 1).length;
    const summary = `${hit} of ${enabled.length} weekly targets met`;
    const rows = Object.entries(categories).map(([key, cat]) => ({
      key, label: cat.short, value: targetValue(stats[key], cat), ratio: stats[key].goal > 0 ? stats[key].weekRatio : undefined,
      detail: key === 'cardio' ? 'Moderate-equivalent minutes' : key === 'strength' ? 'Strength training days' : 'Meditation days',
    }));
    const text = [
      `${title} · ${period}`,
      hit ? `I met ${hit} of my ${enabled.length} weekly targets:` : 'Here’s how I did against my weekly targets:',
      ...rows.map(row => `${row.label}: ${row.value.replace(' / ', ' of ')}${row.key === 'cardio' ? ' (moderate-equivalent)' : ''}`),
    ].join('\n');
    return finishShareModel({ title, period, summary, rows, filename: `jalu-week-${start}.png` }, text);
  }

  function clearSharePreview() {
    if (sharePreview?.url) URL.revokeObjectURL(sharePreview.url);
    sharePreview = null;
  }

  async function showShareCard(model) {
    if (!model) return;
    openSheet({
      label: 'Share stats', title: model.title,
      body: `<div class="sheet-form">
        <p class="share-privacy">The image includes your profile name and photo. Workout notes aren’t shared.</p>
        <div class="share-image-frame">
          <p class="share-loading" role="status">Creating your share card…</p>
          <img class="share-image" alt="${esc(`${model.title} for ${model.name}. ${model.summary}.`)}"
            width="1080" height="1080" hidden>
        </div>
        <label class="field"><span>Caption</span><textarea class="share-text" readonly>${esc(model.caption)}</textarea></label>
        <div class="button-row">
          <button class="button primary" type="button" data-action="send-share" ${navigator.share ? '' : 'hidden'}>${icon('share')} <span data-share-button-label>Share caption</span></button>
          <button class="button" type="button" data-action="download-card" disabled>${icon('download')} Download image</button>
          <button class="button" type="button" data-action="copy-caption">Copy caption</button>
        </div>
        <p class="avatar-note" id="share-status" role="status"></p>
      </div>`,
    });
    const preview = { model, url: null, files: null };
    sharePreview = preview;
    try {
      const blob = await makeShareImage(model);
      if (sharePreview !== preview || !sheet.open) return;
      preview.url = URL.createObjectURL(blob);
      const image = $('.share-image', sheet);
      image.src = preview.url;
      image.hidden = false;
      $('.share-loading', sheet).hidden = true;
      $('[data-action="download-card"]', sheet).disabled = false;
      if (navigator.share && navigator.canShare) {
        const files = [new File([blob], model.filename, { type: 'image/png' })];
        if (navigator.canShare({ files })) {
          preview.files = files;
          $('[data-share-button-label]', sheet).textContent = 'Share image';
        }
      }
    } catch {
      if (sharePreview === preview && !preview.url) $('.share-loading', sheet).textContent = 'Couldn’t create an image. You can still copy or share the caption.';
    }
  }

  async function sendShareCard() {
    const preview = sharePreview;
    if (!preview || !navigator.share) return;
    const status = $('#share-status', sheet);
    try {
      await navigator.share({
        title: preview.model.title,
        text: preview.model.caption,
        ...(preview.files ? { files: preview.files } : {}),
      });
    } catch (error) {
      if (error.name !== 'AbortError' && status.isConnected) status.textContent = 'Sharing didn’t open. You can download the image or copy the caption instead.';
    }
  }

  async function copyShare() {
    const field = $('.share-text', sheet);
    const status = $('#share-status', sheet);
    try {
      await navigator.clipboard.writeText(field.value);
      status.textContent = 'Copied to clipboard.';
    } catch {
      field.select();
      field.setSelectionRange(0, field.value.length);
      status.textContent = 'Text selected. Copy it from your browser’s menu.';
    }
  }

  function saveDownload(url, name) {
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
  }

  function downloadFile(text, name, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    saveDownload(url, name);
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  function exportHistory() {
    downloadFile(encodeHistory(state.sessions, state.deletedIds), `jalu-activities-${dayKey(Date.now())}.json`, 'application/json');
  }

  async function importHistory(input) {
    const file = input.files[0];
    input.value = '';
    if (!file || importing) return;
    if (file.size > maxBackupBytes) { toast('Choose a Jalu activity export smaller than 8 MB.'); return; }
    importing = true;
    $('[data-action="import-history"]', main).disabled = true;
    let restoreFocus = false;
    try {
      let incoming;
      try { incoming = decodeHistory(await file.text()); } catch {
        toast('This is not a valid Jalu activity export. Nothing was imported.');
        return;
      }
      if (!incoming.sessions.length && !incoming.deletedIds.length) { toast('This file has no activities to import.'); return; }
      const { sessions, deletedIds, added, updated, skipped, removed } = mergeHistory(state.sessions, state.deletedIds, incoming);
      const newDeletions = deletedIds.length !== state.deletedIds.length;
      if (!added && !updated && !newDeletions && !removed) { toast('No new or updated activities to import.'); return; }
      const count = n => n === 1 ? '1 activity' : `${n} activities`;
      if (removed && !window.confirm(`This file marks ${count(removed)} in your log as deleted. Importing it will remove ${removed === 1 ? 'that workout' : 'those workouts'} from this device. Continue?`)) {
        toast('Import canceled. Your history was not changed.');
        return;
      }
      if (!commit({ sessions, deletedIds }, { requireStorage: true })) {
        toast('Not enough device storage, or storage is unavailable. Nothing was imported.');
        return;
      }
      restoreFocus = true;
      toast([
        added ? `Imported ${count(added)}.` : '',
        updated ? `Updated ${count(updated)}.` : '',
        removed ? `Removed ${count(removed)} marked as deleted.` : '',
        newDeletions && !removed && !added && !updated ? 'Saved deletion history.' : '',
        skipped ? `Skipped ${skipped} ${skipped === 1 ? 'older, duplicate, or deleted activity' : 'older, duplicate, or deleted activities'}.` : '',
      ].filter(Boolean).join(' '));
    } finally {
      importing = false;
      if (restoreFocus) {
        if (page === 'activities') {
          main.innerHTML = renderActivities();
          if (!sheet.open) $('[data-action="import-history"]', main).focus({ preventScroll: true });
        } else refreshHome();
      } else {
        const button = $('[data-action="import-history"]', main);
        if (button) button.disabled = false;
      }
    }
  }

  function showGuide() {
    openSheet({
      title: 'How levels work', label: 'Training guide',
      body: `<p class="sheet-intro">Levels track consistency, not fitness or health. Each category starts at Level 1. A week runs Monday through Sunday, and weeks don’t have to be consecutive.</p>
        <ul class="level-list">
          <li><strong>Strength:</strong> Your plan sets how many different days to log a workout. Without a plan, the target is two days. Workouts on any day can count, including manual entries and timed workouts with logged time or sets.</li>
          <li><strong>Cardio:</strong> The minutes on your planned days add up to your weekly goal. Without a plan, the target is 150 minutes. One vigorous minute counts as two moderate minutes. Easy time stays in the log.</li>
          <li><strong>Focus:</strong> Practice for five minutes or more on three different days. This is a habit-building target, not a clinical recommendation.</li>
        </ul>
        <p class="sheet-intro">Reach a category’s target in <strong>2, 4, or 8 weeks</strong> to earn Level 2, 3, or 4. Plan changes apply from the current week onward. Weeks without a cardio target don’t earn cardio level progress.</p>
        <p class="eyebrow" style="margin-bottom:8px">Training references</p>
        <ul class="reference-list">
          <li><a href="https://www.cdc.gov/physical-activity-basics/guidelines/adults.html" target="_blank" rel="noopener noreferrer">CDC · Adult activity guidelines</a></li>
          <li><a href="https://www.cdc.gov/physical-activity-basics/measuring/index.html" target="_blank" rel="noopener noreferrer">CDC · Measuring activity intensity</a></li>
          <li><a href="https://acsm.org/resistance-training-guidelines-update-2026/" target="_blank" rel="noopener noreferrer">ACSM · Resistance training recommendations</a></li>
          <li><a href="https://www.nccih.nih.gov/health/meditation-and-mindfulness-what-you-need-to-know" target="_blank" rel="noopener noreferrer">NIH NCCIH · Meditation and mindfulness</a></li>
        </ul>`,
    });
  }

  function loadPhoto(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = 256;
          const g = canvas.getContext('2d');
          const crop = Math.min(img.naturalWidth, img.naturalHeight);
          g.fillStyle = '#20212a';
          g.fillRect(0, 0, 256, 256);
          g.drawImage(img, (img.naturalWidth - crop) / 2, (img.naturalHeight - crop) / 2, crop, crop, 0, 0, 256, 256);
          resolve(canvas.toDataURL('image/jpeg', .84));
        } catch (error) {
          reject(error);
        } finally {
          URL.revokeObjectURL(url);
        }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Unable to open photo')); };
      img.src = url;
    });
  }

  async function pickPhoto(input) {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    const notice = $('#photo-notice');
    const submit = $('.profile-editor [type="submit"]');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 15 * 1024 * 1024) {
      notice.textContent = 'Choose a JPG, PNG, or WebP image under 15 MB.';
      return;
    }
    notice.textContent = 'Preparing photo…';
    submit.disabled = true;
    $('[data-action="pick-photo"]').disabled = true;
    $('[data-action="remove-photo"]').disabled = true;
    try {
      const avatar = await loadPhoto(file);
      if (!input.isConnected) return;
      profileAvatar = avatar;
      $('#profile-preview').src = displayAvatar(avatar);
      $('[data-action="remove-photo"]').hidden = false;
      notice.textContent = 'Photo ready. Save your profile to keep it.';
    } catch {
      notice.textContent = 'Couldn’t open this photo. Try a different image.';
    } finally {
      if (input.isConnected) {
        submit.disabled = false;
        $('[data-action="pick-photo"]').disabled = false;
        $('[data-action="remove-photo"]').disabled = false;
      }
    }
  }

  async function install() {
    if (installPrompt) {
      const prompt = installPrompt;
      installPrompt = null;
      try { await prompt.prompt(); return; } catch { /* Show instructions instead. */ }
    }
    openSheet({
      title: 'Install Jalu Fitness', label: 'Home screen',
      body: `<p class="sheet-intro">${window.matchMedia('(display-mode: standalone)').matches || navigator.standalone
        ? 'Jalu is already open as a standalone app.'
        : 'On iPhone, open Jalu in Safari and choose <strong>Share → Add to Home Screen</strong>. On Android or desktop, look for <strong>Install app</strong> or <strong>Add to Home screen</strong> in your browser’s menu.'}</p>
        <p class="callout">${offlineReady ? 'Offline files are cached on this device.' : 'Open Jalu over HTTPS or localhost and let it load once before going offline.'}</p>`,
    });
  }

  function click(event) {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const { action, key, id } = target.dataset;
    switch (action) {
      case 'workout': showWorkout(key); break;
      case 'edit-schedule': showSchedule(); break;
      case 'clear-schedule': saveSchedule(target.form, true); break;
      case 'guide': showGuide(); break;
      case 'close': keepReviewNotes(); sheet.close(); break;
      case 'open-active': showCurrentSession(); break;
      case 'pause': togglePause(); break;
      case 'finish': finishSession(); break;
      case 'skip-rest':
        commit({ active: { ...state.active, restUntil: null } });
        $('.set-form button', sheet)?.focus({ preventScroll: true });
        tickSession();
        break;
      case 'undo-set': undoSet(); break;
      case 'back-session':
        keepReviewNotes();
        commit({ active: { ...state.active, finishedAt: null } });
        refreshHome();
        showCurrentSession();
        break;
      case 'discard-confirm': keepReviewNotes(); discardConfirm(); break;
      case 'discard':
        commit({ active: null });
        sheet.close();
        refreshHome();
        toast('Session discarded.');
        break;
      case 'view-log':
        filter = 'all';
        if (page === 'activities') main.innerHTML = renderActivities();
        sheet.close();
        break;
      case 'filter':
        filter = key;
        for (const button of main.querySelectorAll('[data-action="filter"]')) {
          button.setAttribute('aria-pressed', button.dataset.key === key);
        }
        $('#log-list').innerHTML = logRows();
        break;
      case 'details': showDetails(state.sessions.find(session => session.id === id)); break;
      case 'edit-activity': showEditActivity(state.sessions.find(session => session.id === id)); break;
      case 'request-delete': showDeleteConfirmation(target.form, true); break;
      case 'cancel-delete': showDeleteConfirmation(target.form, false); break;
      case 'confirm-delete': deleteActivity(target.form); break;
      case 'step-week': stepWeek(Number(target.dataset.step), true); break;
      case 'share-day': void showShareCard(sessionStatsShare(target.dataset.day)); break;
      case 'share-total': void showShareCard(sessionStatsShare()); break;
      case 'share-week': void showShareCard(weeklyStatsShare()); break;
      case 'send-share': void sendShareCard(); break;
      case 'download-card':
        if (sharePreview?.url) saveDownload(sharePreview.url, sharePreview.model.filename);
        break;
      case 'add-workout': showPastWorkout(); break;
      case 'export-history': exportHistory(); break;
      case 'import-history': $('#history-file').click(); break;
      case 'copy-caption': void copyShare(); break;
      case 'pick-photo': $('#profile-photo').click(); break;
      case 'remove-photo':
        profileAvatar = '';
        $('#profile-preview').src = displayAvatar('');
        $('[data-action="pick-photo"]').focus();
        target.hidden = true;
        $('#photo-notice').textContent = 'Default avatar selected. Save to keep it.';
        break;
      case 'install': void install(); break;
      case 'refresh': void refreshApp(); break;
    }
  }

  document.addEventListener('click', click);
  main.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.pointerType === 'touch' && event.target.closest('[data-week-swipe]')) {
      weekSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  });
  document.addEventListener('pointerup', event => {
    if (weekSwipe?.id !== event.pointerId) return;
    const dx = event.clientX - weekSwipe.x;
    const dy = event.clientY - weekSwipe.y;
    weekSwipe = null;
    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.5) stepWeek(dx > 0 ? -1 : 1);
  });
  document.addEventListener('pointercancel', event => {
    if (weekSwipe?.id === event.pointerId) weekSwipe = null;
  });
  document.addEventListener('submit', event => {
    const form = event.target;
    if (!form.dataset.form) return;
    event.preventDefault();
    switch (form.dataset.form) {
      case 'schedule': saveSchedule(form); break;
      case 'set': logSet(form); break;
      case 'save-session': saveSession(form); break;
      case 'past-workout': savePastWorkout(form); break;
      case 'edit-activity': saveEditedActivity(form); break;
      case 'profile': {
        const name = form.elements.name.value.trim();
        if (!name) {
          form.elements.name.setCustomValidity('Enter a display name.');
          form.elements.name.reportValidity();
          return;
        }
        commit({ profile: { name, avatar: profileAvatar } });
        form.elements.name.value = name;
        $('#photo-notice').textContent = 'JPG, PNG or WebP · up to 15 MB';
        toast(storageOK ? 'Profile saved.' : 'Profile updated for this visit only.');
        break;
      }
    }
  });
  document.addEventListener('change', event => {
    if (event.target.id === 'profile-photo') void pickPhoto(event.target);
    if (event.target.id === 'history-file') void importHistory(event.target);
    if (event.target.name === 'training-day' && event.target.form?.dataset.form === 'schedule') changeScheduleDay(event.target);
    if (event.target.name === 'category' && ['past-workout', 'edit-activity'].includes(event.target.form?.dataset.form)) {
      showPastEffort(event.target.form);
    }
  });
  document.addEventListener('input', event => {
    if (event.target.name === 'name') event.target.setCustomValidity('');
    if (event.target.matches('[data-schedule-cardio]')) updateScheduleSummary(event.target.form);
    if (['schedule', 'save-session', 'past-workout', 'edit-activity'].includes(event.target.form?.dataset.form)) {
      const error = $('.form-error', event.target.form);
      if (error) error.hidden = true;
    }
  });
  sheet.addEventListener('invalid', event => {
    const sets = event.target.closest('.edit-sets');
    if (sets) sets.open = true;
  }, true);
  $('.skip').addEventListener('click', event => {
    event.preventDefault();
    main.focus();
  });
  sheet.addEventListener('close', () => {
    keepReviewNotes();
    if (!sheet.open) clearSharePreview();
    if (sheetReturn?.isConnected && sheetReturn !== document.body) sheetReturn.focus({ preventScroll: true });
    else if (document.activeElement === document.body) main.focus({ preventScroll: true });
    sheetReturn = null;
    noteCarousel.schedule();
  });

  function tick() {
    tickSession();
    if (page !== 'home') return;
    const now = Date.now();
    const cooldown = recovery(state.sessions, now);
    const stamp = `${dayKey(now)}:${Boolean(cooldown)}`;
    if (!sheet.open && stamp !== homeStamp) refreshHome();
    const meterNode = $('[data-recovery-meter]');
    if (cooldown && meterNode) {
      $('[data-recovery-label]').textContent = `Rest and recover · ${recoveryTime(cooldown.left)} left`;
      updateMeter(meterNode, cooldown.fraction);
    }
    const next = $('[data-schedule-next]', main);
    if (next) {
      const text = trainingDayText(weeklySchedule(state.schedule, now));
      if (next.textContent !== text) next.textContent = text;
    }
  }

  window.addEventListener('hashchange', route);
  window.addEventListener('online', renderDevice);
  window.addEventListener('offline', renderDevice);
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
  });
  document.addEventListener('visibilitychange', tick);
  setInterval(tick, 500);
  route();
  renderDevice();
  watchPullToRefresh();

  if (window.isSecureContext && 'serviceWorker' in navigator && location.protocol !== 'file:') {
    pageController = navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      pageController ||= navigator.serviceWorker.controller;
    });
    registrationRequest = navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => null);
    registrationRequest.then(registration => registration && navigator.serviceWorker.ready).then(registration => {
      if (!registration) return;
      offlineReady = true;
      renderDevice();
    });
  }
})();
