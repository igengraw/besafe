# User and moderator guide

## For visitors

**If you are in danger now, call 112 or 102.** BeSafe does not pass reports to the police and does not send help.

### How to report an incident

1. Select **Report an incident**.
2. **Area.** Click the map or choose a district. The point will be shifted by 200–300 metres before it is saved.
3. **Incident.** Choose the closest option. There are no wrong answers.
4. **Time.** A part of the day and an approximate day are enough.
5. **Person.** You can choose not to say.
6. **Details.** The description is optional. Leave out names, phone numbers and addresses, both yours and other people's. AI can suggest clearer wording, but the choice is yours.
7. Complete the security check and select **Send report**.

The report appears on the map only after it is approved. There are no accounts, so you cannot edit, withdraw or track a report through the site.

### If someone else uses your device

- Your choices in an unfinished report (area, incident type, time) **stay in the browser** on that device until you send it. The description is not saved.
- The site's pages stay in the browser history. It is safer to open the site in a private window and close all private windows afterwards.
- The Help page has a Quick exit button. It opens a weather search but does not clear the history.

### Map and statistics

The map shows only approved reports, and their locations are approximate. Use the filters to choose a type, time and period. Select a circle to see a summary of the district.

Few reports do not mean a district is safe. It may simply be that fewer people there use BeSafe.

### BeSafe AI chat

The chat can explain how the site works and help you think a situation through calmly. It can make mistakes, it is not a psychologist or a lawyer, and it does not submit what you write as a report. The conversation disappears when you refresh the page.

### Language and accessibility

At the top of the page you can choose a language, enlarge the text, turn on high contrast, reduce motion or change the font.

## For moderators

### Getting access

1. Ask an administrator for an invitation code. It is valid for 24 hours and works once.
2. Open `#/moderator/register` and enter your email address, a password of at least 8 characters and the code.
3. If you receive an email, confirm your address. Then sign in at `#/moderator/login` and **enter the code again**.

### Dashboard sections

| Section | Purpose |
|---|---|
| Overview | How many reports are waiting, and recent decisions |
| Review queue | Reviewing reports |
| Analytics | Charts of pending reports and recent decisions |
| Activity log | The whole team's last 50 decisions and text edits |
| AI Moderator Assistant | Questions about moderation data |
| Team & access | Invitations, administrators only |

### Reviewing a report

1. Read the whole report.
2. Look for personal data: names, phone numbers, addresses, accounts, job titles, car numbers, distinctive features.
3. Consider whether the place, time and details together could identify someone.
4. If there is personal data, select **Hide personal data with AI** or **Edit text**. Check every line and save. The original text is not kept.
5. Make a decision. **It cannot be undone in the dashboard**, and the text can no longer be edited after it.

| Approve | Reject |
|---|---|
| It looks like a real experience, and personal data is absent or hidden | Spam or advertising |
| There is no description, but the rest is filled in | Hiding personal data would leave nothing meaningful |
| The text is unclear but harmless | Threats or harassment aimed at a specific person |

This table is a proposal, and the team should agree on the final rules. Unclear writing is not a reason to reject on its own: people under stress often write in a confused way.

The whole team can see the rejection reason. Do not copy personal data from the report into it.

### AI suggestions

**Hide personal data with AI** suggests a version with names, contacts and other details replaced with █████. The AI can miss things or hide too much, so always read the result. Change only what could identify someone, and do not rewrite the person's story.

**Analyze this report** is based on the category, time and other codes. It does not see the description, so a lack of warnings does not mean there is no personal data.

### Looking after yourself

These stories are hard to read. Take breaks and pass difficult cases to colleagues.

## For administrators

- **Inviting someone:** open "Team & access", create a code and copy it straight away. It is not shown again. Pass it on in person or in a secure chat.
- **Removing access or appointing an administrator:** this is only possible through SQL for now. See [useful queries](database.md#useful-queries) and [first administrator](setup.md#5-first-administrator).
