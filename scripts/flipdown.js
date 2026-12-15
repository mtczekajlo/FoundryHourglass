import { hideFormElements, playEndSound } from "./tools.js";

const {ApplicationV2, HandlebarsApplicationMixin} = foundry.applications.api;

const ADJUST_UNITS = {
  hours: { label: "h", multiplier: 3600, steps: [8, 4, 1] },
  minutes: { label: "m", multiplier: 60, steps: [15, 5, 1] },
  seconds: { label: "s", multiplier: 1, steps: [30, 15, 5] }
};

const MODULE_ID = 'hourglass-next';

export const HUD_PLACEMENT_SETTING = 'hudPlacement';

/* Foundry v13+ lays the sidebar tabs out in flex columns. Docking a panel
   inside one of these lets it ride along when the column collapses, without
   any listeners of its own. */
const HUD_PLACEMENT_COLUMNS = {
  topRight: '#ui-right-column-1',
  bottomLeft: '#ui-left-column-1'
};

export class FlipDown extends HandlebarsApplicationMixin(ApplicationV2) {

  _disable_popout_module = true;

  static timers = [];

  constructor(options = {}) {
    // Ensure id is a string for ApplicationV2
    if (options.id !== undefined) {
      options.id = String(options.id);
    }
    super(options);

    this._id = options.id;
    this._remainingTimeId = `hourglass-remaining-time-${this._id}`;
    this._canvasId = `hourglass-canvas-${this._id}`;
    this._windowId = `hourglass-${options.id}`;
    this._durationIncrementDecrease = `hourglass-decrease-${this._id}`;
    this._durationIncrementIncrease = `hourglass-increase-${this._id}`;
    this._pauseId = `hourglass-pause-${this._id}`;
    this._restartId = `hourglass-restart-${this._id}`;
    this._closeId = `hourglass-close-${this._id}`;

    this._title = options.title;
    this._style = options.style;
    this._size = options.size;
    this._endMessage = options.endMessage;
    this._endSound = options.endSound;
    this._endSoundPath = options.endSoundPath;
    this._closeAtEnd = options.closeAtEnd;
    this._syncFoundryPause = options.syncWithFoundryPause;

    this._durationType = options.durationType;
    this._initialDuration = Number(options.durationSeconds) + (Number(options.durationMinutes) * 60);
    this._duration = Number.isFinite(Number(options.remainingSeconds)) ? Number(options.remainingSeconds) : this._initialDuration;
    this._durationIncrements = options.durationIncrements;
    this._restoredManualElapsed = Number(options.elapsedManual ?? 0);
    this._restoredExpired = !!options._restoredExpired;
    this._expired = false;
    this._timerInterval;
    // Deferred flip work, so a manual adjust can cancel the countdown's
    // in-flight animation instead of interleaving with it.
    this._flipTimers = [];
    this._settledValues = null;
    this._rotorResizeObserver = null;

    this.rotors = [];
    this.rotorLeafFront = [];
    this.rotorLeafRear = [];
    this.rotorTops = [];
    this.rotorBottoms = [];

    this.rotorValues = [];
    this.previousRotorValues = [];

    this._textScale = 1;

    this._paused = options.paused ?? (this._syncFoundryPause ? game.paused : false);

    switch(options.size) {
      case "tiny":
        {
          this._height = 112;
          this._width = 160;
          this._scale = 0.08;
          this._messageScale = 0.5;
          break;
        }
      case "small":
        {
          this._height = 250;
          this._width = 340;
          this._scale = 0.3;
          this._messageScale = 0.6;
          break;
        }
      case "medium":
        {
          this._height = 315;
          this._width = 500;
          this._scale = 0.7;
          this._messageScale = 0.8;
          break;
        }
      case "large":
        {
          this._height = 380;
          this._width = 640;
          this._scale = 0.9;
          this._messageScale = 1;
          break;
        }
      default:
        {
          this._height = 380;
          this._width = 640;
          this._scale = 1;
          this._messageScale = 1;
          break;
        }
    }
  }

