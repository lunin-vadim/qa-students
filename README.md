# QA Students: курс по тестированию

Учебный проект курса «Онбординг тестировщика». Внутри:

- **`app/`** — сайт отеля «Тестовый берег»: форма бронирования, страница для персонала и REST API в стиле Restful Booker. Версия 1.4.0 со стенда test поставляется готовой сборкой `app/build/stand-1.4.0.js`, как это бывает на проекте: в ней есть баги — их и предстоит найти.
- **`tests/`** — автотесты на Playwright и TypeScript: API и UI.
- **`docs/`** — требования, чек-листы, тест-кейсы, шаблон баг-репорта, описание стендов.
- **`lessons/`** — тексты 12 лекций.

## Быстрый старт

Нужен [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
git clone https://github.com/lunin-vadim/qa-students.git
cd qa-students
docker compose up --build
```

Откроются два стенда:

| Стенд | Адрес | Версия |
|---|---|---|
| test | http://localhost:3000 | 1.4.0 — тестируем здесь |
| stage | http://localhost:3001 | 1.4.1 — после фиксов, для ретеста |

Логины для страницы «Для персонала»: `admin / password123` и `guest / guest123`.
Подробнее — в [docs/environments.md](docs/environments.md).

### Без Docker

Нужен Node.js 20 или новее.

```bash
cd app
npm install
npm start            # test, версия с багами, порт 3000
PORT=3001 npm run start:fixed   # stage, версия после фиксов, порт 3001
```

## Автотесты

```bash
cd tests
npm install
npx playwright install chromium
npm test             # все тесты на стенде test
npm run test:stage   # все тесты на стенде stage
npm run report       # открыть HTML-отчёт
```

На stage все тесты зелёные. На test часть тестов падает — каждое падение указывает на баг. Разобрать, что упало и почему, — задание к лекции 10.

## Как устроен API

Описание — в [app/openapi.yaml](app/openapi.yaml). Коротко:

| Метод | Адрес | Что делает |
|---|---|---|
| GET | /ping | Сервис жив |
| POST | /auth | Токен по логину и паролю |
| GET | /price | Расчёт цены по датам и клубу |
| GET | /booking | Список броней, фильтр ?firstname= и ?lastname= |
| GET | /booking/{id} | Одна бронь |
| POST | /booking | Создать бронь |
| PUT, PATCH | /booking/{id} | Изменить бронь (нужен токен) |
| DELETE | /booking/{id} | Отменить бронь (нужен токен) |

## Для студентов

Ищи баги как тестировщик: через интерфейс, DevTools, Postman и требования. Исходников версии 1.4.0 в репозитории нет — только сборка, как у настоящего тестировщика, которому выкатили релиз на стенд. Код в `app/src` — это версия 1.4.1 после фиксов, она крутится на stage.
