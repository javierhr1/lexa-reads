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
const base = process.env.LEXA_LIBRARY_PREVIEW_URL || 'http://localhost:8193'
const output =
  process.env.LEXA_WAVE2_SCREENSHOTS || join(tmpdir(), 'lexa-wave2-library')
const errors = []

const previewBooks = [
  ['La memoria del agua', 'Clara Vidal', 'Ficción literaria'],
  ['El jardín de los mapas', 'Rafael Sanz', 'Realismo mágico'],
  ['Cuadernos del norte', 'Lucía Ferrer', 'Ensayo'],
  ['Atlas de la lluvia', 'Tomás del Río', 'Ficción literaria'],
  ['La orilla de invierno', 'Inés Vega', 'Novela histórica'],
  ['Donde crece el silencio', 'Elena Ríos', 'Poesía'],
  ['Las horas pequeñas', 'Nora León', 'Ficción literaria'],
  ['El último faro', 'Bruno Sáenz', 'Misterio']
].map(([title, author, genre], index) => ({
  id: '10000000-0000-4000-8000-' + String(index + 1).padStart(12, '0'),
  title,
  authors: [author],
  genres: [genre],
  cover_url: null,
  page_count: 224 + index * 32
}))

// Comprueba el tema, la carga de fuentes y el ancho antes de guardar evidencia.
async function capturePreview(page, width, theme, name) {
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
    `${name} desborda horizontalmente`
  )
  mkdirSync(output, { recursive: true })
  const path = join(output, name + '.png')
  await page.screenshot({ path, animations: 'disabled' })
  console.log(path)
}

// Alimenta el cliente real con páginas sintéticas; SQL comprueba filtros y permisos por separado.
async function libraryFixture(browser, width = 390, editorial = false) {
  const f = await fixture(browser, { signedIn: true, completed: true })
  await f.page.setViewportSize({ width, height: 844 })
  f.page.setDefaultTimeout(20000)
  f.page.on('pageerror', (e) => errors.push(e.message))
  const rows = Array.from({ length: 55 }, (_, i) => ({
    id: `00000000-0000-0000-0000-${String(55 - i).padStart(12, '0')}`,
    status: 'reading',
    created_at: '2026-10-20T10:00:00Z',
    user_id: f.session.user.id,
    rating: i % 2 ? 4.5 : null,
    tags: i === 54 ? ['reserva'] : ['favoritos'],
    books: {
      id: `00000000-0000-0000-0001-${String(i).padStart(12, '0')}`,
      title: `Lectura ${String(i + 1).padStart(2, '0')}`,
      authors: [i === 54 ? 'Autora del final' : 'Elena de prueba'],
      cover_url: null
    }
  }))
  if (editorial) {
    previewBooks.forEach((book, index) => {
      rows[index].books = book
      rows[index].current_page = index % 2 ? null : 44 + index * 12
    })
  }
  const state = {
    calls: [],
    failMore: false,
    failInitial: false,
    failSummary: false,
    rows: editorial ? rows.slice(0, previewBooks.length) : rows
  }
  await f.context.route('**/rest/v1/**', async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop()
    let body
    if (name === 'library_summary') {
      if (state.failSummary)
        return route.fulfill({
          status: 400,
          json: { message: 'Fallo del resumen' }
        })
      body = [
        {
          status: 'reading',
          total: editorial ? previewBooks.length : state.rows.length,
          tags: ['favoritos', 'reserva']
        }
      ]
      if (editorial) {
        body.push(
          { status: 'read', total: 18, tags: [] },
          { status: 'want_to_read', total: 12, tags: [] },
          { status: 'abandoned', total: 2, tags: [] }
        )
      }
    } else if (name === 'search_library') {
      const p = route.request().postDataJSON()
      state.calls.push(p)
      if (state.failInitial || (state.failMore && p.p_before_id))
        return route.fulfill({
          status: 400,
          json: { message: 'Fallo de página' }
        })
      body = state.rows
        .filter(
          (r) =>
            r.status === p.p_status &&
            (!p.p_search ||
              `${r.books.title} ${r.books.authors.join(' ')}`
                .toLowerCase()
                .includes(p.p_search.toLowerCase())) &&
            (p.p_rating === 'all' ||
              (p.p_rating === 'rated' ? r.rating != null : r.rating == null)) &&
            (!p.p_tag || r.tags.includes(p.p_tag)) &&
            (!p.p_before_id || r.id < p.p_before_id)
        )
        .slice(0, 25)
    } else return route.fallback()
    return route.fulfill({ json: body })
  })
  return { ...f, library: state }
}

// Desplaza únicamente el listado virtualizado para activar la siguiente página.
async function scrollShelf(page) {
  await page.evaluate(() => {
    const list = [...document.querySelectorAll('div')]
      .filter(
        (el) =>
          el.scrollHeight > el.clientHeight + 100 &&
          ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)
      )
      .sort((a, b) => b.scrollHeight - a.scrollHeight)[0]
    if (!list) throw new Error('No se encontró una lista desplazable')
    list.scrollTop = list.scrollHeight
  })
}

// Espera un resultado observable sin depender de un tiempo fijo de red o animación.
async function eventually(check) {
  const until = Date.now() + 20000
  while (!check()) {
    if (Date.now() > until)
      throw new Error('No se cumplió la condición esperada')
    await new Promise((r) => setTimeout(r, 100))
  }
}