  static DEFAULT_OPTIONS = {
    classes: ['flipdownbody', 'flipdown-hud'],
    window: {
      title: '',
      frame: false,
      minimizable: false,
      resizable: false
    },
    position: {
      width: 'auto',
      height: 'auto'
    }
  };

  static PARTS = {
    window: {
      template: './modules/hourglass-next/templates/flipdown.html'
    }
  };

  get title() {
    return this._title;
  }

  get id() {
    return `hourglass-${this._id}`;
  }

  _configureRenderOptions(options) {
    super._configureRenderOptions(options);

    if (!!this.id) {
      options.id = this.id;
    }

    options.window ??= {};
    if (!!this.title) {
      options.window.title = this.title;
    }

    options.position ??= {};
    options.position.width = this._width;
    options.position.height = this._height;
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    return {
      ...context,
      canvasId: `hourglass-canvas-${this._id}`,
      remainingTimeId: `hourglass-remaining-time-${this._id}`,
      durationIncrementDecrease: this._durationIncrementDecrease,
      durationIncrementIncrease: this._durationIncrementIncrease,
      pauseId: this._pauseId,
      restartId: this._restartId,
      closeId: this._closeId,
      title: this._title
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);

    this.flipdownElement = this.element.querySelector(`#${this._canvasId}`);

    this.applyHudPlacement();

    this.initialiseTimer();
  }

  /**
   * Position the timer according to the HUD placement setting.
   *
   * Docked placements reparent the element into one of Foundry's UI columns.
   * Those columns are flex containers, so the panel reflows beside the
   * collapsible sidebar on its own — no collapse or resize listeners needed.
   * This mirrors how the global-progress-clocks module docks its panel.
   */
  applyHudPlacement() {
    if (!this.element) {
      return;
    }

    let placement = 'fixed';
    try {
      placement = game.settings.get(MODULE_ID, HUD_PLACEMENT_SETTING) ?? 'fixed';
    } catch (err) {
      // Setting not registered yet — keep the legacy fixed position.
    }

    if (!HUD_PLACEMENT_COLUMNS[placement]) {
      placement = 'fixed';
    }

    this.element.dataset.placement = placement;

    if (placement === 'fixed') {
      return;
    }

    const column = document.querySelector(HUD_PLACEMENT_COLUMNS[placement]);
    if (!column) {
      // The column may not be in the DOM yet on an early render.
      this.element.dataset.placement = 'fixed';
      this.retryHudPlacement();
      return;
    }

    this._placementRetries = 0;

    if (column.contains(this.element)) {
      return;
    }

    this.insertIntoColumn(column, placement);
  }

  retryHudPlacement() {
    // Bound the retries so a missing column can't spin forever.
    this._placementRetries = (this._placementRetries ?? 0) + 1;
    if (this._placementRetries > 10 || this._placementRetryScheduled) {
      return;
    }

    this._placementRetryScheduled = true;
    setTimeout(() => {
      this._placementRetryScheduled = false;
      this.applyHudPlacement();
    }, 500);
  }

  insertIntoColumn(column, placement) {
    // Keep timers grouped in creation order rather than reversing on each new one.
    const docked = Array.from(column.children)
      .filter(el => el.classList?.contains('flipdown-hud'));
    const previous = docked[docked.length - 1];

    if (previous) {
      previous.insertAdjacentElement('afterend', this.element);
      return;
    }

    // Bottom-left sits above the players list, matching global-progress-clocks.
    if (placement === 'bottomLeft') {
      const players = column.querySelector('#players');
      if (players) {
        column.insertBefore(this.element, players);
        return;
      }
    }

    column.prepend(this.element);
  }

