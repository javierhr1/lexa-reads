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
const base = process.env.LEXA_PROFILE_PREVIEW_URL || 'http://localhost:8194'
const output =
  process.env.LEXA_WAVE3_SCREENSHOTS || join(tmpdir(), 'lexa-wave3-profile')
const errors = []

// Comprueba tema, fuentes cargadas y ausencia de desbordamiento antes de capturar.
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
  const path = join(output, name + '.png')
  await page.screenshot({ path, animations: 'disabled' })
  console.log(path)
}

// Simula la API HTTP para recorrer el cliente sin modificar cuentas reales; SQL comprueba los permisos.
async function profileFixture(browser, width = 390, height = 900) {
  const f = await fixture(browser, { signedIn: true, completed: true })
  await f.page.setViewportSize({ width, height })
  f.page.setDefaultTimeout(20000)
  f.page.on('pageerror', (e) => errors.push(e.message))
  const currentYear = new Date().getFullYear()
  Object.assign(f.state.profile, {
    display_name: 'Lucía Serrano',
    bio: 'Leo entre el café de la mañana y el último tren. Cuentos, memoria y alguna novela que no termina.',
    favorite_genres: ['realismo', 'clasico', 'ensayo'],
    books_read_count: 18,
    reviews_count: 7,
    followers_count: 26,
    following_count: 41,
    reading_goal: 24,
    reading_goal_year: currentYear,
    is_private: true,
    created_at: '2025-02-01T12:00:00Z'
  })
  const target = {
    ...f.state.profile,
    id: 'a67be1e7-28f1-47c6-9167-cb8077177b0e',
    username: 'ines_lee',
    display_name: 'Inés Molina',
    bio: 'Historias pequeñas que se quedan mucho tiempo. Leyendo desde Bogotá.',
    favorite_genres: ['clasico', 'poesia', 'memorias'],
    books_read_count: 32,
    reviews_count: 12,
    followers_count: 48,
    following_count: 29,
    is_private: true
  }
  const otherReader = {
    ...f.state.profile,
    id: 'a67be1e7-28f1-47c6-9167-cb8077177b12',
    username: 'tomas_rio',
    display_name: 'Tomás del Río',
    bio: 'Ensayos de viaje, mapas antiguos y narrativa breve.',
    is_private: false
  }
  const books = [
    {
      id: 'a67be1e7-28f1-47c6-9167-cb8077177b0f',
      google_books_id: 'profile-preview-1',
      title: 'El verano que vuelve',
      authors: ['Clara Vidal'],
      cover_url: null,
      page_count: 240
    },
    {
      id: 'a67be1e7-28f1-47c6-9167-cb8077177b10',
      google_books_id: 'profile-preview-2',
      title: 'Cuadernos del norte',
      authors: ['Lucía Ferrer'],
      cover_url: null,
      page_count: 196
    },
    {
      id: 'a67be1e7-28f1-47c6-9167-cb8077177b11',
      google_books_id: 'profile-preview-3',
      title: 'Atlas de la lluvia',
      authors: ['Rafael Sanz'],
      cover_url: null,
      page_count: 312
    }
  ]
  const lists = [
    {
      id: 'list-preview-1',
      user_id: target.id,
      name: 'Libros para volver',
      slug: 'libros-para-volver',
      description: 'Lecturas que merecen otra visita.',
      visibility: 'public',
      books_count: 4,
      likes_count: 2,
      is_featured: true,
      preview_books: books.slice(0, 3),
      accent_color: null
    },
    {
      id: 'list-preview-2',
      user_id: target.id,
      name: 'Sobremesas de otoño',
      slug: 'sobremesas-de-otono',
      description: 'Ensayos breves y diarios.',
      visibility: 'public',
      books_count: 6,
      likes_count: 5,
      is_featured: false,
      preview_books: [books[1]],
      accent_color: null
    }
  ]
  const state = {
    target,
    otherReader,
    relation: null,
    failFollow: false,
    failResponse: false,
    failSave: false,
    missing: false,
    requests: [
      {
        follow_id: 'request-1',
        created_at: '2026-10-20T10:00:00Z',
        requester: target
      }
    ],
    calls: [],
    protectedReads: 0,
    followWrites: 0
  }
  await f.context.route('**/rest/v1/**', async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      name = url.pathname.split('/').pop(),
      select = url.searchParams.get('select') || '',
      method = req.method()
    const object = req.headers().accept?.includes('object+json')
    const eq = (key) => url.searchParams.get(key)?.replace('eq.', '')
    state.calls.push({ name, select, method })
    let body = []
    if (name === 'users') {
      if (method === 'PATCH') {
        if (state.failSave)
          return route.fulfill({
            status: 400,
            json: { message: 'Fallo al guardar' }
          })
        Object.assign(f.state.profile, req.postDataJSON())
        body = f.state.profile
      } else {
        const usernameParam = eq('username')
        const idParam = eq('id')
        let user = f.state.profile
        if (usernameParam === target.username || idParam === target.id) {
          user = state.missing ? null : target
        } else if (
          usernameParam === otherReader.username ||
          idParam === otherReader.id
        ) {
          user = otherReader
        }
        body = object ? user : user ? [user] : []
      }
    } else if (name === 'follows') {
      if (method === 'POST') {
        state.followWrites++
        if (state.failFollow)
          return route.fulfill({
            status: 400,
            json: { message: 'Seguimiento no guardado' }
          })
        state.relation = target.is_private ? 'pending' : 'accepted'
        body = { status: state.relation }
      } else if (method === 'DELETE' && eq('id')) {
        if (state.failResponse)
          return route.fulfill({
            status: 400,
            json: { message: 'Respuesta no guardada' }
          })
        state.requests = []
      } else if (method === 'DELETE') {
        state.relation = null
      } else if (method === 'PATCH') {
        if (state.failResponse)
          return route.fulfill({
            status: 400,
            json: { message: 'Respuesta no guardada' }
          })
        state.requests = []
        f.state.profile.followers_count++
        body = { id: 'request-1' }
      } else if (select.includes('requester:')) body = state.requests
      else if (select.includes('person:'))
        body = [
          {
            id: 'connection-1',
            created_at: '2026-10-20T10:00:00Z',
            person: f.state.profile
          },
          {
            id: 'connection-2',
            created_at: '2026-10-19T10:00:00Z',
            person: target
          },
          {
            id: 'connection-3',
            created_at: '2026-10-18T10:00:00Z',
            person: otherReader
          }
        ]
      else
        body = state.relation
          ? [{ id: 'follow-preview', status: state.relation }]
          : []
    } else if (name === 'user_books') {
      if (eq('user_id') === target.id) state.protectedReads++
      const status = eq('status') ?? 'read'
      body =
        status === 'reading'
          ? [
              {
                id: 'reading-preview',
                user_id: eq('user_id'),
                status: 'reading',
                rating: null,
                current_page: 142,
                finished_at: null,
                books: books[0]
              }
            ]
          : books.map((book, idx) => ({
              id: `read-preview-${idx}`,
              user_id: eq('user_id'),
              status: 'read',
              rating: 4.5 - idx * 0.5,
              current_page: book.page_count,
              finished_at: '2026-10-01',
              books: book
            }))
    } else if (name === 'lists') {
      if (eq('user_id') === target.id) state.protectedReads++
      body = lists.map((list) => ({ ...list, user_id: eq('user_id') }))
    } else if (name === 'notification_preferences') return route.fallback()
    else if (name === 'user_blocks') body = []
    if (method === 'HEAD')
      return route.fulfill({
        status: 200,
        headers: {
          'content-range': '0-0/18',
          'access-control-expose-headers': 'content-range'
        }
      })
    return route.fulfill({ json: body })
  })
  return { ...f, social: state }
}

