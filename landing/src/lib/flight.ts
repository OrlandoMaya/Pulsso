/** Estado compartido entre la página (scroll y botones) y la escena 3D. */
export const flight = {
  /** Escena actual con decimales: 0 llegada … 4 contacto */
  scene: 0,
  /** Proyecto elegido */
  project: 0,
  /** Caída hacia el púlsar al pulsar «Entrar»: 0 a 1 */
  dive: 0,
}
