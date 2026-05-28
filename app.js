/**
 * Premium Glassmorphism Calculator - Core Logic
 */

// 계산기 상태 관리
const state = {
  expression: '',       // 사용자 화면 표시 수식 (예: sin(30) + 5)
  jsExpression: '',     // 실제 계산용 JS 수식 (예: Math.sin(30 * Math.PI / 180) + 5)
  currentValue: '0',     // 현재 디스플레이에 표시되는 문자열
  isEvaluated: false,    // 계산이 완료된 상태인지 여부
  history: []            // 계산 기록 목록
};

// DOM 요소 참조
const expressionDisplay = document.getElementById('expression-display');
const valueDisplay = document.getElementById('value-display');
const appContainer = document.querySelector('.app-container');
const themeToggle = document.getElementById('theme-toggle');
const modeToggle = document.getElementById('mode-toggle');
const historyToggle = document.getElementById('history-toggle');
const historyPanel = document.getElementById('history-panel');
const historyList = document.getElementById('history-list');
const clearHistoryBtn = document.getElementById('clear-history');

// ==========================================================================
// 헬퍼 함수 (팩토리얼 계산 등)
// ==========================================================================

/**
 * 팩토리얼 계산기
 * @param {number} n 
 * @returns {number}
 */
function fact(n) {
  if (n < 0) return NaN;
  if (n === 0 || n === 1) return 1;
  if (!Number.isInteger(n)) {
    // 소수 팩토리얼의 간단한 근사(감마 함수 대용이 아니므로 정수만 지원하도록 제한하거나 경고)
    return NaN;
  }
  let result = 1;
  for (let i = 2; i <= n; i++) {
    result *= i;
  }
  return result;
}

// ==========================================================================
// 디스플레이 업데이트
// ==========================================================================

function updateDisplay() {
  // 화면 표시 수식 업데이트
  expressionDisplay.textContent = state.expression;
  
  // 현재 입력값 업데이트 (너무 길어지면 폰트 크기 자동 조절 등 예방 처리)
  if (state.currentValue.length > 12) {
    valueDisplay.style.fontSize = '1.8rem';
  } else if (state.currentValue.length > 8) {
    valueDisplay.style.fontSize = '2.2rem';
  } else {
    valueDisplay.style.fontSize = '2.6rem';
  }
  
  valueDisplay.textContent = state.currentValue;
  // 스크롤을 항상 오른쪽 아래로 유지
  valueDisplay.scrollLeft = valueDisplay.scrollWidth;
}

// ==========================================================================
// 입력 처리 엔진
// ==========================================================================

/**
 * 숫자 및 소수점 입력 처리
 * @param {string} val 
 */
function handleNumberInput(val) {
  if (state.isEvaluated) {
    // 계산 완료 직후 숫자를 누르면 새로 시작
    state.currentValue = val === '.' ? '0.' : val;
    state.expression = '';
    state.jsExpression = '';
    state.isEvaluated = false;
  } else {
    if (state.currentValue === '0' && val !== '.') {
      state.currentValue = val;
    } else {
      // 소수점 중복 방지
      if (val === '.' && state.currentValue.includes('.')) return;
      state.currentValue += val;
    }
  }
  updateDisplay();
}

/**
 * 일반 사칙연산자 입력 처리
 * @param {string} opAction 
 */
function handleOperatorInput(opAction) {
  let displayOp = '';
  let jsOp = '';

  switch (opAction) {
    case 'add':
      displayOp = ' + ';
      jsOp = ' + ';
      break;
    case 'subtract':
      displayOp = ' − ';
      jsOp = ' - ';
      break;
    case 'multiply':
      displayOp = ' × ';
      jsOp = ' * ';
      break;
    case 'divide':
      displayOp = ' ÷ ';
      jsOp = ' / ';
      break;
  }

  if (state.isEvaluated) {
    // 계산 완료 직후 연산자를 누르면 결과값 뒤에 붙임
    state.expression = state.currentValue + displayOp;
    state.jsExpression = state.currentValue + jsOp;
    state.currentValue = '0';
    state.isEvaluated = false;
  } else {
    // 이미 숫자가 있는 경우 수식 뒤에 덧붙임
    if (state.currentValue !== '0' || state.expression === '') {
      state.expression += state.currentValue + displayOp;
      state.jsExpression += state.currentValue + jsOp;
      state.currentValue = '0';
    } else if (state.expression !== '') {
      // 연산자 연속 입력 시 마지막 연산자 교체
      // 끝부분 공백과 연산자 제거
      state.expression = state.expression.replace(/ [+\−×÷] $/, displayOp);
      state.jsExpression = state.jsExpression.replace(/ [+\-*/] $/, jsOp);
    }
  }
  updateDisplay();
}

