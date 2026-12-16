export const SKILL = `---
name: rfi-submittal-log
description: Read RFI and submittal logs and meeting notes, and list what is open, who owes it and how long it has waited.
---

# RFI and submittal log

## Read

- The RFI log, the submittal log, and the latest meeting minutes or Notion pages in the folder you were given.
- If there is no log, build one from the files: each RFI or submittal number, title, date sent, who it is with, status.

## List what is open

For each open item: number, short title, who it is waiting on (architect, engineer, contractor, owner), days waiting, and the date it is due if there is one.

- Oldest first, and mark anything past its due date.
- Action items from minutes: what, who, due, and whether a later meeting closed it.

## Rules

- Count days from the date sent, not the date logged.
- Don't guess a status; when the log and an email disagree, say both.
- Keep it to one screen; link to the file or page for each item.
`