  initialiseTimer () {
    // Set CSS variables on the application element
    if (this.element) {
      this.element.style.setProperty('--scale', this._scale);
      this.element.style.setProperty('--messageScale', this._messageScale);
      this.element.style.setProperty('--styleUrl', `url(../images/${this._style}.png)`);
    }

    this.createRotors();

    this.attachAdjustListener();

    const showAdjustRows = game.user.isGM && this._durationType !== "manual" && this._size !== "tiny";
    this.element.querySelectorAll(".flipdown-adjust-bar").forEach(bar => {
      bar.classList.toggle("flipdown-adjust-hidden", !showAdjustRows);
    });

    // Close is wired outside the timed/manual split so every timer type gets it.
    // GMs close for all clients; players close their own view (see close()).
    const closeBtn = this.element.querySelector(`#${this._closeId}`);
    if (!!closeBtn) closeBtn.onclick = () => { this.close(); };

    this._elapsedTime = 0;

    if(this._durationType !== "manual") {
      hideFormElements(true, [this._durationIncrementDecrease, this._durationIncrementIncrease]);

      if(game.user.isGM) {
        const pauseBtn = this.element.querySelector(`#${this._pauseId}`);
        const restartBtn = this.element.querySelector(`#${this._restartId}`);
        if (!!pauseBtn) pauseBtn.onclick = () => { this.pauseClients(); };
        if (!!restartBtn) restartBtn.onclick = () => { this.restartClients(); };
      } else {
          hideFormElements(true, [this._pauseId, this._restartId]);
      }

      if(this._syncFoundryPause) {
        hideFormElements(true, [this._pauseId]);
      }

      if (this._restoredExpired) {
        this.updateClockValues(0, false);
        this.updateClockValues(0, true);
        this.applyExpiredState(false);
        return;
      }

      this.updateClockValues(this._duration, false);
      this.updateClockValues(this._duration, true);
      this.pauseTimer(this._paused);
    } else {
      hideFormElements(true, [this._pauseId, this._restartId]);
      this.updateClockValues(this._durationIncrements);

      this.updateClockValues(this._durationIncrements, true, true);

      if(game.user.isGM) {
          const decreaseBtn = this.element.querySelector(`#${this._durationIncrementDecrease}`);
          const increaseBtn = this.element.querySelector(`#${this._durationIncrementIncrease}`);
          if (!!decreaseBtn) decreaseBtn.onclick = () => { this.incrementClients(-1); };
          if (!!increaseBtn) increaseBtn.onclick = () => { this.incrementClients(1); };
      } else {
          hideFormElements(true, [this._durationIncrementDecrease, this._durationIncrementIncrease]);
      }

      if (this._restoredManualElapsed > 0) {
        this.updateIncrement(this._restoredManualElapsed);
      }
    }
  }

  applyExpiredState(playSound) {
    clearInterval(this._timerInterval);
    this._paused = false;
    this._expired = true;

    const remainingTimeElement = this.element.querySelector(`#${this._remainingTimeId}`);
    if(!!remainingTimeElement) {
      remainingTimeElement.innerText = this._endMessage?.length ? this._endMessage : "";
    }

    hideFormElements(true, [this._pauseId]);

    if (playSound) {
      playEndSound(this._endSound, this._endSoundPath, true);
    }

    if(this._closeAtEnd) {
      this.closeTimer();
    }
  }

  startTimerCountdown() {
    this._timerInterval = setInterval(() => {
      this._elapsedTime++;

      const remainingTime = this._duration - this._elapsedTime;

      this.updateClockValues(remainingTime, false);

      if(remainingTime <= 0) {
        clearInterval(this._timerInterval);
      }
    }, 1000);
  }

  updateIncrement (value) {
    this._elapsedTime += value;
    const expired = this._durationIncrements <= this._elapsedTime;

    const increaseBtn = this.element.querySelector(`#${this._durationIncrementIncrease}`);
    if (!!increaseBtn) increaseBtn.disabled = expired;

    const remainingIncrements = this._durationIncrements - this._elapsedTime;

    this.updateClockValues(remainingIncrements, false, true);
  }

