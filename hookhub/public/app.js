// Optional enhancements. Without this file the filters are a plain GET form.

// --- Theme toggle ---
const themeToggle = document.querySelector('[data-theme-toggle]');
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => {
  const chosen = document.documentElement.dataset.theme;
  return chosen ? chosen === 'dark' : systemDark.matches;
};
const showTheme = () => themeToggle.setAttribute('aria-pressed', String(isDark()));

themeToggle.addEventListener('click', () => {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem('theme', next);
  } catch {
    // The choice just won't be remembered.
  }
  showTheme();
});
systemDark.addEventListener('change', showTheme);
showTheme();

// --- Live filtering ---
const form = document.querySelector('[data-filters]');
if (form) {
  const events = form.querySelector('[data-events]');
  let timer;
  let request;

  const currentUrl = () => {
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(form)) {
      const text = value.trim();
      if (text && !(key === 'sort' && text === 'stars')) params.append(key, text);
    }
    const query = params.toString();
    return query ? `/?${query}` : '/';
  };

  const update = async () => {
    clearTimeout(timer);
    request?.abort();
    const controller = new AbortController();
    request = controller;
    const url = currentUrl();
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const page = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (controller.signal.aborted) return;
      document.querySelector('[data-results]').replaceWith(page.querySelector('[data-results]'));
      document.querySelector('[data-count]').textContent = page.querySelector('[data-count]').textContent;
      document.querySelector('[data-clear]').hidden = page.querySelector('[data-clear]').hidden;
      history.replaceState(null, '', url);
    } catch (error) {
      if (error.name !== 'AbortError') location.assign(url);
    }
  };

  form.addEventListener('input', (event) => {
    if (event.target.name === 'event') {
      const count = form.querySelectorAll('[name="event"]:checked').length;
      form.querySelector('[data-events-value]').textContent = count ? `${count} selected` : 'Any event';
    }
    clearTimeout(timer);
    timer = setTimeout(update, event.target.name === 'q' ? 200 : 0);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    update();
  });

  document.addEventListener('click', (event) => {
    if (!events.contains(event.target)) events.open = false;
  });
  events.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !events.contains(event.relatedTarget)) events.open = false;
  });
  events.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && events.open) {
      events.open = false;
      events.querySelector('summary').focus();
    }
  });
}
