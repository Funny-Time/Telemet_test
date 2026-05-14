# API-часть: отправка текстового сообщения в Matrix

---

## 1. Структура запроса на отправку сообщения

### Endpoint

```
PUT /_matrix/client/v3/rooms/{roomId}/send/m.room.message/{txnId}
```

- `{roomId}` — идентификатор комнаты (например, `!abcdef1234:matrix.org`)
- `m.room.message` — тип события (фиксированный для текстовых сообщений)
- `{txnId}` — уникальный идентификатор транзакции, генерируемый клиентом (например, `m1715698000000.0`). Используется для обеспечения идемпотентности.

### Заголовки

| `Authorization` | `Bearer <access_token>`
| `Content-Type` | `application/json`

`access_token` получается при логине через `POST /_matrix/client/v3/login`.

### Тело запроса (Body)

```json
{
  "msgtype": "m.text",
  "body": "Hello!"
}
```

**Ключевые поля:**
- `msgtype` — тип сообщения. Для обычного текста: `"m.text"`.
- `body` — текст сообщения. Строка, может содержать Unicode-символы.

---

## 2. Ожидаемые ответы сервера

### Успешная отправка — HTTP 200

```json
{
  "event_id": "$aGlobal3v3ntId:matrix.org"
}
```

- `event_id` — уникальный идентификатор события. Это минимально необходимое поле для клиента, чтобы считать, что сообщение принято сервером. Клиент использует `event_id` для отслеживания статуса доставки и синхронизации ленты.

### Несуществующая комната — HTTP 404

```json
{
  "errcode": "M_NOT_FOUND",
  "error": "Room not found."
}
```
Этот ответ можно возвращать так же в случае, если комната есть, но к ней нет доступа, чтобы не раскрывать информацию.

### Невалидный или отсутствующий токен — HTTP 401

**Невалидный/истёкший токен:**
```json
{
  "errcode": "M_UNKNOWN_TOKEN",
  "error": "Unknown access token.",
  "soft_logout": true
}
```

**Отсутствующий заголовок Authorization:**
```json
{
  "errcode": "M_MISSING_TOKEN",
  "error": "Missing access token."
}
```
---

## 3. Проверка идемпотентности (txnId)

### Подход к проверке

Идемпотентность гарантирует, что повторный запрос с тем же `txnId` в ту же комнату от того же пользователя не создаёт дубликат сообщения. Проверка состоит из трёх шагов:

**Шаг 1. Первый запрос:**
```
PUT /_matrix/client/v3/rooms/{roomId}/send/m.room.message/test_txn_42
Authorization: Bearer <token>
Content-Type: application/json

{"msgtype": "m.text", "body": "Check message"}
```
Фиксируем `event_id` из ответа (например, `"$abc123:matrix.org"`).

**Шаг 2. Повторный запрос (тот же txnId, тот же roomId, то же тело):**
```
PUT /_matrix/client/v3/rooms/{roomId}/send/m.room.message/test_txn_42
Authorization: Bearer <token>
Content-Type: application/json

{"msgtype": "m.text", "body": "Check message"}
```
Проверки:
- HTTP-код ответа: 200
- `event_id` в ответе совпадает с полученным при первом запросе.
- в ленте одно сообщение

**Шаг 3. Повторный запрос (тот же txnId, тот же roomId) с другим телом:**
```
PUT /_matrix/client/v3/rooms/{roomId}/send/m.room.message/test_txn_42
Authorization: Bearer <token>
Content-Type: application/json

{"msgtype": "m.text", "body": "Message2"}
```
Проверки:
- HTTP-код ответа: 200
- `event_id` в ответе совпадает с полученным при первом запросе.
- в ленте одно первое сообщение

**Шаг 4. Повторный запрос с другим `txnId` и первоначальным текстом сообщения:**
```
PUT /_matrix/client/v3/rooms/{roomId}/send/m.room.message/test_txn_99
Authorization: Bearer <token>
Content-Type: application/json

{"msgtype": "m.text", "body": "Check message"}
```
Проверки:
- HTTP-код ответа: 200
- новый `event_id` в ответе
- в ленте два сообщение

**Шаг 5. Повторный запрос с изначальным `txnId` и первоначальным текстом сообщения спустя 24 часа:**
```
PUT /_matrix/client/v3/rooms/{roomId}/send/m.room.message/test_txn_42
Authorization: Bearer <token>
Content-Type: application/json

{"msgtype": "m.text", "body": "Check message"}
```
Проверки:
- HTTP-код ответа: 200
- новый `event_id` в ответе
- в ленте два сообщение