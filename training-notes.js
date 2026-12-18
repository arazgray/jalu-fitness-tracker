(() => {
  'use strict';

  const notes = [
    ['Rest days count, too.', 'Give the same muscles time to recover. An easy walk or a few quiet minutes is a good option between lifts.'],
    ['Warm up before the work.', 'Start with a few minutes of easy movement. For strength, try your first exercise with little or no load before heavier sets.'],
    ['Leave a rep in reserve.', 'You don’t need to reach failure on every set. Stop while you could still do a rep or two with the same form.'],
    ['Change one thing at a time.', 'If your sets feel steady, add a rep or a little load next time. Changing just one makes it easier to see what works.'],
    ['Rest before your next set.', 'If the next set starts with you out of breath, take a little longer. The rest timer is a reminder, not something you have to beat.'],
    ['Control the whole rep.', 'Move at a pace you can control in both directions. If the last rep looks very different from the first, consider a lighter load.'],
    ['Give every muscle group a turn.', 'Train your legs, hips, back, chest, shoulders, arms, and trunk across the week. You don’t have to fit every movement into one session.'],
    ['Use the talk test.', 'At moderate effort you can talk but not sing. If you can only say a few words before taking a breath, that’s vigorous.'],
    ['Break up the minutes.', 'A brisk ten-minute walk counts. If a longer session won’t fit today, try two short ones instead of writing the day off.'],
    ['Ease into the pace.', 'Start a ride, run, or walk at a comfortable pace. Pick it up once you feel warm, then slow down again at the end.'],
    ['Walk breaks count as part of a run.', 'If continuous running feels too hard, alternate easy jogs with walking. Choose a pace you could repeat on your next outing.'],
    ['Build time before speed.', 'When you’re getting back into cardio, try adding a few minutes at a comfortable effort before making your usual route faster or steeper.'],
    ['Log the effort you did.', 'Warm-ups and cooldowns count as logged time. Only the minutes you actually spent at moderate or vigorous effort count toward the weekly cardio target.'],
    ['Let your breath be ordinary.', 'You don’t have to deepen or slow your breathing. Notice where you feel it most clearly, then return there when your mind wanders.'],
    ['Wandering is part of practice.', 'If you catch yourself thinking about something else, gently return to what you were paying attention to. You don’t need to restart the timer.'],
    ['Try a different anchor.', 'If following your breath feels uncomfortable, keep your eyes open and listen to the sounds around you or feel your feet against the floor.'],
    ['Attach five minutes to a habit.', 'Try meditating after something you already do each day, like making coffee. The routine can remind you without another notification.'],
    ['Move around on desk days.', 'Stand up or take a short walk when you get the chance. A workout later doesn’t mean all your movement has to happen at once.'],
    ['Pick tomorrow’s first step.', 'Choose a time and something you can start with: a walk around the block, an easy warm-up, or a quiet place to sit.'],
    ['Missed a day? Just pick it back up.', 'A missed day doesn’t erase your level. Return with a session you can comfortably do today; there’s no need to double it.'],
    ['Forgot to start the timer?', 'Use Activities → Add workout to log a finished session. Enter the date you did it so it counts toward the right week.'],
  ];

  function shuffledOrder(lastLaunchKey) {
    const order = notes.map((_, index) => index);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    try {
      if (localStorage.getItem(lastLaunchKey) === String(order[0])) [order[0], order[1]] = [order[1], order[0]];
      localStorage.setItem(lastLaunchKey, String(order[0]));
    } catch {
      // The shuffle still works when browser storage isn't available.
    }
    return order;
  }

  function createCarousel(lastLaunchKey, canAdvance) {
    const order = shuffledOrder(lastLaunchKey);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let choice = null;
    let position = 0;
    let root;
    let viewport;
    let observer;
    let inView = false;
    let hover = false;
    let timeout;

    const isPlaying = () => choice ?? !reducedMotion.matches;

    function schedule() {
      clearTimeout(timeout);
      if (!root || !inView || hover || !isPlaying() || document.hidden || !canAdvance()) return;
      const words = notes[order[position]].join(' ').split(/\s+/).length;
      // 130 words per minute, plus time to orient after the transition.
      timeout = setTimeout(() => step(1), Math.max(14500, 3000 + words * 60000 / 130));
    }

    function updatePlayControl() {
      if (!root) return;
      const button = root.querySelector('[data-note-toggle]');
      button.setAttribute('aria-label', isPlaying() ? 'Pause training notes' : 'Play training notes');
      button.querySelector('[data-note-play]').hidden = isPlaying();
      button.querySelector('[data-note-pause]').hidden = !isPlaying();
      schedule();
    }

    function renderNote(direction = 0, announce = false) {
      const [title, text] = notes[order[position]];
      const slide = document.createElement('div');
      slide.className = 'note-slide';
      if (direction) slide.dataset.slideFrom = direction > 0 ? 'right' : 'left';
      const heading = document.createElement('h3');
      heading.textContent = title;
      const body = document.createElement('p');
      body.textContent = text;
      slide.append(heading, body);
      viewport.replaceChildren(slide);
      root.querySelector('[data-note-count]').textContent = `${String(position + 1).padStart(2, '0')} / ${notes.length}`;
      if (announce) root.querySelector('[data-note-announcement]').textContent = `${title} ${text}`;
    }

    function step(direction, announce = false) {
      if (!root) return;
      position = (position + direction + order.length) % order.length;
      renderNote(direction, announce);
      schedule();
    }

    function mount(element) {
      if (element === root) return;
      observer?.disconnect();
      root = element;
      viewport = root?.querySelector('[data-note-viewport]');
      inView = false;
      hover = false;
      if (!root) { schedule(); return; }
      renderNote();
      updatePlayControl();
      root.addEventListener('click', event => {
        if (event.target.closest('[data-note-toggle]')) {
          choice = !isPlaying();
          updatePlayControl();
        }
        const control = event.target.closest('[data-note-step]');
        if (control) step(Number(control.dataset.noteStep), true);
      });
      root.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') { hover = true; schedule(); }
      });
      root.addEventListener('pointerleave', () => { hover = false; schedule(); });
      root.addEventListener('focusin', event => {
        if (!root.contains(event.relatedTarget) && event.target.matches(':focus-visible')) {
          choice = false;
          updatePlayControl();
        }
      });
      if ('IntersectionObserver' in window) {
        observer ||= new IntersectionObserver(entries => {
          const entry = entries.find(item => item.target === viewport);
          if (entry) {
            inView = entry.intersectionRatio >= .75;
            schedule();
          }
        }, { threshold: .75, rootMargin: '-64px 0px -70px' });
        observer.observe(viewport);
      } else {
        inView = true;
        schedule();
      }
    }

    reducedMotion.addEventListener?.('change', updatePlayControl);
    document.addEventListener('visibilitychange', schedule);
    return { mount, schedule };
  }

  window.JaluNotes = { createCarousel };
})();
