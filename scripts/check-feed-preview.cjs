const assert = require('node:assert/strict')
const { mkdirSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { chromium } = require(
  require.resolve('playwright', {
    paths: [process.env.LEXA_BROWSER_MODULES || process.cwd()]
  })
)

const base = process.env.LEXA_FEED_PREVIEW_URL || 'http://localhost:8191'
process.env.LEXA_AUTH_PREVIEW_URL = base
const { fixture } = require('./check-auth-preview.cjs')
const output =
  process.env.LEXA_FEED_SCREENSHOTS || join(tmpdir(), 'lexa-wave2-feed')
const errors = []
const parentId = '40000000-0000-4000-8000-000000000001'
const firstTitle = 'El jardín de los mapas'
const firstComment =
  'También me gustó cómo cambia el ritmo cuando aparecen los mapas. Volví a leer ese capítulo antes de seguir.'
const spoiler =
  'El mapa del último capítulo vuelve al lugar donde comenzó la historia.'
const draft = 'Voy a buscar otra novela de esta autora.'

// Simula actividad, lectores y comentarios sobre la sesión de prueba compartida.
async function feedFixture(browser, theme, width, empty) {
  const f = await fixture(browser, { signedIn: true, completed: true })
  const { context, page, session } = f
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(20000)
  page.setDefaultNavigationTimeout(180000)
  await page.setViewportSize({ width, height: width <= 375 ? 812 : 900 })
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })

  const readers = [
    [
      'Inés Molina',
      'ines_lee',
      'Leo narrativa y colecciono mapas de lugares que no existen.'
    ],
    [
      'Mateo Ríos',
      'mateo_rios',
      'Siempre llevo un libro para el viaje de vuelta.'
    ],
    ['Nora Reyes', 'nora_reyes', 'Un poco de poesía y otro poco de ensayo.']
  ].map(([name, username, bio], index) => ({
    id: '20000000-0000-4000-8000-00000000000' + (index + 1),
    display_name: name,
    username,
    bio,
    avatar_url: null,
    followers_count: 28 - index,
    books_read_count: 7 + index,
    is_private: false
  }))
  const createdAt = new Date(Date.now() - 3 * 3600000).toISOString()
  const feed = readers.map((user, index) => ({
    id: '40000000-0000-4000-8000-00000000000' + (index + 1),
    user,
    book: {
      id: '10000000-0000-4000-8000-00000000000' + (index + 1),
      title: [firstTitle, 'Cuadernos del norte', 'Atlas de la lluvia'][index],
      authors: [['Clara Vidal'], ['Rafael Sanz'], ['Lucía Ferrer']][index],
      cover_url: null
    },
    activity_type: ['wrote_review', 'started_book', 'finished_book'][index],
    likes_count: [12, 3, 8][index],
    review_id: index === 0 ? '50000000-0000-4000-8000-000000000001' : null,
    review:
      index === 0
        ? {
            body: 'Hay libros que se quedan en los lugares por los que pasaste al leerlos. Este me hizo mirar las calles de siempre con otros ojos.',
            contains_spoilers: false,
            deleted_at: null,
            is_published: true
          }
        : null,
    created_at: createdAt
  }))
  const comments = [
    [readers[1], firstComment, false],
    [readers[2], spoiler, true],
    [
      readers[0],
      'El último capítulo merece una segunda lectura. Me alegra que lo hayas disfrutado.',
      false
    ]
  ].map(([user, body, contains_spoilers], index) => ({
    id: '60000000-0000-4000-8000-00000000000' + (index + 1),
    user_id: user.id,
    target_id: parentId,
    target_type: 'activity',
    parent_id: null,
    body,
    contains_spoilers,
    created_at: createdAt,
    user
  }))
  let liked = false
  let failSend = true
  await context.route('https://*.supabase.co/rest/v1/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const endpoint = url.pathname.split('/').at(-1)
    const method = request.method()
    if (method === 'HEAD')
      return route.fulfill({ headers: { 'content-range': '*/0' } })
    if (endpoint === 'activity_feed') {
      return route.fulfill({
        json: url.searchParams.has('id') ? feed[0] : empty ? [] : feed
      })
    }
    if (endpoint === 'activity_likes') {
      if (method === 'POST' || method === 'DELETE') {
        liked = method === 'POST'
        return route.fulfill({ status: 204 })
      }
      return route.fulfill({ json: liked ? [{ activity_id: parentId }] : [] })
    }
    if (endpoint === 'comments') {
      if (method !== 'POST') return route.fulfill({ json: comments })
      const input = request.postDataJSON()
      assert.equal(input.body, draft)
      assert.equal(input.contains_spoilers, true)
      if (failSend) {
        failSend = false
        return route.fulfill({
          status: 500,
          json: { message: 'Simulación de envío fallido' }
        })
      }
      const comment = {
        ...comments[0],
        ...input,
        id: '60000000-0000-4000-8000-000000000004',
        user: {
          id: session.user.id,
          username: 'user_preview',
          display_name: 'Lectura'
        }
      }
      comments.push(comment)
      return route.fulfill({ status: 201, json: comment })
    }
    if (
      endpoint === 'users' &&
      url.searchParams.has('deleted_at') &&
      !url.searchParams.has('id')
    ) {
      return route.fulfill({ json: readers })
    }
    return route.fallback()
  })
  return f
}

