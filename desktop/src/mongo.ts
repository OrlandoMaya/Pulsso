/** Devuelve qué tiene de malo la cadena de conexión, o null si se ve bien */
export function checkUri(uri: string): string | null {
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) return 'Debe empezar por mongodb+srv:// o mongodb://'
  if (/[<>]/.test(uri)) return 'Cambia <usuario> y <password> por los de tu base de datos.'
  // Sin nombre, Mongo usa la base "test" y la cuenta parecería vacía
  const db = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]+)/)?.[1]
  if (!db) return 'Falta el nombre de la base después de .mongodb.net/ (normalmente, pulsso).'
  return null
}

/** Traduce los fallos habituales de Mongo a algo que se pueda arreglar */
export function explainError(message: string): string {
  if (/auth/i.test(message)) return 'El usuario o la contraseña de la base de datos no son correctos.'
  if (/ENOTFOUND|EAI_AGAIN|ETIMEOUT|querySrv|ESERVFAIL/i.test(message))
    return 'No se encontró el servidor. Revisa tu conexión a internet y la dirección.'
  if (/whitelist|ECONNREFUSED|timed out|ServerSelection|tlsv1 alert|SSL/i.test(message))
    return 'La base no responde. En Atlas, entra a Network Access y permite la IP de este equipo.'
  return message
}
