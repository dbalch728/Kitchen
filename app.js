'use strict';
(() => {
  const APP_VERSION = '1.0.0';
  const STORAGE_KEY = 'kitchen.data.v1';

  const LOCATIONS = [
    { id: 'pantry', name: 'Pantry' },
    { id: 'fridge', name: 'Fridge' },
    { id: 'freezer', name: 'Freezer' },
  ];

  // Starting categories. "loc" is where items of that kind usually live, and
  // "kw" are the words used to guess the category of a newly typed item.
  const CATEGORY_SEED = [
    { id: 'produce', name: 'Produce', loc: 'fridge', kw: ['apple', 'banana', 'orange', 'lemon', 'lime', 'grape', 'berry', 'strawberry', 'blueberry', 'raspberry', 'blackberry', 'melon', 'watermelon', 'cantaloupe', 'peach', 'pear', 'plum', 'cherry', 'mango', 'pineapple', 'kiwi', 'avocado', 'tomato', 'potato', 'sweet potato', 'onion', 'garlic', 'carrot', 'celery', 'lettuce', 'spinach', 'kale', 'cabbage', 'broccoli', 'cauliflower', 'cucumber', 'zucchini', 'squash', 'pepper', 'mushroom', 'corn', 'cilantro', 'parsley', 'basil', 'ginger', 'salad', 'fruit', 'vegetable', 'scallion', 'asparagus', 'green bean', 'pea', 'radish', 'beet', 'eggplant', 'pumpkin', 'herb'] },
    { id: 'bakery', name: 'Bakery', loc: 'pantry', kw: ['bagel', 'muffin', 'donut', 'doughnut', 'croissant', 'cake', 'cupcake', 'pie', 'pastry', 'baguette', 'danish', 'dinner roll', 'cinnamon roll'] },
    { id: 'deli', name: 'Deli', loc: 'fridge', kw: ['deli', 'lunch meat', 'salami', 'prosciutto', 'pepperoni', 'hummus', 'rotisserie chicken'] },
    { id: 'meat', name: 'Meat & Seafood', loc: 'fridge', kw: ['chicken', 'beef', 'pork', 'steak', 'bacon', 'sausage', 'turkey', 'ham', 'hamburger', 'lamb', 'fish', 'salmon', 'shrimp', 'cod', 'tilapia', 'crab', 'hot dog', 'brat', 'rib', 'meatball', 'burger'] },
    { id: 'dairy', name: 'Dairy & Eggs', loc: 'fridge', kw: ['milk', 'cheese', 'butter', 'yogurt', 'cream', 'sour cream', 'cream cheese', 'cottage cheese', 'egg', 'half and half', 'creamer', 'margarine', 'kefir'] },
    { id: 'frozen', name: 'Frozen', loc: 'freezer', kw: ['ice cream', 'ice', 'pizza', 'popsicle', 'waffle', 'fries', 'tater tot', 'sorbet', 'gelato', 'corn dog', 'fish stick'] },
    { id: 'bread', name: 'Bread', loc: 'pantry', kw: ['bread', 'bun', 'tortilla', 'pita', 'english muffin', 'wrap', 'naan'] },
    { id: 'breakfast', name: 'Breakfast & Cereal', loc: 'pantry', kw: ['cereal', 'oatmeal', 'oat', 'granola', 'pancake mix', 'syrup', 'pop tart', 'grits'] },
    { id: 'canned', name: 'Canned Goods & Soup', loc: 'pantry', kw: ['soup', 'broth', 'stock', 'bean', 'tuna', 'chili', 'sardine', 'applesauce', 'tomato paste'] },
    { id: 'pasta', name: 'Pasta, Rice & Grains', loc: 'pantry', kw: ['pasta', 'spaghetti', 'noodle', 'macaroni', 'penne', 'lasagna', 'rice', 'quinoa', 'couscous', 'lentil', 'ramen', 'barley'] },
    { id: 'baking', name: 'Baking & Spices', loc: 'pantry', kw: ['flour', 'sugar', 'baking soda', 'baking powder', 'yeast', 'vanilla', 'chocolate chip', 'spice', 'salt', 'black pepper', 'cinnamon', 'cumin', 'paprika', 'oregano', 'cocoa', 'cornstarch', 'sprinkle', 'cake mix', 'brownie mix', 'oil', 'olive oil', 'shortening'] },
    { id: 'condiments', name: 'Condiments & Sauces', loc: 'pantry', kw: ['ketchup', 'mustard', 'mayo', 'mayonnaise', 'sauce', 'salsa', 'dressing', 'vinegar', 'relish', 'pickle', 'olive', 'jam', 'jelly', 'peanut butter', 'almond butter', 'honey', 'marinade', 'gravy'] },
    { id: 'snacks', name: 'Snacks & Candy', loc: 'pantry', kw: ['chip', 'cracker', 'pretzel', 'popcorn', 'cookie', 'candy', 'chocolate', 'nut', 'almond', 'peanut', 'cashew', 'trail mix', 'granola bar', 'protein bar', 'snack', 'gum', 'jerky'] },
    { id: 'beverages', name: 'Beverages', loc: 'pantry', kw: ['water', 'juice', 'soda', 'pop', 'cola', 'lemonade', 'sports drink', 'energy drink', 'drink', 'beer', 'wine', 'seltzer'] },
    { id: 'coffee', name: 'Coffee & Tea', loc: 'pantry', kw: ['coffee', 'coffee bean', 'tea', 'k-cup', 'espresso'] },
    { id: 'international', name: 'International', loc: 'pantry', kw: ['taco shell', 'taco seasoning', 'curry paste', 'sriracha', 'tahini', 'miso', 'nori', 'coconut milk', 'enchilada sauce', 'refried bean', 'soy sauce'] },
    { id: 'baby', name: 'Baby', loc: 'pantry', kw: ['diaper', 'baby food', 'formula', 'baby wipe', 'baby'] },
    { id: 'pet', name: 'Pet', loc: 'pantry', kw: ['dog', 'cat', 'pet', 'litter', 'kibble'] },
    { id: 'cleaning', name: 'Cleaning & Laundry', loc: 'pantry', kw: ['detergent', 'bleach', 'cleaner', 'dish soap', 'sponge', 'laundry', 'fabric softener', 'dishwasher', 'disinfectant', 'wipe'] },
    { id: 'paper', name: 'Paper & Plastic', loc: 'pantry', kw: ['paper towel', 'toilet paper', 'tissue', 'napkin', 'foil', 'plastic wrap', 'trash bag', 'garbage bag', 'sandwich bag', 'paper plate', 'cup', 'parchment'] },
    { id: 'health', name: 'Health & Beauty', loc: 'pantry', kw: ['shampoo', 'conditioner', 'soap', 'body wash', 'toothpaste', 'toothbrush', 'deodorant', 'lotion', 'razor', 'shaving cream', 'vitamin', 'medicine', 'bandage', 'floss', 'mouthwash', 'sunscreen', 'ibuprofen', 'cotton'] },
    { id: 'other', name: 'Other', loc: 'pantry', kw: [] },
  ];
  const SEED_LOC = Object.fromEntries(CATEGORY_SEED.map((c) => [c.id, c.loc]));
  const TITLES = { list: 'Grocery list', stock: 'Inventory', expiring: 'Expiring soon', setup: 'Setup' };

  // ---------- Small helpers ----------

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const PROPS = new Set(['value', 'checked', 'disabled', 'hidden', 'selected']);

  // Builds an element. User text always goes in through textContent, never as HTML.
  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') { if (v) node.className = v; }
      else if (k === 'text') node.textContent = v;
      else if (k === 'dataset') Object.assign(node.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else if (PROPS.has(k)) node[k] = v;
      else if (v != null && v !== false) node.setAttribute(k, v === true ? '' : String(v));
    }
    for (const c of children.flat()) if (c != null && c !== false) node.append(c);
    return node;
  }

  function icon(d) {
    const ns = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    s.append(p);
    return s;
  }
  const ICON_UP = 'M6 15l6-6 6 6';
  const ICON_DOWN = 'M6 9l6 6 6-6';
  const ICON_GRIP = 'M5 8h14M5 12h14M5 16h14';

  const uid = () => (window.crypto && crypto.randomUUID
    ? crypto.randomUUID()
    : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
  const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const num = (v) => {
    const n = typeof v === 'number' ? v : parseFloat(v);
    return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
  };
  const clampInt = (v, lo, hi, fallback) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
  };
  const fmtQty = (n) => String(Math.round(n * 100) / 100);
  const byName = (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  function toISO(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function parseISO(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof s === 'string' ? s : '');
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getMonth() === +m[2] - 1 ? d : null;
  }
  function daysUntil(s) {
    const d = parseISO(s);
    if (!d) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((d - today) / 86400000);
  }
  function fmtDate(s) {
    const d = parseISO(s);
    if (!d) return '';
    const opts = { month: 'short', day: 'numeric' };
    if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric';
    return d.toLocaleDateString(undefined, opts);
  }
  function relDays(n) {
    if (n === 0) return 'today';
    if (n === 1) return 'tomorrow';
    if (n === -1) return 'yesterday';
    return n > 0 ? `in ${n} days` : `${-n} days ago`;
  }

  // ---------- Stored data ----------

  function defaultState() {
    return {
      schema: 1,
      settings: { expiringDays: 7, lastExport: '' },
      categories: CATEGORY_SEED.map((c) => ({ id: c.id, name: c.name, aisle: '' })),
      items: [],
    };
  }

  // Checks and tidies data read from storage or from a backup file.
  function normalize(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.categories) || !Array.isArray(raw.items)) {
      throw new Error('Not a Kitchen data file');
    }
    const s = defaultState();
    const set = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    s.settings.expiringDays = clampInt(set.expiringDays, 1, 60, 7);
    s.settings.lastExport = typeof set.lastExport === 'string' ? set.lastExport : '';

    const catIds = new Set();
    s.categories = [];
    for (const c of raw.categories) {
      if (!c || typeof c.id !== 'string' || !c.id || catIds.has(c.id)) continue;
      catIds.add(c.id);
      s.categories.push({ id: c.id, name: str(c.name, 40) || 'Unnamed', aisle: str(c.aisle, 20) });
    }
    if (!catIds.has('other')) {
      catIds.add('other');
      s.categories.push({ id: 'other', name: 'Other', aisle: '' });
    }

    const itemIds = new Set();
    for (const it of raw.items) {
      if (!it || typeof it !== 'object') continue;
      const name = str(it.name, 80);
      if (!name) continue;
      let id = typeof it.id === 'string' && it.id ? it.id : uid();
      if (itemIds.has(id)) id = uid();
      itemIds.add(id);
      const onList = !!it.onList;
      s.items.push({
        id,
        name,
        categoryId: catIds.has(it.categoryId) ? it.categoryId : 'other',
        tracked: it.tracked !== false,
        location: LOCATIONS.some((l) => l.id === it.location) ? it.location : 'pantry',
        qty: num(it.qty),
        unit: str(it.unit, 16),
        min: num(it.min),
        expiry: parseISO(it.expiry) ? it.expiry : '',
        onList,
        listQty: num(it.listQty) || 1,
        inCart: onList && !!it.inCart,
        auto: onList && !!it.auto,
      });
    }
    return s;
  }

  function load() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return normalize(JSON.parse(raw));
    } catch (err) {
      // Keep a copy of anything unreadable so a later save cannot destroy it.
      try { if (raw) localStorage.setItem(STORAGE_KEY + '.unreadable', raw); } catch (e) { /* ignore */ }
      loadProblem = !!raw;
    }
    return defaultState();
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      toast('Could not save on this device. Check that website storage is allowed.');
      return false;
    }
  }

  let loadProblem = false;
  let state = load();
  let tab = 'list';
  let stockFilter = 'all';
  let stockSearch = '';

  const snapshot = () => JSON.stringify(state);
  function restore(snap) {
    try { state = normalize(JSON.parse(snap)); } catch (err) { return; }
    save();
    render();
  }

  // Runs a change, saves it and redraws. With undo, the toast offers to reverse it.
  function commit(fn, opts = {}) {
    const snap = opts.undo ? snapshot() : null;
    fn();
    save();
    render();
    if (opts.message) toast(opts.message, snap);
  }

  // ---------- Rules ----------

  const KEYWORDS = [];
  for (const c of CATEGORY_SEED) {
    for (const kw of c.kw) {
      const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const body = /y$/.test(kw) ? `(?:${esc}s?|${esc.slice(0, -1)}ies)` : `${esc}(?:s|es)?`;
      KEYWORDS.push({ id: c.id, len: kw.length, re: new RegExp(`\\b${body}\\b`, 'g') });
    }
  }

  // Guesses a category from the item's name. The match that ends last wins,
  // because the last word usually says what the thing is ("chicken soup" is soup).
  function suggestCategory(name) {
    const n = String(name).toLowerCase();
    const have = new Set(state.categories.map((c) => c.id));
    if (/\bfrozen\b/.test(n) && have.has('frozen')) return 'frozen';
    if (/\bcanned\b/.test(n) && have.has('canned')) return 'canned';
    let best = null;
    for (const k of KEYWORDS) {
      if (!have.has(k.id)) continue;
      k.re.lastIndex = 0;
      let m;
      while ((m = k.re.exec(n))) {
        const end = m.index + m[0].length;
        if (!best || end > best.end || (end === best.end && k.len > best.len)) best = { id: k.id, end, len: k.len };
      }
    }
    return best ? best.id : 'other';
  }

  const defaultLocation = (catId) => SEED_LOC[catId] || 'pantry';
  const catById = (id) => state.categories.find((c) => c.id === id);
  const catName = (id) => (catById(id) || { name: 'Other' }).name;
  const locName = (id) => (LOCATIONS.find((l) => l.id === id) || LOCATIONS[0]).name;
  const findByName = (name) => {
    const n = name.trim().toLowerCase();
    return state.items.find((i) => i.name.toLowerCase() === n);
  };

  function newItem(p = {}) {
    const categoryId = p.categoryId || 'other';
    return {
      id: uid(),
      name: p.name || '',
      categoryId,
      tracked: true,
      location: p.location || defaultLocation(categoryId),
      qty: num(p.qty),
      unit: '',
      min: 0,
      expiry: '',
      onList: !!p.onList,
      listQty: 1,
      inCart: false,
      auto: false,
    };
  }

  const isLow = (it) => it.tracked && it.min > 0 && it.qty < it.min;
  const needQty = (it) => Math.max(1, Math.ceil(it.min - it.qty));

  // Keeps the grocery list in step with the low-stock rule for one item.
  function syncLowStock(it) {
    if (isLow(it)) {
      if (!it.onList) {
        it.onList = true;
        it.auto = true;
        it.inCart = false;
        it.listQty = needQty(it);
      } else if (it.auto && !it.inCart) {
        it.listQty = needQty(it);
      }
    } else if (it.onList && it.auto && !it.inCart) {
      it.onList = false;
      it.auto = false;
    }
  }

  function setQty(it, q) {
    const next = num(q);
    if (it.qty <= 0 && next > 0) it.expiry = ''; // an old date does not apply to new stock
    it.qty = next;
    syncLowStock(it);
  }

  function takeOffList(it) {
    it.onList = false;
    it.inCart = false;
    it.auto = false;
    it.listQty = 1;
  }

  function expiringItems() {
    const days = state.settings.expiringDays;
    return state.items
      .filter((i) => i.tracked && i.qty > 0 && i.expiry && daysUntil(i.expiry) <= days)
      .sort((a, b) => a.expiry.localeCompare(b.expiry) || byName(a, b));
  }

  // ---------- Drawing ----------

  function render() {
    $('#view-title').textContent = TITLES[tab];
    for (const name of Object.keys(TITLES)) {
      $('#view-' + name).hidden = name !== tab;
      const btn = $(`.tabbar button[data-tab="${name}"]`);
      if (name === tab) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
    }
    setBadge('#badge-list', state.items.filter((i) => i.onList && !i.inCart).length);
    setBadge('#badge-expiring', expiringItems().length);
    if (tab === 'list') renderList();
    else if (tab === 'stock') renderStock();
    else if (tab === 'expiring') renderExpiring();
    else renderSetup();
  }

  function setBadge(sel, n) {
    const b = $(sel);
    b.hidden = n === 0;
    b.textContent = n > 99 ? '99+' : String(n);
  }

  const tag = (text, kind) => el('span', { class: 'tag' + (kind ? ' ' + kind : ''), text });
  const card = (rows) => el('div', { class: 'card' }, rows);
  const emptyState = (title, text) => el('div', { class: 'empty' }, el('strong', { text: title }), text);
  function groupHeader(title, opts = {}) {
    return el('h2', { class: 'group' },
      opts.aisle ? el('span', { class: 'pill', text: opts.aisle }) : null,
      el('span', { text: title }),
      opts.count != null ? el('span', { class: 'count', text: String(opts.count) }) : null);
  }

  function aisleLabel(c) {
    const a = c.aisle.trim();
    if (!a) return '';
    return /^\d+[a-z]?$/i.test(a) ? 'Aisle ' + a.toUpperCase() : a;
  }

  function stepper(o) {
    return el('div', { class: 'stepper' },
      el('button', { type: 'button', class: o.minusRemoves ? 'is-remove' : '', 'aria-label': o.minusLabel, disabled: !!o.minusDisabled, onclick: o.onMinus, text: o.minusRemoves ? '\u00d7' : '\u2212' }),
      el('span', { class: 'stepper-value' }, fmtQty(o.value), o.unit ? el('small', { text: ' ' + o.unit }) : null),
      el('button', { type: 'button', 'aria-label': o.plusLabel, onclick: o.onPlus, text: '+' }));
  }

  // ----- Grocery list -----

  function renderList() {
    const body = $('#list-body');
    body.replaceChildren();
    const onList = state.items.filter((i) => i.onList);
    const todo = onList.filter((i) => !i.inCart);
    const cart = onList.filter((i) => i.inCart).sort(byName);

    if (!onList.length) {
      body.append(emptyState('Your list is empty', 'Add items above. Inventory items with a low-stock level add themselves when they run low.'));
    }
    for (const c of state.categories) {
      const rows = todo.filter((i) => i.categoryId === c.id).sort(byName);
      if (rows.length) body.append(groupHeader(c.name, { aisle: aisleLabel(c) }), card(rows.map(listRow)));
    }
    if (cart.length) body.append(groupHeader('In cart', { count: cart.length }), card(cart.map(listRow)));

    const done = $('#done-shopping');
    done.hidden = !cart.length;
    done.textContent = `Done shopping (${cart.length})`;
    $('#layout-tip').hidden = !todo.length || state.categories.some((c) => c.aisle.trim());
    renderSuggestions();
  }

  function listRow(it) {
    const single = it.listQty <= 1;
    return el('div', { class: 'row' + (it.inCart ? ' in-cart' : '') },
      el('label', { class: 'check' },
        el('input', {
          type: 'checkbox',
          checked: it.inCart,
          'aria-label': (it.inCart ? 'Take out of cart: ' : 'Put in cart: ') + it.name,
          onchange: () => commit(() => { it.inCart = !it.inCart; }),
        })),
      el('button', { class: 'row-main', type: 'button', onclick: () => openItem(it.id) },
        el('span', { class: 'row-name', text: it.name }),
        isLow(it) ? el('span', { class: 'row-sub' }, tag('Low stock', 'warn')) : null),
      stepper({
        value: it.listQty,
        unit: it.unit,
        minusRemoves: single,
        minusLabel: single ? 'Remove from list: ' + it.name : 'Buy one fewer: ' + it.name,
        plusLabel: 'Buy one more: ' + it.name,
        onMinus: () => {
          if (single) commit(() => takeOffList(it), { undo: true, message: `Removed ${it.name} from the list` });
          else commit(() => { it.listQty = Math.max(1, num(it.listQty - 1)); it.auto = false; });
        },
        onPlus: () => commit(() => { it.listQty = num(it.listQty + 1); it.auto = false; }),
      }));
  }

  function renderSuggestions() {
    const box = $('#add-suggest');
    box.replaceChildren();
    const q = $('#add-name').value.trim().toLowerCase();
    if (!q) return;
    const matches = state.items
      .filter((i) => !i.onList && i.name.toLowerCase().includes(q))
      .sort((a, b) => (b.name.toLowerCase().startsWith(q) - a.name.toLowerCase().startsWith(q)) || byName(a, b))
      .slice(0, 6);
    for (const it of matches) {
      box.append(el('button', { class: 'chip', type: 'button', text: it.name, onclick: () => addToList(it.name) }));
    }
  }

  function addToList(raw) {
    const name = str(raw, 80);
    if (!name) return;
    $('#add-name').value = '';
    const it = findByName(name);
    if (it && it.onList) {
      renderSuggestions();
      toast(`${it.name} is already on your list`);
      return;
    }
    commit(() => {
      if (it) {
        it.onList = true;
        it.inCart = false;
        it.auto = false;
        it.listQty = isLow(it) ? needQty(it) : 1;
      } else {
        state.items.push(newItem({ name, categoryId: suggestCategory(name), onList: true }));
      }
    });
  }

  function doneShopping() {
    const cart = state.items.filter((i) => i.onList && i.inCart);
    if (!cart.length) return;
    const snap = snapshot();
    const restocked = [];
    for (const it of cart) {
      const bought = it.listQty;
      takeOffList(it);
      if (it.tracked) {
        setQty(it, it.qty + bought);
        restocked.push(it);
      }
    }
    save();
    render();
    const message = restocked.length
      ? `${plural(restocked.length, 'item')} added to inventory`
      : 'Bought items cleared from the list';
    if (restocked.length) openPutAway(restocked, () => toast(message, snap));
    else toast(message, snap);
  }

  // ----- Inventory -----

  function renderStock() {
    $$('#stock-filter button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.loc === stockFilter)));
    const body = $('#stock-body');
    body.replaceChildren();
    const q = stockSearch.trim().toLowerCase();
    const items = state.items.filter((i) => i.tracked
      && (stockFilter === 'all' || i.location === stockFilter)
      && (!q || i.name.toLowerCase().includes(q)));
    if (!items.length) {
      body.append(q
        ? emptyState('No matches', 'Nothing in your inventory matches that search.')
        : emptyState('Nothing here yet', 'Use New item to add what you have, or check items off your grocery list to stock them.'));
      return;
    }
    for (const loc of LOCATIONS) {
      // What you have comes first; things you are out of sink to the bottom.
      const rows = items.filter((i) => i.location === loc.id).sort((a, b) => ((a.qty <= 0) - (b.qty <= 0)) || byName(a, b));
      if (!rows.length) continue;
      if (stockFilter === 'all') body.append(groupHeader(loc.name, { count: rows.length }));
      body.append(card(rows.map(stockRow)));
    }
  }

  function expiryTag(it) {
    if (!(it.qty > 0) || !it.expiry) return null;
    const d = daysUntil(it.expiry);
    if (d < 0) return tag('Expired ' + fmtDate(it.expiry), 'danger');
    return tag('Use by ' + fmtDate(it.expiry), d <= state.settings.expiringDays ? 'warn' : '');
  }

  function stockRow(it) {
    return el('div', { class: 'row' + (it.qty <= 0 ? ' is-out' : '') },
      el('button', { class: 'row-main', type: 'button', onclick: () => openItem(it.id) },
        el('span', { class: 'row-name', text: it.name }),
        el('span', { class: 'row-sub' },
          el('span', { text: catName(it.categoryId) }),
          it.qty <= 0 ? tag('Out', 'danger') : (isLow(it) ? tag('Low', 'warn') : null),
          expiryTag(it),
          it.onList ? tag('On list', 'info') : null)),
      stepper({
        value: it.qty,
        unit: it.unit,
        minusDisabled: it.qty <= 0,
        minusLabel: 'Use one: ' + it.name,
        plusLabel: 'Add one: ' + it.name,
        onMinus: () => changeStock(it, Math.max(0, it.qty - 1)),
        onPlus: () => changeStock(it, it.qty + 1),
      }));
  }

  function changeStock(it, q) {
    const wasOnList = it.onList;
    commit(() => setQty(it, q));
    if (!wasOnList && it.onList) toast(`${it.name} is low, so it was added to your list`);
  }

  // ----- Expiring soon -----

  function renderExpiring() {
    const body = $('#expiring-body');
    body.replaceChildren();
    const days = state.settings.expiringDays;
    const all = expiringItems();
    const expired = all.filter((i) => daysUntil(i.expiry) < 0);
    const soon = all.filter((i) => daysUntil(i.expiry) >= 0);
    if (!all.length) {
      body.append(emptyState('Nothing is expiring', `Items with a use-by date in the next ${plural(days, 'day')} show up here.`));
    }
    if (expired.length) body.append(groupHeader('Past the use-by date', { count: expired.length }), card(expired.map(expiringRow)));
    if (soon.length) body.append(groupHeader(`Use within ${plural(days, 'day')}`, { count: soon.length }), card(soon.map(expiringRow)));
    const undated = state.items.filter((i) => i.tracked && i.qty > 0 && !i.expiry).length;
    if (undated) {
      body.append(el('p', { class: 'hint', text: undated === 1
        ? '1 item in stock has no use-by date, so it is not tracked here.'
        : `${undated} items in stock have no use-by date, so they are not tracked here.` }));
    }
  }

  function expiringRow(it) {
    const d = daysUntil(it.expiry);
    return el('div', { class: 'row' },
      el('button', { class: 'row-main', type: 'button', onclick: () => openItem(it.id) },
        el('span', { class: 'row-name', text: it.name }),
        el('span', { class: 'row-sub' },
          tag(`${fmtDate(it.expiry)}, ${relDays(d)}`, d < 0 ? 'danger' : 'warn'),
          el('span', { text: `${locName(it.location)}, ${fmtQty(it.qty)}${it.unit ? ' ' + it.unit : ''} left` }))),
      el('button', { class: 'btn small', type: 'button', text: 'Used up', onclick: () => usedUp(it) }));
  }

  function usedUp(it) {
    const snap = snapshot();
    const wasOnList = it.onList;
    setQty(it, 0);
    save();
    render();
    toast(!wasOnList && it.onList ? `${it.name} used up and added to your list` : `${it.name} marked as used up`, snap);
  }

  // ----- Setup -----

  function renderSetup() {
    const list = $('#layout-list');
    list.replaceChildren();
    const last = state.categories.length - 1;
    state.categories.forEach((c, i) => {
      list.append(el('div', { class: 'layout-row', dataset: { id: c.id } },
        el('button', { class: 'drag-handle', type: 'button', 'aria-label': 'Drag to reorder ' + c.name, onpointerdown: startDrag }, icon(ICON_GRIP)),
        el('button', { class: 'layout-name', type: 'button', text: c.name, onclick: () => openCategory(c.id) }),
        el('input', {
          class: 'aisle-input',
          type: 'text',
          value: c.aisle,
          placeholder: 'Aisle',
          maxlength: 20,
          autocomplete: 'off',
          autocapitalize: 'sentences',
          'aria-label': 'Aisle or area for ' + c.name,
          oninput: (e) => { c.aisle = e.target.value.slice(0, 20); save(); },
        }),
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Move up: ' + c.name, disabled: i === 0, onclick: () => moveCategory(c.id, -1) }, icon(ICON_UP)),
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Move down: ' + c.name, disabled: i === last, onclick: () => moveCategory(c.id, 1) }, icon(ICON_DOWN))));
    });
    $('#expiring-days').value = state.settings.expiringDays;
    $('#last-export').textContent = state.settings.lastExport
      ? 'Last backup saved ' + new Date(state.settings.lastExport).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) + '.'
      : 'No backup saved yet.';
    $('#app-version').textContent = `Version ${APP_VERSION}. ${plural(state.items.length, 'item')} stored on this device.`;
  }

  function moveCategory(id, dir) {
    const i = state.categories.findIndex((c) => c.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= state.categories.length) return;
    const moved = state.categories.splice(i, 1)[0];
    state.categories.splice(j, 0, moved);
    save();
    renderSetup();
  }

  // Drag to reorder. The dragged row only moves visually until it is dropped,
  // so the browser keeps sending pointer events to the handle throughout.
  function startDrag(e) {
    if (e.button) return;
    const handle = e.currentTarget;
    const row = handle.closest('.layout-row');
    const list = row.parentElement;
    const others = $$('.layout-row', list).filter((r) => r !== row);
    if (!others.length) return;
    e.preventDefault();
    try { handle.setPointerCapture(e.pointerId); } catch (err) { /* not fatal */ }
    const d = { y: e.clientY, startY: e.clientY, startScroll: window.scrollY, target: null, after: false, raf: 0 };
    row.classList.add('dragging');

    const update = () => {
      row.style.transform = `translateY(${d.y - d.startY + window.scrollY - d.startScroll}px)`;
      for (const r of others) r.classList.remove('drop-before', 'drop-after');
      d.target = null;
      d.after = false;
      for (const r of others) {
        const b = r.getBoundingClientRect();
        if (d.y < b.top + b.height / 2) { d.target = r; break; }
      }
      if (d.target) d.target.classList.add('drop-before');
      else {
        d.target = others[others.length - 1];
        d.after = true;
        d.target.classList.add('drop-after');
      }
    };
    const tick = () => {
      if (d.y < 110) window.scrollBy(0, -8);
      else if (d.y > window.innerHeight - 130) window.scrollBy(0, 8);
      update();
      d.raf = requestAnimationFrame(tick);
    };
    const move = (ev) => { if (ev.pointerId === e.pointerId) d.y = ev.clientY; };
    const end = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      cancelAnimationFrame(d.raf);
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
      if (ev.type === 'pointerup' && d.target) {
        const ids = state.categories.map((c) => c.id).filter((id) => id !== row.dataset.id);
        const at = ids.indexOf(d.target.dataset.id) + (d.after ? 1 : 0);
        ids.splice(at, 0, row.dataset.id);
        state.categories.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
        save();
      }
      renderSetup();
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
    d.raf = requestAnimationFrame(tick);
  }

  // ---------- Dialogs ----------

  function showError(sel, text) {
    const p = $(sel);
    p.textContent = text;
    p.hidden = !text;
  }

  function fillSelect(select, options, value) {
    select.replaceChildren(...options.map(([v, label]) => el('option', { value: v, text: label })));
    select.value = value;
  }

  function confirmDialog(title, text, okLabel, danger) {
    return new Promise((resolve) => {
      const d = $('#confirm-dialog');
      $('#confirm-title').textContent = title;
      $('#confirm-text').textContent = text;
      const ok = $('#confirm-ok');
      ok.textContent = okLabel || 'OK';
      ok.className = danger ? 'btn danger' : 'btn primary';
      d.returnValue = 'cancel';
      d.addEventListener('close', () => resolve(d.returnValue === 'ok'), { once: true });
      d.showModal();
    });
  }

  // ----- Item -----

  let editing = null;

  function openItem(id, preset) {
    const it = id ? state.items.find((i) => i.id === id) : null;
    const base = it || newItem(preset || {});
    editing = {
      id: it ? it.id : null,
      initialOnList: base.onList,
      catTouched: !!it,
      locTouched: !!it || !!(preset && preset.location),
    };
    $('#item-title').textContent = it ? 'Edit item' : 'New item';
    $('#f-name').value = base.name;
    fillSelect($('#f-category'), state.categories.map((c) => [c.id, c.name]), base.categoryId);
    fillSelect($('#f-location'), LOCATIONS.map((l) => [l.id, l.name]), base.location);
    $('#f-onlist').checked = base.onList;
    $('#f-tracked').checked = base.tracked;
    $('#f-qty').value = fmtQty(base.qty);
    $('#f-unit').value = base.unit;
    $('#f-min').value = base.min ? fmtQty(base.min) : '';
    $('#f-expiry').value = base.expiry;
    $('#f-delete').hidden = !it;
    $('#f-stock-fields').hidden = !base.tracked;
    showError('#f-error', '');
    $('#item-dialog').showModal();
    if (!it) $('#f-name').focus();
  }

  function saveItem(e) {
    e.preventDefault();
    const name = str($('#f-name').value, 80);
    if (!name) return showError('#f-error', 'Enter a name.');
    const clash = findByName(name);
    if (clash && clash.id !== editing.id) return showError('#f-error', 'You already have an item with this name.');

    const wantList = $('#f-onlist').checked;
    let lowAdded = false;
    commit(() => {
      let it = editing.id ? state.items.find((i) => i.id === editing.id) : null;
      if (!it) {
        it = newItem();
        state.items.push(it);
      }
      const wasOnList = it.onList;
      const cat = $('#f-category').value;
      it.name = name;
      it.categoryId = catById(cat) ? cat : 'other';
      it.tracked = $('#f-tracked').checked;
      it.location = LOCATIONS.some((l) => l.id === $('#f-location').value) ? $('#f-location').value : 'pantry';
      it.unit = str($('#f-unit').value, 16);
      it.min = num($('#f-min').value);
      setQty(it, it.tracked ? $('#f-qty').value : it.qty);
      const date = $('#f-expiry').value;
      it.expiry = it.tracked && parseISO(date) ? date : '';
      // Only act on the list switch if the person changed it; otherwise the low-stock rule decides.
      if (wantList !== editing.initialOnList) {
        if (wantList) {
          if (!it.onList) { it.onList = true; it.listQty = isLow(it) ? needQty(it) : 1; }
          it.auto = false;
        } else {
          takeOffList(it);
        }
      }
      lowAdded = !wasOnList && it.onList && it.auto;
    });
    $('#item-dialog').close();
    if (lowAdded) toast(`${name} is low, so it was added to your list`);
  }

  async function deleteItem() {
    const it = state.items.find((i) => i.id === editing.id);
    if (!it) return;
    const ok = await confirmDialog(`Delete ${it.name}?`, 'It will be removed from your inventory and your grocery list.', 'Delete', true);
    if (!ok) return;
    $('#item-dialog').close();
    commit(() => { state.items = state.items.filter((i) => i.id !== it.id); }, { undo: true, message: `Deleted ${it.name}` });
  }

  // ----- Use-by dates after shopping -----

  let putAway = null;

  function openPutAway(items, onClose) {
    putAway = { ids: items.map((i) => i.id), onClose };
    $('#putaway-list').replaceChildren(...items.map((it) => el('label', { class: 'putaway-row' },
      el('span', { text: it.name }),
      el('input', { type: 'date', value: it.expiry, dataset: { id: it.id }, 'aria-label': 'Use-by date for ' + it.name }))));
    const d = $('#putaway-dialog');
    d.addEventListener('close', () => {
      const done = putAway && putAway.onClose;
      putAway = null;
      if (done) done();
    }, { once: true });
    d.showModal();
  }

  function savePutAway(e) {
    e.preventDefault();
    for (const input of $$('#putaway-list input')) {
      const it = state.items.find((i) => i.id === input.dataset.id);
      if (it && parseISO(input.value)) it.expiry = input.value;
    }
    save();
    render();
    $('#putaway-dialog').close();
  }

  // ----- Category -----

  let editingCat = null;

  function openCategory(id) {
    const c = id ? catById(id) : null;
    editingCat = c ? c.id : null;
    $('#category-title').textContent = c ? 'Edit category' : 'New category';
    $('#c-name').value = c ? c.name : '';
    $('#c-delete').hidden = !c || c.id === 'other';
    showError('#c-error', '');
    $('#category-dialog').showModal();
    if (!c) $('#c-name').focus();
  }

  function saveCategory(e) {
    e.preventDefault();
    const name = str($('#c-name').value, 40);
    if (!name) return showError('#c-error', 'Enter a name.');
    const clash = state.categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (clash && clash.id !== editingCat) return showError('#c-error', 'You already have a category with this name.');
    commit(() => {
      const c = editingCat ? catById(editingCat) : null;
      if (c) c.name = name;
      else state.categories.push({ id: uid(), name, aisle: '' });
    });
    $('#category-dialog').close();
  }

  async function deleteCategory() {
    const c = catById(editingCat);
    if (!c || c.id === 'other') return;
    const used = state.items.filter((i) => i.categoryId === c.id).length;
    const ok = await confirmDialog(`Delete ${c.name}?`,
      used ? `${plural(used, 'item')} in it will move to ${catName('other')}.` : 'No items use this category.', 'Delete', true);
    if (!ok) return;
    $('#category-dialog').close();
    commit(() => {
      for (const it of state.items) if (it.categoryId === c.id) it.categoryId = 'other';
      state.categories = state.categories.filter((x) => x.id !== c.id);
    }, { undo: true, message: `Deleted ${c.name}` });
  }

  // ---------- Backup ----------

  async function exportData() {
    const text = JSON.stringify(Object.assign({ app: 'kitchen', exportedAt: new Date().toISOString() }, state), null, 2);
    const base = 'kitchen-backup-' + toISO(new Date());
    let shared = false;
    // On phones, hand the file to the share sheet so it can be saved to Files.
    if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare && typeof File === 'function') {
      const candidates = [
        new File([text], base + '.json', { type: 'application/json' }),
        new File([text], base + '.txt', { type: 'text/plain' }),
      ];
      const file = candidates.find((f) => { try { return navigator.canShare({ files: [f] }); } catch (err) { return false; } });
      if (file) {
        try {
          await navigator.share({ files: [file], title: 'Kitchen backup' });
          shared = true;
        } catch (err) {
          if (err && err.name === 'AbortError') return; // the person cancelled
        }
      }
    }
    if (!shared) {
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const a = el('a', { href: url, download: base + '.json' });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    }
    state.settings.lastExport = new Date().toISOString();
    save();
    render();
    toast('Backup saved');
  }

  async function importData(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    let next;
    try {
      next = normalize(JSON.parse(await file.text()));
    } catch (err) {
      toast('That file is not a Kitchen backup.');
      return;
    }
    const ok = await confirmDialog('Restore this backup?',
      `It holds ${plural(next.items.length, 'item')} and will replace everything currently in the app.`, 'Restore', true);
    if (!ok) return;
    const snap = snapshot();
    state = next;
    save();
    render();
    toast('Backup restored', snap);
  }

  async function eraseAll() {
    const ok = await confirmDialog('Erase everything?', 'This removes all items, categories and aisles from this device.', 'Erase', true);
    if (!ok) return;
    const snap = snapshot();
    state = defaultState();
    save();
    render();
    toast('Everything erased', snap);
  }

  // ---------- Toast ----------

  let toastTimer = 0;
  function hideToast() {
    clearTimeout(toastTimer);
    $('#toast').hidden = true;
  }
  function toast(message, undoSnap) {
    const t = $('#toast');
    t.replaceChildren(el('span', { text: message }));
    if (undoSnap) {
      t.append(el('button', { class: 'toast-undo', type: 'button', text: 'Undo', onclick: () => { hideToast(); restore(undoSnap); } }));
    }
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, undoSnap ? 7000 : 3500);
  }

  // ---------- Wiring ----------

  $$('.tabbar button').forEach((b) => b.addEventListener('click', () => {
    tab = b.dataset.tab;
    window.scrollTo(0, 0);
    render();
  }));

  $('#add-form').addEventListener('submit', (e) => { e.preventDefault(); addToList($('#add-name').value); });
  $('#add-name').addEventListener('input', renderSuggestions);
  $('#done-shopping').addEventListener('click', doneShopping);

  $$('#stock-filter button').forEach((b) => b.addEventListener('click', () => { stockFilter = b.dataset.loc; renderStock(); }));
  $('#stock-search').addEventListener('input', (e) => { stockSearch = e.target.value; renderStock(); });
  $('#stock-add').addEventListener('click', () => openItem(null, { qty: 1, location: stockFilter === 'all' ? '' : stockFilter }));

  $('#item-form').addEventListener('submit', saveItem);
  $('#f-cancel').addEventListener('click', () => $('#item-dialog').close());
  $('#f-delete').addEventListener('click', deleteItem);
  $('#f-expiry-clear').addEventListener('click', () => { $('#f-expiry').value = ''; });
  $('#f-tracked').addEventListener('change', (e) => { $('#f-stock-fields').hidden = !e.target.checked; });
  $('#f-name').addEventListener('input', () => {
    if (!editing || editing.catTouched) return;
    const cat = suggestCategory($('#f-name').value);
    $('#f-category').value = cat;
    if (!editing.locTouched) $('#f-location').value = defaultLocation(cat);
  });
  $('#f-category').addEventListener('change', () => {
    editing.catTouched = true;
    if (!editing.locTouched) $('#f-location').value = defaultLocation($('#f-category').value);
  });
  $('#f-location').addEventListener('change', () => { editing.locTouched = true; });

  $('#putaway-form').addEventListener('submit', savePutAway);
  $('#p-skip').addEventListener('click', () => $('#putaway-dialog').close());

  $('#category-add').addEventListener('click', () => openCategory(null));
  $('#category-form').addEventListener('submit', saveCategory);
  $('#c-cancel').addEventListener('click', () => $('#category-dialog').close());
  $('#c-delete').addEventListener('click', deleteCategory);

  $('#expiring-days').addEventListener('change', (e) => {
    commit(() => { state.settings.expiringDays = clampInt(e.target.value, 1, 60, 7); });
  });
  $('#export-btn').addEventListener('click', exportData);
  $('#import-btn').addEventListener('click', () => $('#import-file').click());
  $('#import-file').addEventListener('change', importData);
  $('#erase-btn').addEventListener('click', eraseAll);
  $('#reload-btn').addEventListener('click', () => window.location.reload());

  // Pick up changes made in another tab, and refresh dates after the app was in the background.
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) { state = load(); render(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !document.querySelector('dialog[open]') && !(document.activeElement && document.activeElement.matches('input'))) render();
  });

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  render();
  if (loadProblem) toast('Saved data could not be read, so the app started empty. Restore a backup under Setup.');
})();
