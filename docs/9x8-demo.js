/**
 * Demo page only. Not shipped with the framework.
 * Makes windows misbehave and titles decay. On purpose.
 */

(function () {
  'use strict';

  // ========== CORRUPTION CONTROLLER ==========
  // one slider. all the damage. 0 is pristine, 10 is late-stage entropy

  var effectSliders = {};

  function mapCorruptionToEffects(level) {
    return {
      glitch: Math.round(level),
      shake: Math.round(level),
      flicker: Math.round(level),
      miscolor: Math.round(level),
      crt: Math.round(level),
      melty: Math.round(level),
      pixelated: Math.round(level),
      chromatic: Math.round(level),
      titleGlitch: Math.round(level)
    };
  }

  function setOverallCorruption(level) {
    var effects = mapCorruptionToEffects(level);
    document.documentElement.style.setProperty('--corruption', level);

    // keep the sub-sliders honest
    Object.keys(effects).forEach(function (key) {
      if (effectSliders[key]) {
        effectSliders[key].value = effects[key];
        var display = document.getElementById(key + '-display');
        if (display) display.textContent = effects[key];
      }
    });

    // title rot runs on its own track
    updateTitleGlitchLevel(effects.titleGlitch);
  }

  // ========== WINDOW MANAGEMENT ==========

  var highestZ = 100;

  function moveWindowToRandomSpot(win) {
    var parent = win.parentElement;
    var parentRect = parent.getBoundingClientRect();
    var winRect = win.getBoundingClientRect();

    // try to keep it on screen. try
    var maxX, maxY;
    if (parent === document.body || getComputedStyle(parent).position === 'static') {
      maxX = window.innerWidth - winRect.width - 40;
      maxY = window.innerHeight - winRect.height - 80;
    } else {
      maxX = parentRect.width - winRect.width - 10;
      maxY = parentRect.height - winRect.height - 10;
    }

    var newX = Math.max(10, Math.floor(Math.random() * Math.max(50, maxX)));
    var newY = Math.max(10, Math.floor(Math.random() * Math.max(50, maxY)));

    win.style.position = 'absolute';
    win.style.left = newX + 'px';
    win.style.top = newY + 'px';
    win.style.zIndex = ++highestZ;
  }

  function minimizeWindow(win) {
    win.dataset.minimized = 'true';
    win.dataset.prevDisplay = win.style.display || '';
    win.style.display = 'none';
  }

  function maximizeWindow(win) {
    if (win.dataset.maximized === 'true') {
      // already big. shrink back down
      win.style.width = win.dataset.prevWidth || '';
      win.style.height = win.dataset.prevHeight || '';
      win.style.left = win.dataset.prevLeft || '';
      win.style.top = win.dataset.prevTop || '';
      win.dataset.maximized = 'false';
    } else {
      // remember where it was before we ruin everything
      win.dataset.prevWidth = win.style.width;
      win.dataset.prevHeight = win.style.height;
      win.dataset.prevLeft = win.style.left;
      win.dataset.prevTop = win.style.top;
      win.style.width = '100%';
      win.style.height = '100%';
      win.style.left = '0';
      win.style.top = '0';
      win.dataset.maximized = 'true';
    }
    win.style.zIndex = ++highestZ;
  }

  function closeWindow(win) {
    win.style.display = 'none';
  }

  function initWindowControls() {
    document.addEventListener('click', function (e) {
      var btn = e.target;
      if (btn.tagName !== 'BUTTON') return;

      var label = btn.getAttribute('aria-label');
      if (!label) return;

      var win = btn.closest('.window');
      if (!win) return;

      // leave the decorative windows alone. they didn't sign up for this
      if (!win.dataset.interactive && !win.closest('.cascade-demo') && !win.closest('.interactive-demo')) return;

      switch (label) {
        case 'Close':
          closeWindow(win);
          break;
        case 'Minimize':
          minimizeWindow(win);
          break;
        case 'Maximize':
        case 'Restore':
          maximizeWindow(win);
          break;
      }
    });

    // body buttons (OK/Cancel/Exit). none of them do what you think
    document.addEventListener('click', function (e) {
      var btn = e.target;
      if (btn.tagName !== 'BUTTON') return;

      var text = btn.textContent.trim();
      if (text !== 'OK' && text !== 'Cancel' && text !== 'Exit') return;

      var win = btn.closest('.window');
      if (!win) return;
      if (!win.dataset.interactive && !win.closest('.cascade-demo') && !win.closest('.interactive-demo')) return;

      // OK doesn't mean OK. it means the window teleports. welcome to 9x8
      moveWindowToRandomSpot(win);
    });

    // click title bar to teleport. dragging is for software that respects you
    document.addEventListener('click', function (e) {
      var titleBar = e.target.closest('.title-bar');
      if (!titleBar) return;
      // ignore button clicks, those have their own problems
      if (e.target.tagName === 'BUTTON') return;

      var win = titleBar.closest('.window');
      if (!win) return;
      if (!win.dataset.interactive && !win.closest('.cascade-demo') && !win.closest('.interactive-demo')) return;

      moveWindowToRandomSpot(win);
    });
  }

  // ========== TITLE BAR GLITCH ==========

  var glitchChars = '!@#$%^&*()_+-=[]{}|;:,.<>?/~`0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  var brokenFragments = ['\u2588', '\u2591', '\u2592', '\u2593', '\u2580', '\u2584', '\u258C', '\u2590', '\u00BF', '\u00A7', '\u00B6', '\u00D0', '\u00DE'];
  var titleGlitchIntervals = [];
  var currentTitleGlitchLevel = 0;

  function getRandomChar(level) {
    // past 5 the unicode blocks creep in. past 8 they take over
    if (level >= 8 && Math.random() < 0.4) {
      return brokenFragments[Math.floor(Math.random() * brokenFragments.length)];
    }
    if (level >= 5 && Math.random() < 0.2) {
      return brokenFragments[Math.floor(Math.random() * brokenFragments.length)];
    }
    return glitchChars[Math.floor(Math.random() * glitchChars.length)];
  }

  function glitchTitleText(titleEl, originalText, level) {
    if (level === 0) {
      titleEl.textContent = originalText;
      return;
    }

    var chars = originalText.split('');
    // always corrupt at least one char. nothing is safe
    var corruptCount = Math.max(1, Math.floor(chars.length * (level / 12)));

    for (var i = 0; i < corruptCount; i++) {
      var idx = Math.floor(Math.random() * chars.length);
      chars[idx] = getRandomChar(level);
    }

    titleEl.textContent = chars.join('');
  }

  function updateTitleGlitchLevel(level) {
    currentTitleGlitchLevel = level;

    // tear down the old corruption before applying fresh corruption
    titleGlitchIntervals.forEach(function (obj) {
      clearInterval(obj.interval);
      obj.el.textContent = obj.original;
    });
    titleGlitchIntervals = [];

    if (level === 0) return;

    // level 1: occasional twitch. level 10: full seizure every 100ms
    var speed = Math.max(100, 2200 - (level * 200));

    var titles = document.querySelectorAll('[data-glitch-title] .title-bar-text');
    titles.forEach(function (titleEl) {
      var original = titleEl.dataset.originalTitle || titleEl.textContent;
      titleEl.dataset.originalTitle = original;

      var interval = setInterval(function () {
        glitchTitleText(titleEl, original, level);

        // at low levels, let them see the damage, then pretend it didn't happen
        if (level <= 3) {
          setTimeout(function () {
            titleEl.textContent = original;
          }, 150);
        }
      }, speed);

      titleGlitchIntervals.push({ el: titleEl, original: original, interval: interval });
    });
  }

  // ========== INIT ==========

  function init() {
    initWindowControls();

    // save the originals before the rot sets in
    var titles = document.querySelectorAll('[data-glitch-title] .title-bar-text');
    titles.forEach(function (el) {
      el.dataset.originalTitle = el.textContent;
    });
  }

  // public API. just enough rope
  window.nx8 = {
    setOverallCorruption: setOverallCorruption,
    moveWindowToRandomSpot: moveWindowToRandomSpot,
    updateTitleGlitchLevel: updateTitleGlitchLevel,
    registerSlider: function (name, el) { effectSliders[name] = el; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