/**
 * 기능 버튼 처리 (AC, Delete, Negate, Percent)
 * @param {string} action 
 */
function handleFunctionInput(action) {
  switch (action) {
    case 'clear':
      state.expression = '';
      state.jsExpression = '';
      state.currentValue = '0';
      state.isEvaluated = false;
      break;
      
    case 'backspace':
      if (state.isEvaluated) {
        state.expression = '';
        state.jsExpression = '';
        state.isEvaluated = false;
      } else if (state.currentValue.length > 1) {
        state.currentValue = state.currentValue.slice(0, -1);
      } else {
        state.currentValue = '0';
      }
      break;
      
    case 'negate':
      if (state.currentValue !== '0') {
        if (state.currentValue.startsWith('-')) {
          state.currentValue = state.currentValue.slice(1);
        } else {
          state.currentValue = '-' + state.currentValue;
        }
      }
      break;
      
    case 'percent':
      if (state.currentValue !== '0') {
        state.expression += state.currentValue + '%';
        state.jsExpression += state.currentValue + '/100';
        state.currentValue = '0';
      }
      break;
  }
  updateDisplay();
}

/**
 * 공학용 연산 키 처리
 * @param {string} action 
 */
function handleScientificInput(action) {
  if (state.isEvaluated) {
    state.expression = '';
    state.jsExpression = '';
    state.isEvaluated = false;
  }

  // 만약 현재 작성 중인 숫자가 있다면 수식에 먼저 병합
  if (state.currentValue !== '0') {
    state.expression += state.currentValue;
    state.jsExpression += state.currentValue;
    state.currentValue = '0';
  }

  switch (action) {
    case 'sin':
      state.expression += 'sin(';
      state.jsExpression += 'Math.sin(';
      break;
    case 'cos':
      state.expression += 'cos(';
      state.jsExpression += 'Math.cos(';
      break;
    case 'tan':
      state.expression += 'tan(';
      state.jsExpression += 'Math.tan(';
      break;
    case 'log':
      state.expression += 'log(';
      state.jsExpression += 'Math.log10(';
      break;
    case 'ln':
      state.expression += 'ln(';
      state.jsExpression += 'Math.log(';
      break;
    case 'sqrt':
      state.expression += '√(';
      state.jsExpression += 'Math.sqrt(';
      break;
    case 'pi':
      state.expression += 'π';
      state.jsExpression += 'Math.PI';
      break;
    case 'e':
      state.expression += 'e';
      state.jsExpression += 'Math.E';
      break;
    case 'factorial':
      state.expression += 'fact(';
      state.jsExpression += 'fact(';
      break;
    case 'power':
      state.expression += '^';
      state.jsExpression += '**';
      break;
    case 'open-paren':
      state.expression += '(';
      state.jsExpression += '(';
      break;
    case 'close-paren':
      state.expression += ')';
      state.jsExpression += ')';
      break;
  }
  updateDisplay();
}

// ==========================================================================
// 수식 계산 및 보안 검증 엔진
// ==========================================================================

/**
 * 수식 안전 검증 및 계산 수행
 */
