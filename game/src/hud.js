// The DOM overlay: HUD numbers during a run, the title / pause / end
// panels, and the "spotted" warning when the farmer gets close. The 3D
// scene is the game; this is only chrome around it.
const SCREEN_TITLE = 'title';
const SCREEN_PLAY = 'play';
const SCREEN_PAUSED = 'paused';
const SCREEN_OVER = 'end';

function createHud() {
  const $ = (id) => document.getElementById(id);
  const els = {
    hud: $('hud'), score: $('hud-score'), distance: $('hud-distance'),
    corn: $('hud-corn'), lives: $('hud-lives'), gapBar: $('hud-gap-bar'),
    gapLabel: $('hud-gap'), progress: $('hud-progress-bar'),
    progressLabel: $('hud-progress-label'), speed: $('hud-speed'),
    spotted: $('hud-spotted'), banner: $('hud-banner'),
    title: $('overlay-title'), pause: $('overlay-pause'), end: $('overlay-end'),
    endTitle: $('end-title'), endText: $('end-text'),
    endScore: $('end-score'), endBest: $('end-best'),
    titleBest: $('title-best'), mute: $('hud-mute'),
  };

  function hearts(n) {
    return '♥'.repeat(Math.max(0, n)) + '♡'.repeat(Math.max(0, CFG.player.lives - n));
  }

  function update(state) {
    els.score.textContent = String(state.score);
    els.distance.textContent = `${Math.floor(state.distance)} m`;
    els.corn.textContent = `🌽 ${state.corn + state.pies * 2}`;
    els.lives.textContent = hearts(state.lives);
    els.lives.classList.toggle('low', state.lives === 1);
    const gapPct = Math.max(0, Math.min(100, (state.gap / CFG.player.maxGap) * 100));
    els.gapBar.style.width = `${gapPct}%`;
    els.gapBar.classList.toggle('close', state.gap < 6);
    els.gapLabel.textContent = state.gap <= 6 ? `FARMER ${state.gap.toFixed(1)} m — RUN!` : `Farmer ${state.gap.toFixed(1)} m behind`;
    els.speed.textContent = `${state.speed.toFixed(0)} m/s`;
    const prog = Math.min(100, (state.distance / CFG.escapeDistance) * 100);
    els.progress.style.width = `${prog}%`;
    els.progressLabel.textContent = `Forest ${Math.max(0, Math.ceil(CFG.escapeDistance - state.distance))} m`;
    els.spotted.classList.toggle('show', state.gap < 6 && state.screen !== 'end');
    els.banner.textContent = state.gap < 3.5 ? 'HE IS RIGHT BEHIND YOU!' : (state.gap < 6 ? 'SPOTTED!' : '');
  }

  function show(screen, state, best) {
    els.hud.classList.toggle('hidden', screen !== SCREEN_PLAY);
    els.title.classList.toggle('hidden', screen !== SCREEN_TITLE);
    els.pause.classList.toggle('hidden', screen !== SCREEN_PAUSED);
    els.end.classList.toggle('hidden', screen !== SCREEN_OVER);
    if (screen === SCREEN_TITLE) {
      els.titleBest.textContent = best > 0 ? `Best score: ${best}` : 'No run yet — the farmer is waiting.';
    }
    if (screen === SCREEN_OVER) {
      const escaped = state.endReason === 'escaped';
      els.endTitle.textContent = escaped ? '🦃 ESCAPED!' : 'CAUGHT!';
      els.endTitle.classList.toggle('escaped', escaped);
      els.endText.textContent = escaped
        ? `You made it to the forest, ${Math.floor(state.distance)} m from the farm. Thanksgiving is cancelled — for you, anyway.`
        : (state.lives <= 0
          ? 'Three stumbles and the farmer caught up. The oven was already warm…'
          : 'The farmer grabbed you by the tail feathers. The oven was already warm…');
      els.endScore.textContent = `Score ${state.score} · ${Math.floor(state.distance)} m · 🌽 ${state.corn + state.pies * 2}`;
      els.endBest.textContent = `Best ${best}`;
    }
  }

  function setMute(muted) {
    els.mute.textContent = muted ? '🔇 muted (M)' : '🔊 sound (M)';
  }

  return { update, show, setMute, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER };
}
