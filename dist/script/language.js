// Load only a packaged translation before the game initializes its labels.
var lang = (() => {
  const query = new URLSearchParams(location.search).get('lang');
  const valid = key => Object.prototype.hasOwnProperty.call(langs, key);
  let saved;
  try { saved = localStorage.lang; } catch {}
  const preferred = (navigator.language || 'en').replace('-', '_').toLowerCase();
  const base = preferred.split('_')[0];
  const locale = base === 'zh' ? (/tw|hk|hant/.test(preferred) ? 'zh_tw' : 'zh_cn')
      : base === 'lt' ? 'lt_LT' : base;
  const chosen = [query, saved, preferred, locale, 'en'].find(valid);
  if (valid(query)) try { localStorage.lang = chosen; } catch {}
  document.documentElement.lang = chosen.replace('_','-');
  if (chosen !== 'en') {
    document.write('<script src="lang/' + chosen + '/strings.js"><\/script>');
    if (chosen !== 'lv') document.write('<link rel="stylesheet" href="lang/' + chosen + '/main.css">');
  }
  return chosen;
})();