  pauseTimer(paused) {
    this._paused = paused;

    const remainingTimeElement = this.element.querySelector(`#${this._remainingTimeId}`);
    if(!!remainingTimeElement) {
      remainingTimeElement.innerText = this._paused ? "(Paused)" : "";

      const buttonIcon = this._paused ? 'play' : 'pause';
      const buttonText = this._paused ? 'Resume' : 'Pause';

      const pauseBtn = this.element.querySelector(`#${this._pauseId}`);
      if (!!pauseBtn) pauseBtn.innerHTML = `<i class="fas fa-${buttonIcon}" style="margin-right: 0.2em;"></i> ${buttonText}`;
    }

    if(this._paused) {
      clearInterval(this._timerInterval);
    } else if (this._duration - this._elapsedTime <= 0) {
      // Resuming a timer that is already at (or past) zero must not kick off a
      // fresh countdown — park it at 00:00:00 instead of wrapping to 59:59.
      clearInterval(this._timerInterval);
      this._expired = true;
    } else {
      this.startTimerCountdown();
    }
  }

  syncTimerPause() {
    if(this._syncFoundryPause) {
      this.pauseTimer(game.paused);
    }
  }

  pauseClients() {
    this._paused = !this._paused;

    const pauseOptions = {
      id: this._id,
      pause: this._paused,
      timerType: 'flipdown'
    };

    game.socket.emit('module.hourglass-next', { type:'pause', options: pauseOptions });

    Hooks.call('pauseHourglass', pauseOptions);
  }

  restartTimer() {
    if(game.user.isGM && !this._syncFoundryPause) {
      hideFormElements(false, [this._pauseId]);
    }

    clearInterval(this._timerInterval);

    this._duration = this._initialDuration;
    this._elapsedTime = 0;
    this._expired = false;

    this.updateClockValues(this._duration, false);
    this.updateClockValues(this._duration, true);

    const remainingTimeElement = this.element.querySelector(`#${this._remainingTimeId}`);
    if (remainingTimeElement) remainingTimeElement.innerText = this._paused ? "(Paused)" : "";

    this.pauseTimer(this._paused);
  }

  restartClients() {
    const restartOptions = {
      id: this._id,
      timerType: 'flipdown'
    };

    game.socket.emit('module.hourglass-next', { type:'restart', options: restartOptions });

    Hooks.call('restartHourglass', restartOptions);
  }

  closeClients() {
    const closeOptions = {
      id: this._id,
      timerType: 'flipdown'
    };

    game.socket.emit('module.hourglass-next', { type:'close', options: closeOptions });

    Hooks.call('closeHourglass', closeOptions);
  }

  incrementClients(value) {
    const incrementOptions = {
        id: this._id,
        increment: value,
        timerType: 'flipdown'
    };

    game.socket.emit('module.hourglass-next', { type:'increment', options: incrementOptions });

    Hooks.call('incrementHourglass', incrementOptions);
  }

  adjustClients(delta) {
    const adjustOptions = {
      id: this._id,
      delta: delta,
      timerType: 'flipdown'
    };

    game.socket.emit('module.hourglass-next', { type:'adjust', options: adjustOptions });

    Hooks.call('adjustHourglass', adjustOptions);
  }

  adjustTimer(deltaSeconds) {
    const delta = Number(deltaSeconds);
    if (!Number.isFinite(delta) || delta === 0) {
      return 0;
    }

    const maxRemaining = 99 * 3600 + 59 * 60 + 59;
    const remaining = this._duration - this._elapsedTime;
    const newRemaining = Math.min(maxRemaining, Math.max(0, remaining + delta));
    const applied = newRemaining - remaining;

    if (applied === 0) {
      return 0;
    }

    this._elapsedTime -= applied;

    if (newRemaining <= 0) {
      clearInterval(this._timerInterval);
      this._expired = true;
    } else if (this._expired) {
      this._expired = false;

      const remainingTimeElement = this.element.querySelector(`#${this._remainingTimeId}`);
      if (remainingTimeElement) remainingTimeElement.innerText = this._paused ? "(Paused)" : "";

      if (game.user.isGM && !this._syncFoundryPause) {
        hideFormElements(false, [this._pauseId]);
      }

      if (!this._paused) {
        this.startTimerCountdown();
      }
    }

    // Flip straight away instead of queueing behind the countdown's 500ms
    // slot, which is what let the two animations overlap.
    this.updateClockValues(newRemaining, false, false, true);

    return applied;
  }