function calculateResult() {
  // 수식 끝자락 마무리 가공
  let finalExpr = state.expression;
  let finalJs = state.jsExpression;
  
  if (state.currentValue !== '0' || (!finalExpr && state.currentValue === '0')) {
    finalExpr += state.currentValue;
    finalJs += state.currentValue;
  }

  // 빈 수식이면 계산 안 함
  if (!finalJs.trim()) return;

  // 괄호 갯수 매칭 보정 (열린 괄호가 닫힌 괄호보다 많을 때 자동으로 닫아줌)
  const openParens = (finalJs.match(/\(/g) || []).length;
  const closeParens = (finalJs.match(/\)/g) || []).length;
  if (openParens > closeParens) {
    const diff = openParens - closeParens;
    finalExpr += ')'.repeat(diff);
    finalJs += ')'.repeat(diff);
  }

  try {
    // --- 엄격한 보안 검사 (샌드박싱 대체) ---
    // 오직 매핑된 수학 관련 키워드, 기본 연산자, 숫자, 괄호, 공백만 허용
    const allowedPattern = /[0-9+\-*/.() \t]|Math\.(sin|cos|tan|log10|log|sqrt|PI|E)|fact/g;
    const sanitized = finalJs.replace(allowedPattern, '');
    
    if (sanitized.length > 0) {
      throw new Error('보안 검증 실패: 허용되지 않은 입력');
    }

    // 안전하게 검증된 식 실행
    const evalFn = new Function('fact', `return (${finalJs})`);
    let result = evalFn(fact);

    if (result === null || result === undefined || isNaN(result)) {
      throw new Error('잘못된 연산');
    }

    if (!isFinite(result)) {
      throw new Error('0으로 나눌 수 없음');
    }

    // 소수점 오차 보정 (10자리 소수점 반올림 후 정제)
    let formattedResult = result;
    if (typeof result === 'number' && !Number.isInteger(result)) {
      formattedResult = parseFloat(result.toFixed(10));
    }

    // 계산 결과 히스토리 추가
    addHistoryItem(finalExpr, formattedResult.toString());

    // 상태 업데이트
    state.currentValue = formattedResult.toString();
    state.expression = finalExpr + ' =';
    state.jsExpression = '';
    state.isEvaluated = true;

  } catch (err) {
    console.error('계산 에러:', err);
    state.currentValue = 'Error';
    state.expression = finalExpr;
    state.jsExpression = '';
    state.isEvaluated = true;
  }
  
  updateDisplay();
}

// ==========================================================================
// 계산 기록(History) 연동
// ==========================================================================

/**
 * 새 계산 내역 추가
 * @param {string} exp 
 * @param {string} val 
 */
function addHistoryItem(exp, val) {
  const item = { exp, val, id: Date.now() };
  state.history.unshift(item); // 최신 항목을 제일 위로
  
  // 최대 50개까지만 유지
  if (state.history.length > 50) {
    state.history.pop();
  }
  
  saveHistoryToStorage();
  renderHistory();
}

/**
 * 계산 기록 UI 렌더링
 */
function renderHistory() {
  historyList.innerHTML = '';
  
  if (state.history.length === 0) {
    historyList.innerHTML = '<li class="empty-history-msg">기록이 없습니다.</li>';
    return;
  }
  
  state.history.forEach(item => {
    const li = document.createElement('li');
    li.className = 'history-item';
    li.setAttribute('data-val', item.val);
    li.innerHTML = `
      <span class="history-item-exp">${item.exp}</span>
      <span class="history-item-val">${item.val}</span>
    `;
    
    // 기록 항목 클릭 시 값을 불러옴
    li.addEventListener('click', () => {
      state.currentValue = item.val;
      state.expression = '';
      state.jsExpression = '';
      state.isEvaluated = false;
      updateDisplay();
      
      // 모바일 뷰포트에서 클릭 후 히스토리 패널 닫기
      if (window.innerWidth <= 768) {
        historyPanel.classList.remove('open');
      }
    });
    
    historyList.appendChild(li);
  });
}

/**
 * 로컬스토리지 저장/로드
 */
function saveHistoryToStorage() {
  localStorage.setItem('calc_history', JSON.stringify(state.history));
}

function loadHistoryFromStorage() {
  const saved = localStorage.getItem('calc_history');
  if (saved) {
    try {
      state.history = JSON.parse(saved);
      renderHistory();
    } catch (e) {
      state.history = [];
    }
  }
}

// ==========================================================================
// 테마 및 레이아웃 제어
// ==========================================================================

