export type CalculatorOperator = '+' | '-' | '*' | '/';

export interface CalculatorHistoryEntry {
  id: string;
  expression: string;
  result: string;
}

export interface CalculatorState {
  display: string;
  accumulator: number | null;
  operator: CalculatorOperator | null;
  waitingForOperand: boolean;
  expression: string;
  error: string | null;
  history: CalculatorHistoryEntry[];
}

export const INITIAL_CALCULATOR_STATE: CalculatorState = {
  display: '0',
  accumulator: null,
  operator: null,
  waitingForOperand: false,
  expression: '',
  error: null,
  history: [],
};

const OPERATOR_SYMBOLS: Record<CalculatorOperator, string> = {
  '+': '+',
  '-': '-',
  '*': '×',
  '/': '÷',
};

function roundPrecision(value: number): number | null {
  if (!Number.isFinite(value)) return null;
  const normalized = Number(value.toPrecision(14));
  if (!Number.isFinite(normalized)) return null;
  return Object.is(normalized, -0) ? 0 : normalized;
}

function formatRawNumber(value: number): string {
  const rounded = roundPrecision(value);
  if (rounded === null) return '0';
  return String(rounded);
}

export function formatCalculatorDisplay(raw: string): string {
  if (!raw || raw === '-') return raw || '0';
  if (/[eE]/.test(raw)) {
    return raw.replace('.', ',');
  }
  const isNegative = raw.startsWith('-');
  const unsigned = isNegative ? raw.slice(1) : raw;
  const [intPart, decPart] = unsigned.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const sign = isNegative ? '-' : '';
  if (decPart !== undefined) {
    return `${sign}${formattedInt},${decPart}`;
  }
  return `${sign}${formattedInt}`;
}

function evaluateBinary(
  left: number,
  right: number,
  operator: CalculatorOperator
): { value: number | null; error: string | null } {
  let raw: number;
  switch (operator) {
    case '+':
      raw = left + right;
      break;
    case '-':
      raw = left - right;
      break;
    case '*':
      raw = left * right;
      break;
    case '/':
      if (right === 0) {
        return { value: null, error: 'Tidak bisa dibagi 0' };
      }
      raw = left / right;
      break;
  }

  const rounded = roundPrecision(raw);
  if (rounded === null) {
    return { value: null, error: 'Angka terlalu besar' };
  }
  return { value: rounded, error: null };
}

export function inputDigit(state: CalculatorState, digit: string): CalculatorState {
  if (!/^[0-9]$/.test(digit)) return state;
  if (state.error) {
    return {
      ...INITIAL_CALCULATOR_STATE,
      display: digit,
      history: state.history,
    };
  }
  if (state.waitingForOperand || /[eE]/.test(state.display)) {
    return {
      ...state,
      display: digit,
      waitingForOperand: false,
      expression: state.operator === null ? '' : state.expression,
    };
  }
  if (state.display.replace('-', '').replace('.', '').length >= 14) {
    return state;
  }
  if (state.display === '0' || state.display === '-0') {
    return {
      ...state,
      display: state.display === '-0' ? `-${digit}` : digit,
    };
  }
  return {
    ...state,
    display: `${state.display}${digit}`,
  };
}

export function inputDecimal(state: CalculatorState): CalculatorState {
  if (state.error) {
    return {
      ...INITIAL_CALCULATOR_STATE,
      display: '0.',
      history: state.history,
    };
  }
  if (state.waitingForOperand || /[eE]/.test(state.display)) {
    return {
      ...state,
      display: '0.',
      waitingForOperand: false,
      expression: state.operator === null ? '' : state.expression,
    };
  }
  if (state.display.includes('.')) return state;
  return {
    ...state,
    display: `${state.display}.`,
  };
}

export function clearCalculator(state: CalculatorState, keepHistory = true): CalculatorState {
  return {
    ...INITIAL_CALCULATOR_STATE,
    history: keepHistory ? state.history : [],
  };
}

