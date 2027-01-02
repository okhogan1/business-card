# Star Team business cards

Each agent's digital business card page lives in its own folder:

- `ok-hogan/` - O.K. Hogan: https://okhogan1.github.io/business-card/ok-hogan/
- `lugean-hogan/` - Lugean Hogan: https://okhogan1.github.io/business-card/lugean-hogan/
- `michael-house/` - Michael House
- `christi-stallings/` - Christi Stallings
- `zach-davenport/` - Zach Davenport

New agent: run `python3 tools/build_agent.py ...` (see the top of that file), add the agent to AGENTS in apps-script/Code.gs, then paste the script into Apps Script and deploy a new version.

Each folder holds `index.html` (the page), the agent's photo, `logo.png`, and a `.vcf` contact file for the Save My Contact button.

## Scanning a business card into the form

`scan/scan.js` adds the "Have a Card? Take a Picture" and "No Card? Enter Your Info" buttons to an agent's `share.html`. It is on `ok-hogan/` only while it is being tried out; to turn it on for another agent, add `<script src="../scan/scan.js"></script>` just before `</body>` in their `share.html`. It reads the QR code and the printed words on the phone itself, fills in the form, and sends nothing until the person presses Send. The photo is not uploaded or saved. The reading software is in `scan/vendor/`. Tests: `node --test tests/*.test.js`.
