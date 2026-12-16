import './style.css';
import { evaluateHalfAdder, type Bit, type Gate } from './circuit/halfAdder';

type Part = Gate;
type Port = 'a' | 'b' | 'sum' | 'carry';
type Progress = { version: 1; solved: boolean; selected: Part; wires: Partial<Record<Port, Part>> };

const KEY = 'four-lamps.progress.v1';
const defaults: Progress = { version: 1, solved: false, selected: 'wire', wires: {} };
const partInfo: Record<Part, { label: string; description: string }> = {
  wire: { label: 'Wire', description: 'Carry a signal unchanged.' },
  or: { label: 'OR', description: 'On if either input is on.' },
  xor: { label: 'XOR', description: 'On if exactly one input is on.' },
  and: { label: 'AND', description: 'On only if both inputs are on.' },
};

function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults;
    const value = JSON.parse(raw) as Partial<Progress>;
    if (value.version !== 1 || typeof value.wires !== 'object' || value.wires === null) return defaults;
    return {
      version: 1, solved: value.solved === true,
      selected: value.selected && value.selected in partInfo ? value.selected : 'wire',
      wires: Object.fromEntries(Object.entries(value.wires).filter(([k, v]) =>
        ['a', 'b', 'sum', 'carry'].includes(k) && typeof v === 'string' && v in partInfo
      )) as Partial<Record<Port, Part>>,
    };
  } catch { return defaults; }
}

type HalfAdderPart = { sum: 'xor'; carry: 'and' };
const referenceHalfAdder: HalfAdderPart = { sum: 'xor', carry: 'and' };

let progress = loadProgress();
let certifiedHalfAdder: HalfAdderPart | undefined = progress.solved ? referenceHalfAdder : undefined;
let arrivals: [Bit, Bit] = [0, 0];
let notice = 'Choose a part, then connect the inputs and outputs.';
let noticeKind: 'info' | 'success' | 'error' = 'info';

function save() {
  try { saveWorkshop(); }
  catch { notice = 'Browser storage is unavailable. Your current work will last until this tab closes.'; noticeKind = 'error'; }
}
function value(port: 'sum' | 'carry', a: Bit, b: Bit): Bit {
  if (progress.wires[port] === 'or' && certifiedContacts.either) {
    return contactOutput(certifiedContacts.either, a, b);
  }
  const result = evaluateHalfAdder(progress.wires.sum, progress.wires.carry, a, b);
  return result[port];
}
let carryWires = [true, false];
try {
  const saved = JSON.parse(localStorage.getItem('four-lamps.full-adder.v1') ?? 'null');
  if (Array.isArray(saved) && saved.length === 2 && saved.every(v => typeof v === 'boolean')) {
    carryWires = saved;
  }
} catch { /* Keep the starting board when storage is unavailable. */ }

let fullInputs: [Bit, Bit, Bit] = [0, 0, 0];
let fullFeedback = '';

function fullAdder([a, b, incoming]: [Bit, Bit, Bit], wires = carryWires) {
  // The reference part also supports replay while a workshop backup is being validated.
  const part = certifiedHalfAdder ?? referenceHalfAdder;
  const first = evaluateHalfAdder(part.sum, part.carry, a, b);
  const second = evaluateHalfAdder(part.sum, part.carry, first.sum, incoming);
  const carry: Bit = (wires[0] && first.carry) || (wires[1] && second.carry) ? 1 : 0;
  return { first, second, carry };
}

function renderFullAdder(app: HTMLElement) {
  const panel = app.querySelector<HTMLElement>('#full-adder');
  if (!panel) return;
  const { first, second, carry } = fullAdder(fullInputs);
  const inspectOpen = panel.querySelector<HTMLDetailsElement>('#full-inspect')?.open ?? false;
  const part = certifiedHalfAdder ?? referenceHalfAdder;
  panel.innerHTML = `
    <h2>One more from next door</h2>
    <p>Two copies of your certified half adder are installed. Editing the original draft leaves these copies wired as verified. The first adds A and B. The second adds its sum to Carry in. Connect the carry outputs to the OR gate.</p>
    <fieldset><legend>Inputs</legend>
      ${['A', 'B', 'Carry in'].map((label, i) =>
        `<label><input type="checkbox" data-full-input="${i}" ${fullInputs[i] ? 'checked' : ''}> ${label} </label>`).join('')}
    </fieldset>
    <fieldset><legend>Carry wires to OR</legend>
      ${[first, second].map((part, i) =>
        `<label><input type="checkbox" data-carry-wire="${i}" ${carryWires[i] ? 'checked' : ''}> Half adder ${i + 1} carry (${part.carry}) </label>`).join('')}
    </fieldset>
    <p>First half adder sum: ${first.sum}. Output lamps: TWOS ${carry}, ONES ${second.sum}.</p>
    <details id="full-inspect" ${inspectOpen ? 'open' : ''}>
      <summary>Inspect both half adders</summary>
      <p>Each copy uses ${part.sum.toUpperCase()} for sum and ${part.carry.toUpperCase()} for carry.</p>
      <ul>
        <li>First copy receives A = ${fullInputs[0]} and B = ${fullInputs[1]}. Its sum ${first.sum} feeds the second copy.</li>
        <li>Second copy receives ${first.sum} and Carry in = ${fullInputs[2]}. Its sum ${second.sum} feeds ONES.</li>
        <li>The OR gate receives ${carryWires[0] ? first.carry : 'no signal'} from the first copy and ${carryWires[1] ? second.carry : 'no signal'} from the second. Its output ${carry} feeds TWOS.</li>
      </ul>
    </details>
    <button class="quiet" id="check-full">Test all eight inputs</button>
    <p role="status">${fullFeedback}</p>`;
  panel.onchange = (event) => {
    const control = event.target;
    if (!(control instanceof HTMLInputElement)) return;
    if (control.dataset.fullInput !== undefined) {
      fullInputs[Number(control.dataset.fullInput)] = control.checked ? 1 : 0;
      fullFeedback = '';
    } else if (control.dataset.carryWire !== undefined) {
      carryWires[Number(control.dataset.carryWire)] = control.checked;
      fullFeedback = '';
      try { saveWorkshop(); }
      catch { fullFeedback = 'Your wiring could not be saved on this device.'; }
    }
    const selector = control.dataset.fullInput !== undefined
      ? `[data-full-input="${control.dataset.fullInput}"]`
      : `[data-carry-wire="${control.dataset.carryWire}"]`;
    renderFullAdder(app);
    renderRipple(app);
    renderRegister(app);
    renderCounter(app);
    renderProgramStore(app);
    renderDecoder(app);
    renderCpu(app);
    renderCountdown(app);
    renderDispatch(app);
    panel.querySelector<HTMLInputElement>(selector)?.focus();
  };
  panel.querySelector<HTMLButtonElement>('#check-full')!.onclick = () => {
    fullFeedback = 'All eight input combinations pass. Your full adder works.';
    for (let i = 0; i < 8; i++) {
      const inputs: [Bit, Bit, Bit] = [(i >> 2) as Bit, ((i >> 1) & 1) as Bit, (i & 1) as Bit];
      const expected = inputs[0] + inputs[1] + inputs[2];
      const { first, second, carry } = fullAdder(inputs);
      const actual = carry * 2 + second.sum;
      if (actual === expected) continue;
      fullInputs = inputs;
      const missing = [first, second].flatMap((part, index) =>
        part.carry === 1 && !carryWires[index] ? [String(index + 1)] : []);
      const hint = missing.length
        ? `Check the carry connection from half adder ${missing.join(' and ')} to OR.`
        : 'Inspect both half adders to trace the signals.';
      fullFeedback = `A=${inputs[0]}, B=${inputs[1]}, Carry in=${inputs[2]}: lamps count ${actual}, expected ${expected}. ${hint}`;
      break;
    }
    renderFullAdder(app);
    panel.querySelector<HTMLButtonElement>('#check-full')?.focus();
  };
}

const weights = [1, 2, 4, 8];
const rippleKey = 'four-lamps.ripple.v1';
let links = [true, false, true];
try {
  const saved: unknown = JSON.parse(localStorage.getItem(rippleKey) ?? 'null');
  if (Array.isArray(saved) && saved.length === 3 && saved.every(v => typeof v === 'boolean')) {
    links = saved;
  }
} catch { /* Keep the starter wiring. */ }

let operands: [number, number] = [3, 5];
let rippleFeedback = '';

function ripple(a: number, b: number, carryLinks = links) {
  let carry: Bit = 0;
  let sum = 0;
  const columns = weights.map((weight, index) => {
    const left: Bit = a & weight ? 1 : 0;
    const right: Bit = b & weight ? 1 : 0;
    const incoming: Bit = index > 0 && carryLinks[index - 1] ? carry : 0;
    const stage = fullAdder([left, right, incoming], [true, true]);
    carry = stage.carry;
    sum += weight * stage.second.sum;
    return { left, right, incoming, carry, bit: stage.second.sum };
  });
  return { columns, sum, carry };
}

