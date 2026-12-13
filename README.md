# 🎛 Т-мобайл: Генератор событий

[![Status](https://img.shields.io/badge/Status-Готово-green)]()
[![Java](https://img.shields.io/badge/Java-26-blue)]()
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.1.1-green)]()
[![React](https://img.shields.io/badge/React-19-61dafb)]()
[![Kafka](https://img.shields.io/badge/Kafka-Event%20Producer-black)]()

> Сервис генерации синтетических событий потребления для экосистемы Т-мобайл. Публикует события в Kafka, управляет глобальными виртуальными часами и предоставляет React-админ-панель для демонстрации работы бэкенда без реального мобильного трафика.

---

## 🔗 Экосистема проекта

Генератор - один из сервисов распределённой архитектуры. Связанные репозитории команды:

| Репозиторий                                                                 | Описание                                 | Ответственный  |     Статус      |
| :-------------------------------------------------------------------------- | :--------------------------------------- | :------------: | :-------------: |
| 🔗 [android-app](https://github.com/pomidorchik03/ishitr-t-mobile-android)  | Мобильное приложение (Android)           | @pomidorchik03 | 🟡 В разработке |
| 🔗 [backend](https://github.com/Razil131/ishitr-t-mobile-backend)           | Основной микросервис управления тарифами |   @Razil131    | 🟡 В разработке |
| 🔗 [generator](https://github.com/Razil131/ishitr-t-mobile-generator)       | Генератор событий потребления            |   @Razil131    |    🟢 Готово    |
| 🔗 [docs](https://github.com/shedoesacase/ishitr-t-mobile-docs)             | Документация и аналитика                 | @shedoesacase  | 🟡 В разработке |
| 🔗 [tests](https://github.com/Zandaru117/ishitr-t-mobile-tests)             | Тестирование                             |  @Zandaru117   | 🟡 В разработке |

---

## 🧩 Возможности

- ✅ **Фоновая генерация** - `SIMPLE` (постоянный объём) и `REALISTIC` (профили `STANDARD` и `TRIP`) для трафика и минут.
- ✅ **Массовый запуск** - старт генерации для всех активных пользователей бэкенда с пропуском уже запущенных задач.
- ⚠️ **Остановка** - только по пользователю и типу ресурса (`/events/background/user/stop`); эндпоинта массовой остановки нет.
- ✅ **Мгновенные действия** - разовое списание ресурса, отправка запоздалого события (`hours_ago`) и дубликаты одного `event_id` (проверка BR-04).
- ✅ **Аномалии** - всплеск потребления **15–50%** от значения лимита (`limit_value`) за 6 виртуальных часов.
- ✅ **Виртуальные часы** - глобальное ускорение (**1…1 000 000×**), пауза, продолжение и сброс; состояние транслируется в бэкенд через Kafka.
- ✅ **React-админ-панель** - дашборд, эмуляция событий, управление временем и тарифами.
- ✅ **Прокси к бэкенду** - пользователи, группы и лимиты без прямого доступа из браузера, а также чтение/создание/удаление тарифов.

---

## 🛠 Стек

| Слой       | Технологии                                                        |
| :--------- | :---------------------------------------------------------------- |
| Платформа  | Java 26 (toolchain), Spring Boot 4.1.1                            |
| Web        | Spring WebMVC, Bean Validation                                    |
| Интеграция | Spring Kafka (producer), RestTemplate для запросов к бэкенду      |
| Фронтенд   | React 19, TypeScript 5.7, Vite 6.1, `clsx`, `lucide-react`         |
| Сборка     | Gradle (wrapper), Lombok, Spring Boot DevTools                     |

---

## 🚀 Быстрый старт

### Требования

- **JDK 26** (toolchain настроен в Gradle).
- **Node.js 20+** - только для сборки админ-панели.
- **Kafka** и запущенный **backend** - источник активных пользователей.

### Запуск через Docker Compose бэкенда

Самый простой путь - из репозитория `backend`, где compose-файл уже содержит сервис генератора:

```bash
cd ishitr-t-mobile-backend
docker compose up -d generator
```

Генератор будет доступен на http://localhost:8082, админ-панель - на том же адресе (`/`). Внутри контейнера Kafka и бэкенд адресуются через `SPRING_KAFKA_BOOTSTRAP_SERVERS=kafka:29092` и `BACKEND_API_BASE_URL=http://host.docker.internal:8080`. API-ключ и `JWT_SECRET` для обращений к Backend Core API подставляются из `backend/.env` (`GENERATOR_API_KEY=...`, `JWT_SECRET=...`) - без них контейнер не стартует.

### Локальный запуск

```bash
cd ishitr-t-mobile-generator

# 1. Kafka должна быть запущена (см. backend/docker-compose.yml)
# 2. Backend должен быть доступен на http://localhost:8080
# 3. Обязательный API-ключ (для локальной работы подойдёт любой непустой)

.\gradlew.bat bootRun      # Windows
./gradlew bootRun          # Linux / macOS
```

### Сборка админ-панели

Vite собирает SPA сразу в classpath приложения:

```bash
cd generator/frontend
npm install
npm run build
```

> ⚠️ `build.outDir` указывает на `../src/main/resources/static`, а `emptyOutDir: true` очищает директорию перед сборкой. После `npm run build` пересоберите JAR или перезапустите `bootRun`.

Режим разработки фронтенда:

```bash
cd generator/frontend
npm run dev
```

Dev-сервер поднимается на http://localhost:3000 и проксирует `/api` на `http://localhost:8082`.

---

## ⚙️ Конфигурация

| Переменная / свойство               | По умолчанию              | Назначение                                         |
| :---------------------------------- | :------------------------ | :------------------------------------------------- |
| `SPRING_KAFKA_BOOTSTRAP_SERVERS`    | `localhost:9092`          | Адрес Kafka                                         |
| `BACKEND_API_BASE_URL`              | `http://localhost:8080`   | Базовый URL backend API                             |
| `GENERATOR_API_KEY`                 | - (обязательна)           | API-ключ для заголовка `X-API-Key`; без неё приложение не стартует |
| `JWT_SECRET`                        | значение из `backend/.env` | Общий с бэкендом секрет HS256 для сервисного JWT generator→backend; без него приложение не стартует |
| `BACKEND_API_SERVICE_USER_ID`       | `1`                       | `user_id` в сервисном JWT (пользователь из сид-данных) |
| `BACKEND_API_SERVICE_ROLE`          | `ADMIN`                   | `role` в сервисном JWT |
| `generator.timezone`                | `Europe/Moscow`           | Часовой пояс виртуального времени                   |
| `generator.thread-pool-size`        | `10`                      | Размер пула планировщика                            |
| `generator.traffic-base-amount-in-gb` | `0.1`                   | Объём трафика за тик в режиме `SIMPLE`              |
| `generator.minutes-base-amount`     | `20`                      | Объём минут за тик в режиме `SIMPLE`                |
| `generator.trip-daily-traffic-min-mb` / `max-mb` | `20` / `50`   | Целевой дневной трафик профиля `TRIP`               |
| `generator.trip-event-min-mb` / `max-mb` | `1` / `5`            | Размер одного события в `TRIP`                      |
| `generator.trip-min-events-in-burst` / `max` | `1` / `4`      | Количество событий в серии `TRIP`                   |
| `generator.trip-delay-min-minutes` / `max` | `2` / `5`       | Задержка отправки событий `TRIP` (мин.)             |
| `VITE_API_BASE_URL`                 | `/api/v1/generator`       | Базовый URL API для админ-панели (`frontend/.env`)  |
| `VITE_GENERATOR_API_KEY`            | - (не задан)              | API-ключ по умолчанию для панели; иначе ключ вводится в UI и хранится в `localStorage` |

---

## 🔌 API

### Проверка состояния

| Метод | Путь     | Описание                              |
| :---- | :------- | :------------------------------------ |
| GET   | `/health` | Liveness-проверка (без `X-API-Key`)   |
| GET   | `/ready`  | Readiness-проверка (без `X-API-Key`)  |

### Управление генерацией - `/api/v1/generator`

| Метод | Путь                              | Описание                                    |
| :---- | :-------------------------------- | :------------------------------------------ |
| POST  | `/events/background/user/start`   | Запуск фоновой генерации для пользователя   |
| POST  | `/events/background/user/stop`    | Остановка генерации пользователя            |
| POST  | `/events/background/all/start`    | Массовый запуск для всех активных пользователей |
| GET   | `/events/background/status`       | Список активных задач                       |
| POST  | `/events/instant-deduct`          | Мгновенное списание ресурса                 |
| POST  | `/events/duplicate`               | Повторная публикация одного `event_id` (`repeat_count` 2…50) |
| POST  | `/events/anomaly/user/start`      | Запуск аномалии                             |
| POST  | `/events/anomaly/user/stop`       | Остановка аномалии                          |
| POST  | `/events/delayed`                 | Запоздалое событие (`hours_ago` часов назад) |
| GET   | `/time`                           | Текущее виртуальное время и множитель       |
| POST  | `/time/accelerate`                | Ускорение времени (`multiplier` 1…1 000 000) |
| POST  | `/time/pause`                     | Пауза виртуального времени                  |
| POST  | `/time/resume`                    | Продолжение после паузы                     |
| POST  | `/time/reset`                     | Сброс времени и множителя                   |

**Параметры генерации:** `user_id`, `resource_type` (`TRAFFIC` | `MINUTES`), `mode` (`SIMPLE` | `REALISTIC`), `profile_type` (`STANDARD` | `TRIP`), `interval_seconds`. Профиль `TRIP` учитывается только в `REALISTIC`; `TRIP` для `MINUTES` отклоняется с **400**. Если `interval_seconds` не передан, используется **60** секунд.

### Как ходит админ-панель

Отдельного «плоского» API для SPA нет: панель обращается к тем же `/api/v1/generator/**` и к прокси `/api/v1/**` (пользователи, группы, тарифы) и сама добавляет заголовок `X-API-Key`.

Статус виртуальных часов панель берёт из `GET /api/v1/generator/time` (поле `virtual_time`/`multiplier`/`is_paused`).

### Прокси к бэкенду - `/api/v1`

`GET /users`, `GET /groups`, `GET /groups/{groupId}/limits`, `GET /tariffs`, `POST /tariffs`, `DELETE /tariffs/{id}` - проксируются на `backend.api.base-url`. При недоступности бэкенда возвращается **502**; для `GET /groups/{groupId}/limits` и `DELETE /tariffs/{id}` HTTP-статус ошибки бэкенда пробрасывается как есть.

Каждый исходящий запрос к Backend Core API автоматически получает заголовок `Authorization: Bearer <service JWT>` (см. [Аутентификация](#-аутентификация)); бэкенд требует его на всех эндпоинтах, кроме `/api/v1/auth/*` и `/api/v1/health`.

---

## 🔐 Аутентификация

Все эндпоинты `/api/**` — управление генерацией и прокси к бэкенду — защищены общим ключом. Ключ передаётся в заголовке `X-API-Key` и задаётся переменной окружения `GENERATOR_API_KEY`.

- Без ключа приложение **не стартует**: `IllegalStateException: GENERATOR_API_KEY environment variable is not set`.
- Публичные пути без ключа: `/health`, `/ready` и статика SPA (`/`, `/index.html`, `/assets/**`).
- Ошибки: **401** `UNAUTHORIZED` (заголовок отсутствует или пуст), **403** `FORBIDDEN` (ключ не совпадает) в формате `ErrorResponse` (`error_code`, `message`, `timestamp`, `trace_id`).
- Админ-панель при первом запросе показывает модалку ввода ключа и хранит его в `localStorage` (ключ `generator_api_key`).

```bash
curl -H "X-API-Key: dev-key" http://localhost:8082/api/v1/generator/time
```

### Исходящие запросы к Backend Core API

GENERATOR_API_KEY защищает только API генератора и не подходит для бэкенда (п. 6.4 архитектуры). Для запросов generator→backend используется отдельный **сервисный JWT**: `BackendServiceTokenProvider` подписывает его HS256 общим с бэкендом `JWT_SECRET` и проставляет claims `user_id` (по умолчанию `1`) и `role` (по умолчанию `ADMIN`), а `BackendAuthInterceptor` добавляет `Authorization: Bearer ...` ко всем вызовам через `RestTemplate` - прокси `/api/v1/**` и `BackendUsersClient`.

- Без `JWT_SECRET` приложение **не стартует**: `IllegalStateException: JWT_SECRET environment variable is not set; generator cannot authenticate against Backend Core API`.
- Токен живёт **15 минут** и выпускается заново на каждый запрос - ротация не требуется.

---

## 📨 Kafka

| Топик                | Ключ      | Формат события                                                                 |
| :------------------- | :-------- | :----------------------------------------------------------------------------- |
| `consumption-events` | `user_id` | `event_id`, `user_id`, `resource_type`, `amount`, `event_timestamp` (snake_case) |
| `time-change`        | -         | `event_id`, `base_real_time`, `base_virtual_time`, `multiplier`, `is_paused`, `changed_at` |

`TimeChangeEvent` публикуется при каждом изменении часов, а также при старте приложения. Бэкенд (`TimeSyncConsumer`) использует его для пересчёта расчётных периодов.

---

## 🏗 Структура проекта

```
src/main/java/ru/tmobile/generator/
├── client/      # BackendUsersClient - получение активных пользователей
├── config/      # свойства генератора, RestTemplate, раздача SPA
├── controller/  # управление генерацией, время, health, прокси к бэкенду
├── exception/   # ошибки с ErrorResponse по контракту OpenAPI
├── model/       # события, enum'ы и DTO запросов/ответов
├── profile/     # TripProfilePlanner - планирование серий событий TRIP
├── security/    # API-ключ генератора и сервисный JWT для Backend Core API
└── service/     # фоновая генерация, публикация событий, виртуальные часы
```

Админ-панель: [frontend/src](frontend/src) - `views/` (Dashboard, EventEmulation, Tariffs, TimeManagement), `api/`, `components/`, `context/`.

---

## 🧪 Тесты

```bash
.\gradlew.bat test      # Windows
./gradlew test          # Linux / macOS
```

В проекте **11** тестовых классов: виртуальные часы, фоновая генерация и аномалии, публикация событий, API-ключ (`ApiKeyAuthenticationFilter`), сервисный JWT (`BackendServiceTokenProvider`, `BackendAuthInterceptor`), health-эндпоинты, контроллер времени и дубликаты событий.

---

## 📚 Документация

| Документ | Описание |
| :------- | :------- |
| [🎛 Generator_Service_API.yaml](https://github.com/shedoesacase/ishitr-t-mobile-docs/blob/main/05_Generator/API/Generator_Service_API.yaml) | Контракт API генератора |
| [📨 Broker_Events_Contract.yaml](https://github.com/shedoesacase/ishitr-t-mobile-docs/blob/main/05_Generator/API/Broker_Events_Contract.yaml) | Схемы сообщений Kafka |
| [🏛 Generator_Concept_and_Architecture.md](https://github.com/shedoesacase/ishitr-t-mobile-docs/blob/main/05_Generator/Docs/Generator_Concept_and_Architecture.md) | Концепция и архитектура генератора |
| [🖥 Generator_UI_Scenarios.md](https://github.com/shedoesacase/ishitr-t-mobile-docs/blob/main/05_Generator/Docs/Generator_UI_Scenarios.md) | Сценарии админ-панели |
| [🔁 Диаграммы последовательности](https://github.com/shedoesacase/ishitr-t-mobile-docs/tree/main/05_Generator/Diagrams) | Фоновая генерация, аномалии, запоздалые события, виртуальные часы |
