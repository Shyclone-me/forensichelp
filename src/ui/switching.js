'use strict'
$('toggle').onclick = () => document.body.classList.toggle('fold')
$('screen').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
$('cases').onchange = async (e) => {
  if (e.target.value === 'new') {
    const name = prompt('Case name')?.trim()
    if (!name) return menus()
    const c = fresh(name)
    await commitCase(c, 'Created case', c.id, c.captures[0].id, true)
    return load(c.id)
  }
  await load(e.target.value)
}
$('capture').onchange = async (e) => {
  if (e.target.value === 'new') {
    const name = prompt('Capture identifier')?.trim()
    if (!name) return menus()
    if (C.captures.some((x) => x.name === name)) {
      notice('Choose a distinct capture identifier.')
      return menus()
    }
    const machine = capture().machine
    cap = uuid()
    C.captures.push({ id: cap, name, machine })
    await persist('Created capture', cap)
  } else cap = e.target.value
  focusId = null
  await refresh(0)
}
