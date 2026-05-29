/* ========================================
   CaloriQ — Smart Calorie Tracker
   Application Logic
   ======================================== */

// ===== CONSTANTS =====
const STORAGE_KEYS = {
  GOAL: 'calorieTracker_goal',
  ENTRIES: 'calorieTracker_entries'
};

const DEFAULT_GOAL = 2000;

const PRESETS = [
  { emoji: '🍎', name: 'Apple', calories: 95 },
  { emoji: '🍚', name: 'Rice', calories: 206 },
  { emoji: '🥚', name: 'Egg', calories: 78 },
  { emoji: '☕', name: 'Coffee', calories: 5 },
  { emoji: '🍞', name: 'Bread', calories: 79 },
  { emoji: '🍗', name: 'Chicken', calories: 165 },
  { emoji: '🥗', name: 'Salad', calories: 120 },
  { emoji: '🍌', name: 'Banana', calories: 105 }
];

const RING_CIRCUMFERENCE = 2 * Math.PI * 85; // ~534.07

// ===== STATE =====
const state = {
  goal: DEFAULT_GOAL,
  entries: {},
  selectedDate: getTodayString()
};

// ===== DOM REFERENCES =====
const dom = {};

function cacheDom() {
  dom.dateLabel = document.getElementById('dateLabel');
  dom.prevDay = document.getElementById('prevDay');
  dom.nextDay = document.getElementById('nextDay');
  dom.progressFill = document.getElementById('progressFill');
  dom.progressValue = document.getElementById('progressValue');
  dom.consumedValue = document.getElementById('consumedValue');
  dom.remainingValue = document.getElementById('remainingValue');
  dom.remainingCard = document.getElementById('remainingCard');
  dom.goalValue = document.getElementById('goalValue');
  dom.goalCard = document.getElementById('goalCard');
  dom.addFoodForm = document.getElementById('addFoodForm');
  dom.foodName = document.getElementById('foodName');
  dom.foodCalories = document.getElementById('foodCalories');
  dom.quickAddChips = document.getElementById('quickAddChips');
  dom.entriesList = document.getElementById('entriesList');
  dom.entriesTitle = document.getElementById('entriesTitle');
  dom.historyChart = document.getElementById('historyChart');
  dom.goalModal = document.getElementById('goalModal');
  dom.goalInput = document.getElementById('goalInput');
  dom.saveGoal = document.getElementById('saveGoal');
  dom.cancelGoal = document.getElementById('cancelGoal');
  dom.toast = document.getElementById('toast');
  dom.toastText = document.getElementById('toastText');
  dom.toastIcon = document.getElementById('toastIcon');
}

// ===== UTILITY FUNCTIONS =====

function getTodayString() {
  return formatDateString(new Date());
}

function formatDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatDateLabel(dateStr) {
  const today = getTodayString();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = formatDateString(yesterday);

  const date = parseDate(dateStr);
  const options = { month: 'short', day: 'numeric' };
  const formatted = date.toLocaleDateString('en-US', options);

  if (dateStr === today) return `Today, ${formatted}`;
  if (dateStr === yesterdayStr) return `Yesterday, ${formatted}`;
  return formatted;
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

function getCurrentTime() {
  const now = new Date();
  return now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

function getEntriesForDate(dateStr) {
  return state.entries[dateStr] || [];
}

function getTotalCalories(dateStr) {
  const entries = getEntriesForDate(dateStr);
  return entries.reduce((sum, entry) => sum + entry.calories, 0);
}

// ===== STORAGE =====

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEYS.GOAL, JSON.stringify(state.goal));
    localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(state.entries));
  } catch (e) {
    console.warn('Could not save to localStorage:', e);
  }
}

function loadState() {
  try {
    const savedGoal = localStorage.getItem(STORAGE_KEYS.GOAL);
    const savedEntries = localStorage.getItem(STORAGE_KEYS.ENTRIES);

    if (savedGoal !== null) {
      state.goal = JSON.parse(savedGoal);
    }
    if (savedEntries !== null) {
      state.entries = JSON.parse(savedEntries);
    }
  } catch (e) {
    console.warn('Could not load from localStorage:', e);
  }
}

// ===== RENDER FUNCTIONS =====