function renderRipple(app: HTMLElement) {
  const panel = app.querySelector<HTMLElement>('#ripple');
  if (!panel) return;
  panel.hidden = !carryWires.every(Boolean);
  if (panel.hidden) return;

  const { columns, sum, carry } = ripple(...operands);
  panel.innerHTML = `
    <h2>Four lamps</h2>
    <p>Chain four full adders from weight 1 to weight 8. Each carry becomes the next column’s carry in. The extra carry is worth 16.</p>
    ${operands.map((value, index) => `<label>${index === 0 ? 'A' : 'B'}
      <select data-operand="${index}">${Array.from({ length: 16 }, (_, n) =>
        `<option value="${n}" ${n === value ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`).join(' ')}
    <div class="guide">
      <table><caption>Live signals, starting at weight 1</caption>
      <thead><tr><th scope="col">Weight</th>${weights.map(weight => `<th scope="col">${weight}</th>`).join('')}</tr></thead>
      <tbody>${([['left', 'A'], ['right', 'B'], ['incoming', 'Carry in'], ['bit', 'Lamp'], ['carry', 'Carry out']] as const)
        .map(([key, label]) => `<tr><th scope="row">${label}</th>${columns.map(column => `<td>${column[key]}</td>`).join('')}</tr>`).join('')}</tbody></table>
    </div>
    <fieldset><legend>Connect carries between columns</legend>
      ${links.map((connected, i) => `<label><input type="checkbox" data-ripple-link="${i}" ${connected ? 'checked' : ''}> ${weights[i]} to ${weights[i + 1]} </label>`).join('')}
    </fieldset>
    <p>Four lamps show ${sum}. Extra carry: ${carry}. Total: ${sum + 16 * carry}.</p>
    <button class="quiet" id="check-ripple">Test all 256 pairs</button>
    <p role="status">${rippleFeedback}</p>`;

  panel.onchange = (event) => {
    const control = event.target;
    rippleFeedback = '';
    let key: string;
    if (control instanceof HTMLSelectElement && control.dataset.operand !== undefined) {
      key = `[data-operand="${control.dataset.operand}"]`;
      operands[Number(control.dataset.operand)] = Number(control.value);
    } else if (control instanceof HTMLInputElement && control.dataset.rippleLink !== undefined) {
      key = `[data-ripple-link="${control.dataset.rippleLink}"]`;
      links[Number(control.dataset.rippleLink)] = control.checked;
      try { saveWorkshop(); }
      catch { rippleFeedback = 'Your wiring could not be saved on this device.'; }
    } else return;
    renderRipple(app);
    renderRegister(app);
    renderCounter(app);
    renderProgramStore(app);
    renderDecoder(app);
    renderCpu(app);
    renderCountdown(app);
    renderDispatch(app);
    panel.querySelector<HTMLElement>(key)?.focus();
  };
  panel.querySelector<HTMLButtonElement>('#check-ripple')!.onclick = () => {
    rippleFeedback = 'All 256 pairs pass. Try 15 + 1 and 0 + 0 to compare the extra carry.';
    for (let pair = 0; pair < 256; pair++) {
      const a = pair >> 4;
      const b = pair & 15;
      const result = ripple(a, b);
      const actual = result.sum + 16 * result.carry;
      if (actual === a + b) continue;
      operands = [a, b];
      rippleFeedback = `${a} + ${b} shows ${actual}, expected ${a + b}. Follow the carry out of each column to the next carry in.`;
      break;
    }
    renderRipple(app);
    renderRegister(app);
    renderCounter(app);
    renderProgramStore(app);
    renderDecoder(app);
    renderCpu(app);
    renderCountdown(app);
    renderDispatch(app);
    panel.querySelector<HTMLButtonElement>('#check-ripple')?.focus();
  };
}

type ClockMode = 'load' | 'hold' | 'series';

function pulseRegister(previous: readonly Bit[], data: readonly Bit[], mode: ClockMode): Bit[] {
  return previous.map((bit, i) => {
    if (mode === 'hold') return bit;
    if (mode === 'series' && i > 0) return previous[i - 1];
    return data[i];
  });
}

let register: Bit[] = [0, 0, 0, 0];
let registerInput: Bit[] = [1, 0, 0, 0];
let clockMode: ClockMode = 'hold';
let clockMessage = '';

function renderRegister(app: HTMLElement) {
  const panel = app.querySelector<HTMLElement>('#register');
  if (!panel) return;
  panel.hidden = !carryWires.every(Boolean) || !links.every(Boolean);
  if (panel.hidden) return;

  const proposed = pulseRegister(register, registerInput, clockMode);
  panel.innerHTML = `
    <h2>Hold the count</h2>
    <p>Start with bit 1. Choose Load, pulse the clock, then flip the input. The stored bit only changes on a pulse or reset.</p>
    <label>Data path
      <select id="clock-mode">
        <option value="hold" ${clockMode === 'hold' ? 'selected' : ''}>Hold the stored bits</option>
        <option value="load" ${clockMode === 'load' ? 'selected' : ''}>Load the input bits</option>
        <option value="series" ${clockMode === 'series' ? 'selected' : ''}>Connect cells in series</option>
      </select>
    </label>
    <div class="guide">
      <table><caption>Register signals</caption>
        <thead><tr><th scope="col">Signal</th>${weights.map(weight => `<th scope="col">${weight}</th>`).join('')}</tr></thead>
        <tbody>
          <tr><th scope="row">Input switches</th>${registerInput.map((bit, i) =>
            `<td><input type="checkbox" aria-label="Input at weight ${weights[i]}" data-register-input="${i}" ${bit ? 'checked' : ''}>`).join('')}</tr>
          <tr><th scope="row">Stored now</th>${register.map(bit => `<td>${bit}</td>`).join('')}</tr>
          <tr><th scope="row">At next pulse</th>${proposed.map(bit => `<td>${bit}</td>`).join('')}</tr>
        </tbody>
      </table>
    </div>
    <button class="quiet" id="pulse-register">Pulse clock</button>
    <button class="quiet" id="reset-register">Reset stored bits</button>
    <p>Try Hold with the switches changing. For the series experiment, reset, turn on bit 1 and predict how many pulses it takes to reach bit 2.</p>
    <p role="status">${clockMessage}</p>`;

  panel.onchange = (event) => {
    const control = event.target;
    let selector: string;
    if (control instanceof HTMLSelectElement && control.id === 'clock-mode') {
      clockMode = control.value as ClockMode;
      selector = '#clock-mode';
    } else if (control instanceof HTMLInputElement && control.dataset.registerInput !== undefined) {
      registerInput[Number(control.dataset.registerInput)] = control.checked ? 1 : 0;
      selector = `[data-register-input="${control.dataset.registerInput}"]`;
    } else return;
    clockMessage = '';
    renderRegister(app);
    renderCounter(app);
    renderProgramStore(app);
    renderDecoder(app);
    renderCpu(app);
    renderCountdown(app);
    renderDispatch(app);
    panel.querySelector<HTMLElement>(selector)?.focus();
  };
  panel.querySelector<HTMLButtonElement>('#pulse-register')!.onclick = () => {
    register = pulseRegister(register, registerInput, clockMode);
    clockMessage = `Stored bits from weight 1 through 8: ${register.join(', ')}.`;
    renderRegister(app);
    renderCounter(app);
    renderProgramStore(app);
    renderDecoder(app);
    renderCpu(app);
    renderCountdown(app);
    renderDispatch(app);
    panel.querySelector<HTMLButtonElement>('#pulse-register')?.focus();
  };
  panel.querySelector<HTMLButtonElement>('#reset-register')!.onclick = () => {
    register = [0, 0, 0, 0];
    clockMessage = 'All stored bits reset to zero.';
    renderRegister(app);
    renderCounter(app);
    renderProgramStore(app);
    renderDecoder(app);
    renderCpu(app);
    renderCountdown(app);
    renderDispatch(app);
    panel.querySelector<HTMLButtonElement>('#reset-register')?.focus();
  };
}

type CounterMode = 'next' | 'jump' | 'hold';

function counterInput(row: number, mode: CounterMode, target: number, highWire: boolean): number {
  if (mode === 'hold') return row;
  if (mode === 'jump') return target;
  return ripple(row, 1, [true, true, true]).sum & (highWire ? 7 : 3);
}

let row = 0;
let targetRow = 0;
let counterMode: CounterMode = 'next';
let highWire = false;
let counterFeedback = '';

function renderCounter(app: HTMLElement) {
  const panel = app.querySelector<HTMLElement>('#counter');
  if (!panel) return;
  panel.hidden = !carryWires.every(Boolean) || !links.every(Boolean);
  if (panel.hidden) return;

  const pending = counterInput(row, counterMode, targetRow, highWire);
  panel.innerHTML = `
    <h2>Next row</h2>
    <p>The program counter stores the address of the next instruction. Step the counter through row 3 and trace why it returns to 0 before reaching row 4.</p>
    <label>Counter command
      <select id="counter-mode">
        <option value="next" ${counterMode === 'next' ? 'selected' : ''}>Next row</option>
        <option value="hold" ${counterMode === 'hold' ? 'selected' : ''}>Hold current row</option>
        <option value="jump" ${counterMode === 'jump' ? 'selected' : ''}>Jump to target</option>
      </select>
    </label>
    <label>Jump target
      <select id="counter-target">${Array.from({ length: 8 }, (_, n) =>
        `<option value="${n}" ${n === targetRow ? 'selected' : ''}>${n}</option>`).join('')}</select>
    </label>
    <p><label><input id="counter-wire" type="checkbox" ${highWire ? 'checked' : ''}> Connect the adder’s weight-4 bit to the Next path</label></p>
    <p>Current row: ${row}. Adder result for row + 1: ${ripple(row, 1).sum.toString(2).padStart(4, '0')}. Row after next pulse: ${pending}.</p>
    <button class="quiet" id="counter-step">Pulse counter</button>
    <button class="quiet" id="counter-reset">Reset to row 0</button>
    <button class="quiet" id="counter-check">Test counter</button>
    <p role="status">${counterFeedback}</p>`;

  function refresh(focus: string) {
    renderCounter(app);
    panel?.querySelector<HTMLElement>(focus)?.focus();
  }
  panel.onchange = (event) => {
    const control = event.target;
    if (control instanceof HTMLSelectElement && control.id === 'counter-mode') {
      counterMode = control.value as CounterMode;
    } else if (control instanceof HTMLSelectElement && control.id === 'counter-target') {
      targetRow = Number(control.value);
    } else if (control instanceof HTMLInputElement && control.id === 'counter-wire') {
      highWire = control.checked;
    } else return;
    counterFeedback = '';
    refresh(`#${control.id}`);
  };
  panel.querySelector<HTMLButtonElement>('#counter-step')!.onclick = () => {
    counterFeedback = `Clock pulse: row ${row} to row ${pending}.`;
    row = pending;
    refresh('#counter-step');
  };
  panel.querySelector<HTMLButtonElement>('#counter-reset')!.onclick = () => {
    row = 0;
    counterFeedback = 'Counter reset to row 0.';
    refresh('#counter-reset');
  };
  panel.querySelector<HTMLButtonElement>('#counter-check')!.onclick = () => {
    for (let from = 0; from < 8; from++) {
      const cases: [CounterMode, number, number][] = [
        ['next', 0, (from + 1) % 8],
        ['hold', 0, from],
        ...Array.from({ length: 8 }, (_, to): [CounterMode, number, number] => ['jump', to, to]),
      ];
      for (const [mode, to, expected] of cases) {
        const actual = counterInput(from, mode, to, highWire);
        if (actual === expected) continue;
        row = from;
        counterMode = mode;
        targetRow = to;
        counterFeedback = `From row ${from}, ${mode} selected row ${actual}, expected ${expected}. Compare the adder result with the bits wired to Next.`;
        refresh('#counter-check');
        return;
      }
    }
    counterFeedback = 'All eight increments, all holds and all jump targets pass. Row 7 wraps to row 0.';
    refresh('#counter-check');
  };
}

