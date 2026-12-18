const assert = require('node:assert/strict')
const { chromium } = require(
  require.resolve('playwright', {
    paths: [process.env.LEXA_BROWSER_MODULES || process.cwd()]
  })
)
const { fixture } = require('./check-auth-preview.cjs')
const { capturePreview, previewBooks } = require('./check-library-preview.cjs')

const base = process.env.LEXA_SEARCH_PREVIEW_URL || 'http://localhost:8193'
const facets = [
  ['genre', 'ficcion', 'Ficción literaria', 'Literary fiction'],
  ['genre', 'ensayo', 'Ensayo', 'Essay'],
  ['genre', 'historia', 'Novela histórica', 'Historical fiction'],
  ['genre', 'misterio', 'Misterio', 'Mystery'],
  ['tag', 'memoria', 'Memoria', 'Memory'],
  ['tag', 'familia', 'Familia', 'Family'],
  ['tag', 'viajes', 'Viajes', 'Travel']
].map(([kind, value, label_es, label_en]) => ({
  kind,
  value,
  label_es,
  label_en
}))

// Intercepta el catálogo para comprobar la interfaz sin modificar datos de Lexa.
async function searchFixture(browser, width, theme) {
  const { context, page } = await fixture(browser, {
    signedIn: true,
    completed: true
  })
  const errors = []
  const state = { fail: false }
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(20000)
  await page.setViewportSize({ width, height: width === 375 ? 812 : 900 })
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })

  await context.route('**/rest/v1/**', (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const name = url.pathname.split('/').at(-1)

    if (name === 'catalog_facets') return route.fulfill({ json: facets })
    if (name === 'user_books' && url.searchParams.has('created_at'))
      return route.fulfill({ json: [] })
    if (name === 'books' && url.searchParams.has('limit'))
      return route.fulfill({ json: previewBooks })
    if (name !== 'search_catalog') return route.fallback()
    if (state.fail) {
      return route.fulfill({
        status: 400,
        json: { message: 'Fallo de prueba' }
      })
    }
    const { p_search, p_genres } = request.postDataJSON()
    return route.fulfill({
      json: p_genres.length
        ? []
        : previewBooks.filter((book) =>
            book.title.toLowerCase().includes(p_search.toLowerCase())
          )
    })
  })
  return { context, page, errors, state }
}

// Verifica el acceso por teclado a sugerencias, el reintento y el alta con ISBN.
async function verifySearchStates(page, state) {
  const input = page.getByPlaceholder('Título, autor o ISBN...')
  await input.fill('memoria')
  await page.getByRole('heading', { name: 'Coincidencias rápidas' }).waitFor()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  assert.equal(
    await page.evaluate(() =>
      document.activeElement?.getAttribute('aria-label')
    ),
    'Ver ficha de La memoria del agua'
  )
  await page.getByRole('button', { name: 'Limpiar búsqueda' }).click()
  assert.equal(await input.inputValue(), '')

  state.fail = true
  await input.fill('jardín')
  await page
    .getByRole('alert')
    .filter({ hasText: 'No pudimos cargar esta sección' })
    .waitFor()
  state.fail = false
  await page.getByRole('button', { name: 'Reintentar', exact: true }).click()
  await page
    .getByRole('button', {
      name: 'Ver ficha de El jardín de los mapas',
      exact: true
    })
    .last()
    .waitFor()

  await input.fill('9780140328721')
  await page.getByRole('heading', { name: 'No encontramos ese ISBN' }).waitFor()
  await page.getByRole('button', { name: 'Añadir con ISBN' }).click()
  await page.waitForURL('**/book/create?isbn=9780140328721')
}

// Comprueba descubrimiento, medidas y filtros en los tamaños solicitados.
async function main() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  try {
    for (const [width, theme] of [
      [375, 'light'],
      [375, 'dark'],
      [1024, 'light'],
      [1440, 'light'],
      [1440, 'dark']
    ]) {
      const { context, page, errors, state } = await searchFixture(
        browser,
        width,
        theme
      )
      await page.goto(base + '/search', { timeout: 180000 })
      const discovery = page.getByRole('heading', { name: 'En Lexa ahora' })
      await discovery.waitFor()
      const firstResult = page.getByRole('button', {
        name: 'Ver ficha de La memoria del agua'
      })
      await firstResult.waitFor()

      const actions = ['Filtros', 'Escanear ISBN', 'Añadir un libro'].map(
        (name) => page.getByRole('button', { name, exact: true })
      )
      const boxes = await Promise.all(
        actions.map((action) => action.boundingBox())
      )
      assert.ok(
        boxes.every((box) => box?.y === boxes[0]?.y),
        'Las acciones deben compartir una fila'
      )
      assert.ok(
        (await firstResult.boundingBox()).y < 340,
        'El primer libro queda demasiado abajo'
      )
      await capturePreview(page, width, theme, `search-${width}-${theme}`)

      if (theme === 'light' && (width === 375 || width === 1440)) {
        await actions[0].click()
        const fiction = page.getByRole('checkbox', {
          name: 'Ficción literaria'
        })
        await fiction.waitFor()
        await capturePreview(
          page,
          width,
          theme,
          `search-filters-${width}-light`
        )
        await fiction.click()
        assert.equal(await fiction.getAttribute('aria-checked'), 'true')
        await page
          .getByRole('button', { name: 'Ver libros', exact: true })
          .click()
        await page
          .getByRole('heading', { name: 'No encontramos coincidencias' })
          .waitFor()
        await page
          .getByRole('button', { name: 'Quitar filtros', exact: true })
          .click()
        await discovery.waitFor()
      }
      if (width === 1440 && theme === 'light')
        await verifySearchStates(page, state)
      await context.close()
      assert.deepEqual(errors, [])
    }
    console.log(
      'Búsqueda: estados, filtros y diseño verificados sin errores de página ni desbordamientos.'
    )
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