  attachAdjustListener() {
    if (!this.flipdownElement || this.flipdownElement.__hourglassAdjustListener) {
      return;
    }

    this.flipdownElement.__hourglassAdjustListener = true;
    this.flipdownElement.addEventListener("click", (event) => {
      const button = event.target.closest(".flipdown-adjust-btn");
      if (!button) {
        return;
      }

      const delta = Number(button.dataset.delta);
      if (Number.isFinite(delta) && delta !== 0) {
        this.adjustClients(delta);
      }
    });
  }

  createRotors() {
    // _onRender can run more than once. Rebuilding would stack a second set of
    // rotors and adjust bars in the canvas, and the duplicates would then be
    // picked up by getElementsByClassName below and animated independently.
    if (this.flipdownElement.querySelector(".flipdown-rotors")) {
      return;
    }

    const rotorContainer = document.createElement("div");
    rotorContainer.className = "flipdown-rotors";
    rotorContainer.appendChild(this.createRotorGroup());
    rotorContainer.appendChild(this.createRotorGroup());
    rotorContainer.appendChild(this.createRotorGroup());

    // Adjust controls live in dedicated bars above/below the graphic so they
    // can never overlap the frame outline (they sit outside .flipdown-rotors).
    const topBar = document.createElement("div");
    topBar.className = "flipdown-adjust-bar flipdown-adjust-bar--top";
    const bottomBar = document.createElement("div");
    bottomBar.className = "flipdown-adjust-bar flipdown-adjust-bar--bottom";

    ["hours", "minutes", "seconds"].forEach(unit => {
      topBar.appendChild(this.createAdjustRow("top", unit));
      bottomBar.appendChild(this.createAdjustRow("bottom", unit));
    });

    this.flipdownElement.appendChild(topBar);
    this.flipdownElement.appendChild(rotorContainer);
    this.flipdownElement.appendChild(bottomBar);

    this.rotorLeafFront = Array.prototype.slice.call(this.flipdownElement.getElementsByClassName("rotor-leaf-front"));
    this.rotorLeafRear = Array.prototype.slice.call(this.flipdownElement.getElementsByClassName("rotor-leaf-rear"));
    this.rotorTop = Array.prototype.slice.call(this.flipdownElement.getElementsByClassName("rotor-top"));
    this.rotorBottom = Array.prototype.slice.call(this.flipdownElement.getElementsByClassName("rotor-bottom"));

    this.syncRotorScale();

    // The panel's width comes from its container (window options, sidebar
    // collapse, docked column), so re-measure whenever the frame box moves.
    if (typeof ResizeObserver !== "undefined" && !this._rotorResizeObserver) {
      this._rotorResizeObserver = new ResizeObserver(() => this.syncRotorScale());
      this._rotorResizeObserver.observe(rotorContainer);
    }
  }

  /**
   * Size the digits from the frame box instead of from `--scale`.
   *
   * The frame is painted into `.flipdown-rotors`, whose width is decided by
   * the panel, while `--scale` is picked independently per size option. The
   * two drifted apart: at `tiny` the digits were a fraction of the frame and
   * at `medium`/`large` they crowded it. Deriving the font size from the
   * measured box keeps the digits filling the frame's inner screen at every
   * size, style and placement.
   */
  syncRotorScale() {
    const rotors = this.flipdownElement?.querySelector(".flipdown-rotors");
    if (!rotors) {
      return;
    }

    const width = rotors.clientWidth;
    if (width <= 0) {
      // Not laid out yet; the ResizeObserver will fire once it is.
      return;
    }

    // The digit block is ~6.8 digit-fonts wide (6 rotors plus gaps); the
    // frame's inner screen spans ~80% of the box, so ~0.105 of the width
    // leaves a comfortable margin around the digits.
    rotors.style.setProperty("--rotorFont", `${width * 0.105}px`);
  }

