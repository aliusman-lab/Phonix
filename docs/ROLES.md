# Phonix Roles & Permissions

| Role | Tabs | Can Read | Can Write | Limits |
|---|---|---|---|---|
| **Learner** | Home, Lessons, Progress, Rewards, Profile | Own profile, progress, attempts, links, focus sound | Own profile counters, progress, attempts, invite codes, link approvals/removals | Cannot enter invite codes or write therapist notes |
| **Parent** | Learners, Profile | Approved learners' profile, progress, attempts, own links | Pending link requests, delete own links | Read-only on learner data; no practice/rewards/notes |
| **Therapist** | Learners, Profile | Same as Parent + own `coachNotes` + `focus` | Same as Parent + `focus/{learnerUid}` + `coachNotes/{learnerUid}_{therapistUid}` | Cannot modify learner attempts, points, or streak |

Note: Client-side game state (points, streak, level) can be modified by a determined user with their own auth token; server-side validation is recommended before production release.
