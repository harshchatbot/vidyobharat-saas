import { expect, test, type Page } from '@playwright/test';

/** A short sung-like tone with pauses and hiss, as a 16-bit WAV. */
function recording(seconds: number, hz: number): Buffer {
  const rate = 44_100;
  const frames = seconds * rate;
  const wav = Buffer.alloc(44 + frames * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + frames * 2, 4); wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(frames * 2, 40);
  for (let i = 0; i < frames; i += 1) {
    const t = i / rate;
    const on = t % 2 < 1.4 ? 1 : 0;
    const sample = on * 0.12 * (Math.sin(2 * Math.PI * hz * t) + Math.sin(4 * Math.PI * hz * t) / 2) + (Math.random() - 0.5) * 0.02;
    wav.writeInt16LE(Math.round(sample * 32_767), 44 + i * 2);
  }
  return wav;
}
const file = (name: string, hz = 220) => ({ name, mimeType: 'audio/wav', buffer: recording(6, hz) });

async function download(page: Page, name: RegExp) {
  const [saved] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name }).click()]);
  return saved.suggestedFilename();
}

test.describe('Audio studio', () => {
  test('a visitor can enhance, compare and download without signing in', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const sent: string[] = [];
    page.on('request', (request) => { if (request.method() === 'POST') sent.push(request.url()); });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByTestId('picker').setInputFiles(file('my riyaaz.wav'));
    await expect(page.getByRole('button', { name: 'Download MP3' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/background noise is up to \d+ dB quieter/i)).toBeVisible();
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await expect(page.getByText('0:01 / 0:06')).toBeVisible({ timeout: 5_000 });
    await page.getByRole('button', { name: 'Original', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Original', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Pause' }).click();
    await page.getByText('Strong', { exact: true }).click();
    await expect(page.getByRole('button', { name: 'Download MP3' })).toBeVisible({ timeout: 30_000 });
    expect(await download(page, /download mp3/i)).toBe('my riyaaz-enhanced.mp3');
    expect(await download(page, /download wav/i)).toBe('my riyaaz-enhanced.wav');
    expect(sent.filter((url) => !url.includes('google'))).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('the singing AI cleans a voice on the device', async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 375, height: 760 });
    await page.goto('/vocal-enhancer');
    await page.getByTestId('picker').setInputFiles(file('voice.wav'));
    await page.getByRole('button', { name: 'Clean with AI' }).click();
    await expect(page.getByRole('status').filter({ hasText: /singing AI|cleaning your voice/ })).toBeInViewport();
    await expect(page.getByText('Cleaned with singing AI.')).toBeVisible({ timeout: 80_000 });
    const spill = await page.evaluate(() => {
      const edge = document.querySelector('#enhance')!.getBoundingClientRect().right;
      return [...document.querySelectorAll('#enhance *')].filter((node) => node.getBoundingClientRect().right > edge + 1).length;
    });
    expect(spill).toBe(0);
    expect(await download(page, /download mp3/i)).toBe('voice-enhanced.mp3');
  });

  test('two files become one song with voice controls', async ({ page }) => {
    await page.goto('/mix-vocals-with-music');
    for (const [button, upload] of [['Choose voice file', file('voice.wav')], ['Choose music file', file('track.wav', 330)]] as const) {
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: button }).click()]);
      await chooser.setFiles(upload);
    }
    await expect(page.getByRole('button', { name: 'Download MP3' })).toBeVisible({ timeout: 30_000 });
    const volume = page.getByLabel(/voice volume/i);
    await volume.focus();
    await volume.press('ArrowRight');
    await expect(page.getByText('+1 dB')).toBeVisible();
    expect(await download(page, /download mp3/i)).toBe('voice-enhanced.mp3');
  });

  test('an unreadable file explains what to do', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('picker').setInputFiles({ name: 'notes.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('not audio') });
    await expect(page.locator('p[role="alert"]')).toContainText('Try an MP3, M4A or WAV');
  });

  test('pages fit a small phone and carry search data', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 760 });
    for (const path of ['/', '/vocal-enhancer', '/instrument-enhancer', '/mix-vocals-with-music']) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://www.rangmanchai.com${path === '/' ? '' : path}`);
      expect(await page.locator('script[type="application/ld+json"]').textContent()).toContain('FAQPage');
    }
  });

  test('every picture on the home page loads', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const broken = await page.evaluate(() => [...document.images].filter((image) => image.offsetParent && !image.naturalWidth).map((image) => image.src));
    expect(broken).toEqual([]);
  });

  test('old addresses lead home', async ({ page }) => {
    for (const path of ['/ai-reel-maker', '/features/auto-edit', '/music-studio', '/editor', '/login']) {
      await page.goto(path);
      expect(new URL(page.url()).pathname).toBe('/');
    }
  });
});
