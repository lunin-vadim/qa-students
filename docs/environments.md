# Стенды, доступы и данные

## Стенды

| Стенд | Адрес | Версия | Что это |
|---|---|---|---|
| test | http://localhost:3000 | 1.4.0 | Версия, которую тестируем. В ней есть баги |
| stage | http://localhost:3001 | 1.4.1 | Версия после фиксов разработчиков. Здесь делаем ретест |

Версию видно в подвале сайта, в ответе GET /version и в заголовке каждого ответа `X-App-Version`.

## Облачные стенды

Те же две версии развёрнуты на Render: test — https://qa-students-test.onrender.com, stage — https://qa-students-stage.onrender.com. Стенды общие для всех, засыпают после 15 минут простоя (брони при этом возвращаются к исходным) и сбрасывают данные раз в сутки. Настройки — в `render.yaml`.

## Учётные записи

| Логин | Пароль | Роль |
|---|---|---|
| admin | password123 (в облаке — свой пароль у преподавателя) | Персонал: видит и отменяет любые брони |
| guest | guest123 | Гость: отменяет только свои брони |

## Тестовые данные

При запуске в системе три брони: Ольга Петрова, Игорь Смирнов, Анна Ли.
Данные хранятся в памяти и пропадают при перезапуске контейнера.

Вернуть данные к исходным без перезапуска:

```bash
TOKEN=$(curl -s -X POST localhost:3000/auth -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"password123"}' | sed 's/.*"token":"\([^"]*\)".*/\1/')
curl -X POST localhost:3000/admin/reset -H "Authorization: Bearer $TOKEN"
```

## Логи

```bash
docker compose logs -f test
docker compose logs -f stage
```

## Swagger

Описание API лежит в `app/openapi.yaml`. Открыть его удобно в https://editor.swagger.io (File → Import file) или импортировать в Postman (Import → файл).
Помни из лекции 6: документация тоже может врать.
