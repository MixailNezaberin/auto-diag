const segment = (value: string, name: string) => {
  if (!value.trim() || value.length > 256)
    throw new Error(`Параметр ${name} должен содержать от 1 до 256 символов`)
  return encodeURIComponent(value)
}

export function partitionKey(scope: string, collection: string) {
  return `SCOPE#${segment(scope, 'scope')}#COLLECTION#${segment(collection, 'collection')}`
}

export function itemKey(id: string) {
  return `ITEM#${segment(id, 'id')}`
}

export function encodeCursor(sk: string) {
  return Buffer.from(sk).toString('base64url')
}

export function decodeCursor(cursor: string) {
  const decoded = Buffer.from(cursor, 'base64url').toString('utf8')
  if (!decoded.startsWith('ITEM#') || decoded.length > 3_000 || encodeCursor(decoded) !== cursor) {
    throw new Error('Некорректный курсор пагинации')
  }
  return decoded
}
