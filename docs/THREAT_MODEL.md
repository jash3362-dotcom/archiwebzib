# Initial threat model

| Asset | Threat | Initial control | Remaining work |
|---|---|---|---|
| Member accounts | Credential stuffing / takeover | Supabase Auth, confirmation, password policy | MFA options, rate limits, monitoring |
| Profiles | Unauthorised edits | RLS owner checks | RLS tests and abuse monitoring |
| Verification evidence | Exposure | Private bucket, admin-only reads | Reviewer workflow, retention automation |
| Exchanges | Participant tampering | Participant RLS | Server-side state transition validation |
| Reviews | Fake or retaliatory reviews | Participant and completed-exchange checks | Moderation and anti-manipulation controls |
| Source code | Theft / unauthorised changes | Private repository | Branch protection, MFA, dependency scanning |
| Availability | DDoS / provider outage | Managed hosting | Incident plan, backups, migration |
| Member safety | Harassment / impersonation | Verification, reports, blocks | Moderation staffing and response SLA |

This is an initial planning document, not a formal security assessment.
