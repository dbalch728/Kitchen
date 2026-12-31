'use strict';
(() => {
  const APP_VERSION = '2.35.0'; // sw.js holds the same number
  const READER_VERSION = '3.1.9'; // the bundled barcode reader; change only when its two files change
  const STORAGE_KEY = 'kitchen.data.v1';
  const RELAY_KEY = 'kitchen.relay.v1'; // relay address and passcode: kept apart so they never go into a backup file
  const FOLDS_KEY = 'kitchen.folds.v1'; // which list sections are folded, on this device only
  const BEFORE_KEY = 'kitchen.before-sharing.v1'; // this phone's data from just before sharing was last turned on
  const SYNC_EVERY = 15000; // while the app is open, how often it asks for the other phones' changes
  const SYNC_SOON = 500; // a change made here is sent this long after the last one
  const SYNC_CHUNK = 150; // records sent per request, kept small so a weak signal can still get them through
  const PAST_SORTS = ['out', 'category', 'aisle', 'recent']; // the orders the Past items sheet offers

  const LOCATIONS = [
    { id: 'pantry', name: 'Pantry' },
    { id: 'fridge', name: 'Fridge' },
    { id: 'freezer', name: 'Freezer' },
  ];

  // Store areas every new layout starts with. Numbered aisles are added by you or by Kroger lookups.
  const DEFAULT_STOPS = ['Produce', 'Deli', 'Bakery', 'Meat', 'Seafood', 'Dairy'];

  // Starting categories. "loc" is where items of that kind usually live at home, "stop" is the
  // store area they usually sit in, and "kw" are words used to guess the category of a new item.
  const CATEGORY_SEED = [
    { id: 'produce', name: 'Produce', loc: 'fridge', stop: 'Produce', kw: ['apple', 'banana', 'orange', 'lemon', 'lime', 'grape', 'berry', 'strawberry', 'blueberry', 'raspberry', 'blackberry', 'melon', 'watermelon', 'cantaloupe', 'peach', 'pear', 'plum', 'cherry', 'mango', 'pineapple', 'kiwi', 'avocado', 'tomato', 'potato', 'sweet potato', 'onion', 'garlic', 'carrot', 'celery', 'lettuce', 'spinach', 'kale', 'cabbage', 'broccoli', 'cauliflower', 'cucumber', 'zucchini', 'squash', 'pepper', 'mushroom', 'corn', 'cilantro', 'parsley', 'basil', 'ginger', 'salad', 'fruit', 'vegetable', 'scallion', 'asparagus', 'green bean', 'pea', 'radish', 'beet', 'eggplant', 'pumpkin', 'herb'] },
    { id: 'bakery', name: 'Bakery', loc: 'pantry', stop: 'Bakery', kw: ['bagel', 'muffin', 'donut', 'doughnut', 'croissant', 'cake', 'cupcake', 'pie', 'pastry', 'baguette', 'danish', 'dinner roll', 'cinnamon roll'] },
    { id: 'deli', name: 'Deli', loc: 'fridge', stop: 'Deli', kw: ['deli', 'lunch meat', 'salami', 'prosciutto', 'pepperoni', 'hummus', 'rotisserie chicken'] },
    { id: 'meat', name: 'Meat & Seafood', loc: 'fridge', stop: 'Meat', kw: ['chicken', 'beef', 'pork', 'steak', 'bacon', 'sausage', 'turkey', 'ham', 'hamburger', 'lamb', 'fish', 'salmon', 'shrimp', 'cod', 'tilapia', 'crab', 'hot dog', 'brat', 'rib', 'meatball', 'burger'] },
    { id: 'dairy', name: 'Dairy & Eggs', loc: 'fridge', stop: 'Dairy', kw: ['milk', 'cheese', 'butter', 'yogurt', 'cream', 'sour cream', 'cream cheese', 'cottage cheese', 'egg', 'half and half', 'creamer', 'margarine', 'kefir'] },
    { id: 'frozen', name: 'Frozen', loc: 'freezer', kw: ['ice cream', 'ice', 'pizza', 'popsicle', 'waffle', 'fries', 'tater tot', 'sorbet', 'gelato', 'corn dog', 'fish stick'] },
    { id: 'bread', name: 'Bread', loc: 'pantry', kw: ['bread', 'bun', 'tortilla', 'pita', 'english muffin', 'wrap', 'naan'] },
    { id: 'breakfast', name: 'Breakfast & Cereal', loc: 'pantry', kw: ['cereal', 'oatmeal', 'oat', 'granola', 'pancake mix', 'waffle mix', 'syrup', 'pop tart', 'grits'] },
    { id: 'canned', name: 'Canned Goods & Soup', loc: 'pantry', kw: ['soup', 'broth', 'stock', 'bean', 'tuna', 'chili', 'sardine', 'applesauce', 'tomato paste'] },
    { id: 'pasta', name: 'Pasta, Rice & Grains', loc: 'pantry', kw: ['pasta', 'spaghetti', 'noodle', 'macaroni', 'penne', 'lasagna', 'rice', 'quinoa', 'couscous', 'lentil', 'ramen', 'barley'] },
    { id: 'baking', name: 'Baking & Spices', loc: 'pantry', kw: ['flour', 'sugar', 'baking soda', 'baking powder', 'yeast', 'vanilla', 'chocolate chip', 'spice', 'salt', 'black pepper', 'cinnamon', 'cumin', 'paprika', 'oregano', 'cocoa', 'cornstarch', 'sprinkle', 'cake mix', 'brownie mix', 'pizza crust mix', 'pizza dough mix', 'seasoning', 'oil', 'olive oil', 'shortening'] },
    { id: 'condiments', name: 'Condiments & Sauces', loc: 'pantry', kw: ['ketchup', 'mustard', 'mayo', 'mayonnaise', 'sauce', 'salsa', 'dressing', 'vinegar', 'relish', 'pickle', 'olive', 'jam', 'jelly', 'peanut butter', 'almond butter', 'honey', 'marinade', 'gravy'] },
    { id: 'snacks', name: 'Snacks & Candy', loc: 'pantry', kw: ['chip', 'cracker', 'pretzel', 'popcorn', 'cookie', 'candy', 'chocolate', 'nut', 'almond', 'peanut', 'cashew', 'trail mix', 'granola bar', 'protein bar', 'ice cream cone', 'snack', 'gum', 'jerky'] },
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
  const SEED_STOP = Object.fromEntries(CATEGORY_SEED.filter((c) => c.stop).map((c) => [c.id, c.stop]));
  const TITLES = { list: 'Grocery list', stock: 'Inventory', meals: 'Meals', expiring: 'Expiring soon', setup: 'Setup' };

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
  const ICON_BARCODE = 'M4 6v12M7.5 6v12M11 6v8M14 6v8M17.5 6v12M20 6v12';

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

  // ----- Amounts as people say them -----

  const FRACTIONS = [[0.125, '\u215b'], [0.25, '\u00bc'], [1 / 3, '\u2153'], [0.375, '\u215c'], [0.5, '\u00bd'], [0.625, '\u215d'], [2 / 3, '\u2154'], [0.75, '\u00be'], [0.875, '\u215e']];
  // 1.5 as "1\u00bd"; an amount that is no such fraction stays a decimal.
  function fracQty(n) {
    const whole = Math.floor(n + 1e-9);
    const hit = FRACTIONS.find(([v]) => Math.abs(n - whole - v) < 0.006);
    return hit ? (whole || '') + hit[1] : fmtQty(n);
  }
  // The nearest simple fraction, for things not sold by weight.
  function nearQty(n) {
    const whole = Math.floor(n + 1e-9);
    const near = [0, 1, ...FRACTIONS.map(([v]) => v)].sort((a, b) => Math.abs(n - whole - a) - Math.abs(n - whole - b))[0];
    return Math.max(0.13, Math.round((whole + near) * 100) / 100);
  }
  // Decimals in cooking steps, such as "0.5 cup". Prices and version-like numbers are left alone.
  const fracWords = (text) => text.replace(/(^|[^\d.$])(\d*\.\d{1,3})(?![\d.%]*\d|%)/g, (all, before, n) => before + (/[^\d.]/.test(fracQty(Number(n))) ? fracQty(Number(n)) : n));

  const byWeight = (it) => /^(lbs?|pounds?|oz|ounces?|g|grams?|kg)\.?$/i.test(it.unit);
  const PACK_UNITS = /^(packages?|pkgs?|packs?|cartons?|box|boxes|bags?|containers?|bundles?)\.?$/i;

  // The pieces in a package: set on the item (1 means it is not counted in pieces), else from a
  // name like "Tortillas, 10 Count"; 0 when neither says.
  function packSize(it) {
    if (it.unit && !PACK_UNITS.test(it.unit)) return 0;
    if (it.pack >= 1) return it.pack >= 2 && it.pack <= 96 ? it.pack : 0;
    const said = new Set([...it.name.matchAll(/(?:^|[^\d.])(\d{1,3})[\s-]*(?:count|ct|pack|pk)\b/gi)].map((m) => Number(m[1])));
    const n = said.size === 1 ? [...said][0] : 0;
    return n >= 2 && n <= 96 ? n : 0;
  }
  // The pieces in a size as Kroger writes it: "12 ct", "12 ct / 12 fl oz", "1 dozen". 0 for weights and volumes.
  function packFrom(size) {
    const s = String(size || '').toLowerCase();
    const m = /^\s*(\d{1,3})[\s-]*(?:ct|count|pk|pack|pieces?|pcs?)\b/.exec(s);
    const dozen = /^\s*(\d{1,2}|a|one)?\s*(?:dozen|doz|dz)\b/.exec(s);
    const n = m ? Number(m[1]) : dozen ? 12 * (Number(dozen[1]) || 1) : 0;
    return n >= 2 && n <= 96 ? n : 0;
  }
  // Someone who counts single eggs has 12 of a "12 Count": far more than anyone has cartons.
  const looseCount = (it) => !it.unit && packSize(it) > 0 && it.qty >= Math.max(4, packSize(it) / 2);
  const packOf = (it) => (it && !looseCount(it) ? packSize(it) : 0);
  const piecesIn = (qty, pack) => Math.round(qty * pack);
  const packQty = (pieces, pack) => Math.round((pieces / pack) * 100) / 100;

  // How much of an item there is: "2 cans", "\u00bd jar", "6 of 10".
  function amountText(it) {
    const pack = packOf(it);
    const whole = Math.floor(it.qty + 1e-9);
    if (pack && it.qty - whole > 0.001) {
      const left = piecesIn(it.qty, pack) - whole * pack;
      return left <= 0 ? String(whole || 'A little') : left >= pack ? String(whole + 1) : `${whole ? whole + ' and ' : ''}${left} of ${pack}`;
    }
    const exact = fracQty(it.qty);
    if (byWeight(it) || !exact.includes('.')) return exact;
    return 'about ' + fracQty(nearQty(it.qty));
  }
  const stockText = (it) => amountText(it) + (it.unit && !/ of /.test(amountText(it)) ? ' ' + it.unit : '');

  // Single pieces counted down below half a package would look like packages, so the unit says what they are.
  function keepLoose(it, next) {
    if (looseCount(it) && next > 0 && !looseCount({ ...it, qty: next })) it.unit = 'ct';
  }

  const NAME_MAX = 200; // characters in an item's name; Kroger's own names run past 100
  const tidyText = (v, max) => str(v, max).replace(/\s+/g, ' ').trim();
  const plainText = (v) => v.replace(/[\u00ae\u2122\u00a9]/g, '').replace(/\s+/g, ' ').trim().toLowerCase(); // for comparing
  const byName = (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const sameText = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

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

  // Turns what was typed in a version 1 aisle box into an area name: "12" becomes "Aisle 12".
  function aisleLabel(text) {
    const a = String(text || '').trim();
    if (!a) return '';
    return /^\d+[a-z]?$/i.test(a) ? 'Aisle ' + a.toUpperCase() : a;
  }
  const aisleNumber = (name) => {
    const m = /^aisle\s+(\d+)/i.exec(name);
    return m ? +m[1] : null;
  };

  // ---------- Stored data ----------

  function defaultState() {
    const stops = DEFAULT_STOPS.map((name) => ({ id: uid(), name, placed: true }));
    const idOf = Object.fromEntries(stops.map((s) => [s.name, s.id]));
    return {
      schema: 2,
      settings: { expiringDays: 7, lastExport: '', storeId: '', storeName: '', flipSides: false, pastSort: 'out', brandsFilled: false },
      stops,
      areaMap: {},
      aliases: {},
      categories: CATEGORY_SEED.map((c) => ({ id: c.id, name: c.name, stopId: idOf[c.stop] || '' })),
      items: [],
      meals: [],
    };
  }

  function cleanSpot(k) {
    if (!k || typeof k !== 'object') return null;
    const area = str(k.area, 40);
    if (!area) return null;
    const bay = clampInt(k.bay, 0, 9999, 0);
    return {
      area,
      number: str(String(k.number == null ? '' : k.number), 6),
      side: /^[LR]$/.test(k.side) ? k.side : '',
      bay: bay >= 900 ? 0 : bay, // Kroger uses 999 for "no particular bay"
      shelf: clampInt(k.shelf, 0, 99, 0),
      product: str(k.product, NAME_MAX),
      upc: str(k.upc, 20),
      at: parseISO(k.at) ? k.at : '',
      label: str(k.label, 40),
    };
  }

  // Checks and tidies data read from storage or from a backup file. Data saved by
  // version 1 (no "stops") is converted: each aisle typed on a category becomes an area.
  function normalize(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.categories) || !Array.isArray(raw.items)) {
      throw new Error('Not a Kitchen data file');
    }
    const v1 = !Array.isArray(raw.stops);
    const s = { schema: 2, settings: {}, stops: [], areaMap: {}, aliases: {}, categories: [], items: [], meals: [] };
    const set = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    s.settings.expiringDays = clampInt(set.expiringDays, 1, 60, 7);
    s.settings.lastExport = typeof set.lastExport === 'string' ? set.lastExport : '';
    s.settings.storeId = /^[0-9A-Za-z]{8}$/.test(set.storeId) ? set.storeId : '';
    s.settings.storeName = s.settings.storeId ? str(set.storeName, 80) : '';
    s.settings.flipSides = !!set.flipSides;
    s.settings.pastSort = PAST_SORTS.includes(set.pastSort) ? set.pastSort : 'out';
    s.settings.brandsFilled = !!set.brandsFilled;

    const stopIds = new Set();
    if (!v1) {
      for (const st of raw.stops) {
        const name = st && str(st.name, 40);
        if (!name || typeof st.id !== 'string' || !st.id || stopIds.has(st.id)) continue;
        stopIds.add(st.id);
        s.stops.push({ id: st.id, name, placed: st.placed !== false });
      }
    }
    const ensureStop = (name) => {
      let st = s.stops.find((x) => sameText(x.name, name));
      if (!st) {
        st = { id: uid(), name: name.slice(0, 40), placed: true };
        s.stops.push(st);
        stopIds.add(st.id);
      }
      return st.id;
    };

    const catIds = new Set();
    for (const c of raw.categories) {
      if (!c || typeof c.id !== 'string' || !c.id || catIds.has(c.id)) continue;
      catIds.add(c.id);
      let stopId = '';
      if (v1) {
        const label = aisleLabel(str(c.aisle, 20));
        if (label) stopId = ensureStop(label);
        else if (SEED_STOP[c.id]) stopId = ensureStop(SEED_STOP[c.id]);
      } else if (stopIds.has(c.stopId)) {
        stopId = c.stopId;
      }
      s.categories.push({ id: c.id, name: str(c.name, 40) || 'Unnamed', stopId });
    }
    if (!catIds.has('other')) {
      catIds.add('other');
      s.categories.push({ id: 'other', name: 'Other', stopId: '' });
    }

    if (!v1 && raw.areaMap && typeof raw.areaMap === 'object') {
      for (const [k, v] of Object.entries(raw.areaMap)) {
        const key = str(k, 40);
        if (key && (v === '' || stopIds.has(v))) s.areaMap[key] = v;
      }
    }
    if (!v1 && raw.aliases && typeof raw.aliases === 'object') {
      for (const [k, v] of Object.entries(raw.aliases)) {
        const key = str(k, 40).toLowerCase();
        if (key && stopIds.has(v)) s.aliases[key] = v;
      }
    }

    const itemIds = new Set();
    const seenCodes = new Set(); // a barcode belongs to one item only
    for (const it of raw.items) {
      if (!it || typeof it !== 'object') continue;
      const name = str(it.name, NAME_MAX);
      if (!name) continue;
      let id = typeof it.id === 'string' && it.id ? it.id : uid();
      if (itemIds.has(id)) id = uid();
      itemIds.add(id);
      const onList = !!it.onList;
      const stopId = stopIds.has(it.stopId) ? it.stopId : '';
      const spot = stopId && it.stopSource === 'kroger' ? cleanSpot(it.kroger) : null;
      const bought = parseISO(it.bought) ? it.bought : '';
      s.items.push({
        id,
        name,
        brand: tidyText(it.brand, 40),
        categoryId: catIds.has(it.categoryId) ? it.categoryId : 'other',
        tracked: it.tracked !== false,
        location: LOCATIONS.some((l) => l.id === it.location) ? it.location : 'pantry',
        homeSet: it.homeSet !== false, // items from before 2.7 stay where they are
        qty: num(it.qty),
        open: it.tracked !== false ? fitOpen(it.open, num(it.qty)) : 0,
        unit: str(it.unit, 16),
        min: num(it.min),
        asked: !!it.asked || num(it.min) > 0,
        expiry: parseISO(it.expiry) ? it.expiry : '',
        onList,
        listQty: num(it.listQty) || 1,
        inCart: onList && !!it.inCart,
        auto: onList && !!it.auto,
        stopId,
        stopSource: !stopId ? '' : (spot ? 'kroger' : 'manual'),
        kroger: spot,
        choices: stopId || !Array.isArray(it.choices) ? [] : it.choices.map(cleanSpot).filter(Boolean).slice(0, 4),
        looked: parseISO(it.looked) ? it.looked : '',
        codes: cleanCodes(it.codes, seenCodes),
        was: cleanWas(it.was, name),
        buyAs: /^\d{13}$/.test(it.buyAs) ? it.buyAs : '', // the Kroger product to send to the cart
        pack: Number.isInteger(it.pack) && it.pack >= 1 && it.pack <= 96 ? it.pack : 0, // pieces in a package
        bought,
        buys: Math.max(bought ? 1 : 0, clampInt(it.buys, 0, 99999, 0)),
      });
    }

    const mealIds = new Set();
    for (const m of Array.isArray(raw.meals) ? raw.meals : []) {
      const name = m && str(m.name, 60);
      if (!name || typeof m.id !== 'string' || !m.id || mealIds.has(m.id)) continue;
      mealIds.add(m.id);
      s.meals.push({ id: m.id, name, parts: (Array.isArray(m.parts) ? m.parts : []).filter((p) => p && str(p.name, NAME_MAX)).slice(0, PARTS_MAX).map(cleanPart), steps: cleanSteps(m.steps).slice(0, STEPS_MAX), pic: isPic(m.pic) ? m.pic : '' });
    }
    return s;
  }
  const PARTS_MAX = 60;
  const STEPS_MAX = 5000; // characters in a meal's directions, about two pages
  const MEAL_MAX = 19000; // characters in a whole meal: the relay refuses records over 20,000
  // Directions: one step per line, without empty lines.
  const cleanSteps = (v) => (typeof v === 'string' ? v.split(/\r\n|[\r\n\u2028\u2029]/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n') : '');
  // Pictures for the recipe page: name, label, and the words in a meal's name that call for it.
  // The first that fits is used, so kinds of dishes come before what is in them.
  const PICS = [
    ['sandwich', 'Sandwich', /\b(sandwich(es)?|grilled cheese|panini|subs?|hoagies?|blts?|paninis|sliders?|(hot|chili|corn) ?dogs?|wraps?|melts?|bagels?)\b/],
    ['pancakes', 'Pancakes', /\b(pancakes?|waffles?|french toast|crepes?)\b/],
    ['dessert', 'Dessert', /\b(cakes?|cupcakes?|cookies?|brownies?|(apple|pumpkin|cherry|pecan|key lime|cream|blueberry|peach) pies?|cobbler|pudding|ice cream|cheesecakes?|treats|dessert|fudge|muffins?|banana bread)\b/],
    ['casserole', 'Casserole', /\b(casseroles?|pot pies?|shepherd'?s pie|bakes?|hot ?dish|enchiladas?|stuffed|au gratin|hamburger helper)\b/],
    ['soup', 'Soup', /\b(soups?|stews?|chowders?|gumbo|bisque|broth|ramen|pho|chili(?! (lime|powder|garlic|pepper|sauce)))\b/],
    ['salad', 'Salad', /\b(salads?|slaw)\b/],
    ['pizza', 'Pizza', /\b(pizzas?|flatbreads?|calzones?)\b/],
    ['taco', 'Tacos', /\b(tacos?|burritos?|quesadillas?|fajitas?|nachos?|tostadas?|taquitos?|tortillas?)\b/],
    ['burger', 'Burger', /\b((cheese|ham)?burgers?|sloppy joes?)\b/],
    ['pasta', 'Pasta', /\b(pastas?|spaghetti|lasagn[ae]|penne|ziti|macaroni|mac and cheese|mac & cheese|noodles?|alfredo|ravioli|linguin[ei]|fettuccin[ei]|rigatoni|rotini|tortellini|orzo|gnocchi|stroganoff|carbonara|bolognese)\b/],
    ['skillet', 'Skillet', /\b(skillet|stir[ -]?fry|stir[ -]?fried|saut[e\u00e9]e?d?|hash|scramble|one[ -]?pan)\b/],
    ['bowl', 'Rice bowl', /\b(rice|bowls?|risotto|jambalaya|paella|curry|teriyaki|sushi|poke)\b/],
    ['eggs', 'Eggs', /\b(eggs?|omelet(te)?s?|frittatas?|quiches?|breakfast)\b/],
    ['fish', 'Fish', /\b(fish|salmon|tuna|tilapia|cod|shrimp|crab|scallops?|catfish|trout|halibut|seafood|lobster)\b/],
    ['chicken', 'Chicken', /\b(chicken|turkey|wings|drumsticks?|duck)\b/],
    ['meat', 'Meat', /\b(steaks?|beef|pork|ribs?|roast|brisket|meatloaf|meatballs?|ham|lamb|chops?|sausages?|bratwursts?|brats|kielbasa|bbq|barbecue)\b/],
    ['pot', 'Cooking pot', /^$/],
  ];
  const PHOTO = /^photo:[0-9a-f]{32}$/; // a picture of the household's own, kept by the relay
  const isPic = (v) => PHOTO.test(v) || PICS.some(([k]) => k === v);
  const autoPic = (name) => { const n = name.toLowerCase().replace(/[\u2018\u2019]/g, "'"); return (PICS.find(([, , re]) => re.test(n)) || PICS[PICS.length - 1])[0]; };
  const SAY_MAX = 60; // characters in a recipe amount, such as "2 tablespoons"
  // "say" is only there when it has something, so parts without one are recorded as they always were.
  function cleanPart(p) {
    const say = str(p.say, SAY_MAX);
    return Object.assign({ item: str(p.item, 60), name: str(p.name, NAME_MAX), qty: num(p.qty) || 1, some: !!p.some }, say ? { say } : null);
  }

  // Whether one of the packages in stock is open: 1 or 0, and 0 when there are none.
  const fitOpen = (open, qty) => (qty > 0 ? clampInt(open, 0, 1, 0) : 0);

  // Earlier names an item still answers to, newest first.
  const WAS_MAX = 5;
  function cleanWas(list, name) {
    const out = [];
    for (const v of Array.isArray(list) ? list : []) {
      const n = str(v, NAME_MAX);
      if (n && !sameText(n, name) && !out.some((x) => sameText(x, n)) && out.length < WAS_MAX) out.push(n);
    }
    return out;
  }

  function cleanCodes(list, seen) {
    const out = [];
    for (const c of Array.isArray(list) ? list : []) {
      if (typeof c === 'string' && /^\d{14}$/.test(c) && !seen.has(c) && out.length < 20) {
        seen.add(c);
        out.push(c);
      }
    }
    return out;
  }

  // ----- Sharing: the data as records -----
  //
  // For sharing, the data is cut into small named records, so that two phones changing
  // different things never overwrite each other. An item is three records: what it is
  // ("i:"), its place on the grocery list ("l:") and its stock at home ("k:"). The others
  // are store areas ("s:") and their order ("o:"), categories ("c:"), what Kroger's area
  // names map to ("m:", "a:") and the settings both phones use ("g:"). Settings that
  // belong to one phone (last backup, Past items order) are not shared.

  const ITEM_INFO = ['name', 'brand', 'categoryId', 'stopId', 'stopSource', 'kroger', 'choices', 'looked', 'codes', 'was', 'buyAs'];
  const ITEM_LIST = ['onList', 'listQty', 'inCart', 'auto'];
  const ITEM_STOCK = ['tracked', 'location', 'homeSet', 'qty', 'open', 'unit', 'min', 'asked', 'expiry', 'bought', 'buys'];
  const SEED_ORDER = new Map(CATEGORY_SEED.map((c, i) => [c.id, i]));
  const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));
  const plainObj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

  function toMap(s) {
    const m = {};
    m['g:days'] = s.settings.expiringDays;
    m['g:store'] = { id: s.settings.storeId, name: s.settings.storeName };
    m['g:flip'] = s.settings.flipSides;
    m['o:stops'] = s.stops.map((x) => x.id);
    for (const st of s.stops) m['s:' + st.id] = { name: st.name, placed: st.placed };
    for (const c of s.categories) m['c:' + c.id] = { name: c.name, stopId: c.stopId };
    for (const [k, v] of Object.entries(s.areaMap)) m['m:' + k] = v;
    for (const [k, v] of Object.entries(s.aliases)) m['a:' + k] = v;
    for (const it of s.items) {
      m['i:' + it.id] = Object.assign(pick(it, ITEM_INFO), it.pack ? { pack: it.pack } : null);
      m['l:' + it.id] = pick(it, ITEM_LIST);
      m['k:' + it.id] = pick(it, ITEM_STOCK);
    }
    for (const x of s.meals) m['r:' + x.id] = Object.assign({ name: x.name, parts: x.parts }, x.steps ? { steps: x.steps } : null, x.pic ? { pic: x.pic } : null);
    return m;
  }

  function textMap(m) {
    const out = {};
    for (const k of Object.keys(m)) out[k] = JSON.stringify(m[k]);
    return out;
  }

  // Builds the app's data back out of records. Every phone puts things in the same order,
  // so the same records always give the same result. "own" holds this phone's own settings.
  function fromMap(t, own) {
    const ids = (p) => Object.keys(t).filter((k) => k.startsWith(p)).map((k) => k.slice(p.length));
    const byText = (p) => (a, b) => String(plainObj(t[p + a]).name || '').localeCompare(String(plainObj(t[p + b]).name || ''), 'en', { sensitivity: 'base' })
      || (a < b ? -1 : a > b ? 1 : 0);
    const store = plainObj(t['g:store']);
    const raw = {
      settings: Object.assign({}, own, { expiringDays: t['g:days'], storeId: store.id, storeName: store.name, flipSides: t['g:flip'] }),
      stops: [],
      areaMap: {},
      aliases: {},
      categories: [],
      items: [],
      meals: ids('r:').sort().map((id) => Object.assign({}, plainObj(t['r:' + id]), { id })),
    };
    // Areas in the saved walking order; any the order does not mention go at the end.
    const stopIds = ids('s:');
    const left = new Set(stopIds);
    const listed = [];
    for (const id of Array.isArray(t['o:stops']) ? t['o:stops'] : []) {
      if (left.delete(id)) listed.push(id);
    }
    for (const id of listed.concat(stopIds.filter((x) => left.has(x)).sort(byText('s:')))) {
      raw.stops.push(Object.assign({}, plainObj(t['s:' + id]), { id }));
    }
    const seedRank = (id) => (SEED_ORDER.has(id) ? SEED_ORDER.get(id) : 999);
    for (const id of ids('c:').sort((a, b) => seedRank(a) - seedRank(b) || byText('c:')(a, b))) {
      raw.categories.push(Object.assign({}, plainObj(t['c:' + id]), { id }));
    }
    for (const k of ids('m:')) raw.areaMap[k] = t['m:' + k];
    for (const k of ids('a:')) raw.aliases[k] = t['a:' + k];
    for (const id of ids('i:').sort()) {
      raw.items.push(Object.assign({}, plainObj(t['k:' + id]), plainObj(t['l:' + id]), plainObj(t['i:' + id]), { id }));
    }
    return normalize(raw);
  }

  // What this phone needs to remember about sharing. Saved together with the data.
  const offSync = (note = '') => ({ on: false, note });
  function cleanSync(raw) {
    if (!raw || typeof raw !== 'object') return offSync();
    if (!raw.on) return offSync(str(raw.note, 240));
    if (typeof raw.epoch !== 'string' || !raw.epoch || typeof raw.dev !== 'string' || !raw.dev) {
      return offSync('Sharing was turned off on this phone because its saved details could not be read. Turn it on again to rejoin.');
    }
    const whole = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : 0);
    return {
      on: true,
      note: '',
      epoch: raw.epoch, // names the shared copy this phone joined
      dev: raw.dev, // names this phone
      since: whole(raw.since), // how far through the other phones' changes this phone has read
      hi: whole(raw.hi), // the latest change time seen anywhere
      ts: plainObj(raw.ts), // record -> when it last changed
      dirty: plainObj(raw.dirty), // records changed here and not yet sent
      truth: plainObj(raw.truth), // record -> its contents
      last: typeof raw.last === 'string' ? raw.last : '',
    };
  }

  let sync = offSync();
  let view = {}; // each record as text, as it stood when the data was last saved or received
  let remoteCount = 0; // counts records taken in from other phones since the app was opened
  const remoteAt = new Map(); // record -> that count when it last arrived, so Undo can leave it alone

  let loadProblem = false;
  function load() {
    let raw = null;
    sync = offSync();
    view = {};
    try {
      raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        sync = cleanSync(parsed.sync);
        // Meals another phone shared before this one was updated are waiting in the shared records.
        if (sync.on && !Array.isArray(parsed.meals)) {
          parsed.meals = Object.keys(sync.truth).filter((k) => k.startsWith('r:')).map((k) => Object.assign({}, plainObj(sync.truth[k]), { id: k.slice(2) }));
        }
        // So are directions, which versions before 2.24 did not know about.
        if (sync.on) {
          for (const m of parsed.meals) {
            if (!m) continue;
            const t = plainObj(sync.truth['r:' + m.id]);
            if (!has(m, 'steps')) m.steps = t.steps;
            if (!has(m, 'pic')) m.pic = t.pic;
            // Recipe amounts came with 2.26. The same parts without them were left behind by an older version.
            const bare = (list) => JSON.stringify(list, (k, v) => (k === 'say' ? undefined : v));
            if (Array.isArray(m.parts) && Array.isArray(t.parts) && bare(m.parts) === bare(t.parts)) m.parts = t.parts;
          }
        }
        const s = normalize(parsed);
        if (sync.on) view = textMap(toMap(s));
        return s;
      }
    } catch (err) {
      // Keep a copy of anything unreadable so a later save cannot destroy it.
      try { if (raw) localStorage.setItem(STORAGE_KEY + '.unreadable', raw); } catch (e) { /* ignore */ }
      loadProblem = !!raw;
      sync = offSync();
      view = {};
    }
    return defaultState();
  }

  function save() {
    if (sync.on) noteLocal();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sync.on || sync.note ? Object.assign({}, state, { sync }) : state));
      return true;
    } catch (err) {
      toast('Could not save on this device. Check that website storage is allowed.');
      return false;
    }
  }

  let state = load();
  let tab = 'list';
  let stockFilter = 'all';
  let stockSearch = '';

  // A snapshot for Undo. It notes which shared copy it belongs to and how many records
  // had come in from other phones when it was taken.
  const snapshot = () => JSON.stringify(Object.assign({}, state, { mark: remoteCount, share: sync.on ? sync.epoch : '' }));
  function restore(snap) {
    let next;
    try {
      const raw = JSON.parse(snap);
      if ((raw.share || '') !== (sync.on ? sync.epoch : '')) {
        toast('That can no longer be undone, because sharing was switched on or off since.');
        return;
      }
      next = normalize(raw);
      // Undo reverses what was done on this phone. What another phone changed since then stays.
      if (sync.on && remoteCount > (raw.mark || 0)) next = keepRemote(next, raw.mark || 0);
    } catch (err) { return; }
    state = next;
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

  // Where an item is probably kept at home, from its name and where Kroger shelves it.
  // Stores number their freezer aisles too, so a numbered aisle alone settles nothing: it takes
  // a name that says frozen, or an aisle whose other items are mostly kept in the freezer.
  const FROZEN_NAME = /\b(?:frozen|ice cream|ice pops?|popsicles?|sorbet|gelato)\b/i;
  function guessHome(name, categoryId, spot, self) {
    const base = defaultLocation(categoryId);
    if (!spot) return base;
    if (/\b(?:frozen|freezer)\b/i.test(spot.area)) return 'freezer';
    if (!/^aisle\b/i.test(spot.area)) return base;
    if (/\bfrozen\b/i.test(spot.product)) return 'freezer';
    if (base !== 'freezer' || FROZEN_NAME.test(name + ' ' + spot.product)) return base;
    const stop = peekStop(spot.area, spot.number);
    const near = stop && stop.id ? state.items.filter((i) => i !== self && i.tracked && i.stopId === stop.id) : [];
    return near.filter((i) => i.location === 'freezer').length * 2 > near.length ? 'freezer' : 'pantry';
  }

  // Pantry, Fridge and Freezer buttons. "pick" is told which one was tapped.
  function homeButtons(label, now, pick) {
    const box = el('div', { class: 'segmented home-pick', role: 'group', 'aria-label': label });
    const draw = (loc) => box.replaceChildren(...LOCATIONS.map((l) => el('button', {
      type: 'button', text: l.name, 'aria-pressed': String(l.id === loc), dataset: { loc: l.id },
      onclick: () => { pick(l.id); draw(l.id); box.querySelector(`[data-loc="${l.id}"]`).focus({ preventScroll: true }); },
    })));
    draw(now);
    return box;
  }
  function setHome(id, loc) {
    const it = state.items.find((i) => i.id === id);
    if (it) commit(() => { it.location = loc; it.homeSet = true; });
  }
  const catById = (id) => state.categories.find((c) => c.id === id);
  const catName = (id) => (catById(id) || { name: 'Other' }).name;
  const stopById = (id) => state.stops.find((s) => s.id === id);
  const stopByName = (name) => state.stops.find((s) => sameText(s.name, name));
  const locName = (id) => (LOCATIONS.find((l) => l.id === id) || LOCATIONS[0]).name;
  const itemNamed = (name) => state.items.find((i) => sameText(i.name, name));
  const wasNamed = (it, name) => it.was.some((w) => sameText(w, name));
  // The item with this name, else the one that had it before taking Kroger's name.
  const findByName = (name) => itemNamed(name) || state.items.find((i) => wasNamed(i, name));
  // An earlier name leads to one item only: the latest to give it up.
  function rememberName(it, old) {
    for (const x of state.items) if (x !== it && wasNamed(x, old)) x.was = x.was.filter((w) => !sameText(w, old));
    it.was.unshift(old);
  }
  // What a search looks through: the name, the brand and any earlier names.
  const searchText = (i) => [i.name, i.brand, ...i.was].join(' ').toLowerCase();

  function newItem(p = {}) {
    const categoryId = p.categoryId || 'other';
    return {
      id: uid(),
      name: p.name || '',
      brand: '',
      categoryId,
      tracked: true,
      location: p.location || defaultLocation(categoryId),
      homeSet: false, // true once the place was picked or shown: the app stops guessing
      qty: num(p.qty),
      open: 0,
      unit: '',
      min: 0,
      asked: false,
      expiry: '',
      onList: !!p.onList,
      listQty: 1,
      inCart: false,
      auto: false,
      stopId: '',
      stopSource: '',
      kroger: null,
      choices: [],
      looked: '',
      codes: [],
      was: [],
      buyAs: '',
      pack: 0,
      bought: '',
      buys: 0,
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
    // The open package is the one that gets finished first.
    const gone = Math.max(0, Math.floor(it.qty - next + 1e-9));
    it.open = fitOpen(Math.max(0, it.open - gone), next);
    it.qty = next;
    syncLowStock(it);
  }

  function takeOffList(it) {
    it.onList = false;
    it.inCart = false;
    it.auto = false;
    it.listQty = 1;
  }

  // Notes a purchase: the day, and a count of the separate days the item was bought on.
  function markBought(it) {
    const today = toISO(new Date());
    if (it.bought !== today) it.buys = (it.buys || 0) + 1;
    it.bought = today;
  }

  // Puts an item the app already knows on the grocery list.
  function putOnList(it) {
    unfold('buy');
    it.onList = true;
    it.inCart = false;
    it.auto = false;
    it.listQty = isLow(it) ? needQty(it) : 1;
  }

  function expiringItems() {
    const days = state.settings.expiringDays;
    return state.items
      .filter((i) => i.tracked && i.qty > 0 && i.expiry && daysUntil(i.expiry) <= days)
      .sort((a, b) => a.expiry.localeCompare(b.expiry) || byName(a, b));
  }

  // ---------- Store areas ----------

  // The area an item is shown under: its own, or else its category's usual one.
  function effectiveStop(it) {
    if (it.stopId && stopById(it.stopId)) return it.stopId;
    const c = catById(it.categoryId);
    return c && c.stopId && stopById(c.stopId) ? c.stopId : '';
  }

  // Kroger names areas in fine detail ("PRODUCE TABLE 3", "BAKERY 2"). This gives the
  // name of the broader area to file one under, or null when the label says nothing
  // about where the item is ("GROCERY", or a display that gets moved around).
  function areaStopName(area, number) {
    const d = String(area || '').trim().toUpperCase();
    const m = /^AISLE\s+(\d+[A-Z]?)\b/.exec(d);
    if (m) return 'Aisle ' + m[1];
    if (/^(PRODUCE|FRUIT|VEGETABLE)/.test(d)) return 'Produce';
    if (/^BAKERY/.test(d)) return 'Bakery';
    if (/^DELI\s*\/\s*BAKE/.test(d)) return null;
    if (/^DELI/.test(d)) return 'Deli';
    if (/^(MEAT|PACKAGED MEAT)/.test(d)) return 'Meat';
    if (/^SEAFOOD/.test(d)) return 'Seafood';
    if (/^DAIRY/.test(d)) return 'Dairy';
    if (/^CHECKLANE/.test(d)) return 'Checkout';
    if (/^FRONT/.test(d)) return 'Front of store';
    if (/^(FUEL|ROLLING)/.test(d)) return null;
    if (!d || String(number) === '0') return null;
    return d.replace(/\s+\d+$/, '').toLowerCase().replace(/(^|[\s/-])([a-z])/g, (x, a, b) => a + b.toUpperCase()).slice(0, 40);
  }

  // Finds where a Kroger area belongs without changing anything: an existing area
  // ({ id }), one that would have to be created ({ name }), or null for nowhere.
  function peekStop(area, number) {
    if (Object.prototype.hasOwnProperty.call(state.areaMap, area)) {
      const id = state.areaMap[area];
      if (!id) return null;
      if (stopById(id)) return { id };
    }
    const name = areaStopName(area, number);
    if (!name) return null;
    const st = stopByName(name) || stopById(state.aliases[name.toLowerCase()]) || seedStop(name);
    return st ? { id: st.id } : { name };
  }

  // When no area is called "Produce" (say), use the area the Produce category points at.
  function seedStop(name) {
    const c = state.categories.find((x) => SEED_STOP[x.id] === name && x.stopId && stopById(x.stopId));
    return c ? stopById(c.stopId) : null;
  }

  // A new numbered aisle goes next to its neighbours; anything else goes to the end, marked for placing.
  function insertStop(name, placed) {
    const st = { id: uid(), name, placed: !!placed };
    const n = aisleNumber(name);
    if (n != null) {
      let below = -1, belowN = -Infinity, above = -1, aboveN = Infinity;
      state.stops.forEach((x, i) => {
        const m = aisleNumber(x.name);
        if (m == null) return;
        if (m < n && m > belowN) { belowN = m; below = i; }
        if (m > n && m < aboveN) { aboveN = m; above = i; }
      });
      if (below >= 0 || above >= 0) {
        st.placed = !!placed || state.stops[below >= 0 ? below : above].placed;
        state.stops.splice(below >= 0 ? below + 1 : above, 0, st);
        return st;
      }
    }
    state.stops.push(st);
    return st;
  }

  // Same as peekStop, but creates the area if needed and remembers the answer.
  function resolveStop(area, number) {
    const where = peekStop(area, number);
    if (!where) {
      state.areaMap[area] = '';
      return '';
    }
    const id = where.id || insertStop(where.name, false).id;
    state.areaMap[area] = id;
    return id;
  }

  function mergeStops(fromId, toId) {
    for (const c of state.categories) if (c.stopId === fromId) c.stopId = toId;
    for (const it of state.items) if (it.stopId === fromId) it.stopId = toId;
    for (const k of Object.keys(state.areaMap)) if (state.areaMap[k] === fromId) state.areaMap[k] = toId;
    for (const k of Object.keys(state.aliases)) if (state.aliases[k] === fromId) state.aliases[k] = toId;
    const from = stopById(fromId);
    if (from) state.aliases[from.name.toLowerCase()] = toId; // later lookups for the old name land in the combined area
    state.stops = state.stops.filter((s) => s.id !== fromId);
  }

  function deleteStop(id) {
    for (const c of state.categories) if (c.stopId === id) c.stopId = '';
    for (const it of state.items) {
      if (it.stopId === id) { it.stopId = ''; it.stopSource = ''; it.kroger = null; }
    }
    for (const k of Object.keys(state.areaMap)) if (state.areaMap[k] === id) delete state.areaMap[k];
    for (const k of Object.keys(state.aliases)) if (state.aliases[k] === id) delete state.aliases[k];
    state.stops = state.stops.filter((s) => s.id !== id);
  }

  // ---------- Kroger lookup ----------

  function getRelay() {
    try {
      const r = JSON.parse(localStorage.getItem(RELAY_KEY) || '{}') || {};
      return { url: str(r.url, 200), key: typeof r.key === 'string' ? r.key.slice(0, 200) : '' };
    } catch (err) {
      return { url: '', key: '' };
    }
  }
  const lookupReady = () => {
    const r = getRelay();
    return !!(r.url && r.key && state.settings.storeId);
  };

  function relayError(code, message) {
    const e = new Error(message);
    e.code = code;
    return e;
  }

  const RELAY_CODES = ['epoch', 'nodb', 'connect', 'refused', 'turned', 'unsure', 'noai', 'spent', 'busy'];
  async function relay(path, params, override, body, keepalive, wait = 15000) {
    const r = override || getRelay();
    if (!r.url || !r.key) throw relayError('setup', 'The Kroger lookup is not set up yet.');
    let target;
    try {
      target = new URL(r.url.replace(/\/+$/, '') + path);
    } catch (err) {
      throw relayError('setup', 'The relay address is not a valid web address.');
    }
    for (const [k, v] of Object.entries(params || {})) target.searchParams.set(k, v);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), wait);
    let res;
    try {
      const init = { headers: { 'x-app-key': r.key }, signal: ctrl.signal, cache: 'no-store' };
      if (body) {
        init.method = 'POST';
        init.headers['content-type'] = 'application/json';
        init.body = JSON.stringify(body);
        // Lets a small request finish even when the app is closed straight afterwards.
        if (keepalive && init.body.length < 20000) init.keepalive = true;
      }
      res = await fetch(target, init);
    } catch (err) {
      throw relayError('network', 'Could not reach the relay. Check the address and your connection.');
    } finally {
      clearTimeout(timer);
    }
    let data = null;
    try { data = await res.json(); } catch (err) { /* not JSON */ }
    if (res.status === 401) throw relayError('key', 'The relay did not accept the passcode.');
    if (!res.ok || !data) {
      const e = relayError(data && RELAY_CODES.includes(data.code) ? data.code : 'server',
        (data && typeof data.error === 'string' && data.error.slice(0, 160)) || `The relay answered with an error (${res.status}).`);
      e.status = res.status;
      throw e;
    }
    return data;
  }

  // Sorts Kroger's matches for a name into areas and decides whether one clearly wins.
  function analyze(products) {
    const groups = [];
    let located = 0;
    for (const p of Array.isArray(products) ? products : []) {
      let spot = null;
      let where = null;
      for (const loc of (p && Array.isArray(p.locations) ? p.locations : [])) {
        const candidate = cleanSpot({ ...loc, product: p.name, upc: p.upc });
        const w = candidate && peekStop(candidate.area, candidate.number);
        if (w) { spot = candidate; where = w; break; }
      }
      if (!spot) continue;
      located++;
      const key = where.id ? 'id:' + where.id : 'name:' + where.name.toLowerCase();
      let g = groups.find((x) => x.key === key);
      if (!g) {
        spot.label = where.id ? stopById(where.id).name : where.name;
        g = { key, count: 0, spot };
        groups.push(g);
      }
      g.count++;
    }
    groups.sort((a, b) => b.count - a.count); // ties keep Kroger's own order, best match first
    const clear = groups.length === 1 || (groups.length > 1 && groups[0].count / located >= 0.6);
    return { groups, located, clear };
  }

  function applySpot(it, spot) {
    const stopId = resolveStop(spot.area, spot.number);
    if (!stopId) return false;
    it.stopId = stopId;
    it.stopSource = 'kroger';
    it.kroger = { ...spot, at: toISO(new Date()), label: '' };
    it.choices = [];
    if (!it.homeSet) it.location = guessHome(it.name, it.categoryId, it.kroger, it);
    return true;
  }

  async function fetchMatches(name) {
    if (!state.settings.storeId) throw relayError('setup', 'Choose your store under Setup first.');
    const data = await relay('/products', { term: searchWords(splitSize(name).name), loc: state.settings.storeId, limit: '10' });
    const products = Array.isArray(data.products) ? data.products : [];
    return { ...analyze(products.slice(0, 8)), products };
  }

  // A list from the Kroger app gives a product's full name and its size, but not its number.
  // "Classic Hummus - 8 oz" is the name Classic Hummus and the size 8 oz.
  function splitSize(text) {
    const cut = text.lastIndexOf(' - ');
    const size = cut > 0 ? text.slice(cut + 3).trim() : '';
    return /^[\d.]/.test(size) && size.length <= 40 && /[a-z]/i.test(size) ? { name: text.slice(0, cut).trim(), size } : { name: text.trim(), size: '' };
  }
  const bareText = (v) => String(v || '').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f\u00ae\u2122\u00a9\u2020\u2021'\u2019]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9%./]+/g, ' ').trim();
  const bareSize = (v) => bareText(v).replace(/(\d)([a-z])/g, '$1 $2')
    .replace(/\b(?:ounces?|oz\.)(?= |$)/g, 'oz').replace(/\b(?:pounds?|lbs)\b/g, 'lb').replace(/\bcount\b/g, 'ct').replace(/\bgallons?\b/g, 'gal').replace(/\bfluid\b/g, 'fl');

  // The one product with exactly this name and size, or null: a near miss is left for a person.
  function exactProduct(name, size, products) {
    const said = splitSize(name);
    const wantSize = bareSize(size || said.size);
    const names = [bareText(said.name), bareText(name)];
    if (!wantSize && names[0].split(' ').length < 3) return null; // "Milk" could be any milk
    const found = [...new Map(products.filter((p) => goodProduct(p) && names.includes(bareText(p.name))).map((p) => [p.upc, p])).values()];
    const fits = wantSize ? found.filter((p) => p.size && bareSize(p.size) === wantSize) : found;
    if (fits.length === 1) return fits[0];
    return !fits.length && found.length === 1 && !found[0].size ? found[0] : null;
  }

  // Ties an item to a product: its picture, price, barcode, brand and shelf. When the product is
  // already kept under another name, the new line becomes that item. Returns the item that stays.
  function adoptProduct(it, p) {
    const code = productCode(p);
    const owner = code ? findByCode(code) : null;
    notePrice(p.upc, p);
    const unused = !it.codes.length && !it.buys && !it.min && !(it.qty > 0) && !state.meals.some((m) => m.parts.some((x) => x.item === it.id));
    if (owner && owner !== it && unused) {
      if (it.onList && owner.onList && !owner.inCart) owner.listQty = Math.max(owner.listQty, it.listQty);
      absorbItem(owner, it);
      rememberName(owner, it.name);
      state.items = state.items.filter((i) => i !== it);
      owner.was = cleanWas(owner.was, owner.name);
      owner.buyAs = p.upc;
      return owner;
    }
    it.buyAs = p.upc;
    if (code && !owner) attachCode(it, code, p);
    else {
      noteBrand(it, p);
      const spot = it.stopSource !== 'manual' ? productSpot(p) : null;
      if (spot && applySpot(it, spot)) it.looked = toISO(new Date());
    }
    return it;
  }

  // Items on the list that look like Kroger's own names but are not tied to a product yet are
  // searched for once. A name with no exact match is tried again after a week.
  const TRIED_KEY = 'kitchen.tried.v1'; // on this device only
  const TRY_AGAIN = 7 * 24 * 3600 * 1000;
  const importSizes = new Map(); // item id -> the size its line gave
  const matching = new Set();
  let matchRetry = 0;
  const tried = (() => { try { const v = JSON.parse(localStorage.getItem(TRIED_KEY)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (err) { return {}; } })();
  const triedKey = (it) => state.settings.storeId + ':' + it.id + ':' + bareText(it.name).slice(0, 60);
  const wasTried = (it) => Date.now() - (Number(tried[triedKey(it)]) || 0) < TRY_AGAIN;
  function noteTried(it) {
    for (const k of Object.keys(tried)) if (!(Date.now() - tried[k] < TRY_AGAIN)) delete tried[k];
    tried[triedKey(it)] = Date.now();
    try { localStorage.setItem(TRIED_KEY, JSON.stringify(tried)); } catch (err) { /* it is only tried again */ }
  }
  const looksLikeKroger = (it) => importSizes.has(it.id) || !!splitSize(it.name).size || /[\u00ae\u2122]/.test(it.name) || it.name.trim().split(/\s+/).length >= 4;

  function matchList() {
    if (!lookupReady() || document.hidden || Date.now() < matchRetry) return;
    for (const { id } of state.items.filter((i) => i.onList && !i.inCart && !productOf(i) && !matching.has(i.id) && looksLikeKroger(i) && !wasTried(i))) {
      matching.add(id);
      chain = chain.then(async () => {
        try {
          if (Date.now() < matchRetry) return;
          const it = state.items.find((i) => i.id === id);
          if (it && it.onList && !productOf(it)) await lookupItem(id, true);
        } catch (err) {
          matchRetry = Date.now() + 60000; // no signal: the list works without it
        } finally {
          matching.delete(id);
        }
      });
    }
  }

  // Looks one item up and files it. Returns 'set', 'choose', 'none' or 'skip'.
  // With "forProduct" only its product is wanted: where it is filed already stays as it is.
  async function lookupItem(id, forProduct) {
    let it = state.items.find((i) => i.id === id);
    if (!it || (it.stopSource === 'manual' && !forProduct)) return 'skip';
    const result = await fetchMatches(it.name);
    it = state.items.find((i) => i.id === id); // the data may have been replaced while waiting
    if (!it || (it.stopSource === 'manual' && !forProduct)) return 'skip';
    let outcome = 'none';
    if (!productOf(it)) {
      const p = exactProduct(it.name, importSizes.get(id), result.products);
      noteTried(it);
      if (p) it = adoptProduct(it, p);
      if (p && it.stopSource === 'kroger' && it.kroger && it.kroger.upc === p.upc) {
        save();
        render();
        return 'set';
      }
    }
    if (it.stopSource === 'manual') { save(); render(); return 'skip'; }
    it.looked = toISO(new Date());
    if (forProduct && it.stopId) {
      outcome = 'set';
    } else if (result.groups.length && result.clear) {
      outcome = applySpot(it, result.groups[0].spot) ? 'set' : 'none';
    } else if (result.groups.length) {
      it.choices = result.groups.slice(0, 4).map((g) => g.spot);
      outcome = 'choose';
    }
    save();
    render();
    return outcome;
  }

  // Lookups run one at a time, in the background, so adding items is never held up.
  let chain = Promise.resolve();
  let lookupWarned = false;
  function queueLookup(id, quiet) {
    if (!lookupReady()) return;
    chain = chain.then(async () => {
      try {
        const outcome = await lookupItem(id);
        const it = state.items.find((i) => i.id === id);
        const undoShowing = !$('#toast').hidden && !!$('#toast .toast-undo');
        if (outcome === 'set' && it && !undoShowing && !quiet) toast(`${it.name}: ${stopById(it.stopId).name}`);
      } catch (err) {
        if (!lookupWarned) {
          lookupWarned = true;
          toast('Aisle lookup failed. ' + err.message);
        }
      }
    });
  }

  // For an item whose barcode is known: files it at that exact product's shelf spot.
  // When Kroger has no spot for the product at this store, it falls back to a search by name.
  function queueProductLookup(id, code) {
    if (!lookupReady()) return;
    chain = chain.then(async () => {
      try {
        const product = await fetchProduct(code);
        const it = state.items.find((i) => i.id === id); // the data may have been replaced while waiting
        if (!it) return;
        const branded = noteBrand(it, product);
        const byHand = it.stopSource === 'manual';
        const spot = product && !byHand ? productSpot(product) : null;
        if (spot && applySpot(it, spot)) {
          it.looked = toISO(new Date());
          save();
          render();
          return;
        }
        if (branded) {
          save();
          render();
        }
        if (!byHand && !it.stopId && !it.choices.length && !it.looked) await lookupItem(id);
      } catch (err) {
        if (!lookupWarned) {
          lookupWarned = true;
          toast('Aisle lookup failed. ' + err.message);
        }
      }
    });
  }

  let bulkRunning = false;
  function lookupAll() {
    if (bulkRunning) return;
    if (!lookupReady()) { setProgress('Set up the relay and choose your store first.'); return; }
    const ids = state.items.filter((i) => !i.stopId && !i.choices.length && !i.looked).map((i) => i.id);
    if (!ids.length) { setProgress('Every item has already been checked.'); return; }
    bulkRunning = true;
    $('#lookup-all').disabled = true;
    chain = chain.then(async () => {
      const tally = { set: 0, choose: 0, none: 0, skip: 0 };
      let problem = '';
      for (let i = 0; i < ids.length; i++) {
        setProgress(`Looking up ${i + 1} of ${ids.length}...`);
        try {
          tally[await lookupItem(ids[i])]++;
        } catch (err) {
          problem = err.message;
          break;
        }
      }
      bulkRunning = false;
      $('#lookup-all').disabled = false;
      const parts = [`${tally.set} filed`, `${tally.choose} need you to choose`, `${tally.none} not found`];
      setProgress((problem ? 'Stopped early. ' + problem + ' ' : 'Done. ') + parts.join(', ') + '.');
    });
  }
  // Aisles differ from store to store, so a change of store drops everything Kroger filed.
  function forgetLookups() {
    for (const it of state.items) {
      if (it.stopSource === 'kroger') { it.stopId = ''; it.stopSource = ''; it.kroger = null; }
      it.choices = [];
      it.looked = '';
    }
    state.areaMap = {};
  }
  function setProgress(text) {
    const p = $('#lookup-progress');
    p.textContent = text;
    p.hidden = !text;
  }

  // Kroger gives left and right for one walking direction; the setting swaps them for the other.
  function sideWord(k) {
    if (!k || !k.side) return '';
    return (k.side === 'L') !== !!state.settings.flipSides ? 'left' : 'right';
  }
  function spotText(k) {
    const bits = [k.area];
    const side = sideWord(k);
    if (side) bits.push(side + ' side');
    if (k.bay) bits.push('bay ' + k.bay);
    return bits.join(', ');
  }
  // Short form for a list row: "Left · Bay 12". Empty unless Kroger filed the item.
  function shelfText(it) {
    if (it.stopSource !== 'kroger' || !it.kroger) return '';
    const side = sideWord(it.kroger);
    const bits = [];
    if (side) bits.push(side[0].toUpperCase() + side.slice(1));
    if (it.kroger.bay) bits.push('Bay ' + it.kroger.bay);
    return bits.join(' \u00b7 ');
  }

  // ---------- Barcodes ----------

  const onlyDigits = (v) => String(v == null ? '' : v).replace(/\D/g, '');

  // The last digit of a product barcode is worked out from the others. This recomputes it.
  function checkDigit(body) {
    let sum = 0;
    for (let i = body.length - 1, w = 3; i >= 0; i--, w = 4 - w) sum += (body.charCodeAt(i) - 48) * w;
    return String((10 - (sum % 10)) % 10);
  }
  const validCode = (c) => checkDigit(c.slice(0, -1)) === c.slice(-1);

  // Small packages carry a squeezed 8-digit code (UPC-E). This restores the full 12 digits.
  function expandUpcE(c) {
    const d = c.slice(1, 7);
    let body;
    if (d[5] <= '2') body = d.slice(0, 2) + d[5] + '0000' + d.slice(2, 5);
    else if (d[5] === '3') body = d.slice(0, 3) + '00000' + d.slice(3, 5);
    else if (d[5] === '4') body = d.slice(0, 4) + '00000' + d[4];
    else body = d.slice(0, 5) + '0000' + d[5];
    return c[0] + body + c[7];
  }

  // Gives every way of reading the same barcode one spelling, 14 digits long.
  // Returns null for anything that is not a valid product barcode.
  function canonCode(raw, format) {
    let c = onlyDigits(raw);
    const fmt = String(format || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (c.length === 8 && fmt !== 'EAN8' && /^[01]/.test(c)) {
      const full = expandUpcE(c);
      if (validCode(full)) c = full;
      else if (fmt === 'UPCE') return null;
    }
    if (![8, 12, 13, 14].includes(c.length) || !validCode(c)) return null;
    c = c.padStart(14, '0');
    if (/^0+$/.test(c)) return null;
    // Labels printed at the meat or deli counter carry the price inside the barcode.
    // Dropping the price part lets the next package of the same thing be recognised.
    if (c.startsWith('002')) c = c.slice(0, 8) + '000000';
    return c;
  }

  const findByCode = (code) => state.items.find((i) => i.codes.includes(code));

  // Kroger numbers a product by its barcode without the last (check) digit, padded to
  // 13 digits. The second spelling keeps that digit, in case a product is filed that way.
  async function fetchProduct(code) {
    for (const id of [code.slice(0, 13), code.slice(1)]) {
      let data;
      try {
        data = await relay('/product', { id, loc: state.settings.storeId });
      } catch (err) {
        if (/Unknown address/.test(err.message)) throw relayError('old', 'The relay on Cloudflare needs the new relay file before it can look up barcodes.');
        throw err;
      }
      if (data && data.product && data.product.name) {
        notePrice(code.slice(0, 13), data.product); // so the list need not ask again
        return data.product;
      }
    }
    notePrice(code.slice(0, 13), null);
    return null;
  }

  // The first shelf location of a product that can be filed under a store area.
  function productSpot(p) {
    for (const loc of (p && Array.isArray(p.locations) ? p.locations : [])) {
      const spot = cleanSpot({ ...loc, product: p.name, upc: p.upc });
      if (spot && peekStop(spot.area, spot.number)) return spot;
    }
    return null;
  }

  // Kroger's rules: a product's name is used exactly as Kroger gives it, never shortened.
  // Typing a name of your own over it is fine.
  const krogerName = (p) => str(p.name, NAME_MAX);

  // Kroger's search takes at most 8 words.
  const searchWords = (name) => name.replace(/[\u00ae\u2122\u00a9]/g, '').trim().split(/\s+/).slice(0, 8).join(' ').slice(0, 80);

  const wordsOf = (text) => String(text).toLowerCase().replace(/[^a-z0-9%]+/g, ' ').split(' ').filter(Boolean)
    .map((w) => (w.length > 3 ? w.replace(/(es|s)$/, '') : w));

  // Items you already have that a scanned product could be: every word of the item's
  // name appears in the product's name, or the name contains what was typed.
  function itemsLike(productName, typed) {
    const have = new Set(wordsOf(productName));
    const q = String(typed || '').trim().toLowerCase();
    const scored = [];
    for (const it of state.items) {
      const names = [it.name, ...it.was];
      const fits = names.map(wordsOf).filter((x) => x.length > 0 && x.every((y) => have.has(y)));
      const w = fits.sort((a, b) => b.length - a.length)[0] || [];
      const inProduct = w.length > 0;
      const inTyped = q.length >= 2 && names.some((n) => n.toLowerCase().includes(q));
      if (inProduct || inTyped) scored.push({ it, score: (inTyped ? 100 : 0) + w.length });
    }
    return scored.sort((a, b) => b.score - a.score || byName(a.it, b.it)).slice(0, 4).map((x) => x.it);
  }

  // Remembers a barcode on an item and, if Kroger said where the product is, files the item there.
  function attachCode(it, code, product) {
    if (it.codes.length < 20) it.codes.push(code);
    noteBrand(it, product);
    const spot = product && it.stopSource !== 'manual' ? productSpot(product) : null;
    if (spot && applySpot(it, spot)) it.looked = toISO(new Date());
    return it;
  }

  // The section picked at the top of Inventory: scans made from there go into it.
  const scanInto = () => (tab === 'stock' && stockFilter !== 'all' ? stockFilter : '');

  // What one scan does to an item, by the scanner's current setting. Returns the line to show.
  function applyScan(it) {
    if (scan.mode === 'in') {
      it.tracked = true;
      markBought(it);
      // An item has one place, so one that is still in stock elsewhere is not moved.
      const into = scanInto();
      if (into && it.qty <= 0) it.location = into;
      const elsewhere = into && it.location !== into ? `, still kept in the ${locName(it.location).toLowerCase()}` : '';
      setQty(it, it.qty + 1);
      it.homeSet = true; // its place is shown below the scan
      scan.home = it.id;
      return `${it.name}: ${amountText(it)} in stock now${elsewhere}`;
    }
    if (scan.mode === 'out') {
      if (!it.tracked || it.qty <= 0) return `${it.name}: none in stock to use`;
      const wasOnList = it.onList;
      keepLoose(it, it.qty - 1);
      setQty(it, Math.max(0, it.qty - 1));
      return `${it.name}: ${amountText(it)} left` + (!wasOnList && it.onList ? ', added to your list' : '');
    }
    if (it.onList) return `${it.name} is already on your list`;
    putOnList(it);
    return `${it.name}: added to your list`;
  }

  // ----- The scanner -----

  const scan = { open: false, run: 0, mode: 'list', stream: null, timer: 0, busy: false, paused: false, last: '', lastAt: 0, shown: '', home: '', read: null, canvas: null, ctx: null };

  // Loads the bundled barcode reader the first time the scanner is opened.
  let readerLoading = null;
  function loadReader() {
    if (!readerLoading) {
      readerLoading = new Promise((resolve, reject) => {
        const tagEl = el('script', { src: 'zxing-reader.js?v=' + READER_VERSION });
        tagEl.onload = resolve;
        tagEl.onerror = () => reject(new Error('reader'));
        document.head.append(tagEl);
      }).then(async () => {
        const Z = window.ZXingWASM;
        // The reader's engine file is fetched from this site, never from an outside server.
        await Z.prepareZXingModule({
          overrides: { locateFile: (file) => (/\.wasm$/.test(file) ? 'zxing_reader.wasm?v=' + READER_VERSION : file) },
          fireImmediately: true,
        });
        const options = { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'], tryHarder: true, maxNumberOfSymbols: 1 };
        const read = async (imageData) => (await Z.readBarcodes(imageData, options)).filter((r) => r.isValid !== false && r.text);
        // Invite codes are read with the same engine, looking for a different kind of code.
        const square = { formats: ['QRCode'], tryHarder: true, maxNumberOfSymbols: 1 };
        read.qr = async (imageData) => (await Z.readBarcodes(imageData, square)).filter((r) => r.isValid !== false && r.text);
        return read;
      });
      readerLoading.catch(() => { readerLoading = null; });
    }
    return readerLoading;
  }

  async function startCamera() {
    stopCamera();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocamera');
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
    });
    if (!scan.open || document.hidden) { stream.getTracks().forEach((t) => t.stop()); return; }
    scan.stream = stream;
    const v = $('#scan-video');
    v.srcObject = stream;
    try { await v.play(); } catch (err) { /* the autoplay attribute covers it */ }
  }
  function stopCamera() {
    if (scan.stream) scan.stream.getTracks().forEach((t) => t.stop());
    scan.stream = null;
    $('#scan-video').srcObject = null;
  }
  function cameraProblem(err) {
    const n = err && err.name;
    if (n === 'NotAllowedError' || n === 'SecurityError') return 'Camera access was refused. Allow the camera for this site in Safari\u2019s settings, or type the number below.';
    if (n === 'NotFoundError' || n === 'OverconstrainedError' || (err && err.message === 'nocamera')) return 'No camera is available here. Type the number below.';
    return 'The camera could not start. Close the scanner and try again, or type the number below.';
  }

  // After a scan adds to the stock: where that item is kept.
  function drawScanHome() {
    const box = $('#scan-home');
    const it = scan.open && scan.home ? state.items.find((i) => i.id === scan.home && i.tracked) : null;
    box.hidden = !it;
    if (!it) { box.replaceChildren(); return; }
    const on = box.querySelector('[aria-pressed="true"]');
    if (box.dataset.id === it.id && on && on.dataset.loc === it.location) return;
    box.dataset.id = it.id;
    box.replaceChildren(el('p', { class: 'keep-q' }, 'Where do you keep ', el('b', { text: it.name }), '?'),
      homeButtons('Where to keep ' + it.name, it.location, (loc) => setHome(it.id, loc)));
  }

  function setScanMode(mode) {
    scan.home = '';
    drawScanHome();
    scan.mode = mode;
    $('#scan-into').hidden = mode !== 'in' || !scanInto();
    $('#scan-into').textContent = scanInto() ? `Adding to: ${locName(scanInto())}` : '';
    $$('#scan-mode button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  }
  function setScanStatus(text, undoSnap, it) {
    const p = $('#scan-status');
    const pic = it ? itemPicture(it, 'pic-scan') : null;
    if (pic) pic.onclick = () => showPicture(pic, it.name, it.brand);
    p.replaceChildren(...(pic ? [pic] : []), el('span', { text }));
    if (undoSnap) {
      p.append(el('button', { class: 'btn small', type: 'button', text: 'Undo', onclick: () => {
        const cur = keep && keep.host === '#scan-keep' ? keepItem() : null;
        const kept = cur && cur.min > 0 ? { id: cur.id, min: cur.min } : null;
        keep = null;
        scan.home = '';
        restore(undoSnap);
        // A keep-on-hand number that was just set outlives the undone scan.
        const back = kept ? state.items.find((i) => i.id === kept.id) : null;
        if (back && back.tracked) commit(() => { back.min = kept.min; back.asked = true; syncLowStock(back); });
        scan.shown = '';
        // The barcode is often still in front of the camera. It stays ignored until it has
        // been out of view for a moment, or the scan would be redone straight away.
        scan.lastAt = Date.now();
        setScanStatus('Undone.');
      } }));
    }
  }
  function logScan(text) {
    const log = $('#scan-log');
    log.prepend(el('li', { text }));
    while (log.children.length > 4) log.lastChild.remove();
  }

  // A short tone and a flash confirm a read. Sound has to be switched on from a tap on an iPhone.
  let sound = null;
  function wakeSound() {
    try {
      sound = sound || new (window.AudioContext || window.webkitAudioContext)();
      if (sound.state === 'suspended') sound.resume();
    } catch (err) {
      sound = null;
    }
  }
  function scanFeedback() {
    const view = $('#scan-view');
    view.classList.remove('hit');
    void view.offsetWidth; // restarts the flash
    view.classList.add('hit');
    try {
      if (!sound) return;
      const tone = sound.createOscillator();
      const gain = sound.createGain();
      tone.frequency.value = 1100;
      gain.gain.value = 0.06;
      tone.connect(gain);
      gain.connect(sound.destination);
      tone.start();
      tone.stop(sound.currentTime + 0.08);
    } catch (err) { /* sound is optional */ }
  }

  async function openScanner(mode) {
    closeKeep();
    scan.open = true;
    scan.run += 1;
    // Opened from the item form, a scan only fills in that form: no list or stock choices.
    const linking = mode === 'link';
    $('#scan-title').textContent = linking ? 'Link a barcode' : 'Scan a barcode';
    $('#scan-close').textContent = linking ? 'Cancel' : 'Done';
    $('#scan-mode').hidden = linking;
    scan.paused = false;
    scan.last = '';
    scan.shown = '';
    $('#scan-log').replaceChildren();
    $('#scan-code').value = '';
    setScanMode(mode);
    setScanStatus('Starting the camera...');
    wakeSound();
    $('#scan-dialog').showModal();
    const reader = loadReader();
    reader.catch(() => {});
    try {
      await startCamera();
    } catch (err) {
      if (scan.open) setScanStatus(cameraProblem(err));
      return;
    }
    try {
      scan.read = await reader;
    } catch (err) {
      if (scan.open) setScanStatus('The barcode reader could not load. Check your connection and reopen the scanner, or type the number below.');
      return;
    }
    if (!scan.open) return;
    setScanStatus('Point the camera at a barcode.');
    clearTimeout(scan.timer);
    scanTick();
  }

  // Looks at the camera picture several times a second.
  async function scanTick() {
    if (!scan.open) return;
    const v = $('#scan-video');
    if (!scan.busy && !scan.paused && scan.stream && scan.read && v.readyState >= 2 && v.videoWidth) {
      scan.busy = true;
      try {
        if (!scan.canvas) {
          scan.canvas = document.createElement('canvas');
          scan.ctx = scan.canvas.getContext('2d', { willReadFrequently: true });
        }
        // Only the middle band of the picture is read, where the guide box is: less to search.
        const sw = Math.round(v.videoWidth * 0.9);
        const sh = Math.round(v.videoHeight * 0.5);
        const scale = Math.min(1, 960 / sw);
        scan.canvas.width = Math.max(1, Math.round(sw * scale));
        scan.canvas.height = Math.max(1, Math.round(sh * scale));
        scan.ctx.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, scan.canvas.width, scan.canvas.height);
        const found = await scan.read(scan.ctx.getImageData(0, 0, scan.canvas.width, scan.canvas.height));
        if (found.length) await seenCode(found[0].text, found[0].format);
      } catch (err) { /* a bad frame: the next one will do */ }
      scan.busy = false;
    }
    if (scan.open) scan.timer = setTimeout(scanTick, 140);
  }

  // A barcode stays in view for many frames, so the same one is not taken again
  // until it has been out of sight for a couple of seconds.
  async function seenCode(raw, format) {
    const code = canonCode(raw, format);
    if (!code) return;
    const now = Date.now();
    if (code === scan.last && now - scan.lastAt < 2500) {
      scan.lastAt = now;
      return;
    }
    await takeCode(code);
  }

  async function takeCode(code) {
    scan.last = code;
    scan.lastAt = Date.now();
    scan.paused = true;
    try {
      await handleCode(code);
    } finally {
      scan.paused = false;
      scan.lastAt = Date.now();
    }
  }

  async function handleCode(code) {
    if (scan.mode === 'link') return linkCode(code);
    const snap = snapshot();
    let it = findByCode(code);
    let fresh = false;
    const answer = {};
    closeKeep();
    scan.home = '';
    drawScanHome();
    scanFeedback();
    if (!it) {
      let product = null;
      let problem = '';
      if (lookupReady()) {
        setScanStatus('Looking it up...');
        try { product = await fetchProduct(code); } catch (err) { problem = err.message; }
      }
      if (!scan.open) return;
      it = await identify(code, product, problem, answer);
      if (!it) {
        setScanStatus('Skipped. Nothing was saved.');
        return;
      }
      fresh = true;
      if (answer.old && product && it.codes.length === 1) {
        save();
        await offerName(it, product);
      }
    }
    const wasOnList = it.onList;
    let text = applyScan(it);
    if (answer.kept) {
      // A keep-on-hand number given on the New barcode screen applies straight away.
      syncLowStock(it);
      if (!wasOnList && it.onList && !text.includes('your list')) text += ', added to your list';
    }
    save();
    render();
    if (scan.shown) logScan(scan.shown);
    scan.shown = text;
    setScanStatus(text, snap, it);
    askKeep(it, '#scan-keep');
    if (fresh && !it.stopId && !it.looked) queueLookup(it.id);
  }

  // A new barcode was linked to an item that already had a name: offers Kroger's name for it.
  async function offerName(it, product) {
    const n = krogerName(product);
    if (!n || itemNamed(n)) return;
    const old = it.name;
    const answer = await choiceDialog('Use Kroger\u2019s name?',
      `You call this item \u201c${old}\u201d. Tap Kroger\u2019s name to use it instead.`,
      [['kroger', n, `Typing \u201c${old}\u201d will still find it.`]], 'Keep my name');
    // Checked again: another phone may have changed things while the question was open.
    if (answer !== 'kroger' || itemNamed(n)) return;
    rememberName(it, it.name);
    it.was = cleanWas(it.was, n);
    it.name = n;
  }

  async function manualCode(e) {
    e.preventDefault();
    if (scan.paused) return;
    const code = canonCode($('#scan-code').value);
    if (!code) {
      setScanStatus('That is not a valid barcode number. Check the digits and try again.');
      return;
    }
    $('#scan-code').value = '';
    $('#scan-code').blur();
    await takeCode(code);
  }

  // Asks what a barcode that has not been seen before is.
  // Resolves with the item it now belongs to, or null if skipped.
  function identify(code, product, problem, answer = {}) {
    return new Promise((resolve) => {
      const d = $('#identify-dialog');
      let result = null;
      $('#i-product').textContent = product
        ? `Kroger lists it as \u201c${str(product.name, NAME_MAX)}\u201d${product.size ? ', ' + str(product.size, 20) : ''}.`
        : problem ? `It could not be looked up. ${problem}`
        : lookupReady() ? 'Kroger does not list this barcode at your store.'
        : 'The Kroger lookup is not set up, so the app cannot name it.';
      $('#i-name').value = product ? krogerName(product) : '';
      putPicture('#i-pic', product ? picture('new', [product.upc, ...picIds(code)], 'pic-mid') : null);
      $('#i-keep').value = '';
      showError('#i-error', '');
      const link = (it) => {
        const k = clampInt($('#i-keep').value, 0, KEEP_MAX, 0);
        if (k > 0) {
          it.min = k;
          it.asked = true;
          it.tracked = true; // a number to keep on hand only works for a counted item
          answer.kept = true;
        }
        result = attachCode(it, code, product);
        d.close();
      };
      const linkOld = (it) => { answer.old = true; link(it); };
      const drawMatches = () => {
        const list = itemsLike(product ? product.name : '', $('#i-name').value);
        $('#i-matches').replaceChildren(...list.map((it) => el('button', { class: 'btn option', type: 'button', onclick: () => linkOld(it) },
          el('span', { text: 'Same as ' + it.name }),
          el('small', { text: catName(it.categoryId) }))));
      };
      $('#i-name').oninput = drawMatches;
      $('#identify-form').onsubmit = (e) => {
        e.preventDefault();
        const name = str($('#i-name').value, NAME_MAX);
        if (!name) return showError('#i-error', 'Enter a name, or pick one of your items.');
        const existing = itemNamed(name);
        if (existing) return linkOld(existing);
        let categoryId = suggestCategory(name);
        if (categoryId === 'other' && product) categoryId = suggestCategory(product.name);
        const it = newItem({ name, categoryId });
        it.asked = true; // the question was on this screen
        state.items.push(it);
        link(it);
      };
      $('#i-skip').onclick = () => d.close();
      d.addEventListener('close', () => resolve(result), { once: true });
      drawMatches();
      d.showModal();
    });
  }

  // ----- Brand and product pictures -----

  // The maker of a product found by its barcode. A brand typed in by hand is left alone.
  function noteBrand(it, product) {
    const b = product ? tidyText(product.brand, 40) : '';
    if (!b || it.brand) return false;
    it.brand = b;
    return true;
  }
  // The brand as shown under an item's name; left out when the name already says it.
  const brandText = (it) => (it.brand && !plainText(it.name).includes(plainText(it.brand)) ? it.brand : '');

  // One catch-up after updating: brands for barcodes that were saved before the app kept them.
  function fillBrands() {
    if (state.settings.brandsFilled || !lookupReady()) return;
    const todo = state.items.filter((i) => !i.brand && i.codes.length).slice(0, 100).map((i) => [i.id, i.codes[0]]);
    chain = chain.then(async () => {
      try {
        for (const [id, code] of todo) {
          const product = await fetchProduct(code);
          const it = state.items.find((i) => i.id === id);
          if (it) noteBrand(it, product);
        }
        state.settings.brandsFilled = true;
      } catch (err) {
        // Not reachable just now: it is tried again the next time the app opens.
      }
      save();
      render();
    });
  }

  // Pictures are shown for items with a saved barcode. They come straight from Kroger's website
  // by product number and are not stored in the app; one that will not load is simply left out.
  const PIC_BASE = 'https://www.kroger.com/product/images/medium/front/';
  const PIC_RETRY = 2 * 60 * 1000;
  const picBad = new Map();   // address -> when it last failed, so a failure is not retried at once
  const picNodes = new Map(); // one <img> per item and place, reused so a redraw does not reload it

  // The numbers Kroger may file a barcode under: without its check digit, then with it.
  const picIds = (code) => (code ? [code.slice(0, 13), code.slice(1)] : []);

  function picture(key, ids, cls) {
    const now = Date.now();
    const urls = [...new Set(ids.filter((id) => typeof id === 'string' && /^\d{13}$/.test(id)))]
      .map((id) => PIC_BASE + id)
      .filter((u) => !(picBad.has(u) && now - picBad.get(u) < PIC_RETRY));
    if (!urls.length) return null;
    const cacheKey = `${key}|${cls}|${urls[0]}`;
    const old = picNodes.get(cacheKey);
    if (old) return old;
    const img = el('img', { class: 'pic ' + cls, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer', draggable: 'false' });
    let n = 0;
    img.addEventListener('error', () => {
      picBad.set(urls[n], Date.now());
      n += 1;
      if (n < urls.length) { img.src = urls[n]; return; }
      picNodes.delete(cacheKey);
      const wrap = img.parentElement;
      if (wrap && wrap.classList.contains('pic-wrap')) wrap.hidden = true;
      img.hidden = true;
    });
    img.src = urls[0];
    picNodes.set(cacheKey, img);
    return img;
  }
  const itemPicture = (it, cls, place = '') => (it && it.codes.length ? picture(place + it.id, picIds(it.codes[0]), cls) : it && it.buyAs ? picture(place + it.id, [it.buyAs], cls) : null);
  // A row's picture: a tap shows it bigger.
  const picButton = (it, pic) => el('button', { class: 'pic-wrap', type: 'button', 'aria-label': 'Bigger picture: ' + it.name, onclick: () => showPicture(pic, it.name, it.brand) }, pic);

  // The picture as large as the screen allows. The small one shows at once and is swapped
  // for Kroger's large one when that has loaded, or stays if there is none.
  const PIC_LARGE = 'https://www.kroger.com/product/images/xlarge/front/';
  let picRun = 0;
  function showPicture(img, name, brand) {
    if (!img || img.hidden) return;
    const run = ++picRun;
    const big = $('#pic-large');
    big.src = img.src;
    big.alt = name;
    $('#pic-name').textContent = name;
    $('#pic-brand').textContent = brand || '';
    $('#pic-brand').hidden = !brand;
    const large = new Image();
    large.referrerPolicy = 'no-referrer';
    large.onload = () => { if (run === picRun) big.src = large.src; };
    large.src = PIC_LARGE + img.src.split('/').pop();
    if (scan.open) scan.paused = true; // nothing behind the picture is scanned
    $('#pic-dialog').showModal();
  }
  function pictureClosed() {
    picRun += 1;
    $('#pic-large').removeAttribute('src');
    if (scan.open) scan.paused = false;
  }

  const putPicture = (sel, pic) => $(sel).replaceChildren(...(pic ? [pic] : []));

  // ---------- Sharing ----------
  //
  // With sharing on, the phone keeps every shared record ("sync.truth") with the time it
  // last changed. A change made here is stamped with the time and sent to the relay; the
  // relay keeps the later of two changes to the same record and hands each phone what the
  // others changed. What is on screen is always worked out from the records, so two phones
  // holding the same records show the same thing.

  let syncBusy = false;
  let syncAgain = false;
  let syncTimer = 0;
  let syncGen = 0; // goes up when sharing is switched or the data is swapped, so an answer already on its way is dropped
  let syncProblem = ''; // why the last try failed, or ''
  let syncWarned = false;
  let shareNote = ''; // a message from the Sharing buttons, shown in place of the usual status
  let renderLater = false;

  const relayReady = () => { const r = getRelay(); return !!(r.url && r.key); };
  const undoShowing = () => !$('#toast').hidden && !!$('#toast .toast-undo');
  const ownSettings = (s = state) => ({ lastExport: s.settings.lastExport, pastSort: s.settings.pastSort, brandsFilled: s.settings.brandsFilled });

  // Times only ever go up, even if this phone's clock is behind one it has heard from.
  function stamp() {
    sync.hi = Math.max(Date.now(), sync.hi + 1);
    return sync.hi;
  }

  // Finds what changed on this phone since the last save and marks those records to be sent.
  function noteLocal() {
    const text = textMap(toMap(state));
    let at = 0;
    const mark = (k) => {
      if (!at) at = stamp();
      sync.ts[k] = at;
      sync.dirty[k] = 1;
    };
    for (const k of Object.keys(text)) {
      if (view[k] !== text[k]) { sync.truth[k] = JSON.parse(text[k]); mark(k); }
    }
    for (const k of Object.keys(view)) {
      if (!has(text, k)) { delete sync.truth[k]; mark(k); }
    }
    view = text;
    if (at) sendSoon();
  }

  // Takes in records from other phones. Returns true when anything changed.
  function receive(rows) {
    noteLocal(); // anything changed here but not yet saved counts as this phone's change first
    let changed = false;
    for (const row of rows) {
      if (!Array.isArray(row) || typeof row[0] !== 'string' || !/^[a-z]:./.test(row[0]) || !Number.isSafeInteger(row[1])) continue;
      const [k, ts, text] = row;
      if (ts < (sync.ts[k] || 0)) continue; // this phone changed it later, so its version stays
      let value;
      if (text != null) {
        try { value = JSON.parse(text); } catch (err) { continue; }
      }
      if (ts > sync.hi) sync.hi = ts;
      sync.ts[k] = ts;
      delete sync.dirty[k];
      if (text == null) delete sync.truth[k];
      else sync.truth[k] = value;
      remoteAt.set(k, ++remoteCount);
      changed = true;
    }
    return changed;
  }

  // Swaps in data rebuilt from the records, keeping the same objects where it can so that
  // anything half-done elsewhere in the app still points at live data.
  function adopt(next) {
    const reuse = (old, list) => {
      const by = new Map(old.map((x) => [x.id, x]));
      return list.map((n) => (by.has(n.id) ? Object.assign(by.get(n.id), n) : n));
    };
    Object.assign(state.settings, next.settings);
    state.stops = reuse(state.stops, next.stops);
    state.categories = reuse(state.categories, next.categories);
    state.items = reuse(state.items, next.items);
    state.meals = reuse(state.meals, next.meals);
    state.areaMap = next.areaMap;
    state.aliases = next.aliases;
    view = textMap(toMap(state));
  }

  // For Undo: an older copy of the data, but with every record another phone has changed
  // since then left the way it is now.
  function keepRemote(next, mark) {
    const m = toMap(next);
    const cur = toMap(state);
    for (const [k, n] of remoteAt) {
      if (n <= mark) continue;
      if (has(cur, k)) m[k] = cur[k];
      else delete m[k];
    }
    return fromMap(m, ownSettings(next));
  }

  // Folds one item into another with the same name, keeping whatever the kept one lacks.
  function absorbItem(w, x) {
    for (const c of x.codes) if (!w.codes.includes(c) && w.codes.length < 20) w.codes.push(c);
    w.was = cleanWas(w.was.concat(x.was), w.name);
    if (!w.brand) w.brand = x.brand;
    if (!w.buyAs) w.buyAs = x.buyAs;
    if (!w.pack) w.pack = x.pack;
    if (!w.stopId && x.stopId) {
      w.stopId = x.stopId;
      w.stopSource = x.stopSource;
      w.kroger = x.kroger;
      w.choices = [];
    }
    if (!w.looked) w.looked = x.looked;
    if (x.onList && !w.onList) {
      w.onList = true;
      w.listQty = x.listQty;
      w.inCart = x.inCart;
      w.auto = x.auto;
    }
    if (x.tracked && x.qty > 0 && (!w.tracked || w.qty <= 0)) {
      w.tracked = true;
      w.qty = x.qty;
      w.open = x.open;
      w.unit = w.unit || x.unit;
      w.expiry = x.expiry;
      w.location = x.location;
      w.homeSet = x.homeSet;
    }
    if (!w.min && x.min) w.min = x.min;
    w.asked = w.asked || x.asked;
    if (x.bought > w.bought) w.bought = x.bought;
    w.buys = Math.max(w.buys, x.buys);
    syncLowStock(w);
  }

  // Two phones can each make an area, a category or an item with the same name before
  // they hear from each other. Those are combined so every name is used once again. Both
  // phones choose the same one to keep (one listed in "prefer", else the smaller id), so
  // they arrive at the same answer. Returns true when anything was combined.
  function foldShared(prefer = new Set()) {
    let changed = false;
    const groups = (list) => {
      const by = new Map();
      for (const x of list) {
        const key = x.name.trim().toLowerCase();
        if (!by.has(key)) by.set(key, []);
        by.get(key).push(x);
      }
      return Array.from(by.values()).filter((g) => g.length > 1);
    };
    const first = (a, b) => (prefer.has(b.id) - prefer.has(a.id)) || (a.id < b.id ? -1 : 1);

    for (const g of groups(state.stops)) {
      const [winner, ...rest] = g.sort(first);
      for (const x of rest) {
        if (x.placed) winner.placed = true;
        mergeStops(x.id, winner.id);
        delete state.aliases[x.name.toLowerCase()]; // the name still belongs to an area, so no alias is needed
        changed = true;
      }
    }
    for (const g of groups(state.categories)) {
      const [winner, ...rest] = g.sort((a, b) => ((b.id === 'other') - (a.id === 'other')) || (SEED_ORDER.has(b.id) - SEED_ORDER.has(a.id)) || first(a, b));
      for (const x of rest) {
        for (const it of state.items) if (it.categoryId === x.id) it.categoryId = winner.id;
        if (!winner.stopId && x.stopId) winner.stopId = x.stopId;
        state.categories = state.categories.filter((c) => c !== x);
        changed = true;
      }
    }
    for (const g of groups(state.items)) {
      const [winner, ...rest] = g.sort(first);
      for (const x of rest) {
        absorbItem(winner, x);
        for (const m of state.meals) for (const p of m.parts) if (p.item === x.id) p.item = winner.id;
        state.items = state.items.filter((i) => i !== x);
        changed = true;
      }
    }
    return changed;
  }

  function sendSoon() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => syncNow(), SYNC_SOON);
  }
  // Areas and categories go first, so an item never arrives before the things it points at.
  const SEND_ORDER = 'gscomailkr';
  const sendOrder = (a, b) => SEND_ORDER.indexOf(a[0]) - SEND_ORDER.indexOf(b[0]);

  // Items Siri made have only a name. The category and aisle are found here, the same as for one typed in.
  const siriSeen = new Set();
  function finishSiriItems() {
    let filled = false;
    for (const it of state.items) {
      if (!it.id.startsWith('siri-') || siriSeen.has(it.id)) continue;
      siriSeen.add(it.id);
      if (it.looked || it.stopId || it.choices.length || it.asked || it.qty > 0) continue;
      if (it.categoryId === 'other') {
        const cat = suggestCategory(it.name);
        if (cat !== 'other') {
          it.categoryId = cat;
          if (!it.homeSet) it.location = defaultLocation(cat);
          filled = true;
        }
      }
      queueLookup(it.id, true);
    }
    return filled;
  }

  // One round trip with the relay: sends what changed here, takes in what changed elsewhere.
  async function syncNow(opts = {}) {
    if (!sync.on) return false;
    if (syncBusy) { syncAgain = true; return false; }
    clearTimeout(syncTimer);
    syncBusy = true;
    drawShare();
    const gen = syncGen;
    const mine = sync;
    let ok = false;
    try {
      const got = [];
      let since = mine.since;
      let sentAny = false;
      for (let round = 0; ; round++) {
        if (round >= 100) throw relayError('server', 'Syncing did not finish. It will be tried again.');
        const keys = Object.keys(mine.dirty).sort(sendOrder).slice(0, SYNC_CHUNK);
        const changes = keys.map((k) => [k, mine.ts[k], has(mine.truth, k) ? JSON.stringify(mine.truth[k]) : null]);
        const data = await relay('/sync', null, null, { epoch: mine.epoch, dev: mine.dev, since, changes }, opts.keepalive);
        if (gen !== syncGen) return false;
        if (!Array.isArray(data.changes) || !Number.isSafeInteger(data.seq)) throw relayError('server', 'The relay sent an answer the app could not read.');
        // A record changed again while the request was away stays marked, and goes next time.
        for (const [k, ts] of changes) if (mine.ts[k] === ts) delete mine.dirty[k];
        if (changes.length) sentAny = true;
        for (const row of data.changes) got.push(row);
        since = data.seq;
        if (!data.more && !Object.keys(mine.dirty).length) break;
      }
      const moved = since !== mine.since;
      mine.since = since;
      mine.last = new Date().toISOString();
      const changed = receive(got);
      if (changed) {
        adopt(fromMap(mine.truth, ownSettings()));
        foldShared();
      }
      syncProblem = '';
      syncWarned = false;
      ok = true;
      if (finishSiriItems()) sendSoon();
      if (changed || sentAny || moved) save();
      if (changed) renderShared();
    } catch (err) {
      if (gen !== syncGen) return false;
      if (err.code === 'epoch') {
        leaveSharing('Sharing was turned off on this phone because the shared list was started over from another phone. Turn it on again to join the new one.');
        toast('Sharing was turned off on this phone. See Setup.');
        return false;
      }
      syncProblem = err.code === 'network' ? 'The relay could not be reached.'
        : (err.code === 'setup' ? 'The relay address and passcode are missing.' : err.message);
      if (!syncWarned && shareWaiting() && !undoShowing()) {
        syncWarned = true;
        toast('Not synced. Your changes are kept on this phone and sent when the connection is back.');
      }
    } finally {
      syncBusy = false;
      if (syncAgain) { syncAgain = false; sendSoon(); }
      drawShare();
    }
    return ok;
  }

  // Redraws after another phone's change, but not in the middle of a choice on the Setup screen.
  function renderShared() {
    const a = document.activeElement;
    if (a && a.matches('#view-setup select, #view-setup input') && !document.querySelector('dialog[open]')) {
      renderLater = true;
      return;
    }
    render();
  }

  // How many things changed here are still waiting to be sent (an item counts once).
  const shareWaiting = () => (sync.on ? new Set(Object.keys(sync.dirty).map((k) => k.slice(2))).size : 0);

  function drawShare() {
    const chip = $('#share-chip');
    chip.hidden = !sync.on;
    chip.textContent = syncProblem ? 'Not synced' : 'Shared';
    chip.className = 'share-chip' + (syncProblem ? ' warn' : '');
    chip.dataset.busy = syncBusy ? '1' : '0';
    chip.dataset.waiting = String(shareWaiting());
    if (tab !== 'setup') return;
    const n = shareWaiting();
    const waitingText = n ? ` ${plural(n, 'change')} made here ${n === 1 ? 'is' : 'are'} waiting to be sent.` : '';
    let text;
    if (shareNote) text = shareNote;
    else if (!sync.on) text = sync.note || 'Off. This phone keeps its own list.';
    else if (syncProblem) text = `On, but not syncing right now. ${syncProblem}${waitingText}`;
    else {
      const at = sync.last ? new Date(sync.last) : null;
      text = (at && !Number.isNaN(at.getTime())
        ? `On. Last synced at ${at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}.`
        : 'On. Not synced yet.') + waitingText;
    }
    $('#share-status').textContent = text;
    $('#share-state').textContent = sync.on ? 'On' : 'Off';
    $('#share-state').className = 'tag' + (sync.on ? (syncProblem ? ' warn' : ' info') : '');
    $('#share-on').hidden = sync.on;
    $('#share-sync').hidden = !sync.on;
    $('#share-off').hidden = !sync.on;
    $('#share-invite').hidden = !sync.on;
    $('#share-scan').hidden = sync.on;
    const before = sync.on ? null : readBefore();
    $('#share-back').hidden = !before;
    if (before) {
      $('#share-back').textContent = 'Put back this phone\u2019s data from before sharing ('
        + new Date(before.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ')';
    }
  }
  function setShareNote(text) {
    shareNote = text;
    drawShare();
  }

  // A copy of this phone's data from just before sharing was last turned on, in case it is wanted back.
  let beforeCache; // not read yet while undefined
  function readBefore() {
    if (beforeCache !== undefined) return beforeCache;
    beforeCache = null;
    try {
      const raw = JSON.parse(localStorage.getItem(BEFORE_KEY) || 'null');
      if (raw && typeof raw.at === 'string' && !Number.isNaN(new Date(raw.at).getTime())) {
        beforeCache = { at: raw.at, items: normalize(raw.data).items.length };
      }
    } catch (err) { /* treated as no copy */ }
    return beforeCache;
  }
  function keepBefore() {
    try { localStorage.setItem(BEFORE_KEY, JSON.stringify({ at: new Date().toISOString(), data: state })); } catch (err) { /* not fatal */ }
    beforeCache = undefined;
  }

  async function shareOn() {
    if (sync.on) return;
    if (!relayReady()) {
      setShareNote('Enter the relay address and passcode under Kroger aisle lookup first. Sharing uses the same relay.');
      return;
    }
    const btn = $('#share-on');
    btn.disabled = true;
    setShareNote('Checking the relay...');
    try {
      let info;
      try {
        info = await relay('/share');
      } catch (err) {
        if (err.status === 404) throw relayError('server', 'The relay is an older version that cannot share yet. Update it in Cloudflare, then try again.');
        throw err;
      }
      if (!info.db) throw relayError('nodb', 'The relay has no database attached yet. Add one in Cloudflare, then try again.');
      const exists = !!info.epoch;
      const theirs = exists && Number.isSafeInteger(info.items) ? info.items : 0;
      const mine = state.items.length;
      let mode = 'add';
      if (!exists || (!theirs && mine)) {
        const ok = await confirmDialog('Share this phone\u2019s list?',
          'This phone\u2019s list, inventory and store layout become the shared copy. Another phone joins by entering the same relay address and passcode, then turning on sharing.', 'Turn on');
        if (!ok) return setShareNote('');
        // A shared copy started on a device with nothing in it gives way to this phone's
        // store, settings and layout, as the question above promises.
        if (exists) mode = 'mine';
      } else if (!theirs) {
        const ok = await confirmDialog('Join the shared list?',
          'It has no items yet. This phone will use the store and aisle layout already in the shared list, and a change made on either phone appears on both.', 'Join');
        if (!ok) return setShareNote('');
      } else if (!mine) {
        const ok = await confirmDialog('Join the shared list?',
          `It has ${plural(theirs, 'item')}. This phone will show the same list, inventory and store layout as the other phone, and a change made on either one appears on both.`, 'Join');
        if (!ok) return setShareNote('');
        mode = 'take';
      } else {
        mode = await choiceDialog('Join the shared list?',
          `The shared list has ${plural(theirs, 'item')}, and this phone has ${plural(mine, 'item')} of its own. What should happen to this phone\u2019s items?`, [
            ['add', 'Add them to the shared list', 'Both phones get everything. Items with the same name are combined.'],
            ['take', 'Leave them out', 'This phone switches to the shared list and drops its own items.'],
            ['replace', 'Replace the shared list with them', 'Every phone ends up with this phone\u2019s list. The other phone has to turn sharing on again.'],
          ]);
        if (!mode) return setShareNote('');
        if (mode === 'replace') {
          const ok = await confirmDialog('Replace the shared list?',
            `The ${plural(theirs, 'item')} in the shared list will be removed for every phone and replaced with what is on this phone.`, 'Replace', true);
          if (!ok) return setShareNote('');
        }
      }
      setShareNote('Turning on sharing...');
      await joinShare(mode);
      shareNote = '';
      toast(mode === 'take' ? 'Joined the shared list' : 'Sharing is on');
    } catch (err) {
      setShareNote('Sharing was not turned on. ' + err.message);
    } finally {
      btn.disabled = false;
      drawShare();
    }
  }

  // mode: 'add' puts this phone's data into the shared copy (where both have a record, the
  // shared one stays), 'mine' does the same but this phone's records win, 'take' drops this
  // phone's data in favour of the shared copy, 'replace' empties the shared copy first.
  async function joinShare(mode) {
    const info = await relay('/share', null, null, { action: mode === 'replace' ? 'replace' : 'start' });
    if (!info || typeof info.epoch !== 'string' || !info.epoch) throw relayError('server', 'The relay did not start the shared list.');
    const fresh = cleanSync({ on: true, epoch: info.epoch, dev: uid() });
    // The whole shared copy is fetched before anything on this phone is touched.
    const got = [];
    let since = 0;
    for (let round = 0; ; round++) {
      if (round >= 300) throw relayError('server', 'The shared list is too large to fetch.');
      const data = await relay('/sync', null, null, { epoch: fresh.epoch, dev: fresh.dev, since, changes: [] });
      if (!Array.isArray(data.changes) || !Number.isSafeInteger(data.seq)) throw relayError('server', 'The relay sent an answer the app could not read.');
      for (const row of data.changes) got.push(row);
      since = data.seq;
      if (!data.more) break;
    }
    // From here on nothing waits on the network, so it all happens or none of it does.
    if (sync.on) return;
    keepBefore();
    hideToast(); // an Undo from before sharing no longer applies
    const local = toMap(state);
    const own = ownSettings();
    syncGen++;
    sync = fresh;
    view = textMap(local); // so far nothing counts as a change made here
    receive(got);
    sync.since = since;
    sync.last = new Date().toISOString();
    const theirs = new Set(Object.keys(sync.truth).filter((k) => /^[sci]:/.test(k)).map((k) => k.slice(2)));
    if (mode !== 'take') {
      // Records the shared copy does not have are added. Where it has one (or had one and
      // deleted it), its version stays, except in 'mine' mode, where this phone's goes in.
      const known = new Set(Object.keys(sync.ts));
      const at = stamp(); // later than anything just received
      for (const k of Object.keys(local)) {
        // An item's list and stock records go with the item itself.
        const owner = k[0] === 'l' || k[0] === 'k' ? 'i:' + k.slice(2) : k;
        if (mode !== 'mine' && (known.has(k) || known.has(owner))) continue;
        sync.truth[k] = JSON.parse(JSON.stringify(local[k]));
        sync.ts[k] = at;
        sync.dirty[k] = 1;
      }
    }
    adopt(fromMap(sync.truth, own));
    // Areas, categories and items with the same name on both sides are combined; the side
    // whose records won above is the one that is kept.
    const ours = new Set(Object.keys(local).filter((k) => /^[sci]:/.test(k)).map((k) => k.slice(2)));
    if (mode !== 'take') foldShared(mode === 'mine' ? ours : theirs);
    syncProblem = '';
    syncWarned = false;
    save();
    render();
    syncNow();
  }

  function leaveSharing(note) {
    syncGen++;
    clearTimeout(syncTimer);
    hideToast();
    sync = offSync(note);
    view = {};
    remoteAt.clear();
    syncProblem = '';
    shareNote = '';
    save();
    render();
  }

  async function shareOff() {
    if (!sync.on) return;
    if (shareWaiting()) await syncNow();
    if (!sync.on) return;
    const n = shareWaiting();
    const ok = await confirmDialog('Turn off sharing on this phone?',
      'This phone keeps the list as it is now, but stops sending and receiving changes. The shared list and the other phone are not affected.'
      + (n ? ` ${plural(n, 'change')} made here could not be sent and will stay on this phone only.` : ''), 'Turn off');
    if (!ok || !sync.on) return;
    leaveSharing('');
    toast('Sharing is off on this phone');
  }

  async function shareBack() {
    const before = readBefore();
    if (!before || sync.on) return;
    const ok = await confirmDialog('Put back the earlier data?',
      `This replaces what is on this phone now with the ${plural(before.items, 'item')} it had on ${new Date(before.at).toLocaleDateString(undefined, { dateStyle: 'medium' })}, just before sharing was last turned on.`, 'Put back', true);
    if (!ok || sync.on) return;
    let next;
    try {
      next = normalize(JSON.parse(localStorage.getItem(BEFORE_KEY)).data);
    } catch (err) {
      toast('The earlier data could not be read.');
      return;
    }
    const snap = snapshot();
    state = next;
    save();
    render();
    toast('Earlier data put back', snap);
  }

  async function shareSync() {
    setShareNote('Syncing...');
    await syncNow();
    setShareNote('');
  }

  // ---------- QR code drawing (for invites) ----------
  // Turns a piece of text into a QR code: a square grid of dark (true) and light (false) squares.
  // Written for this app, so nothing has to be fetched. It covers what an invite needs:
  // plain bytes, sizes 1 to 25, and the two lighter levels of error correction (L and M).

  const QR_MAX = 25;
  // Per size (index 1 to 25): error-correction codewords in each block, and the number of blocks.
  const QR_L_ECC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26];
  const QR_L_BLOCKS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12];
  const QR_M_ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28];
  const QR_M_BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21];

  // How many squares of a code of this size are free to carry data and error correction.
  function qrRawModules(ver) {
    let n = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      const a = Math.floor(ver / 7) + 2;
      n -= (25 * a - 10) * a - 55;
      if (ver >= 7) n -= 36;
    }
    return n;
  }
  const qrDataCodewords = (ver, medium) => Math.floor(qrRawModules(ver) / 8)
    - (medium ? QR_M_ECC : QR_L_ECC)[ver] * (medium ? QR_M_BLOCKS : QR_L_BLOCKS)[ver];
  const qrFits = (count, ver, medium) => 4 + (ver < 10 ? 8 : 16) + count * 8 <= qrDataCodewords(ver, medium) * 8;

  // The arithmetic behind the error correction (Reed-Solomon over a field of 256 values).
  function qrMul(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11D);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }
  function qrDivisor(degree) {
    const d = new Array(degree).fill(0);
    d[degree - 1] = 1;
    let root = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < degree; j++) {
        d[j] = qrMul(d[j], root);
        if (j + 1 < degree) d[j] ^= d[j + 1];
      }
      root = qrMul(root, 2);
    }
    return d;
  }
  function qrRemainder(data, divisor) {
    const r = divisor.map(() => 0);
    for (const b of data) {
      const factor = b ^ r.shift();
      r.push(0);
      for (let i = 0; i < divisor.length; i++) r[i] ^= qrMul(divisor[i], factor);
    }
    return r;
  }

  // The full run of codewords for the grid: the text, padding, then error correction,
  // cut into blocks and woven together the way the standard asks.
  function qrCodewords(bytes, ver, medium) {
    const capacity = qrDataCodewords(ver, medium);
    const bits = [];
    const put = (value, len) => { for (let i = len - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
    put(4, 4); // "plain bytes follow"
    put(bytes.length, ver < 10 ? 8 : 16);
    for (const b of bytes) put(b, 8);
    put(0, Math.min(4, capacity * 8 - bits.length));
    put(0, (8 - (bits.length % 8)) % 8);
    for (let pad = 0xEC; bits.length < capacity * 8; pad ^= 0xEC ^ 0x11) put(pad, 8);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      data.push(b);
    }
    const blocks = (medium ? QR_M_BLOCKS : QR_L_BLOCKS)[ver];
    const eccLen = (medium ? QR_M_ECC : QR_L_ECC)[ver];
    const raw = Math.floor(qrRawModules(ver) / 8);
    const shortBlocks = blocks - (raw % blocks);
    const shortLen = Math.floor(raw / blocks) - eccLen; // data codewords in a short block; long ones hold one more
    const divisor = qrDivisor(eccLen);
    const parts = [];
    for (let i = 0, k = 0; i < blocks; i++) {
      const d = data.slice(k, k + shortLen + (i < shortBlocks ? 0 : 1));
      k += d.length;
      parts.push({ d, e: qrRemainder(d, divisor) });
    }
    const out = [];
    for (let i = 0; i <= shortLen; i++) for (const p of parts) if (i < p.d.length) out.push(p.d[i]);
    for (let i = 0; i < eccLen; i++) for (const p of parts) out.push(p.e[i]);
    return out;
  }

  const QR_MASKS = [
    (x, y) => (x + y) % 2 === 0,
    (x, y) => y % 2 === 0,
    (x, y) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ];

  // Returns the grid as rows of true/false, or null if the text is too long for a code.
  function qrMatrix(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let ver = 1;
    while (ver <= QR_MAX && !qrFits(bytes.length, ver, false)) ver++;
    if (ver > QR_MAX) return null;
    const medium = qrFits(bytes.length, ver, true); // the stronger level whenever it costs no extra size
    const size = ver * 4 + 17;
    const dark = Array.from({ length: size }, () => new Array(size).fill(false));
    const fixed = Array.from({ length: size }, () => new Array(size).fill(false)); // squares that are not data
    const set = (x, y, on) => { dark[y][x] = on; fixed[y][x] = true; };

    // The dotted timing lines.
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    // The three big corner squares, each with a light border.
    for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          const ring = Math.max(Math.abs(dx), Math.abs(dy));
          if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, ring !== 2 && ring !== 4);
        }
      }
    }
    // The small alignment squares.
    const align = [];
    if (ver > 1) {
      const count = Math.floor(ver / 7) + 2;
      const step = Math.ceil((ver * 4 + 4) / (count * 2 - 2)) * 2;
      for (let pos = size - 7; align.length < count - 1; pos -= step) align.unshift(pos);
      align.unshift(6);
    }
    const last = align.length - 1;
    align.forEach((cy, i) => align.forEach((cx, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return; // a corner square is there
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
    }));
    // The size number, on the larger sizes.
    if (ver >= 7) {
      let rem = ver;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      const info = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const on = ((info >>> i) & 1) !== 0;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        set(a, b, on);
        set(b, a, on);
      }
    }
    // The squares that say which error-correction level and which mask pattern are in use.
    const drawFormat = (mask) => {
      const data = ((medium ? 0 : 1) << 3) | mask;
      let rem = data;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const info = ((data << 10) | rem) ^ 0x5412;
      const bit = (i) => ((info >>> i) & 1) !== 0;
      for (let i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6));
      set(8, 8, bit(7));
      set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
      set(8, size - 8, true);
    };
    drawFormat(0); // marks those squares as taken before the data goes in

    // The data snakes up and down in two-square-wide columns from the right-hand side.
    const words = qrCodewords(bytes, ver, medium);
    let n = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!fixed[y][x] && n < words.length * 8) {
            dark[y][x] = ((words[n >>> 3] >>> (7 - (n & 7))) & 1) !== 0;
            n++;
          }
        }
      }
    }

    // A mask pattern flips some data squares so the code has no large blank or solid areas.
    // All eight are tried and the one that reads most easily is kept.
    const flip = (mask) => {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) if (!fixed[y][x] && QR_MASKS[mask](x, y)) dark[y][x] = !dark[y][x];
      }
    };
    const penalty = () => {
      let p = 0;
      let count = 0;
      const lines = [];
      for (let y = 0; y < size; y++) lines.push(dark[y].map((v) => (v ? '1' : '0')).join(''));
      for (let x = 0; x < size; x++) lines.push(dark.map((row) => (row[x] ? '1' : '0')).join(''));
      for (const line of lines) {
        for (const run of line.match(/0{5,}|1{5,}/g) || []) p += run.length - 2;
        for (let i = 0; i + 11 <= size; i++) {
          const part = line.substr(i, 11);
          if (part === '10111010000' || part === '00001011101') p += 40;
        }
      }
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (dark[y][x]) count++;
          if (x + 1 < size && y + 1 < size && dark[y][x] === dark[y][x + 1] && dark[y][x] === dark[y + 1][x] && dark[y][x] === dark[y + 1][x + 1]) p += 3;
        }
      }
      return p + Math.floor(Math.abs(count * 20 - size * size * 10) / (size * size)) * 10;
    };
    let best = 0;
    let lowest = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      flip(mask);
      drawFormat(mask);
      const p = penalty();
      if (p < lowest) { lowest = p; best = mask; }
      flip(mask); // flipping twice puts it back
    }
    flip(best);
    drawFormat(best);
    return dark;
  }

  // Draws a grid as a sharp black-on-white picture with the blank margin a scanner needs.
  function qrPicture(grid) {
    const ns = 'http://www.w3.org/2000/svg';
    const margin = 4;
    const size = grid.length + margin * 2;
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('aria-hidden', 'true');
    const back = document.createElementNS(ns, 'rect');
    back.setAttribute('width', size);
    back.setAttribute('height', size);
    back.setAttribute('fill', '#fff');
    let d = '';
    grid.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (!row[x]) continue;
        let len = 1;
        while (x + len < row.length && row[x + len]) len++;
        d += `M${x + margin} ${y + margin}h${len}v1h-${len}z`;
        x += len;
      }
    });
    const squares = document.createElementNS(ns, 'path');
    squares.setAttribute('d', d);
    squares.setAttribute('fill', '#000');
    svg.append(back, squares);
    return svg;
  }

  // ---------- Invites ----------
  //
  // An invite is this app's own web address followed by "#invite=" and the relay address
  // and passcode packed into letters and digits. It is only ever shown on screen as a QR
  // code: the app does not send it anywhere. A browser keeps the part after "#" to itself,
  // so opening an invite as a link does not hand the passcode to the site either.

  const INVITE_MARK = '#invite=';
  const relayAddressOk = (url) => /^https:\/\/\S+$/i.test(url) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\S*$/i.test(url);

  function inviteLink() {
    const r = getRelay();
    if (!r.url || !r.key) return '';
    const bytes = new TextEncoder().encode(r.url.replace(/^https:\/\//i, '') + '\n' + r.key);
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    const packed = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return window.location.origin + window.location.pathname.replace(/[^/]*$/, '') + INVITE_MARK + packed;
  }

  // Reads an invite out of scanned or linked text. Gives { url, key }, or null if it is not one.
  function parseInvite(text) {
    const whole = String(text || '');
    const at = whole.indexOf(INVITE_MARK);
    if (at < 0) return null;
    const code = whole.slice(at + INVITE_MARK.length).trim();
    if (!/^[A-Za-z0-9_-]{4,1200}$/.test(code)) return null;
    let plain;
    try {
      const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
      plain = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    } catch (err) {
      return null;
    }
    const cut = plain.indexOf('\n');
    if (cut < 1) return null;
    let url = plain.slice(0, cut).replace(/\/+$/, '');
    const key = plain.slice(cut + 1);
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) url = 'https://' + url;
    if (url.length > 200 || key.length > 200 || !relayAddressOk(url) || !/^[\x21-\x7e]+$/.test(key)) return null;
    try { if (!new URL(url).host) return null; } catch (err) { return null; }
    return { url, key };
  }

  function openInvite() {
    if (!sync.on) return;
    const link = inviteLink();
    const grid = link ? qrMatrix(link) : null;
    if (!grid) {
      setShareNote(link
        ? 'The relay address and passcode are too long to fit in a code. Type them in on the other phone instead.'
        : 'Enter the relay address and passcode under Kroger aisle lookup first.');
      return;
    }
    $('#invite-code').replaceChildren(qrPicture(grid));
    $('#invite-dialog').showModal();
  }

  // The code holds the passcode, so it is taken off the page as soon as the invite is closed.
  function closeInvite() {
    $('#invite-code').replaceChildren();
    if ($('#invite-dialog').open) $('#invite-dialog').close();
  }

  // Sets this phone up from an invite, then offers to join the shared list.
  let inviteBusy = false;
  async function useInvite(inv) {
    if (inviteBusy) return;
    if (sync.on) {
      toast('Sharing is already on here, so the invite was not used.');
      return;
    }
    inviteBusy = true;
    try {
      const cur = getRelay();
      if (cur.url !== inv.url || cur.key !== inv.key) {
        const ok = await confirmDialog('Use this invite?',
          (cur.url || cur.key ? 'It replaces the relay address and passcode already entered on this phone. ' : '')
          + `It connects this phone to the relay at ${new URL(inv.url).host}, then offers to join the shared list.`, 'Use invite');
        if (!ok) return;
      }
      tab = 'setup';
      relayNote = false;
      render();
      $('#share-title').scrollIntoView({ block: 'start' });
      setShareNote('Checking the invite...');
      try {
        await relay('/share', null, inv);
      } catch (err) {
        setShareNote('The invite was not used. ' + (err.status === 404
          ? 'The relay is an older version that cannot share yet.'
          : err.message));
        return;
      }
      try {
        localStorage.setItem(RELAY_KEY, JSON.stringify({ url: inv.url, key: inv.key }));
      } catch (err) {
        setShareNote('The invite could not be saved on this phone.');
        return;
      }
      lookupWarned = false;
      shareNote = '';
      render();
      await shareOn();
    } finally {
      inviteBusy = false;
    }
  }

  // An invite opened as a link, which is what the iPhone Camera does with the code.
  function takeInviteLink() {
    if (!window.location.hash.startsWith(INVITE_MARK)) return;
    const inv = parseInvite(window.location.hash);
    // The passcode comes out of the address bar straight away.
    try {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch (err) {
      window.location.hash = '';
    }
    if (!inv) {
      toast('That invite could not be read. Scan the code again.');
      return;
    }
    if (sync.on || navigator.standalone !== false) {
      useInvite(inv);
      return;
    }
    // An iPhone or iPad showing the app in Safari rather than from its icon, which keeps separate data.
    // Nothing is set up here: a copy joined in Safari would leave the one behind the icon empty.
    choiceDialog('Use the Kitchen icon to join',
      'This page is open in Safari. The shared list goes in the Kitchen app, which has its own icon next to your other apps.',
      [], 'OK', [
        'If there is no Kitchen icon yet: tap the Share button at the edge of the screen (a square with an arrow pointing up), then Add to Home Screen, then Add. If you do not see the Share button, tap the three dots first.',
        'Leave Safari and tap the Kitchen icon next to your other apps.',
        'In Kitchen, tap Setup, scroll down to Sharing and tap Scan invite.',
        'Point the camera at the code on the other phone again.',
      ]);
  }

  // The camera screen that reads an invite code off another phone.
  const join = { open: false, stream: null, timer: 0, busy: false, canvas: null, ctx: null, read: null };
  function setJoinStatus(text) {
    $('#join-status').textContent = text;
  }
  function joinProblem(err) {
    const n = err && err.name;
    const tail = ' You can also type the relay address and passcode in at the top of Setup.';
    if (n === 'NotAllowedError' || n === 'SecurityError') return 'Camera access was refused. Allow the camera for this site in Safari\u2019s settings.' + tail;
    if (n === 'NotFoundError' || n === 'OverconstrainedError' || (err && err.message === 'nocamera')) return 'No camera is available here.' + tail;
    return 'The camera could not start. Close this and try again.' + tail;
  }
  function joinStop() {
    if (join.stream) join.stream.getTracks().forEach((t) => t.stop());
    join.stream = null;
    $('#join-video').srcObject = null;
  }
  async function joinCamera() {
    joinStop();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocamera');
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
    });
    if (!join.open || document.hidden) { stream.getTracks().forEach((t) => t.stop()); return; }
    join.stream = stream;
    const v = $('#join-video');
    v.srcObject = stream;
    try { await v.play(); } catch (err) { /* the autoplay attribute covers it */ }
  }
  async function openJoin() {
    if (sync.on) return;
    join.open = true;
    join.read = null;
    setJoinStatus('Starting the camera...');
    $('#join-dialog').showModal();
    const reader = loadReader();
    reader.catch(() => {});
    try {
      await joinCamera();
    } catch (err) {
      if (join.open) setJoinStatus(joinProblem(err));
      return;
    }
    try {
      join.read = (await reader).qr;
    } catch (err) {
      if (join.open) setJoinStatus('The code reader could not load. Check your connection, close this and try again.');
      return;
    }
    if (!join.open) return;
    setJoinStatus('Point the camera at the invite code on the other phone.');
    clearTimeout(join.timer);
    joinTick();
  }
  // Looks at the middle square of the camera picture several times a second.
  async function joinTick() {
    if (!join.open) return;
    const v = $('#join-video');
    let inv = null;
    if (!join.busy && join.stream && join.read && v.readyState >= 2 && v.videoWidth) {
      join.busy = true;
      try {
        if (!join.canvas) {
          join.canvas = document.createElement('canvas');
          join.ctx = join.canvas.getContext('2d', { willReadFrequently: true });
        }
        const side = Math.min(v.videoWidth, v.videoHeight);
        const px = Math.max(1, Math.min(900, side));
        join.canvas.width = px;
        join.canvas.height = px;
        join.ctx.drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, px, px);
        const found = await join.read(join.ctx.getImageData(0, 0, px, px));
        if (found.length && join.open) {
          inv = parseInvite(found[0].text);
          if (!inv) setJoinStatus('That code is not a Kitchen invite. On the other phone, open Setup and tap Invite someone.');
        }
      } catch (err) { /* a bad frame: the next one will do */ }
      join.busy = false;
    }
    if (inv && join.open) {
      $('#join-dialog').close();
      useInvite(inv);
      return;
    }
    if (join.open) join.timer = setTimeout(joinTick, 160);
  }

  // ---------- Drawing ----------

  function render() {
    $('#view-title').textContent = TITLES[tab];
    const store = tab === 'list' && state.settings.storeId ? state.settings.storeName || 'Your store' : '';
    $('#store-line').hidden = !store;
    $('#store-line').textContent = store;
    $('#store-line').setAttribute('aria-label', `Store: ${store}. Opens Setup.`);
    for (const name of Object.keys(TITLES)) {
      $('#view-' + name).hidden = name !== tab;
      const btn = $(`.tabbar button[data-tab="${name}"]`);
      if (name === tab) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
    }
    setBadge('#badge-list', state.items.filter((i) => i.onList && !i.inCart).length);
    setBadge('#badge-expiring', expiringItems().length);
    if (tab === 'list') renderList();
    else if (tab === 'stock') renderStock();
    else if (tab === 'meals') renderMeals();
    else if (tab === 'expiring') renderExpiring();
    else renderSetup();
    if ($('#item-dialog').open) refreshForm();
    if ($('#past-dialog').open) renderPast();
    if ($('#product-dialog').open) drawProduct();
    if ($('#mpick-dialog').open) drawPick();
    if ($('#ideas-dialog').open) drawIdeas();
    drawKeep();
    drawScanHome();
    drawShare();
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
      opts.pill ? el('span', { class: 'pill', text: title }) : el('span', { text: title }),
      opts.count != null ? el('span', { class: 'count', text: String(opts.count) }) : null);
  }

  function stepper(o) {
    return el('div', { class: 'stepper' },
      el('button', { type: 'button', class: o.minusRemoves ? 'is-remove' : '', 'aria-label': o.minusLabel, disabled: !!o.minusDisabled, onclick: o.onMinus, text: o.minusRemoves ? '\u00d7' : '\u2212' }),
      el('span', { class: 'stepper-value' }, o.text || fmtQty(o.value), o.unit ? el('small', { text: ' ' + o.unit }) : null),
      el('button', { type: 'button', 'aria-label': o.plusLabel, onclick: o.onPlus, text: '+' }));
  }

  // ----- Grocery list -----

  // Within an area, items Kroger gave a bay for come in bay order, then the rest by name.
  const bayOf = (it) => (it.stopSource === 'kroger' && it.kroger && it.kroger.bay ? it.kroger.bay : 9999);
  const byShelfOrder = (a, b) => (bayOf(a) - bayOf(b)) || byName(a, b);

  // The two parts of the list that fold away. Something added by hand opens the first one again.
  const folds = { buy: true, usual: false, open: false };
  try {
    const saved = JSON.parse(localStorage.getItem(FOLDS_KEY)) || {};
    for (const k of Object.keys(folds)) if (typeof saved[k] === 'boolean') folds[k] = saved[k];
  } catch (err) { /* the usual setting is used */ }
  function setFold(key, open) {
    if (folds[key] === open) return;
    folds[key] = open;
    try { localStorage.setItem(FOLDS_KEY, JSON.stringify(folds)); } catch (err) { /* it is only a view setting */ }
  }
  const unfold = (key) => setFold(key, true);
  function foldSection(key, title, count, nodes) {
    const d = el('details', { class: 'section' },
      el('summary', { class: 'group', onclick: () => setFold(key, !d.open) }, // runs just before it opens or closes
        el('span', { text: title }), el('span', { class: 'count', text: String(count) })),
      nodes);
    d.open = folds[key];
    return d;
  }

  function renderList() {
    const body = $('#list-body');
    body.replaceChildren();
    const onList = state.items.filter((i) => i.onList);
    const todo = onList.filter((i) => !i.inCart);
    const cart = onList.filter((i) => i.inCart).sort(byName);

    if (!onList.length) {
      body.append(emptyState('Your list is empty', 'Add items above, or tap the clock button to pick from past items. Items with a keep-on-hand number add themselves when they run low.'));
    }
    const placedIds = new Set();
    const buy = [];
    for (const s of state.stops) {
      const rows = todo.filter((i) => effectiveStop(i) === s.id).sort(byShelfOrder);
      rows.forEach((i) => placedIds.add(i.id));
      if (rows.length) buy.push(groupHeader(s.name, { pill: true }), card(rows.map(listRow)));
    }
    const loose = todo.filter((i) => !placedIds.has(i.id)).sort(byName);
    if (loose.length) buy.push(groupHeader('No area yet'), card(loose.map(listRow)));
    if (todo.length) {
      buy.push(el('div', { id: 'list-total', class: 'list-total', hidden: true }));
    }
    if (todo.length) body.append(foldSection('buy', 'To buy', todo.length, buy));
    if (cart.length) body.append(groupHeader('In cart', { count: cart.length }), card(cart.map(listRow)));
    // The same buttons in the same places, whatever is checked.
    body.append(el('div', { class: 'list-tools' },
      onList.length ? [
        el('button', { class: 'btn', type: 'button', text: 'Check all', disabled: !todo.length, onclick: checkAll }),
        el('button', { class: 'btn', type: 'button', text: 'Uncheck all', disabled: !cart.length, onclick: uncheckAll }),
        lookupReady() ? el('button', { class: 'btn wide', type: 'button', text: 'Send to Kroger cart', disabled: !todo.length, onclick: openCart }) : null,
      ] : null,
      el('button', { class: 'btn', id: 'list-paste', type: 'button', text: 'Paste a list', onclick: () => openPaste('') }),
      onList.length ? el('button', { class: 'btn danger', id: 'remove-all', type: 'button', text: 'Remove all', onclick: removeAll }) : null));
    const usual = usualItems();
    if (usual.length) {
      body.append(foldSection('usual', 'Usual items', usual.length, [
        el('p', { class: 'hint', text: 'What you buy most, going by the days you bought it.' }),
        card(usual.map(usualRow))]));
    }
    const last = state.items.filter((i) => !i.onList && lastOpen(i)).sort(byName);
    if (last.length) {
      body.append(foldSection('open', 'Open at home', last.length, [
        el('p', { class: 'hint', text: 'Your last one is open. Add any you want.' }),
        card(last.map(openRow))]));
    }

    const done = $('#done-shopping');
    done.hidden = !cart.length;
    done.textContent = `Done shopping (${cart.length})`;
    const tip = $('#layout-tip');
    const unplaced = state.stops.filter((s) => !s.placed).length;
    tip.hidden = !unplaced;
    tip.textContent = unplaced
      ? `${plural(unplaced, 'new store area')} went to the end of your layout. Put ${unplaced === 1 ? 'it' : 'them'} in walking order under Setup.`
      : '';
    renderSuggestions();
    drawFind();
    drawTotal();
    loadPrices();
    matchList();
    fillPacks();
  }

  // The last package is open, with no sealed one behind it.
  const lastOpen = (it) => it.tracked && it.open > 0 && it.qty > 0 && it.qty <= 1;

  // Things bought on at least two different days that are not on the list now, most often first.
  // Among equals, what has run out comes first, then what was bought longest ago.
  const USUAL_FROM = 2;
  const USUAL_MAX = 30;
  const isOut = (it) => it.tracked && !(it.qty > 0);
  const usualItems = () => state.items.filter((i) => !i.onList && i.buys >= USUAL_FROM)
    .sort((a, b) => b.buys - a.buys || isOut(b) - isOut(a) || (a.bought || '').localeCompare(b.bought || '') || byName(a, b))
    .slice(0, USUAL_MAX);

  function usualRow(it) {
    const pic = itemPicture(it, 'pic-row');
    return el('div', { class: 'row open-row' },
      pic ? picButton(it, pic) : null,
      el('div', { class: 'row-body' }, el('button', { class: 'row-main', type: 'button', onclick: () => openItem(it.id) },
        el('span', { class: 'row-name', text: it.name }),
        el('span', { class: 'row-sub' },
          brandText(it) ? el('span', { class: 'brand', text: brandText(it) }) : null,
          el('span', { text: `Bought ${it.buys} times` }),
          isOut(it) ? tag('Out', 'danger') : it.tracked ? el('span', { text: `Have ${stockText(it)}` }) : null))),
      el('button', {
        class: 'btn small', type: 'button', text: 'Add', 'aria-label': 'Add to list: ' + it.name,
        onclick: () => commit(() => putOnList(it), { undo: true, message: `Added ${it.name} to your list` }),
      }));
  }

  // An open item that could be bought: a choice, so it is not part of the list until added.
  function openRow(it) {
    const pic = itemPicture(it, 'pic-row');
    const stop = stopById(effectiveStop(it));
    const shelf = shelfText(it);
    return el('div', { class: 'row open-row' },
      pic ? picButton(it, pic) : null,
      el('div', { class: 'row-body' }, el('button', { class: 'row-main', type: 'button', onclick: () => openItem(it.id) },
        el('span', { class: 'row-name', text: it.name }),
        el('span', { class: 'row-sub' },
          brandText(it) ? el('span', { class: 'brand', text: brandText(it) }) : null,
          el('span', { text: `Have ${stockText(it)}` }),
          el('span', { text: stop ? stop.name : 'No area yet' }),
          shelf ? el('span', { class: 'shelf', text: shelf }) : null,
          priceSlot(it)))),
      el('button', {
        class: 'btn small', type: 'button', text: 'Add', 'aria-label': 'Add to list: ' + it.name,
        onclick: () => commit(() => putOnList(it), { undo: true, message: `Added ${it.name} to your list` }),
      }));
  }

  // How many to buy, with x to take the last one off the list.
  function listStepper(it) {
    const single = it.listQty <= 1;
    return stepper({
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
    });
  }

  function listRow(it) {
    const slot = priceSlot(it);
    const noArea = !it.inCart && !effectiveStop(it);
    const shelf = it.inCart ? '' : shelfText(it);
    const brand = brandText(it);
    const pic = itemPicture(it, 'pic-row');
    return el('div', { class: 'row' + (it.inCart ? ' in-cart' : '') },
      el('label', { class: 'check' },
        el('input', {
          type: 'checkbox',
          checked: it.inCart,
          'aria-label': (it.inCart ? 'Take out of cart: ' : 'Put in cart: ') + it.name,
          onchange: () => commit(() => { it.inCart = !it.inCart; }),
        })),
      // The picture opens the item, like its name; it is skipped by screen readers as a duplicate.
      pic ? picButton(it, pic) : null,
      el('div', { class: 'row-body' },
        el('button', { class: 'row-main', type: 'button', onclick: () => openItem(it.id) },
          el('span', { class: 'row-name', text: it.name }),
          brand || isLow(it) || noArea || shelf || slot ? el('span', { class: 'row-sub' },
            brand ? el('span', { class: 'brand', text: brand }) : null,
            noArea ? el('span', { text: catName(it.categoryId) }) : null,
            shelf ? el('span', { class: 'shelf', text: shelf }) : null,
            isLow(it) ? tag('Low stock', 'warn') : null,
            slot) : null),
        it.choices.length && !it.inCart
          ? el('button', { class: 'tag-btn', type: 'button', text: 'Choose aisle', onclick: () => chooseFor(it.id) })
          : null,
        !it.inCart && !productOf(it) && lookupReady()
          ? el('button', { class: 'tag-btn', type: 'button', text: 'Pick product', 'aria-label': 'Pick product for ' + it.name, onclick: () => pickProduct(it) })
          : null),
      listStepper(it));
  }

  function renderSuggestions() {
    const box = $('#add-suggest');
    box.replaceChildren();
    const q = $('#add-name').value.trim().toLowerCase();
    if (!q) return;
    const matches = state.items
      .filter((i) => !i.onList && [i.name, ...i.was].some((n) => n.toLowerCase().includes(q)))
      .sort((a, b) => (b.name.toLowerCase().startsWith(q) - a.name.toLowerCase().startsWith(q)) || byName(a, b))
      .slice(0, 6);
    for (const it of matches) {
      box.append(el('button', { class: 'chip', type: 'button', text: it.name, onclick: () => addToList(it.name) }));
    }
  }

  function addToList(raw) {
    const name = str(raw, NAME_MAX);
    if (!name) return;
    $('#add-name').value = '';
    stopFind();
    let it = findByName(name);
    if (it && it.onList) {
      renderSuggestions();
      toast(`${it.name} is already on your list`);
      return;
    }
    commit(() => {
      if (it) {
        putOnList(it);
      } else {
        unfold('buy');
        it = newItem({ name, categoryId: suggestCategory(name), onList: true });
        state.items.push(it);
      }
    });
    askKeep(it, '#keep-bar');
    if (!it.stopId && !it.choices.length && !it.looked) queueLookup(it.id);
  }

  // ---------- Prices on the list ----------
  //
  // Looked up when the list is on screen and held in memory only: they are never saved
  // or shared, because they change and Kroger does not allow keeping them.

  const prices = new Map(); // store and product number -> { at, price, sale }; no price: price is 0
  const PRICE_FRESH = 30 * 60 * 1000; // looked up again after this
  const PRICE_OLD = 2 * 60 * 60 * 1000; // and no longer shown after this
  const PRICE_BATCH = 50; // the most Kroger takes at once
  let priceBusy = false;
  let priceRetry = 0; // after a problem, not before this time

  // The product an item stands for: the one picked, else the newest barcode.
  const productOf = (it) => it.buyAs || (it.codes.length ? it.codes[it.codes.length - 1].slice(0, 13) : '');
  const priceKey = (id) => state.settings.storeId + ':' + id;
  const notePrice = (id, p) => prices.set(priceKey(id), { at: Date.now(), price: p && p.price > 0 ? p.price : 0, sale: p && p.price > 0 && p.sale > 0 ? p.sale : 0 });
  function priceOf(it) {
    const id = productOf(it);
    const hit = id && lookupReady() ? prices.get(priceKey(id)) : null;
    return hit && hit.price > 0 && Date.now() - hit.at < PRICE_OLD ? hit : null;
  }
  // How many packages to buy. Weights are counted as one, because Kroger sells packages.
  const packages = (it) => (byWeight(it) ? 1 : Math.min(99, Math.max(1, Math.ceil(it.listQty))));

  // A place in a row for its price, filled in without redrawing the list.
  function priceSlot(it) {
    if (!productOf(it) || !lookupReady()) return null;
    const slot = el('span', { class: 'price-slot', dataset: { item: it.id } });
    fillSlot(slot, it);
    return slot;
  }
  function fillSlot(slot, it) {
    const p = priceOf(it);
    slot.replaceChildren(...(p ? [priceText(p), saveTag(p)].filter(Boolean) : []));
  }

  function drawTotal() {
    const box = $('#list-total');
    if (!box) return;
    const todo = state.items.filter((i) => i.onList && !i.inCart);
    const priced = todo.filter(priceOf);
    const cents = priced.reduce((sum, i) => sum + Math.round((priceOf(i).sale || priceOf(i).price) * 100) * packages(i), 0);
    const saved = priced.reduce((sum, i) => sum + saving(priceOf(i)) * packages(i), 0);
    const skipped = todo.length - priced.length;
    box.hidden = !priced.length;
    box.replaceChildren(
      el('p', {}, el('span', { text: 'Estimated total' }), el('strong', { text: money(cents / 100) })),
      saved ? el('p', { class: 'list-save' }, el('span', { text: 'Saved by sale prices' }), el('span', { text: money(saved / 100) })) : '',
      el('p', { class: 'hint', text: 'Before tax, fees and coupons.' + (priced.some(byWeight) ? ' Items listed by weight count as one package.' : '')
        + (skipped ? ` ${plural(skipped, 'item')} without a price ${skipped === 1 ? 'is' : 'are'} not counted.` : '') }));
  }

  function drawPrices() {
    for (const slot of $$('#list-body .price-slot')) {
      const it = state.items.find((i) => i.id === slot.dataset.item);
      if (it) fillSlot(slot, it);
    }
    drawTotal();
  }

  async function loadPrices() {
    if (priceBusy || tab !== 'list' || document.hidden || !lookupReady() || Date.now() < priceRetry) return;
    const store = state.settings.storeId;
    const want = new Map(); // product number -> an item it belongs to
    for (const it of state.items) {
      const id = productOf(it);
      if (!id || !(it.onList || lastOpen(it))) continue;
      const hit = prices.get(priceKey(id));
      if (!hit || Date.now() - hit.at > PRICE_FRESH) want.set(id, it);
    }
    if (!want.size) return;
    priceBusy = true;
    try {
      const ids = [...want.keys()];
      const alone = [];
      for (let i = 0; i < ids.length; i += PRICE_BATCH) {
        const batch = ids.slice(i, i + PRICE_BATCH);
        const data = await relay('/prices', { ids: batch.join(','), loc: store });
        if (store !== state.settings.storeId) return;
        const got = new Map((Array.isArray(data.prices) ? data.prices : []).map((p) => [p.upc, p]));
        // If not one of them came with a price, Kroger left prices out: they are asked for singly.
        const any = [...got.values()].some((p) => p.price > 0);
        for (const id of batch) {
          if (any && got.has(id)) notePrice(id, got.get(id));
          else alone.push(id);
        }
        drawPrices();
      }
      // Aisle lookups under way bring prices too, so those are not asked for twice.
      if (alone.length) await chain;
      const work = async () => {
        while (alone.length) {
          const id = alone.shift();
          const it = want.get(id);
          const hit = prices.get(priceKey(id));
          if (hit && Date.now() - hit.at < PRICE_FRESH) continue;
          const p = it.buyAs ? await productById(id) : await fetchProduct(it.codes[it.codes.length - 1]);
          if (store !== state.settings.storeId) return;
          notePrice(id, p);
          drawPrices();
        }
      };
      await Promise.all([work(), work(), work(), work()]);
      drawPrices();
    } catch (err) {
      priceRetry = Date.now() + 60000; // no signal, or the relay is older: the list works without prices
    } finally {
      priceBusy = false;
    }
    // Something may have been added meanwhile.
    if (Date.now() >= priceRetry) loadPrices();
  }

  // ---------- Kroger products while adding ----------
  //
  // Typing in the Add box also searches the store. Prices and stock are only shown,
  // never saved: they change, and Kroger does not allow keeping them.

  const find = { run: 0, timer: 0, term: '', list: [], start: 0, more: false, busy: false, problem: '', ask: '' }; // ask: added, and not yet asked how many to keep
  const FIND_PAGE = 10;
  const FIND_LAST = 250; // Kroger skips no further than this

  function stopFind() {
    clearTimeout(find.timer);
    find.run++;
    Object.assign(find, { term: '', list: [], start: 0, more: false, busy: false, problem: '' });
    drawFind();
  }

  // Waits for a pause in the typing, so that each word is one search and not five.
  function typedFind() {
    clearTimeout(find.timer);
    const term = searchWords($('#add-name').value);
    if (term.length < 3 || !lookupReady()) { stopFind(); return; }
    if (term === find.term) return;
    find.timer = setTimeout(() => runFind(term, false), 600);
  }

  async function runFind(term, next) {
    const run = ++find.run;
    find.term = term;
    find.busy = true;
    find.problem = '';
    if (!next) find.start = 0;
    drawFind();
    try {
      const data = await relay('/products', { term, loc: state.settings.storeId, limit: String(FIND_PAGE), start: String(find.start) });
      if (run !== find.run) return;
      const all = Array.isArray(data.products) ? data.products : [];
      // The order can shift between pages, so a product may come round twice.
      const have = new Set(next ? find.list.map((p) => p.upc) : []);
      const fresh = all.filter((p) => goodProduct(p) && !have.has(p.upc) && have.add(p.upc));
      find.list = next ? find.list.concat(fresh) : fresh;
      find.start += FIND_PAGE;
      find.more = all.length === FIND_PAGE && fresh.length > 0 && find.start <= FIND_LAST;
    } catch (err) {
      if (run !== find.run) return;
      if (!next) find.list = [];
      find.problem = err.code === 'network' ? 'Kroger products need a signal.' : `Kroger could not be searched. ${err.message}`;
    }
    find.busy = false;
    drawFind();
  }

  const productCode = (p) => canonCode(p.upc + checkDigit(p.upc)) || '';
  const money = (n) => '$' + Number(n).toFixed(2);
  const priceText = (p) => (p.price > 0 ? el('span', { class: 'price' },
    p.sale > 0 ? [el('span', { text: money(p.sale) }), el('s', { 'aria-label': 'regular price ' + money(p.price), text: money(p.price) })] : el('span', { text: money(p.price) })) : null);

  const saving = (p) => (p.sale > 0 ? Math.round(p.price * 100) - Math.round(p.sale * 100) : 0); // in cents
  const saveTag = (p) => (saving(p) > 0 ? tag('Save ' + money(saving(p) / 100), 'info') : null);
  // Where a product is in the store, in the words this list uses.
  function productPlace(p) {
    const spot = productSpot(p);
    const where = spot ? peekStop(spot.area, spot.number) : null;
    return where ? (where.id ? stopById(where.id).name : where.name) : '';
  }

  // One Kroger product to tap: picture, full name, size, aisle, price and stock.
  function productButton(p, onclick, notes = []) {
    const place = productPlace(p);
    return el('button', { class: 'btn option cart-option', type: 'button', onclick },
      picture('find-' + p.upc, [p.upc], 'pic-row'),
      el('span', { class: 'cart-option-text' },
        el('span', { text: p.name }),
        el('small', { text: [p.size, place].filter(Boolean).join(' \u00b7 ') }),
        el('span', { class: 'find-tags' },
          priceText(p),
          saveTag(p),
          p.stock === 'TEMPORARILY_OUT_OF_STOCK' ? tag('Out of stock', 'warn') : p.stock === 'LOW' ? tag('Few left', 'warn') : null,
          notes.map((n) => tag(n, 'info')))));
  }

  // The item adding this product would go to: the one with its barcode, else the one with its name.
  const productItem = (p) => (productCode(p) && findByCode(productCode(p))) || itemNamed(krogerName(p));

  // Add, or the amount once it is on the list. Another size of something listed takes its place.
  function productControl(p) {
    const it = productItem(p);
    if (it && it.onList && !it.inCart && productOf(it) === p.upc) {
      const box = listStepper(it);
      const [less, more] = box.querySelectorAll('button');
      less.dataset.key = 'less-' + p.upc;
      more.dataset.key = 'add-' + p.upc;
      return box;
    }
    const text = it && it.inCart ? 'Got it' : it && it.onList ? 'Use this' : 'Add';
    return el('button', { class: 'btn primary find-add', type: 'button', dataset: { key: 'add-' + p.upc }, disabled: !!it && it.inCart,
      'aria-label': `${text}: ${[p.name, p.size].filter(Boolean).join(', ')}`, text, onclick: () => addProduct(p) });
  }

  // Puts the keyboard back on the button it was on after a redraw.
  function refocus(box, held) {
    if (!held) return;
    const at = (key) => [...box.querySelectorAll('[data-key]')].find((b) => b.dataset.key === key);
    const back = at(held) || at(held.replace('less-', 'add-'));
    if (back) back.focus({ preventScroll: true });
  }

  // Done with the results: now is the time to ask about the last thing added, not in between.
  function closeFind() {
    const it = state.items.find((i) => i.id === find.ask);
    $('#add-name').value = '';
    find.ask = '';
    stopFind();
    renderSuggestions();
    if (it && it.onList) askKeep(it, '#keep-bar');
  }

  // ----- One product in full -----

  let shownProduct = null;

  function openProduct(p) {
    shownProduct = p;
    drawProduct();
    const dlg = $('#product-dialog');
    dlg.showModal();
    dlg.scrollTop = 0;
  }

  function drawProduct() {
    const p = shownProduct;
    const held = $('#product-do').contains(document.activeElement) && document.activeElement.dataset.key;
    const code = productCode(p);
    const it = code && findByCode(code);
    const img = picture('product-' + p.upc, [p.upc], 'pic-product');
    if (img && !img.dataset.large) {
      img.dataset.large = '1';
      const large = new Image();
      large.referrerPolicy = 'no-referrer';
      large.onload = () => { img.src = large.src; };
      large.src = PIC_LARGE + p.upc;
    }
    $('#product-pic').replaceChildren(...(img ? [img] : []));
    $('#product-name').textContent = p.name;
    $('#product-price').replaceChildren(...[priceText(p), saveTag(p)].filter(Boolean));
    const stock = { TEMPORARILY_OUT_OF_STOCK: 'Out of stock', LOW: 'Few left', HIGH: 'In stock' }[p.stock] || '';
    const facts = [
      ['Size', p.size], ['Brand', p.brand], ['Where', productPlace(p)], ['Stock', stock],
      ['At home', it && it.tracked ? (it.qty > 0 ? `${stockText(it)}${it.open > 0 ? ', ' + openText(it) : ''}` : 'None') : ''],
    ].filter(([, text]) => text);
    $('#product-facts').replaceChildren(...facts.flatMap(([k, text]) => [el('dt', { text: k }), el('dd', { text })]));
    $('#product-link').href = KROGER_PAGE + p.upc;
    $('#product-do').replaceChildren(productControl(p));
    refocus($('#product-do'), held);
  }

  function drawFind() {
    const box = $('#add-find');
    box.hidden = !find.term;
    if (!find.term) { box.replaceChildren(); return; }
    const held = box.contains(document.activeElement) && document.activeElement.dataset.key;
    const note = find.problem || (find.busy && !find.list.length ? 'Searching Kroger\u2026'
      : !find.list.length ? 'Kroger found nothing by that name.' : 'Tap Add on as many as you like, or tap one to see more.');
    box.replaceChildren(
      el('div', { class: 'find-head' },
        el('h2', { text: 'At Kroger' }),
        el('button', { class: 'btn small', type: 'button', text: 'Done', onclick: closeFind })),
      el('p', { class: 'hint', role: 'status', text: note }),
      ...find.list.map((p) => {
        const code = productCode(p);
        const it = code && findByCode(code);
        const b = productButton(p, () => openProduct(p), it && it.tracked && it.qty > 0 ? ['Have ' + amountText(it)] : []);
        b.dataset.key = p.upc;
        return el('div', { class: 'find-row' }, b, productControl(p));
      }),
      find.more ? el('button', { class: 'btn', type: 'button', dataset: { key: 'more' }, text: find.busy ? 'Searching\u2026' : 'Show more', disabled: find.busy, onclick: () => runFind(find.term, true) }) : '',
      find.list.length > 4 ? el('button', { class: 'btn', type: 'button', dataset: { key: 'done' }, text: 'Done', onclick: () => { closeFind(); window.scrollTo(0, 0); } }) : '',
      find.list.some((p) => p.price > 0) ? el('p', { class: 'hint', text: 'Prices and stock are what Kroger shows now for your store. They can change by checkout.' }) : '');
    refocus(box, held);
  }

  async function addProduct(p) {
    const code = productCode(p);
    const name = krogerName(p);
    let it = productItem(p);
    if (it && it.onList && (it.inCart || !code || productOf(it) === p.upc)) {
      toast(it.inCart ? `${it.name} is already checked off on your list` : `${it.name} is already on your list`);
      return;
    }
    if (!it) {
      // It may be something you already keep under a name of your own, not yet tied to a product.
      const like = itemsLike(p.name, '').filter((x) => !x.codes.length).slice(0, 3);
      if (like.length) {
        const answer = await choiceDialog('Is this one of your items?', name,
          [...like.map((x) => [x.id, 'Same as ' + x.name, 'Keeps your name and count, and buys this product']), ['new', 'Add as a new item', 'Counted separately']]);
        if (!answer) return;
        it = answer === 'new' ? null : state.items.find((x) => x.id === answer) || null;
      }
    }
    const was = !!it && it.onList;
    notePrice(p.upc, p);
    commit(() => {
      if (!it) {
        unfold('buy');
        it = newItem({ name, categoryId: suggestCategory(name), onList: true });
        state.items.push(it);
      } else if (!it.onList) {
        putOnList(it);
      }
      if (code && !findByCode(code)) attachCode(it, code, p);
      it.buyAs = p.upc;
    }, { undo: true, message: was ? `${it.name} is on your list, now as ${p.size ? 'the ' + str(p.size, 20) + ' one' : 'this product'}` : 'Added to your list' });
    // The results stay open, so several can be added from one search.
    renderSuggestions();
    if (it.tracked && !it.asked) find.ask = it.id;
    if (!it.stopId && !it.choices.length && !it.looked) queueLookup(it.id);
  }

  // ----- "Keep on hand" question -----
  // Asked once per item, the first time it is typed in or scanned. The answer is the item's
  // low-stock number (min), so it is remembered and can be changed on the item's screen.
  const KEEP_MAX = 99;
  const KEEP_HOSTS = ['#keep-bar', '#scan-keep'];
  let keep = null; // { id, host, baseQty, lastQty } while a question is showing

  const keepItem = () => (keep ? state.items.find((i) => i.id === keep.id) || null : null);

  function askKeep(it, host) {
    keep = null;
    if (it && it.tracked && !it.asked) {
      it.asked = true; // asked once; leaving the bar alone counts as "no"
      save();
      const byHand = it.onList && !it.auto && !it.inCart;
      keep = { id: it.id, host, baseQty: byHand ? it.listQty : 0, lastQty: byHand ? it.listQty : -1 };
    }
    drawKeep();
  }

  function closeKeep() {
    if (!keep) return;
    keep = null;
    drawKeep();
  }

  function setKeep(n) {
    const it = keepItem();
    if (!it) return closeKeep();
    const k = keep;
    commit(() => {
      it.min = clampInt(n, 0, KEEP_MAX, 0);
      it.asked = true;
      syncLowStock(it);
      // An entry that was added by hand asks for enough to get back up to the number,
      // unless its quantity has been changed on the list since the question appeared.
      if (it.onList && !it.auto && !it.inCart && it.listQty === k.lastQty) {
        it.listQty = Math.max(k.baseQty, isLow(it) ? needQty(it) : 1);
        k.lastQty = it.listQty;
      }
    });
  }

  // Under the amount in the item form: how many pieces that is, and a way to use some.
  const formItem = () => (editing && editing.id ? state.items.find((i) => i.id === editing.id) : null) || null;
  function drawPieces() {
    const it = formItem();
    const name = $('#f-name').value;
    // A number in the name fills the box, until something is typed there.
    if (!editing.packTouched) $('#f-pack').value = (it && it.pack) || packSize({ name, unit: '' }) || '';
    const now = { name, unit: $('#f-unit').value.trim(), qty: num($('#f-qty').value), pack: clampInt($('#f-pack').value, 1, 96, 0) };
    const pack = packOf(now);
    const some = !!pack && now.qty > 0;
    const undo = !!editing.used && !!it && it.qty === editing.used.after;
    // Used takes from what is saved, so it waits while something here is not.
    const same = !!it && it.tracked && it.qty === now.qty && it.unit === now.unit && packOf(it) === pack;
    $('#f-pieces-row').hidden = !some && !undo;
    $('#f-pieces').textContent = some
      ? `You have ${now.qty % 1 ? amountText(now) : piecesIn(now.qty, pack)}.${it && it.tracked && !same ? ' Save to use some of it.' : ''}`
      : 'All used, so it is on your list.';
    $('#f-used').hidden = !(some && same);
    $('#f-used-undo').hidden = !undo;
  }
  // The item changed while its form is open: parts of the form nobody touched follow along.
  function refreshForm() {
    const it = formItem();
    if (!it) return;
    const { shown } = editing;
    if ($('#f-qty').value === shown.qty) $('#f-qty').value = shown.qty = fmtQty(it.qty);
    if ($('#f-open').checked === shown.open) $('#f-open').checked = shown.open = it.open > 0;
    if ($('#f-onlist').checked === editing.initialOnList) $('#f-onlist').checked = editing.initialOnList = it.onList;
    drawPieces();
  }

  function keepHint(it) {
    if (!(it.min > 0)) return 'Off. Tap + to have it add itself to your list when you run low.';
    let tail = '';
    if (isLow(it) && it.onList && !it.inCart) tail = it.auto ? ', so it is on your list' : `, so your list says buy ${fmtQty(it.listQty)}`;
    return `Goes on your list when you have fewer than ${fmtQty(it.min)}. You have ${amountText(it)} now${tail}.`;
  }

  function drawKeep() {
    for (const host of KEEP_HOSTS) {
      const box = $(host);
      const mine = !!keep && keep.host === host;
      const it = mine ? keepItem() : null;
      const show = !!it && it.tracked && (host === '#scan-keep' ? scan.open : tab === 'list' && it.onList);
      if (mine && !show) keep = null;
      if (!show) {
        box.hidden = true;
        box.replaceChildren();
        continue;
      }
      const held = box.contains(document.activeElement) ? document.activeElement.dataset.k : '';
      const n = Math.min(KEEP_MAX, it.min);
      box.replaceChildren(
        el('div', { class: 'keep-top' },
          el('p', { class: 'keep-q' }, 'Keep how many ', el('b', { text: it.name }), ' on hand?'),
          el('div', { class: 'stepper' },
            el('button', { type: 'button', 'data-k': 'minus', 'aria-label': 'Keep one fewer on hand: ' + it.name, disabled: n <= 0, onclick: () => setKeep(Math.ceil(n) - 1), text: '\u2212' }),
            el('span', { class: 'stepper-value', text: n > 0 ? fmtQty(n) : 'Off' }),
            el('button', { type: 'button', 'data-k': 'plus', 'aria-label': 'Keep one more on hand: ' + it.name, disabled: n >= KEEP_MAX, onclick: () => setKeep(Math.floor(n) + 1), text: '+' }))),
        el('div', { class: 'keep-row' },
          el('p', { class: 'keep-hint', text: keepHint(it) }),
          el('button', { class: 'btn small', type: 'button', 'data-k': 'done', text: 'Done', onclick: closeKeep })));
      box.hidden = false;
      if (held) {
        const again = box.querySelector(`[data-k="${held}"]`);
        const target = again && !again.disabled ? again : box.querySelector('[data-k="plus"]');
        if (target && !target.disabled) target.focus();
      }
    }
  }

  // ----- Past items -----
  // Everything the app remembers that is not on the list, so it can go back on with one tap.

  let pastTouched = new Set(); // rows changed since the sheet opened; they stay put so a mis-tap is easy to reverse

  function openPast() {
    closeKeep();
    pastTouched = new Set();
    $('#past-search').value = '';
    renderPast();
    const dlg = $('#past-dialog');
    dlg.showModal();
    dlg.scrollTop = 0;
  }

  // Splits past items into headed groups for the chosen order. A null title means no heading.
  function pastGroups(items, mode) {
    const groups = [];
    const push = (title, rows, pill) => { if (rows.length) groups.push({ title, rows, pill: !!pill }); };
    if (mode === 'category') {
      const cats = state.categories.slice().sort((a, b) => ((a.id === 'other') - (b.id === 'other')) || byName(a, b));
      const known = new Set(cats.map((c) => c.id));
      for (const c of cats) {
        push(c.name, items.filter((i) => i.categoryId === c.id || (c.id === 'other' && !known.has(i.categoryId))).sort(byName));
      }
    } else if (mode === 'aisle') {
      // The same walking order as the grocery list.
      const placed = new Set();
      for (const st of state.stops) {
        const rows = items.filter((i) => effectiveStop(i) === st.id).sort(byShelfOrder);
        rows.forEach((i) => placed.add(i.id));
        push(st.name, rows, true);
      }
      push('No area yet', items.filter((i) => !placed.has(i.id)).sort(byName));
    } else if (mode === 'recent') {
      const dated = items.filter((i) => i.bought).sort((a, b) => b.bought.localeCompare(a.bought) || byName(a, b));
      const undated = items.filter((i) => !i.bought).sort(byName);
      push(undated.length ? 'Bought most recently' : null, dated);
      push('No purchase recorded yet', undated);
    } else {
      const isOut = (i) => i.tracked && i.qty <= 0;
      const out = items.filter(isOut).sort(byName);
      push('Out of stock', out);
      push(out.length ? 'Other items' : null, items.filter((i) => !isOut(i)).sort(byName));
    }
    return groups;
  }

  function renderPast() {
    const dlg = $('#past-dialog');
    const list = $('#past-list');
    const mode = state.settings.pastSort;
    const q = $('#past-search').value.trim().toLowerCase();
    const known = state.items.filter((i) => !i.onList || pastTouched.has(i.id));
    const shown = known.filter((i) => !q || searchText(i).includes(q));

    const active = document.activeElement && document.activeElement.closest ? document.activeElement.closest('.past-row') : null;
    const focusId = active ? active.dataset.id : null;
    const scrolled = dlg.scrollTop;

    const nodes = [];
    if (!shown.length) {
      nodes.push(q && known.length
        ? emptyState('No matches', 'No past item has that in its name.')
        : state.items.length
          ? emptyState('Nothing to add', 'Everything the app remembers is already on your list.')
          : emptyState('Nothing here yet', 'Items you add or scan are remembered here once they are off your list.'));
    } else {
      for (const g of pastGroups(shown, mode)) {
        if (g.title) nodes.push(groupHeader(g.title, { pill: g.pill, count: g.rows.length }));
        nodes.push(card(g.rows.map((it) => pastRow(it, mode))));
      }
    }
    list.replaceChildren(...nodes);

    $('#past-sort').hidden = !known.length;
    $$('#past-sort button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sort === mode)));
    const added = state.items.filter((i) => i.onList && pastTouched.has(i.id)).length;
    const hint = $('#past-hint');
    hint.hidden = !shown.length;
    hint.textContent = added
      ? `${plural(added, 'item')} added to your list. Tap one again to take it back off.`
      : 'Tap an item to put it on your grocery list.';

    dlg.scrollTop = scrolled;
    if (focusId != null) {
      const again = $$('.past-row', list).find((r) => r.dataset.id === focusId);
      if (again) again.focus({ preventScroll: true });
    }
  }

  // "today", "3 days ago" for the last week, otherwise the date.
  function boughtText(it) {
    const d = daysUntil(it.bought);
    return 'Bought ' + (d != null && d <= 0 && d >= -6 ? relDays(d) : fmtDate(it.bought));
  }

  function pastPic(it) {
    const pic = itemPicture(it, 'pic-row', 'past:');
    // The row itself is one big button, so the picture takes its own taps.
    return pic ? el('span', { class: 'pic-wrap', onclick: (e) => { e.stopPropagation(); showPicture(pic, it.name, it.brand); } }, pic) : null;
  }
  function pastRow(it, mode) {
    // What the heading already says is left off the line under the name.
    const words = [];
    if (mode === 'recent' && it.bought) words.push(boughtText(it));
    else if (mode !== 'category') words.push(catName(it.categoryId));
    if (it.tracked && it.qty > 0) words.push(`${stockText(it)} in stock${it.open > 0 ? ', ' + openText(it) : ''}`);
    if (brandText(it)) words.unshift(brandText(it));
    const tags = [
      it.tracked && it.qty <= 0 ? tag('Out', 'danger') : null,
      it.tracked && it.qty > 0 && isLow(it) ? tag('Low', 'warn') : null,
    ].filter(Boolean);
    return el('button', {
      class: 'row past-row' + (it.onList ? ' is-added' : ''),
      type: 'button',
      dataset: { id: it.id },
      'aria-pressed': String(it.onList),
      onclick: () => togglePast(it),
    },
      pastPic(it),
      el('span', { class: 'row-main' },
        el('span', { class: 'row-name' },
          it.name,
          it.codes.length ? el('span', { class: 'mini-icon', role: 'img', 'aria-label': 'Barcode saved' }, icon(ICON_BARCODE)) : null),
        words.length || tags.length ? el('span', { class: 'row-sub' },
          words.length ? el('span', { text: words.join(' \u00b7 ') }) : null,
          tags) : null),
      el('span', { class: 'past-mark', text: it.onList ? '\u2713 On list' : '+ Add' }));
  }

  function togglePast(it) {
    const adding = !it.onList;
    pastTouched.add(it.id);
    commit(() => { if (adding) putOnList(it); else takeOffList(it); });
    if (adding && !it.stopId && !it.choices.length && !it.looked) queueLookup(it.id);
  }

  function doneShopping() {
    const cart = state.items.filter((i) => i.onList && i.inCart);
    if (!cart.length) return;
    const snap = snapshot();
    const restocked = [];
    for (const it of cart) {
      const bought = it.listQty;
      takeOffList(it);
      markBought(it);
      if (it.tracked) {
        setQty(it, it.qty + bought);
        it.homeSet = true; // its place is shown on the next screen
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
    fillPacks();
    $$('#stock-filter button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.loc === stockFilter)));
    const body = $('#stock-body');
    body.replaceChildren();
    const q = stockSearch.trim().toLowerCase();
    const items = state.items.filter((i) => i.tracked
      && (stockFilter === 'all' || i.location === stockFilter)
      && (!q || searchText(i).includes(q)));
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

  const openText = (it) => (it.open > 0 ? `${it.open} open` : '');
  // Offered for everything in stock that is not sold by weight.
  const canOpen = (it) => it.qty > 0 && (it.open > 0 || !byWeight(it));
  function openCheck(it) {
    return el('label', { class: 'open-check' },
      el('input', { type: 'checkbox', checked: it.open > 0, 'aria-label': 'One is open: ' + it.name, onchange: (e) => commit(() => { it.open = fitOpen(e.target.checked ? 1 : 0, it.qty); }) }),
      'Open');
  }

  function expiryTag(it) {
    if (!(it.qty > 0) || !it.expiry) return null;
    const d = daysUntil(it.expiry);
    if (d < 0) return tag('Expired ' + fmtDate(it.expiry), 'danger');
    return tag('Use by ' + fmtDate(it.expiry), d <= state.settings.expiringDays ? 'warn' : '');
  }

  function listFromStock(it) {
    commit(() => putOnList(it), { undo: true, message: `Added ${it.name} to your list` });
    if (!it.stopId && !it.choices.length && !it.looked) queueLookup(it.id, true);
  }

  function stockRow(it) {
    const pic = itemPicture(it, 'pic-row', 'stock:');
    return el('div', { class: 'row' + (it.qty <= 0 ? ' is-out' : '') },
      pic ? picButton(it, pic) : null,
      el('div', { class: 'row-body' }, el('button', { class: 'row-main', type: 'button', onclick: () => openItem(it.id) },
        el('span', { class: 'row-name', text: it.name }),
        el('span', { class: 'row-sub' },
          brandText(it) ? el('span', { class: 'brand', text: brandText(it) }) : null,
          el('span', { text: catName(it.categoryId) }),
          packText(it) ? el('span', { text: packText(it) }) : null,
          it.qty <= 0 ? tag('Out', 'danger') : (isLow(it) ? tag('Low', 'warn') : null),
          expiryTag(it),
          it.onList ? tag('On list', 'info') : null)),
        canOpen(it) || !it.onList || packOf(it) ? el('div', { class: 'row-acts' },
          canOpen(it) ? openCheck(it) : null,
          packOf(it) && it.qty > 0 ? el('button', { class: 'tag-btn', type: 'button', text: 'Used', 'aria-label': 'Used some: ' + it.name, onclick: () => openUse(it) }) : null,
          it.onList ? null : el('button', { class: 'tag-btn', type: 'button', text: 'Add to list', 'aria-label': 'Add to list: ' + it.name, onclick: () => listFromStock(it) })) : null),
      stepper({
        value: it.qty,
        text: amountText(it),
        unit: / of /.test(amountText(it)) ? '' : it.unit,
        minusDisabled: it.qty <= 0,
        minusLabel: 'Use one: ' + it.name,
        plusLabel: 'Add one: ' + it.name,
        onMinus: () => changeStock(it, Math.max(0, it.qty - 1)),
        onPlus: () => changeStock(it, it.qty + 1),
      }));
  }

  // "Package of 12"; a package in use already says "8 of 12".
  function packText(it) {
    const pack = packOf(it);
    if (!pack || !(it.qty > 0) || / of /.test(amountText(it))) return '';
    return it.qty > 1 ? `${fmtQty(Math.round(it.qty))} packages of ${pack}` : `Package of ${pack}`;
  }

  // ----- Using some of the pieces in a package -----
  let using = null; // { id, n }
  function openUse(it) {
    using = { id: it.id, n: 1 };
    $('#use-name').textContent = it.name;
    drawUse();
    $('#use-dialog').showModal();
  }
  function drawUse() {
    const it = using && state.items.find((i) => i.id === using.id);
    const pack = packOf(it);
    if (!pack || !(it.qty > 0)) { $('#use-dialog').close(); return; }
    const have = piecesIn(it.qty, pack);
    using.n = Math.min(have, Math.max(1, using.n));
    const box = $('#use-count');
    const at = box.contains(document.activeElement) ? $$('button', box).indexOf(document.activeElement) : -1;
    box.replaceChildren(stepper({
      value: using.n,
      minusLabel: 'One fewer',
      plusLabel: 'One more',
      minusDisabled: using.n <= 1,
      onMinus: () => { using.n -= 1; drawUse(); },
      onPlus: () => { using.n += 1; drawUse(); },
    }));
    $$('button', box)[1].disabled = using.n >= have;
    if (at >= 0) $$('button', box)[at].focus();
    const left = have - using.n;
    $('#use-left').textContent = left ? `You have ${have}. That leaves ${left}.` : `You have ${have}. That is the last of it, so it goes on your list.`;
  }
  function saveUse() {
    const it = using && state.items.find((i) => i.id === using.id);
    $('#use-dialog').close();
    const pack = packOf(it);
    if (!pack) return;
    const left = Math.max(0, piecesIn(it.qty, pack) - using.n);
    const inForm = $('#item-dialog').open; // it covers the message at the bottom, so the form has its own Undo
    const before = pick(it, USE_CHANGES);
    commit(() => {
      setQty(it, packQty(left, pack));
      if (it.qty % 1 && !it.open) it.open = fitOpen(1, it.qty);
      if (it.qty <= 0 && !it.onList) putOnList(it);
      if (inForm) editing.used = { before, after: it.qty };
    }, inForm ? {} : { undo: true, message: left ? `${it.name}: ${left} left` : `${it.name} is used up, so it is on your list` });
    if (inForm) ($('#f-used').hidden ? $('#f-used-undo') : $('#f-used')).focus();
  }
  const USE_CHANGES = ['qty', 'open', 'onList', 'listQty', 'inCart', 'auto'];
  function undoUse() {
    const it = formItem();
    if (!it || !editing.used) return;
    commit(() => { Object.assign(it, editing.used.before); editing.used = null; });
    $('#f-used').focus();
  }

  // ----- How many come in a package -----
  // Kroger's size says it for things sold by the piece. Looked up once per product, many at a time.
  const PACKS_KEY = 'kitchen.packs.v1'; // product number -> pieces, or 0 when Kroger gives a weight; on this device only
  const packSeen = (() => { try { const v = JSON.parse(localStorage.getItem(PACKS_KEY)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (err) { return {}; } })();
  let packBusy = false;
  let packRetry = 0;
  const wantsPack = (i) => i.tracked && !i.pack && !!productOf(i) && (!i.unit || PACK_UNITS.test(i.unit)) && !packSize(i);
  async function fillPacks() {
    if (packBusy || document.hidden || !lookupReady() || Date.now() < packRetry) return;
    const fresh = [...new Set(state.items.filter((i) => wantsPack(i) && !has(packSeen, productOf(i))).map(productOf))];
    if (!fresh.length && !state.items.some((i) => wantsPack(i) && packSeen[productOf(i)] > 1)) return;
    packBusy = true;
    try {
      await null; // not in the middle of drawing
      for (let i = 0; i < fresh.length; i += PRICE_BATCH) {
        const batch = fresh.slice(i, i + PRICE_BATCH);
        const data = await relay('/prices', { ids: batch.join(','), loc: state.settings.storeId });
        const rows = Array.isArray(data.prices) ? data.prices : [];
        if (rows.length && !rows.some((p) => has(p, 'size'))) { packRetry = Infinity; break; } // a relay from before sizes
        for (const id of batch) packSeen[id] = 0;
        for (const p of rows) if (has(packSeen, p.upc)) packSeen[p.upc] = packFrom(p.size);
      }
      const keys = Object.keys(packSeen);
      for (const k of keys.slice(0, Math.max(0, keys.length - 1500))) delete packSeen[k];
      try { localStorage.setItem(PACKS_KEY, JSON.stringify(packSeen)); } catch (err) { /* it is only asked again */ }
      const known = state.items.filter((i) => wantsPack(i) && packSeen[productOf(i)] > 1);
      if (known.length) commit(() => known.forEach((i) => { i.pack = packSeen[productOf(i)]; }));
    } catch (err) {
      packRetry = Date.now() + 60000; // no signal
    } finally {
      packBusy = false;
    }
  }

  function changeStock(it, q) {
    const wasOnList = it.onList;
    commit(() => { if (q < it.qty) keepLoose(it, q); setQty(it, q); });
    if (!wasOnList && it.onList) toast(`${it.name} is low, so it was added to your list`);
  }

  // ---------- Meals ----------
  //
  // A meal names the items it takes and how much of each. "some" is for things used a bit
  // at a time (rice, oil): making the meal opens the package but does not take one away.
  // A part keeps the item's name as well, so it finds its item again if that was replaced.

  const partItem = (p) => state.items.find((i) => i.id === p.item) || findByName(p.name) || null;
  const partName = (p) => { const it = partItem(p); return it ? it.name : p.name; };
  const cents = (n) => Math.round(n * 100) / 100;

  // How much of a part is not at home. Things not kept in inventory are taken as there.
  function shortBy(p) {
    const it = partItem(p);
    if (!it) return p.some ? 1 : p.qty;
    if (!it.tracked) return 0;
    if (p.some) return it.qty > 0 ? 0 : 1;
    return Math.max(0, cents(p.qty - it.qty));
  }

  function renderMeals() {
    const r = getRelay();
    $('#here-open').hidden = !r.url || !r.key;
    $('#now-open').hidden = !sync.on || !r.url || !r.key; // the relay reads and saves in the shared copy
    const body = $('#meals-body');
    if (!state.meals.length) {
      body.replaceChildren(emptyState('No meals yet', 'A meal is a group of items you use together. Make one, then tap Make it when you cook and its items come out of your inventory.'));
      return;
    }
    body.replaceChildren(card([...state.meals].sort(byName).map(mealRow)));
  }

  function mealRow(m) {
    const short = m.parts.filter((p) => shortBy(p) > 0);
    const toBuy = short.filter((p) => { const it = partItem(p); return !it || !it.onList; });
    return el('div', { class: 'row meal-row' },
      el('div', { class: 'row-body' },
        el('button', { class: 'row-main', type: 'button', onclick: () => openMeal(m.id) },
          el('span', { class: 'row-name', text: m.name }),
          el('span', { class: 'row-sub' },
            el('span', { text: plural(m.parts.length, 'item') }),
            short.length ? tag(`Short on ${short.length}`, 'warn') : tag('Have everything', 'info'),
            short.length ? el('span', { class: 'brand', text: 'Need: ' + short.map(partName).join(', ') }) : null)),
        toBuy.length ? el('button', { class: 'tag-btn', type: 'button', text: 'Add missing to list', 'aria-label': 'Add missing to list: ' + m.name, onclick: () => buyFor(m.id) }) : null),
      el('div', { class: 'meal-btns' },
        el('button', { class: 'btn small', type: 'button', text: 'Make it', 'aria-label': 'Make it: ' + m.name, onclick: () => openMake(m.id) }),
        m.steps ? el('button', { class: 'btn small', type: 'button', text: 'Cook', 'aria-label': 'Cook: ' + m.name, onclick: () => openCook(m) }) : null));
  }

  // ----- The recipe page -----
  //
  // cook.html shows one recipe, all of it carried in its address after the #. That part is not
  // sent to the website, and it stays with the page when an iPhone hands it to another screen.

  // How much of a part, as a cook would say it.
  function cookAmount(p) {
    if (p.some) return 'some';
    if (!(p.qty > 0)) return '';
    const it = partItem(p);
    const pack = packOf(it);
    if (pack) return String(piecesIn(p.qty, pack));
    let n = fracQty(p.qty);
    if (n.includes('.') && !byWeight(it)) n = fracQty(nearQty(p.qty));
    const unit = it ? it.unit : '';
    return unit && unit !== 'ct' ? `${n} ${unit}` : n;
  }

  // "Kroger\u00ae Flour Tortillas, Soft Taco Size, 10 Count" without the marks and the package size.
  const cookName = (p) => partName(p).replace(/[\u00ae\u2122\u00a9]/g, '').replace(/,?\s*\b\d+[ -]?(?:count|ct|pack|pk)\b\.?/gi, '').replace(/\s+/g, ' ').trim() || partName(p);

  // An ingredient for the page: [amount, name]. A recipe amount that names the thing itself is
  // used as it is ("4 tortillas"); one with a comma or brackets goes around the name ("2 cloves garlic, minced").
  function cookLine(p) {
    const name = cookName(p);
    const say = str(p.say, SAY_MAX);
    if (!say) return [cookAmount(p), name];
    if (/^(?:to taste|as needed|as desired|for |optional)/i.test(say)) return ['', `${name}, ${say}`];
    const cut = say.search(/\s*(?:,|\()/);
    const amount = cut < 0 ? say : say.slice(0, cut);
    const main = wordsOf(name.split(',')[0]).pop();
    if (main && wordsOf(amount).includes(main)) {
      const n = /^[\d\s./\u00bc-\u00be\u2153-\u215e\u2013-]+(?=\s)/.exec(say);
      return n ? [n[0].trim(), say.slice(n[0].length).trim()] : ['', say];
    }
    // "2 large" of Large Eggs is 2 Large Eggs.
    const inName = wordsOf(name);
    const short = amount.split(' ').filter((w, n) => !n || !wordsOf(w).length || !wordsOf(w).every((x) => /[a-z]/.test(x) && inName.includes(x))).join(' ');
    return [short, name + (cut < 0 ? '' : say.slice(cut).replace(/^\s*\(/, ' ('))];
  }

  // A step without its own number or bullet, as the page numbers them.
  const STEP_MARK = /^(?:step\s*\d{1,2}\s*(?:[:.)\u2013-]\s*|$)|\(?\d{1,2}[.)](?:\s+|$)|[-*\u2022]\s+)/i;
  const stepText = (line) => line.replace(STEP_MARK, '').trim();

  // The address of a household picture; '' when this device has no relay to get it from.
  function photoLink(pic) {
    const base = getRelay().url.replace(/\/+$/, '');
    return /^https?:\/\//.test(base) ? `${base}/pic/${pic.slice(6)}` : '';
  }

  function cookLink(name, parts, steps, pic) {
    const recipe = { n: name, p: (PHOTO.test(pic) ? photoLink(pic) : pic) || autoPic(name), i: parts.map(cookLine), s: cleanSteps(steps).split('\n').map(stepText).filter(Boolean) };
    const bytes = new TextEncoder().encode(JSON.stringify(recipe));
    let raw = '';
    for (const b of bytes) raw += String.fromCharCode(b);
    return new URL('cook.html', window.location.href.split('#')[0]).href.split('?')[0] + '#' + btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  // The app behind its own icon is not Safari, and only Safari can hand a page over.
  function openCook(m) {
    openRecipe(cookLink(m.name, m.parts, m.steps, m.pic));
  }

  function openRecipe(link) {
    if (navigator.standalone !== true) {
      follow(el('a', { href: link, target: '_blank', rel: 'noopener', hidden: true }));
      return;
    }
    let left = false;
    const gone = () => { left = true; };
    document.addEventListener('visibilitychange', gone, { once: true });
    window.addEventListener('blur', gone, { once: true });
    setTimeout(() => {
      document.removeEventListener('visibilitychange', gone);
      window.removeEventListener('blur', gone);
      if (!left) toast('If Safari did not open, tap the meal, then Copy recipe link, and paste it in Safari.');
    }, 2500);
    follow(el('a', { href: 'x-safari-' + link, hidden: true }));
  }

  function follow(a) {
    document.body.append(a);
    a.click();
    a.remove();
  }

  async function copyCook() {
    const steps = cleanSteps($('#m-steps').value);
    const said = $('#m-link-note');
    said.hidden = false;
    if (!steps) { said.textContent = 'Write the directions first.'; return; }
    if (steps.length > STEPS_MAX) { said.textContent = tooLong(steps); return; }
    try {
      await navigator.clipboard.writeText(cookLink(str($('#m-name').value, 60) || 'Recipe', mealDraft.parts, steps, $('#m-pic').value));
      said.textContent = 'Copied. Paste it in Safari\u2019s address bar.';
    } catch (err) {
      said.textContent = 'Copying did not work. Try again.';
    }
  }
  const tooLong = (steps) => `The directions are too long by ${steps.length - STEPS_MAX} characters. The most is about two pages.`;

  // The item for a part, made if it no longer exists.
  function needItem(p) {
    let it = partItem(p);
    if (!it) {
      it = newItem({ name: p.name, categoryId: suggestCategory(p.name) });
      state.items.push(it);
    }
    return it;
  }

  function buyFor(id) {
    const m = state.meals.find((x) => x.id === id);
    if (!m) return;
    const snap = snapshot();
    const fresh = [];
    let added = 0;
    for (const p of m.parts) {
      const short = shortBy(p);
      if (!(short > 0)) continue;
      const known = !!partItem(p);
      const it = needItem(p);
      p.item = it.id;
      if (!known) fresh.push(it.id);
      if (it.onList) continue;
      putOnList(it);
      it.listQty = Math.max(it.listQty, Math.ceil(short));
      added += 1;
    }
    save();
    render();
    toast(`${plural(added, 'item')} added to your list`, snap);
    fresh.forEach((x) => queueLookup(x, true));
  }

  // ---------- Meal ideas from an AI app ----------
  //
  // The app talks to no AI itself. It writes a question that is shared or copied by hand,
  // and reads the reply when it is pasted back.

  const IDEA_LINE = 'item | amount | unit | recipe amount';
  const IDEA_NAME = '(name of the meal)';
  const IDEA_STEP = '(short cooking step)';

  const IDEA_NUMBERED = 'number | ' + IDEA_LINE;
  const ideaStock = () => state.items.filter((i) => i.tracked && i.qty > 0)
    .sort((a, b) => (a.expiry || '9').localeCompare(b.expiry || '9') || byName(a, b));

  // With "numbered", each item has a number for the reply to name it by, whatever the AI does to its name.
  function ideaQuestion(note, numbered) {
    const have = ideaStock();
    return [
      'Suggest 3 meals I can cook at home, using mostly what I have. Use what expires soonest first, and do not use fresh food that is past its date.',
      ...(note ? ['Also: ' + note] : []),
      '',
      'List each meal in exactly this layout, so that my app can read it:',
      '',
      'MEAL: ' + IDEA_NAME,
      '- ' + (numbered ? IDEA_NUMBERED : IDEA_LINE),
      'STEPS:',
      '1. ' + IDEA_STEP,
      '',
      (numbered ? 'In that layout, "number" is the number in front of the item in my list, such as #7, or "buy" for things I do not have. For things I have,' : 'In that layout, for things I have,')
        + ' use the exact name and unit from my list, and a plain number for the amount. For items my list counts in pieces, give the number of pieces, such as 4. For part of a can, jar or package, use 0.25, 0.33, 0.5, 0.67 or 0.75. For things used a little at a time, such as oil, spices or rice, write "some" as the amount. Include what I would need to buy.',
      '"recipe amount" is how much the recipe takes the way a cookbook would say it, such as 2 tablespoons, 1 1/2 cups or 2 slices, without the name of the item. Give it for every item, also where the amount is "some".',
      'Under STEPS, give every step someone needs to cook the meal, one per line, with heat and times. Write amounts there the way a cook would say them, such as 4 tortillas, 1/2 jar or 1 1/2 lb, and never as decimals.',
      '',
      `Today is ${toISO(new Date())}. What I have:`,
      ...have.map((i, n) => `${numbered ? '#' + (n + 1) : '-'} ${i.name}: ${packOf(i) ? plural(piecesIn(i.qty, packOf(i)), 'piece') : fmtQty(i.qty) + (i.unit ? ' ' + i.unit : '')}${i.open > 0 ? ', ' + openText(i) : ''}${i.expiry ? ', expires ' + i.expiry : ''}`),
    ].join('\n');
  }

  const askText = () => ideaQuestion(str($('#ask-note').value, 200));

  function openAsk() {
    const any = state.items.some((i) => i.tracked && i.qty > 0);
    $('#ask-empty').hidden = any;
    $('#ask-share').hidden = !navigator.share;
    $('#ask-copy').className = 'btn' + (navigator.share ? '' : ' primary');
    $('#ask-done').hidden = true;
    $('#ask-more').open = false;
    $('#ask-preview').textContent = askText();
    $('#ask-dialog').showModal();
    $('#ask-dialog').scrollTop = 0;
  }

  function askSaid(text) {
    $('#ask-done').hidden = false;
    $('#ask-done').textContent = text;
  }

  async function shareAsk() {
    try {
      await navigator.share({ text: askText() });
      askSaid('When you have an answer, copy it, come back here and tap Paste a meal.');
    } catch (err) {
      if (err.name !== 'AbortError') askSaid('Sharing did not work. Tap Copy, then paste it into your AI app.');
    }
  }

  async function copyAsk() {
    try {
      await navigator.clipboard.writeText(askText());
      askSaid('Copied. Paste it into your AI app. Then copy its answer, come back here and tap Paste a meal.');
    } catch (err) {
      $('#ask-more').open = true;
      askSaid('Copying did not work. Press and hold the text below to copy it.');
    }
  }

  // ----- Apple's AI, by way of a shortcut -----
  //
  // A web page cannot use Apple's AI, but it can start a shortcut that does. The question
  // goes there, and the answer comes back, on the clipboard.

  const APPLE_KEY = 'kitchen.apple.v1'; // when the shortcut was last started, on this device only
  const APPLE_WAIT = 15 * 60 * 1000;
  const APPLE_LINK = 'shortcuts://run-shortcut?name=Kitchen%20Ideas';
  const hasShortcuts = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let appleWait = false; // the ideas screen is waiting for the shortcut

  const APPLE_SHOW_KEY = 'kitchen.appleshow.v1'; // whether its button is shown, on this device only
  function appleShown() {
    try { return hasShortcuts && localStorage.getItem(APPLE_SHOW_KEY) === '1'; } catch (err) { return false; }
  }
  function drawAppleChoice() {
    $('#apple-choice').hidden = !hasShortcuts;
    $('#apple-show').checked = appleShown();
    $('#apple-open').hidden = !appleShown();
  }
  function chooseApple(on) {
    try { localStorage.setItem(APPLE_SHOW_KEY, on ? '1' : '0'); } catch (err) { /* the switch goes back below */ }
    drawAppleChoice();
  }

  function appleStarted() {
    try { return Number(JSON.parse(localStorage.getItem(APPLE_KEY) || '{}').at) || 0; } catch (err) { return 0; }
  }
  function noteApple(at, waiting) {
    try { localStorage.setItem(APPLE_KEY, JSON.stringify({ at, waiting })); } catch (err) { /* only a convenience */ }
  }

  function endAppleWait() {
    if (!appleWait) return;
    appleWait = false;
    noteApple(appleStarted(), false);
  }

  function openApple() {
    showError('#apple-error', '');
    $('#apple-setup').open = !appleStarted();
    $('#apple-dialog').showModal();
    $('#apple-dialog').scrollTop = 0;
  }

  async function startApple() {
    try {
      await navigator.clipboard.writeText(ideaQuestion(str($('#apple-note').value, 200)));
    } catch (err) {
      showError('#apple-error', 'The question could not be copied. Close this and use Ask an AI instead.');
      return;
    }
    noteApple(Date.now(), true);
    $('#apple-dialog').close();
    openIdeas(true);
    $('#apple-link').click();
  }

  // The question is copied again: by now the clipboard may hold the last answer.
  async function againApple() {
    try {
      await navigator.clipboard.writeText(ideaQuestion(str($('#apple-note').value, 200)));
    } catch (err) {
      showError('#ideas-error', 'The question could not be copied. Close this and tap Ask Apple AI.');
      return;
    }
    showError('#ideas-error', '');
    $('#ideas-text').value = '';
    noteApple(Date.now(), true);
    $('#apple-link').click();
  }

  // The phone may have closed the app while the shortcut ran: back to where it was.
  function resumeApple() {
    let kept = null;
    try { kept = JSON.parse(localStorage.getItem(APPLE_KEY) || 'null'); } catch (err) { /* nothing to resume */ }
    if (!hasShortcuts || !kept || !kept.waiting || !(Date.now() - kept.at < APPLE_WAIT) || document.querySelector('dialog[open]')) return;
    tab = 'meals';
    render();
    openIdeas(true);
  }

  // ----- Ideas without leaving the app, by way of the relay -----

  let hereRun = 0; // goes up when a request is dropped, so that its answer is ignored
  let hereBusy = false;

  function openHere() {
    showError('#here-error', '');
    drawHere();
    $('#here-dialog').showModal();
    $('#here-dialog').scrollTop = 0;
  }

  function drawHere() {
    $('#here-busy').hidden = !hereBusy;
    $('#here-go').disabled = hereBusy;
    $('#here-note').disabled = hereBusy;
    $('#here-close').textContent = hereBusy ? 'Stop' : 'Close';
  }

  function stopHere() {
    hereRun++;
    hereBusy = false;
    drawHere();
  }

  async function startHere() {
    const run = ++hereRun;
    const ids = ideaStock().map((i) => i.id);
    hereBusy = true;
    showError('#here-error', '');
    drawHere();
    let awake = null;
    try { awake = await navigator.wakeLock.request('screen'); } catch (err) { /* not needed, only nicer */ }
    let text = '';
    let problem = '';
    try {
      const data = await relay('/ideas', null, null, { question: ideaQuestion(str($('#here-note').value, 200), true) }, false, 120000);
      text = typeof data.text === 'string' ? data.text : '';
    } catch (err) {
      problem = err.code === 'network' ? 'No answer came. Check your signal, keep Kitchen open while it works, and try again.'
        : err.status === 404 || err.status === 405 ? 'The relay is an older version without meal ideas. Update it in Cloudflare.' : err.message;
    }
    if (awake) awake.release().catch(() => {});
    if (run !== hereRun) return;
    stopHere();
    const found = problem ? [] : readIdeas(text, ids);
    if (!found.length) {
      showError('#here-error', problem || 'The answer had no meals the app could read. Try again.');
      return;
    }
    $('#here-dialog').close();
    openIdeas(false, { found, text });
  }

  // ----- One meal to cook now: the relay picks it, saves it and gives its recipe page -----

  let nowRun = 0;
  let nowBusy = false;
  let nowLink = '';

  function openNow() {
    nowLink = '';
    showError('#now-error', '');
    drawNow();
    $('#now-dialog').showModal();
    $('#now-dialog').scrollTop = 0;
  }

  function drawNow() {
    $('#now-ask').hidden = nowBusy || !!nowLink;
    $('#now-busy').hidden = !nowBusy;
    $('#now-done').hidden = !nowLink;
    $('#now-go').hidden = nowBusy || !!nowLink;
    $('#now-cook').hidden = !nowLink;
    $('#now-close').textContent = nowBusy ? 'Stop' : 'Close';
  }

  function stopNow() {
    nowRun++;
    nowBusy = false;
    drawNow();
  }

  async function startNow() {
    const run = ++nowRun;
    nowBusy = true;
    showError('#now-error', '');
    drawNow();
    let awake = null;
    try { awake = await navigator.wakeLock.request('screen'); } catch (err) { /* not needed, only nicer */ }
    let data = null;
    let problem = '';
    try {
      await syncNow(); // the relay picks from the shared copy, so it needs this phone's last changes
      if (run === nowRun) data = await relay('/cook', null, null, { said: str($('#now-note').value, 200) }, false, 120000);
    } catch (err) {
      problem = err.code === 'network' ? 'No answer came. Check your signal, and look in Meals in case the meal was saved.'
        : err.status === 404 || err.status === 405 ? 'The relay is an older version without this. Update it in Cloudflare.' : err.message;
    }
    if (awake) awake.release().catch(() => {});
    if (run !== nowRun) return;
    nowBusy = false;
    // Only the recipe is taken from the answer. The page is always this app's own.
    const code = data && data.ok === true && typeof data.link === 'string' ? (/#([A-Za-z0-9_-]+)$/.exec(data.link) || [])[1] : '';
    if (!code) {
      showError('#now-error', problem || str(data && data.answer, 200) || 'The answer could not be read. Try again.');
      drawNow();
      return;
    }
    nowLink = new URL('cook.html', window.location.href.split('#')[0]).href.split('?')[0] + '#' + code;
    $('#now-done').textContent = str(data.answer, 200) || 'Your meal is ready.';
    drawNow();
    syncNow(); // brings the new meal to this phone
    // Some browsers only open a page right after a tap. The button is there for those.
    if (navigator.standalone === true) follow(el('a', { href: 'x-safari-' + nowLink, hidden: true }));
    else window.open(nowLink, '_blank');
  }

  // The part of a reply meant for reading: the steps, without the list for the app.
  function ideaSteps(text) {
    const at = text.search(/^[\s*#_]*MEAL:/m);
    const steps = (at < 0 ? text : text.slice(0, at)).replace(/\*\*|__|^#+\s*/gm, '').replace(/^[-*_\s]*$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
    return fracWords(steps).length > 80 && !steps.startsWith(ideaQuestion('').slice(0, 40)) ? fracWords(steps) : '';
  }

  // The steps in some lines of a reply, one per line. With numbered steps, what follows them is left out.
  function readSteps(lines) {
    const out = [];
    let numbers = false;
    let gap = false;
    for (const raw of lines) {
      const line = raw.replace(/\*\*|__|`/g, '').replace(/^\s*#+\s*/, '').replace(/\s+/g, ' ').trim();
      if (/^[-*_\s]*$/.test(line)) { gap = true; continue; }
      const numbered = /^(?:step\s*\d|\(?\d{1,2}[.)]\s)/i.test(line);
      const heading = /:$/.test(line) && line.length < 60;
      const text = stepText(line);
      if (numbers && !numbered && !heading) {
        if (gap && !/^[-*\u2022]\s/.test(line)) break;
        if (text) out[out.length - 1] += ' ' + text; // the rest of the step before
      } else if (text && text !== IDEA_STEP) {
        if (numbered && !numbers) { numbers = true; if (!out.every((x) => /:$/.test(x))) out.length = 0; } // an introduction
        out.push(text);
      }
      gap = false;
    }
    return cleanSteps(fracWords(out.join('\n'))).slice(0, STEPS_MAX);
  }

  // An answer with its steps apart from the lists: those under a line with the meal's name.
  function stepsByName(text, meals) {
    const at = text.search(/^[\s*#_]*MEAL:/m);
    if (at <= 0) return;
    const lines = text.slice(0, at).split(/\r?\n/);
    const plain = (x) => ' ' + wordsOf(x).join(' ') + ' ';
    const starts = meals.map((m) => lines.findIndex((x) => plain(x).includes(plain(m.name)) && x.length < m.name.length + 30));
    meals.forEach((m, n) => {
      if (m.steps || starts[n] < 0) return;
      const end = Math.min(...starts.filter((x) => x > starts[n]), lines.length);
      m.steps = readSteps(lines.slice(starts[n] + 1, end));
    });
  }

  // ----- Reading the reply -----

  // "1/2", "1 1/2", "\u00bd", "2-3" (the larger) or 0.5; null for "some" and "to taste".
  function ideaAmount(raw) {
    const t = String(raw).replace(/([\d]*)\s*([\u00bc-\u00be\u2153\u2154\u215b-\u215e])/g, (all, whole, f) => String(num(whole) + Math.round(FRACTIONS.find((x) => x[1] === f)[0] * 100) / 100)).trim();
    const one = (x) => {
      const m = /^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(x);
      if (m) return Number(m[3]) ? num(m[1]) + Number(m[2]) / Number(m[3]) : 0;
      return /^\d*\.?\d+$/.test(x) ? Number(x) : 0;
    };
    const n = Math.max(...t.replace(/^(about|approx\.?|~)\s*/i, '').split(/\s*(?:-|\u2013|to)\s*/).map(one));
    return n > 0 && n < 1000 ? Math.max(0.01, Math.round(n * 100) / 100) : null;
  }

  // An amount typed into a meal: 2, 0.5, 1/2 or \u00bd; 0 when it is not one.
  const typedAmount = (v) => { const t = v.trim().replace(',', '.').replace(/\.$/, ''); return Number(t) === 0 ? 0 : ideaAmount(t) || 0; };

  const UNIT_WORDS = { lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb', oz: 'oz', ounce: 'oz', ounces: 'oz' };
  const unitWord = (u) => {
    const t = String(u).toLowerCase().replace(/[^a-z ]/g, '').trim();
    return UNIT_WORDS[t] || (t.length > 3 ? t.replace(/(x|ch|sh|s)es$/, '$1').replace(/([^s])s$/, '$1') : t.replace(/^(\w{2,})s$/, '$1'));
  };
  // Kitchen measures: parts of a package, so they cannot be counted against one. Any other word
  // (can, roll, shaker) is taken as a whole package.
  const MEASURES = new Set(['cup', 'c', 'tablespoon', 'tbsp', 'tbs', 'teaspoon', 'tsp', 'g', 'gram', 'kg', 'kilogram', 'mg', 'ml', 'milliliter', 'l', 'liter', 'litre', 'oz', 'lb', 'fl oz', 'fluid oz', 'fluid ounce', 'floz', 'pint', 'pt', 'quart', 'qt', 'gallon', 'gal', 'pinch', 'dash', 'splash', 'drizzle', 'drop', 'handful', 'clove', 'slice', 'sprig', 'stalk', 'leaf', 'leave', 'stick', 'scoop', 'serving', 'spoonful', 'inch', 'strip', 'wedge']);
  // Words for single things, which may be fewer than a package holds.
  const SINGLES = new Set(['each', 'ea', 'piece', 'pc', 'ct', 'count', 'whole', 'item', 'unit']);

  // Whether an amount in one unit can be used as it is for an item counted in another.
  function sameCount(from, to) {
    if (from === to || from === '') return true;
    if (MEASURES.has(from) || MEASURES.has(to)) return false;
    return !(SINGLES.has(from) && to && !SINGLES.has(to));
  }

  // The items a name in a reply can stand for: the same words, or the same but for the item's brand in front.
  function ideaItems(name) {
    const exact = findByName(name);
    if (exact) return [exact];
    const key = (list) => [...list].sort().join(' ');
    const want = key(wordsOf(name));
    if (!want) return [];
    const same = state.items.filter((i) => key(wordsOf(i.name)) === want);
    if (same.length) return same;
    return state.items.filter((i) => {
      const words = wordsOf(i.name);
      const brand = wordsOf(i.brand);
      const marked = /^[^\u00ae\u2122]{1,40}[\u00ae\u2122]\s*(.+)$/.exec(i.name); // "Kroger\u00ae Black Beans"
      return (brand.length && words.length > brand.length && brand.every((w, n) => words[n] === w) && key(words.slice(brand.length)) === want)
        || (marked && key(wordsOf(marked[1])) === want);
    }).sort((a, b) => ((b.tracked && b.qty > 0) - (a.tracked && a.qty > 0)) || byName(a, b));
  }

  // One line of a meal, tied to the item it stands for.
  function ideaPart(rawName, rawQty, rawUnit, given, rawSay) {
    const name = str(rawName.replace(/[*_`]/g, '').replace(/^\[.\]\s*/, ''), NAME_MAX);
    if (!name) return null;
    const fits = given ? [given] : ideaItems(name);
    const said = { qty: str(rawQty, 20), unit: str(rawUnit.replace(/[*_`]/g, ''), 30) };
    const part = ideaFor(name, fits[0] || null, said, fits.map((i) => i.id));
    let say = fracWords(rawSay.replace(/[*_`]/g, '').replace(/^[-\u2013\u2014~\u2248\s]+/, '').replace(/\s+/g, ' ').trim());
    if (say.length > SAY_MAX) say = say.replace(/\s*\(.*$/, '');
    if (/^some$/i.test(say)) say = '';
    // An amount the inventory cannot use, such as 2 slices, is still right for the recipe.
    part.say = str(say || (part.some && ideaAmount(said.qty) != null ? fracWords([said.qty, said.unit].filter(Boolean).join(' ')) : ''), SAY_MAX);
    return part;
  }

  function ideaFor(name, it, said, fits) {
    const from = unitWord(said.unit);
    const to = it ? unitWord(it.unit) : '';
    let qty = ideaAmount(said.qty);
    let note = '';
    const pack = packOf(it);
    if (qty != null) {
      if (pack && !MEASURES.has(from)) {
        // Pieces, unless it plainly means packages.
        const packs = PACK_UNITS.test(from) || (qty < 1 && !SINGLES.has(from));
        qty = packQty(Math.max(1, packs ? piecesIn(qty, pack) : Math.round(qty)), pack);
      } else if (from === 'oz' && to === 'lb') qty = Math.max(0.01, Math.round((qty / 16) * 100) / 100);
      else if (from === 'lb' && to === 'oz') qty *= 16;
      else if (!sameCount(from, to)) { qty = null; note = `The recipe says ${[fracWords(said.qty), said.unit].filter(Boolean).join(' ')}.`; }
      else if (from !== 'lb' && from !== 'oz' && !(it && byWeight(it))) qty = nearQty(qty);
    }
    if (!it) note = [note, 'Not one of your items yet.'].filter(Boolean).join(' ');
    return { item: it ? it.id : '', name: it ? it.name : name, qty: qty == null ? 1 : qty, some: qty == null, note, idea: { name, said, fits } };
  }

  // More than one item fits a line: which one is meant?
  async function changeIdea(p) {
    const { name, said, fits } = p.idea;
    const open = fits.map((id) => state.items.find((i) => i.id === id)).filter(Boolean);
    const id = await choiceDialog('Which one?', `The recipe says ${name}.`, open.map((i) => [i.id, i.name, i.tracked ? (i.qty > 0 ? `Have ${stockText(i)}` : 'Out') : 'Not kept in inventory']));
    const it = id && state.items.find((i) => i.id === id);
    const at = mealDraft.parts.indexOf(p);
    if (!it || at < 0 || it === partItem(p)) return;
    if (inDraft(it)) { toast(`${it.name} is already in this meal`); return; }
    mealDraft.parts[at] = Object.assign(ideaFor(name, it, said, fits), { say: p.say });
    drawMealParts();
    drawMealSuggest();
  }

  // The meals in a pasted reply: lines "MEAL: name", each followed by "item | amount | unit".
  // "numbered" is the ids of the items by their number in the question, when it had numbers.
  function readIdeas(text, numbered) {
    const found = [];
    let meal = null;
    let steps = null; // the lines after STEPS
    for (const raw of String(text).slice(0, 60000).split(/\r?\n/)) {
      const line = raw.replace(/\u00a0/g, ' ').trim();
      const head = /^[\s#>*_\-\d.)]*meal(?:\s*\d+)?[*_\s]*:[*_\s]*(.+)$/i.exec(line);
      if (head) {
        const name = str(head[1].replace(/[*_`#]/g, ''), 60);
        steps = null;
        meal = name === IDEA_NAME || !name ? null : { name, parts: [], lines: [], steps: '' }; // the question itself, pasted along
        if (meal) found.push(meal);
        continue;
      }
      const under = /^[\s#>*_-]*(?:cooking )?(?:steps|directions|instructions|method)[*_\s]*(?::[*_\s]*(.*)|)$/i.exec(line);
      if (meal && under && !line.includes('|')) {
        steps = meal.lines;
        if (under[1]) steps.push(under[1]);
        continue;
      }
      if (steps && (/^\(?\d{1,2}[.)]\s/.test(line) || !/^[-*\u2022\s]*\|?[^|]*\|[^|]*(?:\||$)/.test(line))) { steps.push(raw); continue; }
      if (!meal || !line.includes('|')) continue;
      const cells = line.replace(/^[-*\u2022\s]*\|?/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      let given = null;
      const no = /^[*_`#\s]*(\d{1,4}|buy)[*_`.\s]*$/i.exec(cells[0]);
      if (no && cells.length > 1) {
        cells.shift();
        const it = numbered && state.items.find((i) => i.id === numbered[Number(no[1]) - 1]);
        // A number that has nothing in common with the name is a slip: the name counts.
        if (it && wordsOf(cells[0]).some((w) => wordsOf(it.name).includes(w))) given = it;
      }
      if (cells.every((c) => /^[-:\s]*$/.test(c)) || /^(item|ingredient|number)s?$/i.test(cells[0].replace(/[*_]/g, ''))) continue;
      if (/^0+(?:\.0+)?$/.test((cells[1] || '').replace(/[*_`]/g, ''))) continue; // listed, but not used
      const part = ideaPart(cells[0], cells[1] || '', cells[2] || '', given, cells[3] || '');
      if (part && meal.parts.length < PARTS_MAX && !meal.parts.some((p) => sameText(p.name, part.name))) meal.parts.push(part);
    }
    for (const m of found) { m.steps = readSteps(m.lines); delete m.lines; }
    stepsByName(String(text).slice(0, 60000), found);
    // A meal named twice counts once, with the longer list.
    const out = [];
    for (const m of found.filter((x) => x.parts.length)) {
      const i = out.findIndex((x) => sameText(x.name, m.name));
      if (i < 0) out.push(m);
      else {
        const kept = m.parts.length > out[i].parts.length ? m : out[i];
        kept.steps = kept.steps || m.steps || out[i].steps;
        out[i] = kept;
      }
    }
    return out.slice(0, 20);
  }

  let ideas = []; // the meals read from the last reply, until the screen closes

  let ideaText = '';
  let ideaHere = false; // these came from the button in the app, not from a paste

  function openIdeas(waiting, here) {
    ideas = here ? here.found : [];
    ideaText = here ? here.text : '';
    ideaHere = !!here;
    appleWait = waiting === true;
    $('#ideas-text').value = '';
    $('#ideas-clip').hidden = !(navigator.clipboard && navigator.clipboard.readText);
    showError('#ideas-error', '');
    drawIdeas();
    $('#ideas-dialog').showModal();
    $('#ideas-dialog').scrollTop = 0;
  }

  function findIdeas() {
    const text = $('#ideas-text').value;
    ideas = readIdeas(text);
    ideaText = text;
    // The question is still there while the AI has not answered.
    const asked = !ideas.length && text.includes('MEAL: ' + IDEA_NAME) && text.trim().startsWith(ideaQuestion('').slice(0, 40));
    if (asked) $('#ideas-text').value = '';
    showError('#ideas-error', ideas.length ? '' : asked ? (appleWait ? 'That is still the question, so there is no answer yet. Wait for Kitchen Ideas to finish, then tap Paste what I copied again.' : 'That is the question, not the answer. Copy the AI\u2019s answer, then paste it here.') : !$('#ideas-text').value.trim() ? 'Paste the answer first.'
      : 'No meals could be read. Copy the whole answer, down to the lines that start with MEAL. If there are none, ask the AI to "list the meals again in the layout I asked for".');
    if (ideas.length) endAppleWait();
    drawIdeas();
    if (ideas.length) $('#ideas-title').scrollIntoView({ block: 'start' });
  }

  async function clipIdeas() {
    try {
      $('#ideas-text').value = await navigator.clipboard.readText();
    } catch (err) {
      showError('#ideas-error', 'The app could not read what you copied. Press and hold in the box, then tap Paste.');
      return;
    }
    findIdeas();
  }

  const ideaSaved = (m) => state.meals.some((x) => sameText(x.name, m.name));

  function drawIdeas() {
    $('#ideas-input').hidden = ideas.length > 0;
    $('#ideas-wait').hidden = !appleWait;
    $('#ideas-how').hidden = appleWait;
    $('#ideas-find').hidden = ideas.length > 0;
    $('#ideas-title').textContent = ideaHere ? 'Meal ideas' : 'Paste a meal';
    $('#ideas-again').hidden = !ideas.length || ideaHere;
    const steps = ideas.some((m) => m.steps) ? ideas.filter((m) => m.steps).map((m) => m.name + '\n' + m.steps.split('\n').map((x, n) => `${n + 1}. ${x}`).join('\n')).join('\n\n') : ideas.length ? ideaSteps(ideaText) : '';
    $('#ideas-more').hidden = !steps;
    $('#ideas-steps').textContent = steps;
    $('#ideas-kept').textContent = !ideas.length ? '' : ideas.every((m) => m.steps) ? 'Nothing is kept until you tap Review and save the meal. Its directions are saved with it.'
      : 'Nothing is kept until you tap Review and save the meal. The directions could not be read for every meal, so check them there.';
    $('#ideas-list').hidden = !ideas.length;
    $('#ideas-list').replaceChildren(!ideas.length ? '' : card(ideas.map((m) => {
      const short = m.parts.filter((p) => !partItem(p) || shortBy(p) > 0);
      const saved = ideaSaved(m);
      return el('div', { class: 'row meal-row' },
        el('div', { class: 'row-body' }, el('div', { class: 'row-main' },
          el('span', { class: 'row-name', text: m.name }),
          el('span', { class: 'row-sub' },
            el('span', { text: plural(m.parts.length, 'item') }),
            short.length ? tag(`Short on ${short.length}`, 'warn') : tag('Have everything', 'info'),
            short.length ? el('span', { class: 'brand', text: 'Need: ' + short.map(partName).join(', ') }) : null))),
        el('button', { class: 'btn small', type: 'button', text: saved ? 'Saved' : 'Review', disabled: saved, 'aria-label': (saved ? 'Saved: ' : 'Review: ') + m.name, onclick: () => openMeal(null, m) }));
    })));
  }

  // ----- Making a new meal or changing one -----

  let mealDraft = null; // { id, parts } while the form is open

  // With an idea, the form starts out filled in from it and is not saved until Save.
  function openMeal(id, idea) {
    const m = id ? state.meals.find((x) => x.id === id) : null;
    if (id && !m) return;
    mealDraft = { id: m ? m.id : null, parts: m ? m.parts.map((p) => ({ ...p, name: partName(p) })) : idea ? idea.parts.map((p) => ({ ...p })) : [] };
    $('#meal-title').textContent = m ? 'Edit meal' : 'New meal';
    $('#m-name').value = m ? m.name : idea ? idea.name : '';
    $('#m-steps').value = m ? m.steps : idea ? idea.steps || '' : '';
    $('#m-link-note').hidden = true;
    $('#m-pic').replaceChildren(el('option', { value: '' }), ...PICS.map(([k, label]) => el('option', { value: k, text: label })));
    if (m && PHOTO.test(m.pic)) photoOption(m.pic);
    $('#m-pic').value = m ? m.pic : '';
    photoRun++;
    photoSaid('');
    drawPic();
    $('#m-add').value = '';
    $('#m-delete').hidden = !m;
    showError('#m-error', '');
    drawMealParts();
    drawMealSuggest();
    $('#meal-dialog').showModal();
    $('#meal-dialog').scrollTop = 0;
  }

  // The picture the recipe page will use, and what "Automatic" comes to for the name as typed.
  function drawPic() {
    const auto = autoPic($('#m-name').value);
    $('#m-pic').options[0].textContent = `Automatic: ${PICS.find(([k]) => k === auto)[1]}`;
    const own = PHOTO.test($('#m-pic').value);
    const src = (own && photoLink($('#m-pic').value)) || picFile(own ? auto : $('#m-pic').value || auto);
    $('#m-photo').textContent = [...$('#m-pic').options].some((o) => PHOTO.test(o.value)) ? 'Replace my picture' : 'Add a picture';
    if ($('#m-pic-show').getAttribute('src') !== src) $('#m-pic-show').setAttribute('src', src);
  }
  // ----- A picture of one's own -----

  const PHOTO_SIDE = 1000; // pixels along the longer side
  const PHOTO_CHARS = 380000; // of base64; the relay takes 400,000
  let photoRun = 0; // tells an upload that the form it was for has gone

  function photoOption(pic) {
    for (const o of [...$('#m-pic').options]) if (PHOTO.test(o.value)) o.remove();
    $('#m-pic').options[0].after(el('option', { value: pic, text: 'My picture' }));
  }

  function photoSaid(text, busy) {
    $('#m-photo-note').textContent = text;
    $('#m-photo-note').hidden = !text;
    $('#m-photo').disabled = !!busy;
    $('#m-save').disabled = !!busy;
  }

  // A smaller copy, drawn afresh, so the place and time a photo was taken do not go along.
  async function shrink(file) {
    const link = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = link;
      await img.decode();
      const scale = Math.min(1, PHOTO_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * scale));
      c.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      for (const q of [0.8, 0.65, 0.5, 0.35]) {
        const data = c.toDataURL('image/jpeg', q).split(',')[1] || '';
        if (data.length <= PHOTO_CHARS) return data;
      }
      return '';
    } finally {
      URL.revokeObjectURL(link);
    }
  }

  async function addPhoto() {
    const file = $('#m-photo-file').files[0];
    $('#m-photo-file').value = '';
    if (!file) return;
    const run = ++photoRun;
    photoSaid('Adding the picture\u2026', true);
    let problem = '';
    let id = '';
    try {
      const data = await shrink(file).catch(() => '');
      if (!data) problem = 'That picture could not be read. Try another one.';
      else id = str((await relay('/pic', null, null, { data }, false, 60000)).id, 40);
    } catch (err) {
      problem = err.code === 'network' ? 'The picture was not added. Check your signal and try again.'
        : err.status === 404 || err.status === 405 ? 'The relay is an older version without pictures. Update it in Cloudflare.' : err.message;
    }
    if (run !== photoRun) return;
    if (!problem && !PHOTO.test('photo:' + id)) problem = 'The picture was not added. Try again.';
    photoSaid(problem || 'Added. Tap Save to keep it with the meal.');
    if (problem) return;
    photoOption('photo:' + id);
    $('#m-pic').value = 'photo:' + id;
    drawPic();
  }

  function pickPhoto() {
    // Without phone syncing the relay cannot tell which pictures are still in use.
    if (!sync.on) { photoSaid('Your own pictures need phone syncing. Turn it on under Sharing in Setup.'); return; }
    $('#m-photo-file').click();
  }

  const picFile = (k) => (k === 'pot' ? 'recipe.jpg' : `pic-${k}.jpg`);

  // The amount of a part: pieces when the item comes in packs of them, otherwise what the item is counted in.
  function amountInput(p, pack, label, off) {
    const input = el('input', { class: 'amount', type: 'text', inputmode: 'decimal', autocomplete: 'off', maxlength: '8', value: !p.qty ? '' : pack ? String(piecesIn(p.qty, pack)) : fracQty(p.qty), disabled: off, 'aria-label': label });
    input.oninput = () => { const n = typedAmount(input.value); p.qty = pack && n ? packQty(Math.max(1, Math.round(n)), pack) : n; };
    return input;
  }

  function drawMealParts() {
    const { parts } = mealDraft;
    $('#m-parts').hidden = !parts.length;
    $('#m-parts').replaceChildren(...parts.map((p) => {
      const it = partItem(p);
      const pack = packOf(it);
      const qty = amountInput(p, pack, 'Amount: ' + p.name, p.some);
      const some = el('input', { type: 'checkbox', checked: p.some, 'aria-label': 'Uses only some: ' + p.name });
      some.onchange = () => { p.some = some.checked; qty.disabled = p.some; };
      const say = el('input', { class: 'part-say', type: 'text', maxlength: String(SAY_MAX), autocomplete: 'off', autocapitalize: 'off', value: p.say || '', placeholder: '2 tablespoons', 'aria-label': 'Recipe amount: ' + p.name });
      say.oninput = () => { p.say = say.value; };
      return el('li', { class: 'meal-part' },
        el('div', { class: 'meal-part-top' },
          el('span', { class: 'row-name', text: p.name }),
          el('button', { class: 'btn small', type: 'button', text: 'Remove', 'aria-label': 'Remove from meal: ' + p.name, onclick: () => { mealDraft.parts = mealDraft.parts.filter((x) => x !== p); drawMealParts(); drawMealSuggest(); } })),
        el('div', { class: 'meal-part-row' },
          qty,
          el('span', { class: 'meal-unit', text: pack ? 'pieces' : it ? it.unit : '' }),
          el('label', { class: 'meal-some' }, some, 'Uses only some')),
        el('label', { class: 'part-recipe' }, 'In the recipe', say),
        p.note || pack ? el('p', { class: 'hint', text: [p.note, pack ? `${pack} in a package.` : ''].filter(Boolean).join(' ') }) : null,
        p.idea && p.idea.fits.length > 1 ? el('p', { class: 'hint' }, `${p.idea.fits.length} of your items fit. `,
          el('button', { class: 'tag-btn', type: 'button', text: 'Change item', 'aria-label': 'Change item: ' + p.name, onclick: () => changeIdea(p) })) : null);
    }));
  }

  function inDraft(it, name) {
    return mealDraft.parts.some((p) => (it ? partItem(p) === it : sameText(p.name, name)));
  }
  function drawMealSuggest() {
    const q = $('#m-add').value.trim().toLowerCase();
    const list = !q ? [] : state.items
      .filter((i) => [i.name, ...i.was].some((n) => n.toLowerCase().includes(q)) && !inDraft(i))
      .sort((a, b) => (b.name.toLowerCase().startsWith(q) - a.name.toLowerCase().startsWith(q)) || byName(a, b))
      .slice(0, 6);
    $('#m-suggest').replaceChildren(...list.map((it) => el('button', { class: 'chip', type: 'button', text: it.name, onclick: () => addPart(it.name) })));
  }

  // ----- Picking several from the inventory at once -----

  let mealPick = null; // { ids, loc, out } while the list is open

  function openPick() {
    mealPick = { ids: new Set(), loc: 'all', out: false };
    $('#mpick-search').value = '';
    drawPick();
    $('#mpick-dialog').showModal();
    $('#mpick-dialog').scrollTop = 0;
  }

  // The checked items that can still be added: sharing may have removed or added one meanwhile.
  const picked = () => [...mealPick.ids].map((id) => state.items.find((i) => i.id === id)).filter((it) => it && !inDraft(it));

  function drawPick() {
    const dlg = $('#mpick-dialog');
    const list = $('#mpick-list');
    const q = $('#mpick-search').value.trim().toLowerCase();
    const focused = document.activeElement && list.contains(document.activeElement) ? document.activeElement.dataset.id : null;
    const scrolled = dlg.scrollTop;
    $$('#mpick-filter button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.loc === mealPick.loc)));

    const known = state.items.filter((i) => i.tracked);
    const match = known.filter((i) => (mealPick.loc === 'all' || i.location === mealPick.loc) && (!q || searchText(i).includes(q))).sort(byName);
    const have = match.filter((i) => i.qty > 0);
    const out = match.filter((i) => i.qty <= 0);

    const nodes = [];
    for (const loc of LOCATIONS) {
      const rows = have.filter((i) => i.location === loc.id);
      if (!rows.length) continue;
      if (mealPick.loc === 'all') nodes.push(groupHeader(loc.name, { count: rows.length }));
      nodes.push(card(rows.map(pickRow)));
    }
    if (mealPick.out && out.length) nodes.push(groupHeader('Out', { count: out.length }), card(out.map(pickRow)));
    if (!nodes.length) {
      nodes.push(!known.length
        ? emptyState('Nothing here yet', 'Your inventory is empty. You can still type items into the meal.')
        : q ? emptyState('No matches', 'Nothing you have in stock matches that search.')
          : emptyState('Nothing in stock here', 'Try another place, or show the items you are out of.'));
    }
    list.replaceChildren(...nodes);

    $('#mpick-out').hidden = !out.length;
    $('#mpick-out').textContent = mealPick.out ? 'Hide items I\u2019m out of' : `Show items I\u2019m out of (${out.length})`;
    const n = picked().length;
    $('#mpick-go').textContent = n ? `Add to meal (${n})` : 'Add to meal';
    $('#mpick-go').disabled = !n;

    dlg.scrollTop = scrolled;
    if (focused) {
      const again = $$('.past-row', list).find((r) => r.dataset.id === focused);
      if (again) again.focus({ preventScroll: true });
    }
  }

  function pickRow(it) {
    const there = inDraft(it);
    const on = !there && mealPick.ids.has(it.id);
    const words = [it.qty > 0 ? `Have ${stockText(it)}${it.open > 0 ? ', ' + openText(it) : ''}` : 'Out'];
    if (brandText(it)) words.unshift(brandText(it));
    return el('button', {
      class: 'row past-row' + (on ? ' is-added' : ''),
      type: 'button',
      dataset: { id: it.id },
      disabled: there,
      'aria-pressed': String(there || on),
      onclick: () => { if (!mealPick.ids.delete(it.id)) mealPick.ids.add(it.id); drawPick(); },
    },
      pastPic(it),
      el('span', { class: 'row-main' },
        el('span', { class: 'row-name', text: it.name }),
        el('span', { class: 'row-sub' }, el('span', { text: words.join(' \u00b7 ') }))),
      el('span', { class: 'past-mark', text: there ? 'In meal' : on ? '\u2713 Picked' : '+ Pick' }));
  }

  function addPicked() {
    const items = picked();
    const room = PARTS_MAX - mealDraft.parts.length;
    const first = mealDraft.parts.length;
    for (const it of items.slice(0, room)) mealDraft.parts.push({ item: it.id, name: it.name, qty: 1, some: false });
    $('#mpick-dialog').close();
    drawMealParts();
    drawMealSuggest();
    showError('#m-error', items.length > room ? `A meal can hold ${PARTS_MAX} items, so ${items.length - room} of them ${items.length - room === 1 ? 'was' : 'were'} not added.` : '');
    // Straight to the first new one, to set its amount.
    const row = $$('#m-parts .meal-part')[first];
    if (items.length > room) $('#meal-dialog').scrollTop = 0;
    else if (row) row.scrollIntoView({ block: 'center' });
  }

  function addPart(raw) {
    const name = str(raw, NAME_MAX);
    if (!name) return;
    const it = findByName(name);
    if (!inDraft(it, name)) {
      if (mealDraft.parts.length >= PARTS_MAX) return showError('#m-error', `A meal can hold ${PARTS_MAX} items.`);
      mealDraft.parts.push({ item: it ? it.id : '', name: it ? it.name : name, qty: 1, some: false });
    }
    $('#m-add').value = '';
    showError('#m-error', '');
    drawMealParts();
    drawMealSuggest();
  }

  function saveMeal(e) {
    e.preventDefault();
    addPart($('#m-add').value); // something typed but not added yet still counts
    const name = str($('#m-name').value, 60);
    const fail = (text) => { showError('#m-error', text); $('#meal-dialog').scrollTop = 0; };
    if (!name) return fail('Enter a name for the meal.');
    const { id, parts } = mealDraft;
    if (state.meals.some((m) => m.id !== id && sameText(m.name, name))) return fail('You already have a meal with this name.');
    if (!parts.length) return fail('Add at least one item.');
    const blank = parts.find((p) => !p.some && !(p.qty > 0));
    if (blank) return fail(`Enter how much ${blank.name} it takes, or tick Uses only some.`);
    const steps = cleanSteps($('#m-steps').value);
    if (steps.length > STEPS_MAX) return fail(tooLong(steps));
    if (JSON.stringify({ name, parts: parts.map(cleanPart), steps }).length > MEAL_MAX) return fail('This meal is too long to save. Shorten the directions or remove some items.');
    const fresh = [];
    commit(() => {
      for (const p of parts) {
        if (!partItem(p)) fresh.push(needItem(p).id);
        const it = partItem(p);
        p.item = it.id;
        p.name = it.name;
      }
      let m = id ? state.meals.find((x) => x.id === id) : null;
      if (!m) { m = { id: uid() }; state.meals.push(m); }
      m.name = name;
      m.parts = parts.map(cleanPart);
      m.steps = steps;
      m.pic = $('#m-pic').value;
    });
    $('#meal-dialog').close();
    fresh.forEach((x) => queueLookup(x, true));
  }

  function deleteMeal() {
    const m = state.meals.find((x) => x.id === mealDraft.id);
    $('#meal-dialog').close();
    if (m) commit(() => { state.meals = state.meals.filter((x) => x !== m); }, { undo: true, message: `Deleted ${m.name}. Its items were kept.` });
  }

  // ----- Cooking it: the items come out of the inventory -----

  let making = null; // { name, rows } while the screen is open

  function openMake(id) {
    const m = state.meals.find((x) => x.id === id);
    if (!m) return;
    making = { name: m.name, rows: m.parts.map((p) => ({ p: { ...p }, on: !!partItem(p) && partItem(p).tracked })) };
    $('#make-title').textContent = `Make ${m.name}`;
    $('#make-list').replaceChildren(...making.rows.map((r) => {
      const { p } = r;
      const it = partItem(p);
      const counted = !!it && it.tracked;
      const pack = packOf(it);
      const have = !it ? 'No longer in Kitchen, so it is skipped'
        : !counted ? 'Not kept in your inventory, so it is skipped'
        : it.qty > 0 ? `You have ${pack ? plural(piecesIn(it.qty, pack), 'piece') : stockText(it)}` : 'You have none';
      const tick = el('input', { type: 'checkbox', checked: r.on, disabled: !counted, 'aria-label': 'Used: ' + partName(p), onchange: () => { r.on = tick.checked; } });
      const qty = p.some ? el('span', { class: 'meal-unit', text: 'Some' })
        : amountInput(p, pack, 'Amount used: ' + partName(p), !counted);
      return el('li', { class: 'meal-part make-row' },
        el('label', { class: 'check' }, tick),
        el('div', { class: 'make-name' },
          el('span', { class: 'row-name', text: partName(p) }),
          el('span', { class: 'hint' + (counted && shortBy(p) > 0 ? ' is-short' : ''), text: have })),
        qty);
    }));
    $('#make-dialog').showModal();
    $('#make-dialog').scrollTop = 0;
  }

  function makeMeal(e) {
    e.preventDefault();
    const snap = snapshot();
    let used = 0;
    let added = 0;
    for (const { p, on } of making.rows) {
      const it = on ? partItem(p) : null;
      if (!it || !it.tracked || (!p.some && !(p.qty > 0))) continue;
      used += 1;
      const wasOnList = it.onList;
      if (!p.some) {
        // Whole pieces, so that rounding does not add up over several meals.
        const pack = packOf(it);
        let left = Math.max(0, pack ? packQty(Math.max(0, piecesIn(it.qty, pack) - piecesIn(p.qty, pack)), pack) : cents(it.qty - p.qty));
        if (left < 0.02 && !byWeight(it)) left = 0; // three thirds make a whole
        keepLoose(it, left);
        setQty(it, left);
      }
      // Using part of a package means one is open now.
      if ((p.some || it.qty % 1) && !it.open && !byWeight(it)) it.open = fitOpen(1, it.qty);
      // Low items were just added by the usual rule. One that ran out goes on even with no number set.
      if (it.qty <= 0 && !it.onList) putOnList(it);
      if (!wasOnList && it.onList) added += 1;
    }
    $('#make-dialog').close();
    if (!used) return toast('Nothing was ticked, so nothing changed.');
    save();
    render();
    toast(`${making.name} made. ${added ? plural(added, 'item') + ' added to your list' : 'Nothing needs buying'}.`, snap);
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
          el('span', { text: `${locName(it.location)}, ${stockText(it)} left${it.open > 0 ? ', ' + openText(it) : ''}` }))),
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

  function stopOptions(noneLabel) {
    return [['', noneLabel]].concat(state.stops.map((s) => [s.id, s.name]));
  }

  function renderSetup() {
    // Kroger lookup
    const r = getRelay();
    const ready = lookupReady();
    $('#kroger-state').textContent = ready ? 'On' : 'Not set up';
    $('#kroger-state').className = 'tag ' + (ready ? 'info' : 'warn');
    $('#flip-sides').checked = !!state.settings.flipSides;
    $('#kroger-open').disabled = !r.url || !r.key;
    const active = document.activeElement;
    if (active !== $('#relay-url')) $('#relay-url').value = r.url;
    if (active !== $('#relay-key')) $('#relay-key').value = r.key;
    $('#store-current').textContent = state.settings.storeId
      ? `Your store: ${state.settings.storeName || state.settings.storeId}.`
      : 'No store chosen yet. Enter your zip code to find it.';
    if (!relayNote) {
      $('#relay-status').textContent = !r.url || !r.key
        ? 'Not set up. Enter the relay address and passcode from your Cloudflare setup.'
        : (state.settings.storeId ? 'Set up. New items are looked up as you add them.' : 'Relay details saved. Choose your store to finish.');
    }

    // Store layout
    const list = $('#layout-list');
    list.replaceChildren();
    const last = state.stops.length - 1;
    state.stops.forEach((s, i) => {
      list.append(el('div', { class: 'layout-row', dataset: { id: s.id } },
        el('button', { class: 'drag-handle', type: 'button', 'aria-label': 'Drag to reorder ' + s.name, onpointerdown: startDrag }, icon(ICON_GRIP)),
        el('button', { class: 'layout-name', type: 'button', onclick: () => openStop(s.id) },
          el('span', { text: s.name }), s.placed ? null : tag('New', 'info')),
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Move up: ' + s.name, disabled: i === 0, onclick: () => moveStop(s.id, -1) }, icon(ICON_UP)),
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Move down: ' + s.name, disabled: i === last, onclick: () => moveStop(s.id, 1) }, icon(ICON_DOWN))));
    });
    if (!state.stops.length) list.append(el('p', { class: 'hint pad', text: 'No areas yet. Add your store\u2019s aisles and departments below.' }));

    // Categories
    const cats = $('#category-list');
    cats.replaceChildren();
    for (const c of state.categories) {
      const select = el('select', { 'aria-label': 'Usual area for ' + c.name, onchange: (e) => commit(() => { c.stopId = stopById(e.target.value) ? e.target.value : ''; }) });
      fillSelect(select, stopOptions('No usual area'), c.stopId && stopById(c.stopId) ? c.stopId : '');
      cats.append(el('div', { class: 'cat-row', dataset: { id: c.id } },
        el('button', { class: 'layout-name', type: 'button', text: c.name, onclick: () => openCategory(c.id) }),
        select));
    }

    $('#expiring-days').value = state.settings.expiringDays;
    $('#last-export').textContent = state.settings.lastExport
      ? 'Last backup saved ' + new Date(state.settings.lastExport).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) + '.'
      : 'No backup saved yet.';
    $('#app-version').textContent = `Version ${APP_VERSION}. ${plural(state.items.length, 'item')} stored on this device.${navigator.serviceWorker && navigator.serviceWorker.controller ? ' The app is saved here too, so it opens without a signal.' : ''}`;
  }

  function moveStop(id, dir) {
    const i = state.stops.findIndex((s) => s.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= state.stops.length) return;
    const moved = state.stops.splice(i, 1)[0];
    moved.placed = true;
    state.stops.splice(j, 0, moved);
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
        const ids = state.stops.map((s) => s.id).filter((id) => id !== row.dataset.id);
        const at = ids.indexOf(d.target.dataset.id) + (d.after ? 1 : 0);
        ids.splice(at, 0, row.dataset.id);
        state.stops.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
        const moved = stopById(row.dataset.id);
        if (moved) moved.placed = true;
        save();
      }
      renderSetup();
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
    d.raf = requestAnimationFrame(tick);
  }

  // ----- Relay and store -----

  let relayNote = false; // true while a test result is on screen, so a redraw does not wipe it
  function setRelayStatus(text) {
    relayNote = !!text;
    if (text) $('#relay-status').textContent = text;
    else renderSetup();
  }

  async function saveRelay() {
    const url = $('#relay-url').value.trim().replace(/\/+$/, '');
    const key = $('#relay-key').value;
    if (!url && !key) {
      localStorage.removeItem(RELAY_KEY);
      setRelayStatus('');
      return;
    }
    if (!/^https:\/\/\S+$/i.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\S*$/i.test(url)) {
      setRelayStatus('The relay address should start with https://');
      return;
    }
    if (!key) { setRelayStatus('Enter the passcode you set on the relay.'); return; }
    if (!/^[\x21-\x7e]+$/.test(key)) { setRelayStatus('The passcode can only use letters, numbers and symbols, with no spaces.'); return; }
    const btn = $('#relay-save');
    btn.disabled = true;
    setRelayStatus('Testing...');
    try {
      await relay('/ping', {}, { url, key });
      try { localStorage.setItem(RELAY_KEY, JSON.stringify({ url, key })); } catch (err) { /* reported below by lookups */ }
      lookupWarned = false;
      setRelayStatus(state.settings.storeId ? 'Connected. The relay and the Kroger keys both work.' : 'Connected. Now choose your store below.');
    } catch (err) {
      setRelayStatus('Not saved. ' + err.message);
    } finally {
      btn.disabled = false;
    }
  }

  async function findStores() {
    const zip = $('#store-zip').value.trim();
    const box = $('#store-results');
    box.replaceChildren();
    if (!/^\d{5}$/.test(zip)) { box.append(el('p', { class: 'error', text: 'Enter a 5-digit zip code.' })); return; }
    const btn = $('#store-find');
    btn.disabled = true;
    try {
      const data = await relay('/stores', { zip });
      const found = (Array.isArray(data.stores) ? data.stores : []).filter((s) => s && /^[0-9A-Za-z]{8}$/.test(s.id));
      if (!found.length) box.append(el('p', { class: 'hint', text: 'No stores found near that zip code.' }));
      for (const s of found) {
        const label = [str(s.name, 60), str(s.address, 100)].filter(Boolean).join(', ');
        box.append(el('button', { class: 'btn option', type: 'button', onclick: () => {
          box.replaceChildren();
          $('#store-zip').value = '';
          relayNote = false;
          const changed = !!state.settings.storeId && state.settings.storeId !== s.id;
          commit(() => {
            state.settings.storeId = s.id;
            state.settings.storeName = label.slice(0, 80);
            if (changed) forgetLookups();
          }, { undo: changed, message: changed ? 'Store changed. Aisles from the old store were cleared.' : 'Store saved' });
        } }, el('span', { text: str(s.name, 60) || s.id }), el('small', { text: str(s.address, 100) })));
      }
    } catch (err) {
      box.append(el('p', { class: 'error', text: err.message }));
    } finally {
      btn.disabled = false;
    }
  }

  // ---------- Dialogs ----------

  // ---------- Kroger cart ----------
  //
  // Sends the grocery list to the cart of the Kroger account that was connected. Kroger
  // only lets an app add to a cart: it cannot look inside it or take anything out. So
  // nothing is sent until it has been checked, and what was sent is not recorded.

  const cart = { run: 0, rows: [], how: 'PICKUP', sending: false, sentAt: 0, again: false, more: false };
  const CART_MAX = 100;

  function cartFail(err) {
    if (/Unknown address|Only GET/.test(err.message)) return 'The relay on Cloudflare needs the new relay file before it can use your Kroger cart.';
    return err.message;
  }

  async function openKroger() {
    const d = $('#kroger-dialog');
    const run = ++cart.run;
    const live = () => run === cart.run && d.open;
    const text = $('#kroger-text');
    showError('#kroger-error', '');
    ['#kroger-connect', '#kroger-off'].forEach((s) => { $(s).hidden = true; });
    text.textContent = 'Checking\u2026';
    if (!d.open) d.showModal();
    try {
      const now = await relay('/kroger');
      if (!live()) return;
      if (now.connected) { showConnected(); return; }
      const link = await relay('/kroger', null, null, { action: 'connect' });
      if (!live()) return;
      if (!/^https:\/\/api\.kroger\.com\//.test(link.url)) throw new Error('The relay gave a sign-in address that is not Kroger\u2019s.');
      text.textContent = 'Kroger is not connected.';
      $('#kroger-back').textContent = link.back;
      $('#kroger-go').href = link.url;
      $('#kroger-connect').hidden = false;
    } catch (err) {
      if (!live()) return;
      text.textContent = '';
      showError('#kroger-error', cartFail(err));
    }
  }

  function showConnected() {
    $('#kroger-text').textContent = 'Kroger is connected. Every phone using this relay sends to the cart of the account that signed in.';
    $('#kroger-connect').hidden = true;
    $('#kroger-off').hidden = false;
  }

  // Coming back from Kroger's page: see whether it worked, without making a new link.
  async function checkKroger() {
    if (!$('#kroger-dialog').open || $('#kroger-connect').hidden) return;
    const run = cart.run;
    try {
      const now = await relay('/kroger');
      if (now.connected && run === cart.run && $('#kroger-dialog').open) showConnected();
    } catch (err) { /* it is checked again next time */ }
  }

  async function krogerOff() {
    const btn = $('#kroger-off');
    btn.disabled = true;
    try {
      await relay('/kroger', null, null, { action: 'disconnect' });
      $('#kroger-dialog').close();
      toast('Kroger is disconnected');
    } catch (err) {
      showError('#kroger-error', cartFail(err));
    } finally {
      btn.disabled = false;
    }
  }

  // Kroger's 13-digit product number, looked up fresh so its name is the current one.
  async function productById(id) {
    const data = await relay('/product', { id, loc: state.settings.storeId });
    return data && data.product && data.product.name ? data.product : null;
  }

  const goodProduct = (p) => !!p && /^\d{13}$/.test(p.upc) && !!p.name;
  const offered = (p) => (cart.how === 'PICKUP' ? p.pickup : p.delivery) !== false;
  const willSend = (r) => !!r.product && !r.off && offered(r.product);

  async function findRow(r) {
    const it = state.items.find((i) => i.id === r.id);
    if (!it) return null;
    if (it.buyAs) {
      const p = await productById(it.buyAs);
      if (goodProduct(p)) return p;
    }
    for (const code of it.codes.slice(-3).reverse()) { // the newest barcode first
      const p = await fetchProduct(code);
      if (goodProduct(p)) return p;
    }
    return null;
  }

  async function openCart() {
    const d = $('#cart-dialog');
    const run = ++cart.run;
    const live = () => run === cart.run && d.open;
    cart.sending = false;
    cart.again = false;
    const todo = state.items.filter((i) => i.onList && !i.inCart);
    const order = new Map(state.stops.map((s, n) => [s.id, n]));
    const rank = (i) => (order.has(effectiveStop(i)) ? order.get(effectiveStop(i)) : 9999);
    todo.sort((a, b) => rank(a) - rank(b) || byName(a, b));
    cart.more = todo.length > CART_MAX;
    cart.rows = todo.slice(0, CART_MAX).map((it) => ({
      id: it.id,
      name: it.name,
      qty: packages(it),
      weight: byWeight(it) ? `${fmtQty(it.listQty)} ${it.unit}` : '',
      product: null,
      busy: !!(it.buyAs || it.codes.length),
      off: false,
    }));
    showError('#cart-error', '');
    $('#cart-recent').hidden = !cart.sentAt;
    if (cart.sentAt) $('#cart-recent').textContent = `You already sent a list at ${new Date(cart.sentAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}. Sending again adds to what is in your Kroger cart.`;
    drawCart();
    if (!d.open) d.showModal();
    d.scrollTop = 0;
    try {
      const now = await relay('/kroger');
      if (!live()) return;
      if (!now.connected) { d.close(); openKroger(); return; }
    } catch (err) {
      if (!live()) return;
      cart.rows.forEach((r) => { r.busy = false; });
      drawCart();
      showError('#cart-error', cartFail(err));
      return;
    }
    // A few at a time, so a long list does not take long.
    const wait = cart.rows.filter((r) => r.busy);
    let problem = '';
    const work = async () => {
      while (wait.length && live()) {
        const r = wait.shift();
        try {
          const p = await findRow(r);
          if (!r.product) r.product = p;
        } catch (err) {
          problem = cartFail(err);
        }
        r.busy = false;
        if (live()) drawRow(r);
      }
    };
    await Promise.all([work(), work(), work(), work()]);
    if (live() && problem) showError('#cart-error', `Some items could not be looked up. ${problem}`);
  }

  function drawCart() {
    $$('#cart-how button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.how === cart.how)));
    $('#cart-rows').replaceChildren(...cart.rows.map((r) => { r.node = cartRow(r); return r.node; }));
    updateCart();
  }

  function drawRow(r) {
    const node = cartRow(r);
    const held = r.node.contains(document.activeElement) ? document.activeElement.getAttribute('aria-label') : '';
    r.node.replaceWith(node);
    r.node = node;
    const back = held && [...node.querySelectorAll('button, input')].find((b) => b.getAttribute('aria-label') === held);
    if (back) back.focus({ preventScroll: true });
    updateCart();
  }

  function updateCart() {
    const going = cart.rows.filter(willSend);
    const n = going.length;
    // Added up in whole cents. Nothing here is saved.
    const priced = going.filter((r) => r.product.price > 0);
    const cents = priced.reduce((sum, r) => sum + Math.round((r.product.sale || r.product.price) * 100) * r.qty, 0);
    const skipped = n - priced.length;
    $('#cart-total').hidden = !priced.length;
    $('#cart-total strong').textContent = money(cents / 100);
    $('#cart-about').hidden = !priced.length;
    $('#cart-about').textContent = 'The estimate leaves out tax, fees, tips and coupons, and items sold by weight can cost more or less.'
      + (skipped ? ` ${plural(skipped, 'item')} ${skipped === 1 ? 'has' : 'have'} no price and ${skipped === 1 ? 'is' : 'are'} not counted.` : '');
    const busy = cart.rows.some((r) => r.busy);
    const left = cart.rows.filter((r) => !r.busy && !r.product).length;
    const go = $('#cart-go');
    go.textContent = cart.sending ? 'Sending\u2026' : `${cart.again ? 'Send again' : 'Send'} (${n})`;
    go.disabled = !n || busy || cart.sending;
    $('#cart-cancel').disabled = cart.sending;
    $('#cart-rows').inert = cart.sending;
    $('#cart-how').inert = cart.sending;
    $('#cart-summary').textContent = (cart.more ? `Only the first ${CART_MAX} items are here. ` : '') + (busy ? 'Finding your items at Kroger\u2026'
      : left ? `${plural(left, 'item')} ${left === 1 ? 'needs' : 'need'} a product chosen. Items without one are not sent.`
        : 'Check the products and amounts before you send them.');
  }

  function cartRow(r) {
    const p = r.product;
    const can = !!p && offered(p);
    const pic = p ? picture('cart-' + r.id, [p.upc], 'pic-row') : null;
    return el('div', { class: 'paste-row cart-row' + (p && !willSend(r) ? ' is-off' : '') },
      el('label', { class: 'check' }, el('input', {
        type: 'checkbox',
        checked: willSend(r),
        disabled: !can,
        'aria-label': 'Send ' + r.name,
        onchange: (e) => { r.off = !e.target.checked; drawRow(r); },
      })),
      pic,
      el('div', { class: 'paste-main' },
        el('span', { class: 'paste-fixed', text: r.name }),
        el('p', { class: 'paste-about', text: r.busy ? 'Looking\u2026' : p ? [p.name, p.size].filter(Boolean).join(' \u00b7 ') : 'No product chosen' }),
        p ? priceText(p) : null,
        p && !can ? tag(cart.how === 'PICKUP' ? 'Not offered for pickup' : 'Not offered for delivery', 'warn') : null,
        r.weight ? el('p', { class: 'paste-about', text: `Your list says ${r.weight}. Kroger counts packages, so check the number.` }) : null,
        r.busy ? null : el('div', { class: 'cart-line' },
          el('button', { class: 'btn small', type: 'button', text: p ? 'Change' : 'Choose product', 'aria-label': (p ? 'Change product for ' : 'Choose product for ') + r.name, onclick: () => openCartPick(r) }),
          p ? stepper({
            value: r.qty,
            minusLabel: 'One fewer: ' + r.name,
            plusLabel: 'One more: ' + r.name,
            minusDisabled: r.qty <= 1,
            onMinus: () => { r.qty = Math.max(1, r.qty - 1); drawRow(r); },
            onPlus: () => { r.qty = Math.min(99, r.qty + 1); drawRow(r); },
          }) : null)));
  }

  let pickRun = 0;
  const pickProduct = (it) => openCartPick({ id: it.id, name: it.name, list: true });
  function openCartPick(r) {
    $('#cart-pick-title').textContent = `Which ${r.name}?`;
    $('#cart-term').value = splitSize(r.name).name.slice(0, 80);
    $('#cart-pick').showModal();
    $('#cart-pick-form').onsubmit = (e) => { e.preventDefault(); $('#cart-term').blur(); searchCart(r); };
    searchCart(r);
  }

  async function searchCart(r) {
    const run = ++pickRun;
    const note = $('#cart-pick-note');
    const list = $('#cart-found');
    const term = searchWords($('#cart-term').value);
    list.replaceChildren();
    if (term.length < 3) { note.textContent = 'Type at least 3 letters.'; return; }
    note.textContent = 'Searching\u2026';
    let found = [];
    try {
      const data = await relay('/products', { term, loc: state.settings.storeId, limit: '10' });
      found = (Array.isArray(data.products) ? data.products : []).filter(goodProduct);
    } catch (err) {
      if (run === pickRun) note.textContent = cartFail(err);
      return;
    }
    if (run !== pickRun) return;
    note.textContent = found.length ? 'Your choice is remembered for next time.' : 'Kroger found nothing by that name. Try other words.';
    list.replaceChildren(...found.map((p) => productButton(p, () => choose(r, p), r.list || offered(p) ? [] : [cart.how === 'PICKUP' ? 'Not offered for pickup' : 'Not offered for delivery'])));
  }

  function choose(r, p) {
    if (r.list) {
      $('#cart-pick').close();
      const it = state.items.find((i) => i.id === r.id);
      if (!it) return;
      const snap = snapshot();
      const kept = adoptProduct(it, p);
      save();
      render();
      toast(kept === it ? `${it.name} now has its product` : `You already have this as ${kept.name}, so that is on your list`, snap);
      return;
    }
    r.product = p;
    r.off = false;
    notePrice(p.upc, p);
    const it = state.items.find((i) => i.id === r.id);
    if (it && it.buyAs !== p.upc) commit(() => { it.buyAs = p.upc; });
    $('#cart-pick').close();
    drawRow(r);
  }

  async function sendCart() {
    const rows = cart.rows.filter(willSend);
    if (!rows.length || cart.sending) return;
    const sums = new Map(); // two items can be the same product
    for (const r of rows) sums.set(r.product.upc, Math.min(99, (sums.get(r.product.upc) || 0) + r.qty));
    cart.sending = true;
    showError('#cart-error', '');
    updateCart();
    try {
      await relay('/cart', null, null, { how: cart.how, items: [...sums].map(([upc, quantity]) => ({ upc, quantity })) });
    } catch (err) {
      cart.sending = false;
      if (err.code === 'connect') {
        $('#cart-dialog').close();
        openKroger();
        return;
      }
      // Only these mean for certain that nothing went in.
      const sure = ['refused', 'setup', 'key'].includes(err.code);
      cart.again = !sure;
      updateCart();
      showError('#cart-error', sure ? cartFail(err)
        : err.code === 'turned' ? `${err.message} One of the products may be the cause. Look in your Kroger cart before you send again.`
          : 'No clear answer came back, so these may or may not be in your cart. Look in your Kroger cart before you send again.');
      $('#cart-dialog').scrollTop = 0; // the message is at the top
      return;
    }
    cart.sending = false;
    cart.sentAt = Date.now();
    $('#cart-dialog').close();
    choiceDialog('Sent to Kroger', `${plural(rows.length, 'item')} went to your Kroger cart. Open Kroger to choose a time and check out. They stay on this list: when the order arrives, tap Check all, uncheck anything that did not come, then tap Done shopping.`, [], 'OK');
  }

  function checkAll() {
    const todo = state.items.filter((i) => i.onList && !i.inCart);
    commit(() => todo.forEach((i) => { i.inCart = true; }), { undo: true, message: `${plural(todo.length, 'item')} checked` });
  }

  function uncheckAll() {
    const inCart = state.items.filter((i) => i.onList && i.inCart);
    commit(() => inCart.forEach((i) => { i.inCart = false; }), { undo: true, message: `${plural(inCart.length, 'item')} unchecked` });
  }

  async function removeAll() {
    const count = () => state.items.filter((i) => i.onList).length;
    const both = sync.on ? ' This clears the list on every phone that shares it.' : '';
    if (!await confirmDialog('Remove everything from the list?', `${plural(count(), 'item')} will come off your grocery list, checked or not.${both} Your inventory does not change. If you bought these, use Done shopping instead.`, 'Remove all', true)) return;
    const gone = count(); // the other phone may have changed the list meanwhile
    if (gone) commit(() => state.items.filter((i) => i.onList).forEach(takeOffList), { undo: true, message: `${plural(gone, 'item')} removed from your list` });
  }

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

  // Offers a few named choices. Resolves with the chosen one's key, or null if closed.
  function choiceDialog(title, text, options, closeLabel, steps = []) {
    return new Promise((resolve) => {
      const d = $('#choice-dialog');
      let answer = null;
      $('#choice-title').textContent = title;
      $('#choice-text').textContent = text;
      $('#choice-list').replaceChildren(...options.map(([key, label, note]) => el('button', { class: 'btn option', type: 'button', onclick: () => { answer = key; d.close(); } },
        el('span', { text: label }),
        el('small', { text: note }))));
      $('#choice-list').hidden = !options.length;
      $('#choice-steps').replaceChildren(...steps.map((s) => el('li', { text: s })));
      $('#choice-steps').hidden = !steps.length;
      $('#choice-cancel').textContent = closeLabel || 'Cancel';
      $('#choice-cancel').onclick = () => d.close();
      d.addEventListener('close', () => resolve(answer), { once: true });
      d.showModal();
    });
  }

  // Offers the areas Kroger suggested. Resolves with the chosen one, 'none', or null if closed.
  function pickDialog(name, spots) {
    return new Promise((resolve) => {
      const d = $('#pick-dialog');
      let answer = null;
      $('#pick-title').textContent = `Where is ${name}?`;
      $('#pick-hint').textContent = spots.length > 1
        ? 'Kroger lists products with this name in more than one place. Pick the one you mean.'
        : 'This is where Kroger lists it. Tap it to file the item there.';
      $('#pick-list').replaceChildren(...spots.map((spot) => el('button', { class: 'btn option', type: 'button', onclick: () => { answer = spot; d.close(); } },
        el('span', { text: spot.label || spot.area }),
        el('small', { text: spot.product ? 'Like ' + spot.product : spotText(spot) }))));
      $('#pick-none').onclick = () => { answer = 'none'; d.close(); };
      $('#pick-cancel').onclick = () => d.close();
      d.addEventListener('close', () => resolve(answer), { once: true });
      d.showModal();
    });
  }

  async function chooseFor(id) {
    const it = state.items.find((i) => i.id === id);
    if (!it || !it.choices.length) return;
    const answer = await pickDialog(it.name, it.choices);
    const now = state.items.find((i) => i.id === id);
    if (!now || !answer) return;
    if (answer === 'none') commit(() => { now.choices = []; });
    else commit(() => { if (!applySpot(now, answer)) now.choices = []; });
  }

  // ----- Item -----

  let editing = null;
  const NAME_TAKEN = 'You already have an item with this name.';
  const NEW_STOP = 'new'; // stands for an area that Save will add to the store layout

  function krogerNote(k) {
    const p = $('#f-kroger');
    p.hidden = !k;
    p.textContent = k ? `Kroger has it at ${spotText(k)}${k.product ? ` (matched \u201c${k.product}\u201d)` : ''}.` : '';
  }

  function fillItemStops(value) {
    const c = catById($('#f-category').value);
    const usual = c && c.stopId && stopById(c.stopId) ? stopById(c.stopId).name : 'none set';
    const options = stopOptions(`By category (${usual})`);
    // An area a scan asked for that is not in the store layout yet. It is only added on Save.
    const wanted = editing && editing.newSpot ? peekStop(editing.newSpot.area, editing.newSpot.number) : null;
    if (wanted && wanted.name) options.push([NEW_STOP, `${wanted.name} (new)`]);
    let pick = value && stopById(value) ? value : '';
    if (value === NEW_STOP && wanted) pick = wanted.id || NEW_STOP;
    fillSelect($('#f-stop'), options, pick);
    if (editing && !editing.locTouched) setFormHome(guessHome($('#f-name').value, $('#f-category').value, editing.spot, null));
  }

  // ----- Scanning a barcode for the item being edited -----

  // The item's barcodes as they will be after Save.
  function editCodes() {
    const it = editing.id ? state.items.find((i) => i.id === editing.id) : null;
    const old = it && !editing.forgetCodes ? it.codes : [];
    return { it, old, all: old.concat(editing.addCodes.filter((c) => !old.includes(c))) };
  }
  const KROGER_PAGE = 'https://www.kroger.com/p/p/';
  // The number as it is printed on the package, without the zeros the app adds in front.
  const printedCode = (c) => { const n = c.replace(/^0+/, ''); return n.padStart(n.length <= 8 ? 8 : 12, '0'); };
  function drawEditCodes() {
    const { it, old, all } = editCodes();
    const added = all.length > old.length;
    const scanned = added || !!editing.fill;
    const forgot = editing.forgetCodes;
    $('#f-codes-row').hidden = !all.length && !forgot;
    $('#f-codes').textContent = added
      ? `${plural(all.length, 'barcode')} once you save${forgot ? '. The old ones will be forgotten.' : ''}`
      : forgot ? 'Its barcodes will be forgotten when you save.'
      : all.length ? `${plural(all.length, 'barcode')} saved for scanning` : '';
    $('#f-code-list').hidden = !all.length;
    $('#f-code-list').replaceChildren(...all.map((c) => el('li', {},
      el('span', { text: printedCode(c) }),
      // Labels printed at the meat or deli counter have no page of their own.
      c.startsWith('002') ? null : el('a', { href: KROGER_PAGE + c.slice(0, 13), target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'View on Kroger: ' + printedCode(c), text: 'View on Kroger' }))));
    const btn = $('#f-codes-forget');
    btn.textContent = scanned ? 'Undo scan' : 'Forget';
    btn.hidden = !scanned && forgot;
    putPicture('#f-pic', added && !old.length ? picture('edit', picIds(all[0]), 'pic-big') : it ? itemPicture(it, 'pic-big') : null);
  }
  function setScanNote(text) {
    $('#f-scan-note').textContent = text;
    $('#f-scan-note').hidden = !text;
  }

  // One barcode read for the item being edited. It only fills in the form; Save keeps it.
  async function linkCode(code) {
    const target = editing;
    const run = scan.run;
    const { all } = editCodes();
    const owner = findByCode(code);
    scanFeedback();
    if (owner && owner.id !== target.id) {
      setScanStatus(`That barcode already belongs to ${owner.name}. Nothing was changed.`);
      return;
    }
    const known = all.includes(code);
    if (!known && all.length >= 20) {
      setScanStatus('This item already has 20 barcodes, which is the most it can hold.');
      return;
    }
    let product = null;
    let problem = '';
    if (lookupReady()) {
      setScanStatus('Looking it up...');
      try { product = await fetchProduct(code); } catch (err) { problem = err.message; }
    }
    // Cancelled while it was being looked up.
    if (!scan.open || scan.run !== run || editing !== target) return;
    if (!known) target.addCodes.push(code);
    const said = fillFromProduct(product);
    target.krogerName = product ? krogerName(product) : '';
    drawUseName();
    drawEditCodes();
    setScanNote([
      product ? `Kroger lists it as \u201c${str(product.name, NAME_MAX)}\u201d${product.size ? ', ' + str(product.size, 20) : ''}.`
        : problem ? `The barcode is linked, but it could not be looked up. ${problem}`
        : lookupReady() ? 'The barcode is linked, but Kroger does not list it at your store.'
        : 'The barcode is linked. The Kroger lookup is not set up, so nothing else was filled in.',
      ...said,
      'Tap Save to keep this.',
    ].join(' '));
    $('#scan-dialog').close();
  }

  // Fills in what the form is missing from a scanned product. Returns what to tell the person.
  function fillFromProduct(product) {
    if (!product) return [];
    const said = [];
    // What the form said before the first scan, so that Undo scan can put it back.
    const fill = editing.fill || (editing.fill = {
      name: $('#f-name').value, brand: $('#f-brand').value, stop: $('#f-stop').value,
      spot: editing.spot, note: $('#f-kroger').textContent, set: {},
    });
    if (!$('#f-name').value.trim()) {
      $('#f-name').value = fill.set.name = krogerName(product);
      nameChanged();
    }
    const brand = tidyText(product.brand, 40);
    if (brand && !$('#f-brand').value.trim()) $('#f-brand').value = fill.set.brand = brand;
    const spot = productSpot(product);
    if (!spot) {
      said.push('Kroger gives no aisle for it.');
    } else if (editing.byHand) {
      said.push('The store area you picked was kept.');
    } else {
      const where = peekStop(spot.area, spot.number);
      editing.spot = spot;
      editing.newSpot = where.id ? null : spot;
      fillItemStops(where.id || NEW_STOP);
      fill.set.stop = $('#f-stop').value;
      krogerNote(spot);
    }
    return said;
  }

  // Offers Kroger's name in place of the one in the form.
  function drawUseName() {
    const n = editing.krogerName;
    $('#f-use-name').hidden = !n || sameText(n, $('#f-name').value);
  }
  function useKrogerName() {
    if (editing.oldName === null) editing.oldName = $('#f-name').value.trim();
    $('#f-name').value = editing.krogerName;
    if (editing.fill) editing.fill.set.name = editing.krogerName;
    const clash = itemNamed(editing.krogerName);
    showError('#f-error', clash && clash.id !== editing.id ? NAME_TAKEN : '');
    drawUseName();
    $('#f-name').scrollIntoView({ block: 'nearest' });
  }

  // Takes back the scans made since the form was opened, and what they filled in.
  function undoScan() {
    const fill = editing.fill;
    editing.addCodes = [];
    editing.fill = null;
    editing.krogerName = '';
    editing.oldName = null;
    showError('#f-error', '');
    if (fill) {
      const { set } = fill;
      if (set.name !== undefined && $('#f-name').value === set.name) { $('#f-name').value = fill.name; nameChanged(); }
      if (set.brand !== undefined && $('#f-brand').value === set.brand) $('#f-brand').value = fill.brand;
      if (set.stop !== undefined && $('#f-stop').value === set.stop) {
        editing.spot = fill.spot;
        editing.newSpot = null;
        fillItemStops(fill.stop);
        $('#f-kroger').textContent = fill.note;
        $('#f-kroger').hidden = !fill.note;
      }
    }
    setScanNote('');
    drawEditCodes();
    drawUseName();
  }

  // A new item's category and place follow its name until they are picked by hand.
  function setFormHome(loc) {
    $('#f-location').value = loc;
    $('#f-home').replaceChildren(homeButtons('Where you keep it', loc, (id) => {
      $('#f-location').value = id;
      editing.locTouched = true;
      editing.homePicked = true;
    }));
  }

  function nameChanged() {
    if (!editing || editing.catTouched) return;
    const cat = suggestCategory($('#f-name').value);
    $('#f-category').value = cat;
    fillItemStops($('#f-stop').value);
  }

  function openItem(id, preset) {
    const it = id ? state.items.find((i) => i.id === id) : null;
    const base = it || newItem(preset || {});
    const stopId = base.stopId && stopById(base.stopId) ? base.stopId : '';
    editing = {
      id: it ? it.id : null,
      initialOnList: base.onList,
      initialStop: stopId,
      spot: null,
      newSpot: null,
      byHand: !!stopId && base.stopSource === 'manual',
      addCodes: [],
      forgetCodes: false,
      fill: null,
      krogerName: '', // offered after a scan
      oldName: null, // the name Kroger's replaced; kept as an earlier name on Save
      catTouched: !!it,
      locTouched: !!it || !!(preset && preset.location),
      homePicked: !it && !!(preset && preset.location),
      packTouched: false,
      shown: { qty: fmtQty(base.qty), open: base.open > 0 },
      used: null, // what Used changed here, for its Undo
    };
    $('#item-title').textContent = it ? 'Edit item' : 'New item';
    $('#f-name').value = base.name;
    $('#f-brand').value = base.brand;
    fillSelect($('#f-category'), state.categories.map((c) => [c.id, c.name]), base.categoryId);
    setFormHome(base.location);
    fillItemStops(stopId);
    krogerNote(stopId && base.stopSource === 'kroger' ? base.kroger : null);
    $('#f-lookup').hidden = !lookupReady();
    $('#f-onlist').checked = base.onList;
    $('#f-tracked').checked = base.tracked;
    $('#f-qty').value = fmtQty(base.qty);
    $('#f-open').checked = base.open > 0;
    $('#f-unit').value = base.unit;
    drawPieces();
    $('#f-min').value = base.min ? fmtQty(base.min) : '';
    $('#f-expiry').value = base.expiry;
    $('#f-delete').hidden = !it;
    setScanNote('');
    drawEditCodes();
    drawUseName();
    $('#f-stock-fields').hidden = !base.tracked;
    showError('#f-error', '');
    $('#item-dialog').showModal();
    if (!it) $('#f-name').focus();
  }

  async function lookupInDialog() {
    const name = str($('#f-name').value, NAME_MAX);
    if (name.length < 3) return showError('#f-error', 'Enter at least 3 letters to look up.');
    showError('#f-error', '');
    const btn = $('#f-lookup');
    btn.disabled = true;
    btn.textContent = 'Looking up...';
    try {
      const result = await fetchMatches(name);
      if (!result.groups.length) { showError('#f-error', 'Kroger has no location for that name.'); return; }
      const answer = await pickDialog(name, result.groups.slice(0, 4).map((g) => g.spot));
      if (!answer || answer === 'none') return;
      const stopId = resolveStop(answer.area, answer.number);
      save();
      if (!stopId) return;
      editing.spot = answer;
      editing.newSpot = null;
      editing.byHand = false;
      fillItemStops(stopId);
      krogerNote(answer);
    } catch (err) {
      showError('#f-error', err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Look up aisle';
    }
  }

  function saveItem(e) {
    e.preventDefault();
    const name = str($('#f-name').value, NAME_MAX);
    if (!name) return showError('#f-error', 'Enter a name.');
    const clash = itemNamed(name);
    if (clash && clash.id !== editing.id) return showError('#f-error', NAME_TAKEN);

    const wantList = $('#f-onlist').checked;
    let wantStop = stopById($('#f-stop').value) ? $('#f-stop').value : '';
    const isNew = !editing.id;
    const stopTouched = wantStop !== editing.initialStop || !!editing.spot;
    let renamed = false;
    let lowAdded = false;
    let savedId = editing.id;
    commit(() => {
      if ($('#f-stop').value === NEW_STOP && editing.spot) wantStop = resolveStop(editing.spot.area, editing.spot.number);
      let it = editing.id ? state.items.find((i) => i.id === editing.id) : null;
      if (!it) {
        it = newItem();
        state.items.push(it);
        savedId = it.id;
      }
      const wasOnList = it.onList;
      const cat = $('#f-category').value;
      renamed = !isNew && it.name.toLowerCase() !== name.toLowerCase();
      if (editing.oldName !== null) {
        const old = isNew ? editing.oldName : it.name;
        rememberName(it, old);
      }
      it.was = cleanWas(it.was, name);
      it.name = name;
      it.brand = tidyText($('#f-brand').value, 40);
      it.categoryId = catById(cat) ? cat : 'other';
      it.tracked = $('#f-tracked').checked;
      if (isNew || editing.homePicked) it.location = LOCATIONS.some((l) => l.id === $('#f-location').value) ? $('#f-location').value : 'pantry';
      if (editing.homePicked || (it.tracked && num($('#f-qty').value) > 0)) it.homeSet = true;
      it.unit = str($('#f-unit').value, 16);
      if (editing.packTouched) it.pack = clampInt($('#f-pack').value, 1, 96, 0);
      it.min = num($('#f-min').value);
      if (it.min > 0) it.asked = true;
      setQty(it, it.tracked ? $('#f-qty').value : it.qty);
      it.open = it.tracked ? fitOpen($('#f-open').checked ? 1 : 0, it.qty) : 0;
      const date = $('#f-expiry').value;
      it.expiry = it.tracked && parseISO(date) ? date : '';

      // Store area: only touched when it was changed here or looked up here.
      if (stopTouched) {
        const spot = editing.spot;
        const fromKroger = spot && wantStop && resolveStop(spot.area, spot.number) === wantStop;
        it.stopId = wantStop;
        it.stopSource = !wantStop ? '' : (fromKroger ? 'kroger' : 'manual');
        it.kroger = fromKroger ? { ...spot, at: toISO(new Date()), label: '' } : null;
        it.choices = [];
        if (fromKroger && !it.homeSet) it.location = guessHome(name, it.categoryId, it.kroger, it);
      }

      // Only act on the list switch if the person changed it; otherwise the low-stock rule decides.
      if (wantList !== editing.initialOnList) {
        if (wantList) {
          if (!it.onList) { unfold('buy'); it.onList = true; it.listQty = isLow(it) ? needQty(it) : 1; }
          it.auto = false;
        } else {
          takeOffList(it);
        }
      }
      if (editing.forgetCodes) it.codes = [];
      for (const code of editing.addCodes) {
        // Another phone may have given the barcode to a different item in the meantime.
        if (!findByCode(code) && it.codes.length < 20) it.codes.push(code);
      }
      lowAdded = !wasOnList && it.onList && it.auto;
    });
    $('#item-dialog').close();
    if (lowAdded) toast(`${name} is low, so it was added to your list`);
    if ((isNew || renamed) && !stopTouched) queueLookup(savedId);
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
    putAway = { onClose };
    $('#putaway-list').replaceChildren(...items.map((it) => el('div', { class: 'putaway-item' },
      el('label', { class: 'putaway-row' },
        el('span', { text: it.name }),
        el('input', { type: 'date', value: it.expiry, dataset: { id: it.id }, 'aria-label': 'Use-by date for ' + it.name })),
      homeButtons('Where to keep ' + it.name, it.location, (loc) => setHome(it.id, loc)))));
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
    const clash = state.categories.find((c) => sameText(c.name, name));
    if (clash && clash.id !== editingCat) return showError('#c-error', 'You already have a category with this name.');
    commit(() => {
      const c = editingCat ? catById(editingCat) : null;
      if (c) c.name = name;
      else state.categories.push({ id: uid(), name, stopId: '' });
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

  // ----- Store area -----

  let editingStop = null;

  function openStop(id) {
    const s = id ? stopById(id) : null;
    editingStop = s ? s.id : null;
    $('#stop-title').textContent = s ? 'Edit area' : 'New area';
    $('#s-name').value = s ? s.name : '';
    const feeds = s ? Object.keys(state.areaMap).filter((k) => state.areaMap[k] === s.id).sort() : [];
    $('#s-areas').hidden = !feeds.length;
    $('#s-areas').textContent = feeds.length ? 'Kroger areas filed here: ' + feeds.join(', ') + '.' : '';
    $('#s-merge-field').hidden = !s || state.stops.length < 2;
    fillSelect($('#s-merge'), [['', 'Keep it separate']].concat(state.stops.filter((x) => !s || x.id !== s.id).map((x) => [x.id, x.name])), '');
    $('#s-delete').hidden = !s;
    showError('#s-error', '');
    $('#stop-dialog').showModal();
    if (!s) $('#s-name').focus();
  }

  async function saveStop(e) {
    e.preventDefault();
    const name = str($('#s-name').value, 40);
    if (!name) return showError('#s-error', 'Enter a name.');
    const clash = stopByName(name);
    if (clash && clash.id !== editingStop) return showError('#s-error', 'You already have an area with this name.');
    const s = editingStop ? stopById(editingStop) : null;
    const into = s ? stopById($('#s-merge').value) : null;
    if (s && into) {
      const ok = await confirmDialog(`Combine ${s.name} into ${into.name}?`, `Everything filed under ${s.name} moves to ${into.name}, and ${s.name} is removed.`, 'Combine', false);
      if (!ok) return;
      $('#stop-dialog').close();
      commit(() => mergeStops(s.id, into.id), { undo: true, message: `Combined into ${into.name}` });
      return;
    }
    commit(() => {
      if (s) { s.name = name; s.placed = true; }
      else insertStop(name, true).placed = true;
    });
    $('#stop-dialog').close();
  }

  async function removeStop() {
    const s = stopById(editingStop);
    if (!s) return;
    const used = state.items.filter((i) => i.stopId === s.id).length + state.categories.filter((c) => c.stopId === s.id).length;
    const ok = await confirmDialog(`Delete ${s.name}?`,
      used ? 'Items and categories that point here will have no area until you set one.' : 'Nothing is filed under this area.', 'Delete', true);
    if (!ok) return;
    $('#stop-dialog').close();
    commit(() => deleteStop(s.id), { undo: true, message: `Deleted ${s.name}` });
  }

  function addAisles(e) {
    e.preventDefault();
    const from = clampInt($('#a-from').value, 1, 99, NaN);
    const to = clampInt($('#a-to').value, 1, 99, NaN);
    if (!(from <= to)) return showError('#a-error', 'Enter the first and last aisle numbers, such as 1 and 25.');
    let added = 0;
    commit(() => {
      for (let n = from; n <= to; n++) {
        if (stopByName('Aisle ' + n)) continue;
        insertStop('Aisle ' + n, true).placed = true;
        added++;
      }
    });
    $('#aisles-dialog').close();
    toast(added ? `${plural(added, 'aisle')} added` : 'Those aisles are already in your layout');
  }

  // ---------- Importing a pasted list ----------
  // Reads a list copied from Notes or exported from the Kroger app. A Kroger line looks like
  //   * Product name - size: 0001234567890 | qty. 2
  // where the 13 digits are Kroger's product number: the barcode without its last digit.

  const LIST_BULLET = /^\s*(?:[-*\u2022\u2023\u25e6\u2013\u2014\u00b7]+\s*|\[[ xX]?\]\s*|[\u2610\u2611\u2612]\s*|\d{1,3}[.)]\s+)/;
  const KROGER_TAIL = /(?::\s*(\d{13}))?\s*(?:\|\s*qty\.?\s*:?\s*(\d{1,3}))?\s*$/i;
  const MAX_IMPORT = 200;

  // The Kroger app copies a list the way a web address is written: %20 for a space, %0A for a new line.
  const isCoded = (text) => /%(?:20|0A|0D)/i.test(text);
  const decodeList = (text) => (isCoded(text) ? text.replace(/(?:%[0-9a-f]{2})+/gi, (m) => { try { return decodeURIComponent(m); } catch (err) { return m; } }) : text);

  // Turns pasted text into rows: what the line says, its size, how many, and its barcode when the line gives one.
  function parseList(text) {
    const lines = decodeList(String(text || '').slice(0, 200000)).slice(0, 60000).split(/\r\n|\r|\n|\u2028/).map((l) => l.trim()).filter(Boolean);
    const bulleted = lines.filter((l) => LIST_BULLET.test(l)).length;
    // When most lines are bulleted, the others are headings or notes around the list.
    const bulletsOnly = lines.length >= 3 && bulleted / lines.length >= 0.6;
    const rows = [];
    rows.more = false;
    for (const line of lines) {
      if (!LIST_BULLET.test(line) && (bulletsOnly || (bulleted && /:$/.test(line)))) continue;
      let body = line.replace(LIST_BULLET, '').trim();
      const tail = KROGER_TAIL.exec(body);
      const id = tail && tail[1] ? tail[1] : '';
      let qty = tail && tail[2] ? clampInt(tail[2], 1, 99, 1) : 0;
      if (tail) body = body.slice(0, tail.index).trim();
      let size = '';
      if (id) {
        const cut = body.lastIndexOf(' - ');
        if (cut > 0) { size = body.slice(cut + 3).trim(); body = body.slice(0, cut).trim(); }
      } else if (qty) {
        ({ name: body, size } = splitSize(body));
      } else {
        const lead = /^(\d{1,2})\s*[x\u00d7]\s+(.+)$/i.exec(body);
        const end = lead ? null : /^(.+?)\s+[x\u00d7]\s*(\d{1,2})$/i.exec(body);
        if (lead) { qty = clampInt(lead[1], 1, 99, 1); body = lead[2].trim(); }
        else if (end) { qty = clampInt(end[2], 1, 99, 1); body = end[1].trim(); }
      }
      const desc = str(body, NAME_MAX);
      if (!/[\p{L}\p{N}]/u.test(desc)) continue;
      const code = (id && canonCode(id + checkDigit(id))) || '';
      const twin = rows.find((r) => (code ? r.code === code : !r.code && sameText(r.desc, desc) && sameText(r.size, str(size, 40))));
      if (twin) { twin.qty = Math.min(99, twin.qty + (qty || 1)); continue; }
      if (rows.length >= MAX_IMPORT) { rows.more = true; break; }
      rows.push({ desc, size: str(size, 40), qty: qty || 1, code });
    }
    // Two sizes of one product are two items, so those keep the size in their names.
    const plain = rows.filter((r) => !r.code);
    const twice = plain.filter((r) => plain.some((x) => x !== r && sameText(x.desc, r.desc)));
    for (const r of twice) if (r.size) r.desc = str(`${r.desc} - ${r.size}`, NAME_MAX);
    return rows;
  }

  const looksLikeList = (text) => {
    const lines = decodeList(String(text || '')).split(/\r\n|\r|\n/).filter((l) => l.trim());
    return lines.length >= 2 || (lines.length === 1 && /:\s*\d{13}\s*(?:\||$)/.test(lines[0]));
  };

  const paste = { step: 'text', rows: [], more: false };

  function openPaste(text) {
    closeKeep();
    paste.rows = [];
    $('#paste-text').value = text || '';
    $('#paste-rows').replaceChildren();
    showError('#paste-error', '');
    setPasteStep('text');
    $('#paste-dialog').showModal();
    if (text) readPaste();
    else $('#paste-text').focus();
  }

  function setPasteStep(step) {
    paste.step = step;
    $('#paste-step-text').hidden = step !== 'text';
    $('#paste-step-review').hidden = step !== 'review';
    $('#paste-back').hidden = step !== 'review';
    updatePaste();
  }

  // The item a row will land on: the owner of its barcode, or an item with the same name.
  const pasteTarget = (r) => (r.code && findByCode(r.code)) || (r.code ? itemNamed : findByName)(str(r.name, NAME_MAX)) || null;

  function pasteStatus(r) {
    const it = pasteTarget(r);
    if (it) return it.onList ? { text: 'On list', kind: 'info' } : { text: 'Have it', kind: 'info' };
    return str(r.name, NAME_MAX) ? { text: 'New', kind: '' } : { text: 'Needs a name', kind: 'danger' };
  }

  function updatePaste() {
    const go = $('#paste-go');
    if (paste.step === 'text') {
      go.textContent = 'Read list';
      go.disabled = false;
      return;
    }
    const ticked = paste.rows.filter((r) => r.include);
    const fresh = ticked.filter((r) => !pasteTarget(r)).length;
    go.textContent = `Add ${ticked.length} to list`;
    go.disabled = !ticked.length;
    $('#paste-summary').textContent = `${plural(paste.rows.length, 'item')} found, ${ticked.length} ticked: ${fresh} new, ${ticked.length - fresh} you already have. `
      + 'Type your own name over any of them if you like, then add them.'
      + (paste.more ? ` Only the first ${MAX_IMPORT} lines were read.` : '');
  }

  function readPaste() {
    const rows = parseList($('#paste-text').value);
    if (!rows.length) {
      showError('#paste-error', 'No items found. Paste a list with one item on each line.');
      return;
    }
    showError('#paste-error', '');
    paste.more = rows.more;
    paste.rows = rows.map((r) => {
      const known = r.code ? findByCode(r.code) : null;
      // Imported before, when the size was still kept in the name.
      const old = !r.code && r.size && !findByName(r.desc) ? findByName(`${r.desc} - ${r.size}`) : null;
      return { ...r, known: !!known, name: known ? known.name : old ? old.name : r.code ? r.desc : r.desc[0].toUpperCase() + r.desc.slice(1), include: true };
    });
    $('#paste-rows').replaceChildren(...paste.rows.map(pasteRow));
    setPasteStep('review');
    $('#paste-dialog').scrollTop = 0;
  }

  function pasteRow(r) {
    const status = el('span', { class: 'tag' });
    const showStatus = () => {
      const st = pasteStatus(r);
      status.className = 'tag' + (st.kind ? ' ' + st.kind : '');
      status.textContent = st.text;
    };
    const nameBox = r.known
      ? el('span', { class: 'paste-fixed', text: r.name })
      : el('input', {
        type: 'text',
        value: r.name,
        maxlength: String(NAME_MAX),
        enterkeyhint: 'done',
        autocomplete: 'off',
        autocapitalize: 'sentences',
        'aria-label': 'Name for ' + r.desc,
        oninput: (e) => { r.name = e.target.value; showError('#paste-error', ''); showStatus(); updatePaste(); },
        // "Done" on the keyboard only puts the keyboard away; it must not add the whole list.
        onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } },
      });
    const likes = r.known ? [] : itemsLike(r.desc, '').slice(0, 3);
    const row = el('div', { class: 'paste-row' },
      el('label', { class: 'check' }, el('input', {
        type: 'checkbox',
        checked: r.include,
        'aria-label': 'Import ' + r.desc,
        onchange: (e) => { r.include = e.target.checked; row.classList.toggle('is-off', !r.include); showError('#paste-error', ''); updatePaste(); },
      })),
      el('div', { class: 'paste-main' },
        el('div', { class: 'paste-line' }, nameBox, status),
        likes.length ? el('div', { class: 'chips' }, likes.map((it) => el('button', {
          class: 'chip',
          type: 'button',
          text: 'Same as ' + it.name,
          onclick: () => { r.name = it.name; nameBox.value = it.name; showError('#paste-error', ''); showStatus(); updatePaste(); },
        }))) : null,
        el('p', { class: 'paste-about', text: [r.desc, r.desc.endsWith(' - ' + r.size) ? '' : r.size, r.qty > 1 ? 'qty ' + r.qty : ''].filter(Boolean).join(' \u00b7 ') })));
    showStatus();
    return row;
  }

  function applyImport() {
    const picked = paste.rows.filter((r) => r.include);
    if (!picked.length) return;
    const blankAt = paste.rows.findIndex((r) => r.include && !pasteTarget(r) && !str(r.name, NAME_MAX));
    if (blankAt >= 0) {
      showError('#paste-error', 'Give every ticked item a name, or untick it.');
      const box = $$('#paste-rows .paste-row')[blankAt].querySelector('input[type="text"]');
      if (box) box.focus();
      return;
    }
    const snap = snapshot();
    const want = new Map(); // item -> how many this import asks for
    const exact = []; // [item id, barcode] pairs to file by product number
    let fresh = 0;
    for (const r of picked) {
      let it = pasteTarget(r);
      if (!it) {
        const name = str(r.name, NAME_MAX);
        let categoryId = suggestCategory(name);
        if (categoryId === 'other') categoryId = suggestCategory(r.desc);
        it = newItem({ name, categoryId });
        state.items.push(it);
        fresh++;
      }
      want.set(it, (want.get(it) || 0) + r.qty);
      if (r.size && !r.code) importSizes.set(it.id, r.size);
      if (r.code && !findByCode(r.code) && it.codes.length < 20) {
        it.codes.push(r.code);
        exact.push([it.id, r.code]);
      }
    }
    for (const [it, qty] of want) {
      if (!it.onList) {
        putOnList(it);
        it.listQty = Math.max(it.listQty, qty);
      } else if (!it.inCart && qty > it.listQty) {
        it.listQty = qty;
        it.auto = false;
      }
    }
    save();
    render();
    $('#paste-dialog').close();
    toast(`${plural(want.size, 'item')} imported: ${fresh} new, ${want.size - fresh} you already had`, snap);

    // Shelf spots arrive in the background: by product number where the list gave one, otherwise by name.
    const queued = new Set();
    for (const [id, code] of exact) {
      if (queued.has(id)) continue;
      queued.add(id);
      queueProductLookup(id, code);
    }
    for (const it of want.keys()) {
      if (!queued.has(it.id) && !matching.has(it.id) && !it.stopId && !it.choices.length && !it.looked) queueLookup(it.id, true);
    }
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
      `It holds ${plural(next.items.length, 'item')} and will replace everything currently in the app.`
      + (sync.on ? ' Sharing is on, so it replaces the list on the other phone too.' : ''), 'Restore', true);
    if (!ok) return;
    const snap = snapshot();
    state = next;
    save();
    render();
    toast('Backup restored', snap);
  }

  async function eraseAll() {
    const ok = await confirmDialog('Erase everything?', sync.on
      ? 'Sharing is on. This erases this phone only and turns sharing off here. The shared list stays as it is for the other phone. The relay settings are kept.'
      : 'This removes all items, meals, categories and store areas from this device. The Kroger lookup settings are kept.', 'Erase', true);
    if (!ok) return;
    if (sync.on) leaveSharing('');
    const snap = snapshot();
    const keep = { storeId: state.settings.storeId, storeName: state.settings.storeName };
    state = defaultState();
    Object.assign(state.settings, keep);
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
    relayNote = false;
    shareNote = '';
    window.scrollTo(0, 0);
    render();
  }));

  $('#add-form').addEventListener('submit', (e) => { e.preventDefault(); addToList($('#add-name').value); });
  $('#add-name').addEventListener('input', () => { renderSuggestions(); typedFind(); });
  $('#done-shopping').addEventListener('click', doneShopping);
  $('#past-open').addEventListener('click', openPast);
  $('#meal-add').addEventListener('click', () => openMeal(null));
  $('#meal-form').addEventListener('submit', saveMeal);
  $('#m-cancel').addEventListener('click', () => $('#meal-dialog').close());
  $('#m-delete').addEventListener('click', deleteMeal);
  $('#m-link').addEventListener('click', copyCook);
  $('#m-pic').addEventListener('change', drawPic);
  $('#m-photo').addEventListener('click', pickPhoto);
  $('#m-photo-file').addEventListener('change', addPhoto);
  $('#m-name').addEventListener('input', drawPic);
  $('#m-add').addEventListener('input', drawMealSuggest);
  $('#m-add').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addPart($('#m-add').value); } });
  $('#product-close').addEventListener('click', () => $('#product-dialog').close());
  $('#ask-open').addEventListener('click', openAsk);
  $('#ask-note').addEventListener('input', () => { $('#ask-preview').textContent = askText(); $('#ask-done').hidden = true; });
  $('#ask-share').addEventListener('click', shareAsk);
  $('#ask-copy').addEventListener('click', copyAsk);
  $('#ask-close').addEventListener('click', () => $('#ask-dialog').close());
  $('#ideas-open').addEventListener('click', () => openIdeas());
  $('#ideas-dialog').addEventListener('close', endAppleWait);
  $('#ideas-close').addEventListener('click', () => { endAppleWait(); $('#ideas-dialog').close(); });
  $('#f-pack').addEventListener('input', () => { editing.packTouched = true; });
  for (const f of ['#f-name', '#f-qty', '#f-unit', '#f-pack']) $(f).addEventListener('input', drawPieces);
  $('#f-used').addEventListener('click', () => { const it = formItem(); if (it) openUse(it); });
  $('#f-used-undo').addEventListener('click', undoUse);
  $('#use-cancel').addEventListener('click', () => $('#use-dialog').close());
  $('#use-form').addEventListener('submit', (e) => { e.preventDefault(); saveUse(); });
  $('#now-open').addEventListener('click', openNow);
  $('#now-go').addEventListener('click', startNow);
  $('#now-cook').addEventListener('click', () => { openRecipe(nowLink); $('#now-dialog').close(); });
  $('#now-close').addEventListener('click', () => { if (nowBusy) stopNow(); else $('#now-dialog').close(); });
  $('#now-dialog').addEventListener('close', () => { if (nowBusy) stopNow(); });
  $('#here-open').addEventListener('click', openHere);
  $('#here-go').addEventListener('click', startHere);
  $('#here-close').addEventListener('click', () => { if (hereBusy) stopHere(); else $('#here-dialog').close(); });
  $('#here-dialog').addEventListener('close', () => { if (hereBusy) stopHere(); });
  drawAppleChoice();
  $('#apple-show').addEventListener('change', (e) => chooseApple(e.target.checked));
  $('#apple-link').href = APPLE_LINK;
  $('#apple-open').addEventListener('click', openApple);
  $('#apple-close').addEventListener('click', () => $('#apple-dialog').close());
  $('#apple-go').addEventListener('click', startApple);
  $('#apple-again').addEventListener('click', againApple);
  $('#ideas-find').addEventListener('click', findIdeas);
  $('#ideas-clip').addEventListener('click', clipIdeas);
  $('#ideas-again').addEventListener('click', () => { ideas = []; $('#ideas-text').value = ''; drawIdeas(); });
  $('#m-pick').addEventListener('click', openPick);
  $('#mpick-search').addEventListener('input', drawPick);
  $$('#mpick-filter button').forEach((b) => b.addEventListener('click', () => { mealPick.loc = b.dataset.loc; drawPick(); }));
  $('#mpick-out').addEventListener('click', () => { mealPick.out = !mealPick.out; drawPick(); });
  $('#mpick-cancel').addEventListener('click', () => $('#mpick-dialog').close());
  $('#mpick-go').addEventListener('click', addPicked);
  $('#m-add-btn').addEventListener('click', () => addPart($('#m-add').value));
  $('#make-form').addEventListener('submit', makeMeal);
  $('#make-cancel').addEventListener('click', () => $('#make-dialog').close());
  $('#paste-open').addEventListener('click', () => openPaste(''));
  $('#paste-cancel').addEventListener('click', () => $('#paste-dialog').close());
  $('#paste-back').addEventListener('click', () => { showError('#paste-error', ''); setPasteStep('text'); });
  $('#paste-text').addEventListener('input', () => showError('#paste-error', ''));
  $('#paste-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (paste.step === 'text') readPaste(); else applyImport();
  });
  // A whole list pasted into the Add box opens the import instead of becoming one long item.
  $('#add-name').addEventListener('paste', (e) => {
    const text = e.clipboardData ? e.clipboardData.getData('text') || e.clipboardData.getData('text/uri-list') : '';
    if (!looksLikeList(text)) return;
    e.preventDefault();
    $('#add-name').blur();
    openPaste(text);
  });
  // The same list getting in some other way. This box holds only its first part, so it is asked for again.
  $('#add-name').addEventListener('input', () => {
    const box = $('#add-name');
    if (!/%0A/i.test(box.value)) return;
    const whole = box.value.length < NAME_MAX ? box.value : '';
    box.value = '';
    box.blur();
    renderSuggestions();
    stopFind();
    openPaste(whole);
    if (!whole) showError('#paste-error', 'That is a whole list, which is too long for the Add box. Paste it here instead.');
  });
  $('#past-close').addEventListener('click', () => $('#past-dialog').close());
  $('#past-search').addEventListener('input', renderPast);
  $$('#past-sort button').forEach((b) => b.addEventListener('click', () => {
    if (state.settings.pastSort === b.dataset.sort) return;
    commit(() => { state.settings.pastSort = b.dataset.sort; });
    $('#past-dialog').scrollTop = 0;
  }));

  $$('#stock-filter button').forEach((b) => b.addEventListener('click', () => { stockFilter = b.dataset.loc; renderStock(); }));
  $('#stock-search').addEventListener('input', (e) => { stockSearch = e.target.value; renderStock(); });
  // The x in a search box. The box keeps the cursor, ready for the next word.
  $$('.search .icon-btn').forEach((b) => b.addEventListener('click', () => {
    const box = b.previousElementSibling;
    box.value = '';
    box.dispatchEvent(new Event('input', { bubbles: true }));
    box.focus();
  }));
  $('#stock-add').addEventListener('click', () => openItem(null, { qty: 1, location: stockFilter === 'all' ? '' : stockFilter }));

  $('#item-form').addEventListener('submit', saveItem);
  $('#f-cancel').addEventListener('click', () => $('#item-dialog').close());
  $('#f-delete').addEventListener('click', deleteItem);
  $('#f-lookup').addEventListener('click', lookupInDialog);
  $('#f-expiry-clear').addEventListener('click', () => { $('#f-expiry').value = ''; });
  $('#f-tracked').addEventListener('change', (e) => { $('#f-stock-fields').hidden = !e.target.checked; });
  $('#f-name').addEventListener('input', () => { nameChanged(); drawUseName(); });
  $('#f-use-name').addEventListener('click', useKrogerName);
  $('#f-pic').addEventListener('click', () => showPicture($('#f-pic img'), $('#f-name').value, $('#f-brand').value));
  $('#i-pic').addEventListener('click', () => showPicture($('#i-pic img'), $('#i-name').value, ''));
  $('#pic-dialog').addEventListener('click', () => $('#pic-dialog').close());
  $('#pic-dialog').addEventListener('close', pictureClosed);
  $('#f-scan').addEventListener('click', () => openScanner('link'));
  $('#f-category').addEventListener('change', () => {
    editing.catTouched = true;
    fillItemStops($('#f-stop').value);
  });
  $('#f-stop').addEventListener('change', () => {
    // A hand-picked area replaces what Kroger said, so its note no longer applies.
    const value = $('#f-stop').value;
    if (value === NEW_STOP) editing.spot = editing.newSpot;
    const where = editing.spot ? peekStop(editing.spot.area, editing.spot.number) : null;
    if (!where || (where.id || NEW_STOP) !== value) editing.spot = null;
    editing.byHand = !!value && !editing.spot;
    krogerNote(editing.spot);
  });

  $('#putaway-form').addEventListener('submit', savePutAway);
  $('#p-skip').addEventListener('click', () => $('#putaway-dialog').close());

  $('#category-add').addEventListener('click', () => openCategory(null));
  $('#category-form').addEventListener('submit', saveCategory);
  $('#c-cancel').addEventListener('click', () => $('#category-dialog').close());
  $('#c-delete').addEventListener('click', deleteCategory);

  $('#stop-add').addEventListener('click', () => openStop(null));
  $('#stop-form').addEventListener('submit', saveStop);
  $('#s-cancel').addEventListener('click', () => $('#stop-dialog').close());
  $('#s-delete').addEventListener('click', removeStop);
  $('#aisles-add').addEventListener('click', () => {
    $('#a-from').value = '1';
    $('#a-to').value = '';
    showError('#a-error', '');
    $('#aisles-dialog').showModal();
    $('#a-to').focus();
  });
  $('#aisles-form').addEventListener('submit', addAisles);
  $('#a-cancel').addEventListener('click', () => $('#aisles-dialog').close());

  $('#f-codes-forget').addEventListener('click', () => {
    if (editing.addCodes.length || editing.fill) return undoScan();
    editing.forgetCodes = true;
    drawEditCodes();
  });

  $('#scan-list').addEventListener('click', () => openScanner('list'));
  $('#scan-stock').addEventListener('click', () => openScanner('in'));
  $$('#scan-mode button').forEach((b) => b.addEventListener('click', () => setScanMode(b.dataset.mode)));
  $('#scan-close').addEventListener('click', () => $('#scan-dialog').close());
  $('#scan-manual').addEventListener('submit', manualCode);
  $('#scan-dialog').addEventListener('close', () => {
    scan.open = false;
    closeKeep();
    clearTimeout(scan.timer);
    stopCamera();
  });
  // The camera is released while the app is in the background and restarted on return.
  document.addEventListener('visibilitychange', () => {
    if (!scan.open) return;
    if (document.hidden) stopCamera();
    else if (!scan.stream) startCamera().catch((err) => setScanStatus(cameraProblem(err)));
  });

  $('#flip-sides').addEventListener('change', (e) => commit(() => { state.settings.flipSides = e.target.checked; }));
  $('#relay-form').addEventListener('submit', (e) => { e.preventDefault(); saveRelay(); });
  $('#store-form').addEventListener('submit', (e) => { e.preventDefault(); findStores(); });
  $('#lookup-all').addEventListener('click', lookupAll);

  $('#kroger-open').addEventListener('click', openKroger);
  $('#kroger-close').addEventListener('click', () => $('#kroger-dialog').close());
  $('#kroger-off').addEventListener('click', krogerOff);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkKroger(); });
  window.addEventListener('focus', checkKroger);
  $$('#cart-how button').forEach((b) => b.addEventListener('click', () => { cart.how = b.dataset.how; drawCart(); }));
  $('#cart-cancel').addEventListener('click', () => $('#cart-dialog').close());
  $('#cart-dialog').addEventListener('cancel', (e) => { if (cart.sending) e.preventDefault(); });
  $('#cart-go').addEventListener('click', sendCart);
  $('#cart-pick-cancel').addEventListener('click', () => $('#cart-pick').close());

  $('#expiring-days').addEventListener('change', (e) => {
    commit(() => { state.settings.expiringDays = clampInt(e.target.value, 1, 60, 7); });
  });
  $('#export-btn').addEventListener('click', exportData);
  $('#import-btn').addEventListener('click', () => $('#import-file').click());
  $('#import-file').addEventListener('change', importData);
  $('#erase-btn').addEventListener('click', eraseAll);

  $('#share-on').addEventListener('click', shareOn);
  $('#share-sync').addEventListener('click', shareSync);
  $('#share-off').addEventListener('click', shareOff);
  $('#share-back').addEventListener('click', shareBack);
  $('#share-invite').addEventListener('click', openInvite);
  $('#share-scan').addEventListener('click', openJoin);
  $('#invite-close').addEventListener('click', closeInvite);
  $('#invite-dialog').addEventListener('close', closeInvite); // closed some other way, such as the Escape key
  $('#join-close').addEventListener('click', () => $('#join-dialog').close());
  $('#join-dialog').addEventListener('close', () => {
    join.open = false;
    clearTimeout(join.timer);
    joinStop();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) closeInvite();
    if (!join.open) return;
    if (document.hidden) joinStop();
    else if (!join.stream) joinCamera().catch((err) => setJoinStatus(joinProblem(err)));
  });
  window.addEventListener('hashchange', takeInviteLink);
  $('#store-line').addEventListener('click', () => {
    tab = 'setup';
    render();
    $('#kroger-section').open = true;
    $('#store-form').scrollIntoView({ block: 'center' });
  });
  $('#share-chip').addEventListener('click', () => {
    tab = 'setup';
    render();
    $('#share-title').scrollIntoView({ block: 'start' });
  });
  // While the app is open it keeps in step with the other phones. A change made just
  // before the app is put away is sent on the way out.
  setInterval(() => { if (sync.on && !document.hidden) syncNow(); }, SYNC_EVERY);
  document.addEventListener('visibilitychange', () => {
    if (!sync.on) return;
    if (!document.hidden) syncNow();
    else if (shareWaiting()) syncNow({ keepalive: true });
  });
  window.addEventListener('online', () => { if (sync.on) syncNow(); });
  document.addEventListener('focusout', () => {
    if (!renderLater) return;
    renderLater = false;
    setTimeout(render, 0);
  });

  // ---------- Opening without a signal, and updates ----------
  //
  // sw.js keeps a copy of the app on this device. A newer version is fetched in the background
  // and waits until it is asked for, or until the app is next closed and opened.

  const offline = navigator.serviceWorker;
  let keeper = null; // the registration of sw.js
  let switching = false; // true once the person asked for the new version
  let lastCheck = Date.now();

  function drawUpdate() {
    $('#update-bar').hidden = !(keeper && keeper.waiting && offline.controller);
  }
  function useUpdate() {
    if (!keeper || !keeper.waiting) return false;
    switching = true;
    keeper.waiting.postMessage('use-now');
    setTimeout(() => window.location.reload(), 4000); // in case the switch is not announced
    return true;
  }
  // Resolves once a version being fetched is ready (true) or was given up on (false).
  const fetched = (worker) => new Promise((resolve) => {
    const look = () => {
      if (worker.state === 'redundant') resolve(false);
      else if (worker.state !== 'installing') resolve(true);
    };
    worker.addEventListener('statechange', look);
    look();
  });
  const within = (ms, promise) => Promise.race([promise, new Promise((resolve, reject) => setTimeout(() => reject(new Error('slow')), ms))]);

  // Looks for a new version and fetches it. Returns what went wrong, or nothing.
  async function checkVersion() {
    try {
      await within(15000, keeper.update());
      if (keeper.installing && !(await within(30000, fetched(keeper.installing)))) {
        return 'A new version is still being published. Try again in a few minutes.';
      }
    } catch (err) {
      return 'The app could not check for a new version. Check your connection and try again.';
    }
    return '';
  }

  async function reloadApp() {
    if (!keeper) { window.location.reload(); return; }
    const btn = $('#reload-btn');
    btn.disabled = true;
    btn.textContent = 'Checking...';
    const problem = await checkVersion();
    if (useUpdate()) return;
    if (!problem) { window.location.reload(); return; }
    btn.disabled = false;
    btn.textContent = 'Reload app';
    toast(problem);
  }

  // ----- Pulling down from the top of a screen -----

  const PULL_FAR = 110; // how far the finger has to travel, so that a quick scroll up is not enough
  let pull = null; // where the finger went down, while a pull could still be one
  let refreshing = false;
  let lastScroll = 0;

  function pullNote(text, far) {
    const n = $('#pull-note');
    n.hidden = !text;
    n.textContent = text;
    n.classList.toggle('is-far', !!far);
  }
  function pullStart(e) {
    pull = null;
    if (refreshing || e.touches.length !== 1 || window.scrollY > 0 || Date.now() - lastScroll < 200) return;
    if (document.querySelector('dialog[open]') || e.target.closest('input, select, textarea, .drag-handle')) return;
    pull = { x: e.touches[0].clientX, y: e.touches[0].clientY, far: false };
  }
  function pullMove(e) {
    if (!pull) return;
    const dx = Math.abs(e.touches[0].clientX - pull.x);
    const dy = e.touches[0].clientY - pull.y;
    if (e.touches.length !== 1 || window.scrollY > 0 || dy < -10 || (dx > 30 && dx > dy)) { pullStop(); return; }
    pull.far = dy >= PULL_FAR;
    pullNote(dy < 40 ? '' : pull.far ? 'Release to refresh' : 'Pull to refresh', pull.far);
  }
  function pullStop() {
    pull = null;
    if (!refreshing) pullNote('');
  }
  function pullEnd() {
    const go = pull && pull.far;
    pullStop();
    if (go) refreshAll();
  }

  // Gets the other phones' changes and any new version of the app.
  async function refreshAll() {
    if (refreshing) return;
    refreshing = true;
    pullNote('Refreshing...');
    // Reloading would lose something half typed or an open screen, so then it only offers the update.
    const inUse = () => !!document.querySelector('dialog[open]') || !!$('#add-name').value.trim()
      || !!(document.activeElement && document.activeElement.matches('input, select, textarea'));
    try {
      for (let i = 0; syncBusy && i < 80; i++) await new Promise((r) => setTimeout(r, 200));
      const [synced, problem] = await Promise.all([sync.on ? syncNow() : true, keeper ? checkVersion() : '']);
      if (!keeper && !inUse()) { window.location.reload(); return; }
      if (keeper && keeper.waiting) {
        if (!inUse() && useUpdate()) return;
        drawUpdate();
        toast('A new version is ready. Tap Update now when you are done here.');
      } else if (problem) toast(problem);
      else if (!synced) toast('The other phones\u2019 changes could not be fetched. Check your connection and try again.');
      else if (!undoShowing()) toast('Up to date');
    } finally {
      refreshing = false;
      pullNote('');
    }
  }
  document.addEventListener('touchstart', pullStart, { passive: true });
  document.addEventListener('touchmove', pullMove, { passive: true });
  document.addEventListener('touchend', pullEnd);
  document.addEventListener('touchcancel', pullStop);
  window.addEventListener('scroll', () => { lastScroll = Date.now(); }, { passive: true });

  async function keepCopy() {
    if (!offline) return;
    offline.addEventListener('controllerchange', () => {
      if (switching) window.location.reload();
      else { drawUpdate(); render(); }
    });
    try {
      keeper = (await offline.register('sw.js', { updateViaCache: 'none' })) || null;
    } catch (err) { return; } // the app still works, it just needs a signal to open
    if (!keeper) return;
    const watch = () => { if (keeper.installing) keeper.installing.addEventListener('statechange', drawUpdate); };
    keeper.addEventListener('updatefound', watch);
    watch();
    drawUpdate();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !keeper || Date.now() - lastCheck < 60000) return;
    lastCheck = Date.now();
    keeper.update().catch(() => {});
  });
  $('#reload-btn').addEventListener('click', reloadApp);
  $('#update-now').addEventListener('click', useUpdate);

  // Pick up changes made in another tab, and refresh dates after the app was in the background.
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) { syncGen++; state = load(); render(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !document.querySelector('dialog[open]') && !(document.activeElement && document.activeElement.matches('input, select'))) render();
  });

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  if (!loadProblem) save(); // writes converted data straight away when an older version's data was loaded
  $('#kroger-section').open = !lookupReady();
  render();
  fillBrands();
  if (sync.on) syncNow();
  takeInviteLink();
  resumeApple();
  keepCopy();
  if (loadProblem) toast('Saved data could not be read, so the app started empty. Restore a backup under Setup.');
})();
