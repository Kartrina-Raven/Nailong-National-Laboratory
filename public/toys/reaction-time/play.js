const trigger = document.querySelector('#trigger');
const prompt = document.querySelector('#prompt');
const hint = document.querySelector('#hint');
const status = document.querySelector('#status');
const last = document.querySelector('#last');
const best = document.querySelector('#best');

let phase = 'ready';
let timeout;
let onset;
let fastest = Infinity;

function show(next, label, instruction) {
  phase = next;
  trigger.dataset.phase = next;
  prompt.textContent = label;
  hint.textContent = instruction;
  status.textContent = label;
}

function start() {
  show('waiting', '等待信号…', '等到按钮显示「现在」');
  timeout = window.setTimeout(() => {
    onset = performance.now();
    show('go', '现在！', '点击或按下空格键 / 回车键');
  }, 1500 + Math.random() * 2650);
}

function attempt() {
  switch (phase) {
    case 'waiting':
      window.clearTimeout(timeout);
      show('early', '按得太早了', '点击重试');
      break;
    case 'go': {
      const elapsed = Math.round(performance.now() - onset);
      fastest = Math.min(fastest, elapsed);
      last.textContent = elapsed + ' ms';
      best.textContent = fastest + ' ms';
      show('result', elapsed + ' ms', '点击再测一次');
      break;
    }
    default:
      start();
  }
}

trigger.addEventListener('click', attempt);
window.addEventListener('keydown', (event) => {
  if ((event.key === ' ' || event.key === 'Enter') && (event.target === document.body || event.target === trigger)) {
    event.preventDefault();
    if (!event.repeat) attempt();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (phase === 'waiting' || phase === 'go')) {
    window.clearTimeout(timeout);
    show('ready', '点击开始', '切回页面后可开始新的测试');
  }
});
