// This form has no URL parameters, native form field names or persistent storage.
export function setupAddressSearch(locate) {
  const $ = (id) => document.getElementById(id)
  const dialog = $('addressDialog')
  const form = $('addressForm')
  const street = $('mapStreet')
  const city = $('mapCity')
  const zip = $('mapZip')
  const submit = $('addressSubmit')
  const choices = $('mapChoices')
  const note = $('suggestNote')
  const error = $('addressError')
  let timer, suggestion, search, chosen

  function clearSuggestions() {
    clearTimeout(timer)
    suggestion?.abort()
    choices.replaceChildren()
    note.textContent = ''
  }

  function resetSearch() {
    search?.abort()
    search = null
    submit.disabled = false
    submit.textContent = 'Find feeder and substation'
    error.hidden = true
  }

  const post = (url, data, signal) =>
    fetch(url, {
      method: 'POST',
      cache: 'no-store',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal,
    })

  async function suggest(value) {
    suggestion = new AbortController()
    const { signal } = suggestion
    note.textContent = 'Finding addresses…'
    try {
      const response = await post('/api/suggest', { street: value }, signal)
      if (!response.ok) throw Error()
      const { suggestions } = await response.json()
      if (signal.aborted) return
      note.textContent = suggestions.length
        ? 'Choose a match or enter the city and ZIP yourself.'
        : 'Enter the city and ZIP below.'
      for (const item of suggestions) {
        const choice = document.createElement('button')
        choice.type = 'button'
        choice.textContent = item.street + ', ' + item.city + ', WA ' + item.zip
        choice.onclick = () => {
          street.value = item.street
          city.value = item.city
          zip.value = item.zip
          chosen = item
          clearSuggestions()
          submit.focus()
        }
        choices.append(choice)
      }
    } catch {
      if (!signal.aborted) note.textContent = 'Suggestions unavailable. Enter your city and ZIP below.'
    }
  }

  function queueSuggestions() {
    clearSuggestions()
    if (!$('suggestOn').checked) return
    const value = street.value
      .split(/[#,]/, 1)[0]
      .replace(/\s+(?:apt|apartment|unit|suite|ste)\b.*$/i, '')
      .trim()
      .replace(/\s+/g, ' ')
    if (value.length >= 7 && /^\d/.test(value)) timer = setTimeout(() => suggest(value), 420)
  }

  $('addressOpen').disabled = false
  $('addressOpen').onclick = () => dialog.showModal()
  $('addressClose').onclick = () => dialog.close()
  dialog.onclose = () => {
    resetSearch()
    clearSuggestions()
    street.value = city.value = zip.value = ''
    chosen = null
  }
  $('suggestOn').onchange = queueSuggestions
  for (const field of [street, city, zip])
    field.oninput = () => {
      resetSearch()
      clearSuggestions()
      if (field !== street) {
        chosen = null
        return
      }
      if (chosen && street.value !== chosen.street) {
        city.value = zip.value = ''
        chosen = null
      }
      queueSuggestions()
    }
  street.onkeydown = (event) => {
    if (event.key === 'ArrowDown' && choices.firstChild) {
      event.preventDefault()
      choices.firstChild.focus()
    }
  }
  form.onsubmit = async (event) => {
    event.preventDefault()
    if (search) return
    clearSuggestions()
    const address = {
      street: street.value
        .trim()
        .replace(/\s+/g, ' ')
        .replace(
          /(?:,\s*|\s+)(?:(?:apt|apartment|unit|suite|ste)\.?(?:\s+#?\s*|#\s*)|#\s*)[a-z0-9-]+\s*$/i,
          '',
        )
        .trim(),
      city: city.value.trim(),
      zip: zip.value.slice(0, 5),
    }
    if (!address.street || !address.city) {
      error.textContent = 'Enter your street address and city.'
      error.hidden = false
      return
    }
    search = new AbortController()
    const { signal } = search
    const request = search
    const timeout = setTimeout(() => request.abort(), 12500)
    error.hidden = true
    submit.disabled = true
    submit.textContent = 'Finding address…'
    try {
      const response = await post('/api/map-lookup', address, signal)
      const data = await response.json()
      if (signal.aborted || !dialog.open) return
      if (!response.ok || !data.point || !data.county) {
        error.textContent = data.error || 'Check your address and try again.'
        error.hidden = false
        return
      }
      dialog.close()
      locate({ ...data.point, county: data.county })
    } catch {
      if (search?.signal === signal && dialog.open) {
        error.textContent = 'Address lookup is unavailable. Check your connection and try again.'
        error.hidden = false
      }
    } finally {
      clearTimeout(timeout)
      if (search?.signal === signal) {
        search = null
        submit.disabled = false
        submit.textContent = 'Find feeder and substation'
      }
    }
  }
}