// Espera que las mutaciones y sus invalidaciones terminen antes de comprobar el resultado visible.
async function eventually(check) {
  const limit = Date.now() + 20000
  while (!check()) {
    if (Date.now() > limit) throw new Error('Estado esperado no alcanzado')
    await new Promise((r) => setTimeout(r, 100))
  }
}

// Comprueba privacidad sin consultas anticipadas, seguimiento persistido, errores, edición y capturas Dirección A.
async function main() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  try {
    const f = await profileFixture(browser)
    const { page, social: s } = f
    await page.goto(base + '/user/ines_lee', { timeout: 120000 })
    await page
      .getByRole('button', { name: 'Solicitar seguimiento', exact: true })
      .waitFor({ timeout: 120000 })
    await page
      .getByText(
        'Sus lecturas, reseñas y listas están reservadas a seguidores aceptados. Solicita seguir esta cuenta para verlas.',
        { exact: true }
      )
      .waitFor()
    assert.equal(s.protectedReads, 0)

    s.failFollow = true
    await page
      .getByRole('button', { name: 'Solicitar seguimiento', exact: true })
      .click()
    await page
      .getByText('No pudimos actualizar el seguimiento. Vuelve a intentarlo.', {
        exact: true
      })
      .waitFor()
    s.failFollow = false
    await page
      .getByRole('button', { name: 'Solicitar seguimiento', exact: true })
      .click()
    await page
      .getByRole('button', { name: 'Cancelar solicitud', exact: true })
      .waitFor()
    assert.equal(s.protectedReads, 0)
    await page.reload()
    await page
      .getByRole('button', { name: 'Cancelar solicitud', exact: true })
      .waitFor()
    await page
      .getByRole('button', { name: 'Cancelar solicitud', exact: true })
      .click()
    await page
      .getByRole('button', { name: 'Solicitar seguimiento', exact: true })
      .waitFor()

    s.relation = 'accepted'
    await page.reload()
    await page.getByRole('button', { name: 'Siguiendo', exact: true }).waitFor()
    await page.getByText('Libros para volver', { exact: true }).waitFor()
    assert.ok(s.protectedReads > 0)

    await page.getByRole('button', { name: '12 Reseñas', exact: true }).click()
    s.relation = null
    await page.goBack()
    await page
      .getByRole('button', { name: 'Solicitar seguimiento', exact: true })
      .waitFor()
    assert.equal(
      await page.getByText('Libros para volver', { exact: true }).count(),
      0
    )

    s.relation = 'accepted'
    await page.reload()
    await page.getByRole('button', { name: 'Siguiendo', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Siguiendo', exact: true }).click()
    await page
      .getByRole('button', { name: 'Dejar de seguir', exact: true })
      .click()
    await page
      .getByRole('button', { name: 'Solicitar seguimiento', exact: true })
      .waitFor()
    assert.equal(
      await page.getByText('Libros para volver', { exact: true }).count(),
      0
    )

    s.target.is_private = false
    await page.goto(base + '/followers?username=user_preview&tab=followers')
    await page
      .getByRole('button', { name: 'Seguir', exact: true })
      .first()
      .waitFor()
    await page
      .getByRole('button', { name: 'Seguir', exact: true })
      .first()
      .click()
    await page
      .getByRole('button', { name: 'Siguiendo', exact: true })
      .first()
      .waitFor()

    s.target.is_private = true
    await page.goto(base + '/followers?username=ines_lee&tab=followers')
    s.relation = null
    await page.reload()
    await page.getByText('Cuenta privada', { exact: true }).waitFor()
    assert.equal(
      await page.getByRole('button', { name: 'Seguir', exact: true }).count(),
      0
    )

    await page.goto(base + '/profile')
    await page
      .getByText('Solicitudes de seguimiento', { exact: true })
      .waitFor()
    s.failResponse = true
    await page.getByRole('button', { name: 'Aceptar', exact: true }).click()
    await page
      .getByText(
        'No pudimos responder. La solicitud sigue aquí para reintentar.',
        { exact: true }
      )
      .waitFor()
    s.failResponse = false
    await page.getByRole('button', { name: 'Aceptar', exact: true }).click()
    await page
      .getByText('Solicitudes de seguimiento', { exact: true })
      .waitFor({ state: 'detached' })

    s.requests = [
      {
        follow_id: 'request-2',
        created_at: '2026-10-20T10:00:00Z',
        requester: s.target
      }
    ]
    await page.reload()
    await page.getByRole('button', { name: 'Rechazar', exact: true }).click()
    await page
      .getByText('Solicitudes de seguimiento', { exact: true })
      .waitFor({ state: 'detached' })
    assert.equal(f.state.profile.followers_count, 27)

    await page
      .getByRole('button', { name: 'Editar perfil', exact: true })
      .click()
    await page
      .getByRole('switch', { name: 'Cuenta privada', exact: true })
      .click()
    await page
      .getByRole('textbox', { name: 'Nombre', exact: true })
      .fill('Lucía de los libros')
    s.failSave = true
    await page
      .getByRole('button', { name: 'Guardar cambios', exact: true })
      .click()
    await page.getByRole('textbox', { name: 'Nombre', exact: true }).waitFor()
    await eventually(() =>
      s.calls.some((c) => c.name === 'users' && c.method === 'PATCH')
    )
    s.failSave = false
    await page
      .getByRole('button', { name: 'Guardar cambios', exact: true })
      .click()
    await page
      .getByRole('textbox', { name: 'Nombre', exact: true })
      .waitFor({ state: 'detached' })
    assert.equal(f.state.profile.display_name, 'Lucía de los libros')
    assert.equal(f.state.profile.is_private, false)

    s.missing = true
    await page.goto(base + '/user/ines_lee')
    await page.getByText('Perfil no disponible', { exact: true }).waitFor()
    await f.context.close()

    // Evidencia visual Dirección A (8 capturas en luz/oscuro y 375/1440).
    for (const [width, height, theme, name] of [
      [375, 812, 'light', 'profile-375-light'],
      [375, 812, 'dark', 'profile-375-dark'],
      [1440, 900, 'light', 'profile-1440-light'],
      [1440, 900, 'dark', 'profile-1440-dark']
    ]) {
      const cap = await profileFixture(browser, width, height)
      await cap.page.emulateMedia({
        colorScheme: theme,
        reducedMotion: 'reduce'
      })
      await cap.page.goto(base + '/profile')
      await cap.page.getByText('Lucía Serrano', { exact: true }).waitFor()
      await cap.page
        .getByText('Libros para volver', { exact: true })
        .first()
        .waitFor()
      await capturePreview(cap.page, width, theme, name)
      await cap.context.close()
    }

    for (const [width, height, name] of [
      [375, 812, 'public-profile-375-light'],
      [1440, 900, 'public-profile-1440-light']
    ]) {
      const cap = await profileFixture(browser, width, height)
      cap.social.target.is_private = false
      cap.social.relation = 'accepted'
      await cap.page.emulateMedia({
        colorScheme: 'light',
        reducedMotion: 'reduce'
      })
      await cap.page.goto(base + '/user/ines_lee')
      await cap.page.getByText('Inés Molina', { exact: true }).waitFor()
      await cap.page
        .getByRole('button', { name: 'Enviar mensaje', exact: true })
        .waitFor()
      await capturePreview(cap.page, width, 'light', name)
      await cap.context.close()
    }

    {
      const cap = await profileFixture(browser, 1440, 900)
      await cap.page.emulateMedia({
        colorScheme: 'light',
        reducedMotion: 'reduce'
      })
      await cap.page.goto(base + '/edit-profile')
      await cap.page
        .getByRole('textbox', { name: 'Nombre', exact: true })
        .waitFor()
      await capturePreview(cap.page, 1440, 'light', 'edit-profile-1440-light')
      await cap.context.close()
    }

    {
      const cap = await profileFixture(browser, 1440, 900)
      cap.social.target.is_private = false
      await cap.page.emulateMedia({
        colorScheme: 'light',
        reducedMotion: 'reduce'
      })
      await cap.page.goto(
        base + '/followers?username=user_preview&tab=followers'
      )
      await cap.page.getByText('Inés Molina', { exact: true }).waitFor()
      await capturePreview(cap.page, 1440, 'light', 'followers-1440-light')
      await cap.context.close()
    }

    assert.deepEqual(errors, [])
    console.log(
      'Perfil: privacidad, seguimiento/cancelación, solicitudes, errores, edición y 8 capturas Dirección A verificadas.'
    )
  } finally {
    await browser.close()
  }
}

main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
