// Before the game: write your thoughts, get a to-do list, change it, then play it.
import { touch } from '../systems/touch.js';
import { plain } from '../systems/plain.js';
import { makePlan } from './ai.js';
import { CARE } from '../content/story.js';

export function askOwnList() {
  return new Promise((resolve) => {
    const wrap = document.createElement('div'); wrap.className = 'own';
    const close = (v) => { wrap.remove(); resolve(v); };
    // Keep typing away from the game's own key controls.
    for (const type of ['keydown', 'keyup', 'pointerdown', 'mousedown', 'touchstart']) wrap.addEventListener(type, (e) => {
      e.stopPropagation(); if (type === 'keydown' && e.key === 'Escape') close(null);
    });
    document.body.append(wrap);
    let text = '';

    function write(message = '') {
      wrap.innerHTML = `<form autocomplete="off" aria-labelledby="own-h">
        <h2 id="own-h">What is on your mind?</h2>
        <p>Write anything: what you want to achieve, what you keep putting off. It can be messy.</p>
        <textarea maxlength="800" rows="6" aria-label="Your thoughts" placeholder="I want to get an internship but my resume is old, the assignment is due, and I still have not called home..."></textarea>
        <p class="note" role="status"></p>
        <p class="small">AI turns this into your to-do list, then builds your dream world from it. Leave out private details.</p>
        <div><button type="button" class="back">Back</button><button type="submit">Make my list</button></div></form>`;
      const area = wrap.querySelector('textarea'); const note = wrap.querySelector('.note'); const button = wrap.querySelector('[type=submit]');
      area.value = text; note.textContent = message; if (!touch.on) area.focus(); // on a phone this would open the keyboard over the text
      wrap.querySelector('.back').onclick = () => close(null);
      wrap.querySelector('form').onsubmit = async (e) => {
        e.preventDefault(); text = area.value.trim();
        if (text.length < 3) { note.textContent = 'Write at least one thing first.'; area.focus(); return; }
        button.disabled = area.disabled = true; note.textContent = 'Sorting your thoughts...';
        const plan = await makePlan(text);
        if (!wrap.isConnected) return;
        if (plan.care) write(`${CARE[0]} ${CARE[1]}`);
        else if (!plan.tasks.length) write('I could not find anything to do in there. What have you been putting off?');
        else list(plan.tasks);
      };
    }

    function list(tasks) {
      wrap.innerHTML = `<form autocomplete="off" aria-labelledby="own-h">
        <h2 id="own-h">Your to-do list</h2>
        <p>Change anything you like. Clear a line to remove it. AI builds your dream world from this list.</p>
        <ol></ol>
        <p class="note" role="status"></p>
        <div><button type="button" class="back">Back</button><button type="submit">Fall asleep</button></div></form>`;
      const ol = wrap.querySelector('ol');
      for (let i = 0; i < 4; i++) {
        const li = document.createElement('li'); const input = document.createElement('input'); const step = document.createElement('span');
        input.maxLength = 60; input.value = tasks[i]?.title || ''; input.placeholder = 'Add another'; input.setAttribute('aria-label', `Task ${i + 1}`);
        step.textContent = tasks[i]?.step ? `First step: ${tasks[i].step}` : '';
        // A changed task no longer matches its suggested step.
        input.oninput = () => { step.hidden = input.value.trim() !== tasks[i]?.title; };
        li.append(input, step); ol.append(li);
      }
      wrap.querySelector('.back').onclick = () => write();
      wrap.querySelector('form').onsubmit = (e) => {
        e.preventDefault();
        const items = [...ol.querySelectorAll('input')].map((el, i) => ({ title: plain(el.value, 60), step: el.value.trim() === tasks[i]?.title ? tasks[i].step : '' })).filter((t) => t.title);
        if (items.length) close(items); else wrap.querySelector('.note').textContent = 'Keep at least one task, written in words.';
      };
      if (!touch.on) wrap.querySelector('[type=submit]').focus();
    }
    write();
  });
}