export function backspaceCalculator(state: CalculatorState): CalculatorState {
  if (state.error) {
    return clearCalculator(state);
  }
  if (state.waitingForOperand) return state;
  if (/[eE]/.test(state.display)) {
    return { ...state, display: '0' };
  }
  if (state.display.length <= 1 || (state.display.length === 2 && state.display.startsWith('-'))) {
    return { ...state, display: '0' };
  }
  return {
    ...state,
    display: state.display.slice(0, -1),
  };
}

export function toggleSignCalculator(state: CalculatorState): CalculatorState {
  if (state.error) return clearCalculator(state);
  if (state.display === '0') return state;
  return {
    ...state,
    display: state.display.startsWith('-') ? state.display.slice(1) : `-${state.display}`,
  };
}

export function applyPercentCalculator(state: CalculatorState): CalculatorState {
  if (state.error) return clearCalculator(state);
  const current = Number(state.display);
  if (!Number.isFinite(current)) return state;
  const pctRaw =
    state.accumulator !== null && (state.operator === '+' || state.operator === '-')
      ? (state.accumulator * current) / 100
      : current / 100;
  const pctValue = roundPrecision(pctRaw);
  if (pctValue === null) {
    return createErrorState(state, 'Angka terlalu besar');
  }
  return {
    ...state,
    display: formatRawNumber(pctValue),
    waitingForOperand: false,
  };
}

function formatPendingExpression(value: number, operator: CalculatorOperator): string {
  return `${formatCalculatorDisplay(formatRawNumber(value))} ${OPERATOR_SYMBOLS[operator]}`;
}

function createErrorState(state: CalculatorState, error: string): CalculatorState {
  return {
    ...state,
    display: '0',
    accumulator: null,
    operator: null,
    waitingForOperand: true,
    expression: '',
    error,
  };
}

export function chooseOperator(
  state: CalculatorState,
  nextOperator: CalculatorOperator
): CalculatorState {
  if (state.error) return clearCalculator(state);
  const inputValue = Number(state.display);
  if (!Number.isFinite(inputValue)) return state;

  if (state.operator && state.waitingForOperand) {
    return {
      ...state,
      operator: nextOperator,
      expression: formatPendingExpression(state.accumulator ?? inputValue, nextOperator),
    };
  }

  if (state.accumulator === null || !state.operator) {
    return {
      ...state,
      accumulator: inputValue,
      operator: nextOperator,
      waitingForOperand: true,
      expression: formatPendingExpression(inputValue, nextOperator),
    };
  }

  const evalRes = evaluateBinary(state.accumulator, inputValue, state.operator);
  if (evalRes.error || evalRes.value === null) {
    return createErrorState(state, evalRes.error || 'Error');
  }

  const resultStr = formatRawNumber(evalRes.value);
  return {
    ...state,
    display: resultStr,
    accumulator: evalRes.value,
    operator: nextOperator,
    waitingForOperand: true,
    expression: formatPendingExpression(evalRes.value, nextOperator),
  };
}

export function evaluateCalculator(state: CalculatorState): CalculatorState {
  if (state.error) return clearCalculator(state);
  if (state.operator === null || state.accumulator === null) return state;

  const right = Number(state.display);
  if (!Number.isFinite(right)) return state;

  const evalRes = evaluateBinary(state.accumulator, right, state.operator);
  if (evalRes.error || evalRes.value === null) {
    return createErrorState(state, evalRes.error || 'Error');
  }

  const leftFmt = formatCalculatorDisplay(formatRawNumber(state.accumulator));
  const rightFmt = formatCalculatorDisplay(formatRawNumber(right));
  const fullExpr = `${leftFmt} ${OPERATOR_SYMBOLS[state.operator]} ${rightFmt}`;
  const resultStr = formatRawNumber(evalRes.value);

  const entry: CalculatorHistoryEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    expression: fullExpr,
    result: resultStr,
  };

  return {
    display: resultStr,
    accumulator: null,
    operator: null,
    waitingForOperand: true,
    expression: `${fullExpr} =`,
    error: null,
    history: [entry, ...state.history].slice(0, 5),
  };
}

export function loadCalculatorValue(state: CalculatorState, rawValue: string): CalculatorState {
  const num = Number(rawValue);
  if (!Number.isFinite(num)) return state;
  return {
    ...state,
    display: formatRawNumber(num),
    waitingForOperand: false,
    error: null,
  };
}
