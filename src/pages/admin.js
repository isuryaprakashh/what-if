import { send } from './send.js';

const login = document.querySelector('#login'); const inbox = document.querySelector('#inbox'); const list = document.querySelector('#list'); const count = document.querySelector('#count'); const note = document.querySelector('.note');
async function load(first) {
  const { ok, status, data } = await send('admin', { action: 'list' });
  const inside = ok || status === 503; login.hidden = inside; inbox.hidden = !inside;
  note.textContent = ok || (first && status === 401) ? '' : data.error || 'Something went wrong.';
  if (!ok) { list.replaceChildren(); count.textContent = ''; return; }
  count.textContent = data.items.length ? `${data.items.length} ${data.items.length === 1 ? 'message' : 'messages'}, newest first` : 'Nothing yet.';
  // Visitors wrote this, so it is only ever added as plain text.
  list.replaceChildren(...data.items.map((it) => {
    const box = document.createElement('article'); box.className = 'item'; const who = document.createElement('b'); const when = document.createElement('time'); const text = document.createElement('p');
    who.textContent = it.name || 'Anonymous'; when.dateTime = it.created_at; when.textContent = `  ${new Date(it.created_at).toLocaleString()}`; text.textContent = it.message;
    box.append(who, when, text); return box;
  }));
}
login.onsubmit = async (e) => {
  e.preventDefault(); const button = login.querySelector('button'); button.disabled = true; note.textContent = '';
  const { ok, data } = await send('admin', { action: 'login', email: login.email.value, password: login.password.value }); button.disabled = false;
  login.password.value = ''; if (ok) load(); else note.textContent = data.error || 'Could not log in.';
};
document.querySelector('#refresh').onclick = () => load();
document.querySelector('#logout').onclick = async () => { await send('admin', { action: 'logout' }); load(true); };
load(true);
