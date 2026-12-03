import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

export const ROOT_URL = new URL('../../', import.meta.url);
export const PKG = JSON.parse(readFileSync(new URL('package.json', ROOT_URL), 'utf8'));
export const SOURCE = readFileSync(new URL('lib/client.js', ROOT_URL), 'utf8').replace(/\r\n/g, '\n');
const EXPOSE = 'module.exports.__themeProbe = { CalendarPanel, Launcher, ConnectionForm, CoachmarkTour, computeTourLayout, DSH_STYLES, DSH_FONTS, DSH_DEFAULT_FONT, writeDshStyle, readDshStyle, writeDshFont, readDshFont, calendarAppearance, CSS };';
if (!SOURCE.includes('return module.exports;')) {
  throw new Error('client.js export contract changed');
}
const PATCHED = SOURCE.replace('return module.exports;', EXPOSE + '\nreturn module.exports;');

export async function mountEnv({ withHostModal = false, darkHost = false, events = [], scheduleTour, readOnly = false, calendars } = {}) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    pretendToBeVisual: true,
    url: 'http://localhost/',
  });
  const win = dom.window;
  if (darkHost) win.document.body.setAttribute('data-ds-dark-theme', '');

  win.fetch = async (_url, init) => {
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    if (body.action === 'connection') {
      return { ok: true, status: 200, json: async () => ({ ok: true, value: { configured: true, provider: 'custom', caldavUrl: 'https://example.test/dav', username: 'u', ...(readOnly ? { readOnly: true } : {}), ...(calendars ? { calendars } : {}) } }) };
    }
    return { ok: true, status: 200, json: async () => ({ ok: true, value: { count: events.length, start: '', end: '', events } }) };
  };
  globalThis.fetch = win.fetch;
  win.AbortSignal.timeout = () => undefined;
  globalThis.window = win;
  globalThis.document = win.document;
  try {
    Object.defineProperty(globalThis, 'navigator', { value: win.navigator, configurable: true });
  } catch {}
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;

  const react = await import('react');
  const reactDomClient = await import('react-dom/client');
  const reactDom = await import('react-dom');

  function PortalModal(props) {
    if (!props.open) return null;
    return reactDom.createPortal(
      react.createElement('div', { className: 'host-portal-modal', role: 'dialog', 'aria-label': props.title }, props.children),
      win.document.body,
    );
  }

  let captured = null;
  win.__ModuleLoader__ = {
    load(entry) {
      captured = entry.factory(name => {
        if (name === 'react') return react;
        if (name === 'react-dom/client') return reactDomClient;
        if (name === '@deepseek-ai/dsh-client-ui-primitives' && withHostModal) {
          return { Modal: PortalModal };
        }
        throw new Error('Module not mounted in standalone test: ' + name);
      });
    },
  };

  const schedule = (callback, delay, ...args) => delay === 280 && scheduleTour
    ? scheduleTour(callback)
    : setTimeout(callback, delay, ...args);
  new Function('window', 'document', 'navigator', 'setTimeout', PATCHED)(win, win.document, win.navigator, schedule);

  async function render(element) {
    const container = win.document.createElement('div');
    win.document.body.appendChild(container);
    const root = reactDomClient.createRoot(container);
    await react.act(async () => {
      root.render(element);
    });
    return {
      container,
      unmount: async () => {
        await react.act(async () => root.unmount());
        win.close();
      },
    };
  }

  return { win, react, probe: captured.__themeProbe, render };
}
