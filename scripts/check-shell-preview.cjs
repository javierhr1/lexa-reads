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
const { themes } = require('../src/theme/tokens.json')

const base = process.env.LEXA_SHELL_PREVIEW_URL || 'http://localhost:8082'
const output =
  process.env.LEXA_SHELL_SCREENSHOTS || join(tmpdir(), 'lexa-wave1-after')
const titles = [
  'La memoria del agua',
  'El jardín de los mapas',
  'Cuadernos del norte',
  'Atlas de la lluvia'
]
const authors = ['Clara Vidal', 'Rafael Sanz', 'Lucía Ferrer', 'Tomás del Río']
const tabNames = [
  'Inicio',
  'Buscar',
  'Biblioteca',
  'Notificaciones, 3 sin leer',
  'Perfil'
]

// Alimenta las cinco pestañas con lecturas y personas ficticias sin salir del navegador de prueba.
async function shellFixture(browser, width, theme) {
  const f = await fixture(browser, { signedIn: true, completed: true })
  const errors = []
  const { page, context, state, session } = f
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(20000)
  await page.setViewportSize({ width, height: width <= 375 ? 812 : 900 })
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })

  const createdAt = new Date(Date.now() - 3 * 3600000).toISOString()
  const books = titles.map((title, index) => ({
    id: '10000000-0000-4000-8000-00000000000' + (index + 1),
    title,
    authors: [authors[index]],
    cover_url: null,
    page_count: 240 + index * 32,
    genres: ['ficcion'],
    created_at: createdAt
  }))
  const readers = ['Inés Molina', 'Mateo Ríos', 'Nora Reyes'].map(
    (displayName, index) => ({
      id: '20000000-0000-4000-8000-00000000000' + (index + 1),
      username: ['ines_lee', 'mateo_rios', 'nora_reyes'][index],
      display_name: displayName,
      avatar_url: null
    })
  )
  Object.assign(state.profile, {
    display_name: 'Lucía Serrano',
    bio: 'Leo entre el café de la mañana y el último tren.',
    books_read_count: 18,
    reviews_count: 7,
    followers_count: 26,
    following_count: 41,
    reading_goal_year: new Date().getFullYear(),
    created_at: createdAt
  })
  const shelf = books.map((book, index) => ({
    id: '30000000-0000-4000-8000-00000000000' + (index + 1),
    user_id: session.user.id,
    status: 'reading',
    book_id: book.id,
    books: book,
    rating: null,
    current_page: 42 + index * 25,
    created_at: createdAt,
    tags: index % 2 ? ['pendientes'] : ['favoritos']
  }))
  const feed = readers.map((user, index) => ({
    id: '40000000-0000-4000-8000-00000000000' + (index + 1),
    user,
    book: books[index],
    activity_type: index === 0 ? 'wrote_review' : 'started_book',
    likes_count: 5 - index,
    review_id: index === 0 ? '50000000-0000-4000-8000-000000000001' : null,
    review:
      index === 0
        ? {
            body: 'Una lectura serena sobre lo que recordamos de los lugares que dejamos atrás.',
            contains_spoilers: false,
            deleted_at: null,
            is_published: true
          }
        : null,
    created_at: createdAt
  }))
  const notices = readers.map((actor, index) => ({
    id: '60000000-0000-4000-8000-00000000000' + (index + 1),
    type: ['new_follower', 'review_like', 'comment_received'][index],
    actor,
    read_at: null,
    created_at: createdAt,
    reference_id: feed[index].id
  }))
  const replies = {
    activity_feed: feed,
    activity_likes: [],
    books,
    catalog_facets: [],
    follows: [],
    lists: [],
    library_summary: [
      {
        status: 'reading',
        total: shelf.length,
        tags: ['favoritos', 'pendientes']
      }
    ],
    search_catalog: books
  }
  let notificationCounts = 0
  let unread = 3
  await context.route('https://*.supabase.co/rest/v1/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const endpoint = url.pathname.split('/').at(-1)
    const method = request.method()

    if (method === 'HEAD') {
      const isUnreadCount = endpoint === 'notifications'
      if (isUnreadCount) notificationCounts++
      return route.fulfill({
        status: 200,
        headers: {
          'content-range': isUnreadCount ? (unread ? '0-0/3' : '*/0') : '0-0/8',
          'access-control-expose-headers': 'content-range'
        }
      })
    }
    if (endpoint === 'notifications') {
      if (method === 'PATCH') {
        unread = 0
        return route.fulfill({ status: 204 })
      }
      return route.fulfill({
        json: notices.map((notice) => ({
          ...notice,
          read_at: unread ? null : createdAt
        }))
      })
    }
    if (endpoint === 'user_books') {
      const status = url.searchParams.get('status')
      return route.fulfill({
        json:
          status === 'eq.reading'
            ? shelf.slice(0, 2)
            : status === 'eq.read'
              ? []
              : shelf
      })
    }
    if (endpoint === 'search_library') {
      return route.fulfill({
        json: request.postDataJSON().p_status === 'reading' ? shelf : []
      })
    }
    if (Object.hasOwn(replies, endpoint))
      return route.fulfill({ json: replies[endpoint] })
    return route.fallback()
  })
  return { ...f, errors, countRequests: () => notificationCounts }
}

