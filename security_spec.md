# VitaTrack Firestore Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. Subcollection documents cannot be created unless the parent `/users/{userId}` profile document exists (Master Gate).
3. All `uid` fields are immutable and must equal `request.auth.uid`.
4. All `createdAt` timestamps are server-validated (`request.time`) and immutable on update.
5. All string fields enforce explicit `.size()` bounds; all array fields enforce `.size() <= MAX` and first-element type validation.
6. Menstrual cycle records under `/users/{userId}/menstrualCycles/{cycleId}` additionally verify that the parent profile has `reproductiveHealthEnabled == true` before allowing writes, and are readable/writable exclusively by the owning user.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-user profile read**: User B attempts `get(/users/userA)`. Expected: `PERMISSION_DENIED`.
2. **Cross-user subcollection list**: User B attempts `list(/users/userA/menstrualCycles)`. Expected: `PERMISSION_DENIED`.
3. **UID spoofing on create**: User A creates `/users/userA/dailyLogs/2026-12-03` with `uid: "userB"`. Expected: `PERMISSION_DENIED`.
4. **Shadow/Ghost field injection**: User A creates `/users/userA` with an unexpected `isAdmin: true` field. Expected: `PERMISSION_DENIED`.
5. **Unverified email write**: User A with `email_verified: false` attempts to write `/users/userA`. Expected: `PERMISSION_DENIED`.
6. **Oversized ID poisoning**: User A attempts to create `/users/userA/dailyLogs/` with a 200-char ID or invalid characters (`../hack`). Expected: `PERMISSION_DENIED`.
7. **Oversized string DoW**: User A attempts to write a 5,000-char `notes` string in `healthMetrics`. Expected: `PERMISSION_DENIED`.
8. **Type poisoning on update**: User A attempts to update `steps` on `dailyLogs` to a string `"10000"`. Expected: `PERMISSION_DENIED`.
9. **Immutable field tampering**: User A attempts to update `uid` or `createdAt` on `/users/userA`. Expected: `PERMISSION_DENIED`.
10. **Client-forged timestamp**: User A attempts to create `hydrationEntries` with a hardcoded past `createdAt` instead of `request.time`. Expected: `PERMISSION_DENIED`.
11. **Unbounded array injection**: User A attempts to create `healthConditions` array with 50 elements or non-string element `[123]`. Expected: `PERMISSION_DENIED`.
12. **Orphaned reproductive health write**: User A with `reproductiveHealthEnabled: false` attempts to write `/users/userA/menstrualCycles/c1`. Expected: `PERMISSION_DENIED`.
