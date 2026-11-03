# R2_5 Stage A V3 - Guard order

All destination, OID, collision, raw-policy, B01, R2_4 fingerprint and privilege guards execute before the table lock and before either CREATE FUNCTION. No CREATE, GRANT, REVOKE or policy mutation precedes the guard block.

First potentially mutating statement: CREATE FUNCTION after the guard block and LOCK TABLE.
