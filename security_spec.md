# Security Spec - Sakan TG Portal

## Data Invariants
- A project must have a valid client email.
- Clients can only see projects assigned to their email.
- User roles (admin/client) are stored in the `users` collection and cannot be changed by the users themselves.
- The `system/setup` document controls the initial admin creation.

## Dirty Dozen Payloads (to be blocked)
1. User A tries to read Project B (assigned to User B).
2. User A tries to update Project A's status.
3. User A tries to change their own role to 'admin'.
4. User A tries to delete a project.
5. Unauthorized user tries to read any project.
6. Admin creates a project with a malicious 1MB string for unit number.
7. User A tries to create a project.
8. User A tries to update their name in `users` to something 1MB long.
9. User A tries to read the `system` collection.
10. Anonymous user tries to read projects.
11. Admin tries to delete the `system/setup` doc after initialization.
12. Client tries to add photos to a project item.

## Security Rules Plan
- `isValidId(id)`: Standard ID validation.
- `isSignedIn()`: Basic auth check.
- `isAdmin()`: Check if user document has `role == 'admin'`.
- `isClientOfProject(projectData)`: Check if `request.auth.token.email == projectData.clientEmail`.
