// Projectpagina, en de opening van Studio, Journaal en Shop: alles volgt de scroll, niets beweegt vanzelf.
{
  const $ = s => document.querySelector(s)
  const open = $('.open'), kop = $('.open header'), hoofd = $('.hoofd'), wissel = $('.wissel'), na = $('.na')
  const strook = $('.strook'), rol = $('.rol'), verhaal = $('.schuif')
  const gezicht = $('.portret img')
  const oud = $('.wissel .v'), nieuw = $('.wissel .n')
  document.querySelectorAll('.open .rg,.kopstuk .rg,.staand .rg').forEach(e => requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('in'))))

  let H, marge, begin, lang
  function meet() {
    H = open.firstElementChild.offsetHeight
    marge = parseFloat(getComputedStyle(kop).paddingLeft)
    begin = klem(kop.offsetHeight + 44, H * .5, H * .8)
    if (!rol) return
    lang = Math.max(0, rol.offsetWidth - document.documentElement.clientWidth)
    strook.style.setProperty('--lang', lang + 'px')
    // zo lang als de strook breed is, plus één scherm waarin het verhaal eroverheen schuift
    strook.style.height = lang + 2.2 * H + 'px'
  }

  if (open && !RUST) {
    lus((y, W) => {
      const h = zacht(klem(y / (H * 1.1)))
      hoofd.style.clipPath = `inset(${begin * (1 - h)}px ${marge * (1 - h)}px 0 round ${6 * (1 - h)}px)`
      // portret: de foto komt met de scroll omhoog, zodat het gezicht meteen in beeld staat
      if (gezicht) gezicht.style.transform = `translateY(${begin * (1 - h) * .8}px)`
      kop.style.transform = `translateY(${-h * begin * .35}px)`
      if (wissel) {
        const t = klem((y - wissel.offsetTop - H * .15) / (H * 1.15))
        na.style.clipPath = `inset(0 0 0 ${(1 - t) * 100}%)`
        oud.style.opacity = 1 - klem((t - .5) * 4)
        nieuw.style.opacity = klem((t - .25) * 4)
      }
      if (rol && !SCROLLCSS) rol.style.transform = `translateX(${-klem(y - strook.offsetTop, 0, lang)}px)`
      if (verhaal) schuif(verhaal, y, H)
    })
    new ResizeObserver(() => { meet(); dispatchEvent(new Event('scroll')) }).observe(rol || open)
    addEventListener('resize', meet)
    meet()
  }
}