function renderAll() {
  renderDateLabel();
  renderProgressRing();
  renderSummary();
  renderEntries();
  renderHistory();
}

function renderDateLabel() {
  dom.dateLabel.textContent = formatDateLabel(state.selectedDate);

  // Disable next button if on today
  const today = getTodayString();
  dom.nextDay.disabled = state.selectedDate === today;
}

function renderProgressRing() {
  const consumed = getTotalCalories(state.selectedDate);
  const percentage = state.goal > 0 ? Math.round((consumed / state.goal) * 100) : 0;
  const visualPercent = Math.min(percentage, 100);

  // Update stroke offset
  const offset = RING_CIRCUMFERENCE - (visualPercent / 100) * RING_CIRCUMFERENCE;
  dom.progressFill.style.strokeDashoffset = offset;

  // Update gradient based on percentage
  if (percentage > 100) {
    dom.progressFill.setAttribute('stroke', 'url(#dangerGradient)');
    dom.progressFill.classList.remove('progress-ring__fill--warning');
    dom.progressFill.classList.add('progress-ring__fill--danger');
  } else if (percentage >= 80) {
    dom.progressFill.setAttribute('stroke', 'url(#warningGradient)');
    dom.progressFill.classList.add('progress-ring__fill--warning');
    dom.progressFill.classList.remove('progress-ring__fill--danger');
  } else {
    dom.progressFill.setAttribute('stroke', 'url(#progressGradient)');
    dom.progressFill.classList.remove('progress-ring__fill--warning');
    dom.progressFill.classList.remove('progress-ring__fill--danger');
  }

  // Animate percentage number
  animateCountUp(dom.progressValue, percentage, 600);
}

function renderSummary() {
  const consumed = getTotalCalories(state.selectedDate);
  const remaining = state.goal - consumed;

  animateCountUp(dom.consumedValue, consumed, 500);
  animateCountUp(dom.goalValue, state.goal, 300);

  // Remaining — show negative when over budget
  if (remaining < 0) {
    dom.remainingCard.classList.add('over-budget');
    animateCountUp(dom.remainingValue, Math.abs(remaining), 500, '+');
  } else {
    dom.remainingCard.classList.remove('over-budget');
    animateCountUp(dom.remainingValue, remaining, 500);
  }
}

function renderEntries() {
  const entries = getEntriesForDate(state.selectedDate);
  const count = entries.length;

  // Update title with count
  dom.entriesTitle.textContent = count > 0 ? `Food Log · ${count} item${count !== 1 ? 's' : ''}` : 'Food Log';

  if (count === 0) {
    dom.entriesList.innerHTML = `
      <div class="entries__empty">
        <span class="entries__empty-icon">🍽️</span>
        <p class="entries__empty-text">No entries yet</p>
        <p class="entries__empty-subtext">Add your first meal above</p>
      </div>
    `;
    return;
  }

  // Render entries in reverse chronological order
  const html = entries.slice().reverse().map((entry, i) => `
    <div class="entry" data-id="${entry.id}" style="animation-delay: ${i * 0.04}s">
      <div class="entry__info">
        <div class="entry__name">${escapeHtml(entry.name)}</div>
        <div class="entry__time">${entry.time}</div>
      </div>
      <span class="entry__calories">${entry.calories} kcal</span>
      <button class="entry__delete" data-id="${entry.id}" aria-label="Delete ${escapeHtml(entry.name)}" title="Delete entry">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          <line x1="10" y1="11" x2="10" y2="17"></line>
          <line x1="14" y1="11" x2="14" y2="17"></line>
        </svg>
      </button>
    </div>
  `).join('');

  dom.entriesList.innerHTML = html;
}

