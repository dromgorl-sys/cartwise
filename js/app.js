/* ካርትዋይዝ · CartWise — app logic. No framework; state lives in localStorage. */
(function () {
      const STORAGE_KEY = 'cartwise_amharic_phone_first_v1';
      const AMHARIC_DAYS = ['እሁድ', 'ሰኞ', 'ማክሰኞ', 'ረቡዕ', 'ሐሙስ', 'ዓርብ', 'ቅዳሜ'];
      const ETH_MONTHS = {
        1: 'መስከረም', 2: 'ጥቅምት', 3: 'ኅዳር', 4: 'ታኅሣሥ',
        5: 'ጥር', 6: 'የካቲት', 7: 'መጋቢት', 8: 'ሚያዝያ',
        9: 'ግንቦት', 10: 'ሰኔ', 11: 'ሐምሌ', 12: 'ነሐሴ', 13: 'ጳጉሜ'
      };
      // ---- Ethiopian calendar <-> Julian Day Number (JDN) ----
      const ETH_EPOCH = 1723856;
      function ethToJdn(y, m, d) {
        return ETH_EPOCH + 365 * y + Math.floor(y / 4) + 30 * m + d - 31;
      }
      function jdnToEth(jdn) {
        const r = (jdn - ETH_EPOCH) % 1461;
        const n = (r % 365) + 365 * Math.floor(r / 1460);
        return {
          year: 4 * Math.floor((jdn - ETH_EPOCH) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460),
          month: Math.floor(n / 30) + 1,
          day: (n % 30) + 1
        };
      }
      function gregToJdn(y, m, d) {
        const a = Math.floor((14 - m) / 12);
        const yy = y + 4800 - a;
        const mm = m + 12 * a - 3;
        return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
      }
      function ethAddDays(date, n) {
        return jdnToEth(ethToJdn(date.year, date.month, date.day) + n);
      }
      function ethWeekdayIndex(y, m, d) {
        return (ethToJdn(y, m, d) + 1) % 7; // 0 = Sunday
      }
      function daysInEthMonth(m, y) {
        return m === 13 ? (y % 4 === 3 ? 6 : 5) : 30;
      }
      const _now = new Date();
      const TODAY = jdnToEth(gregToJdn(_now.getFullYear(), _now.getMonth() + 1, _now.getDate()));
      const TODAY_MONTH = TODAY.month;
      const TODAY_DAY = TODAY.day;
      const YEAR = TODAY.year;
      const UNITS = ['ኪሎ', 'ግራም', 'ሊትር', 'ፍሬ', 'ጥቅል', 'ጠርሙስ', 'ደርዘን'];
      const CATEGORY_ORDER = [
        'አትክልትና ፍራፍሬ',
        'የወተትና እንቁላል',
        'ዳቦ',
        'ሥጋና ዶሮ',
        'ጥራጥሬና እህል',
        'ቅመማ ቅመምና ዘይት',
        'መጠጦችና ቡና',
        'የቤት ጽዳት',
        'የግል ንጽህና',
        'ሌላ'
      ];
      const CATEGORY_BADGES = {
        'አትክልትና ፍራፍሬ': { icon: 'eco', cls: 'bg-success-container text-on-success-container' },
        'የወተትና እንቁላል': { icon: 'egg_alt', cls: 'bg-light-tertiary-container text-light-on-tertiary-container' },
        'ዳቦ': { icon: 'bakery_dining', cls: 'bg-light-secondary-container text-light-on-secondary-container' },
        'ሥጋና ዶሮ': { icon: 'restaurant', cls: 'bg-light-secondary-container text-light-on-secondary-container' },
        'ጥራጥሬና እህል': { icon: 'grain', cls: 'bg-light-tertiary-container text-light-on-tertiary-container' },
        'ቅመማ ቅመምና ዘይት': { icon: 'soup_kitchen', cls: 'bg-light-secondary-container text-light-on-secondary-container' },
        'መጠጦችና ቡና': { icon: 'coffee', cls: 'bg-light-primary/10 text-light-primary' },
        'የቤት ጽዳት': { icon: 'cleaning_services', cls: 'bg-light-primary/10 text-light-primary' },
        'የግል ንጽህና': { icon: 'spa', cls: 'bg-success-container text-on-success-container' },
        'ሌላ': { icon: 'inventory_2', cls: 'bg-light-surface-container text-light-on-surface-variant' }
      };

      function isPastEthDate(month, day) {
        return month < TODAY_MONTH || (month === TODAY_MONTH && day < TODAY_DAY);
      }

      function ethWeekday(month, day, year) {
        return AMHARIC_DAYS[ethWeekdayIndex(year || YEAR, month, day)];
      }

      function formatEthDateLabel(month, day, year) {
        return ethWeekday(month, day, year) + ' · ' + (ETH_MONTHS[month] || 'ታኅሣሥ') + ' ' + day;
      }

      function formatEthShort(month, day) {
        return (ETH_MONTHS[month] || 'ታኅሣሥ') + ' ' + day;
      }

      function uid() {
        return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
      }

      function defaultState() {
        return {
          dark: false,
          activeListId: 'midweek-list',
          activeStore: 'all',
          searchQuery: '',
          calMonth: TODAY_MONTH,
          calYear: YEAR,
          selectedDay: TODAY_DAY,
          shops: ['የአካባቢ ገበያ', 'ሱፐርማርኬት'],
          usuals: [
            { id: 'u1', name: 'እንጀራ', qty: 1 }
          ],
          lists: [
            {
              id: 'midweek-list',
              title: 'የሳምንት አጋማሽ ግብይት',
              icon: 'event_note',
              month: ethAddDays(TODAY, 4).month,
              day: ethAddDays(TODAY, 4).day,
              year: ethAddDays(TODAY, 4).year,
              items: [
                { id: 'm1', name: 'ትኩስ ቲማቲም (1 ኪሎ)', category: 'አትክልትና ፍራፍሬ', store: 'የአካባቢ ገበያ', qty: 1, unit: 'ኪሎ', note: '', urgent: false, checked: false },
                { id: 'm2', name: 'ቀይ ሽንኩርት', category: 'አትክልትና ፍራፍሬ', store: 'የአካባቢ ገበያ', qty: 2, unit: 'ኪሎ', note: '', urgent: false, checked: false },
                { id: 'm3', name: 'ዳቦ (ባለ ብዙ እህል)', category: 'ዳቦ', store: 'ሱፐርማርኬት', qty: 1, unit: 'ፍሬ', note: '', urgent: false, checked: false }
              ]
            },
            {
              id: 'holiday-list',
              title: 'የበዓል ዝግጅት',
              icon: 'celebration',
              month: ethAddDays(TODAY, 6).month,
              day: ethAddDays(TODAY, 6).day,
              year: ethAddDays(TODAY, 6).year,
              items: [
                { id: 'h1', name: 'በርበሬ (500 ግራም)', category: 'ቅመማ ቅመምና ዘይት', store: 'የአካባቢ ገበያ', qty: 1, unit: 'ግራም', note: '', urgent: false, checked: false },
                { id: 'h2', name: 'ንጹህ ቅቤ', category: 'የወተትና እንቁላል', store: 'የአካባቢ ገበያ', qty: 1, unit: 'ኪሎ', note: '', urgent: true, checked: false },
                { id: 'h3', name: 'ቡና (ጥሬ)', category: 'መጠጦችና ቡና', store: 'የአካባቢ ገበያ', qty: 1, unit: 'ኪሎ', note: '', urgent: false, checked: true },
                { id: 'h4', name: 'እንጀራ (10)', category: 'ዳቦ', store: 'የአካባቢ ገበያ', qty: 1, unit: 'ጥቅል', note: '', urgent: false, checked: false }
              ]
            }
          ]
        };
      }

      function loadState() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.lists) && parsed.lists.length > 0) {
              if (parsed.calYear !== YEAR) {
                parsed.calYear = YEAR;
                parsed.calMonth = TODAY_MONTH;
                parsed.selectedDay = TODAY_DAY;
              }
              return parsed;
            }
          }
        } catch (e) {}
        return defaultState();
      }

      function saveState() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {}
      }

      let state = loadState();
      let activeTab = 'tobuy';
      let draftItems = [];
      let modalQty = 1;
      let modalUnit = 'ኪሎ';
      let modalUrgent = false;
      let toastTimer = null;
      let undoHandler = null;

      function getActiveList() {
        return state.lists.find((l) => l.id === state.activeListId) || state.lists[0];
      }

      function escapeHtml(s) {
        return String(s || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function showToast(msg, onUndo) {
        const el = document.getElementById('toast');
        const msgEl = document.getElementById('toast-msg');
        const undoBtn = document.getElementById('toast-undo');
        msgEl.textContent = msg;
        undoHandler = onUndo || null;
        undoBtn.hidden = !undoHandler;
        el.hidden = false;
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          el.hidden = true;
          undoHandler = null;
        }, 3500);
      }

      document.getElementById('toast-undo').addEventListener('click', () => {
        if (undoHandler) {
          undoHandler();
          undoHandler = null;
        }
        document.getElementById('toast').hidden = true;
      });

      function applyTheme() {
        document.documentElement.classList.toggle('dark', !!state.dark);
        document.getElementById('theme-icon').textContent = state.dark ? 'light_mode' : 'dark_mode';
      }

      document.getElementById('theme-toggle').addEventListener('click', () => {
        state.dark = !state.dark;
        saveState();
        applyTheme();
      });

      function guessCategory(name) {
        const t = name.toLowerCase();
        if (/ዳቦ|እንጀራ|ቂጣ|ኬክ/.test(t)) return 'ዳቦ';
        if (/ፖም|ሙዝ|ቲማቲም|ሽንኩርት|አቮካዶ|ቆስጣ|ድንች|ካሮት|ሎሚ|ብርቱካን|አትክልት|ፍራፍሬ|ቃሪያ/.test(t)) return 'አትክልትና ፍራፍሬ';
        if (/ወተት|እንቁላል|አይብ|እርጎ|ቅቤ/.test(t)) return 'የወተትና እንቁላል';
        if (/ሥጋ|ስጋ|ዶሮ|ዓሣ|አሳ|በግ|በሬ/.test(t)) return 'ሥጋና ዶሮ';
        if (/ጤፍ|ምስር|ሽምብራ|ባቄላ|ቦሎቄ|ሩዝ|ስንዴ|እህል|ጥራጥሬ/.test(t)) return 'ጥራጥሬና እህል';
        if (/በርበሬ|ሚጥሚጣ|ዘይት|ጨው|ቅመም|ዝንጅብል|ኮረሪማ|ሽሮ/.test(t)) return 'ቅመማ ቅመምና ዘይት';
        if (/ቡና|ሻይ|ውሃ|ጁስ|ለስላሳ|መጠጥ/.test(t)) return 'መጠጦችና ቡና';
        if (/ሳሙና|ኦሞ|ጽዳት|ብርሽ|መወልወያ/.test(t)) return 'የቤት ጽዳት';
        if (/ሻምፖ|ጥርስ|ሎሽን|ሶፍት|ንጽህና/.test(t)) return 'የግል ንጽህና';
        return 'ሌላ';
      }

      function renderHeader() {
        const list = getActiveList();
        if (!list) {
          document.getElementById('active-list-title').textContent = 'ዝርዝር የለም';
          document.getElementById('active-list-date').textContent = formatEthDateLabel(TODAY_MONTH, TODAY_DAY);
          document.getElementById('progress-count').textContent = '0/0';
          document.getElementById('progress-subtitle').textContent = 'አዲስ ዝርዝር ይፍጠሩ';
          document.getElementById('urgent-subtitle').hidden = true;
          document.getElementById('progress-bar').style.width = '0%';
          document.getElementById('tab-tobuy-label').textContent = 'የሚገዙ (0)';
          document.getElementById('tab-incart-label').textContent = 'በጋሪ (0)';
          document.getElementById('checked-header').textContent = 'በጋሪ ውስጥ የተገዙ (0)';
          return;
        }
        document.getElementById('active-list-title').textContent = list.title;
        document.getElementById('active-list-date').textContent = formatEthDateLabel(list.month, list.day, list.year);

        const total = list.items.length;
        const checked = list.items.filter((i) => i.checked).length;
        const remaining = total - checked;
        const urgent = list.items.filter((i) => !i.checked && i.urgent).length;

        document.getElementById('progress-count').textContent = checked + '/' + total;
        document.getElementById('progress-subtitle').textContent = remaining === 0 && total > 0
          ? 'ሁሉም ዕቃዎች ተገዝተዋል!'
          : remaining + ' ዕቃዎች ይቀራሉ';
        const urgentEl = document.getElementById('urgent-subtitle');
        urgentEl.textContent = urgent + ' ለዛሬ ማታ';
        urgentEl.hidden = urgent === 0;

        const pct = total === 0 ? 0 : Math.round((checked / total) * 100);
        document.getElementById('progress-bar').style.width = pct + '%';

        document.getElementById('tab-tobuy-label').textContent = 'የሚገዙ (' + remaining + ')';
        document.getElementById('tab-incart-label').textContent = 'በጋሪ (' + checked + ')';
        document.getElementById('checked-header').textContent = 'በጋሪ ውስጥ የተገዙ (' + checked + ')';
      }

      function renderStoreFilters() {
        const list = getActiveList();
        const stores = new Set(state.shops || []);
        let urgentCount = 0;
        if (list) {
          list.items.forEach((it) => {
            if (it.store) stores.add(it.store);
            if (!it.checked && it.urgent) urgentCount += 1;
          });
        }
        const el = document.getElementById('store-filters');
        const allBtn = `<button type="button" data-store-filter="all" class="shrink-0 inline-flex items-center px-gutter-md py-gutter-xs rounded-full ${state.activeStore === 'all' ? 'bg-light-primary text-light-on-primary shadow-sm' : 'bg-light-surface-container-lowest border border-light-outline-variant/50 text-light-on-surface'} transition-colors duration-state-change"><span data-design-text-token="label-lg" class="font-label text-label-lg">ሁሉም ሱቆች</span></button>`;
        const urgentBtn = urgentCount > 0
          ? `<button type="button" data-store-filter="__urgent__" class="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full ${state.activeStore === '__urgent__' ? 'bg-light-secondary text-light-on-secondary shadow-sm' : 'bg-light-secondary-container/70 text-light-on-secondary-container'} transition-colors duration-state-change"><span data-design-text-token="label-lg" class="font-label text-label-lg">ለዛሬ ማታ (${urgentCount})</span></button>`
          : '';
        const storeBtns = Array.from(stores).map((s) => `
          <button type="button" data-store-filter="${escapeHtml(s)}" class="shrink-0 inline-flex items-center px-gutter-md py-gutter-xs rounded-full ${state.activeStore === s ? 'bg-light-primary text-light-on-primary shadow-sm' : 'bg-light-surface-container-lowest border border-light-outline-variant/50 text-light-on-surface'} transition-colors duration-state-change">
            <span data-design-text-token="label-lg" class="font-label text-label-lg">${escapeHtml(s)}</span>
          </button>
        `).join('');
        el.innerHTML = allBtn + urgentBtn + storeBtns;
      }

      function renderToBuy() {
        renderStoreFilters();
        const list = getActiveList();
        const container = document.getElementById('aisle-groups');
        const emptyEl = document.getElementById('empty-tobuy-state');
        if (!list) {
          container.innerHTML = '';
          emptyEl.hidden = false;
          return;
        }
        const q = (state.searchQuery || '').trim().toLowerCase();
        const items = list.items.filter((i) => {
          if (i.checked) return false;
          if (state.activeStore === '__urgent__' && !i.urgent) return false;
          if (state.activeStore !== 'all' && state.activeStore !== '__urgent__' && i.store !== state.activeStore) return false;
          if (q && !i.name.toLowerCase().includes(q) && !i.store.toLowerCase().includes(q) && !(i.category || '').toLowerCase().includes(q)) return false;
          return true;
        });

        if (items.length === 0) {
          container.innerHTML = '';
          emptyEl.hidden = false;
          return;
        }
        emptyEl.hidden = true;

        const grouped = {};
        items.forEach((it) => {
          const cat = it.category || 'ዳቦ';
          if (!grouped[cat]) grouped[cat] = [];
          grouped[cat].push(it);
        });

        const orderedCats = [
          ...CATEGORY_ORDER.filter((c) => grouped[c]),
          ...Object.keys(grouped).filter((c) => !CATEGORY_ORDER.includes(c))
        ];

        container.innerHTML = orderedCats.map((cat) => {
          const group = [...grouped[cat]].sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0));
          const badge = CATEGORY_BADGES[cat] || CATEGORY_BADGES['ሌላ'];
          const rows = group.map((it) => {
            const itemCat = it.category || 'ዳቦ';
            const meta = [it.note, it.store].filter(Boolean).map(escapeHtml).join(' · ');
            return `
              <li class="flex items-center justify-between gap-gutter-sm min-h-[64px] px-gutter-md py-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border ${it.urgent ? 'border-light-secondary/60' : 'border-light-outline-variant/40 dark:border-dark-outline-variant/30'} shadow-[0_2px_8px_rgba(14,53,102,0.04)]">
                <div class="flex items-center gap-gutter-md flex-1 min-w-0">
                  <button type="button" data-action="toggle" data-id="${escapeHtml(it.id)}" aria-label="${escapeHtml(it.name)} ወደ ጋሪ አስገባ" class="w-7 h-7 rounded-full border-2 border-light-outline hover:border-success flex items-center justify-center shrink-0 transition-colors duration-state-change"></button>
                  <div class="flex flex-col gap-gutter-xs min-w-0">
                    <div class="flex items-center gap-gutter-xs flex-wrap">
                      <span data-design-text-token="body-lg" class="font-body text-body-lg text-light-on-surface dark:text-dark-on-surface">${escapeHtml(it.name)}</span>
                      <button type="button" data-action="toggle-urgent" data-id="${escapeHtml(it.id)}" class="px-gutter-sm py-gutter-xs rounded-full ${it.urgent ? 'bg-light-secondary text-light-on-secondary' : 'bg-light-surface-container text-light-on-surface-variant'} transition-colors duration-state-change">
                        <span data-design-text-token="label-sm" class="font-label text-label-sm">${it.urgent ? 'ለዛሬ ማታ' : 'አስቸኳይ'}</span>
                      </button>
                    </div>
                    <span data-design-text-token="label-sm" class="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">${escapeHtml(itemCat)}${meta ? ' · ' + meta : ''}</span>
                  </div>
                </div>
                <div class="flex items-center gap-gutter-xs shrink-0">
                  <div class="inline-flex items-center gap-gutter-xs rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/40 p-gutter-xs">
                    <button type="button" data-action="dec" data-id="${escapeHtml(it.id)}" aria-label="መጠን ቀንስ" class="w-7 h-7 rounded-full bg-light-surface-container-lowest text-light-on-surface flex items-center justify-center">
                      <span class="material-symbols-outlined" style="font-size: 16px;" aria-hidden="true">remove</span>
                    </button>
                    <input type="number" data-action="setqty" data-id="${escapeHtml(it.id)}" value="${it.qty}" min="0.1" max="9999" step="any" inputmode="decimal" aria-label="መጠን" class="w-10 bg-transparent border-0 p-0 text-center font-mono text-mono-md tabular-nums text-light-on-surface dark:text-dark-on-surface focus:ring-0">
                    <button type="button" data-action="inc" data-id="${escapeHtml(it.id)}" aria-label="መጠን ጨምር" class="w-7 h-7 rounded-full bg-light-surface-container-lowest text-light-on-surface flex items-center justify-center">
                      <span class="material-symbols-outlined" style="font-size: 16px;" aria-hidden="true">add</span>
                    </button>
                  </div>
                  <button type="button" data-action="delete" data-id="${escapeHtml(it.id)}" aria-label="ሰርዝ" class="w-8 h-8 rounded-full text-light-on-surface-variant hover:bg-light-surface-container flex items-center justify-center">
                    <span class="material-symbols-outlined" style="font-size: 16px;" aria-hidden="true">close</span>
                  </button>
                </div>
              </li>
            `;
          }).join('');

          return `
            <section class="flex flex-col gap-gutter-md">
              <div class="flex items-center justify-between px-gutter-xs">
                <div class="flex items-center gap-gutter-sm">
                  <span class="inline-flex items-center justify-center w-8 h-8 rounded-md ${badge.cls}">
                    <span class="material-symbols-outlined" style="font-size: 18px;" aria-hidden="true">${badge.icon}</span>
                  </span>
                  <h2 data-design-text-token="headline-md" class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">${escapeHtml(cat)}</h2>
                </div>
                <span data-design-text-token="label-sm" class="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container text-light-on-surface-variant">${group.length} ${group.length === 1 ? 'ዕቃ' : 'ዕቃዎች'}</span>
              </div>
              <ul class="flex flex-col gap-gutter-sm">${rows}</ul>
            </section>
          `;
        }).join('');
      }

      function renderInCart() {
        const list = getActiveList();
        const checked = list ? list.items.filter((i) => i.checked) : [];
        const container = document.getElementById('checked-list');
        const emptyEl = document.getElementById('empty-incart-state');
        if (checked.length === 0) {
          container.innerHTML = '';
          emptyEl.hidden = false;
          return;
        }
        emptyEl.hidden = true;
        container.innerHTML = checked.map((it) => `
          <div class="flex items-center justify-between gap-gutter-md min-h-[56px] px-gutter-lg py-gutter-sm rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-success/25 shadow-[0_2px_8px_rgba(31,110,67,0.06)]">
            <button type="button" data-action="toggle" data-id="${escapeHtml(it.id)}" class="flex items-center gap-gutter-md flex-1 text-left">
              <span class="w-6 h-6 rounded-full bg-success text-on-success flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined" style="font-size: 16px;" aria-hidden="true">check</span>
              </span>
              <div class="flex flex-col">
                <span data-design-text-token="body-lg" class="font-body text-body-lg text-light-on-surface dark:text-dark-on-surface">${escapeHtml(it.name)}</span>
                <span data-design-text-token="label-sm" class="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">${escapeHtml(it.category || 'ዳቦ')}</span>
              </div>
            </button>
            <span data-design-text-token="mono-md" class="font-mono text-mono-md tabular-nums px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container shrink-0">${it.qty} ${escapeHtml(it.unit || 'ፍሬ')}</span>
          </div>
        `).join('');
      }

      function renderUsuals() {
        const container = document.getElementById('usuals-grid');
        const usuals = state.usuals || [];
        if (usuals.length === 0) {
          container.innerHTML = `
            <div class="flex flex-col items-center justify-center text-center gap-gutter-xs p-gutter-lg rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-dashed border-light-outline-variant">
              <span data-design-text-token="body-md" class="font-body text-body-md text-light-on-surface-variant">ምንም የዕለት ዕቃ አልተመዘገበም</span>
            </div>
          `;
          return;
        }
        container.innerHTML = usuals.map((u) => `
          <div class="flex items-center justify-between gap-gutter-md min-h-14 px-gutter-lg py-gutter-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/40 shadow-[0_2px_8px_rgba(14,53,102,0.04)]">
            <span data-design-text-token="body-lg" class="font-body text-body-lg text-light-on-surface dark:text-dark-on-surface">${escapeHtml(u.name)}</span>
            <div class="flex items-center gap-gutter-sm shrink-0">
              <span data-design-text-token="mono-md" class="font-mono text-mono-md tabular-nums px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container/70 text-light-on-secondary-container">ብዛት: ${u.qty || 1}</span>
              <button type="button" data-action="del-usual" data-id="${escapeHtml(u.id)}" aria-label="አስወግድ" class="w-8 h-8 rounded-full text-light-on-surface-variant hover:bg-light-surface-container flex items-center justify-center">
                <span class="material-symbols-outlined" style="font-size: 16px;" aria-hidden="true">close</span>
              </button>
            </div>
          </div>
        `).join('');
      }

      function renderCalendar() {
        const m = Math.max(TODAY_MONTH, state.calMonth || TODAY_MONTH);
        state.calMonth = m;
        if (isPastEthDate(m, state.selectedDay || TODAY_DAY)) {
          state.selectedDay = m === TODAY_MONTH ? TODAY_DAY : 1;
        }
        document.getElementById('cal-month-label').textContent = (ETH_MONTHS[m] || 'ታኅሣሥ') + ' ' + YEAR + ' ዓ.ም.';
        document.getElementById('selected-date-badge').textContent = formatEthShort(m, state.selectedDay);
        const listDateBadge = document.querySelector('#new-list-date-badge span:last-child');
        if (listDateBadge) listDateBadge.textContent = formatEthShort(m, state.selectedDay) + ', ' + YEAR;
        const nlMonthEl = document.getElementById('new-list-month');
        const nlDayEl = document.getElementById('new-list-day');
        if (nlMonthEl && nlMonthEl.options.length > 0) {
          nlMonthEl.value = String(m);
          populateListDayOptions(m);
          if (nlDayEl) nlDayEl.value = String(state.selectedDay);
        }
        document.getElementById('cal-prev-btn').disabled = m <= TODAY_MONTH;

        const grid = document.getElementById('calendar-grid');
        const daysInMonth = daysInEthMonth(m, YEAR);
        const firstOffset = ethWeekdayIndex(YEAR, m, 1);
        const listDays = new Set(state.lists.filter((l) => l.month === m).map((l) => l.day));

        let html = '';
        for (let i = 0; i < firstOffset; i++) html += '<span aria-hidden="true"></span>';
        for (let d = 1; d <= daysInMonth; d++) {
          const isPast = isPastEthDate(m, d);
          const isSel = !isPast && d === state.selectedDay;
          const hasList = listDays.has(d);
          const cls = isPast
            ? 'text-light-on-surface-variant/35 cursor-not-allowed'
            : isSel
              ? 'bg-light-primary text-light-on-primary shadow-sm'
              : hasList
                ? 'bg-light-secondary-container/70 text-light-on-secondary-container'
                : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container';
          html += `<button type="button" data-cal-day="${d}" ${isPast ? 'disabled' : ''} class="relative flex flex-col items-center justify-center h-10 rounded-full ${cls} transition-colors duration-state-change"><span data-design-text-token="mono-md" class="font-mono text-mono-md tabular-nums">${d}</span></button>`;
        }
        grid.innerHTML = html;
      }

      function renderLists() {
        renderCalendar();
        document.getElementById('saved-lists-count').textContent = state.lists.length + ' ዝርዝሮች';
        const container = document.getElementById('saved-lists-container');
        if (state.lists.length === 0) {
          container.innerHTML = `
            <div class="flex flex-col items-center justify-center text-center gap-gutter-xs p-gutter-lg rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-dashed border-light-outline-variant">
              <span data-design-text-token="body-md" class="font-body text-body-md text-light-on-surface-variant">ምንም የተቀመጠ ዝርዝር የለም</span>
            </div>
          `;
          return;
        }
        container.innerHTML = state.lists.map((l) => {
          const isActive = l.id === state.activeListId;
          const checked = l.items.filter((i) => i.checked).length;
          return `
            <div class="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container ${isActive ? 'border-2 border-light-primary shadow-[0_6px_16px_rgba(14,53,102,0.1)]' : 'border border-light-outline-variant/40 shadow-sm'} transition-colors duration-state-change">
              <button type="button" data-list-id="${escapeHtml(l.id)}" class="flex items-center justify-between gap-gutter-md flex-1 text-left min-w-0">
                <div class="flex items-center gap-gutter-md min-w-0">
                  <span class="inline-flex items-center justify-center w-10 h-10 rounded-lg ${isActive ? 'bg-light-secondary-container text-light-on-secondary-container' : 'bg-light-surface-container text-light-on-surface-variant'} shrink-0">
                    <span class="material-symbols-outlined" style="font-size: 20px;" aria-hidden="true">${escapeHtml(l.icon || 'shopping_bag')}</span>
                  </span>
                  <div class="flex flex-col gap-gutter-xs min-w-0">
                    <div class="flex items-center gap-gutter-xs flex-wrap">
                      <span data-design-text-token="title-md" class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">${escapeHtml(l.title)}</span>
                      ${isActive ? '<span data-design-text-token="label-sm" class="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-light-primary text-light-on-primary">ንቁ</span>' : ''}
                    </div>
                    <span data-design-text-token="label-sm" class="font-label text-label-sm text-light-on-surface-variant">${formatEthDateLabel(l.month, l.day, l.year)}</span>
                  </div>
                </div>
                <span data-design-text-token="mono-md" class="font-mono text-mono-md tabular-nums ${isActive ? 'text-light-primary' : 'text-light-on-surface-variant'} shrink-0">${checked}/${l.items.length}</span>
              </button>
              <button type="button" data-action="share-list" data-id="${escapeHtml(l.id)}" aria-label="${escapeHtml(l.title)} አጋራ" class="inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface-variant hover:bg-light-secondary-container hover:text-light-on-secondary-container shrink-0 transition-colors duration-state-change">
                <span class="material-symbols-outlined" style="font-size: 18px;" aria-hidden="true">share</span>
              </button>
              <button type="button" data-action="delete-list" data-id="${escapeHtml(l.id)}" aria-label="${escapeHtml(l.title)} ሰርዝ" class="inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface-variant hover:bg-light-secondary-container hover:text-light-on-secondary-container shrink-0 transition-colors duration-state-change">
                <span class="material-symbols-outlined" style="font-size: 18px;" aria-hidden="true">delete_outline</span>
              </button>
            </div>
          `;
        }).join('');
      }

      function renderAll() {
        renderHeader();
        renderToBuy();
        renderInCart();
        renderUsuals();
        renderLists();
      }

      function switchTab(tab) {
        activeTab = tab;
        ['tobuy', 'incart', 'usuals', 'lists'].forEach((t) => {
          const btn = document.getElementById('tab-' + t);
          const panel = document.getElementById('panel-' + t);
          const isSel = t === tab;
          btn.setAttribute('aria-selected', isSel ? 'true' : 'false');
          btn.classList.toggle('bg-light-primary', isSel);
          btn.classList.toggle('text-light-on-primary', isSel);
          btn.classList.toggle('shadow-sm', isSel);
          btn.classList.toggle('text-light-on-surface-variant', !isSel);
          btn.classList.toggle('hover:bg-light-surface-container-low', !isSel);
          panel.hidden = !isSel;
        });
      }

      document.querySelectorAll('.view-tab').forEach((btn) => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
      });

      document.getElementById('quick-add-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('quick-add-input');
        const name = input.value.trim();
        if (!name) return;
        const list = getActiveList();
        list.items.unshift({
          id: uid(),
          name,
          category: guessCategory(name),
          store: state.activeStore !== 'all' ? state.activeStore : (state.shops[0] || 'የአካባቢ ገበያ'),
          qty: 1,
          unit: 'ፍሬ',
          note: '',
          urgent: false,
          checked: false
        });
        input.value = '';
        saveState();
        renderAll();
        showToast(name + ' ወደ ዝርዝሩ ተጨምሯል');
      });

      document.getElementById('search-input').addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        renderToBuy();
      });

      document.getElementById('store-filters').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-store-filter]');
        if (!btn) return;
        state.activeStore = btn.dataset.storeFilter;
        saveState();
        renderToBuy();
      });

      document.getElementById('main-app').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const action = btn.dataset.action;
        const id = btn.dataset.id;
        const list = getActiveList();

        if (action === 'toggle') {
          const item = list && list.items.find((i) => i.id === id);
          if (item) {
            item.checked = !item.checked;
            saveState();
            renderAll();
          }
        } else if (action === 'toggle-urgent') {
          const item = list && list.items.find((i) => i.id === id);
          if (item) {
            item.urgent = !item.urgent;
            saveState();
            renderAll();
            showToast(item.urgent ? item.name + ' ለዛሬ ማታ አስቸኳይ ተብሏል' : item.name + ' ከአስቸኳይ ተነስቷል');
          }
        } else if (action === 'inc' || action === 'dec') {
          const item = list && list.items.find((i) => i.id === id);
          if (item) {
            item.qty = action === 'inc' ? item.qty + 1 : Math.max(1, item.qty - 1);
            saveState();
            renderAll();
          }
        } else if (action === 'delete') {
          if (!list) return;
          const idx = list.items.findIndex((i) => i.id === id);
          if (idx > -1) {
            const removed = list.items.splice(idx, 1)[0];
            saveState();
            renderAll();
            showToast(removed.name + ' ተሰርዟል', () => {
              list.items.splice(idx, 0, removed);
              saveState();
              renderAll();
            });
          }
        } else if (action === 'share-list') {
          openShare(id);
        } else if (action === 'del-usual') {
          state.usuals = (state.usuals || []).filter((x) => x.id !== id);
          saveState();
          renderUsuals();
        } else if (action === 'delete-list') {
          const idx = state.lists.findIndex((l) => l.id === id);
          if (idx > -1) {
            const removed = state.lists.splice(idx, 1)[0];
            if (state.activeListId === id) {
              state.activeListId = state.lists[0] ? state.lists[0].id : null;
            }
            saveState();
            renderAll();
            showToast(removed.title + ' ተሰርዟል', () => {
              state.lists.splice(idx, 0, removed);
              state.activeListId = removed.id;
              saveState();
              renderAll();
            });
          }
        }
      });

      document.getElementById('main-app').addEventListener('change', (e) => {
        const inp = e.target.closest('input[data-action="setqty"]');
        if (!inp) return;
        const val = parseFloat(inp.value);
        if (!isNaN(val) && val > 0) {
          const list = getActiveList();
          const item = list && list.items.find((i) => i.id === inp.dataset.id);
          if (item) {
            item.qty = val;
            saveState();
          }
        }
      });

      document.getElementById('clear-checked-btn').addEventListener('click', () => {
        const list = getActiveList();
        if (!list) return;
        const prev = [...list.items];
        list.items = list.items.filter((i) => !i.checked);
        saveState();
        renderAll();
        showToast('የተገዙ ዕቃዎች ጸድተዋል', () => {
          list.items = prev;
          saveState();
          renderAll();
        });
      });

      document.getElementById('add-usual-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = document.getElementById('new-usual-input');
        const qtyInp = document.getElementById('new-usual-qty');
        const name = inp.value.trim();
        if (!name) return;
        const parsedQty = parseFloat(qtyInp.value);
        const qty = !isNaN(parsedQty) && parsedQty > 0 ? parsedQty : 1;
        state.usuals.unshift({ id: uid(), name, qty });
        inp.value = '';
        qtyInp.value = '';
        saveState();
        renderUsuals();
      });

      document.getElementById('cal-prev-btn').addEventListener('click', () => {
        if (state.calMonth > TODAY_MONTH) {
          state.calMonth -= 1;
          if (state.calMonth === TODAY_MONTH && state.selectedDay < TODAY_DAY) {
            state.selectedDay = TODAY_DAY;
          }
          renderCalendar();
        }
      });
      document.getElementById('cal-next-btn').addEventListener('click', () => {
        if (state.calMonth < 13) {
          state.calMonth += 1;
          if (state.selectedDay > daysInEthMonth(state.calMonth, YEAR)) state.selectedDay = 1;
          renderCalendar();
        }
      });

      document.getElementById('calendar-grid').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-cal-day]');
        if (!btn || btn.disabled) return;
        const d = parseInt(btn.dataset.calDay, 10);
        if (isPastEthDate(state.calMonth, d)) return;
        state.selectedDay = d;
        renderCalendar();
      });

      document.getElementById('saved-lists-container').addEventListener('click', (e) => {
        if (e.target.closest('[data-action="delete-list"]')) return;
        const btn = e.target.closest('[data-list-id]');
        if (!btn) return;
        state.activeListId = btn.dataset.listId;
        saveState();
        renderAll();
        switchTab('tobuy');
      });

      document.getElementById('new-list-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('new-list-name').value.trim();
        if (!name) return;
        const m = parseInt(document.getElementById('new-list-month').value, 10) || TODAY_MONTH;
        const d = parseInt(document.getElementById('new-list-day').value, 10) || TODAY_DAY;
        const newList = { id: uid(), title: name, icon: 'shopping_bag', month: m, day: d, year: YEAR, items: [] };
        state.lists.unshift(newList);
        state.activeListId = newList.id;
        document.getElementById('new-list-name').value = '';
        saveState();
        renderAll();
        switchTab('tobuy');
      });

      document.getElementById('new-list-month').addEventListener('change', (e) => {
        const m = parseInt(e.target.value, 10) || TODAY_MONTH;
        state.calMonth = m;
        populateListDayOptions(m);
        state.selectedDay = parseInt(document.getElementById('new-list-day').value, 10) || (m === TODAY_MONTH ? TODAY_DAY : 1);
        renderCalendar();
      });

      document.getElementById('new-list-day').addEventListener('change', (e) => {
        const d = parseInt(e.target.value, 10) || TODAY_DAY;
        state.selectedDay = d;
        renderCalendar();
      });

      // Populate Selects (today & future only)
      function populateDaySelect(daySelect, month) {
        if (!daySelect) return;
        const maxDays = daysInEthMonth(month, YEAR);
        const minDay = month === TODAY_MONTH ? TODAY_DAY : 1;
        const prevVal = parseInt(daySelect.value, 10);
        let opts = '';
        for (let d = minDay; d <= maxDays; d++) {
          opts += `<option value="${d}">${d}</option>`;
        }
        daySelect.innerHTML = opts;
        daySelect.value = (prevVal >= minDay && prevVal <= maxDays) ? String(prevVal) : String(minDay);
      }

      function populateEthDayOptions(month) {
        populateDaySelect(document.getElementById('eth-day-select'), month);
      }

      function populateListDayOptions(month) {
        populateDaySelect(document.getElementById('new-list-day'), month);
      }

      function populateSelects() {
        const monthOpts = Object.entries(ETH_MONTHS)
          .filter(([k]) => parseInt(k, 10) >= TODAY_MONTH)
          .map(([k, v]) => `<option value="${k}">${v}</option>`)
          .join('');
        const monthEl = document.getElementById('eth-month-select');
        monthEl.innerHTML = monthOpts;
        monthEl.value = String(TODAY_MONTH);
        populateEthDayOptions(TODAY_MONTH);

        const nlMonthEl = document.getElementById('new-list-month');
        nlMonthEl.innerHTML = monthOpts;
        nlMonthEl.value = String(state.calMonth || TODAY_MONTH);
        populateListDayOptions(state.calMonth || TODAY_MONTH);
        const nlDayEl = document.getElementById('new-list-day');
        if (nlDayEl) nlDayEl.value = String(state.selectedDay || TODAY_DAY);

        document.getElementById('item-category-select').innerHTML = CATEGORY_ORDER.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
        document.getElementById('unit-options').innerHTML = UNITS.map((u) => `
          <button type="button" data-unit="${u}" class="unit-chip px-gutter-md py-gutter-xs rounded-full ${u === modalUnit ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container text-light-on-surface'} transition-colors duration-state-change">
            <span data-design-text-token="label-lg" class="font-label text-label-lg">${u}</span>
          </button>
        `).join('');
      }

      // Modal Controls
      function renderModalShopChips() {
        const el = document.getElementById('modal-shop-chips');
        const current = document.getElementById('shop-name-input').value.trim();
        el.innerHTML = (state.shops || []).map((s) => `
          <div class="inline-flex items-center gap-gutter-xs pl-gutter-md pr-gutter-xs py-gutter-xs rounded-full ${current === s ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container text-light-on-surface'} transition-colors duration-state-change">
            <button type="button" data-modal-shop="${escapeHtml(s)}" class="text-left">
              <span data-design-text-token="label-sm" class="font-label text-label-sm">${escapeHtml(s)}</span>
            </button>
            <button type="button" data-del-shop="${escapeHtml(s)}" aria-label="${escapeHtml(s)} ሰርዝ" class="inline-flex items-center justify-center w-5 h-5 rounded-full hover:bg-black/10 transition-colors">
              <span class="material-symbols-outlined" style="font-size: 14px;" aria-hidden="true">delete_outline</span>
            </button>
          </div>
        `).join('');
      }

      function renderDraftList() {
        document.getElementById('added-count-text').textContent = draftItems.length === 1 ? '1 ዕቃ' : draftItems.length + ' ዕቃዎች';
        const m = parseInt(document.getElementById('eth-month-select').value, 10) || TODAY_MONTH;
        const d = parseInt(document.getElementById('eth-day-select').value, 10) || TODAY_DAY;
        const dateStr = formatEthShort(m, d) + ', ' + YEAR;
        document.getElementById('date-preview-chip').textContent = dateStr;
        const shop = document.getElementById('shop-name-input').value.trim() || 'ያልተሰየመ ሱቅ';
        document.getElementById('draft-shop-label').textContent = shop + ' · ' + dateStr;

        const el = document.getElementById('draft-items-list');
        el.innerHTML = draftItems.map((it, idx) => `
          <div class="flex items-center justify-between gap-gutter-md min-h-[56px] px-gutter-lg py-gutter-sm rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/40 shadow-sm">
            <div class="flex flex-col gap-gutter-xs min-w-0">
              <div class="flex items-center gap-gutter-xs flex-wrap">
                <span data-design-text-token="body-lg" class="font-body text-body-lg text-light-on-surface">${escapeHtml(it.name)}</span>
                ${it.urgent ? '<span data-design-text-token="label-sm" class="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-light-secondary text-light-on-secondary">ለዛሬ ማታ</span>' : ''}
              </div>
              <span data-design-text-token="label-sm" class="font-label text-label-sm text-light-on-surface-variant">${escapeHtml(it.category || 'ዳቦ')} · ${escapeHtml(it.store)}</span>
            </div>
            <div class="flex items-center gap-gutter-sm shrink-0">
              <span data-design-text-token="mono-md" class="font-mono text-mono-md tabular-nums px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container/70 text-light-on-secondary-container">${it.qty} ${escapeHtml(it.unit)}</span>
              <button type="button" data-del-draft="${idx}" aria-label="አስወግድ" class="w-8 h-8 rounded-full text-light-on-surface-variant hover:bg-light-surface-container flex items-center justify-center">
                <span class="material-symbols-outlined" style="font-size: 16px;" aria-hidden="true">close</span>
              </button>
            </div>
          </div>
        `).join('');
      }

      function syncUrgentButtonUI() {
        const btn = document.getElementById('form-urgent-toggle');
        btn.setAttribute('aria-pressed', modalUrgent ? 'true' : 'false');
        btn.classList.toggle('bg-light-secondary', modalUrgent);
        btn.classList.toggle('text-light-on-secondary', modalUrgent);
        btn.classList.toggle('border-light-secondary', modalUrgent);
        btn.classList.toggle('bg-light-surface-container-lowest', !modalUrgent);
        btn.classList.toggle('text-light-on-surface-variant', !modalUrgent);
        btn.classList.toggle('border-light-outline-variant/60', !modalUrgent);
      }

      document.getElementById('fab-add').addEventListener('click', () => {
        draftItems = [];
        modalUrgent = false;
        syncUrgentButtonUI();
        document.getElementById('leave-warning-dialog').hidden = true;
        document.getElementById('add-modal').hidden = false;
        renderModalShopChips();
        renderDraftList();
      });

      document.getElementById('modal-back-btn').addEventListener('click', () => {
        if (draftItems.length > 0) {
          document.getElementById('leave-warning-dialog').hidden = false;
          return;
        }
        document.getElementById('add-modal').hidden = true;
      });

      document.getElementById('leave-stay-btn').addEventListener('click', () => {
        document.getElementById('leave-warning-dialog').hidden = true;
      });

      document.getElementById('leave-discard-btn').addEventListener('click', () => {
        draftItems = [];
        document.getElementById('leave-warning-dialog').hidden = true;
        document.getElementById('add-modal').hidden = true;
      });

      document.getElementById('leave-save-btn').addEventListener('click', () => {
        document.getElementById('leave-warning-dialog').hidden = true;
        document.getElementById('save-draft-btn').click();
      });

      document.getElementById('modal-shop-chips').addEventListener('click', (e) => {
        const delBtn = e.target.closest('[data-del-shop]');
        if (delBtn) {
          const shopToDel = delBtn.dataset.delShop;
          state.shops = (state.shops || []).filter((s) => s !== shopToDel);
          if (document.getElementById('shop-name-input').value.trim() === shopToDel) {
            document.getElementById('shop-name-input').value = '';
          }
          if (state.activeStore === shopToDel) state.activeStore = 'all';
          saveState();
          renderModalShopChips();
          renderStoreFilters();
          renderDraftList();
          showToast(shopToDel + ' ተሰርዟል');
          return;
        }
        const btn = e.target.closest('[data-modal-shop]');
        if (!btn) return;
        document.getElementById('shop-name-input').value = btn.dataset.modalShop;
        renderModalShopChips();
        renderDraftList();
      });

      document.getElementById('add-shop-btn').addEventListener('click', () => {
        const s = document.getElementById('shop-name-input').value.trim();
        if (s && !state.shops.includes(s)) {
          state.shops.push(s);
          saveState();
          renderModalShopChips();
          renderStoreFilters();
          showToast(s + ' ተቀምጧል');
        }
      });

      document.getElementById('shop-name-input').addEventListener('input', () => {
        renderModalShopChips();
        renderDraftList();
      });

      document.getElementById('eth-month-select').addEventListener('change', (e) => {
        populateEthDayOptions(parseInt(e.target.value, 10) || TODAY_MONTH);
        renderDraftList();
      });
      document.getElementById('eth-day-select').addEventListener('change', renderDraftList);

      document.getElementById('eth-quick-dates').addEventListener('click', (e) => {
        const btn = e.target.closest('.eth-quick-date');
        if (!btn) return;
        const m = parseInt(btn.dataset.month, 10) || TODAY_MONTH;
        document.getElementById('eth-month-select').value = String(m);
        populateEthDayOptions(m);
        document.getElementById('eth-day-select').value = btn.dataset.day;
        document.querySelectorAll('.eth-quick-date').forEach((b) => {
          const isSel = b === btn;
          b.classList.toggle('bg-light-primary', isSel);
          b.classList.toggle('text-light-on-primary', isSel);
          b.classList.toggle('bg-light-surface-container', !isSel);
          b.classList.toggle('text-light-on-surface', !isSel);
        });
        renderDraftList();
      });

      document.getElementById('form-qty-dec').addEventListener('click', () => {
        modalQty = Math.max(1, modalQty - 1);
        document.getElementById('form-qty-val').value = String(modalQty);
      });
      document.getElementById('form-qty-inc').addEventListener('click', () => {
        modalQty += 1;
        document.getElementById('form-qty-val').value = String(modalQty);
      });
      document.getElementById('qty-presets').addEventListener('click', (e) => {
        const btn = e.target.closest('.qty-preset');
        if (!btn) return;
        modalQty = parseFloat(btn.dataset.qty);
        document.getElementById('form-qty-val').value = String(modalQty);
        document.querySelectorAll('.qty-preset').forEach((b) => {
          const isSel = b === btn;
          b.classList.toggle('bg-light-primary', isSel);
          b.classList.toggle('text-light-on-primary', isSel);
          b.classList.toggle('bg-light-surface-container', !isSel);
          b.classList.toggle('text-light-on-surface', !isSel);
        });
      });

      document.getElementById('form-urgent-toggle').addEventListener('click', () => {
        modalUrgent = !modalUrgent;
        syncUrgentButtonUI();
      });

      document.getElementById('unit-options').addEventListener('click', (e) => {
        const btn = e.target.closest('.unit-chip');
        if (!btn) return;
        modalUnit = btn.dataset.unit;
        document.getElementById('selected-unit-label').textContent = modalUnit;
        document.querySelectorAll('.unit-chip').forEach((b) => {
          const isSel = b === btn;
          b.classList.toggle('bg-light-primary', isSel);
          b.classList.toggle('text-light-on-primary', isSel);
          b.classList.toggle('bg-light-surface-container', !isSel);
          b.classList.toggle('text-light-on-surface', !isSel);
        });
      });

      document.getElementById('add-item-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('item-name-input').value.trim();
        if (!name) return;
        const shop = document.getElementById('shop-name-input').value.trim() || state.shops[0] || 'የአካባቢ ገበያ';
        const qtyVal = parseFloat(document.getElementById('form-qty-val').value) || 1;
        draftItems.unshift({
          id: uid(),
          name,
          category: document.getElementById('item-category-select').value || guessCategory(name),
          store: shop,
          qty: qtyVal,
          unit: modalUnit,
          note: '',
          urgent: modalUrgent,
          checked: false
        });
        document.getElementById('item-name-input').value = '';
        modalUrgent = false;
        syncUrgentButtonUI();
        renderDraftList();
      });

      document.getElementById('draft-items-list').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-del-draft]');
        if (!btn) return;
        draftItems.splice(parseInt(btn.dataset.delDraft, 10), 1);
        renderDraftList();
      });

      document.getElementById('save-draft-btn').addEventListener('click', () => {
        if (draftItems.length > 0) {
          let list = getActiveList();
          if (!list) {
            const m = parseInt(document.getElementById('eth-month-select').value, 10) || TODAY_MONTH;
            const d = parseInt(document.getElementById('eth-day-select').value, 10) || TODAY_DAY;
            list = { id: uid(), title: document.getElementById('shop-name-input').value.trim() || 'አዲስ ግብይት', icon: 'shopping_bag', month: m, day: d, year: YEAR, items: [] };
            state.lists.unshift(list);
            state.activeListId = list.id;
          }
          list.items.unshift(...draftItems);
          saveState();
          renderAll();
          showToast(draftItems.length + ' ዕቃዎች ተጨምረዋል');
          draftItems = [];
        }
        document.getElementById('add-modal').hidden = true;
      });

      // ---- Quick date chips (today / tomorrow / day after), always real dates ----
      function renderQuickDates() {
        const labels = ['ዛሬ', 'ነገ', null];
        const html = [0, 1, 2].map((n) => {
          const d = ethAddDays(TODAY, n);
          const label = labels[n] || ethWeekday(d.month, d.day, d.year);
          const sel = n === 0;
          return `<button type="button" data-month="${d.month}" data-day="${d.day}" class="eth-quick-date px-gutter-md py-gutter-xs rounded-full ${sel ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container text-light-on-surface'} transition-colors duration-state-change"><span data-design-text-token="label-sm" class="font-label text-label-sm">${label} · ${formatEthShort(d.month, d.day)}</span></button>`;
        }).join('');
        document.getElementById('eth-quick-dates').innerHTML = html;
      }

      // ---- Backup: export / import all data as a JSON file ----
      document.getElementById('export-btn').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify({ app: 'cartwise', version: 1, state }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'cartwise-backup-' + YEAR + '-' + TODAY_MONTH + '-' + TODAY_DAY + '.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('ምትኬ ተቀምጧል');
      });
      document.getElementById('import-btn').addEventListener('click', () => {
        document.getElementById('import-file').click();
      });
      document.getElementById('import-file').addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const data = JSON.parse(reader.result);
            const incoming = data && data.app === 'cartwise' ? data.state : null;
            if (!incoming || !Array.isArray(incoming.lists)) throw new Error('bad file');
            const prev = state;
            state = Object.assign(defaultState(), incoming);
            state.calYear = YEAR;
            state.calMonth = TODAY_MONTH;
            state.selectedDay = TODAY_DAY;
            if (!state.lists.find((l) => l.id === state.activeListId)) {
              state.activeListId = state.lists[0] ? state.lists[0].id : null;
            }
            saveState();
            applyTheme();
            renderAll();
            showToast('ዝርዝሮች ተመልሰዋል', () => {
              state = prev;
              saveState();
              applyTheme();
              renderAll();
            });
          } catch (err) {
            showToast('ፋይሉ ትክክል አይደለም');
          }
        };
        reader.readAsText(file);
      });

      // ---- Offline support (service worker) ----
      if ('serviceWorker' in navigator && location.protocol !== 'file:') {
        window.addEventListener('load', () => {
          navigator.serviceWorker.register('sw.js').catch(() => {});
        });
      }

      // ---- Share / download a saved list (e.g. to send to a shopkeeper) ----
      let shareListId = null;
      let shareShop = 'all';

      function shareIncludeBought() {
        return document.getElementById('share-include-bought').checked;
      }

      function getShareData() {
        const list = state.lists.find((l) => l.id === shareListId);
        if (!list) return null;
        const incl = shareIncludeBought();
        const items = list.items.filter((i) => (incl || !i.checked) && (shareShop === 'all' || i.store === shareShop));
        const grouped = {};
        items.forEach((it) => {
          const cat = it.category || 'ሌላ';
          (grouped[cat] = grouped[cat] || []).push(it);
        });
        const cats = [
          ...CATEGORY_ORDER.filter((c) => grouped[c]),
          ...Object.keys(grouped).filter((c) => !CATEGORY_ORDER.includes(c))
        ];
        const groups = cats.map((c) => [c, [...grouped[c]].sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0))]);
        const dateText = formatEthDateLabel(list.month, list.day, list.year) + ', ' + (list.year || YEAR);
        return { list, items, groups, dateText };
      }

      function itemLine(it) {
        return it.name + ' — ' + it.qty + ' ' + (it.unit || 'ፍሬ') + (it.urgent ? ' ⚡ አስቸኳይ' : '') + (it.note ? ' (' + it.note + ')' : '');
      }

      function buildShareText() {
        const d = getShareData();
        if (!d) return '';
        const lines = ['🛒 ' + d.list.title, '📅 ' + d.dateText];
        if (shareShop !== 'all') lines.push('🏪 ' + shareShop);
        lines.push('');
        if (d.items.length === 0) lines.push('(ምንም ዕቃ የለም)', '');
        d.groups.forEach(([cat, its]) => {
          lines.push(cat);
          its.forEach((it) => lines.push('• ' + itemLine(it)));
          lines.push('');
        });
        lines.push('ከካርትዋይዝ የተላከ');
        return lines.join('\n');
      }

      function renderShare() {
        const list = state.lists.find((l) => l.id === shareListId);
        if (!list) return;
        const stores = new Set(state.shops || []);
        list.items.forEach((it) => { if (it.store) stores.add(it.store); });
        const chip = (value, label) => `<button type="button" data-share-shop="${escapeHtml(value)}" class="px-gutter-md py-gutter-xs rounded-full ${shareShop === value ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container text-light-on-surface'} transition-colors duration-state-change"><span data-design-text-token="label-sm" class="font-label text-label-sm">${escapeHtml(label)}</span></button>`;
        document.getElementById('share-shops').innerHTML = chip('all', 'ሁሉም ሱቆች') + Array.from(stores).map((s) => chip(s, s)).join('');
        const d = getShareData();
        document.getElementById('share-preview').textContent = buildShareText();
        document.getElementById('share-count').textContent = d.items.length + (d.items.length === 1 ? ' ዕቃ' : ' ዕቃዎች');
        ['share-native', 'share-copy', 'share-txt', 'share-png'].forEach((id) => {
          const b = document.getElementById(id);
          b.disabled = d.items.length === 0;
          b.classList.toggle('opacity-50', d.items.length === 0);
        });
        document.getElementById('share-native').hidden = !navigator.share;
      }

      function openShare(id) {
        const list = state.lists.find((l) => l.id === id);
        if (!list) return;
        shareListId = id;
        shareShop = 'all';
        const allBought = list.items.length > 0 && list.items.every((i) => i.checked);
        document.getElementById('share-include-bought').checked = allBought;
        document.getElementById('share-modal').hidden = false;
        renderShare();
      }

      function closeShare() {
        document.getElementById('share-modal').hidden = true;
        shareListId = null;
      }

      document.getElementById('share-close').addEventListener('click', closeShare);
      document.getElementById('share-modal').addEventListener('click', (e) => {
        if (e.target.id === 'share-modal') closeShare();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !document.getElementById('share-modal').hidden) closeShare();
      });
      document.getElementById('share-include-bought').addEventListener('change', renderShare);
      document.getElementById('share-shops').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-share-shop]');
        if (!btn) return;
        shareShop = btn.dataset.shareShop;
        renderShare();
      });

      function safeFileName(name) {
        return String(name).replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 60) || 'list';
      }

      function downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }

      document.getElementById('share-native').addEventListener('click', async () => {
        const d = getShareData();
        if (!d || !navigator.share) return;
        try {
          await navigator.share({ title: d.list.title, text: buildShareText() });
        } catch (err) {
          if (err && err.name !== 'AbortError') showToast('ማጋራት አልተቻለም');
        }
      });

      document.getElementById('share-copy').addEventListener('click', async () => {
        const text = buildShareText();
        try {
          await navigator.clipboard.writeText(text);
        } catch (err) {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand('copy'); } catch (e2) {}
          ta.remove();
        }
        showToast('ተቀድቷል');
      });

      document.getElementById('share-txt').addEventListener('click', () => {
        const d = getShareData();
        if (!d) return;
        downloadBlob(new Blob(['\ufeff' + buildShareText()], { type: 'text/plain;charset=utf-8' }), 'cartwise-' + safeFileName(d.list.title) + '.txt');
        showToast('ፋይሉ ወርዷል');
      });

      function fitText(ctx, text, maxW) {
        if (ctx.measureText(text).width <= maxW) return text;
        let t = text;
        while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
        return t + '…';
      }

      async function buildShareImage() {
        const d = getShareData();
        if (!d) return null;
        try {
          await Promise.all([
            document.fonts.load('600 30px "Noto Sans Ethiopic"'),
            document.fonts.load('400 24px "Noto Sans Ethiopic"')
          ]);
        } catch (e) {}
        const FONT = '"Noto Sans Ethiopic", "Instrument Sans", system-ui, sans-serif';
        const W = 720, PAD = 40, HEAD = shareShop !== 'all' ? 190 : 160, CAT_H = 58, ROW_H = 54, FOOT = 70;
        const rows = d.groups.reduce((n, g) => n + CAT_H + g[1].length * ROW_H, 0);
        const H = HEAD + Math.max(rows, 80) + FOOT;
        const scale = 2;
        const canvas = document.createElement('canvas');
        canvas.width = W * scale;
        canvas.height = H * scale;
        const ctx = canvas.getContext('2d');
        ctx.scale(scale, scale);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#0E3566';
        ctx.fillRect(0, 0, W, HEAD);
        ctx.fillStyle = '#ffffff';
        ctx.textBaseline = 'alphabetic';
        ctx.font = '700 36px ' + FONT;
        ctx.fillText(fitText(ctx, d.list.title, W - PAD * 2), PAD, 70);
        ctx.font = '500 24px ' + FONT;
        ctx.globalAlpha = 0.85;
        ctx.fillText(d.dateText, PAD, 112);
        if (shareShop !== 'all') ctx.fillText('🏪 ' + fitText(ctx, shareShop, W - PAD * 2 - 40), PAD, 150);
        ctx.globalAlpha = 1;
        let y = HEAD + 20;
        d.groups.forEach(([cat, its]) => {
          ctx.fillStyle = '#0E3566';
          ctx.font = '700 26px ' + FONT;
          ctx.fillText(fitText(ctx, cat, W - PAD * 2), PAD, y + 34);
          ctx.fillStyle = '#d9dde8';
          ctx.fillRect(PAD, y + 46, W - PAD * 2, 2);
          y += CAT_H;
          its.forEach((it) => {
            ctx.strokeStyle = '#8a90a0';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(PAD + 14, y + 22, 12, 0, Math.PI * 2);
            ctx.stroke();
            const qty = it.qty + ' ' + (it.unit || 'ፍሬ');
            ctx.font = '600 24px ' + FONT;
            const qtyW = ctx.measureText(qty).width;
            ctx.textAlign = 'right';
            ctx.fillStyle = '#0E3566';
            ctx.fillText(qty, W - PAD, y + 31);
            ctx.textAlign = 'left';
            ctx.font = '400 26px ' + FONT;
            ctx.fillStyle = '#1b1f2a';
            const label = (it.urgent ? '⚡ ' : '') + it.name + (it.note ? ' (' + it.note + ')' : '');
            ctx.fillText(fitText(ctx, label, W - PAD * 2 - qtyW - 70), PAD + 44, y + 31);
            y += ROW_H;
          });
        });
        if (d.items.length === 0) {
          ctx.fillStyle = '#6b7080';
          ctx.font = '400 26px ' + FONT;
          ctx.fillText('(ምንም ዕቃ የለም)', PAD, y + 40);
        }
        ctx.fillStyle = '#8a90a0';
        ctx.font = '400 20px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('ከካርትዋይዝ የተላከ', W / 2, H - 28);
        return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      }

      document.getElementById('share-png').addEventListener('click', async () => {
        const d = getShareData();
        if (!d) return;
        const blob = await buildShareImage();
        if (!blob) return;
        downloadBlob(blob, 'cartwise-' + safeFileName(d.list.title) + '.png');
        showToast('ምስሉ ወርዷል');
      });

      renderQuickDates();
      populateSelects();
      applyTheme();
      renderAll();
    })();
