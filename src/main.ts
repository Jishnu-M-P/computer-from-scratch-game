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

let progress = loadProgress();
let arrivals: [Bit, Bit] = [0, 0];
let notice = 'Choose a part, then connect the inputs and outputs.';
let noticeKind: 'info' | 'success' | 'error' = 'info';

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(progress)); }
  catch { notice = 'Browser storage is unavailable. Your current work will last until this tab closes.'; noticeKind = 'error'; }
}
function value(port: 'sum' | 'carry', a: Bit, b: Bit): Bit {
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

function fullAdder([a, b, incoming]: [Bit, Bit, Bit]) {
  const first = evaluateHalfAdder('xor', 'and', a, b);
  const second = evaluateHalfAdder('xor', 'and', first.sum, incoming);
  const carry = Number((carryWires[0] && first.carry) || (carryWires[1] && second.carry));
  return { first, second, carry };
}

function renderFullAdder(app: HTMLElement) {
  const panel = app.querySelector<HTMLElement>('#full-adder');
  if (!panel) return;
  const { first, second, carry } = fullAdder(fullInputs);
  panel.innerHTML = `
    <h2>One more from next door</h2>
    <p>Your certified half adder is installed twice. The first adds A and B. The second adds its sum to Carry in. Connect the carry outputs to the OR gate.</p>
    <fieldset><legend>Inputs</legend>
      ${['A', 'B', 'Carry in'].map((label, i) =>
        `<label><input type="checkbox" data-full-input="${i}" ${fullInputs[i] ? 'checked' : ''}> ${label} </label>`).join('')}
    </fieldset>
    <fieldset><legend>Carry wires to OR</legend>
      ${[first, second].map((part, i) =>
        `<label><input type="checkbox" data-carry-wire="${i}" ${carryWires[i] ? 'checked' : ''}> Half adder ${i + 1} carry (${part.carry}) </label>`).join('')}
    </fieldset>
    <p>First half adder sum: ${first.sum}. Output lamps: TWOS ${carry}, ONES ${second.sum}.</p>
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
      try { localStorage.setItem('four-lamps.full-adder.v1', JSON.stringify(carryWires)); }
      catch { fullFeedback = 'Your wiring could not be saved on this device.'; }
    }
    const selector = control.dataset.fullInput !== undefined
      ? `[data-full-input="${control.dataset.fullInput}"]`
      : `[data-carry-wire="${control.dataset.carryWire}"]`;
    renderFullAdder(app);
    panel.querySelector<HTMLInputElement>(selector)?.focus();
  };
  panel.querySelector<HTMLButtonElement>('#check-full')!.onclick = () => {
    fullFeedback = 'All eight input combinations pass. Your full adder works.';
    for (let i = 0; i < 8; i++) {
      const inputs: [Bit, Bit, Bit] = [(i >> 2) as Bit, ((i >> 1) & 1) as Bit, (i & 1) as Bit];
      const expected = inputs[0] + inputs[1] + inputs[2];
      const { second, carry } = fullAdder(inputs);
      const actual = carry * 2 + second.sum;
      if (actual === expected) continue;
      fullInputs = inputs;
      fullFeedback = `A=${inputs[0]}, B=${inputs[1]}, Carry in=${inputs[2]}: lamps count ${actual}, expected ${expected}. Trace the two carry wires.`;
      break;
    }
    renderFullAdder(app);
    panel.querySelector<HTMLButtonElement>('#check-full')?.focus();
  };
}

function render() {
  const app = document.querySelector<HTMLDivElement>('#app');
  if (!app) return;
  app.innerHTML = `
    <header class="topbar"><a class="brand" href="#" aria-label="Four Lamps home"><span class="brand-mark">4</span> FOUR LAMPS</a><span class="chapter">FIELD NOTE 01 <i>·</i> TWO SHEDS</span></header>
    <main>
      <section class="intro">
        <p class="eyebrow">THE FERRY CROSSING · JOB 01</p>
        <h1>Two sheds.<br><em>One tally.</em></h1>
        <p class="lede">Crates can arrive at either shed—or both at once. Build a circuit that counts them without losing an arrival.</p>
      </section>
      <section class="scene panel" aria-label="Two shed input controls">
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
      ${progress.solved ? `<section class="earned panel"><span class="earned-mark">✓</span><div><span class="step">PART CERTIFIED · REVISION 1</span><h2>Half adder added to your kit.</h2><p>It has two useful outputs: the ones place tells whether exactly one crate arrived; the carry place tells whether both arrived. Come back any time to inspect or rebuild it.</p></div></section>` : ''}
      ${progress.solved ? '<section id="full-adder" class="build panel"></section>' : ''}
      <details class="learn panel"><summary><span><span class="step">FIELD GUIDE</span><b>Why do we need two lamps?</b></span><span class="disclosure">+</span></summary><div class="guide"><p>A single lamp can show either zero or one. But two arrivals make the count <b>two</b>, which needs two binary places: <code>10</code>. The right lamp is the ones place; the left lamp is the twos place.</p><p>When one crate arrives, turn on ONES. When both arrive, turn off ONES and turn on TWOS. A half adder uses two simple rules to do this for every case.</p><table><thead><tr><th>Shed A</th><th>Shed B</th><th>Count</th><th>TWOS</th><th>ONES</th></tr></thead><tbody><tr><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr><tr><td>0</td><td>1</td><td>1</td><td>0</td><td>1</td></tr><tr><td>1</td><td>0</td><td>1</td><td>0</td><td>1</td></tr><tr><td>1</td><td>1</td><td>2</td><td>1</td><td>0</td></tr></tbody></table></div></details>
      <footer><span>FOUR LAMPS <i>·</i> LEARN BY BUILDING</span><span>YOUR WORK SAVES ON THIS DEVICE</span></footer>
    </main>`;
  renderFullAdder(app);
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
      progress.solved = true; save(); notice = 'All four arrival pairs match the count. This half adder works.'; noticeKind = 'success';
    }
    render();
  };
  app.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
    if (!confirm('Clear this board and its saved certificate?')) return;
    progress = { ...defaults, wires: {} }; arrivals = [0,0]; save(); notice = 'Board reset. Your lesson starts fresh.'; noticeKind = 'info'; render();
  };
}

const keyboardParts: Part[] = ['wire', 'or', 'xor', 'and'];
document.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
  const index = Number(event.key) - 1;
  if (index >= 0 && index < keyboardParts.length) {
    document.querySelector<HTMLButtonElement>(`[data-part="${keyboardParts[index] }"]`)?.click();
    return;
  }
  if (event.key === 'Enter' && event.target === document.body) {
    document.querySelector<HTMLButtonElement>('#check')?.click();
  }
});
render();
