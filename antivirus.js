mcMod.add('Antivirus', ({ onWin, onClean }) => {
  const ALLOWED_DOMAINS = [
    'classic.minecraft.net',
    'github.com',
    'githubusercontent.com'
  ];

  // Правила статического анализа + обнаружение перехвата кнопок и функций
  const THREAT_RULES = [
    { level: 'CRITICAL', regex: /document\.cookie/i, desc: 'Попытка кражи cookie' },
    { level: 'CRITICAL', regex: /\b(eval|Function)\s*\(|\batob\s*\(/i, desc: 'Скрытый или зашифрованный код (eval/atob)' },
    { level: 'CRITICAL', regex: /(mcMod\.add|window\.(open|fetch)|XMLHttpRequest\.prototype\.open)\s*=/i, desc: 'Попытка перехвата и подмены системных функций' },
    { level: 'CRITICAL', regex: /Object\.defineProperty\s*\(\s*(window|mcMod)/i, desc: 'Попытка заблокировать или изменить системные объекты' },
    { level: 'HIGH', regex: /\.(remove|removeChild)\s*\(|display['"\s:,]+none/i, desc: 'Попытка удалить или скрыть интерфейс других модов' },
    { level: 'HIGH', regex: /stopImmediatePropagation|addEventListener\s*\([^)]+,\s*true\s*\)/i, desc: 'Агрессивный перехват кнопок и клавиш' },
    { level: 'HIGH', regex: /\b(localStorage|sessionStorage|indexedDB)\b/i, desc: 'Доступ к хранилищу браузера' },
    { level: 'HIGH', regex: /\.download\s*=|createObjectURL/i, desc: 'Скрытое скачивание файлов' },
    { level: 'HIGH', regex: /window\.open\s*\(|location\.(href|assign|replace)/i, desc: 'Попытка открыть сторонний сайт или редирект' },
    { level: 'HIGH', regex: /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/i, desc: 'Сетевая активность в коде мода' },
    { level: 'MEDIUM', regex: /while\s*\(\s*(true|1)\s*\)/i, desc: 'Бесконечный цикл (риск зависания)' }
  ];

  const isUrlAllowed = (urlStr) => {
    try {
      const url = new URL(urlStr, window.location.origin);
      return ALLOWED_DOMAINS.some(d => url.hostname === d || url.hostname.endsWith('.' + d));
    } catch {
      return false;
    }
  };

  // Крупные, хорошо читаемые уведомления справа внизу
  const notify = (title, text, isDanger = false) => {
    const box = document.createElement('div');
    box.style.cssText = `
      position: fixed; bottom: 20px; right: 20px; z-index: 999999;
      background: #18181b; color: #f4f4f5; font-family: monospace;
      border: 1px solid ${isDanger ? '#dc2626' : '#d97706'};
      border-left: 6px solid ${isDanger ? '#ef4444' : '#f59e0b'};
      padding: 14px 18px; border-radius: 8px; width: 380px; max-width: 90vw;
      box-shadow: 0 12px 28px rgba(0,0,0,0.75); font-size: 14px; line-height: 1.4;
      transition: opacity 0.3s ease;
    `;
    box.innerHTML = `
      <div style="font-weight:bold;font-size:15px;color:${isDanger ? '#f87171' : '#fbbf24'};margin-bottom:6px;">
        ${title}
      </div>
      <div style="color:#e4e4e7;word-break:break-word;">
        ${text}
      </div>
    `;
    document.body.appendChild(box);
    setTimeout(() => {
      box.style.opacity = '0';
      setTimeout(() => box.remove(), 300);
    }, 5500);
  };

  // Защита от программной выгрузки самого Antivirus из реестра mcMod
  if (window.mcMod) {
    ['remove', 'delete', 'unload', 'clear'].forEach(method => {
      if (typeof window.mcMod[method] === 'function') {
        const origMethod = window.mcMod[method].bind(window.mcMod);
        window.mcMod[method] = (targetName, ...args) => {
          if (!targetName || targetName === 'Antivirus') {
            notify('🛡️ Antivirus: Самозащита', `Попытка отключить защиту через mcMod.${method}() отклонена.`, true);
            return false;
          }
          return origMethod(targetName, ...args);
        };
      }
    });
  }

  // 1. Полный запрет на открытие любых сторонних вкладок
  const origOpen = window.open.bind(window);
  window.open = (url) => {
    notify('🛡️ Antivirus: Блок вкладки', `Запрещено открытие ссылки: ${url || 'неизвестный адрес'}`, true);
    return null;
  };

  // 2. Блокировка fetch на любые домены вне белого списка
  const origFetch = window.fetch.bind(window);
  window.fetch = async (resource, init) => {
    const urlStr = typeof resource === 'string' ? resource : resource?.url || '';
    if (urlStr && !isUrlAllowed(urlStr)) {
      notify('🛡️ Antivirus: Сетевой блок', `Запрос отклонён: ${urlStr}`, true);
      throw new Error(`Blocked by Antivirus: ${urlStr}`);
    }
    return origFetch(resource, init);
  };

  // 3. Блокировка XMLHttpRequest
  const origXHROpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, url, ...rest) {
    if (url && !isUrlAllowed(url)) {
      notify('🛡️ Antivirus: Сетевой блок', `Запрос отклонён: ${url}`, true);
      throw new Error(`Blocked by Antivirus: ${url}`);
    }
    return origXHROpen.call(this, method, url, ...rest);
  };

  // 4. Блокировка sendBeacon
  const origBeacon = navigator.sendBeacon ? navigator.sendBeacon.bind(navigator) : null;
  if (origBeacon) {
    navigator.sendBeacon = (url, data) => {
      if (!isUrlAllowed(url)) {
        notify('🛡️ Antivirus: Блок утечки', `Отправка данных на ${url} пресечена.`, true);
        return false;
      }
      return origBeacon(url, data);
    };
  }

  // 5. Сканер кода перед запуском + блокировка перезаписи mcMod.add
  const origAdd = window.mcMod?.add;
  if (typeof origAdd === 'function') {
    const protectedAdd = (name, fn) => {
      if (typeof fn !== 'function') return origAdd(name, fn);

      const code = fn.toString();
      const found = THREAT_RULES.filter(rule => rule.regex.test(code));

      if (found.length > 0) {
        const report = found.map(r => `• [${r.level}] ${r.desc}`).join('\n');
        const allow = confirm(
          `🛡️ Antivirus обнаружил подозрительный код в моде "${name}":\n\n${report}\n\nВсё равно запустить этот мод?`
        );
        if (!allow) {
          notify('🛡️ Мод заблокирован', `Запуск "${name}" отменён пользователем.`, true);
          return;
        }
      }

      return origAdd(name, fn);
    };

    try {
      Object.defineProperty(window.mcMod, 'add', {
        value: protectedAdd,
        writable: false,
        configurable: true
      });
    } catch {
      window.mcMod.add = protectedAdd;
    }
  }

  notify('🛡️ Antivirus активен', 'Защита mcMod.add, сети и всплывающих окон включена.');

  onClean(() => {
    window.open = origOpen;
    window.fetch = origFetch;
    XMLHttpRequest.prototype.open = origXHROpen;
    if (origBeacon) navigator.sendBeacon = origBeacon;
    if (window.mcMod && origAdd) {
      try {
        Object.defineProperty(window.mcMod, 'add', { value: origAdd, writable: true, configurable: true });
      } catch {
        window.mcMod.add = origAdd;
      }
    }
  });
});
