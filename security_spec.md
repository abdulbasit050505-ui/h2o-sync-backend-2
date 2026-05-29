# H2O Sync Firestore Security Specifications

## 1. Data Invariants
1. **Circles (Groups)** must have a valid identifier matching `^[a-zA-Z0-9_\-]+$`, and a name under 100 characters.
2. **Members** must have an identifier matching the group parent and a valid user ID. The numeric hydration goals must be strictly bounded between 500ml and 10,000ml to prevent abuse.
3. **Water Intakes** must define a positive amount of fluid consumed between 5ml and 5,000ml to prevent system overflows or data tampering.
4. **Activities** must capture valid actions (join, log, cheer, nudge) with timestamps and custom content under 500 characters.

## 2. The "Dirty Dozen" Malicious Payloads
These payloads attempt to breach data integrity, spoof ids, inject malicious scripts, or run denial-of-wallet volume exhaustion attacks, and must return `PERMISSION_DENIED`:

### Group Integrity Hacks
1. **Malicious ID Injection**: Creating a group with path `/groups/../test_injection`
2. **Over-sized Group Name**: Creating a group with a name payload containing 5MB of junk values
3. **Empty Circle Payload**: Creating a group with no required parameters like `name` or `inviteCode`

### Member Identity Spoofing & Bounds
4. **Hydration Overflow Attack**: Registering with a target goal of 999,999,999ml to break statistical widgets
5. **Ghost Identity Hijacking**: Writing a member profile under someone else's ID
6. **Negative Value Tampering**: Registering with a goal of `-500ml`

### Intake Manipulation
7. **Hydration Spill Inject**: Adding a single intake of 10,000,000ml
8. **Negative Hydration Log**: Adding an intake of `-500ml` to steal or drain stats
9. **No-Reference Intake**: Creating an intake without a valid numeric `amount`

### Activity Abuse & Telemetry Spammers
10. **Malicious Cheer Spam**: Creating an activity with content of 150KB size
11. **Spoofed Activity Type**: Logging an activity with type `hack_system`
12. **Future Timestamp Inject**: Writing custom future server timestamps (`2090-01-01`)

## 3. Security Validation Rules
Our rule definitions inside `firestore.rules` will strictly prevent these exploits by checking types, sizes, ID formats, and ensuring value boundaries.
