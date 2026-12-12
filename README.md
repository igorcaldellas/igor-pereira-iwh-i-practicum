# Automation Playbooks — HubSpot Foundations Practicum

A Node.js application built from the official HubSpot Academy practicum fork. It lists Automation Playbooks from a dedicated developer test account and creates new records through an HTML form.

## Status

Application implemented. Three local HTTP tests pass, and the live HubSpot round trip was verified on December 12, 2026: read three seeded records, submit the creation form, redirect home and read four records. See VERIFICATION.md.

## Test environments

- Developer account: **52450589**, Igor - HubSpot Practicum Development.
- Developer test account: **52450590**, Igor - Foundations Practicum Test.
- Custom object list: [https://app.hubspot.com/contacts/52450590/objects/2-74741085/views/all/list](https://app.hubspot.com/contacts/52450590/objects/2-74741085/views/all/list) (requires appropriate HubSpot account access).
- Custom object ID: **2-74741085**.

## Data model

Automation Playbook, associated with the Contacts object type. Three properties:

| Internal name | Label | Type |
| --- | --- | --- |
| name | Name | String / text |
| purpose | Purpose | String / textarea |
| status | Status | Enumeration: Draft, Ready, Retired |

Only fictional records are used. No production CRM data is required.

## Run locally

1. Install Node.js and run `npm install` (or `pnpm install`).
2. Copy `.env.example` to `.env` and add the token from the dedicated test account.
3. Set `HUBSPOT_TEST_ACCOUNT_ID=52450590`.
4. Run `npm run setup:hubspot` to create the schema, declare the Contact association, seed three records and write the object ID to `.env`.
5. Run `npm start` and open http://localhost:3000.

Never commit `.env` or any real access token. The application listens only on 127.0.0.1. Reviewers can run their own copy with their own test credentials; no hosting service is required by the practicum.

## Routes and templates

| Method | Route | Behavior |
| --- | --- | --- |
| GET | / | Calls the HubSpot CRM API, follows cursor pagination, renders homepage.pug with a table of all three properties. |
| GET | /update-cobj | Renders updates.pug, containing Name, Purpose and Status fields and a return-home link. |
| POST | /update-cobj | Validates form input, calls the CRM create endpoint and redirects to the homepage. |

The form page title is `Update Custom Object Form | Integrating With HubSpot I Practicum`. The homepage includes the required **Add to this table** link. Pug escapes record values. The form includes an anti-forgery token, and API errors are handled without printing credentials.

## Required app scopes

Use only the test account. App name: **Igor's Practicum Private App**.

- crm.schemas.custom.read and crm.schemas.custom.write
- crm.objects.custom.read and crm.objects.custom.write
- crm.objects.contacts.read and crm.objects.contacts.write

The last pair is included to match the practicum requirements. The running catalog itself reads and writes only the configured custom object.

## Verification

Run `npm test` (or `pnpm test`). Tests make HTTP requests to the real Express app using an injected mock API client. They cover pagination, table rendering, escaped values, invalid/forged form submissions, record creation with only allowed fields, redirect behavior, and upstream permission errors. These tests are not presented as live HubSpot verification.

For live verification: open the homepage, create a uniquely named playbook through the form, confirm it appears in the table, and verify the record in the test account list. The observed live results are recorded in VERIFICATION.md.

## Provenance

Forked from HubSpot-Academy/integrating-with-hubspot-i-foundations-practicum. Prepared with AI assistance requested by Igor. Commits reflect actual implementation steps; history has not been backdated or fabricated. The learner should review the code and confirm compliance with Academy's own-work requirement before submission.
