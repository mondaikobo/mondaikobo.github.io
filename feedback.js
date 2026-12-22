'use strict';
const form = document.getElementById('feedback-form');
const review = document.getElementById('feedback-review');
const summary = document.getElementById('feedback-summary');
const success = document.getElementById('feedback-success');
const send = document.getElementById('feedback-send');
const back = document.getElementById('feedback-back');
const error = document.getElementById('feedback-error');
const note = document.getElementById('feedback-send-note');
const message = document.getElementById('feedback-message');
const reviewButton = document.getElementById('feedback-review-button');
let pending = null;
let submitting = false;
let endpoint = '';
try {
  const url = new URL(window.QUIZFORGE_FEEDBACK_ENDPOINT);
  if (url.protocol === 'https:' && url.hostname === 'formspree.io' && /^\/f\/[a-zA-Z0-9]+$/.test(url.pathname) && !url.search && !url.hash) endpoint = url.href;
} catch { /* Public submission remains disabled until an endpoint is configured. */ }
document.getElementById('feedback-preview').hidden = Boolean(endpoint);
const placeholders = {
  '機能の要望':'追加してほしい機能や、実現したい使い方を教えてください。',
  '不具合の報告':'何をしたとき、どのような問題が起きたかを教えてください。',
  'デザイン・使い勝手':'使いづらい画面や、改善してほしい操作を教えてください。',
  '使い方・質問':'わからないことを入力してください。',
  '感想・その他':'ご意見やご感想を自由に入力してください。'
};
for(const option of form.querySelectorAll('input[name=category]')) {
  option.addEventListener('change',()=>{
    message.placeholder=placeholders[option.value];
    if(option.value==='不具合の報告') document.getElementById('feedback-extra').open=true;
  });
}
function step(name) {
  for (const value of ['input','review','done']) {
    const element = document.getElementById('step-' + value);
    if (name === value) element.setAttribute('aria-current','step');
    else element.removeAttribute('aria-current');
  }
}
function updateCount() {
  document.getElementById('feedback-count').textContent = `${message.value.length.toLocaleString('ja-JP')} / 2,000文字`;
  message.setCustomValidity('');
}
message.addEventListener('input',updateCount);
reviewButton.disabled = false;
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!message.value.trim()) {
    message.setCustomValidity('ご意見を入力してください。');
    message.reportValidity();
    return;
  }
  const data = new FormData(form);
  pending = Object.fromEntries([...data.entries()].map(([key,value])=>[key,String(value).trim()]));
  summary.replaceChildren();
  for (const [key,label] of Object.entries({category:'お問い合わせの種類',message:'お問い合わせ内容',email:'メールアドレス',device:'端末',version:'バージョン'})) {
    if ((key === 'device' || key === 'version') && !pending[key]) continue;
    const term = document.createElement('dt'); term.textContent = label;
    const value = document.createElement('dd'); value.textContent = pending[key] || '未入力';
    summary.append(term,value);
  }
  form.hidden = true; review.hidden = false; error.hidden = true; step('review');
  send.disabled = !endpoint;
  note.textContent = endpoint ? '入力内容とメールアドレスを問題工房の管理者に送信します。' : '現在は送信先の設定準備中です。内容の確認までお試しいただけます。';
  document.getElementById('review-heading').focus();
});
back.addEventListener('click', () => {
  if(submitting)return;
  pending = null; review.hidden = true; form.hidden = false; step('input');
  form.querySelector('input[type=radio]:checked')?.focus();
});
send.addEventListener('click',async () => {
  if(!endpoint||!pending||submitting)return;
  submitting = true; send.disabled = true; back.disabled = true; error.hidden = true; send.textContent = '送信中…';
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),15000);
  try {
    const body = new FormData();
    Object.entries(pending).forEach(([key,value])=>body.append(key,value));
    const response = await fetch(endpoint,{method:'POST',headers:{Accept:'application/json'},body,signal:controller.signal});
    const result = await response.json().catch(()=>null);
    if(!response.ok || result?.ok === false) throw new Error('Submission failed');
    pending = null; form.reset();message.placeholder='ご意見やご質問を入力してください。';document.getElementById('feedback-extra').open=false;updateCount();review.hidden = true; success.hidden = false;step('done');
    document.getElementById('success-heading').focus();
  }catch{
    error.textContent = '送信結果を確認できませんでした。通信状況を確認し、時間をおいてお試しください。入力内容はそのまま残っています。';
    error.hidden = false;
  }finally{
    clearTimeout(timeout);submitting=false;send.textContent='送信する';send.disabled=!endpoint;back.disabled=false;
  }
});
