# Practicum implementation plan

Create an Automation Playbooks catalog in a dedicated HubSpot developer test account.

- Define a custom object associated with contacts, with Name, Purpose and Status properties.
- Seed three synthetic playbooks; do not use production customer data.
- GET `/`: retrieve all records, including the three properties, and render a Pug table.
- GET `/update-cobj`: render a three-field creation form.
- POST `/update-cobj`: validate input, create a HubSpot record, and redirect home.
- Keep credentials in an ignored `.env`; commit only `.env.example`.
- Test successful reads/creation, invalid input, pagination, and upstream errors.
- Document the real test-account list URL, setup and verification steps before submission.

This repository is being prepared with AI assistance requested by the learner. No history is backdated or fabricated.
