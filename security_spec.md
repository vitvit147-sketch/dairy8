# Security Spec

## Data Invariants
- A user can only access their own profile document and subcollections (tasks, habits, logs, journals, achievements).
- The `userId` must strictly match the `request.auth.uid`.
- Data must conform to schema types (e.g. journal entry content must be a string and size bounded).

## The Dirty Dozen Payloads
1. Create user document with wrong uid.
2. Provide huge strings to exhaust quota.
3. Skip required fields on create.
4. Modify an immutable field (e.g., id).
5. Add unauthorized fields (ghost field / shadow update).
6. Read PII (journals) from another user.
7. Change xp with incorrect types.
8. Create task inside another user's collection.
9. Array size limit bypass for settings array.
10. Spoof system properties.
11. Update fields without correct roles.
12. List query lacking uid matching logic.
