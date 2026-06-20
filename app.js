// --- Healther Live Demo Engine ---

// Preset Food Database
const foodDatabase = [
  { name: "햄버거", kcal: 500 },
  { name: "치즈버거", kcal: 420 },
  { name: "피자", kcal: 320 },
  { name: "닭가슴살 샐러드", kcal: 210 },
  { name: "닭가슴살 100g", kcal: 120 },
  { name: "공기밥", kcal: 300 },
  { name: "라면", kcal: 500 },
  { name: "아메리카노", kcal: 10 },
  { name: "김밥 1줄", kcal: 450 },
  { name: "사과 1개", kcal: 80 },
  { name: "바나나", kcal: 90 },
  { name: "계란 프라이", kcal: 75 }
];

// Default Supplements Routine
const defaultSupplements = [
  { id: "s1", name: "종합비타민", time: "morning", checked: false },
  { id: "s2", name: "루테인", time: "morning", checked: false },
  { id: "s3", name: "밀크씨슬", time: "afternoon", checked: false },
  { id: "s4", name: "오메가3", time: "evening", checked: false },
  { id: "s5", name: "마그네슘", time: "evening", checked: false }
];

// State Variables
let currentData = {
  targetKcal: 2000,
  consumedKcal: 0,
  foods: [],
  supplements: [...defaultSupplements],
  lastUpdatedDate: ""
};

// DOM Elements
const statTarget = document.getElementById('stat-target');
const statConsumed = document.getElementById('stat-consumed');
const statRemaining = document.getElementById('stat-remaining');
const todayFoodList = document.getElementById('today-food-list');
const supplementChecklist = document.getElementById('supplement-checklist');
const inputTargetKcal = document.getElementById('input-target-kcal');

// Date displays
const dateDisplay = document.getElementById('widget-date-display');
const todayStr = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\s/g, '').slice(0, -1);
if (dateDisplay) {
  dateDisplay.textContent = todayStr;
}

// Load Data from LocalStorage
function loadState() {
  const saved = localStorage.getItem('healther_state_v1');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      
      // Midnight Reset Logic: check if the date has changed
      if (parsed.lastUpdatedDate && parsed.lastUpdatedDate !== todayStr) {
        // It's a new day! Reset checkbox states and food list, but keep target and supplement setups.
        currentData.targetKcal = parsed.targetKcal || 2000;
        currentData.foods = [];
        currentData.supplements = (parsed.supplements || defaultSupplements).map(s => ({ ...s, checked: false }));
        currentData.lastUpdatedDate = todayStr;
        saveState();
      } else {
        currentData = parsed;
      }
    } catch (e) {
      console.error("State loading error, resetting to defaults", e);
      initDefaultState();
    }
  } else {
    initDefaultState();
  }
  
  // Update Inputs
  if (inputTargetKcal) {
    inputTargetKcal.value = currentData.targetKcal;
  }
  renderWidget();
}

function initDefaultState() {
  currentData = {
    targetKcal: 2000,
    consumedKcal: 0,
    foods: [],
    supplements: JSON.parse(JSON.stringify(defaultSupplements)),
    lastUpdatedDate: todayStr
  };
  saveState();
}

function saveState() {
  currentData.lastUpdatedDate = todayStr;
  localStorage.setItem('healther_state_v1', JSON.stringify(currentData));
}

// Render Calorie Stats and Foods/Supplements Lists
function renderWidget() {
  if (!statTarget || !statConsumed || !statRemaining || !todayFoodList) return;

  // Calculate consumed calories
  const totalConsumed = currentData.foods.reduce((acc, curr) => acc + curr.totalKcal, 0);
  currentData.consumedKcal = totalConsumed;
  
  const remaining = currentData.targetKcal - totalConsumed;
  
  // Update UI displays
  statTarget.textContent = currentData.targetKcal.toLocaleString();
  statConsumed.textContent = totalConsumed.toLocaleString();
  statRemaining.textContent = remaining.toLocaleString();
  
  // Render food list
  todayFoodList.innerHTML = '';
  if (currentData.foods.length === 0) {
    todayFoodList.innerHTML = '<li class="empty-state">아직 기록된 식단이 없습니다. 음식을 등록해 보세요!</li>';
  } else {
    currentData.foods.forEach((food, index) => {
      const li = document.createElement('li');
      li.className = 'food-item';
      li.innerHTML = `
        <div class="food-details">
          <span class="food-name">${food.name}</span>
          <span class="food-meta">${food.serving}인분 (${food.baseKcal} kcal/인분) - ${food.time}</span>
        </div>
        <div style="display: flex; align-items: center;">
          <span class="food-kcal">${food.totalKcal} kcal</span>
          <button class="btn-delete" onclick="removeFood(${index})" aria-label="삭제"><i class="fa-solid fa-trash-can"></i></button>
        </div>
      `;
      todayFoodList.appendChild(li);
    });
  }
  
  // Render supplement checklist based on active tab
  renderSupplements();
}