function renderHistory() {
  const days = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = formatDateString(date);
    const total = getTotalCalories(dateStr);
    const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
    days.push({ dateStr, total, dayName, isSelected: dateStr === state.selectedDate });
  }

  const maxVal = Math.max(state.goal * 1.2, ...days.map(d => d.total), 1);

  const barsHtml = days.map(day => {
    const heightPercent = maxVal > 0 ? (day.total / maxVal) * 100 : 0;
    const isOver = day.total > state.goal;
    const isEmpty = day.total === 0;
    let barClass = 'history__bar--under';
    if (isOver) barClass = 'history__bar--over';
    if (isEmpty) barClass = 'history__bar--empty';
    const activeClass = day.isSelected ? 'history__bar-container--active' : '';

    return `
      <div class="history__bar-container ${activeClass}" data-date="${day.dateStr}">
        <span class="history__bar-value">${day.total > 0 ? day.total : ''}</span>
        <div class="history__bar ${barClass}" style="height: ${Math.max(heightPercent, 1.5)}%"></div>
        <span class="history__bar-day">${day.dayName}</span>
      </div>
    `;
  }).join('');

  // Set goal line position
  const goalPercent = maxVal > 0 ? (state.goal / maxVal) * 100 : 50;
  dom.historyChart.style.setProperty('--goal-line-percent', goalPercent);

  dom.historyChart.innerHTML = barsHtml;

  // Add click handlers to bars for date navigation
  dom.historyChart.querySelectorAll('.history__bar-container').forEach(bar => {
    bar.style.cursor = 'pointer';
    bar.addEventListener('click', () => {
      const date = bar.dataset.date;
      if (date) {
        state.selectedDate = date;
        renderAll();
      }
    });
  });
}

function renderQuickAddChips() {
  const html = PRESETS.map(preset => `
    <button class="quick-add__chip" type="button"
      data-name="${preset.name}"
      data-calories="${preset.calories}"
      aria-label="Add ${preset.name} (${preset.calories} kcal)">
      <span class="quick-add__chip-emoji">${preset.emoji}</span>
      <span>${preset.name}</span>
      <span class="quick-add__chip-cal">${preset.calories}</span>
    </button>
  `).join('');

  dom.quickAddChips.innerHTML = html;
}

// ===== ANIMATION HELPERS =====

const countUpTimers = new Map();

function animateCountUp(element, target, duration = 500, prefix = '') {
  // Cancel any previous animation on this element
  if (countUpTimers.has(element)) {
    cancelAnimationFrame(countUpTimers.get(element));
  }

  const start = parseInt(element.textContent.replace(/[^0-9]/g, '')) || 0;
  const diff = target - start;

  if (diff === 0) {
    element.textContent = prefix + target;
    return;
  }

  const startTime = performance.now();

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);

    // Ease out cubic
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(start + diff * eased);

    element.textContent = prefix + current;

    if (progress < 1) {
      const rafId = requestAnimationFrame(update);
      countUpTimers.set(element, rafId);
    } else {
      element.textContent = prefix + target;
      countUpTimers.delete(element);
    }
  }

  const rafId = requestAnimationFrame(update);
  countUpTimers.set(element, rafId);
}

// ===== EVENT HANDLERS =====

function handleAddFood(e) {
  e.preventDefault();

  const name = dom.foodName.value.trim();
  const calories = parseInt(dom.foodCalories.value);

  if (!name || !calories || calories < 1) return;

  addEntry(name, calories);

  // Reset form
  dom.foodName.value = '';
  dom.foodCalories.value = '';
  dom.foodName.focus();
}

function addEntry(name, calories) {
  const entry = {
    id: generateId(),
    name: name,
    calories: calories,
    time: getCurrentTime()
  };

  if (!state.entries[state.selectedDate]) {
    state.entries[state.selectedDate] = [];
  }

  state.entries[state.selectedDate].push(entry);
  saveState();
  renderAll();
  showToast(`${name} added — ${calories} kcal`);
}

function handleDeleteEntry(id) {
  const entries = state.entries[state.selectedDate];
  if (!entries) return;

  // Find and animate the entry element
  const entryEl = document.querySelector(`.entry[data-id="${id}"]`);
  if (entryEl) {
    entryEl.classList.add('entry--removing');
    setTimeout(() => {
      // Remove from state
      state.entries[state.selectedDate] = entries.filter(e => e.id !== id);

      // Clean up empty date keys
      if (state.entries[state.selectedDate].length === 0) {
        delete state.entries[state.selectedDate];
      }

      saveState();
      renderAll();
    }, 280);
  } else {
    // Fallback — just remove immediately
    state.entries[state.selectedDate] = entries.filter(e => e.id !== id);
    if (state.entries[state.selectedDate].length === 0) {
      delete state.entries[state.selectedDate];
    }
    saveState();
    renderAll();
  }
}

