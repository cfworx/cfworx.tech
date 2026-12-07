---
title: "Conditional Access concepts"
date: 2026-12-07T05:50:00-08:00
description: "AZ-140 notes on Conditional Access: signals, decisions, and enforcement, what each signal really covers, the grant and session controls, and what changed."
draft: false
---

The course's Conditional Access theory lesson; building a policy comes
next. Microsoft calls Conditional Access its Zero Trust policy engine:
it takes **signals**, makes a **decision**, and **enforces** it. A
policy is an if-then statement: if a user wants to reach this resource
under these conditions, then they have to do this
([what is Conditional Access](https://learn.microsoft.com/en-us/entra/identity/conditional-access/overview)).

- **Licensing:** Entra ID P1 (Microsoft 365 Business Premium and
  Microsoft 365 E3 include it). Risk-based conditions need P2. Security defaults have
  to be off, so it's one or the other
  ([turning MFA on](/notes/virtual-desktops/azure/az-140/john-christopher/multifactor-authentication-basics/#turning-it-on)).
- **Where:** **Entra ID** → **Conditional Access**. Creating policies
  takes at least Conditional Access Administrator; Security Reader can
  look.

## How a policy is evaluated

- **Assignments, then access controls.** Assignments are who (users,
  groups, roles, guests), what (target resources), where (network),
  and conditions. Access controls are block, grant with requirements,
  or session controls.
- **Everything has to match.** Inside a policy, all assignments must
  apply for it to trigger. Across policies, every policy that applies
  must be satisfied: one wants MFA, another a compliant device, the
  user needs both.
- **It runs after the first factor.** The first factor (usually the
  password) has to succeed before Conditional Access looks at
  anything, so it isn't a front line against things like denial of
  service.
- **Checked when a token is issued**, not constantly as the course's
  "even when that user is logged in, it's being rechecked" suggests.
  That's sign-in and each token refresh, and access tokens last an
  hour by default. A user added to a targeted group isn't covered
  until their next token.
- **Continuous access evaluation** closes that gap for Exchange
  Online, SharePoint Online, Teams, and Microsoft Graph. They act on a
  disabled or deleted account, a password change, revoked sessions,
  MFA being enabled, or high user risk within minutes (up to 15), and
  on an IP location change right away. Tokens for those services can
  then last up to 28 hours
  ([continuous access evaluation](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-continuous-access-evaluation)).

## Zero Trust

- **Three principles:** verify explicitly, use least privilege, and
  assume breach (Microsoft now words it "assume compromise")
  ([Zero Trust overview](https://learn.microsoft.com/en-us/security/zero-trust/zero-trust-overview)).
- **The course's first list** (identities, endpoints, apps, data,
  infrastructure, network) is Zero Trust's technology pillars, not
  Conditional Access signals. Microsoft has since added AI as a
  seventh.
- **Old names on the slide:** Microsoft Cloud App Security is
  Defender for Cloud Apps (the course says so later), and Microsoft
  Information Protection is Microsoft Purview Information Protection.

## Signals

| Signal | What it covers |
| --- | --- |
| Users and groups | Who's signing in |
| Network | Public IP ranges, countries |
| Device | Platform, compliance, filters |
| Application | The resource being accessed |
| Risk | ID Protection user and sign-in risk |
| Defender for Cloud Apps | Session monitoring and control |

- **Users and groups** also covers directory roles, guests, workload
  identities, and AI agents (preview).
- **Network**, against the course's "subnets of your network": Entra
  only sees the public address a network goes out on, never the
  private one. Named locations are public IPv4 or IPv6 ranges, or
  countries by IP or by GPS from Authenticator. Marking a range
  trusted also sharpens ID Protection's risk scoring. The MFA trusted
  IPs from
  [service settings](/notes/virtual-desktops/azure/az-140/john-christopher/per-user-mfa/#service-settings)
  show up here as "MFA Trusted IPs", which Microsoft doesn't recommend
  ([network assignment](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-assignment-network)).
- **Device**, against the course: nothing marks a device untrusted
  unless you set it up. An Intune compliance policy decides what
  compliant means, like a minimum OS version for the old unpatched
  phone, or with Defender for Endpoint connected, a maximum machine
  risk score. Conditional Access then requires a compliant device
  ([Defender for Endpoint and Conditional Access](https://learn.microsoft.com/en-us/defender-endpoint/configure-conditional-access)).
  Device platform comes from the user agent, which can be faked, so it
  targets policies rather than proving anything. The old device state
  condition is deprecated; filter for devices replaces it.
- **Application** means the resource being signed in to, like Exchange
  Online or Azure Virtual Desktop, not the email app on the phone.
  Trusting Outlook over some random mail app is the client apps
  condition or the app protection policy grant (below).
- **Risk** comes from Entra ID Protection (P2). The course's New York
  then China sign-in is **atypical travel**, calculated in real time
  once a user has about 14 days or 10 sign-ins of history. The 2 AM
  example isn't on Microsoft's detection list: unfamiliar sign-in
  properties looks at IP, ASN, location, device, browser, and tenant IP
  subnet, not the clock
  ([risk detections](https://learn.microsoft.com/en-us/entra/id-protection/concept-identity-protection-risks)).
  Microsoft set October 1, 2026 to retire the legacy risk policies in
  ID Protection; risk policies belong in Conditional Access.
- **Defender for Cloud Apps** plugs in through the **Conditional
  Access App Control** session control: block downloads, cut, copy,
  and print, and monitor risky sessions. It needs its own license on
  top of P1.
- **Also there now:** insider risk from Microsoft Purview, and
  authentication flows (preview) for blocking device code flow.

## Decisions

The course's three outcomes: block, grant with requirements, or grant
with lighter session restrictions.

| Grant control | Notes |
| --- | --- |
| Block access | Most restrictive; test first |
| Require MFA | Windows Hello for Business counts |
| Authentication strength | Like phishing-resistant only |
| Compliant device | Intune (partner MDM on Windows) |
| Hybrid joined device | Domain-joined Windows only |
| App protection policy | Intune MAM on the app |
| Password change | User risk policies only |
| Terms of use | Accept before access |

- **More than one control:** require all of them (the default) or any
  one of them
  ([grant controls](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-conditional-access-grant)).
- **Approved client app is on its way out.** From June 30, 2026,
  policies using it are read-only: they still enforce, but can't be
  created or edited. New policies use **Require app protection
  policy**, which Windows App, the AVD client, supports on iOS and
  Android
  ([migrating approved client app](https://learn.microsoft.com/en-us/entra/identity/conditional-access/migrate-approved-client-app)).
- **Password change**, against the course's "recently changed your
  password": it forces a secure password change after MFA, only in a
  user risk policy targeting all resources, and can't be combined with
  other controls. The newer **Require risk remediation** also handles
  passwordless users.
- **Require MFA doesn't force a fresh sign-in.** An MFA claim already
  in the session satisfies it. Making users sign in again is the
  **sign-in frequency** session control.
- **Session controls** are the lighter restrictions: app enforced
  restrictions (Exchange Online and SharePoint Online), Conditional
  Access App Control, sign-in frequency, persistent browser session,
  customizing continuous access evaluation, and disabling resilience
  defaults.

## Before building one

- **Exclude break-glass accounts** so a bad policy can't lock everyone
  out.
- **Start in report-only** and check the sign-in logs, and use the
  **What If** tool before turning a block on.
- **Microsoft-managed policies** may already be there. Microsoft adds
  them in report-only and turns them on no sooner than 30 days later
  unless they're set to Off
  ([managed policies](https://learn.microsoft.com/en-us/entra/identity/conditional-access/managed-policies)).
- **For AVD**, the targets are the **Azure Virtual Desktop** app and
  **Windows Cloud Login**, in two policies
  ([identity post](/notes/virtual-desktops/azure/az-140/john-christopher/identity-and-authentication-for-avd/#cloud-service)).
  Per-user MFA has to be off for those users
  ([per-user MFA](/notes/virtual-desktops/azure/az-140/john-christopher/per-user-mfa/#not-for-avd)).

## Quick reference

- If-then: assignments (users, resources, network, conditions), then
  access controls (block, grant with requirements, session controls).
- Runs after the first factor, when a token is issued. Continuous
  access evaluation adds near real time revocation for Exchange,
  SharePoint, Teams, and Graph.
- P1 for Conditional Access, P2 for risk. Security defaults off.
- Network: public IP ranges or countries; private IPs are invisible.
- Device trust: Intune compliance (minimum OS, Defender for Endpoint
  risk) or hybrid join.
- Approved client app: read-only from June 30, 2026; use app
  protection policy.
- Risk policies live in Conditional Access, not ID Protection.
- Report-only, What If, and break-glass exclusions before turning
  anything on.