  createRotorGroup() {
    // No text headings: the frame and the digit pairs already say what is
    // what, and the extra row only stole vertical space from the digits.
    var rotorGroup = document.createElement("div");
    rotorGroup.className = "rotor-group";

    var rotorRow = document.createElement("div");
    rotorRow.className = "rotor-row";
    appendChildren(rotorRow, [this.createRotor(), this.createRotor()]);

    rotorGroup.appendChild(rotorRow);
    return rotorGroup;
  }

  createAdjustRow(position, adjustUnit) {
    const unit = ADJUST_UNITS[adjustUnit];

    const row = document.createElement("div");
    row.className = `flipdown-adjust-row flipdown-adjust-row--${position}`;

    unit.steps.forEach(step => {
      const seconds = step * unit.multiplier;
      const delta = position === "top" ? seconds : -seconds;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "flipdown-adjust-btn";
      button.dataset.delta = delta;
      button.title = `${delta > 0 ? "Add" : "Remove"} ${step} ${adjustUnit}`;
      button.textContent = `${delta > 0 ? "+" : "-"}${step}${unit.label}`;
      row.appendChild(button);
    });

    return row;
  }

  createRotor() {
    var rotor = document.createElement("div");
    var rotorLeaf = document.createElement("div");
    var rotorLeafRear = document.createElement("figure");
    var rotorLeafFront = document.createElement("figure");
    var rotorTop = document.createElement("div");
    var rotorBottom = document.createElement("div");
    rotor.className = "rotor";
    rotorLeaf.className = "rotor-leaf";
    rotorLeafRear.className = "rotor-leaf-rear";
    rotorLeafFront.className = "rotor-leaf-front";
    rotorTop.className = "rotor-top";
    rotorBottom.className = "rotor-bottom";
    rotorLeafRear.textContent = 0;
    rotorTop.textContent = 0;
    rotorBottom.textContent = 0;
    appendChildren(rotor, [rotorLeaf, rotorTop, rotorBottom]);
    appendChildren(rotorLeaf, [rotorLeafRear, rotorLeafFront]);
    return rotor;
  }

  /**
   * Drop any flip work still in flight and park the rotors on their last
   * settled digits.
   *
   * The countdown paces one flip per second (500ms delay + 0.5s transition),
   * but a manual adjust arrives mid-cycle. Left to run, the previous cycle's
   * deferred writes land on top of the new ones and the display snaps back to
   * the old time before correcting itself.
   */
  cancelFlipAnimation() {
    this._flipTimers.forEach(id => clearTimeout(id));
    this._flipTimers = [];

    // Nothing to reconcile before the first render, or before createRotors()
    // has populated the rotor references.
    if (!this._settledValues || !this.rotorTop) {
      return;
    }

    this.rotorTop.forEach((el, i) => {
      el.textContent = this._settledValues[i];
    });
    this.rotorBottom.forEach((el, i) => {
      el.textContent = this._settledValues[i];
    });
    this.rotorLeafFront.forEach((el, i) => {
      el.textContent = this._settledValues[i];
    });
    this.rotorLeafRear.forEach((el, i) => {
      el.textContent = this._settledValues[i];
      el.parentElement?.classList.remove("flipped");
    });
  }

