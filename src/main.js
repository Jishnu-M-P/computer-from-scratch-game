import './styles.css'

const missions = [
  { id: 'M01', title: 'One light', lesson: 'A signal needs a source and a destination.', text: 'Connect the shed switch to the lamp. The ferry can only see what reaches the lamp.', unlock: 'Wire a switch to a lamp.' },
  { id: 'M02', title: 'A switch moves a switch', lesson: 'A controlled contact can make useful logic.', text: 'Build an OR gate from the parts on the bench. Test every input pair before saving it.', unlock: 'Make OR behave correctly for all four rows.' },
  { id: 'M03', title: 'The missing crate', lesson: 'Two equal bits need a sum and a carry.', text: 'The old OR circuit says two crates are worth one. Build a half adder so the lamps show the count.', unlock: 'For both inputs on, lamp 2 must be lit and lamp 1 must be dark.' },
]

const inputPairs = [[0,0],[0,1],[1,0],[1,1]]
const state = { mission: 0, inputs: [0,0], wires: {}, saved: {}, checked: false, hint: false, toast: '' }
const app = document.querySelector('#app')

function load() { try { Object.assign(state, JSON.parse(localStorage.getItem('four-lamps') || '{}')) } catch {} }
function save() { localStorage.setItem('four-lamps', JSON.stringify(state)) }
function html(strings, ...values) { return strings.map((s,i)=>s+(values[i] ?? '')).join('') }
function wire(name, value) { state.wires[name] = value; state.checked = false; save(); render() }
function toast(message) { state.toast = message; render(); setTimeout(()=>{ state.toast=''; render() }, 2600) }

function evaluate() {
  const [a,b] = state.inputs
  if (state.mission === 0) return [a]
  if (state.mission === 1) return [state.wires.or ? (a|b) : 0]
  const sum = state.wires.sum ? (a ^ b) : 0
  const carry = state.wires.carry ? (a & b) : 0
  return [carry, sum]
}

function expected() {
  const [a,b] = state.inputs
  if (state.mission === 0) return [a]
  if (state.mission === 1) return [a|b]
  return [a&b, a^b]
}

function passed() {
  if (state.mission === 0) return !!state.wires.lamp
  if (state.mission === 1) return inputPairs.every(([a,b]) => { state.inputs=[a,b]; return evaluate()[0] === (a|b) })
  return !!state.wires.sum && !!state.wires.carry && inputPairs.every(([a,b]) => { state.inputs=[a,b]; const got=evaluate(); return got[0]===(a&b)&&got[1]===(a^b) })
}