function initTheme() {
  const savedTheme = localStorage.getItem('calc_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('calc_theme', newTheme);
}

function initLayout() {
  const savedMode = localStorage.getItem('calc_mode') || 'standard';
  if (savedMode === 'scientific') {
    appContainer.classList.add('scientific-mode');
  } else {
    appContainer.classList.remove('scientific-mode');
  }
}

function toggleScientificMode() {
  const isScientific = appContainer.classList.toggle('scientific-mode');
  localStorage.setItem('calc_mode', isScientific ? 'scientific' : 'standard');
}

// ==========================================================================
// 이벤트 바인딩 및 키보드 단축키
// ==========================================================================

// 키패드 클릭 위임
document.querySelector('.keypad-container').addEventListener('click', (e) => {
  const keyBtn = e.target.closest('.key');
  if (!keyBtn) return;

  const numVal = keyBtn.getAttribute('data-val');
  const action = keyBtn.getAttribute('data-action');

  if (numVal !== null) {
    handleNumberInput(numVal);
  } else if (action !== null) {
    if (keyBtn.classList.contains('btn-op')) {
      handleOperatorInput(action);
    } else if (keyBtn.classList.contains('btn-func')) {
      handleFunctionInput(action);
    } else if (keyBtn.classList.contains('btn-sci')) {
      handleScientificInput(action);
    } else if (action === 'calculate') {
      calculateResult();
    }
  }
});

// 상단 컨트롤러 핸들러
themeToggle.addEventListener('click', toggleTheme);
modeToggle.addEventListener('click', toggleScientificMode);
historyToggle.addEventListener('click', () => {
  historyPanel.classList.toggle('open');
});

// 기록 삭제 핸들러
clearHistoryBtn.addEventListener('click', () => {
  if (confirm('모든 계산 기록을 삭제하시겠습니까?')) {
    state.history = [];
    saveHistoryToStorage();
    renderHistory();
  }
});

// 키보드 입력 바인딩
document.addEventListener('keydown', (e) => {
  // 입력 필드 포커싱 시 무시 (현재는 없으나 미래 예방)
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

  const key = e.key;

  // 숫자 및 소수점
  if (/[0-9.]/.test(key)) {
    e.preventDefault();
    handleNumberInput(key);
    // 버튼 시각 피드백 효과 유도
    triggerButtonFeedback(key === '.' ? 'decimal' : key);
  }
  // 사칙연산
  else if (key === '+') {
    e.preventDefault();
    handleOperatorInput('add');
    triggerButtonFeedback('add');
  } else if (key === '-') {
    e.preventDefault();
    handleOperatorInput('subtract');
    triggerButtonFeedback('subtract');
  } else if (key === '*') {
    e.preventDefault();
    handleOperatorInput('multiply');
    triggerButtonFeedback('multiply');
  } else if (key === '/') {
    e.preventDefault();
    handleOperatorInput('divide');
    triggerButtonFeedback('divide');
  }
  // 계산 실행 (Enter, =)
  else if (key === 'Enter' || key === '=') {
    e.preventDefault();
    calculateResult();
    triggerButtonFeedback('equals');
  }
  // 지우기
  else if (key === 'Backspace') {
    e.preventDefault();
    handleFunctionInput('backspace');
    triggerButtonFeedback('backspace');
  } else if (key === 'Escape') {
    e.preventDefault();
    handleFunctionInput('clear');
    triggerButtonFeedback('clear');
  }
  // 백분율
  else if (key === '%') {
    e.preventDefault();
    handleFunctionInput('percent');
    triggerButtonFeedback('percent');
  }
  // 괄호 (공학용 모드 켜져있을 시 유용)
  else if (key === '(') {
    e.preventDefault();
    handleScientificInput('open-paren');
    triggerButtonFeedback('open-paren');
  } else if (key === ')') {
    e.preventDefault();
    handleScientificInput('close-paren');
    triggerButtonFeedback('close-paren');
  }
});

/**
 * 키보드 입력 시 해당 계산기 버튼에 눌림 시각 효과를 줌
 * @param {string} idSuffix 
 */
function triggerButtonFeedback(idSuffix) {
  const btn = document.getElementById(`btn-${idSuffix}`);
  if (btn) {
    btn.classList.add('active');
    btn.style.transform = 'translateY(1px) scale(0.97)';
    btn.style.boxShadow = 'none';
    
    setTimeout(() => {
      btn.classList.remove('active');
      btn.style.transform = '';
      btn.style.boxShadow = '';
    }, 120);
  }
}

// ==========================================================================
// 초기화 실행
// ==========================================================================
function init() {
  initTheme();
  initLayout();
  loadHistoryFromStorage();
  updateDisplay();
}

document.addEventListener('DOMContentLoaded', init);
