import './access/gate.css';
import { verifyAccessKey } from './access/verifyKey.js';

const gate = document.getElementById('gate');
const form = document.getElementById('gate-form');
const input = document.getElementById('access-key');
const submit = document.getElementById('gate-submit');
const error = document.getElementById('access-error');
const remember = document.getElementById('remember-device');
const stage = document.getElementById('stage');
const config = __HOME_ACCESS__;
const MEMORY_KEY = 'christmas-home-access';
const REMEMBER_MS = 7 * 24 * 60 * 60 * 1000;
let failures = 0;
let lockedUntil = 0;
let opening = false;

function storedGrant() {
  try {
    const grant = JSON.parse(localStorage.getItem(MEMORY_KEY));
    return grant?.digest === config?.digest && grant.expires > Date.now();
  } catch { return false; }
}

function showMessage(message, isError = true) {
  error.textContent = message;
  error.classList.toggle('is-success', !isError);
  input.setAttribute('aria-invalid', String(isError && Boolean(message)));
}

function lockTemporarily() {
  const wait = Math.ceil((lockedUntil - Date.now()) / 1000);
  if (wait > 0) {
    showMessage(`尝试次数较多，请 ${wait} 秒后再试。`);
    return true;
  }
  return false;
}

async function enter(rememberDevice) {
  opening = true;
  input.disabled = true;
  submit.disabled = true;
  submit.classList.add('is-busy');
  submit.firstElementChild.textContent = '正在开启…';
  showMessage('');
  try {
    if (rememberDevice) {
      try { localStorage.setItem(MEMORY_KEY, JSON.stringify({ digest: config.digest, expires: Date.now() + REMEMBER_MS })); } catch { /* 隐私模式仍可在本次打开 */ }
    }
    gate.hidden = true;
    stage.hidden = false;
    document.title = '紫色星河圣诞树';
    await import('./video/main.js');
  } catch {
    gate.hidden = false;
    stage.hidden = true;
    opening = false;
    input.disabled = false;
    submit.disabled = false;
    submit.classList.remove('is-busy');
    submit.firstElementChild.textContent = '打开圣诞树';
    showMessage('动画加载失败，请确认网络连接后再试。');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (opening || lockTemporarily()) return;
  if (!config) {
    showMessage('本站尚未设置访问密钥，请联系站点所有者。');
    return;
  }
  if (!input.value.trim()) {
    showMessage('请输入访问密钥。');
    input.focus();
    return;
  }
  submit.disabled = true;
  submit.firstElementChild.textContent = '正在验证…';
  try {
    const allowed = await verifyAccessKey(input.value, config);
    if (allowed) {
      failures = 0;
      await enter(remember.checked);
    } else {
      failures += 1;
      input.value = '';
      if (failures >= 5) { lockedUntil = Date.now() + 30_000; failures = 0; }
      showMessage(lockTemporarily() ? error.textContent : '密钥不正确，请检查后重试。');
      input.focus();
    }
  } catch {
    showMessage('暂时无法验证密钥，请刷新页面后重试。');
  } finally {
    if (!opening) {
      submit.disabled = false;
      submit.firstElementChild.textContent = '打开圣诞树';
    }
  }
});

if (config && storedGrant()) {
  enter(true);
} else {
  input.focus({ preventScroll: true });
}
