import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright-core';
import { mountEnv } from '../helpers/calendar-workbench.mjs';

// Use the shipped React markup and stylesheet; JSDOM alone cannot measure layout.
async function agendaMarkup() {
  const label = 'CalendarWithoutSpaces'.repeat(8);
  const now = new Date();
  const events = [{ uid: 'long', summary: label, location: label,
    start: now.toISOString(), end: new Date(+now + 3600000).toISOString() }];
  const { react, probe, render } = await mountEnv({ events, calendars: [{ id: 'long', name: label }] });
  const { container, unmount } = await render(react.createElement(probe.CalendarPanel, { workbench: true }));
  try {
    const tab = [...container.querySelectorAll('[role=tab]')].find(el => /^(议程|Agenda)$/i.test(el.textContent));
    await react.act(async () => tab.click());
    assert.equal(container.querySelector('.dshc-name')?.textContent, label);
    const appearance = container.querySelector('[data-appearance-trigger]');
    assert.equal(appearance.getAttribute('aria-expanded'), 'false');
    await react.act(async () => appearance.click());
    assert.equal(appearance.getAttribute('aria-expanded'), 'true');
    return `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0} ${probe.CSS}</style>${container.innerHTML}`;
  } finally { await unmount(); }
}

test('shipped agenda keeps long text and touch targets inside the phone workbench', async t => {
  // Chrome stable is provided by GitHub's Ubuntu image. Use the same channel locally.
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const html = await agendaMarkup();
    for (const [width, touch, lateTheme = false] of [[320, true], [390, true], [1280, false], [390, true, true]]) {
      await t.test(`${width}px / ${touch ? 'touch' : 'mouse'}${lateTheme ? ' / another plugin loads its theme last' : ''}`, async () => {
        const context = await browser.newContext({ viewport: { width, height: 840 }, isMobile: touch, hasTouch: touch, reducedMotion: 'reduce' });
        try {
          const page = await context.newPage();
          await page.setContent(html);
          if (lateTheme) {
            // Suite workbenches each load a copy of the shared desktop theme.
            await page.addStyleTag({ content: '.dsh-style-trigger.dsh-style-trigger, .dsh-font-trigger.dsh-font-trigger { min-height: 28px; height: 28px; }' });
          }
          const result = await page.locator('.dshc-root').evaluate(root => {
            const one = selector => root.querySelector(selector);
            const box = el => el.getBoundingClientRect();
            const visible = el => box(el).height > 0 && box(el).width > 0;
            const area = one('.dshc-agenda');
            const swatches = [...root.querySelectorAll('.dsh-calendar_paletteSwatch')];
            const controls = [...root.querySelectorAll('button, [role=tab], .dshc-check')].filter(visible);
            const name = one('.dshc-name'), range = document.createRange();
            range.selectNodeContents(name);
            return {
              coarse: matchMedia('(pointer: coarse)').matches,
              overflow: area.scrollWidth - area.clientWidth,
              sourceOverflow: one('.dsh-calendar_calendarSource').scrollWidth - one('.dsh-calendar_calendarSource').clientWidth,
              mini: visible(one('.dsh-calendar_miniCalendar')),
              columns: getComputedStyle(one('.dsh-calendar_railScroll')).gridTemplateColumns,
              lines: new Set([...range.getClientRects()].map(rect => rect.top)).size,
              short: controls.filter(el => box(el).height < 39.99).map(el => [el.title || el.textContent || el.className, box(el).height]),
              swatches: swatches.map(el => [box(el).width, box(el).height, getComputedStyle(el, '::before').width]),
              styleAndFocus: ['.dsh-style-trigger', '.dsh-font-trigger', '.dsh-calendar_focusDatePill', '.dsh-calendar_focusQuickNew'].map(s => box(one(s)).height),
            };
          });
          assert.equal(result.coarse, touch);
          assert.equal(result.overflow, 0);
          assert.equal(result.mini, !touch);
          assert.equal(result.swatches.length, 4);
          for (const [w, h, dot] of result.swatches) {
            assert.equal(dot, '10px');
            assert.equal(w >= 40 && h >= 40, touch);
          }
          if (touch) {
            assert.deepEqual(result.short, []);
            assert(result.styleAndFocus.every(height => height >= 40));
            assert.match(result.columns, /^[\d.]+px$/);
            assert.equal(result.sourceOverflow, 0);
            assert(result.lines > 1);
          } else {
            assert(result.styleAndFocus.every(height => height < 40));
            assert.equal(result.lines, 1);
          }
        } finally { await context.close(); }
      });
    }
  } finally { await browser.close(); }
});
