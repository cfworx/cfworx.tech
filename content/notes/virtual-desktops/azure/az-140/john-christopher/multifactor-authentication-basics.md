---
title: "Multifactor authentication basics"
date: 2026-12-07T05:30:00-08:00
description: "AZ-140 notes on MFA: the three factors, why two of the same isn't MFA, Entra's methods, phishing-resistant sign-in, and the SMS and voice retirement."
draft: false
---

The course's MFA theory lesson; turning it on comes next. Microsoft's
own number for why it matters: MFA blocks more than 99.2% of account
compromise attacks
([identity best practices](https://learn.microsoft.com/en-us/azure/security/fundamentals/identity-management-best-practices#enforce-multifactor-verification-for-users)).

## The three factors

| Factor | Examples |
| --- | --- |
| Something you know | Password, PIN, security questions |
| Something you have | Smart card, token, phone |
| Something you are | Fingerprint, face, iris, voice |

- **Two different factors**, as the course says. A password plus a PIN
  is still one factor; so is a token plus a phone. The military CAC is
  the classic real pair: the card (have) and its PIN (know).
- **Some methods are both factors at once.** A passkey or Windows Hello
  for Business is a key on a device (have) unlocked with a PIN or a
  biometric (know or are). NIST files them as multi-factor
  cryptographic authenticators
  ([NIST mapping](https://learn.microsoft.com/en-us/entra/standards/nist-authenticator-types)).

## Entra's MFA methods

| Method | How it works |
| --- | --- |
| Authenticator push | Approve the sign-in on the phone |
| OATH code | 6 digits every 30 or 60 seconds, app or key fob |
| Passkey (FIDO2) | Security key, or a passkey on the phone |
| Windows Hello | The PC plus a PIN or biometric |
| Certificate | Smart card and PIN, like a CAC |
| Text message | Code sent by SMS; retiring |
| Phone call | Answer and press #; retiring |

- **The Authenticator app** is Microsoft's pick for flexibility: push
  approvals, codes, and passkeys in one app
  ([planning MFA](https://learn.microsoft.com/en-us/entra/identity/authentication/howto-mfa-getstarted)).
- **Turn on more than one method** so users have a backup when the
  phone is lost.

## Against the course

- **A texted code isn't "HOTP".** HOTP is an OATH standard based on a
  counter, and Entra doesn't support it. The rotating codes on key
  fobs and authenticator apps are TOTP, time based, which Entra does
  support. A texted code is just a one-time code sent over SMS
  ([OATH tokens](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-authentication-oath-tokens)).
- **The phone call says press #**, not 1.
- **Text messages and phone calls are on their way out.** NIST
  doesn't recommend them because of SIM swaps and number porting,
  though they still beat a password alone. Microsoft went further:
  passkeys became the default on September 1, 2026, switched on
  automatically for users who had SMS or voice. Microsoft stops
  sending the texts and calls itself on February 1, 2027 (July 1,
  2027 for Global Administrators and external users). After that,
  SMS and voice only work through a telephony provider you sign up
  with in the Microsoft Security Store
  ([SMS and voice retirement](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-sms-voice-retirement)).
- **The phone is still the usual "something you have"**, as the
  course says, but as the Authenticator app, not a phone number.

## Phishing-resistant MFA

Codes and push approvals can still be phished: an attacker tricks the
user into handing over the code or approving the prompt. Microsoft
recommends methods that can't be phished
([authentication methods](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-authentication-methods)):

- Windows Hello for Business
- Passkeys: FIDO2 security keys, passkeys in Authenticator, synced
  passkeys
- Certificate-based authentication, the smart card model
- Platform Credential for macOS

## Turning it on

The course demos this next. The three ways:

| Option | Fits |
| --- | --- |
| Security defaults | Free tenants; on or off for everyone |
| Conditional Access | Entra ID P1 or P2; per user, app, and condition |
| Per-user MFA | Legacy; only without the other two |

- **Conditional Access** is Microsoft's recommended way. Security
  defaults have to be off to use it, and per-user MFA shouldn't be
  turned on alongside it
  ([MFA licensing](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-mfa-licensing)).
  For AVD's two-policy layout, see the
  [identity post](/notes/virtual-desktops/azure/az-140/john-christopher/identity-and-authentication-for-avd/#cloud-service).
- **Which methods are allowed** lives in the Authentication methods
  policy. Managing them in the old MFA and SSPR policies stopped
  working on September 30, 2025.
- **Azure requires MFA anyway.** Since October 2024 it's been
  required to sign in to the Azure portal and the Entra and Intune
  admin centers. Since October 1, 2025, it's also required for
  creating, changing, or deleting resources from Azure CLI, Azure
  PowerShell, the mobile app, infrastructure-as-code tools, and the
  REST API; tenants could only postpone that to July 1, 2026. So the
  lab's PowerShell work needs an account that can do MFA, and scripts
  running as a user account should move to a managed identity or
  service principal
  ([mandatory MFA](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-mandatory-multifactor-authentication)).

## Quick reference

- Know, have, are. MFA is two different ones; passkeys and Windows
  Hello are both at once.
- Entra methods: Authenticator, OATH TOTP codes, passkeys, Windows
  Hello, certificates. No HOTP.
- SMS and voice: not recommended; Microsoft-provided delivery ends
  February 1, 2027 (July 1, 2027 for Global Admins and external
  users).
- Phishing-resistant: Windows Hello, passkeys, certificates.
- Enforce with Conditional Access (P1/P2) or security defaults (free).
  No per-user MFA alongside Conditional Access.
- Azure portal, CLI, PowerShell, and APIs require MFA for admin work
  now.
