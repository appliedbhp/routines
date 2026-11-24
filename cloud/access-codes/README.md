# Planner gift

Printed link: https://routines.getadhd.care/planner-gift/

PLANNER6 grants Family access for six calendar months from redemption, once per account. No credit card, checkout, subscription, receipt validation, or automatic renewal. It is deliberately a shared bearer offer, not proof of purchase. Existing lifetime or higher access remains effective; an administrator-reviewed Free restriction requires support first.

The link selects signup and passes an offer hint in signup metadata so it survives email confirmation on another device. Metadata grants no permissions: the service verifies the confirmed user, validates the active server-side code, and serializes redemption per account. The grant and unique redemption are inserted together. Revoking or expiring a grant does not reset redemption eligibility. Existing users may sign in through the link or redeem in Account (linked from Settings).

Deploy schema.sql through the database migration tool, then index.ts as routines-access-code. The function verifies the bearer via auth.getUser itself, including email confirmation and anonymous-user rejection. Tables and RPC are service-only; RLS is intentionally deny-all to browsers. verify.sql uses a rollback-only synthetic account.

To pause new redemptions, set enabled=false for PLANNER6. Existing grants continue until expiry. Administrative account details show the grant, reason, and expiry using the existing grant tools. No redemption emails or marketing messages are sent by this service.

Permission fix: the service has no direct auth.users access. A private, service-only confirmation lookup retains database confirmation checks without granting the service access to account records. Per-account advisory transaction locking replaces the auth row lock. Regression verification switches to service_role before redemption (superuser-only tests miss this failure). For existing installs apply fix-service-permissions.sql.
