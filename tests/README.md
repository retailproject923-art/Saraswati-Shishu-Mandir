# Non-AI QA scope

Automated quality gate covers:
- JavaScript parse checks for the main app, role portal, fee portal, and server endpoints.
- All standalone portal manifests and duplicate HTML IDs.
- Preview HTTP smoke tests for the main app, three role entry pages, fee portal, PWA assets, and access-control endpoint behavior.
- Public Supabase read checks and private-table anonymous denial.
- Mobile/tablet browser navigation: exactly three swipe pages, feature tile counts (16/10/12), selected-tab state, module open/close, bottom Back button placement, and uncaught page errors.

AI endpoints are intentionally excluded.

Authenticated business workflows (management mutations, fee confirmation, attendance photo/GPS, payroll, live-class hosting/joining, store checkout/payment, donation verification, and parent/student privacy) must be run with disposable role test accounts and then cleaned up. No production student, attendance, fee, order, or donation records are created by this smoke suite.
