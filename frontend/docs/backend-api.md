# Backend functions the frontend needs

All backend functions for the whole frontend, compared with the backend as of December 2026.

## Overview

**Backend**: *exists* = can be used as it is, *change* = exists, but something is missing, *new* = does not exist.
**Frontend now**: where the data comes from at the moment.

| Area | Backend | Frontend now |
|---|---|---|
| [Register, login, logout, own account](#roles-and-accounts) | exists | real backend |
| [Profile and notifications](#profile-and-notifications) | change / new | partly empty, settings only in the browser |
| [Cared persons](#cared-persons) | exists | real backend |
| [Requests and visits](#requests-and-visits) | exists | real backend |
| [Requests nearby](#requests-nearby-volunteer) | exists | real backend |
| [Helpers](#helpers) and own volunteer profile | exists | real backend |
| [Ratings and reports](#ratings-and-reports) | exists | real backend |
| [Points and badges](#points-and-badges-volunteer) | exists | real backend |
| [Messages between users](#messages-between-users) | exists | real backend |
| [Contact form](#contact-form) | new | nothing is sent |
| [Admin](#admin-admin) | exists (without deleting activities) | real backend; the mock adds certificates and still deletes activities |
| [Support chat](#support-chat) | exists | real backend |
| [FAQs and training](#faqs-and-training) | new | mock backend |
| [Group activities](#group-activities) | new | mock backend |
| [Training certificates](#training-certificates) | new | mock backend |

**Mock backend:** the frontend already sends these requests, and `src/app/core/mock-backend/` answers them in the browser. When the backend has them, delete that folder and remove `mockBackendInterceptor` from `src/app/app.config.ts`. Pages and services stay as they are. This also works step by step: take single areas out of `MOCKED` in `mock-backend.ts`. All accounts, approval, blocking and chats already use the real backend. The mock only keeps copies of the accounts it has seen, to connect them with activities and certificates. It therefore cannot check whether an unknown address belongs to a volunteer, and confirms the training anyway.

## Conventions

- Field names are JSON names. `?` after a name means the value can be `null`.
- Instants are ISO 8601 in UTC (`2026-12-14T08:30:00Z`), dates are `YYYY-MM-DD`, times are `HH:mm` in Europe/Vienna. The frontend shows times as they come, so please send `17:00` and not `17:00:00`.
- Everything except `/api/register`, `/api/login`, `GET /api/faqs` and `POST /api/contact` needs a login. `401` means "not logged in", and the frontend then opens the login page. `403` means "not allowed".
- "empty" means an answer without a body, for example `204`.
- `404` means that the id in the address does not exist.
- CSRF stays as it is: the backend sets the cookie `XSRF-TOKEN`, and the frontend sends it back in the header `X-XSRF-TOKEN`. This also applies to the public requests `/api/register`, `/api/login` and `POST /api/contact`.
- Help types: `company`, `escort`, `everyday`.
- Names of other users are shown as first name and first letter of the last name (`Isabella M.`). Please shorten them in the backend, so that the full name is not sent. Exceptions: admins, organisations and certificates get the full name.

## Roles and accounts

| Role | Tasks |
|---|---|
| `admin` | C.A.R.E. team: accounts, blocking, final approval of volunteers and organisations, support chat, moderation |
| `organisation` | Care organisation: own group activities, training material, FAQs, confirming trainings of volunteers |

The other roles stay as they are: `relative` (cares for somebody), `volunteer`, and `self` (person with dementia, only sees the start page, the calendar and the profile). How a `self` account gets its visits: see [Account of a cared person](#account-of-a-cared-person).

| Request | Body | Answer | Backend |
|---|---|---|---|
| `POST /api/register` | `{email, password, role, fullName}` | `201`; `409` if the e-mail address is taken, `400` if invalid | exists |
| `POST /api/login` | form data `email`, `password` | empty; `401` if wrong, `423` if blocked | exists |
| `POST /api/logout` | | empty | exists |
| `GET /api/me` | | `{id, email, role, fullName, approved, hasProfile, phone?, district?, familyContact?}` | exists, without `district` |

Rules:

- `/api/admin/**` is only for `admin`.
- Nobody can register as `admin`. Locally the demo data creates `admin@beispiel.at` (see README); on the server a user is promoted in the database.
- `POST /api/register` also accepts `organisation`. For an organisation, `fullName` is its name. Limits: password 8 characters to 72 bytes, name max. 255.
- `volunteer` and `organisation` need the approval of an admin (`app_user.approved_at`). All other roles are always approved. Volunteers can only be approved after they have saved their profile (`409` otherwise).
- `GET /api/me` returns `approved` and `hasProfile`. `hasProfile` is `true` when a volunteer has saved the [own profile](#own-profile-volunteer). The profile fields are described in [Profile and notifications](#profile-and-notifications).
- `POST /api/login` answers `423` if the account is blocked. The password is checked first, so that only the owner learns about the block.
- A blocked user with a running session gets `401` for every request. The frontend then goes to the login page.
- Blocking an account also cancels its requests or visits, see [Blocking an account](#blocking-an-account).

Still missing:

- `GET /api/me` does not return `district` yet (see [Profile and notifications](#profile-and-notifications)).
- `/api/organisation/**` and editing FAQs and training should answer `403` until the organisation is approved. These areas are still in the mock backend.

## Profile and notifications

New fields in `GET /api/me`:

- `phone` and `district`: shown in the profile if they are set.
- `familyContact`: `{name, phone?}`, only for `self`. It is a caregiver of the cared person that belongs to this account. The start page shows a button to call this person, without `phone` the button is hidden. `null` means that the account is not connected yet, and the start page explains what to do.

| Request | Body | Answer |
|---|---|---|
| `PUT /api/me/phone` | `{phone}`, empty to remove it | empty; `400` if invalid. Only for `relative`, exists |
| `GET /api/me/notifications` | | `{emailReminder, smsReminder, emailMessages}`, all boolean |
| `PUT /api/me/notifications` | same | empty |
| `POST /api/me/export` | | `202`; the backend sends the user their data by e-mail |

The columns for the notifications already exist in `app_user`. The profile page describes what they do, so the backend also has to send:

- `emailReminder`: e-mail 1 day before a visit
- `smsReminder`: text message 2 hours before a visit
- `emailMessages`: e-mail for new messages

Font size and contrast stay in the browser and need no backend.

## Cared persons

Only for `relative`. Used on the start page, in the profile, in the calendar filter and in the form for a new request.

`CaredPerson`: `{id, name, relation, address, district, accountEmail?}`, `relation` is `mother`, `father`, `partner`, `grandparent`, `neighbour` or `other`

| Request | Body | Answer |
|---|---|---|
| `GET /api/cared-persons` | | `[CaredPerson]`, only persons the user takes care of |
| `POST /api/cared-persons` | entry without `id` and `accountEmail` | `201` with `CaredPerson`; `400` if invalid or if the address cannot be found |

The user only enters the address. The backend has to find the coordinates for `cared_person.area`. Limits as in the table: name 120, address 255, district 80.

### Account of a cared person

A relative can give a cared person an own account (role `self`). It is saved in `cared_person.user_id`, and the person then gets the visits from `GET /api/requests`. `accountEmail` is `null` as long as there is no account. A person has at most one account, and an account belongs to at most one person.

| Request | Body | Answer |
|---|---|---|
| `POST /api/cared-persons/{id}/account` | `{email, password}` | `204`, creates a `self` account with the name of the person and connects it; `409` if the e-mail address is taken or the person already has an account |
| `PUT /api/cared-persons/{id}/account` | `{email, password}` | `204`, connects a `self` account that already exists; `409` if the account or the person is already connected |

- Both answer `403` for somebody else's cared person.
- They are separate so that a typo in the address of an existing account gives an error and not a new account.
- `PUT` needs the password of the account, so that nobody can connect a stranger. The answer is `400` for an unknown address, a wrong password, another role and a blocked account.

## Requests and visits

A visit is a request that a volunteer has accepted. Used for the start page, the list of requests, the calendar and the detail page.

`Request`: `{id, type, title, note, destination?, date, start, end, caredPersonId, forPerson, requester, district, address?, distanceKm?, helper?, status, invited, rated, report?, createdAt, updatedAt?}`

| Request | Who | Body | Answer | Backend |
|---|---|---|---|---|
| `GET /api/requests` | `relative`, `self`, `volunteer` | | `[Request]`, earliest first, including past ones | exists |
| `GET /api/requests/{id}` | same | | `Request`; `404` if it does not exist or the user may not see it | exists |
| `POST /api/requests` | `relative` | `{caredPersonId, type, title, note, destination?, date, start, end}` | `201` with `Request`; `400` if invalid, `403` for somebody else's cared person | exists |
| `PUT /api/requests/{id}/invitations/{helperId}` | `relative` | | empty, also if already invited; `409` if the request is no longer open | exists |
| `POST /api/requests/{id}/cancel` | `relative` | | empty; `403` for somebody else's request, `409` if the visit is over or the request is already cancelled | exists |

Who sees what in `GET /api/requests`: a `relative` gets the requests for their cared persons, `self` the requests for themselves (the frontend only shows the confirmed ones that are not over), and a `volunteer` the ones they have accepted.

Some fields in detail:

| Field | Meaning |
|---|---|
| `caredPersonId` | for the calendar filter; names are not unique |
| `requester` | `{id, name}` of the person who created the request; the id is needed to write to them |
| `helper` | `{id, name}` of the volunteer, instead of `helperId`. Cards and the start page show the name, so this saves one request per card. |
| `invited` | ids of the invited volunteers; an empty list for everybody except the relatives |
| `rated` | `true` if the own side has already sent its rating or report |
| `report` | `{tookPlace, mood?, food?, comment}` of the volunteer, only for the family, `null` until it exists |
| `distanceKm` | only for volunteers, otherwise `null` |
| `createdAt`, `updatedAt` | shown on the cards |

`status` is `open`, `urgent` (open and starts in less than 24 hours), `confirmed`, `done` or `cancelled`.

- Only relatives get `cancelled` requests, because the frontend lists them separately.
- An open request in the past is `open`; the frontend then lists it under past requests.

**Address:** `address` is only for the family and for the volunteer who has accepted. Everybody else gets `null`. The pages promise this to the users.

**Cancelling:** relatives can withdraw open and confirmed requests. The status becomes `cancelled`, the volunteer stays saved in the request, and nobody can accept it any more. `GET /api/requests/{id}` still returns the request to both sides. The frontend asks the family to tell the volunteer. A message from the system would be safer, see [open questions](#open-questions).

The backend also cancels or reopens requests by itself when an account is blocked, see [Blocking an account](#blocking-an-account).

## Requests nearby (`volunteer`)

| Request | Body | Answer | Backend |
|---|---|---|---|
| `GET /api/nearby?radiusKm=2` | | list of open requests; `403` if not approved | exists |
| `GET /api/requests/{id}` | | `Request` without `address`, with `distanceKm`; also for open requests the volunteer has not accepted | exists |
| `POST /api/nearby/{id}/accept` | | empty; `409` if somebody else was faster, `403` if not approved | exists |
| `DELETE /api/nearby/{id}/accept` | | empty; cancels the own visit. `403` if it is not the own visit, `409` if it starts in less than 24 hours | exists |

- The answer of `GET /api/nearby` is `{id, type, title, startsAt, endsAt, forPerson, district, distanceKm, lat, lng, createdAt, updatedAt?}`.
- The page offers 1, 2 and 5 km. Type and period are filtered in the frontend.
- `lat` and `lng` must stay the approximate area, never the exact address.
- After the volunteer cancels, the request is `open` again without a volunteer, and an invitation for this person is removed.
- After accepting, the frontend loads `GET /api/requests/{id}` and shows the address.
- After accepting, the page of the family changes within 10 seconds. An e-mail or text message is still missing, although the pages promise one ("We will send you a message as soon as someone accepts").

**Approval:** a new volunteer fills in the [own profile](#own-profile-volunteer) first, then an admin approves the account. Until then `/api/nearby` and accepting answer `403`. Approved volunteers who are not blocked also appear in suggestions and helper profiles.

## Helpers

For `relative`: suggestions for a request and the public profile of a volunteer.

`HelperSummary`: `{id, name, rating?, reviewCount, distanceKm?, district}`

`Helper`: `HelperSummary` plus `{about, types, availability, reviews}`

- `rating`: average of all ratings with one decimal, `null` without ratings
- `reviewCount`: number of all ratings, also the ones that are not public
- `distanceKm`: for suggestions from the cared person of the request, in the profile from the nearest cared person of the user (`null` without one)
- `availability`: `{"mo": ["morning", "evening"], "tu": [], ...}` with the keys `mo` to `su` and the values `morning`, `afternoon`, `evening`
- `reviews`: `[{author, createdAt, stars, good, text}]`, newest first, only public ones

| Request | Answer |
|---|---|
| `GET /api/requests/{id}/suggestions` | `[HelperSummary]` within 2 km who offer this type of help, nearest first; `403` for somebody else's request |
| `GET /api/helpers/{id}` | `Helper`; `404` if there is no such volunteer |

Only approved volunteers who are not blocked may appear. The pages show every helper as checked.

### Own profile (`volunteer`)

`Profile`: `{about, address?, district, types, availability}`

| Request | Body | Answer |
|---|---|---|
| `GET /api/me/volunteer-profile` | | `Profile` without `address`, or `null` before the first time |
| `PUT /api/me/volunteer-profile` | `Profile` | empty; `400` if invalid or if the address cannot be found |

The address is required the first time and after that only for a new one. It is not saved, only the approximate location. Changing the profile keeps the approval.

## Ratings and reports

After a visit, the family can rate the volunteer, and the volunteer can write a report for the family. Both only once.

| Request | Who | Body | Answer |
|---|---|---|---|
| `POST /api/requests/{id}/rating` | `relative` | `{stars, good, comment, isPublic}` | empty |
| `POST /api/requests/{id}/report` | `volunteer` | `{tookPlace, stars, mood?, food?, comment}` | empty |

- `stars` is 1 to 5 and required. `comment` can be empty, max. 2000.
- `good` is a list of `punctual`, `friendly`, `patient`, `informed`, `listened`.
- `isPublic`: if `true`, the rating is shown in the profile of the volunteer.
- `tookPlace`: `true` = as planned, `false` = not or only partly.
- `mood` is `good`, `mixed` or `bad`, `food` is `enough`, `little` or `nothing`. `null` = the volunteer cannot say it.
- Only the family sees the report, on the page of the request. The `stars` of a report (communication with the family) are saved, but not shown anywhere.
- Errors: `400` if invalid, `403` if the user was not part of the visit, `409` if already sent or the visit is not over yet.

## Points and badges (`volunteer`)

| Request | Answer |
|---|---|
| `GET /api/me/stats` | `{points, visits: {company, escort, everyday}, hours}` |

`visits` and `hours` count all visits that are done; `hours` has one decimal. The frontend calculates the badges from these numbers. The pages promise 10 points per visit.

## Messages between users

Chat between a family and a volunteer, for `relative` and `volunteer`. The chat with the C.A.R.E. team is separate, see [Support chat](#support-chat).

There is one conversation per pair of users. Its id in the address is the user id of the other person, so the frontend can open it directly from a helper profile.

- `Message`: `{id, fromMe, text, sentAt}`
- `Conversation`: `{userId, name, role, requestTitle?, unread, messages}`. `requestTitle` is the latest visit the two have in common. `messages` is a list of `Message`, oldest first.

| Request | Body | Answer |
|---|---|---|
| `GET /api/conversations` | | `[Conversation]` with at least one message, newest first |
| `GET /api/conversations/{userId}` | | `Conversation`, also before the first message; `403` if they may not write to each other |
| `POST /api/conversations/{userId}` | `{text}` (max. 4000) | `201` with `Message`; `403` if they may not write to each other |
| `POST /api/conversations/{userId}/read` | | empty; marks messages from the other person as read |

A family may write to volunteers who have accepted one of their requests. A volunteer may also ask a question before accepting, so approved volunteers can write to the person who created an open request. After that, both can answer. This must still work after one side has cancelled, because the pages then ask them to write to each other.

Nobody can write to a blocked account. The frontend asks for new messages every 10 seconds, as in the support chat.

## Contact form

| Request | Body | Answer |
|---|---|---|
| `POST /api/contact` | `{topic, name, email, message}` | empty; `400` if invalid |

`topic` is `question`, `problem`, `data` or `other`. The form is public and also works without a login, so it needs protection against spam (for example a limit per IP address). The page promises an answer by e-mail within 2 working days, so the message has to reach the team, for example by e-mail.

"Change my data", "Delete account" and "Forgot password?" only link to this form. They need no endpoints of their own at the moment; an admin can [delete the account](#deleting-an-account).

## Admin (`admin`)

| Request | Body | Answer |
|---|---|---|
| `GET /api/admin/users` | | `[{id, email, role, fullName, createdAt, blocked, approved, district?, about?}]`; `district` is `null` for volunteers without a profile. The mock backend adds `certificates` |
| `PUT /api/admin/users/{id}/approval` | | empty; `400` if the role needs no approval, `409` if the volunteer has no profile yet |
| `PUT /api/admin/users/{id}/block` | | empty; `400` for the own account; also cancels or reopens requests, see below |
| `DELETE /api/admin/users/{id}/block` | | empty |
| `DELETE /api/admin/users/{id}` | | empty; `404` if unknown, `409` if the account is not blocked, see below |
| `DELETE /api/admin/activities/{id}` | | empty; still missing, comes with [group activities](#group-activities) |

### Blocking an account

When an account is blocked, the backend automatically cancels all its visits and requests that are not over yet. The frontend sends no extra requests for this.

- **Blocked family or cared person:** if the blocked account created the request or belongs to the cared person (`self`), `open` and `confirmed` requests become `cancelled`.
- **Blocked volunteer:** `confirmed` requests that this person has accepted become `open` again without a volunteer, so that somebody else can accept them. This is the same as when volunteers cancel themselves, but the 24-hour limit does not apply.
- **Past visits** stay as they are, including ratings and points.
- **Invitations:** if a blocked volunteer was only invited, the invitation is removed and the request stays open.
- **Together:** blocking and changing the requests belong in one transaction, so that no visit with a blocked person stays confirmed.
- **Unblocking** does not bring cancelled requests or visits back.

### Deleting an account

Only blocked accounts can be deleted, so open requests are already released. It cannot be undone, and the e-mail address can be registered again. Everything happens in one transaction:

- **Always:** the account, its messages (also the support chat), its ratings, its volunteer profile and all requests and visits it has created or accepted. They also disappear for the other side, including ratings, reports and points.
- **Family:** cared persons without another caregiver are deleted too. If such a person has an own account (`self`), the account stays and can be connected again.
- **Account of a cared person (`self`):** the person and the visits stay with the family.
- **Open sessions** of the account end, as after blocking.

`certificates` is always an empty list until [training certificates](#training-certificates) exist.

## Support chat

One conversation per user, for `relative`, `volunteer` and `organisation`. Organisations can also use it before their approval, so that the team can ask them questions. The frontend asks for new messages every 10 seconds.

`Message`: `{id, fromTeam, text, sentAt, read}`

| Request | Who | Body | Answer |
|---|---|---|---|
| `GET /api/support` | user | | `[Message]`, oldest first |
| `POST /api/support` | user | `{text}` (max. 4000) | `201` with `Message` |
| `POST /api/support/read` | user | | empty; marks messages from the team as read |
| `GET /api/admin/support` | `admin` | | `[{userId, fullName, role, blocked, lastText, lastAt, unread}]`, newest first |
| `GET /api/admin/support/{userId}` | `admin` | | `[Message]`, oldest first, empty before the first message; `404` if the user does not exist or the role has no chat |
| `POST /api/admin/support/{userId}` | `admin` | `{text}` (max. 4000) | `201` with `Message` |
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

`Certificate`: `{id, volunteer, email, organisation, title, completedOn}`. `volunteer` and `organisation` are names. The title has max. 150 characters.

| Request | Body | Answer |
|---|---|---|
| `GET /api/organisation/certificates` | | own confirmations |
| `POST /api/organisation/certificates` | `{email, title, completedOn}` | `Certificate`; `404` if there is no volunteer with this address, `400` for a date in the future |
| `DELETE /api/organisation/certificates/{id}` | | empty |

## Database

What the functions above need in addition to the current tables:

- Messages with the team with a read status
- FAQs and trainings with last editor and date
- Group activities
- Training certificates

## Open questions

The frontend has no page for these points yet, or the texts promise more than the pages can do. Both teams should decide them together.

| Topic | Question |
|---|---|
| Documents of volunteers | There is no upload for the ID and the police record. At the moment the admin checks them outside of the platform and then approves the account. |
| Phone number | Relatives can enter it for the family contact. Volunteers and persons with dementia cannot, but it is needed for text messages. |
| Account of a person with dementia | A connection cannot be removed yet, and two relatives cannot share the same cared person. |
| Confirmation e-mail | The registration says that an e-mail was sent to confirm the account. Should the backend send it, or do we change the text? |
| Changing a request | The texts say that families can change a request. There is no page for it. |
| Message after cancelling | Should the other side get a message or e-mail automatically when a family withdraws a confirmed request or a volunteer cancels a visit? At the moment the pages only ask them to write. After a block this is more important, because the blocked person cannot write any more. |
| Invitations | Does an invited volunteer get a message or e-mail? At the moment only the family sees the invitation. |
| Points | Are the 10 points added when the visit is over or after the rating? The texts say both. Do visits with `tookPlace: false` count? |
