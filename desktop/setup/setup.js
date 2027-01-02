const $ = (id) => document.getElementById(id)

function render({ connecting, error, saved }) {
  $('connecting').hidden = !connecting
  $('setup').hidden = connecting
  $('error').hidden = !error
  $('error').textContent = error ?? ''
  $('retry').hidden = !saved
}

$('form').addEventListener('submit', (e) => {
  e.preventDefault()
  // Se acepta la línea entera del .env, con MONGODB_URI= y comillas
  const uri = $('uri')
    .value.trim()
    .replace(/^MONGODB_URI\s*=\s*/, '')
    .replace(/^(["'])(.*)\1$/, '$2')
  window.pulsso.connect(uri)
})
$('retry').addEventListener('click', () => window.pulsso.connect())

window.pulsso.onState(render)
window.pulsso.state().then(render)
