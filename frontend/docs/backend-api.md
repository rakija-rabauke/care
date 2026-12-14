# Backend functions the frontend still needs

The frontend already uses the addresses below. Until the backend has them, `src/app/core/mock-backend/` answers them in the browser with example data.

**When they exist in the backend:** delete the folder `src/app/core/mock-backend/` and remove `mockBackendInterceptor` from `src/app/app.config.ts`. Pages and services stay as they are. You can also do this step by step: take single areas out of `MOCKED` in `mock-backend.ts`. Login and accounts (roles, approval, blocking) should move together.

Field names are JSON names. Instants are ISO 8601 in UTC (`2026-12-14T08:30:00Z`), dates are `YYYY-MM-DD`, times are `HH:mm` in Europe/Vienna.

## Roles and accounts

| Role | Tasks |
|---|---|
| `admin` (new) | C.A.R.E. team: accounts, blocking, final approval of volunteers and organisations, support chat, moderation |
| `organisation` | Care organisation: own group activities, training material, FAQs, confirming trainings of volunteers |

Changes compared to the current backend:

- `/api/admin/**` is for `admin`. At the moment it is for `organisation`.
- Nobody can register as `admin`, so the first admin account has to be created another way.
- `POST /api/register` also accepts `organisation`.
- `volunteer` and `organisation` need the approval of an admin. All other roles are always approved.
- `GET /api/me` also returns `approved: boolean`.
- `POST /api/login` answers `423` if the account is blocked. Check the password first, so that only the owner learns about the block.
- A blocked user with a running session gets `401` for every request. The frontend then goes to the login page.
- `/api/organisation/**` and editing FAQs and training answer `403` until the organisation is approved.

## Admin (`admin`)

| Request | Body | Answer |
|---|---|---|
| `GET /api/admin/users` | | `[{id, email, role, fullName, createdAt, blocked, approved, certificates: [Certificate]}]` |
| `PUT /api/admin/users/{id}/approval` | | empty; `400` if the role needs no approval |
| `PUT /api/admin/users/{id}/block` | | empty; `400` for the own account |
| `DELETE /api/admin/users/{id}/block` | | empty |
| `DELETE /api/admin/activities/{id}` | | empty |

## Support chat

One conversation per user. Only `relative` and `volunteer` have a messages page. The frontend asks for new messages every 10 seconds.

`Message`: `{id, fromTeam, text, sentAt, read}`

| Request | Who | Body | Answer |
|---|---|---|---|
| `GET /api/support` | user | | `[Message]`, oldest first |
| `POST /api/support` | user | `{text}` (max. 4000) | `Message` |
| `POST /api/support/read` | user | | empty; marks messages from the team as read |
| `GET /api/admin/support` | `admin` | | `[{userId, fullName, role, blocked, lastText, lastAt, unread}]`, newest first |
| `GET /api/admin/support/{userId}` | `admin` | | `[Message]`, oldest first; `404` if the user has no chat |
| `POST /api/admin/support/{userId}` | `admin` | `{text}` | `Message` |
| `POST /api/admin/support/{userId}/read` | `admin` | | empty; marks messages from the user as read |

## FAQs and training

`GET /api/faqs` is public, `GET /api/trainings` is for everybody who is logged in. Approved organisations and admins can change both. `updatedBy` is the name of the last editor and is shown as the source (`null` = text from the start of the platform).

- `Faq`: `{id, topic, questionDe, answerDe, questionEn, answerEn, updatedBy, updatedAt}`, `topic` is `relatives`, `safety` or `volunteers`; questions max. 255, answers max. 4000
- `Training`: `{id, titleDe, textDe, titleEn, textEn, updatedBy, updatedAt}`; titles max. 255, texts max. 20000

| Request | Body | Answer |
|---|---|---|
| `GET /api/faqs`, `GET /api/trainings` | | list |
| `POST /api/faqs`, `POST /api/trainings` | entry without `id`, `updatedBy`, `updatedAt` | saved entry |
| `PUT /api/faqs/{id}`, `PUT /api/trainings/{id}` | same | saved entry |
| `DELETE /api/faqs/{id}`, `DELETE /api/trainings/{id}` | | empty |

The current FAQ texts are in `src/app/core/mock-backend/mock-state.ts`.

## Group activities

`Activity`: `{id, organisation, title, description, location, contact, date, start, end}`. `organisation` is the name. Title max. 150, description max. 4000, location and contact max. 255.

| Request | Who | Answer |
|---|---|---|
| `GET /api/activities` | logged in | upcoming activities of approved organisations that are not blocked, earliest first |
| `GET /api/organisation/activities` | organisation | all own activities |
| `POST /api/organisation/activities` | organisation | saved activity; body without `id` and `organisation`; `400` if `end` is not after `start` |
| `PUT /api/organisation/activities/{id}` | organisation | saved activity; `404` if it belongs to somebody else |
| `DELETE /api/organisation/activities/{id}` | organisation | empty; `404` if it belongs to somebody else |

## Training certificates

An organisation confirms that a volunteer has completed a training. It finds the person by e-mail address and only sees its own confirmations. Admins see them in the list of accounts before the final approval.

`Certificate`: `{id, volunteer, email, organisation, title, completedOn}`. `volunteer` and `organisation` are names.

| Request | Body | Answer |
|---|---|---|
| `GET /api/organisation/certificates` | | own confirmations |
| `POST /api/organisation/certificates` | `{email, title, completedOn}` | `Certificate`; `404` if there is no volunteer with this address, `400` for a date in the future |
| `DELETE /api/organisation/certificates/{id}` | | empty |
