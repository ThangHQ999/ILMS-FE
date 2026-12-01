# Strong password on registration, VietQR as the only payment method
2026-12-01. Plan approved in chat.

STATUS: PARTIAL
SUMMARY: Registration is refused until all four password levels are met, naming what is missing. VNPAY, MoMo, ZaloPay and card options are removed; paid upgrades from settings open the VietQR window on `/pricing?checkout=CODE`.
FILES: new auth/utils/password-rules.ts and test; auth.schema, useRegisterForm, VietQrCheckoutModal, PricingPageView, SubscriptionPlansModal, BillingTab, subscription.schema, vi.json, en.json.
CHECKS: typecheck passed; auth and settings tests passed; lint not run (no script); build not run. Browser (payment calls stubbed): billing tab, plan window, redirect to the QR window.
ASSUMPTIONS: "Special character" now counts anything that is not a letter, number or space.
RISKS / LIMITATIONS: [NOT VERIFIED] the registration error on screen (the page redirects signed-in users); a real order. The checkout window still falls back to a hard-coded order (ILMS972557 / ILMS682941) when creating one fails, so someone could transfer money with an unknown code. The backend has no password rule.
DEPLOYMENT: not deployed
NEXT: replace the hard-coded order with an error and a retry.

## Follow-up: no hard-coded payment order
- The checkout window shows a QR code and account only from an order the server created; while creating it says so, and on failure it shows an error with "Try again". Removes the first risk listed above.
- The order schema accepts null for optional text fields.
- CHECKS: typecheck passed; browser with stubbed payment calls: failure shows no code, retry shows the order. A real order was not created.
- [NOT VERIFIED] "I have transferred" still gives no message when the payment has not arrived.