// Filter supplements by time and render
let activeTimeTab = 'morning';

function renderSupplements() {
  if (!supplementChecklist) return;
  supplementChecklist.innerHTML = '';
  const filtered = currentData.supplements.filter(s => s.time === activeTimeTab);
  
  if (filtered.length === 0) {
    supplementChecklist.innerHTML = '<li class="empty-state">이 시간대에 등록된 영양제 루틴이 없습니다.</li>';
    return;
  }
  
  filtered.forEach(s => {
    const li = document.createElement('li');
    li.className = 'check-item';
    li.innerHTML = `
      <input type="checkbox" id="chk-${s.id}" ${s.checked ? 'checked' : ''} onchange="toggleSupplement('${s.id}')">
      <div class="custom-checkbox">
        <i class="fa-solid fa-check"></i>
      </div>
      <span class="check-item-text">${s.name}</span>
      <span class="check-item-time">${formatTime(s.time)}</span>
    `;
    // Make the entire card checkable
    li.addEventListener('click', (e) => {
      if (e.target.tagName !== 'INPUT') {
        const chk = li.querySelector('input');
        chk.checked = !chk.checked;
        toggleSupplement(s.id);
      }
    });
    supplementChecklist.appendChild(li);
  });
}

function formatTime(time) {
  if (time === 'morning') return '아침';
  if (time === 'afternoon') return '점심';
  return '저녁';
}

// Toggle check status
window.toggleSupplement = function(id) {
  const idx = currentData.supplements.findIndex(s => s.id === id);
  if (idx !== -1) {
    currentData.supplements[idx].checked = !currentData.supplements[idx].checked;
    saveState();
    renderWidget();
  }
};

// Remove food entry
window.removeFood = function(index) {
  currentData.foods.splice(index, 1);
  saveState();
  renderWidget();
};

// Tab buttons control
const tabBtns = document.querySelectorAll('.tab-btn');
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeTimeTab = btn.getAttribute('data-time');
    renderSupplements();
  });
});

// --- Search Autocomplete Logic ---
const searchInput = document.getElementById('food-search-input');
const autocompleteList = document.getElementById('autocomplete-list');
const servingSelect = document.getElementById('food-serving-select');
const btnAddPreset = document.getElementById('btn-add-food-preset');

if (searchInput) {
  searchInput.addEventListener('input', function() {
    const val = this.value;
    closeAllLists();
    if (!val) return false;
    
    const filtered = foodDatabase.filter(food => food.name.toLowerCase().includes(val.toLowerCase()));
    
    filtered.forEach(food => {
      const div = document.createElement('div');
      div.innerHTML = `<strong>${food.name.substr(0, val.length)}</strong>${food.name.substr(val.length)} (${food.kcal} kcal)`;
      div.addEventListener('click', function() {
        searchInput.value = food.name;
        searchInput.setAttribute('data-kcal', food.kcal);
        closeAllLists();
      });
      autocompleteList.appendChild(div);
    });
  });
}

function closeAllLists() {
  if (autocompleteList) {
    autocompleteList.innerHTML = '';
  }
}

document.addEventListener('click', (e) => {
  if (e.target !== searchInput) {
    closeAllLists();
  }
});

// Add preset food
if (btnAddPreset) {
  btnAddPreset.addEventListener('click', () => {
    const foodName = searchInput.value.trim();
    let kcalVal = parseFloat(searchInput.getAttribute('data-kcal'));
    
    if (!foodName) {
      alert("음식명을 입력해주세요.");
      return;
    }
    
    // If user typed custom text that is in database, fetch its kcal
    if (isNaN(kcalVal)) {
      const found = foodDatabase.find(f => f.name.toLowerCase() === foodName.toLowerCase());
      if (found) {
        kcalVal = found.kcal;
      } else {
        alert("데이터베이스에 없는 음식입니다. '직접 칼로리 입력' 링크를 클릭해 직접 입력해보세요!");
        return;
      }
    }
    
    const serving = parseFloat(servingSelect.value);
    const currentTime = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    
    const newFood = {
      name: foodName,
      baseKcal: kcalVal,
      serving: serving,
      totalKcal: Math.round(kcalVal * serving),
      time: currentTime
    };
    
    currentData.foods.push(newFood);
    saveState();
    renderWidget();
    
    // Reset inputs
    searchInput.value = '';
    searchInput.removeAttribute('data-kcal');
    servingSelect.value = "1";
  });
}