const rowMasks = [32, 16, 8, 4, 2, 1];
const rowStoreKey = 'four-lamps.program.v1';
let programRows = Array<number>(8).fill(48);
try {
  const saved: unknown = JSON.parse(localStorage.getItem(rowStoreKey) ?? 'null');
  if (Array.isArray(saved) && saved.length === 8 &&
      saved.every(word => Number.isInteger(word) && word >= 0 && word < 64)) {
    programRows = saved;
  }
} catch { /* Keep the default switch settings. */ }

function readColumn(contacts: readonly number[], address: number, swapped: boolean): number {
  let bank = [...contacts];
  for (const weight of swapped ? [4, 2, 1] : [1, 2, 4]) {
    const side = address & weight ? 1 : 0;
    bank = bank.filter((_, index) => index % 2 === side);
  }
  return bank[0];
}

function readWord(rows: readonly number[], address: number, swapped: boolean): number {
  return rowMasks.reduce((word, mask) => {
    const contacts = rows.map(value => value & mask ? 1 : 0);
    return word + mask * readColumn(contacts, address, swapped);
  }, 0);
}

let readAddress = 0;
let swapAddressWires = true;
let storeFeedback = '';

function renderProgramStore(app: HTMLElement) {
  const panel = app.querySelector<HTMLElement>('#program-store');
  if (!panel) return;
  panel.hidden = !carryWires.every(Boolean) || !links.every(Boolean);
  if (panel.hidden) return;

  const physicalRow = readColumn(programRows.map((_, index) => index), readAddress, swapAddressWires);
  const word = readWord(programRows, readAddress, swapAddressWires).toString(2).padStart(6, '0');
  const headers = ['Op 1', 'Op 0', 'Data 3', 'Data 2', 'Data 1', 'Data 0'];
  panel.innerHTML = `
    <h2>Read a row</h2>
    <p>A three-bit address guides six selectors through the same set of eight rows. Toggle a switch in an unselected row and predict when it will appear on the output.</p>
    <label>Manual address <select id="store-address">${programRows.map((_, index) =>
      `<option value="${index}" ${index === readAddress ? 'selected' : ''}>${index.toString(2).padStart(3, '0')} (row ${index})</option>`).join('')}</select></label>
    <p><label><input type="checkbox" id="store-swap" ${swapAddressWires ? 'checked' : ''}> Swap address wires for weights 1 and 4</label></p>
    <div class="guide">
      <table class="program-switches"><caption>Program switches</caption>
        <thead><tr><th scope="col">Row</th>${headers.map(label => `<th scope="col">${label}</th>`).join('')}</tr></thead>
        <tbody>${programRows.map((value, index) => `<tr><th scope="row">${index}${index === physicalRow ? ' (read)' : ''}</th>
          ${rowMasks.map((mask, column) => `<td><label><input type="checkbox" data-store-row="${index}" data-store-column="${column}" aria-label="Row ${index}, ${headers[column]}" ${value & mask ? 'checked' : ''}></label></td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
    <p>Address ${readAddress} reads row ${physicalRow}. Output: <code>${word.slice(0, 2)} ${word.slice(2)}</code>.</p>
    <button class="quiet" id="store-check">Test row reader</button>
    <p role="status">${storeFeedback}</p>`;

  function refresh(selector: string) {
    renderProgramStore(app);
    renderDecoder(app);
    renderCpu(app);
    renderCountdown(app);
    renderDispatch(app);
    panel?.querySelector<HTMLElement>(selector)?.focus();
  }

  panel.onchange = (event) => {
    const control = event.target;
    storeFeedback = '';
    if (control instanceof HTMLSelectElement && control.id === 'store-address') {
      readAddress = Number(control.value);
      refresh('#store-address');
    } else if (control instanceof HTMLInputElement && control.id === 'store-swap') {
      swapAddressWires = control.checked;
      refresh('#store-swap');
    } else if (control instanceof HTMLInputElement && control.dataset.storeRow !== undefined) {
      const index = Number(control.dataset.storeRow);
      const column = Number(control.dataset.storeColumn);
      programRows[index] ^= rowMasks[column];
      restartCpu();
      try { saveWorkshop(); }
      catch { storeFeedback = 'The switches could not be saved on this device.'; }
      refresh(`[data-store-row="${index}"][data-store-column="${column}"]`);
    }
  };

  panel.querySelector<HTMLButtonElement>('#store-check')!.onclick = () => {
    for (let address = 0; address < 8; address++) {
      for (let pattern = 0; pattern < 256; pattern++) {
        const contacts = programRows.map((_, index) => (pattern >> index) & 1);
        if (readColumn(contacts, address, swapAddressWires) === contacts[address]) continue;
        readAddress = address;
        storeFeedback = `Address ${address} reads the wrong row. Check the wires for weights 1 and 4.`;
        refresh('#store-check');
        return;
      }
    }
    const labels = [1, 2, 4, 8, 16, 32, 15, 48];
    const correct = labels.every((value, index) => readWord(labels, index, swapAddressWires) === value);
    storeFeedback = correct
      ? 'All 2,048 single-column checks passed. The six-column check also passed.'
      : 'The six-column check failed. Compare the operation and data bit positions.';
    refresh('#store-check');
  };
}

function decodeControl(word: number, accumulator: number, detectorMask = 15) {
  const high = Boolean(word & 32);
  const low = Boolean(word & 16);
  const load = !high && !low;
  const add = !high && low;
  const jnz = high && !low;
  const halt = high && low;
  const nonzero = Boolean(accumulator & detectorMask);
  return { load, add, jnz, halt, nonzero, jump: jnz && nonzero, target: word & 7 };
}

let decoderValue = 8;
let detectorMask = 1;
let decoderFeedback = '';

function renderDecoder(app: HTMLElement) {
  const panel = app.querySelector<HTMLElement>('#decoder');
  if (!panel) return;
  panel.hidden = !carryWires.every(Boolean) || !links.every(Boolean);
  if (panel.hidden) return;

  const word = readWord(programRows, readAddress, swapAddressWires);
  const flags = decodeControl(word, decoderValue, detectorMask);
  const operations = [['LOAD', flags.load], ['ADD', flags.add], ['JNZ', flags.jnz], ['HALT', flags.halt]] as const;

  panel.innerHTML = `
    <h2>Choose an action</h2>
    <p>The two operation bits from the row reader select one action. JNZ takes its jump only when at least one accumulator lamp is on.</p>
    <p>Word from the row reader: <code>${word.toString(2).padStart(6, '0')}</code>.</p>
    <label>Practice accumulator
      <select id="decoder-value">${Array.from({ length: 16 }, (_, value) =>
        `<option value="${value}" ${value === decoderValue ? 'selected' : ''}>${value.toString(2).padStart(4, '0')} (${value})</option>`).join('')}</select>
    </label>
    <fieldset><legend>Lamp inputs wired to the nonzero detector</legend>
      ${weights.map(weight => `<label><input type="checkbox" data-detector-weight="${weight}" ${detectorMask & weight ? 'checked' : ''}> Weight ${weight} </label>`).join('')}
    </fieldset>
    <p>${operations.map(([name, active]) => `${name} ${Number(active)}`).join(' · ')}.</p>
    <p>Nonzero: ${Number(flags.nonzero)}. ${flags.jnz ? flags.jump ? `Jump to row ${flags.target}.` : 'Continue to the next row.' : 'Jump signal is off.'}</p>
    <button class="quiet" id="decoder-check">Test action signals</button>
    <p role="status">${decoderFeedback}</p>`;

  function refresh(selector: string) {
    renderDecoder(app);
    panel?.querySelector<HTMLElement>(selector)?.focus();
  }

  panel.onchange = (event) => {
    const control = event.target;
    decoderFeedback = '';
    if (control instanceof HTMLSelectElement && control.id === 'decoder-value') {
      decoderValue = Number(control.value);
      refresh('#decoder-value');
    } else if (control instanceof HTMLInputElement && control.dataset.detectorWeight !== undefined) {
      const weight = Number(control.dataset.detectorWeight);
      detectorMask ^= weight;
      refresh(`[data-detector-weight="${weight}"]`);
    }
  };

  panel.querySelector<HTMLButtonElement>('#decoder-check')!.onclick = () => {
    for (let word = 0; word < 64; word++) {
      const operation = Math.floor(word / 16);
      for (let value = 0; value < 16; value++) {
        const result = decodeControl(word, value, detectorMask);
        const signals = [result.load, result.add, result.jnz, result.halt];
        if (signals.every((signal, index) => signal === (operation === index)) &&
            result.nonzero === (value > 0) && result.jump === (operation === 2 && value > 0) &&
            result.target === word % 8) continue;
        decoderValue = value;
        decoderFeedback = `Test failed for word ${word.toString(2).padStart(6, '0')} with accumulator ${value.toString(2).padStart(4, '0')}. Check which lamps reach the nonzero detector.`;
        refresh('#decoder-check');
        return;
      }
    }
    decoderFeedback = 'All 1,024 word and accumulator combinations pass.';
    refresh('#decoder-check');
  };
}

type CpuState = { pc: number; accumulator: number; halted: boolean };
type CpuWiring = { accumulator: boolean; jump: boolean; halt: boolean };

const readyCpuWiring: CpuWiring = { accumulator: true, jump: true, halt: true };

function nextCpuState(state: CpuState, word: number, wires: CpuWiring, stuckHigh = false): CpuState {
  if (state.halted) return state;
  const { pc, accumulator } = state;
  const flags = decodeControl(word, accumulator);
  const operand = word & 15;
  if (flags.halt && wires.halt) return { ...state, halted: true };
  const nextPc = (flags.jump || (stuckHigh && flags.jnz)) && wires.jump
    ? counterInput(pc, 'jump', flags.target, true)
    : counterInput(pc, 'next', 0, true);
  let data = accumulator;
  if (wires.accumulator && flags.load) data = operand;
  if (wires.accumulator && flags.add) data = ripple(accumulator, operand, [true, true, true]).sum;
  const currentBits = weights.map((weight): Bit => accumulator & weight ? 1 : 0);
  const inputBits = weights.map((weight): Bit => data & weight ? 1 : 0);
  const stored = pulseRegister(currentBits, inputBits, 'load')
    .reduce<number>((value, bit, i) => value + bit * weights[i], 0);
  return { pc: nextPc, accumulator: stored, halted: false };
}

function resetCpu(): CpuState {
  return { pc: 0, accumulator: 0, halted: false };
}

let cpuState = resetCpu();
const cpuWires = { ...readyCpuWiring, jump: false };
let cpuTrace: string[] = [];
let previousTrace: string[] = [];
let cpuFeedback = '';
let cpuTimer: number | undefined;
let runPulses = 0;

function stopCpuRun() {
  if (cpuTimer !== undefined) window.clearInterval(cpuTimer);
  cpuTimer = undefined;
}

function restartCpu() {
  stopCpuRun();
  if (cpuTrace.length) previousTrace = cpuTrace;
  cpuTrace = [];
  cpuState = resetCpu();
  cpuFeedback = 'Reset to row 0 with the accumulator cleared.';
}

function clockCpu(rows: readonly number[], state: CpuState, wires: CpuWiring, stuckHigh = false) {
  return nextCpuState(state, readWord(rows, state.pc, false), wires, stuckHigh);
}

function cpuSummary() {
  const active = readWord(programRows, cpuState.pc, false);
  const instruction = ['LOAD', 'ADD', 'JNZ', 'HALT'][active >> 4];
  const next = cpuState.halted ? 'Halted' : `Next: ${instruction} ${active & 15}`;
  return `Row ${cpuState.pc} · Accumulator ${cpuState.accumulator.toString(2).padStart(4, '0')} · ${next}.`;
}

function renderCpu(app: HTMLElement) {
  const panel = app.querySelector<HTMLElement>('#cpu');
  if (!panel) return;
  panel.hidden = !carryWires.every(Boolean) || !links.every(Boolean);
  if (panel.hidden) {
    stopCpuRun();
    return;
  }
  const running = cpuTimer !== undefined;
  const wires = [['accumulator', 'Write accumulator'], ['jump', 'Route a taken jump to the counter'], ['halt', 'Latch halt']] as const;

  panel.innerHTML = `
    <h2>Close the loop</h2>
    <p>The counter now addresses the program switches above. Connect the control signals and step the computer. Editing a program switch or a CPU wire resets the CPU and keeps the previous trace.</p>
    <fieldset><legend>CPU connections</legend>${wires.map(([key, label]) =>
      `<label><input type="checkbox" data-cpu-wire="${key}" ${cpuWires[key] ? 'checked' : ''}> ${label} </label>`).join('')}</fieldset>
    <p id="cpu-current">${cpuSummary()}</p>
    <button class="quiet" id="cpu-step" ${cpuState.halted || running ? 'disabled' : ''}>Step</button>
    <button class="quiet" id="cpu-run" ${cpuState.halted || running ? 'disabled' : ''}>Run up to 64 pulses</button>
    <button class="quiet" id="cpu-pause" ${running ? '' : 'disabled'}>Pause</button>
    <button class="quiet" id="cpu-reset">Reset CPU</button>
    <button class="quiet" id="cpu-check" ${running ? 'disabled' : ''}>Test wiring</button>
    <p role="status">${cpuFeedback}</p>
    ${cpuTrace.length ? `<details open><summary>Trace</summary><ol>${cpuTrace.map(line => `<li>${line}</li>`).join('')}</ol></details>` : ''}
    ${previousTrace.length ? `<details><summary>Previous trace</summary><ol>${previousTrace.map(line => `<li>${line}</li>`).join('')}</ol></details>` : ''}`;

  function refresh(selector: string) {
    renderCpu(app);
    const control = panel?.querySelector<HTMLElement>(selector);
    if (control?.matches(':disabled')) panel?.querySelector<HTMLElement>('#cpu-reset')?.focus();
    else control?.focus();
  }

  function commitPulse() {
    const before = cpuState;
    const word = readWord(programRows, before.pc, false);
    cpuState = nextCpuState(before, word, cpuWires);
    const action = ['LOAD', 'ADD', 'JNZ', 'HALT'][word >> 4];
    cpuTrace.push(`Row ${before.pc}: ${action} ${word & 15}. Accumulator ${before.accumulator} → ${cpuState.accumulator}. Next row ${cpuState.pc}.`);
    if (cpuTrace.length > 64) cpuTrace.shift();
  }

  panel.onchange = (event) => {
    const control = event.target;
    if (!(control instanceof HTMLInputElement)) return;
    const key = control.dataset.cpuWire as keyof CpuWiring;
    if (!wires.some(([name]) => name === key)) return;
    cpuWires[key] = control.checked;
    restartCpu();
    refresh(`[data-cpu-wire="${key}"]`);
  };
  panel.querySelector<HTMLButtonElement>('#cpu-step')!.onclick = () => {
    commitPulse();
    cpuFeedback = cpuState.halted ? 'CPU halted.' : 'One pulse committed.';
    refresh('#cpu-step');
  };
  panel.querySelector<HTMLButtonElement>('#cpu-run')!.onclick = () => {
    runPulses = 0;
    cpuFeedback = 'Running. Pause to inspect the current state.';
    cpuTimer = window.setInterval(() => {
      commitPulse();
      runPulses++;
      if (!cpuState.halted && runPulses < 64) {
        const current = app.querySelector<HTMLElement>('#cpu-current');
        if (current) current.textContent = cpuSummary();
        return;
      }
      stopCpuRun();
      cpuFeedback = cpuState.halted ? 'CPU halted.' : 'Paused after 64 pulses.';
      if (document.activeElement?.id === 'cpu-pause') refresh(cpuState.halted ? '#cpu-reset' : '#cpu-run');
      else renderCpu(app);
    }, 160);
    refresh('#cpu-pause');
  };
  panel.querySelector<HTMLButtonElement>('#cpu-pause')!.onclick = () => {
    stopCpuRun();
    cpuFeedback = `Paused after ${runPulses} pulses. Step or Run to continue.`;
    refresh('#cpu-run');
  };
  panel.querySelector<HTMLButtonElement>('#cpu-reset')!.onclick = () => {
    restartCpu();
    refresh('#cpu-reset');
  };
  panel.querySelector<HTMLButtonElement>('#cpu-check')!.onclick = () => {
    const fixture = [1, 35, 48, 31, 32, 48, 48, 48];
    const expected: CpuState[] = [
      { pc: 1, accumulator: 1, halted: false },
      { pc: 3, accumulator: 1, halted: false },
      { pc: 4, accumulator: 0, halted: false },
      { pc: 5, accumulator: 0, halted: false },
      { pc: 5, accumulator: 0, halted: true },
    ];
    let state = resetCpu();
    cpuFeedback = 'LOAD, ADD, taken JNZ, skipped JNZ, and HALT passed on the test program.';
    for (const [index, want] of expected.entries()) {
      state = clockCpu(fixture, state, cpuWires);
      if (state.pc === want.pc && state.accumulator === want.accumulator && state.halted === want.halted) continue;
      cpuFeedback = `Pulse ${index + 1}: expected row ${want.pc}, accumulator ${want.accumulator}, and ${want.halted ? 'halted' : 'running'}. Got row ${state.pc}, accumulator ${state.accumulator}, and ${state.halted ? 'halted' : 'running'}.`;
      break;
    }
    refresh('#cpu-check');
  };
}

const countdownExpected: readonly CpuState[] = [
  { pc: 1, accumulator: 3, halted: false },
  { pc: 2, accumulator: 2, halted: false },
  { pc: 1, accumulator: 2, halted: false },
  { pc: 2, accumulator: 1, halted: false },
  { pc: 1, accumulator: 1, halted: false },
  { pc: 2, accumulator: 0, halted: false },
  { pc: 3, accumulator: 0, halted: false },
  { pc: 3, accumulator: 0, halted: true },
];

function sameCpuState(actual: CpuState, expected: CpuState): boolean {
  return actual.pc === expected.pc && actual.accumulator === expected.accumulator &&
    actual.halted === expected.halted;
}

let savedCountdown: number[] | undefined;
let savedDispatchRows: number[][] = [];

function saveMissionProgress(message: string): string {
  try { saveWorkshop(); }
  catch { return message + ' Browser storage is unavailable. Download a workshop backup to keep this progress.'; }
  return message;
}

let capturedCountdown: number[] | undefined;
let countdownTrace: CpuState[] = [];
let faultTrace: CpuState[] = [];
let faultRepaired = false;
let countdownFeedback = '';

function stepCountdown(rows: readonly number[], trace: CpuState[], stuckHigh: boolean) {
  const before = trace.at(-1) ?? resetCpu();
  if (!before.halted && trace.length < 8) {
    trace.push(clockCpu(rows, before, readyCpuWiring, stuckHigh));
  }
}

function renderCountdown(app: HTMLElement) {
  const panel = app.querySelector<HTMLElement>('#countdown');
  if (!panel) return;
  panel.hidden = !carryWires.every(Boolean) || !links.every(Boolean);
  if (panel.hidden) return;

  panel.innerHTML = `
    <h2>Last three crossings</h2>
    <p>At the program switches, set row 0 to LOAD 3, row 1 to ADD 15, row 2 to JNZ 1, and row 3 to HALT. Adding 15 wraps modulo 16, so it subtracts one from a positive count.</p>
    <p>Step a copy of the current switches from reset. Match the eight-pulse countdown to unlock a diagnostic copy. Later switch edits will not change the captured copy.</p>
    <button class="quiet" id="countdown-start">Capture switch rows for practice</button>
    <button class="quiet" id="countdown-step" ${!capturedCountdown || countdownTrace.length === 8 || countdownTrace.at(-1)?.halted ? 'disabled' : ''}>Pulse intact board</button>
    ${capturedCountdown && countdownTrace.length === 8 &&
      countdownTrace.every((state, i) => sameCpuState(state, countdownExpected[i])) ? `
      <h3>Diagnostic copy</h3>
      <p>The jump condition is stuck high. Compare the next address and the lamps after each edge. When they disagree with the intact board, restore the detector and step the copy again.</p>
      <label><input id="countdown-repair" type="checkbox" ${faultRepaired ? 'checked' : ''} ${!faultRepaired && !faultTrace.some((state, i) => !sameCpuState(state, countdownTrace[i])) ? 'disabled' : ''}> Restore the tested nonzero detector and reset the copy</label>
      <button class="quiet" id="countdown-fault-step" ${faultTrace.length === 8 || faultTrace.at(-1)?.halted ? 'disabled' : ''}>Pulse diagnostic copy</button>
      ` : ''}
    <p role="status">${countdownFeedback}</p>
    ${countdownTrace.length ? `<div class="guide"><table>
      <caption>State after each pulse</caption>
      <thead><tr><th scope="col">Pulse</th><th scope="col">Intact board</th><th scope="col">Diagnostic copy</th></tr></thead>
      <tbody>${countdownTrace.map((state, i) => {
        const copy = faultTrace[i];
        const stateText = (value: CpuState) => `row ${value.pc}, lamps ${value.accumulator}${value.halted ? ', halted' : ''}`;
        return `<tr><th scope="row">${i + 1}</th><td>${stateText(state)}</td><td>${copy ? stateText(copy) : '—'}</td></tr>`;
      }).join('')}</tbody>
    </table></div>` : ''}`;

  function refresh(selector: string) {
    renderCountdown(app);
    renderDispatch(app);
    const control = panel?.querySelector<HTMLElement>(selector);
    if (control?.matches(':disabled')) panel?.querySelector<HTMLElement>('#countdown-start')?.focus();
    else control?.focus();
  }

  panel.querySelector<HTMLButtonElement>('#countdown-start')!.onclick = () => {
    if (!Object.values(cpuWires).every(Boolean)) {
      countdownFeedback = 'Connect all three CPU wires in Close the loop first.';
      refresh('#countdown-start');
      return;
    }
    capturedCountdown = [...programRows];
    countdownTrace = [];
    faultTrace = [];
    faultRepaired = false;
    countdownFeedback = 'Switch rows captured. Pulse the intact board to begin.';
    refresh('#countdown-step');
  };
  panel.querySelector<HTMLButtonElement>('#countdown-step')!.onclick = () => {
    if (!capturedCountdown) return;
    stepCountdown(capturedCountdown, countdownTrace, false);
    const index = countdownTrace.length - 1;
    const expected = countdownExpected[index];
    countdownFeedback = sameCpuState(countdownTrace[index], expected)
      ? index === 7 ? 'Countdown matched. Pulse the diagnostic copy.' : `Pulse ${index + 1} matches.`
      : `Pulse ${index + 1} should reach row ${expected.pc} with lamps showing ${expected.accumulator}. Check the switches and capture again.`;
    refresh(index === 7 ? '#countdown-fault-step' : '#countdown-step');
  };
  const repair = panel.querySelector<HTMLInputElement>('#countdown-repair');
  if (repair) repair.onchange = () => {
    faultRepaired = repair.checked;
    faultTrace = [];
    countdownFeedback = 'Diagnostic copy reset. Pulse it again to verify the repair.';
    refresh('#countdown-fault-step');
  };
  const stepCopy = panel.querySelector<HTMLButtonElement>('#countdown-fault-step');
  if (stepCopy) stepCopy.onclick = () => {
    if (!capturedCountdown) return;
    stepCountdown(capturedCountdown, faultTrace, !faultRepaired);
    const firstDifference = faultTrace.findIndex((state, i) => !sameCpuState(state, countdownTrace[i]));
    countdownFeedback = firstDifference >= 0
      ? `First divergence at pulse ${firstDifference + 1}. Compare the next row while the lamps still show zero.`
      : faultTrace.length === 8 ? 'Repair verified. Both boards count down and halt on the same pulse.' : 'The traces match so far.';
    if (faultRepaired && firstDifference < 0 && faultTrace.length === 8) {
      savedCountdown = [...capturedCountdown];
      countdownFeedback = saveMissionProgress(countdownFeedback);
    }
    refresh(firstDifference >= 0 ? '#countdown-repair' : '#countdown-fault-step');
  };
}

const dispatchJobs = [
  { title: 'Add 3 and 5', brief: 'Load 3, add 5, then halt. The lamps must show 3 and then 8.', events: ['LOAD 3 → 3', 'ADD 5 → 8', 'HALT → 8'] },
  { title: 'Recount the manifest', brief: 'Load 4, add 3 twice, then halt. The lamps must show 4, 7, then 10.', events: ['LOAD 4 → 4', 'ADD 3 → 7', 'ADD 3 → 10', 'HALT → 10'] },
] as const;

function runDispatch(rows: readonly number[], wires: CpuWiring) {
  let state = resetCpu();
  const events: string[] = [];
  let pulses = 0;
  while (!state.halted && pulses < 64) {
    const word = readWord(rows, state.pc, false);
    const op = word >> 4;
    const operand = word & 15;
    state = nextCpuState(state, word, wires);
    pulses++;
    if (op === 0) events.push(`LOAD ${operand} → ${state.accumulator}`);
    if (op === 1) events.push(`ADD ${operand} → ${state.accumulator}`);
    if (state.halted) events.push(`HALT → ${state.accumulator}`);
  }
  return { events, pulses, halted: state.halted };
}

function passesDispatch(run: ReturnType<typeof runDispatch>, expected: readonly string[]) {
  return run.halted && run.events.length === expected.length &&
    expected.every((event, index) => event === run.events[index]);
}

let frozenDispatchWires: Readonly<CpuWiring> | undefined;
let completedDispatch: ReturnType<typeof runDispatch>[] = [];
let dispatchAttempt: ReturnType<typeof runDispatch> | undefined;
let dispatchFeedback = '';

function renderDispatch(app: HTMLElement) {
  const panel = app.querySelector<HTMLElement>('#dispatch');
  if (!panel) {
    updateLessonLinks(app);
    return;
  }
  const countdownPassed = faultRepaired && faultTrace.length === 8 &&
    faultTrace.every((state, index) => sameCpuState(state, countdownExpected[index]));
  panel.hidden = !carryWires.every(Boolean) || !links.every(Boolean) || (!countdownPassed && !frozenDispatchWires);
  updateLessonLinks(app);
  if (panel.hidden) return;
  const job = dispatchJobs[completedDispatch.length];
  const eventList = (events: readonly string[]) => `<ol>${events.map(event => `<li>${event}</li>`).join('')}</ol>`;

  panel.innerHTML = `
    <h2>A different manifest</h2>
    <p>Use the same CPU for both jobs. Change the program in the switch board above. Each check starts at row 0 with the accumulator cleared and runs for at most 64 pulses.</p>
    ${job ? `
      <h3>${job.title}</h3><p>${job.brief} Jumps are allowed between the requested events.</p>
      <button class="quiet" id="dispatch-check">${frozenDispatchWires ? 'Run this program' : 'Lock tested wiring and run'}</button>
    ` : '<p>Both jobs completed on the same hardware.</p><button class="quiet" id="dispatch-reset">Try both jobs again</button>'}
    <p role="status">${dispatchFeedback}</p>
    ${dispatchAttempt ? `<h3>Latest attempt</h3>
      <p>${dispatchAttempt.halted ? 'Halted' : 'Pulse limit reached'} after ${dispatchAttempt.pulses} pulses.</p>
      ${eventList(dispatchAttempt.events)}` : ''}
    ${completedDispatch.map((result, index) => `<details><summary>${dispatchJobs[index].title} passed</summary>
      ${eventList(result.events)}</details>`).join('')}`;

  const check = panel.querySelector<HTMLButtonElement>('#dispatch-check');
  if (check && job) check.onclick = () => {
    if (!frozenDispatchWires && !Object.values(cpuWires).every(Boolean)) {
      dispatchFeedback = 'Connect all three CPU wires in Close the loop before locking the board.';
    } else {
      frozenDispatchWires ??= Object.freeze({ ...cpuWires });
      dispatchAttempt = runDispatch(programRows, frozenDispatchWires);
      if (passesDispatch(dispatchAttempt, job.events)) {
        completedDispatch.push(dispatchAttempt);
        savedDispatchRows.push([...programRows]);
        dispatchAttempt = undefined;
        dispatchFeedback = completedDispatch.length === 2
          ? 'Both jobs passed.' : 'First job passed. Edit the switches for the next dispatch.';
        dispatchFeedback = saveMissionProgress(dispatchFeedback);
      } else if (!dispatchAttempt.halted) {
        dispatchFeedback = 'The program did not halt within 64 pulses.';
      } else {
        const mismatch = job.events.findIndex((event, index) => event !== dispatchAttempt?.events[index]);
        dispatchFeedback = mismatch >= 0
          ? `At event ${mismatch + 1}, expected ${job.events[mismatch]}.`
          : 'The program performed extra events.';
      }
    }
    renderDispatch(app);
    panel.querySelector<HTMLButtonElement>('#dispatch-check, #dispatch-reset')?.focus();
  };
  const reset = panel.querySelector<HTMLButtonElement>('#dispatch-reset');
  if (reset) reset.onclick = () => {
    completedDispatch = [];
    savedDispatchRows = [];
    dispatchAttempt = undefined;
    dispatchFeedback = saveMissionProgress('Ready to try both jobs again.');
    renderDispatch(app);
    panel.querySelector<HTMLButtonElement>('#dispatch-check')?.focus();
  };
}

type WorkshopSave = {
  format: 'four-lamps-workshop';
  version: 1;
  progress: Progress;
  carryWires: boolean[];
  links: boolean[];
  programRows: number[];
  countdown?: number[];
  dispatch?: number[][];
  contacts?: Partial<Record<ContactJob, ContactWiring>>;
  halfAdder?: HalfAdderPart;
  lamp?: { input: Bit; connected: boolean; unlocked: boolean; junction: boolean; roof: boolean };
};

const workshopKey = 'four-lamps.workshop.v1';
let loadedWorkshop: string | null = null;
let saveConflict = false;

function parseWorkshop(raw: string): WorkshopSave | undefined {
  if (raw.length > 16_384) return;
  try {
    const data = JSON.parse(raw);
    if (data?.format !== 'four-lamps-workshop' || data.version !== 1) return;
    const board = data.progress;
    const isPart = (value: unknown): value is Part =>
      typeof value === 'string' && Object.hasOwn(partInfo, value);
    if (board?.version !== 1 || typeof board.solved !== 'boolean' || !isPart(board.selected) ||
        !board.wires || typeof board.wires !== 'object' || Array.isArray(board.wires)) return;
    const wires: Progress['wires'] = {};
    for (const [port, part] of Object.entries(board.wires)) {
      if (!['a', 'b', 'sum', 'carry'].includes(port) || !isPart(part)) return;
      wires[port as Port] = part;
    }

    const flags = (value: unknown, length: number): value is boolean[] =>
      Array.isArray(value) && value.length === length && value.every(bit => typeof bit === 'boolean');
    if (!flags(data.carryWires, 2) || !flags(data.links, 3) ||
        !Array.isArray(data.programRows) || data.programRows.length !== 8 ||
        !data.programRows.every((word: unknown) =>
          typeof word === 'number' && Number.isInteger(word) && word >= 0 && word < 64)) return;

    const validRows = (rows: unknown): rows is number[] =>
      Array.isArray(rows) && rows.length === 8 &&
      rows.every(word => Number.isInteger(word) && word >= 0 && word < 64);

    let countdown: number[] | undefined;
    if (data.countdown !== undefined) {
      if (!validRows(data.countdown)) return;
      const trace: CpuState[] = [];
      for (let edge = 0; edge < 8; edge++) stepCountdown(data.countdown, trace, false);
      if (trace.length !== 8 || !trace.every((state, i) => sameCpuState(state, countdownExpected[i]))) return;
      countdown = data.countdown;
    }
    const dispatch = data.dispatch === undefined ? [] : data.dispatch;
    if (!Array.isArray(dispatch) || dispatch.length > dispatchJobs.length ||
        (dispatch.length > 0 && !countdown) || !dispatch.every(validRows)) return;

    return {
      countdown, dispatch, contacts: parseCertifiedContacts(data.contacts),
      lamp: parseLampPractice(data.lamp),
      halfAdder: board.solved && (data.halfAdder === undefined ||
        (data.halfAdder?.sum === 'xor' && data.halfAdder?.carry === 'and')) ? referenceHalfAdder : undefined,
      format: 'four-lamps-workshop', version: 1,
      progress: { version: 1, solved: board.solved, selected: board.selected, wires },
      carryWires: data.carryWires, links: data.links, programRows: data.programRows,
    };
  } catch {
    return;
  }
}

function workshopSnapshot(): WorkshopSave {
  return { format: 'four-lamps-workshop', version: 1, progress, carryWires, links, programRows, countdown: savedCountdown, dispatch: savedDispatchRows, contacts: certifiedContacts, halfAdder: certifiedHalfAdder,
    lamp: { input: lightSwitch, connected: lampConnected, unlocked: lightPracticeUnlocked,
      junction: relayLeadConnected, roof: roofLeadConnected } };
}

function showSaveConflict() {
  saveConflict = true;
  const warning = document.querySelector<HTMLElement>('#save-conflict');
  if (warning) warning.hidden = false;
}

function saveWorkshop() {
  if (localStorage.getItem(workshopKey) !== loadedWorkshop) {
    showSaveConflict();
    throw new Error('Another browser tab changed the saved workshop.');
  }
  const updated = JSON.stringify(workshopSnapshot());
  localStorage.setItem(workshopKey, updated);
  loadedWorkshop = updated;
  saveConflict = false;
  const warning = document.querySelector<HTMLElement>('#save-conflict');
  if (warning) warning.hidden = true;
}

function restoreWorkshop() {
  try {
    const raw = localStorage.getItem(workshopKey);
    loadedWorkshop = raw;
    if (!raw) return;
    const record = parseWorkshop(raw);
    if (!record) {
      backupStatus = 'The workshop save could not be read. Older local progress was loaded where available.';
      return;
    }
    ({ progress, carryWires, links, programRows, halfAdder: certifiedHalfAdder } = record);
    progress.solved = Boolean(certifiedHalfAdder);
    if (record.lamp) {
      ({ input: lightSwitch, connected: lampConnected, unlocked: lightPracticeUnlocked,
        junction: relayLeadConnected, roof: roofLeadConnected } = record.lamp);
    }
    for (const job of ['empty', 'either'] as const) {
      const wiring = record.contacts?.[job];
      if (wiring) certifiedContacts[job] = wiring;
    }
    if (record.countdown) {
      savedCountdown = capturedCountdown = record.countdown;
      for (let edge = 0; edge < 8; edge++) stepCountdown(record.countdown, countdownTrace, false);
      faultTrace = [...countdownTrace];
      faultRepaired = true;
      countdownFeedback = 'Verified countdown and repair restored.';
    }
    // Replay saved submissions with the verified arithmetic and control paths.
    if (record.dispatch?.length) {
      for (const [index, rows] of record.dispatch.entries()) {
        const run = runDispatch(rows, readyCpuWiring);
        if (!passesDispatch(run, dispatchJobs[index].events)) break;
        savedDispatchRows.push(rows);
        completedDispatch.push(run);
      }
      if (completedDispatch.length) frozenDispatchWires = Object.freeze({ ...readyCpuWiring });
    }
  } catch { /* The game can still run without browser storage. */ }
}

let backupStatus = '';

function bindBackupControls(app: HTMLElement) {
  const status = app.querySelector<HTMLElement>('#backup-status')!;
  status.textContent = backupStatus;
  app.querySelector<HTMLButtonElement>('#backup-export')!.onclick = () => {
    const blob = new Blob([JSON.stringify(workshopSnapshot(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const download = document.createElement('a');
    download.href = url;
    download.download = 'four-lamps-workshop.json';
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const input = app.querySelector<HTMLInputElement>('#backup-import')!;
  input.onchange = async () => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    function report(message: string) {
      backupStatus = message;
      const currentStatus = document.querySelector<HTMLElement>('#backup-status');
      if (currentStatus) currentStatus.textContent = message;
    }
    let imported: WorkshopSave | undefined;
    try {
      if (file.size <= 16_384) imported = parseWorkshop(await file.text());
    } catch { /* Report the file as unreadable below. */ }
    if (!imported) {
      report('Could not restore this file. Choose a valid Four Lamps workshop backup.');
      return;
    }
    if (!confirm('Replace the saved boards and program switches with this backup?')) return;
    try {
      localStorage.setItem(workshopKey, JSON.stringify(imported));
    } catch {
      report('The backup could not be written. Your current workshop was kept.');
      return;
    }
    location.reload();
  };
}

let lightSwitch: Bit = 0;
let lampConnected = false;
const lampWireHistory: boolean[] = [];
let lightFeedback = '';
let lightPracticeUnlocked = false;
let relayLeadConnected = false;
let roofLeadConnected = true;

function parseLampPractice(value: unknown): WorkshopSave['lamp'] {
  if (!value || typeof value !== 'object') return;
  const { input, connected, unlocked, junction, roof } = value as Record<string, unknown>;
  if ((input === 0 || input === 1) && typeof connected === 'boolean' &&
      typeof unlocked === 'boolean' && typeof junction === 'boolean' && typeof roof === 'boolean') {
    return { input, connected, unlocked, junction, roof };
  }
}

function renderOneLight(app: HTMLElement) {
  const panel = app.querySelector<HTMLElement>('#one-light');
  if (!panel) return;
  const signal = lampConnected ? lightSwitch : undefined;
  panel.innerHTML = `
    <h2>One light</h2>
    <p>Connect the shed switch to the roof lamp. Flip the switch and compare an off lamp with a missing signal.</p>
    <fieldset><legend>Switch and wire</legend>
      <label><input id="light-switch" type="checkbox" ${lightSwitch ? 'checked' : ''}> Shed switch</label>
      <label><input id="light-wire" type="checkbox" ${lampConnected ? 'checked' : ''}> Connect switch output to lamp input</label>
    </fieldset>
    <p>Switch output: ${lightSwitch}. Lamp input: ${signal ?? 'missing'}. Lamp: ${signal === 1 ? 'on' : 'off'}.</p>
    <button class="quiet" id="light-undo" ${lampWireHistory.length ? '' : 'disabled'}>Undo wiring</button>
    <button class="quiet" id="light-check">Test both switch positions</button>
    <p role="status">${lightFeedback}</p>
    ${lightPracticeUnlocked ? `
      <h3>Find the loose lead</h3>
      <p>The roof lamp has moved. Follow the signal from the shed through the junction and repair the missing connection.</p>
      <fieldset><legend>Rearranged board</legend>
        <label><input id="light-roof-lead" type="checkbox" ${roofLeadConnected ? 'checked' : ''}> Junction to roof lamp</label>
        <label><input id="light-relay-lead" type="checkbox" ${relayLeadConnected ? 'checked' : ''}> Shed switch to junction</label>
      </fieldset>
      <p>Shed switch ${lightSwitch} → junction ${relayLeadConnected ? lightSwitch : 'missing'} →
         roof input ${relayLeadConnected && roofLeadConnected ? lightSwitch : 'missing'}.</p>
      <button class="quiet" id="light-repair-check">Test the repair</button>
    ` : ''}`;

  function refresh(id: string) {
    try { saveWorkshop(); }
    catch { lightFeedback = 'These changes could not be saved. Download a workshop backup to keep them.'; }
    renderOneLight(app);
    panel?.querySelector<HTMLElement>(id)?.focus({ preventScroll: true });
  }

  const input = panel.querySelector<HTMLInputElement>('#light-switch')!;
  input.onchange = () => {
    lightSwitch = input.checked ? 1 : 0;
    refresh('#light-switch');
  };
  const wire = panel.querySelector<HTMLInputElement>('#light-wire')!;
  wire.onchange = () => {
    if (lampConnected === wire.checked) return;
    lampWireHistory.push(lampConnected);
    if (lampWireHistory.length > 32) lampWireHistory.shift();
    lampConnected = wire.checked;
    lightFeedback = '';
    refresh('#light-wire');
  };
  panel.querySelector<HTMLButtonElement>('#light-undo')!.onclick = () => {
    const previous = lampWireHistory.pop();
    if (previous === undefined) return;
    lampConnected = previous;
    lightFeedback = previous ? 'Wire reconnected.' : 'Wire disconnected.';
    refresh(lampWireHistory.length ? '#light-undo' : '#light-wire');
  };
  panel.querySelector<HTMLButtonElement>('#light-check')!.onclick = () => {
    lightPracticeUnlocked ||= lampConnected;
    lightFeedback = lampConnected
      ? 'Both positions pass. The lamp follows the switch. Unplug the wire to see a missing input.'
      : 'The lamp input is missing in both positions. Connect the switch output to the lamp input.';
    refresh('#light-check');
  };
  const roofLead = panel.querySelector<HTMLInputElement>('#light-roof-lead');
  const relayLead = panel.querySelector<HTMLInputElement>('#light-relay-lead');
  const repairCheck = panel.querySelector<HTMLButtonElement>('#light-repair-check');
  if (roofLead && relayLead && repairCheck) {
    roofLead.onchange = () => {
      roofLeadConnected = roofLead.checked;
      lightFeedback = '';
      refresh('#light-roof-lead');
    };
    relayLead.onchange = () => {
      relayLeadConnected = relayLead.checked;
      lightFeedback = '';
      refresh('#light-relay-lead');
    };
    repairCheck.onclick = () => {
      lightFeedback = !relayLeadConnected
        ? 'The junction has no signal. Check the lead from the shed switch.'
        : !roofLeadConnected
          ? 'The junction has a signal, but the roof input is missing. Check the lead to the lamp.'
          : 'Repair verified. The roof now follows both switch positions.';
      refresh('#light-repair-check');
    };
  }
}

type ContactSource = 'low' | 'high' | 'b';
type ContactJob = 'empty' | 'either';
type ContactWiring = [ContactSource, ContactSource];
const certifiedContacts: Partial<Record<ContactJob, ContactWiring>> = {};
const sourceNames: Record<ContactSource, string> = { low: '0 rail', high: '1 rail', b: 'Shed B' };
const contactWiring: Record<ContactJob, [ContactSource, ContactSource]> = {
  empty: ['low', 'high'],
  either: ['low', 'high'],
};
const contactCases: [Bit, Bit][] = [[0, 0], [0, 1], [1, 0], [1, 1]];

function expectedContact(job: ContactJob, a: Bit, b: Bit): number {
  return job === 'empty' ? 1 - a : a | b;
}

function parseCertifiedContacts(value: unknown): typeof certifiedContacts {
  const parts: typeof certifiedContacts = {};
  if (!value || typeof value !== 'object') return parts;
  for (const job of ['empty', 'either'] as const) {
    const wiring = (value as Record<string, unknown>)[job];
    if (!Array.isArray(wiring) || wiring.length !== 2 ||
        !wiring.every(source => typeof source === 'string' && Object.hasOwn(sourceNames, source))) continue;
    const candidate = wiring as ContactWiring;
    if (contactCases.every(([a, b]) => contactOutput(candidate, a, b) === expectedContact(job, a, b))) {
      parts[job] = [...candidate];
    }
  }
  return parts;
}
let contactJob: ContactJob = 'empty';
let contactInputs: [Bit, Bit] = [0, 0];
let contactFeedback = '';

function contactOutput(wiring: readonly [ContactSource, ContactSource], a: Bit, b: Bit): Bit {
  const selected = wiring[a];
  return selected === 'b' ? b : selected === 'high' ? 1 : 0;
}

function renderContact(app: HTMLElement) {
  const panel = app.querySelector<HTMLElement>('#controlled-contact');
  if (!panel) return;
  const wiring = contactWiring[contactJob];
  const [a, b] = contactInputs;
  panel.innerHTML = `
    <h2>A switch moves a switch</h2>
    <p>Shed A chooses which contact reaches the lamp. At 0 the lower input is selected, and at 1 the upper input is selected.</p>
    <label>Job <select id="contact-job">
      <option value="empty" ${contactJob === 'empty' ? 'selected' : ''}>Report an empty Shed A</option>
      <option value="either" ${contactJob === 'either' ? 'selected' : ''}>Report either shed</option>
    </select></label>
    <p>${contactJob === 'empty' ? 'Make the lamp turn on only when A is off.' : 'Make the lamp turn on when A or B is on.'}</p>
    <fieldset><legend>Input signals</legend>
      <label><input type="checkbox" id="contact-a" ${a ? 'checked' : ''}> Shed A</label>
      <label><input type="checkbox" id="contact-b" ${b ? 'checked' : ''}> Shed B</label>
    </fieldset>
    <fieldset><legend>Data contacts</legend>
      ${wiring.map((source, index) => `<label>${index ? 'Upper (A = 1)' : 'Lower (A = 0)'}
        <select id="contact-data-${index}">
          ${(Object.keys(sourceNames) as ContactSource[]).map(key =>
            `<option value="${key}" ${key === source ? 'selected' : ''}>${sourceNames[key]}</option>`).join('')}
        </select></label>`).join(' ')}
    </fieldset>
    <p>Selected source: ${sourceNames[wiring[a]]}. Lamp: ${contactOutput(wiring, a, b)}.</p>
    <button class="quiet" id="contact-swap">Swap data contacts</button>
    <button class="quiet" id="contact-check">Test this job</button>
    <button class="quiet" id="contact-restore" ${certifiedContacts[contactJob] ? '' : 'disabled'}>Restore verified wiring</button>
    <p>Verified parts: ${certifiedContacts.empty ? 'Inverter' : 'Inverter pending'} · ${certifiedContacts.either ? 'OR' : 'OR pending'}.</p>
    <p role="status">${contactFeedback}</p>`;

  function refresh(id: string) {
    renderContact(app);
    panel?.querySelector<HTMLElement>('#' + id)?.focus({ preventScroll: true });
  }
  panel.onchange = (event) => {
    const control = event.target;
    if (control instanceof HTMLSelectElement) {
      if (control.id === 'contact-job') contactJob = control.value as ContactJob;
      else {
        wiring[control.id === 'contact-data-0' ? 0 : 1] = control.value as ContactSource;
      }
    } else if (control instanceof HTMLInputElement) {
      contactInputs[control.id === 'contact-a' ? 0 : 1] = control.checked ? 1 : 0;
    } else return;
    contactFeedback = '';
    refresh(control.id);
  };
  panel.querySelector<HTMLButtonElement>('#contact-swap')!.onclick = () => {
    [wiring[0], wiring[1]] = [wiring[1], wiring[0]];
    contactFeedback = 'Contacts swapped. Flip A and watch which source reaches the lamp.';
    refresh('contact-swap');
  };
  panel.querySelector<HTMLButtonElement>('#contact-restore')!.onclick = () => {
    const saved = certifiedContacts[contactJob];
    if (!saved) return;
    contactWiring[contactJob] = [...saved];
    contactFeedback = 'Verified wiring copied to the practice board.';
    refresh('contact-restore');
  };
  panel.querySelector<HTMLButtonElement>('#contact-check')!.onclick = () => {
    const expected = (a: Bit, b: Bit) => expectedContact(contactJob, a, b);
    const failed = contactCases.find(([a, b]) => contactOutput(wiring, a, b) !== expected(a, b));
    if (failed) {
      contactInputs = failed;
      contactFeedback = `A = ${failed[0]}, B = ${failed[1]}: expected lamp ${expected(...failed)}. Check the selected contact.`;
    } else {
      certifiedContacts[contactJob] = [...wiring];
      contactFeedback = saveMissionProgress(contactJob === 'empty' ? 'Inverter verified.' : 'OR verified. The half-adder bench now uses this OR part.');
      render();
      app.querySelector<HTMLElement>('#contact-check')?.focus({ preventScroll: true });
      return;
    }
    refresh('contact-check');
  };
}

function updateLessonLinks(app: HTMLElement) {
  app.querySelectorAll<HTMLAnchorElement>('[data-lesson-link]').forEach(link => {
    const section = document.getElementById(link.hash.slice(1));
    link.hidden = !section || section.hidden;
    link.onclick = () => section?.focus({ preventScroll: true });
  });
}

function render() {
  const app = document.querySelector<HTMLDivElement>('#app');
  if (!app) return;
  const active = document.activeElement;
  let focusSelector: string | undefined;
  if (active instanceof HTMLElement && app.contains(active)) {
    if (active.id) focusSelector = '#' + CSS.escape(active.id);
    else {
      for (const attribute of ['data-arrival', 'data-part', 'data-port']) {
        const value = active.getAttribute(attribute);
        if (value !== null) focusSelector = `[${attribute}="${CSS.escape(value)}"]`;
      }
      if (active.matches('#field-guide summary')) focusSelector = '#field-guide summary';
    }
  }
  const guideOpen = app.querySelector<HTMLDetailsElement>('#field-guide')?.open ?? false;
  app.innerHTML = `
    <header class="topbar"><a class="brand" href="#" aria-label="Four Lamps home"><span class="brand-mark">4</span> FOUR LAMPS</a><span class="chapter">FIELD NOTE 01 <i>·</i> TWO SHEDS</span></header>
    <main>
      <p id="save-conflict" role="status" ${saveConflict ? '' : 'hidden'}>The saved workshop changed in another tab. Download a backup of your work in this tab before reloading. <a href="#workshop-backup">Go to Workshop backup</a></p>
      <section class="intro">
        <p class="eyebrow">THE FERRY CROSSING · JOB 01</p>
        <h1>Two sheds.<br><em>One tally.</em></h1>
        <p class="lede">Crates can arrive at either shed—or both at once. Build a circuit that counts them without losing an arrival.</p>
      </section>
      <nav class="build panel lesson-links" aria-label="Workshop lessons">
        <h2>Jump to a lesson</h2>
        <a data-lesson-link href="#one-light">One light</a>
        <a data-lesson-link href="#controlled-contact">Controlled contacts</a>
        <a data-lesson-link href="#two-sheds">Half adder</a>
        <a data-lesson-link href="#full-adder">Full adder</a>
        <a data-lesson-link href="#ripple">Four-bit addition</a>
        <a data-lesson-link href="#register">Register</a>
        <a data-lesson-link href="#counter">Program counter</a>
        <a data-lesson-link href="#program-store">Program switches</a>
        <a data-lesson-link href="#decoder">Instruction decoder</a>
        <a data-lesson-link href="#cpu">CPU</a>
        <a data-lesson-link href="#countdown">Countdown</a>
        <a data-lesson-link href="#dispatch">Final dispatch</a>
        <a data-lesson-link href="#workshop-backup">Workshop backup</a>
      </nav>
      <section id="one-light" tabindex="-1" class="scene panel"></section>
      <section id="controlled-contact" tabindex="-1" class="build panel"></section>
      <section id="two-sheds" tabindex="-1" class="scene panel" aria-label="Two shed input controls">
        <div class="scene-head"><div><span class="step">01 / THE ARRIVALS</span><h2>What came in?</h2></div><button class="quiet" id="random">↻ Surprise me</button></div>
        <div class="sheds">
          <button class="shed ${arrivals[0] ? 'active' : ''}" data-arrival="0" aria-pressed="${Boolean(arrivals[0])}">
            <span class="shed-icon">▱</span><span class="shed-name">SHED A</span><span class="shed-state">${arrivals[0] ? 'CRATE ARRIVED' : 'NO ARRIVAL'}</span><span class="bit-pill">${arrivals[0]}</span>
          </button>
          <span class="plus" aria-hidden="true">+</span>
          <button class="shed ${arrivals[1] ? 'active' : ''}" data-arrival="1" aria-pressed="${Boolean(arrivals[1])}">
            <span class="shed-icon">▱</span><span class="shed-name">SHED B</span><span class="shed-state">${arrivals[1] ? 'CRATE ARRIVED' : 'NO ARRIVAL'}</span><span class="bit-pill">${arrivals[1]}</span>
          </button>
        </div>
        <p class="tip">Select a shed to switch its arrival on or off.</p>
      </section>
      <section class="build panel" aria-label="Circuit workbench">
        <div class="scene-head"><div><span class="step">02 / THE WORKBENCH</span><h2>Give every crate a place</h2></div><span class="live"><span></span> LIVE CIRCUIT</span></div>
        <div class="bench">
          <div class="input-stack">
            ${(['a','b'] as const).map((port, i) => `<div class="socket"><span class="socket-label"><b>${port.toUpperCase()}</b> · ${i === 0 ? 'SHED A' : 'SHED B'}</span><span class="wire-line ${arrivals[i] ? 'hot' : ''}"></span><button class="port-value" aria-label="${port.toUpperCase()} input value">${arrivals[i]}</button></div>`).join('')}
          </div>
          <div class="gate-box"><div class="gate-tag">YOUR PART</div><div class="gate-symbol">${progress.wires.sum === 'xor' ? '⊕' : progress.wires.sum === 'or' ? '≥1' : progress.wires.sum === 'and' ? '·' : '◇'}</div><div class="gate-name">${progress.wires.sum ? partInfo[progress.wires.sum].label.toUpperCase() : 'NO PART'}</div><div class="gate-sub">Sum path</div></div>
          <div class="output-stack">
            ${(['sum','carry'] as const).map((port) => `<button class="output ${progress.wires[port] ? 'connected' : ''} ${value(port,...arrivals) ? 'lit' : ''}" data-port="${port}" aria-label="Connect ${port} output, currently ${progress.wires[port] ? partInfo[progress.wires[port]!].label : 'empty'}">
              <span class="lamp ${value(port,...arrivals) ? 'on' : ''}"></span><span class="output-text"><b>${port === 'sum' ? 'ONES' : 'TWOS'}</b><small>${port === 'sum' ? 'ones place' : 'carry place'}</small></span><span class="output-value">${value(port,...arrivals)}</span>
            </button>`).join('')}
          </div>
        </div>
        <div class="toolrow"><div class="tool-label">PICK A PART <span>then connect each output</span></div><div class="parts">
          ${(['wire','or','xor','and'] as Part[]).map(p => `<button class="part ${progress.selected === p ? 'selected' : ''}" data-part="${p}" aria-pressed="${progress.selected === p}"><b>${partInfo[p].label}</b><small>${partInfo[p].description}</small></button>`).join('')}
        </div></div>
        <div class="notice ${noticeKind}" role="status" aria-live="polite"><span>${noticeKind === 'success' ? '✓' : noticeKind === 'error' ? '!' : '↳'}</span>${notice}</div>
      </section>
      <section class="check-row"><button class="check-button" id="check">TEST THE CIRCUIT <span>→</span></button><button class="reset" id="reset">Reset board</button><p>Test every possible arrival pair. <span>4 combinations.</span></p></section>
      ${progress.solved ? `<section class="earned panel"><span class="earned-mark">✓</span><div><span class="step">PART CERTIFIED · REVISION 1</span><h2>Half adder added to your kit.</h2><p>It has two useful outputs: the ones place tells whether exactly one crate arrived; the carry place tells whether both arrived. ${progress.wires.sum === certifiedHalfAdder?.sum && progress.wires.carry === certifiedHalfAdder?.carry ? 'The draft matches the saved part.' : 'The draft has changed. The full adder still uses the saved part.'}</p><button class="quiet" id="restore-half-adder">Copy certified wiring to draft</button></div></section>` : ''}
      ${progress.solved ? '<section id="full-adder" tabindex="-1" class="build panel"></section><section id="ripple" tabindex="-1" class="build panel" hidden></section><section id="register" tabindex="-1" class="build panel" hidden></section><section id="counter" tabindex="-1" class="build panel" hidden></section><section id="program-store" tabindex="-1" class="build panel" hidden></section><section id="decoder" tabindex="-1" class="build panel" hidden></section><section id="cpu" tabindex="-1" class="build panel" hidden></section><section id="countdown" tabindex="-1" class="build panel" hidden></section><section id="dispatch" tabindex="-1" class="build panel" hidden></section>' : ''}
      <details id="field-guide" class="learn panel" ${guideOpen ? 'open' : ''}><summary><span><span class="step">FIELD GUIDE</span><b>Why do we need two lamps?</b></span><span class="disclosure">+</span></summary><div class="guide"><p>A single lamp can show either zero or one. But two arrivals make the count <b>two</b>, which needs two binary places: <code>10</code>. The right lamp is the ones place; the left lamp is the twos place.</p><p>When one crate arrives, turn on ONES. When both arrive, turn off ONES and turn on TWOS. A half adder uses two simple rules to do this for every case.</p><table><thead><tr><th>Shed A</th><th>Shed B</th><th>Count</th><th>TWOS</th><th>ONES</th></tr></thead><tbody><tr><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr><tr><td>0</td><td>1</td><td>1</td><td>0</td><td>1</td></tr><tr><td>1</td><td>0</td><td>1</td><td>0</td><td>1</td></tr><tr><td>1</td><td>1</td><td>2</td><td>1</td><td>0</td></tr></tbody></table></div></details>
      <section id="workshop-backup" tabindex="-1" class="build panel" aria-labelledby="backup-title">
        <h2 id="backup-title">Workshop backup</h2>
        <p>Download or restore the saved boards and program switches. Completed countdown and dispatch jobs are included. Live registers and unfinished practice reset on reload.</p>
        <button class="quiet" id="backup-export">Download backup</button>
        <p><label>Restore backup <input id="backup-import" type="file" accept=".json,application/json"></label></p>
        <p id="backup-status" role="status"></p>
      </section>
      <footer><span>FOUR LAMPS <i>·</i> LEARN BY BUILDING</span><span>YOUR WORK SAVES ON THIS DEVICE</span></footer>
    </main>`;
  renderOneLight(app);
  renderContact(app);
  renderFullAdder(app);
  renderRipple(app);
  renderRegister(app);
  renderCounter(app);
  renderProgramStore(app);
  renderDecoder(app);
  renderCpu(app);
  renderCountdown(app);
  renderDispatch(app);
  bindBackupControls(app);
  if (focusSelector) app.querySelector<HTMLElement>(focusSelector)?.focus({ preventScroll: true });
  app.querySelectorAll<HTMLButtonElement>('[data-arrival]').forEach(btn => btn.onclick = () => {
    const i = Number(btn.dataset.arrival) as 0 | 1; arrivals[i] = arrivals[i] ? 0 : 1;
    notice = 'Input changed. Watch both output lamps respond.'; noticeKind = 'info'; render();
  });
  app.querySelector<HTMLButtonElement>('#random')!.onclick = () => {
    const cases: [Bit, Bit][] = [[0,0],[0,1],[1,0],[1,1]];
    const next = cases.filter(([a,b]) => a !== arrivals[0] || b !== arrivals[1]);
    arrivals = next[Math.floor(Math.random() * next.length)] ?? [0,0]; render();
  };
  app.querySelectorAll<HTMLButtonElement>('[data-part]').forEach(btn => btn.onclick = () => {
    progress.selected = btn.dataset.part as Part; save(); notice = `${partInfo[progress.selected].label} selected. Choose an output to connect it.`; noticeKind = 'info'; render();
  });
  app.querySelectorAll<HTMLButtonElement>('[data-port]').forEach(btn => btn.onclick = () => {
    const port = btn.dataset.port as 'sum' | 'carry';
    progress.wires[port] = progress.selected; save();
    notice = `${partInfo[progress.selected].label} connected to ${port === 'sum' ? 'ONES' : 'TWOS'}.`; noticeKind = 'info'; render();
  });
  app.querySelector<HTMLButtonElement>('#check')!.onclick = () => {
    const cases: [Bit, Bit][] = [[0,0],[0,1],[1,0],[1,1]];
    const failed = cases.find(([a,b]) => {
      const actualSum = value('sum',a,b), actualCarry = value('carry',a,b);
      return actualSum !== ((a ^ b) as Bit) || actualCarry !== ((a & b) as Bit);
    });
    if (failed) {
      arrivals = failed;
      const got = `TWOS ${value('carry',...failed)} · ONES ${value('sum',...failed)}`;
      const expected = `TWOS ${failed[0] & failed[1]} · ONES ${failed[0] ^ failed[1]}`;
      notice = `First mismatch: A=${failed[0]}, B=${failed[1]}. Got ${got}; expected ${expected}. Try XOR for ONES and AND for TWOS.`; noticeKind = 'error';
    } else {
      const { sum, carry } = progress.wires;
      if (sum === 'xor' && carry === 'and') certifiedHalfAdder = { sum, carry };
      progress.solved = Boolean(certifiedHalfAdder);
      notice = 'All four arrival pairs match the count. This half adder works.';
      noticeKind = 'success';
      save();
    }
    render();
  };
  const restoreHalfAdder = app.querySelector<HTMLButtonElement>('#restore-half-adder');
  if (restoreHalfAdder) restoreHalfAdder.onclick = () => {
    if (!certifiedHalfAdder) return;
    progress.wires = { ...progress.wires, ...certifiedHalfAdder };
    notice = 'Certified wiring copied to the draft. You can edit and test this copy.';
    noticeKind = 'info';
    save();
    render();
    app.querySelector<HTMLButtonElement>('#restore-half-adder')?.focus({ preventScroll: true });
  };
  app.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
    if (!confirm('Clear this board and its saved certificate?')) return;
    certifiedHalfAdder = undefined;
    progress = { ...defaults, wires: {} }; arrivals = [0,0]; save(); notice = 'Board reset. Your lesson starts fresh.'; noticeKind = 'info'; render();
  };
}

const keyboardParts: Part[] = ['wire', 'or', 'xor', 'and'];
document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.repeat) return;
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return;
  const index = Number(event.key) - 1;
  if (index >= 0 && index < keyboardParts.length) {
    const part = document.querySelector<HTMLButtonElement>(`[data-part="${keyboardParts[index]}"]`);
    if (part) {
      event.preventDefault();
      part.focus();
      part.click();
    }
    return;
  }
  if (event.key === 'Enter' && event.target === document.body) {
    document.querySelector<HTMLButtonElement>('#check')?.click();
  }
});
window.addEventListener('storage', event => {
  if (event.storageArea === localStorage && (event.key === workshopKey || event.key === null) &&
      localStorage.getItem(workshopKey) !== loadedWorkshop) showSaveConflict();
});
restoreWorkshop();
render();
