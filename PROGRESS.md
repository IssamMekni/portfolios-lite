# Progress

| Slice                           | Status                                                                                              | Branch                      | PR  |
| ------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------- | --- |
| 0.1 infra/bootstrap             | done                                                                                                | infra/bootstrap             | -   |
| 0.2 infra/testing-setup         | done                                                                                                | infra/testing-setup         | -   |
| 0.3 infra/supabase-setup        | done                                                                                                | infra/supabase-setup        | -   |
| 0.4 infra/ci-pipeline           | done                                                                                                | infra/ci-pipeline           | -   |
| 0.5 chore/design-tokens         | done                                                                                                | chore/design-tokens         | -   |
| 1.1 feature/auth                | done; RLS test execution deferred until 2027-01-18                                                  | feature/auth                | -   |
| 1.2 feature/profiles            | done; authenticated onboarding E2E and RLS tests deferred                                           | feature/profiles            | -   |
| 2.1 feature/templates           | done                                                                                                | feature/templates           | -   |
| 2.2 feature/templates-console   | done                                                                                                | feature/templates-console   | -   |
| 3.1 feature/projects            | done; authenticated E2E and cloud RLS verification deferred                                         | feature/projects            | -   |
| 4.1 feature/drafts              | done; authenticated E2E and cloud RLS verification deferred                                         | feature/drafts              | -   |
| 4.2 feature/drafts-editor       | implementation complete; authenticated E2E and cloud RLS verification deferred                      | feature/drafts-editor       | -   |
| 4.3 feature/drafts-projects-tab | done; authenticated E2E and cloud RLS verification deferred                                         | feature/drafts-projects-tab | -   |
| 4.4 feature/drafts-template-tab | done; authenticated E2E and cloud RLS verification deferred                                         | feature/drafts-template-tab | -   |
| 5.1 feature/publishing          | implementation complete; migration application and cloud RLS verification pending separate approval | feature/publishing          | -   |
| 5.2 feature/publishing-ui       | done                                                                                                | feature/publishing-ui       | -   |
| 5.3 feature/public-page         | implementation complete; production build and cloud/browser journeys need follow-up                 | feature/public-page         | -   |
| 6.1 chore/landing-page          | implementation complete; Lighthouse target verification pending                                     | chore/landing-page          | -   |
| 6.2 chore/account-settings      | implementation complete; credential-backed browser and cloud deletion verification pending          | chore/account-settings      | -   |
| fix username-length             | implementation complete; migration application pending                                              | fix/username-length         | -   |
| fix signup-duplicate-email      | implementation complete; check pending                                                              | fix/signup-duplicate-email  | -   |
| fix onboarding-prerender        | implementation complete; check pending                                                              | fix/onboarding-prerender    | -   |

**Next:** verify the Phase 6.1 Lighthouse target when a local production build and Lighthouse runner are available. Phase 6.2 unit and component behavior is covered; username route and account deletion effects need a dedicated cloud test account. Apply the new username length migration to the dedicated cloud project before relying on usernames longer than 30 characters there. Migration 0005 is applied to the non-production Lite project. Revisit deferred authenticated E2E and cloud RLS verification by 2027-01-18 and before any real production deployment.
