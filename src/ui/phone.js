// The telephone in his pocket. It shows a list, you pick a line, it makes the call. Everything it knows is handed to it.
const $ = (q) => document.querySelector(q);
export class Phone {
  constructor() {
    this.root = $('#phone'); this.list = $('#phone ol'); this.on = false; this.trail = []; $('#phoneBack').onclick = () => this.back(); this.root.addEventListener('pointerdown', (e) => { if (e.target === this.root) this.onShut?.(); });
    this.root.addEventListener('pointerdown', () => this.root.firstElementChild.classList.remove('locked')); this.root.addEventListener('keydown', (e) => { this.root.firstElementChild.classList.remove('locked'); const n = /^(Digit|Numpad)([1-9])$/.exec(e.code)?.[2], b = [...this.list.querySelectorAll('button')], i = b.indexOf(document.activeElement); if (n) { b[n - 1]?.click(); } else if (e.code === 'ArrowDown' || e.code === 'KeyS') b[(i + 1) % b.length]?.focus(); else if (e.code === 'ArrowUp' || e.code === 'KeyW') b[(i - 1 + b.length) % b.length]?.focus(); else if (e.code === 'Backspace' || e.code === 'ArrowLeft') this.back(); else if (e.code === 'KeyE' && i >= 0) b[i].click(); else return; e.preventDefault(); });
  }
  /** page: { title, note, rows: [{ name, sub, off: why it cannot be done just now, page: () => page, go }] } */
  open(page, { time, money, place, bars }) { this.on = true; this.trail = []; this.root.hidden = false; for (const q of ['#phoneTime', '#lockTime']) $(q).textContent = time; $('#lockPlace').textContent = place; $('#phoneMoney').textContent = money; [...$('#phoneBars').children].forEach((o, i) => o.classList.toggle('off', i >= bars)); this.#show(page); const s = this.root.firstElementChild; s.classList.add('locked'); clearTimeout(this.timer); this.timer = setTimeout(() => s.classList.remove('locked'), 650); }
  shut() { this.on = false; this.root.hidden = true; clearTimeout(this.timer); }
  back() { if (this.trail.length < 2) return this.onShut?.(); this.trail.pop(); this.#show(this.trail.pop()); }
  #show(make) {
    this.trail.push(make); const page = make(); $('#phone h2').textContent = page.title; $('#phone .note').textContent = page.note ?? ''; $('#phoneBack').textContent = this.trail.length > 1 ? 'Back' : 'Put away';
    this.list.replaceChildren(...page.rows.map((r, i) => { const li = document.createElement('li'), b = document.createElement('button'), k = document.createElement('i'), t = document.createElement('b'), s = document.createElement('small'); b.type = 'button'; k.textContent = i < 9 ? i + 1 : ''; t.textContent = r.name; s.textContent = r.off ?? r.sub ?? ''; b.append(k, t, s); if (r.off) b.setAttribute('aria-disabled', 'true'); b.onclick = () => { if (r.off) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; } if (r.page) return this.#show(r.page); this.onShut?.(); r.go(); }; li.append(b); return li; })); this.list.querySelector('button')?.focus({ preventScroll: true });
  }
}
