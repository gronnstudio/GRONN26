// Journaal: het kader volgt het stuk in het midden van het scherm, of dat onder de muis.
{
  const kader = document.querySelector('.kader'), rijen = [...document.querySelectorAll('.lijst li')]
  const knoppen = [...document.querySelectorAll('.filter button')]
  let nu
  function toon(li) {
    if (!li || li === nu || !kader.offsetWidth) return
    nu = li
    const bron = li.querySelector('img'), src = bron.getAttribute('src')
    let img = kader.querySelector(`img[src="${src}"]`)
    if (!img) { img = new Image(); img.alt = ''; img.src = src; img.style.objectPosition = bron.style.objectPosition; kader.append(img) }
    img.decode().catch(() => {}).then(() => {
      if (nu !== li) return
      kader.querySelectorAll('.aan').forEach(i => i !== img && i.classList.remove('aan'))
      img.classList.add('aan')
    })
  }
  lus((y, W, H) => {
    let best, d = Infinity
    for (const li of rijen) {
      if (li.hidden) continue
      const b = li.getBoundingClientRect(), a = Math.abs((b.top + b.bottom) / 2 - H * .45)
      if (a < d) { d = a; best = li }
    }
    toon(best)
  })
  rijen.forEach(li => {
    li.addEventListener('pointerenter', e => e.pointerType === 'mouse' && toon(li))
    li.addEventListener('focusin', () => toon(li))
  })
  knoppen.forEach(k => k.addEventListener('click', () => {
    knoppen.forEach(b => b.setAttribute('aria-pressed', b === k))
    rijen.forEach(li => { li.hidden = k.value && li.dataset.thema !== k.value })
    dispatchEvent(new Event('scroll'))
  }))
}