// Comprueba el esquema aplicado y la geometría de la navegación antes de capturar.
async function verifyShell(page, width, theme) {
  await page.waitForFunction(
    (dark) => document.documentElement.classList.contains('dark') === dark,
    theme === 'dark'
  )
  const tabs = page.getByRole('tablist').getByRole('tab')
  assert.equal(await tabs.count(), 5)
  const boxes = await Promise.all(
    (await tabs.all()).map((tab) => tab.boundingBox())
  )
  assert.ok(boxes.every(Boolean))
  const first = boxes[0]
  const last = boxes.at(-1)
  if (width >= 1024) {
    assert.equal(first.x, last.x)
    assert.ok(last.y > first.y)
    assert.ok(first.x + first.width <= 244)
    await page
      .getByRole('button', { name: 'Clubes de lectura', exact: true })
      .waitFor()
    assert.equal(
      await page
        .getByRole('button', { name: 'Comunidad', exact: true })
        .count(),
      0
    )
  } else {
    assert.equal(first.y, last.y)
    assert.ok(last.x > first.x)
    assert.ok(
      first.y >
        (
          await page
            .getByRole('button', { name: 'Comunidad', exact: true })
            .boundingBox()
        ).y
    )
    assert.equal(
      await page
        .getByRole('button', { name: 'Clubes de lectura', exact: true })
        .count(),
      0
    )
  }
  assert.equal(await tabs.first().getAttribute('aria-selected'), 'true')
  if (width <= 375) {
    const label = tabs.nth(3).getByText('Notificaciones', { exact: true })
    assert.ok(
      (await label.boundingBox()).height <= 15,
      'La etiqueta debe caber en una línea a 375 px'
    )
  }
  const icon = tabs.first().locator('svg')
  const palette = themes[theme]
  assert.equal(
    await icon.getAttribute('stroke'),
    width >= 1024 ? palette.accentText : palette.accentSolid
  )
}

// Espera las fuentes y registra la pantalla únicamente si cabe en el viewport.
async function capture(page, filename) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const widths = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: innerWidth
  }))
  assert.ok(
    widths.content <= widths.viewport,
    filename + ' desborda horizontalmente'
  )
  await page.screenshot({
    path: join(output, filename + '.png'),
    animations: 'disabled'
  })
  console.log(filename + '.png')
}

