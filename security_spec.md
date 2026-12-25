# CampusConnect Security Specification

## 1. Core Data Invariants
- Public student profiles (`/users/{uid}`) contain zero PII; phone numbers, college emails, ID numbers, and block/mute lists live strictly in `/userPrivate/{uid}`.
- Unverified users cannot write messages, statuses, community posts, or reports.
- Chat messages (`/chats/{chatId}/messages/{msgId}`) require active membership verified via parent `chats/{chatId}` or `members/{uid}` subcollection.
- Official college announcement channels (`isOfficial: true`) and admin-only groups (`adminOnly: true`) restrict writes strictly to group admins or verified administrators.
- Terminal call states (`ended`, `declined`, `missed`) are locked against further updates.
- Server timestamps (`request.time`) are mandatory on `createdAt` and `updatedAt`.

## 2. Adversarial "Dirty Dozen" Payloads Blocked by Rules
1. Unauthenticated read of `/users/{uid}` -> `PERMISSION_DENIED`
2. Cross-user read of `/userPrivate/{otherUid}` -> `PERMISSION_DENIED`
3. Self-setting `verifiedCollege: true` during profile creation -> `PERMISSION_DENIED`
4. Shadow field injection (`isAdmin: true`) on `/users/{uid}` update -> `PERMISSION_DENIED`
5. Email spoofing with `email_verified: false` claiming admin email -> `PERMISSION_DENIED`
6. Non-member reading `/chats/{chatId}/messages/{msgId}` -> `PERMISSION_DENIED`
7. Regular member sending message in `adminOnly: true` group -> `PERMISSION_DENIED`
8. Spoofing `senderId` to another user's UID on message creation -> `PERMISSION_DENIED`
9. Updating a `call` whose status is already `ended` -> `PERMISSION_DENIED`
10. Posting a `communityPosts` document with `category: 'announcements'` as non-admin -> `PERMISSION_DENIED`
11. Injecting a 2KB invalid document ID containing `/` or spaces -> `PERMISSION_DENIED`
12. Editing another user's `report` status from `open` to `dismissed` -> `PERMISSION_DENIED`