// Comprueba páginas reales del cliente, búsqueda fuera de la primera página, errores y tamaños.
async function main() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  try {
    const f = await libraryFixture(browser)
    const { page, library: s } = f
    await page.goto(base + '/library', { timeout: 180000 })
    await page
      .getByRole('button', { name: 'Lectura 01, Elena de prueba', exact: true })
      .waitFor({ timeout: 120000 })
    assert.equal(s.calls.length, 1)
    await page
      .getByRole('textbox', { name: 'Buscar por título o autor' })
      .fill('Autora del final')
    await page
      .getByRole('button', {
        name: 'Lectura 55, Autora del final',
        exact: true
      })
      .waitFor()
    assert.equal(s.calls.at(-1).p_before_id, undefined)
    await page
      .getByRole('button', { name: 'Limpiar filtros', exact: true })
      .click()
    await page
      .getByRole('button', { name: 'Sin puntuación', exact: true })
      .click()
    await eventually(() => s.calls.at(-1)?.p_rating === 'unrated')
    await page
      .getByRole('button', {
        name: 'Filtrar por etiqueta reserva',
        exact: true
      })
      .click()
    await page
      .getByRole('button', {
        name: 'Lectura 55, Autora del final',
        exact: true
      })
      .waitFor()
    await page
      .getByRole('button', { name: 'Con puntuación', exact: true })
      .click()
    await page
      .getByText('No encontramos coincidencias', { exact: true })
      .waitFor()
    await page
      .getByRole('button', { name: 'Limpiar filtros', exact: true })
      .last()
      .click()
    await page
      .getByRole('button', { name: 'Lectura 01, Elena de prueba', exact: true })
      .waitFor()
    s.failMore = true
    await scrollShelf(page)
    await page
      .getByText(
        'No pudimos cargar más libros. Los que ya tienes siguen aquí.',
        { exact: true }
      )
      .waitFor()
    s.failMore = false
    await page.getByRole('button', { name: 'Reintentar', exact: true }).click()
    await eventually(() => s.calls.filter((p) => p.p_before_id).length >= 4)
    // FlashList recalcula el alto después de insertar una página; volvemos a desplazar hasta el final observable.
    const end = page.getByText('55 libros en esta selección', { exact: true })
    const deadline = Date.now() + 20000
    while (!(await end.isVisible())) {
      if (Date.now() > deadline)
        throw new Error(
          'La biblioteca no llegó a la última página: ' +
            JSON.stringify(s.calls)
        )
      await scrollShelf(page)
      await page.waitForTimeout(200)
    }
    const cursors = s.calls
      .filter((p) => p.p_before_id)
      .map((p) => p.p_before_id)
    assert.ok(new Set(cursors).size >= 2)
    await page.getByRole('tab', { name: 'Leídos', exact: true }).click()
    await page
      .getByText('Tus próximas lecturas terminadas', { exact: true })
      .waitFor()
    await page
      .getByRole('button', { name: 'Buscar libros', exact: true })
      .waitFor()
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 844 })
      await page.getByRole('tab', { name: 'Leyendo', exact: true }).click()
      await page
        .getByRole('button', {
          name: 'Lectura 01, Elena de prueba',
          exact: true
        })
        .waitFor()
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth
        ),
        false
      )
    }
    await f.context.close()
    const broken = await libraryFixture(browser)
    broken.library.failInitial = true
    await broken.page.goto(base + '/library')
    await broken.page
      .getByRole('button', { name: 'Reintentar', exact: true })
      .waitFor()
    assert.equal(
      await broken.page
        .getByText('¿Qué estás leyendo?', { exact: true })
        .count(),
      0
    )
    broken.library.failInitial = false
    await broken.page
      .getByRole('button', { name: 'Reintentar', exact: true })
      .click()
    await broken.page
      .getByRole('button', { name: 'Lectura 01, Elena de prueba', exact: true })
      .waitFor()
    await broken.context.close()
    const summaryError = await libraryFixture(browser, 320)
    summaryError.library.failSummary = true
    summaryError.library.rows = []
    await summaryError.page.goto(base + '/library')
    await summaryError.page
      .getByText('No pudimos actualizar los totales y las etiquetas.', {
        exact: true
      })
      .waitFor()
    await summaryError.page
      .getByText('¿Qué estás leyendo?', { exact: true })
      .waitFor()
    summaryError.library.failSummary = false
    await summaryError.page
      .getByRole('button', { name: 'Reintentar', exact: true })
      .click()
    await summaryError.page
      .getByText('No pudimos actualizar los totales y las etiquetas.', {
        exact: true
      })
      .waitFor({ state: 'detached' })
    await summaryError.context.close()
    for (const [width, theme] of [
      [375, 'light'],
      [375, 'dark'],
      [768, 'light'],
      [1024, 'light'],
      [1440, 'light'],
      [1440, 'dark']
    ]) {
      const { context, page } = await libraryFixture(browser, width, true)
      await page.setViewportSize({ width, height: width === 375 ? 812 : 900 })
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
      await page.goto(base + '/library')
      await page
        .getByRole('button', { name: /^La memoria del agua, Clara Vidal/ })
        .waitFor()
      await capturePreview(page, width, theme, `library-${width}-${theme}`)
      await context.close()
    }
    assert.deepEqual(errors, [])
    console.log(
      'Biblioteca: filtros, cursor, vacíos, errores recuperables y diseño adaptable verificados.'
    )
  } finally {
    await browser.close()
  }
}
if (require.main === module)
  main().catch((e) => {
    console.error(e)
    process.exitCode = 1
  })

module.exports = { previewBooks, capturePreview }
