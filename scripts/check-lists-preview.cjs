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
const base = process.env.LEXA_LISTS_PREVIEW_URL || 'http://localhost:8196'
const output =
  process.env.LEXA_WAVE3_LISTS_SCREENSHOTS || join(tmpdir(), 'lexa-wave3-lists')
const errors = []

// Cierra los avisos persistentes de error tras comprobar la recuperación en la vista.
async function dismissToasts(page) {
  const close = page.getByRole('button', { name: 'Cerrar', exact: true })
  while ((await close.count()) > 0) {
    await close.first().click()
  }
}

// Comprueba el tema activo, la carga de fuentes y la ausencia de desbordamiento antes de capturar.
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
    `${name} desborda horizontalmente (${sizes.scrollWidth} > ${sizes.innerWidth})`
  )
  mkdirSync(output, { recursive: true })
  const filePath = join(output, name + '.png')
  await page.screenshot({ path: filePath, animations: 'disabled' })
  console.log(filePath)
}

// Simula únicamente el transporte HTTP; basic-lists.sql prueba los permisos reales.
async function listsFixture(browser, { editorial = false } = {}) {
  const f = await fixture(browser, { signedIn: true, completed: true })
  const books = [
    {
      id: '00000000-0000-4000-8000-000000000001',
      google_books_id: 'list-book-1',
      title: 'Los días de la memoria',
      authors: ['Elena Ríos'],
      cover_url: null
    },
    {
      id: '00000000-0000-4000-8000-000000000002',
      google_books_id: 'list-book-2',
      title: 'La casa de las palabras',
      authors: ['María Valdés'],
      cover_url: null
    },
    {
      id: '00000000-0000-4000-8000-000000000003',
      google_books_id: 'list-book-3',
      title: 'Un lugar al que volver',
      authors: ['Andrés Molina'],
      cover_url: null
    }
  ]
  const state = { lists: [], fail: false, failRead: false, adds: 0 }
  const initialBooks = editorial ? books : books.slice(0, 2)
  const list = {
    id: '00000000-0000-4000-8000-000000000010',
    user_id: f.state.profile.id,
    slug: 'lecturas-que-se-quedan',
    name: 'Lecturas que se quedan',
    description: 'Historias a las que vuelvo, aunque ya conozca el final.',
    visibility: editorial ? 'public' : 'private',
    books_count: initialBooks.length,
    likes_count: 14,
    is_featured: false,
    accent_color: null,
    created_at: '2026-10-20T10:00:00Z',
    items: initialBooks.map((book, i) => ({
      id: 'relation-' + i,
      position: i,
      book,
      added_at: '2026-10-20T10:00:00Z'
    }))
  }
  state.lists.push(list)
  if (editorial) {
    state.lists.push(
      {
        id: '00000000-0000-4000-8000-000000000011',
        user_id: f.state.profile.id,
        slug: 'ensayos-de-sobremesa',
        name: 'Ensayos de sobremesa',
        description: 'Cuadernos breves y crónicas para leer sin prisa.',
        visibility: 'private',
        books_count: 1,
        likes_count: 0,
        is_featured: false,
        accent_color: null,
        created_at: '2026-10-22T10:00:00Z',
        items: [
          {
            id: 'relation-e1',
            position: 0,
            book: books[2],
            added_at: '2026-10-22T10:00:00Z'
          }
        ]
      },
      {
        id: '00000000-0000-4000-8000-000000000012',
        user_id: f.state.profile.id,
        slug: 'pendientes-de-invierno',
        name: 'Pendientes de invierno',
        description: 'Novelas largas reservadas para días de lluvia.',
        visibility: 'public',
        books_count: 0,
        likes_count: 3,
        is_featured: false,
        accent_color: null,
        created_at: '2026-10-25T10:00:00Z',
        items: []
      }
    )
  }
  f.page.on('pageerror', (e) => errors.push(e.message))
  await f.context.route('**/rest/v1/**', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const table = url.pathname.split('/').pop()
    const method = req.method()
    const select = url.searchParams.get('select') || ''
    const body =
      method === 'POST' || method === 'PATCH' ? req.postDataJSON() : null
    const reply = (data, status = 200) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(data)
      })
    if (
      ![
        'lists',
        'list_books',
        'add_list_book',
        'list_likes',
        'books',
        'search_catalog'
      ].includes(table)
    )
      return route.fallback()
    if (state.fail && method !== 'GET' && table !== 'search_catalog')
      return reply({ message: 'Fallo controlado', code: '42501' }, 403)
    if (state.failRead && table === 'lists')
      return reply({ message: 'Fallo de lectura', code: 'bad' }, 400)
    if (table === 'list_likes') return reply([])
    if (table === 'books' || table === 'search_catalog') {
      const term = (body?.p_search || '').toLowerCase()
      return reply(
        term
          ? books.filter((b) =>
              `${b.title} ${b.authors.join(' ')}`.toLowerCase().includes(term)
            )
          : books
      )
    }
    if (table === 'add_list_book') {
      const l = state.lists.find((x) => x.id === body.target_list)
      const book = books.find((b) => b.id === body.target_book)
      if (!l.items.some((x) => x.book.id === book.id)) {
        l.items.push({
          id: 'relation-' + book.id,
          position: l.items.length,
          book
        })
        l.books_count++
      }
      state.adds++
      return reply(null)
    }
    if (table === 'list_books') {
      if (method === 'DELETE') {
        for (const l of state.lists) {
          const id = url.searchParams.get('id')?.slice(3)
          const i = l.items.findIndex((x) => x.id === id)
          if (i !== -1) {
            l.items.splice(i, 1)
            l.books_count--
            return reply({ id })
          }
        }
      }
      const bookId = url.searchParams.get('book_id')?.slice(3)
      return reply(
        state.lists.flatMap((l) =>
          l.items
            .filter((x) => x.book.id === bookId)
            .map((x) => ({
              id: x.id,
              list_id: l.id,
              lists: { user_id: l.user_id }
            }))
        )
      )
    }
    if (table === 'lists') {
      if (method === 'POST') {
        const l = {
          ...body,
          id: 'created-list',
          created_at: '2026-10-20',
          items: [],
          preview_books: [],
          books_count: 0,
          likes_count: 0,
          is_featured: false
        }
        state.lists.push(l)
        return reply(l)
      }
      const id = url.searchParams.get('id')?.slice(3)
      const slug = url.searchParams.get('slug')?.slice(3)
      if (method === 'PATCH') {
        const l = state.lists.find((x) => x.id === id)
        Object.assign(l, body)
        return reply({ ...l, preview_books: [] })
      }
      if (method === 'DELETE') {
        state.lists = state.lists.filter((x) => x.id !== id)
        return reply({ id })
      }
      const rows = state.lists
        .filter((x) => !slug || x.slug === slug)
        .map((x) => ({
          ...x,
          preview_books: x.items.map((i) => ({
            book: i.book,
            position: i.position,
            id: i.id
          }))
        }))
      if (select.includes('items:')) return reply(rows)
      return reply(rows)
    }
  })
  return { ...f, state, books, list }
}

