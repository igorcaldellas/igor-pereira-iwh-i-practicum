# Verification — December 12, 2026

## Automated HTTP tests

`pnpm test`: **3 tests passed, 0 failed**. The tests cover cursor pagination, required properties, HTML escaping, form validation, forged requests, API payload, redirect and upstream 403 handling.

## Live HubSpot verification

Dedicated developer test account: **52450590**. Custom object: **2-74741085**, Automation Playbooks.

1. Created the custom schema with `name` (string), `purpose` (string) and `status` (enumeration), and declared an association with Contacts.
2. Created three fictional records using the HubSpot API: Lead enrichment, Contract renewal reminder, Pipeline health review.
3. Started the Node application on `127.0.0.1:3100`.
4. Loaded GET `/` in Chrome. The rendered Pug table displayed all three records and their three property values.
5. Followed **Add to this table** to GET `/update-cobj`. The required page title, three fields and return-home link were present.
6. Submitted the form with Name `Practicum form verification`, Purpose `Synthetic record created through the Node form to verify the live HubSpot round trip.`, Status `Ready`.
7. The application redirected to `/`; the table now displayed four records, including the newly created one.
8. Opened the HubSpot custom-object list. It independently displayed the same four records, with the new record sourced from Integration.

Verified list URL: https://app.hubspot.com/contacts/52450590/objects/2-74741085/views/all/list

No production records were used. The token is stored only in the ignored local `.env` and is not part of this repository. This report describes observed results, not Academy grading or approval.
