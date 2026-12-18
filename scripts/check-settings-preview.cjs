const assert = require('node:assert/strict')
const { mkdirSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { chromium } = require(
  require.resolve('playwright', {
    paths: [process.env.LEXA_BROWSER_MODULES || process.cwd()]
  })
)
const { fixture } = require('./check-auth-preview.cjs')

const base = process.env.LEXA_SETTINGS_PREVIEW_URL || 'http://localhost:8195'
const output =
  process.env.LEXA_WAVE3_SCREENSHOTS || join(tmpdir(), 'lexa-wave3-settings')
const errors = []

// Espera tema, fuentes y ausencia de desbordamiento horizontal antes de capturar.
async function capturePreview(page, width, theme, name, fullPage = false) {
  await page.waitForFunction(
    (dark) => document.documentElement.classList.contains('dark') === dark,
    theme === 'dark'
  )
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const sizes = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth
  }))
  assert.equal(sizes.innerWidth, width)
  assert.ok(
    sizes.scrollWidth <= sizes.innerWidth,
    `${name} desborda horizontalmente (${sizes.scrollWidth} > ${sizes.innerWidth})`
  )
  mkdirSync(output, { recursive: true })
  const path = join(output, `${name}.png`)
  await page.screenshot({ path, animations: 'disabled', fullPage })
  console.log(path)
  return path
}

// Configura respuestas HTTP simuladas para Ajustes, Cambiar contraseña, Bloqueados y ConsentModal.
async function settingsFixture(browser, options = {}) {
  const {
    width = 1440,
    height = 900,
    theme = 'light',
    needsConsent = false
  } = options
  const f = await fixture(browser, { signedIn: true, completed: true })
  await f.page.setViewportSize({ width, height })
  await f.page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
  f.page.setDefaultTimeout(30000)
  f.page.on('pageerror', (e) => errors.push(e.message))

  Object.assign(f.state.profile, {
    username: 'lucia_lee',
    display_name: 'Lucía Serrano',
    avatar_url: null,
    bio: 'Lectora de novela contemporánea, ensayo literario y cuadernos de viaje.',
    favorite_genres: ['realismo', 'clasico'],
    books_read_count: 18,
    reviews_count: 7,
    followers_count: 26,
    following_count: 41,
    is_private: false,
    reading_goal: 24,
    reading_goal_year: new Date().getFullYear(),
    created_at: '2025-02-01T12:00:00Z'
  })

  const state = {
    blocked: [
      {
        block_id: 'block-1',
        created_at: '2026-10-12T14:20:00Z',
        blocked_id: 'a67be1e7-28f1-47c6-9167-cb8077177b01',
        username: 'martin_ruiz',
        display_name: 'Martín Ruiz',
        avatar_url: null
      },
      {
        block_id: 'block-2',
        created_at: '2026-10-18T09:45:00Z',
        blocked_id: 'a67be1e7-28f1-47c6-9167-cb8077177b02',
        username: 'clara_solis',
        display_name: 'Clara Solís',
        avatar_url: null
      }
    ],
    prefs: {
      user_id: f.session.user.id,
      push_new_follower: true,
      push_activity_like: true,
      push_review_like: true,
      push_comment: true,
      push_recommendation: true,
      push_dm: true,
      push_club: true,
      email_weekly_digest: false,
      consent_given_at: needsConsent ? null : '2026-01-01T00:00:00Z',
      push_token: null,
      updated_at: '2026-10-20T00:00:00Z'
    }
  }

  await f.context.route('**/rest/v1/**', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const path = url.pathname
    const name = path.split('/').pop()
    const method = req.method()
    const isSingle = req.headers().accept?.includes('object+json')

    if (name === 'users') {
      if (method === 'PATCH') {
        Object.assign(f.state.profile, req.postDataJSON())
      }
      return route.fulfill({
        json: isSingle ? f.state.profile : [f.state.profile]
      })
    }

    if (name === 'user_books' && method === 'HEAD') {
      return route.fulfill({
        status: 200,
        headers: {
          'content-range': '0-0/14',
          'access-control-expose-headers': 'content-range'
        }
      })
    }

    if (name === 'list_my_blocked_users') {
      return route.fulfill({ json: state.blocked })
    }

    if (name === 'user_blocks') {
      if (method === 'DELETE') {
        const blockedId = url.searchParams.get('blocked_id')?.replace('eq.', '')
        state.blocked = state.blocked.filter((b) => b.blocked_id !== blockedId)
      }
      return route.fulfill({ status: 204, body: '' })
    }

    if (name === 'account_deletion_requests') {
      return route.fulfill({ json: isSingle ? null : [] })
    }

    if (name === 'notification_preferences') {
      if (method === 'POST' || method === 'PATCH') {
        const payload = req.postDataJSON()
        Object.assign(state.prefs, payload)
      }
      return route.fulfill({ json: isSingle ? state.prefs : [state.prefs] })
    }

    return route.fallback()
  })

  return { ...f, settings: state }
}