function render() {
  const m = missions[state.mission]
  const outputs = evaluate(), want = expected()
  const progress = missions.map((x,i)=>html`<button class="mission ${i===state.mission?'active':''} ${i<state.mission?'done':''}" data-mission="${i}"><span>${x.id}</span>${x.title}${i<state.mission?' ✓':''}</button>`).join('')
  const sourceControls = state.mission===0 ? html`<button class="wire-btn ${state.wires.lamp?'selected':''}" data-wire="lamp">${state.wires.lamp?'✓ Connected':'Connect switch → lamp'}</button>` : ''
  const logicControls = state.mission===1 ? html`<button class="wire-btn ${state.wires.or?'selected':''}" data-wire="or">${state.wires.or?'✓ OR gate connected':'Connect OR gate'}</button>` : html`<button class="wire-btn ${state.wires.sum?'selected':''}" data-wire="sum">${state.wires.sum?'✓ Sum (XOR) connected':'Connect sum (XOR)'}</button><button class="wire-btn ${state.wires.carry?'selected':''}" data-wire="carry">${state.wires.carry?'✓ Carry (AND) connected':'Connect carry (AND)'}</button>`
  const pairRows = inputPairs.map(([a,b])=>{ const got=state.mission===0?[a]:state.mission===1?[state.wires.or?(a|b):0]:[state.wires.carry?(a&b):0,state.wires.sum?(a^b):0]; const exp=state.mission===0?[a]:state.mission===1?[a|b]:[a&b,a^b]; const ok=JSON.stringify(got)===JSON.stringify(exp); return html`<tr><td>${a}</td><td>${b}</td><td>${exp.join(' · ')}</td><td class="${ok?'ok':'bad'}">${got.join(' · ')}</td><td>${ok?'✓':'—'}</td></tr>`}).join('')
  app.innerHTML = html`
    <header><div class="brand"><div class="brand-mark">◉◉</div><div><h1>Four Lamps</h1><p>Build a computer one working circuit at a time.</p></div></div><button class="reset" id="reset">Reset progress</button></header>
    <main><aside><p class="eyebrow">WORKSHOP</p><h2>Your build</h2><nav>${progress}</nav><div class="side-note"><strong>First milestone</strong><p>Make two crates show as 10, not 1.</p></div></aside>
      <section class="content"><div class="mission-head"><div><p class="eyebrow">${m.id} · MISSION ${state.mission+1} OF ${missions.length}</p><h2>${m.title}</h2><p>${m.text}</p></div><div class="lesson"><span>LEARN</span><strong>${m.lesson}</strong></div></div>
      <div class="workspace"><div class="bench"><div class="bench-top"><span class="eyebrow">LIVE BENCH</span><span class="status ${state.checked?'passed':''}">${state.checked?'CHECK PASSED':'DRAFT'}</span></div><div class="circuit"><div class="inputs"><label>SHED A <button class="toggle ${state.inputs[0]?'on':''}" data-input="0" aria-label="Toggle shed A">${state.inputs[0]?'1':'0'}</button></label><label>SHED B <button class="toggle ${state.inputs[1]?'on':''}" data-input="1" aria-label="Toggle shed B">${state.inputs[1]?'1':'0'}</button></label></div><div class="wire-area"><div class="node input-node">INPUTS<div class="node-value">${state.inputs.join('')}</div></div><div class="paths">${state.mission===0?'───────':state.mission===1?'─── ◇ OR ───':'─── ◇ XOR ───'}<br/>${state.mission===2?'─── ◇ AND ───':''}</div><div class="lamps">${outputs.map((v,i)=>html`<div class="lamp-wrap"><div class="lamp ${v?'lit':''}"></div><span>${state.mission===2?(i===0?'2':'1'):'OUTPUT'}</span></div>`).join('')}</div></div></div><div class="bench-actions">${sourceControls}${logicControls}</div></div>
        <div class="panel"><div class="panel-title"><span>TRUTH TABLE</span><span class="muted">${state.mission===2?'carry · sum':'expected · observed'}</span></div><table><thead><tr><th>A</th><th>B</th><th>EXPECTED</th><th>OBSERVED</th><th></th></tr></thead><tbody>${pairRows}</tbody></table><button class="primary" id="check">${state.checked?'✓ Completed':'Check circuit'}</button>${state.hint?html`<div class="hint"><strong>Hint</strong><p>${state.mission===0?'Connect the only output of the switch to the lamp input.':state.mission===1?'OR is high when either input is high.': 'The ones lamp uses XOR. The twos lamp uses AND.'}</p></div>`:''}<button class="hint-link" id="hint">${state.hint?'Hide hint':'Need a hint?'}</button></div></div>
      <div class="footer-note"><span>✓ Progress saves automatically on this device</span><span>Parts are idealised so you can focus on the logic.</span></div></section></main>${state.toast?html`<div class="toast">${state.toast}</div>`:''}`
  app.querySelectorAll('[data-input]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.input; state.inputs[i]^=1; save(); render() })
  app.querySelectorAll('[data-wire]').forEach(b=>b.onclick=()=>wire(b.dataset.wire,true))
  app.querySelectorAll('[data-mission]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.mission; if(i<=state.mission){state.mission=i;state.checked=false;save();render()} })
  app.querySelector('#hint').onclick=()=>{state.hint=!state.hint;render()}
  app.querySelector('#check').onclick=()=>{ if(passed()){state.checked=true; if(state.mission<missions.length-1) state.mission++; save(); toast('Circuit passed. New mission unlocked.')} else {state.checked=false; toast('Not quite. Run each row and inspect the first mismatch.')} render() }
  app.querySelector('#reset').onclick=()=>{localStorage.removeItem('four-lamps'); location.reload()}
}
load(); render()
