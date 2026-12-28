// Shop: de cadeaubon groeit met de scroll van kaart tot vol beeld.
{
  const bon = document.querySelector('.bon'), kaart = bon.querySelector('.kaart')
  const voor = bon.querySelector('.voor'), binnen = bon.querySelector('.binnen')
  if (!RUST) lus((y, W, H) => {
    const ver = klem((y - bon.offsetTop + H * .1) / (H * 1.05)), t = 1 - zacht(ver), smal = W < 768
    // de kaart houdt de verhouding van een echte kaart
    const b = Math.min(W * (smal ? .76 : .44), H * .9), h = b / 1.6
    kaart.style.clipPath = `inset(${t * (H - h) / 2}px ${t * (W - b) / 2}px round ${16 * t}px)`
    voor.style.opacity = 1 - klem(ver * 3.2 - .5)
    const in_ = klem((ver - .6) * 3.2)
    binnen.style.opacity = in_
    binnen.style.transform = `translateY(${(1 - in_) * 30}px)`
    binnen.inert = in_ < .5
  })
}
