# Fit Mirror login and email verification

Fit Mirror follows NaviPet’s account flow. A new user creates an account, enters a six-digit code from their email, and receives a session. Returning users sign in with their email and password.

```mermaid
flowchart TD
    Start[Open Fit Mirror] --> Choice{Have a verified account?}
    Choice -->|Yes| Login[Enter email and password]
    Login --> LoginAPI[POST /auth/login]
    LoginAPI --> Session[Save session and open the app]
    Choice -->|New account| Signup[Enter username, email and password]
    Signup --> Register[POST /auth/register]
    Register --> Mail[Supabase sends the signup code]
    Choice -->|Signup pending| Code[Enter six-digit code]
    Mail --> Code
    Code --> Verify[POST /auth/verify-otp with type register]
    Verify -->|Accepted| Session
    Verify -->|Invalid or expired| Code
    Code -->|Resend| Mail
```

The web and mobile screens share the Fit Mirror auth client. Verification uses a string so that a leading zero in a code is preserved. Both verification and password login store the session returned by the Fastify API. The resend button calls Supabase Auth directly.

## Email delivery

Point the app and Fastify API at the same Supabase project. Enable email confirmation and put `{{ .Token }}` in the **Confirm sign up** email template. Set up custom SMTP or a Send Email hook for delivery to addresses outside the Supabase project team.

To verify a deployment, sign up with a fresh address you control. Confirm that the email contains a six-digit code, submit it on the verification screen, and check that the app opens. Sign out and use the same email and password to sign back in. Use a second fresh address to check the resend and incorrect-code paths.