function handlePrevDay() {
  const current = parseDate(state.selectedDate);
  current.setDate(current.getDate() - 1);
  state.selectedDate = formatDateString(current);
  renderAll();
}

function handleNextDay() {
  const today = getTodayString();
  if (state.selectedDate === today) return;

  const current = parseDate(state.selectedDate);
  current.setDate(current.getDate() + 1);

  // Don't go past today
  const newDate = formatDateString(current);
  if (newDate <= today) {
    state.selectedDate = newDate;
    renderAll();
  }
}

function handleQuickAdd(e) {
  const chip = e.target.closest('.quick-add__chip');
  if (!chip) return;

  const name = chip.dataset.name;
  const calories = parseInt(chip.dataset.calories);

  if (name && calories) {
    addEntry(name, calories);

    // Brief pulse animation on the chip
    chip.style.animation = 'pulse 0.3s ease';
    setTimeout(() => {
      chip.style.animation = '';
    }, 300);
  }
}

function handleOpenGoalModal() {
  dom.goalInput.value = state.goal;
  dom.goalModal.classList.add('modal-overlay--visible');
  setTimeout(() => dom.goalInput.focus(), 100);
}

function handleCloseGoalModal() {
  dom.goalModal.classList.remove('modal-overlay--visible');
}

function handleSaveGoal() {
  const newGoal = parseInt(dom.goalInput.value);
  if (!newGoal || newGoal < 500 || newGoal > 10000) {
    showToast('Goal must be 500–10,000 kcal', true);
    return;
  }

  state.goal = newGoal;
  saveState();
  handleCloseGoalModal();
  renderAll();
  showToast(`Daily goal set to ${newGoal} kcal`);
}

function handleDeleteClick(e) {
  const deleteBtn = e.target.closest('.entry__delete');
  if (!deleteBtn) return;

  const id = deleteBtn.dataset.id;
  if (id) handleDeleteEntry(id);
}

// ===== TOAST =====

let toastTimeout = null;

function showToast(message, isDanger = false) {
  clearTimeout(toastTimeout);

  dom.toastText.textContent = message;
  dom.toastIcon.textContent = isDanger ? '✕' : '✓';
  dom.toast.classList.toggle('toast--danger', isDanger);
  dom.toast.classList.add('toast--visible');

  toastTimeout = setTimeout(() => {
    dom.toast.classList.remove('toast--visible');
  }, 2500);
}

// ===== HTML ESCAPE =====

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ===== EVENT BINDINGS =====

function bindEvents() {
  // Form submission
  dom.addFoodForm.addEventListener('submit', handleAddFood);

  // Quick add chips
  dom.quickAddChips.addEventListener('click', handleQuickAdd);

  // Entry delete buttons (event delegation)
  dom.entriesList.addEventListener('click', handleDeleteClick);

  // Date navigation
  dom.prevDay.addEventListener('click', handlePrevDay);
  dom.nextDay.addEventListener('click', handleNextDay);

  // Goal modal
  dom.goalCard.addEventListener('click', handleOpenGoalModal);
  dom.saveGoal.addEventListener('click', handleSaveGoal);
  dom.cancelGoal.addEventListener('click', handleCloseGoalModal);

  // Close modal on overlay click
  dom.goalModal.addEventListener('click', (e) => {
    if (e.target === dom.goalModal) handleCloseGoalModal();
  });

  // Close modal on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dom.goalModal.classList.contains('modal-overlay--visible')) {
      handleCloseGoalModal();
    }
  });

  // Save goal on Enter in modal input
  dom.goalInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSaveGoal();
    }
  });

  // Keyboard navigation for date
  document.addEventListener('keydown', (e) => {
    // Only if no modal is open and no input is focused
    if (dom.goalModal.classList.contains('modal-overlay--visible')) return;
    if (document.activeElement.tagName === 'INPUT') return;

    if (e.key === 'ArrowLeft') handlePrevDay();
    if (e.key === 'ArrowRight') handleNextDay();
  });
}

// ===== INITIALIZATION =====

function init() {
  cacheDom();
  loadState();
  renderQuickAddChips();
  bindEvents();

  // Small delay to let CSS animations settle, then render data
  requestAnimationFrame(() => {
    renderAll();
  });
}

document.addEventListener('DOMContentLoaded', init);
