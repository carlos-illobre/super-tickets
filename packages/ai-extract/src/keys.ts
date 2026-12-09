// Las claves de primer nivel de un JSON que llega de a pedazos: avisa cada una la primera vez que
// aparece completa (seguida de «:»), para tildar los pasos mientras la IA escribe (ADR-010). No
// valida el JSON: solo cuenta llaves, corchetes y comillas.
type State = {
  depth: number;
  inString: boolean;
  escaped: boolean;
  text: string;
  key: string | null;
  expectKey: boolean;
};

export type KeyWatcher = { push(chunk: string): void };

export function createKeyWatcher(onKey: (key: string) => void): KeyWatcher {
  const seen = new Set<string>();
  const state: State = {
    depth: 0,
    inString: false,
    escaped: false,
    text: '',
    key: null,
    expectKey: false,
  };
  const announce = (key: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    onKey(key);
  };
  return {
    push(chunk) {
      for (const char of chunk) {
        if (state.inString) inString(state, char);
        else outside(state, char, announce);
      }
    },
  };
}

function inString(state: State, char: string) {
  if (state.escaped) {
    state.escaped = false;
    state.text += char;
  } else if (char === '\\') {
    state.escaped = true;
  } else if (char === '"') {
    state.inString = false;
    state.key = state.depth === 1 && state.expectKey ? state.text : null;
  } else {
    state.text += char;
  }
}

function outside(state: State, char: string, announce: (key: string) => void) {
  if (char === '"') {
    state.inString = true;
    state.text = '';
    return;
  }
  if (char === ':' && state.key !== null) {
    announce(state.key);
    state.expectKey = false;
  } else if (char === '{' || char === '[') {
    state.depth += 1;
    state.expectKey = state.depth === 1;
  } else if (char === '}' || char === ']') {
    state.depth -= 1;
  } else if (char === ',' && state.depth === 1) {
    state.expectKey = true;
  }
  if (char.trim() !== '') state.key = null;
}