// Captura las 8 vistas requeridas y comprueba idioma ES→EN y ConfirmDialog en Bloqueados.
async function main() {
  mkdirSync(output, { recursive: true })
  const browser = await chromium.launch({
    channel: process.env.LEXA_BROWSER_CHANNEL || 'msedge',
    headless: true
  })

  try {
    // 1. Ajustes en 375 y 1440 (claro y oscuro) + cambio en vivo ES -> EN
    for (const [width, height, theme] of [
      [375, 812, 'light'],
      [375, 812, 'dark'],
      [1440, 900, 'light'],
      [1440, 900, 'dark']
    ]) {
      const { context, page } = await settingsFixture(browser, {
        width,
        height,
        theme
      })
      try {
        await page.goto(base + '/settings', { timeout: 120000 })
        await page.getByText('Lucía Serrano', { exact: true }).waitFor()
        await page.getByText('lexa · v1.0.1', { exact: true }).waitFor()
        await capturePreview(page, width, theme, `settings-${width}-${theme}`)

        if (width === 1440 && theme === 'light') {
          await page
            .getByRole('button', { name: 'Idioma English', exact: true })
            .click()
          await page.getByText('Settings', { exact: true }).waitFor()
          await page.getByText('Appearance', { exact: true }).waitFor()
          await page.getByText('Sign out', { exact: true }).waitFor()
          assert.equal(
            await page.evaluate(() => localStorage.getItem('app.language')),
            'en'
          )
          await page.reload()
          await page.getByText('Settings', { exact: true }).waitFor()
          await page
            .getByRole('button', { name: 'Español language', exact: true })
            .click()
          await page.getByText('Ajustes', { exact: true }).waitFor()
          console.log('Cambio de idioma ES -> EN persistido y reversible: OK')
        }
      } finally {
        await context.close()
      }
    }

    // 2. Cambiar contraseña en 375 y 1440 claro
    for (const [width, height] of [
      [375, 812],
      [1440, 900]
    ]) {
      const { context, page } = await settingsFixture(browser, {
        width,
        height,
        theme: 'light'
      })
      try {
        await page.goto(base + '/change-password', { timeout: 120000 })
        await page.getByLabel('Contraseña actual', { exact: true }).waitFor()
        await page.getByLabel('Nueva contraseña', { exact: true }).waitFor()
        await page
          .getByLabel('Confirmar nueva contraseña', { exact: true })
          .waitFor()
        await capturePreview(
          page,
          width,
          'light',
          `change-password-${width}-light`
        )
      } finally {
        await context.close()
      }
    }

    // 3. Usuarios bloqueados en 1440 claro + ConfirmDialog multiplataforma
    {
      const { context, page } = await settingsFixture(browser, {
        width: 1440,
        height: 900,
        theme: 'light'
      })
      try {
        await page.goto(base + '/blocked-users', { timeout: 120000 })
        await page.getByText('Martín Ruiz', { exact: true }).waitFor()
        await page.getByText('Clara Solís', { exact: true }).waitFor()
        await capturePreview(page, 1440, 'light', 'blocked-users-1440-light')

        await page
          .getByRole('button', { name: 'Desbloquear', exact: true })
          .first()
          .click()
        await page.getByText('Desbloquear usuario', { exact: true }).waitFor()
        await page
          .getByRole('button', { name: 'Desbloquear', exact: true })
          .last()
          .click()
        await page
          .getByText('Martín Ruiz', { exact: true })
          .waitFor({ state: 'detached' })
        console.log('Desbloqueo con ConfirmDialog en web: OK')
      } finally {
        await context.close()
      }
    }

    // 4. ConsentModal centrado en 1440 claro
    {
      const { context, page } = await settingsFixture(browser, {
        width: 1440,
        height: 900,
        theme: 'light',
        needsConsent: true
      })
      try {
        await page.goto(base + '/settings', { timeout: 120000 })
        await page
          .getByText('Personaliza tu experiencia', { exact: true })
          .waitFor()
        const box = await page
          .getByText('Personaliza tu experiencia', { exact: true })
          .boundingBox()
        assert.ok(
          box && box.x > 300,
          'ConsentModal debe estar centrado en 1440'
        )
        await capturePreview(page, 1440, 'light', 'consent-modal-1440-light')
      } finally {
        await context.close()
      }
    }

    assert.deepEqual(errors, [], `Errores de página: ${errors.join('; ')}`)
    console.log(
      'Oleada 3B verificada: 8 capturas, 0 pageerror, 0 desbordamientos, ES->EN y ConfirmDialog OK.'
    )
  } finally {
    await browser.close()
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