// Captura el estado listo y verifica el tema y el ancho real del documento.
async function capture(page, file, theme) {
  await page.waitForFunction(
    (dark) => document.documentElement.classList.contains('dark') === dark,
    theme === 'dark'
  )
  await page.evaluate(() => document.fonts.ready)
  const { scrollWidth, viewport } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    viewport: innerWidth
  }))
  assert.ok(scrollWidth <= viewport, `${file}: ${scrollWidth} > ${viewport}`)
  await page.screenshot({ path: join(output, file), animations: 'disabled' })
  console.log(`${file} · scrollWidth ${scrollWidth} <= innerWidth ${viewport}`)
}

// Comprueba que los spoilers requieren acción y que un reintento conserva texto y marca.
async function verifyCommentComposer(page) {
  assert.equal(await page.getByText(spoiler, { exact: true }).count(), 0)
  await page
    .getByRole('button', { name: 'Mostrar spoiler', exact: true })
    .click()
  await page.getByText(spoiler, { exact: true }).waitFor()
  const input = page.getByRole('textbox', { name: 'Escribe un comentario' })
  const toggle = page.getByRole('switch')
  const send = page.getByRole('button', { name: 'Enviar comentario' })
  assert.equal(await send.isEnabled(), false)
  await toggle.click()
  await input.fill(draft)
  await send.click()
  await page
    .getByText(
      'No se pudo enviar. Conservamos tu comentario; vuelve a intentarlo.'
    )
    .waitFor()
  assert.equal(await input.inputValue(), draft)
  assert.equal(await toggle.getAttribute('aria-checked'), 'true')
  await send.click()
  await page.waitForFunction(
    () =>
      document.querySelector('input[aria-label="Escribe un comentario"]')
        ?.value === ''
  )
  assert.equal(await toggle.getAttribute('aria-checked'), 'false')
}

// Recorre los anchos pedidos con sesiones aisladas y cierra el navegador aun si falla una prueba.
async function main() {
  mkdirSync(output, { recursive: true })
  const browser = await chromium.launch({
    channel: process.env.LEXA_BROWSER_CHANNEL || 'msedge',
    headless: true
  })
  try {
    for (const [width, theme, empty] of [
      [375, 'light'],
      [375, 'dark'],
      [768, 'light'],
      [1024, 'light'],
      [1440, 'light'],
      [1440, 'dark'],
      [375, 'light', true]
    ]) {
      const { context, page } = await feedFixture(browser, theme, width, empty)
      try {
        await page.goto(base + '/feed')
        await page
          .getByRole('heading', { name: 'Actividad de lectura' })
          .waitFor()
        await page
          .getByText(empty ? 'Lectores para seguir' : firstTitle, {
            exact: true
          })
          .first()
          .waitFor()
        await capture(
          page,
          `feed${empty ? '-empty' : ''}-${width}-${theme}.png`,
          theme
        )
        if (empty) {
          await page
            .getByRole('button', { name: 'Buscar personas', exact: true })
            .click()
          await page.waitForURL('**/search')
        } else if (width === 375 && theme === 'light') {
          await page
            .getByRole('button', { name: 'Me gusta, 12', exact: true })
            .click()
          await page
            .getByRole('button', { name: 'Quitar me gusta, 13', exact: true })
            .waitFor()
          await page
            .getByRole('button', { name: 'Comentar', exact: true })
            .first()
            .click()
          await page.waitForURL(`**/comments/${parentId}?type=activity`)
        }
      } finally {
        await context.close()
      }
    }
    for (const [width, theme] of [
      [375, 'light'],
      [1440, 'light'],
      [1440, 'dark']
    ]) {
      const { context, page } = await feedFixture(browser, theme, width)
      try {
        await page.goto(`${base}/comments/${parentId}?type=activity`)
        await page.getByText(firstComment, { exact: true }).waitFor()
        await page.getByText(firstTitle, { exact: true }).waitFor()
        await capture(page, `comments-${width}-${theme}.png`, theme)
        if (width === 375) await verifyCommentComposer(page)
      } finally {
        await context.close()
      }
    }
    assert.deepEqual(errors, [])
    console.log('10 capturas, 0 pageerror y 0 desbordamientos horizontales.')
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