  /**
   * @param {number} remainingTime Seconds left on the timer.
   * @param {boolean} initialise True when painting the initial value.
   * @param {boolean} manual True for the manual-increment timer type, which
   *   settles without a flip animation.
   * @param {boolean} immediate Flip now rather than waiting for the
   *   countdown's 500ms slot. Used by manual adjustments so a button press
   *   answers the press.
   */
  updateClockValues(remainingTime, initialise, manual = false, immediate = false) {

    // Guard against negative remaining time (e.g. resuming an expired timer):
    // clamp to 0 so the rotors never wrap to 59:59 through a negative Date.
    if (remainingTime < 0) {
      remainingTime = 0;
    }

    if (remainingTime < 3600) {
      const remainingTimeObject = new Date(remainingTime * 1000);
      const seconds = String(remainingTimeObject.getSeconds()).padStart(2, "0");
      const minutes = String(remainingTimeObject.getMinutes()).padStart(2, "0");
      this.rotorValues = `00${minutes}${seconds}`.split("");
    } else {
      const hours = String(Math.floor(remainingTime / 3600)).padStart(2, "0");
      const minutesSeconds = remainingTime - (hours * 3600);
      const remainingTimeObject = new Date(minutesSeconds * 1000);
      const seconds = String(remainingTimeObject.getSeconds()).padStart(2, "0");
      const minutes = String(remainingTimeObject.getMinutes()).padStart(2, "0");
      this.rotorValues = `${hours}${minutes}${seconds}`.split("");
    }

    // One snapshot drives every write below. Reading the live `rotorValues`
    // from inside the deferred callbacks let a later tick replace it
    // mid-animation, so top/rear settled on one value while front/bottom
    // settled on another.
    const settled = this.rotorValues.slice();

    // Cancel before writing, so the previous cycle cannot land afterwards.
    this.cancelFlipAnimation();

    this.rotorLeafFront.forEach( (el, i) => {
      el.textContent = this.previousRotorValues[i] ?? "";
    });
    this.rotorBottom.forEach((el, i) => {
      el.textContent = this.previousRotorValues[i] ?? "";
    });

    if (initialise || manual || immediate) {
      rotorTopFlip.call(this, settled);
      rotorLeafRearFlip.call(this, remainingTime, !manual, settled);
    } else {
      this._flipTimers.push(setTimeout(rotorTopFlip.bind(this, settled), 500));
      this._flipTimers.push(setTimeout(rotorLeafRearFlip.bind(this, remainingTime, !manual, settled), 500));
    }

    this.previousRotorValues = this.rotorValues;
    this._settledValues = settled;
  }

  // override built in "close" method to allow proliferation of close behaviour to player clients
  close(){
    if(game.user.isGM) {
        this.closeClients();
    } else {
        this.closeTimer();
    }
  }

  closeTimer() {
    clearInterval(this._timerInterval);
    FlipDown.timers = FlipDown.timers.filter(x => x.id !== this._id);

    this._rotorResizeObserver?.disconnect();
    this._rotorResizeObserver = null;

    // The element may have been reparented into a sidebar column, so detach it
    // explicitly instead of relying on Foundry's own container.
    this.element?.remove();

    super.close(this);
  }
}

function rotorTopFlip(settled) {
  this.rotorTop.forEach((el, i) => {
    if (el.textContent != settled[i]) {
      el.textContent = settled[i];
    }
  });
}

function rotorLeafRearFlip(remainingTime, animate, settled) {
  this.rotorLeafRear.forEach((el, i) => {
    if (el.textContent != settled[i]) {
      el.textContent = settled[i];
      el.parentElement.classList.add("flipped");

      if (animate) {
        // The leaf transition runs for 0.5s; commit the settled digits once it
        // finishes. Tracked on the instance so a manual adjust can cancel it.
        this._flipTimers.push(setTimeout(() => {
          if (remainingTime > 0) {
            this.rotorLeafFront[i].textContent = settled[i];
            this.rotorBottom[i].textContent = settled[i];
            el.parentElement.classList.remove("flipped");
          } else {
            setEndMessage.call(this, true);
          }
        }, 500));
      } else {
        setEndMessage.call(this, remainingTime <= 0);
      }
    }
  });
}

function setEndMessage(showMessage) {
  const remainingTimeElement = this.element.querySelector(`#${this._remainingTimeId}`);

  if(!!this._endMessage && !!remainingTimeElement && showMessage) {
    remainingTimeElement.innerText = this._endMessage;
  } else if (!!remainingTimeElement) {
    remainingTimeElement.innerText = "";
  }

  if(showMessage) {
    this._expired = true;
    playEndSound(this._endSound, this._endSoundPath, true);
    hideFormElements(true, [this._pauseId]);

    if(this._closeAtEnd) {
      this.closeTimer();
    }
  }
}

function appendChildren(parent, children) {
  children.forEach(function (el) {
    parent.appendChild(el);
  });
}