// --- Custom Food Mode Toggle ---
const toggleCustomBtn = document.getElementById('toggle-custom-food');
const searchFoodMode = document.getElementById('search-food-mode');
const customFoodMode = document.getElementById('custom-food-mode');
const customFoodName = document.getElementById('custom-food-name');
const customFoodKcal = document.getElementById('custom-food-kcal');
const customFoodServing = document.getElementById('custom-food-serving');
const btnAddCustom = document.getElementById('btn-add-food-custom');

if (toggleCustomBtn) {
  let isCustomMode = false;
  toggleCustomBtn.addEventListener('click', () => {
    isCustomMode = !isCustomMode;
    if (isCustomMode) {
      searchFoodMode.style.display = 'none';
      customFoodMode.style.display = 'grid';
      toggleCustomBtn.textContent = '사전 검색 모드';
    } else {
      searchFoodMode.style.display = 'block';
      customFoodMode.style.display = 'none';
      toggleCustomBtn.textContent = '직접 칼로리 입력';
    }
  });
}

// Add Custom Food
if (btnAddCustom) {
  btnAddCustom.addEventListener('click', () => {
    const name = customFoodName.value.trim();
    const kcal = parseFloat(customFoodKcal.value);
    const serving = parseFloat(customFoodServing.value);
    
    if (!name || isNaN(kcal) || kcal <= 0) {
      alert("올바른 이름과 칼로리를 입력하세요.");
      return;
    }
    
    const currentTime = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    
    const newFood = {
      name: name,
      baseKcal: kcal,
      serving: serving,
      totalKcal: Math.round(kcal * serving),
      time: currentTime
    };
    
    currentData.foods.push(newFood);
    saveState();
    renderWidget();
    
    // Clear inputs
    customFoodName.value = '';
    customFoodKcal.value = '';
    customFoodServing.value = '1';
  });
}

// --- Target Kcal Setter ---
if (inputTargetKcal) {
  inputTargetKcal.addEventListener('change', () => {
    const target = parseFloat(inputTargetKcal.value);
    if (!isNaN(target) && target >= 500) {
      currentData.targetKcal = Math.round(target);
      saveState();
      renderWidget();
    }
  });
}

// --- Reset/Simulate Button ---
const btnResetData = document.getElementById('btn-reset-data');
if (btnResetData) {
  btnResetData.addEventListener('click', () => {
    if (confirm("정말로 오늘의 칼로리 섭취량과 영양제 상태를 전체 초기화하시겠습니까?")) {
      initDefaultState();
      if (inputTargetKcal) {
        inputTargetKcal.value = 2000;
      }
      alert("데이터가 초기화되었습니다.");
      renderWidget();
    }
  });
}

// --- Add Supplement Routine Form Control ---
const btnShowRoutineForm = document.getElementById('btn-show-routine-form');
const routineForm = document.getElementById('routine-form');
const newSupplementName = document.getElementById('new-supplement-name');
const newSupplementTime = document.getElementById('new-supplement-time');
const btnSaveRoutine = document.getElementById('btn-save-routine');
const btnCancelRoutine = document.getElementById('btn-cancel-routine');

if (btnShowRoutineForm) {
  btnShowRoutineForm.addEventListener('click', () => {
    routineForm.style.display = 'block';
    btnShowRoutineForm.style.display = 'none';
  });
}

if (btnCancelRoutine) {
  btnCancelRoutine.addEventListener('click', () => {
    routineForm.style.display = 'none';
    btnShowRoutineForm.style.display = 'block';
    newSupplementName.value = '';
  });
}

if (btnSaveRoutine) {
  btnSaveRoutine.addEventListener('click', () => {
    const name = newSupplementName.value.trim();
    const time = newSupplementTime.value;
    
    if (!name) {
      alert("영양제 이름을 입력해주세요.");
      return;
    }
    
    const newRoutine = {
      id: 's_' + Date.now(),
      name: name,
      time: time,
      checked: false
    };
    
    currentData.supplements.push(newRoutine);
    saveState();
    
    // Update Tab Focus to match the time slot of new supplement
    activeTimeTab = time;
    tabBtns.forEach(b => {
      b.classList.remove('active');
      if (b.getAttribute('data-time') === time) b.classList.add('active');
    });
    
    // Reset form
    routineForm.style.display = 'none';
    btnShowRoutineForm.style.display = 'block';
    newSupplementName.value = '';
    
    renderWidget();
  });
}

// Initialize State
loadState();
