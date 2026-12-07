---
title: "Per-user MFA in Microsoft Entra ID"
date: 2026-12-07T05:40:00-08:00
description: "AZ-140 notes on per-user MFA: the three states, app passwords, user and service settings, and why AVD users should get Conditional Access instead."
draft: false
---

The course turns on MFA for one of the synced test users, one user at
a time. That's per-user MFA, the oldest of the three ways to require
MFA (the
[basics post](/notes/virtual-desktops/azure/az-140/john-christopher/multifactor-authentication-basics/#turning-it-on)
has all three; the course skips security defaults). Microsoft calls it
legacy and doesn't recommend changing user states unless your licenses
don't include Conditional Access and you don't want security defaults
([per-user MFA](https://learn.microsoft.com/en-us/entra/identity/authentication/howto-mfa-userstates)).

## Finding it

- **Microsoft Entra ID** → **Users**, then **Per-user MFA** in the
  toolbar, in the Entra admin center or the Azure portal (the course's
  "Azure Active Directory"). On a narrow screen the button hides
  behind the **...** menu.
- **Role:** at least Authentication Policy Administrator.
- **Users, not groups.** Tick one user or several and pick an action.
  Anything by group is Conditional Access.

## The three states

| State | What it means |
| --- | --- |
| Disabled | Default; not enrolled |
| Enabled | Enrolled; registers at next sign-in |
| Enforced | MFA at sign-in; old apps need app passwords |

- **Enabled isn't optional**, against the course. A user with no MFA
  methods gets a registration prompt the next time their browser
  session or modern-auth token expires. Legacy authentication keeps
  working until they register, and registering moves them to Enforced
  on its own.
- **No need to click Enforce.** Microsoft says don't set it by hand
  unless the user has already registered or breaking their legacy apps
  is acceptable. The exception: a user who's re-enabled and doesn't
  re-register stays at Enabled, so that one needs moving by hand.
- **Conditional Access and security defaults don't change the state.**
  Users covered that way show Disabled, and that's correct. Microsoft's
  rule: don't enable or enforce per-user MFA if you use Conditional
  Access.

## App passwords

Enforcing pops a warning that users will need app passwords for
non-browser apps "such as Outlook or Lync".

- **What they are:** a generated password an old app uses in place of
  the real one, skipping the MFA prompt it can't handle. Microsoft's
  examples are Office 2010 and earlier and Apple Mail before iOS 11.
  Office 2013 and later do modern auth and don't need one. Lync's
  cloud side, Skype for Business Online, retired in July 2021.
- **The app doesn't create one**, against the course. The user
  generates it on their Security info page (or is asked to at the end
  of MFA registration) and types it into the app once. Microsoft
  suggests one per device, not one per app; 40 per user max.
- **Off by default.** Nobody can create one until service settings
  allow it.
- **Little left for them to unlock.** Exchange Online has switched off
  basic authentication for Outlook, EWS, ActiveSync, POP, and IMAP,
  which Microsoft notes also stops app passwords working with apps
  that can't do two-step verification. Outlook 2010 can't do modern
  auth at all
  ([basic auth in Exchange Online](https://learn.microsoft.com/en-us/exchange/clients-and-mobile-in-exchange-online/deprecation-of-basic-authentication-exchange-online)).
- **Turning them off** stops new ones, but existing app passwords keep
  working. Block legacy authentication with Conditional Access (or
  security defaults) to stop those too. Microsoft's numbers: legacy
  auth is behind more than 99% of password spray attacks and more than
  97% of credential stuffing
  ([block legacy auth](https://learn.microsoft.com/en-us/entra/identity/conditional-access/policy-block-legacy-authentication)).
- **A password reset doesn't revoke them.** After a compromise, delete
  them too
  ([app passwords](https://learn.microsoft.com/en-us/entra/identity/authentication/howto-mfa-app-passwords)).

## User MFA settings

The course's **Manage user settings**, now **User MFA settings**.
Three checkboxes:

| Checkbox | Effect |
| --- | --- |
| Provide contact methods again | Re-register MFA methods |
| Delete all app passwords | Legacy apps fail until new ones |
| Restore MFA on remembered devices | Ends "Don't ask again" |

- **Remembered devices**, against the course: nothing to do with
  restoring deleted users. It ends the "Don't ask again" trust, so the
  user does MFA again on every device. Microsoft's case for that is a
  lost or stolen device or a compromised account, and the action it
  points to now is **Revoke sessions**, which also clears the trusted
  status
  ([MFA settings](https://learn.microsoft.com/en-us/entra/identity/authentication/howto-mfa-mfasettings)).
- **The modern buttons** are on the user's **Authentication methods**
  page: **Require re-register MFA**, **Revoke sessions**, **Reset
  password**
  ([managing user methods](https://learn.microsoft.com/en-us/entra/identity/authentication/howto-mfa-userdevicesettings)).
- **Email isn't an MFA method**, against the course's "cell phone,
  email address". An email address works for password reset, not MFA.

## Service settings

**Service settings** on the Per-user MFA page, or **Entra ID** →
**Multifactor authentication** → **Additional cloud-based MFA
settings** (under Configure). Microsoft calls it a legacy portal.

| Setting | What it does |
| --- | --- |
| App passwords | Allow or block creating them |
| Trusted IPs | No MFA from listed public IPs |
| Verification options | Old method checkboxes |
| Remember MFA | "Don't ask again" for 1 to 365 days |

- **Federated users on my intranet** (under trusted IPs) is for AD FS
  federation
  ([sign-in methods](/notes/virtual-desktops/azure/az-140/john-christopher/entra-connect-sync-setup/#sign-in-methods)).
  It skips MFA only when AD FS adds the `insidecorporatenetwork` claim,
  meaning the sign-in came from inside the corporate network. From
  outside, MFA still applies; the course left out the intranet part.
- **Trusted IPs**, against the course: cloud MFA takes **public**
  ranges only, in CIDR, up to 50. Private ranges only ever worked with
  MFA Server, which stopped handling MFA requests on September 30,
  2024. Entra sees the public address a sign-in arrives from, so an
  attacker copying your private range at home gets nothing. The real
  risk runs the other way: everything leaving through a trusted public
  IP skips MFA, a compromised office PC included. It needs Entra ID
  P1, and Microsoft recommends Conditional Access named locations
  instead, which also handle IPv6.
- **Verification options**, against the course twice. The phone call
  asks you to press #; there's no code to enter. And Authenticator
  push uses number matching now: the user types the number from the
  sign-in screen into the app instead of just tapping approve
  ([number matching](https://learn.microsoft.com/en-us/entra/identity/authentication/how-to-mfa-number-match)).
  Since September 30, 2025, methods can't be managed here at all;
  that's the Authentication methods policy. Calls and texts are on
  their way out anyway
  ([basics post](/notes/virtual-desktops/azure/az-140/john-christopher/multifactor-authentication-basics/#against-the-course)).
- **Remember MFA:** ticking "Don't ask again for X days" at sign-in
  sets a persistent cookie in that browser. Another browser or cleared
  cookies means MFA again, and non-browser apps never show the option.
  Microsoft recommends at least 90 days; shorter makes Office apps
  prompt more often. It doesn't mix with Conditional Access sign-in
  frequency, and with P1 or P2 Microsoft suggests moving to sign-in
  frequency instead
  ([prompts and session lifetime](https://learn.microsoft.com/en-us/entra/identity/authentication/concepts-azure-multi-factor-authentication-prompts-session-lifetime)).

## Not for AVD

The course closes with "it's the same process" for AVD users. With
Entra-joined session hosts it isn't:

- **Entra-joined session hosts don't support it.** Connections fail
  until per-user MFA is off for the user. With Conditional Access
  alongside, users get "The sign-in method you're trying to use isn't
  allowed" or repeated prompts.
- **Microsoft's fix:** set every AVD user to **Disabled** here and
  require MFA only through Conditional Access, using the two policies
  in the
  [identity post](/notes/virtual-desktops/azure/az-140/john-christopher/identity-and-authentication-for-avd/#cloud-service)
  ([MFA for AVD](https://learn.microsoft.com/en-us/azure/virtual-desktop/set-up-mfa)).
  Conditional Access is the course's next lesson
  ([Conditional Access concepts](/notes/virtual-desktops/azure/az-140/john-christopher/conditional-access-concepts/)).

## From PowerShell

Old guides use MSOnline cmdlets like `Set-MsolUser`, but that module
stopped working in 2025. Microsoft Entra PowerShell, part of the Graph
SDK from the
[PowerShell post](/notes/virtual-desktops/azure/az-140/john-christopher/using-powershell-with-azure-ad/#az-vs-microsoft-graph-powershell),
reads and sets the state
([per-user MFA in Entra PowerShell](https://learn.microsoft.com/en-us/powershell/entra-powershell/how-to-manage-per-user-mfa?view=entra-powershell)):

```powershell
Install-Module Microsoft.Entra.Beta -Scope CurrentUser
Connect-Entra -Scopes 'Policy.ReadWrite.AuthenticationMethod'

# disabled, enabled, or enforced
Get-EntraBetaUserAuthenticationRequirement -UserId 'user@contoso.com'

# Turn it off for one user
Update-EntraBetaUserAuthenticationRequirement -UserId 'user@contoso.com' -PerUserMfaState 'disabled'
```

Changing it takes the same Authentication Policy Administrator role as
the portal; Global Reader can only read it.

## Quick reference

- Per-user MFA is legacy: only for tenants without Conditional Access
  that don't want security defaults, and never next to Conditional
  Access.
- Entra ID → Users → Per-user MFA; Authentication Policy
  Administrator. Users only, no groups.
- Disabled → Enabled (register at next sign-in) → Enforced (automatic
  once registered).
- App passwords: old non-browser apps, off by default, little use
  since Exchange Online dropped basic auth. Block legacy auth to stop
  existing ones.
- Lost device or compromised account: Revoke sessions and delete app
  passwords.
- Trusted IPs: public ranges only, P1, up to 50. Named locations are
  the better tool.
- Remember MFA: 1 to 365 days, per browser cookie, at least 90
  recommended. Sign-in frequency instead with P1/P2.
- AVD: per-user MFA Disabled for AVD users; Conditional Access only.
