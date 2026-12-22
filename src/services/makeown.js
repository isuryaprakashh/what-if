// The "make my own" form: words or a photo. Resolves with a look, or null when the player goes back.
import { touch } from '../systems/touch.js';
import { makeLook } from './ai.js';

// Shrinks the photo in the browser, so only a small copy is ever sent.
async function shrink(file) {
  const img = await createImageBitmap(file); const k = Math.min(1, 448 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.75);
}

let lastText = '';
export function askOwnLook() {
  return new Promise((resolve) => {
    const wrap = document.createElement('div'); wrap.className = 'own';
    const close = (v) => { wrap.remove(); resolve(v); };
    for (const type of ['keydown', 'keyup', 'pointerdown', 'mousedown', 'touchstart']) wrap.addEventListener(type, (e) => {
      e.stopPropagation(); if (type === 'keydown' && e.key === 'Escape') close(null);
    });
    wrap.innerHTML = `<form autocomplete="off" aria-labelledby="own-h">
      <h2 id="own-h">Who are you?</h2>
      <p>Describe your character, and AI will put them together.</p>
      <textarea maxlength="300" rows="3" aria-label="Your character" placeholder="Messy black hair, round glasses, oversized beige hoodie, dark jeans"></textarea>
      <label class="photo"><input type="file" accept="image/*"><span>Or use a photo of yourself</span></label>
      <p class="note" role="status"></p>
      <p class="small">A photo is made smaller, sent once to Google's Gemini to read your hair and clothes, and not saved by this game. Only use a photo of yourself, or one you have permission to use.</p>
      <div><button type="button" class="back">Back</button><button type="submit">Create me</button></div></form>`;
    document.body.append(wrap);
    const area = wrap.querySelector('textarea'); const file = wrap.querySelector('input'); const note = wrap.querySelector('.note'); const buttons = wrap.querySelector('[type=submit]');
    area.value = lastText; if (!touch.on) area.focus();
    file.onchange = () => { wrap.querySelector('.photo span').textContent = file.files[0] ? `Photo: ${file.files[0].name}` : 'Or use a photo of yourself'; };
    wrap.querySelector('.back').onclick = () => close(null);
    wrap.querySelector('form').onsubmit = async (e) => {
      e.preventDefault(); const text = lastText = area.value.trim(); const picked = file.files[0];
      if (!picked && text.length < 3) { note.textContent = 'Write a few words, or choose a photo.'; area.focus(); return; }
      buttons.disabled = true; note.textContent = picked ? 'Looking at your photo...' : 'Putting you together...';
      let photo;
      try { if (picked) photo = await shrink(picked); } catch { note.textContent = 'That file could not be opened as a picture. Try another one.'; buttons.disabled = false; return; }
      const look = await makeLook({ text, photo });
      if (!wrap.isConnected) return;
      if (look) close(look);
      else { note.textContent = 'I could not see a person in that photo, or the AI is busy. Try again, or describe yourself in words.'; file.value = ''; file.onchange(); buttons.disabled = false; }
    };
  });
}
