import { send } from './send.js';

const form = document.querySelector('form'); const note = document.querySelector('.note'); const button = form.querySelector('button');
const tell = (text, good) => { note.textContent = text; note.classList.toggle('good', Boolean(good)); };
form.onsubmit = async (e) => {
  e.preventDefault(); if (button.disabled) return; const v = Object.fromEntries(new FormData(form));
  if (!v.message.trim()) { tell('Please write something first.'); form.message.focus(); return; }
  button.disabled = true; tell('Sending...', true);
  const { ok, data } = await send('feedback', v); button.disabled = false;
  if (ok) { form.reset(); tell('Thank you. I read every one of these.', true); } else tell(data.error || 'Could not send that. Please try again.');
};