// Recorre las acciones esenciales, fallos recuperables, persistencia y capturas editoriales.
async function main() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  try {
    const f = await listsFixture(browser)
    const p = f.page
    p.setDefaultTimeout(25000)
    await p.goto(base + '/list/' + f.list.slug, { timeout: 180000 })
    await p
      .getByRole('heading', { name: f.list.name, exact: true })
      .waitFor({ timeout: 120000 })
    await p.getByRole('button', { name: 'Añadir libros', exact: true }).click()
    await p.getByRole('textbox', { name: 'Buscar un libro' }).fill('lugar')
    await p
      .getByRole('button', {
        name: 'Añadir Un lugar al que volver',
        exact: true
      })
      .waitFor()
    f.state.fail = true
    await p
      .getByRole('button', {
        name: 'Añadir Un lugar al que volver',
        exact: true
      })
      .click()
    await p.getByText('No pudimos añadir el libro.', { exact: false }).waitFor()
    assert.equal(f.list.books_count, 2)
    f.state.fail = false
    await p
      .getByRole('button', {
        name: 'Añadir Un lugar al que volver',
        exact: true
      })
      .click()
    await p
      .getByRole('button', {
        name: 'Ya añadido: Un lugar al que volver',
        exact: true
      })
      .waitFor()
    assert.equal(f.list.books_count, 3)
    await p.getByRole('button', { name: 'Listo', exact: true }).click()
    await p
      .getByRole('button', {
        name: 'Quitar La casa de las palabras de la lista',
        exact: true
      })
      .click()
    f.state.fail = true
    await p.getByRole('button', { name: 'Quitar', exact: true }).click()
    await p
      .getByText('No pudimos quitar el libro. Inténtalo de nuevo.')
      .waitFor()
    f.state.fail = false
    await p.getByRole('button', { name: 'Quitar', exact: true }).click()
    await p
      .getByRole('button', { name: 'Quitar', exact: true })
      .waitFor({ state: 'hidden' })
    assert.equal(f.list.books_count, 2)
    await dismissToasts(p)
    await p.getByRole('button', { name: 'Editar lista', exact: true }).click()
    await p
      .getByRole('textbox', { name: 'Nombre', exact: true })
      .fill('Libros para volver')
    await p
      .getByRole('textbox', { name: 'Descripción', exact: true })
      .fill('Lecturas favoritas para una tarde tranquila.')
    f.state.fail = true
    await p
      .getByRole('button', { name: 'Guardar cambios', exact: true })
      .click()
    await p
      .getByText('No pudimos guardar la lista.', { exact: false })
      .waitFor()
    assert.equal(
      await p
        .getByRole('textbox', { name: 'Nombre', exact: true })
        .inputValue(),
      'Libros para volver'
    )
    f.state.fail = false
    await p
      .getByRole('button', { name: 'Guardar cambios', exact: true })
      .click()
    await p
      .getByRole('heading', { name: 'Libros para volver', exact: true })
      .waitFor()
    await dismissToasts(p)
    assert.equal(f.list.slug, 'lecturas-que-se-quedan')
    for (const width of [320, 390, 1280]) {
      await p.setViewportSize({ width, height: 900 })
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth
        ),
        false
      )
    }
    await p.goto(
      base +
        '/book/add-to-list?bookId=' +
        f.books[0].id +
        '&bookTitle=' +
        encodeURIComponent(f.books[0].title)
    )
    const check = p.getByRole('checkbox', {
      name: 'Libros para volver',
      exact: true
    })
    await check.waitFor()
    assert.equal(await check.getAttribute('aria-checked'), 'true')
    await check.click()
    await p.waitForFunction(
      () =>
        document
          .querySelector('[role=checkbox]')
          ?.getAttribute('aria-checked') === 'false'
    )
    await p.reload()
    await check.waitFor()
    assert.equal(await check.getAttribute('aria-checked'), 'false')
    await check.click()
    await p.waitForFunction(
      () =>
        document
          .querySelector('[role=checkbox]')
          ?.getAttribute('aria-checked') === 'true'
    )
    await p.getByRole('button', { name: 'Nueva lista', exact: true }).click()
    await p
      .getByRole('textbox', { name: 'Nombre', exact: true })
      .fill('Lecturas del domingo')
    await p.getByRole('radio', { name: 'Privada', exact: true }).waitFor()
    await p.getByRole('button', { name: 'Crear lista', exact: true }).click()
    await p
      .getByRole('checkbox', { name: 'Lecturas del domingo', exact: true })
      .waitFor()
    assert(p.url().includes('bookId='))
    await p
      .getByRole('checkbox', { name: 'Lecturas del domingo', exact: true })
      .click()
    await p.waitForFunction(
      () =>
        document
          .querySelector('[role="checkbox"][aria-label="Lecturas del domingo"]')
          ?.getAttribute('aria-checked') === 'true'
    )
    assert.equal(f.state.lists[1].books_count, 1)
    await p.goto(base + '/list/' + f.state.lists[1].slug)
    await p.getByRole('button', { name: 'Eliminar lista', exact: true }).click()
    f.state.fail = true
    await p.getByRole('button', { name: 'Eliminar', exact: true }).click()
    await p
      .getByText('No pudimos eliminar la lista. Inténtalo de nuevo.')
      .waitFor()
    f.state.fail = false
    await p.getByRole('button', { name: 'Eliminar', exact: true }).click()
    await p.waitForURL('**/profile')
    assert.equal(f.state.lists.length, 1)
    await p.goto(base + '/list/inexistente')
    await p.getByText('Esta lista no existe o no tienes acceso.').waitFor()
    f.state.failRead = true
    await p.goto(base + '/list/' + f.list.slug)
    await p.getByRole('button', { name: 'Reintentar', exact: true }).waitFor()
    f.state.failRead = false
    await p.getByRole('button', { name: 'Reintentar', exact: true }).click()
    await p.getByRole('heading', { name: f.list.name, exact: true }).waitFor()
    await p.getByRole('button', { name: 'Editar lista', exact: true }).click()
    await p
      .getByRole('textbox', { name: 'Nombre', exact: true })
      .fill('Borrador sin guardar')
    await p.getByRole('button', { name: 'Volver', exact: true }).click()
    await p
      .getByRole('button', { name: 'Cancelar', exact: true })
      .last()
      .click()
    assert.equal(
      await p
        .getByRole('textbox', { name: 'Nombre', exact: true })
        .inputValue(),
      'Borrador sin guardar'
    )
    await p.getByRole('button', { name: 'Volver', exact: true }).click()
    await p
      .getByRole('button', { name: 'Descartar cambios', exact: true })
      .click()
    await p.getByRole('heading', { name: f.list.name, exact: true }).waitFor()
    f.list.user_id = 'another-reader'
    await p.goto(base + '/list/edit/' + f.list.slug)
    await p.getByText('Esta lista no está disponible para editar.').waitFor()
    f.list.user_id = f.state.profile?.id || f.session.user.id
    f.list.items = []
    f.list.books_count = 0
    await p.goto(base + '/list/' + f.list.slug)
    await p.getByText('Lista vacía', { exact: true }).waitFor()
    await f.context.close()

    // Capturas editoriales obligatorias de Dirección A en móvil y escritorio.
    for (const [width, theme] of [
      [375, 'light'],
      [375, 'dark'],
      [1440, 'light'],
      [1440, 'dark']
    ]) {
      const s = await listsFixture(browser, { editorial: true })
      await s.page.setViewportSize({ width, height: width === 375 ? 812 : 900 })
      await s.page.emulateMedia({
        colorScheme: theme,
        reducedMotion: 'reduce'
      })
      await s.page.goto(base + '/list/' + s.list.slug)
      await s.page
        .getByRole('heading', { name: s.list.name, exact: true })
        .waitFor()
      await capturePreview(
        s.page,
        width,
        theme,
        `list-detail-${width}-${theme}`
      )
      await s.context.close()
    }

    for (const width of [375, 1440]) {
      const s = await listsFixture(browser, { editorial: true })
      await s.page.setViewportSize({ width, height: width === 375 ? 812 : 900 })
      await s.page.emulateMedia({
        colorScheme: 'light',
        reducedMotion: 'reduce'
      })
      await s.page.goto(base + '/list/edit/' + s.list.slug)
      await s.page
        .getByRole('heading', { name: 'Dale forma a tu lista', exact: true })
        .waitFor()
      await capturePreview(s.page, width, 'light', `list-editor-${width}-light`)
      await s.context.close()
    }

    for (const width of [375, 1440]) {
      const s = await listsFixture(browser, { editorial: true })
      await s.page.setViewportSize({ width, height: width === 375 ? 812 : 900 })
      await s.page.emulateMedia({
        colorScheme: 'light',
        reducedMotion: 'reduce'
      })
      await s.page.goto(
        base +
          '/book/add-to-list?bookId=' +
          s.books[0].id +
          '&bookTitle=' +
          encodeURIComponent(s.books[0].title)
      )
      await s.page
        .getByRole('checkbox', { name: s.list.name, exact: true })
        .waitFor()
      await capturePreview(
        s.page,
        width,
        'light',
        `book-add-to-list-${width}-light`
      )
      await s.context.close()
    }

    assert.deepEqual(errors, [])
    console.log(
      'Listas: crear, editar, añadir/quitar, errores, persistencia y evidencia visual Dirección A correctos.'
    )
  } finally {
    await browser.close()
  }
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
}