// Verifica que la misma hoja quede anclada abajo o centrada según el ancho.
async function captureSheet(page, width) {
  await page
    .getByRole('button', { name: 'Más opciones', exact: true })
    .first()
    .click()
  const close = page.getByRole('button', { name: 'Cerrar', exact: true })
  await close.waitFor()
  const panel = close.locator('../..')
  const box = await panel.boundingBox()
  const viewport = page.viewportSize()
  assert.ok(box)
  if (width >= 768) {
    assert.ok(Math.abs(box.width - 520) <= 1)
    assert.ok(Math.abs(box.x + box.width / 2 - width / 2) <= 1)
    assert.ok(Math.abs(box.y + box.height / 2 - viewport.height / 2) <= 1)
  } else {
    assert.ok(Math.abs(box.width - width) <= 1)
    assert.ok(Math.abs(box.y + box.height - viewport.height) <= 1)
  }
  await capture(page, 'shell-sheet-' + width + '-light')
  await close.click()
}

// Recorre el layout, abre los controles reales y conserva las capturas para revisar los estados.
async function scenario(browser, width, theme) {
  const { context, page, errors, countRequests } = await shellFixture(
    browser,
    width,
    theme
  )
  try {
    await page.goto(base + '/feed', { timeout: 120000 })
    await page
      .getByText(titles[0], { exact: true })
      .first()
      .waitFor({ timeout: 120000 })
    const notifications = page.getByRole('tab', {
      name: tabNames[3],
      exact: true
    })
    await notifications.getByText('3', { exact: true }).waitFor()
    assert.ok(countRequests() > 0)
    await verifyShell(page, width, theme)
    await capture(page, 'shell-feed-' + width + '-' + theme)

    if (theme === 'light' && width === 375) {
      await page.getByRole('button', { name: 'Comunidad', exact: true }).click()
      await page.getByText('Clubes de lectura', { exact: true }).waitFor()
      await page.getByText('Mensajes', { exact: true }).waitFor()
      await capture(page, 'shell-community-menu-375-light')
      await page.getByRole('button', { name: 'Cerrar', exact: true }).click()
    }
    if (theme === 'light' && (width === 375 || width === 1440))
      await captureSheet(page, width)
    if (theme === 'light' && width === 1440) {
      for (const [key, tab, ready] of [
        ['library', 2, titles[0]],
        ['search', 1, 'En Lexa ahora'],
        ['notifications', 3, 'te empezó a seguir'],
        ['profile', 4, 'Lucía Serrano']
      ]) {
        const destination = page.getByRole('tab', {
          name: tabNames[tab],
          exact: true
        })
        await destination.click()
        await page
          .getByRole('tablist')
          .getByRole('tab', {
            selected: true,
            name: key === 'notifications' ? /^Notificaciones/ : tabNames[tab],
            exact: true
          })
          .waitFor()
        await page
          .getByText(ready, { exact: key !== 'notifications' })
          .filter({ visible: true })
          .first()
          .waitFor()
        if (key === 'search') {
          await page
            .getByRole('button', {
              name: 'Ver ficha de ' + titles[1],
              exact: true
            })
            .waitFor()
        }
        await capture(page, 'shell-' + key + '-1440-light')
      }
    }
    assert.deepEqual(errors, [], 'Errores de página en ' + width + ' ' + theme)
  } finally {
    await context.close()
  }
}

// Ejecuta los tamaños acordados y cierra Edge también cuando falla una comprobación.
async function main() {
  mkdirSync(output, { recursive: true })
  const browser = await chromium.launch({
    channel: process.env.LEXA_BROWSER_CHANNEL || 'msedge',
    headless: true
  })
  try {
    for (const [width, theme] of [
      [375, 'light'],
      [375, 'dark'],
      [768, 'light'],
      [1024, 'light'],
      [1440, 'light'],
      [1440, 'dark']
    ]) {
      await scenario(browser, width, theme)
    }
    console.log(
      'Shell verificado en 6 configuraciones. 13 capturas, 0 pageerror y 0 desbordamientos horizontales.'
    )
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
