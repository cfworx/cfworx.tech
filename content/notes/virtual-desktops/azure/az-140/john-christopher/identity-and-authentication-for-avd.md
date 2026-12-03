---
title: "Identity and authentication for AVD"
date: 2026-12-03T05:30:00-08:00
description: "AZ-140 notes on AVD identities and sign-in: hybrid, cloud-only, federated, and external identities, the three authentication phases, MFA, and SSO."
draft: false
---

Which accounts can use AVD and how they prove who they are. The
course still says Azure AD; it's been Microsoft Entra ID since 2023,
and Azure AD Connect is Microsoft Entra Connect. The recording also
predates two big changes: external identities work now, and Windows
App replaced the Remote Desktop clients
([Microsoft's identity page](https://learn.microsoft.com/en-us/azure/virtual-desktop/authentication)).

## Identities

| Identity | Works? | What it takes |
| --- | --- | --- |
| AD DS only | No | Users must be in Entra ID |
| Hybrid | Yes | Synced with Entra Connect |
| Cloud-only | Yes | Entra joined session hosts |
| Third-party IdP | Yes | Federated with Entra ID |
| External (B2B) | Yes, now | Entra joined hosts, SSO |

- **Entra ID is always involved**, as the course says. A user who
  exists only in AD can't use AVD, even with AD FS in front of it.
- **Hybrid**: AD users synced up by Entra Connect
  ([Entra Connect post](/notes/virtual-desktops/azure/az-140/john-christopher/entra-connect-sync-setup/)),
  federated with AD FS or not. If the two accounts differ, like
  `user@contoso.local` in AD and `user@contoso.com` in Entra ID, AVD
  only works when the UPN or the SID matches between them.
- **Cloud-only** users need Entra joined session hosts; there's no AD
  account for an AD-joined host to sign them in with. Hybrid users can
  use Entra joined hosts too. FSLogix profiles for cloud-only users
  went generally available in May 2026.
- **Third-party IdP**, as the course says: it has to federate with
  Entra ID, the session hosts have to be Entra joined or hybrid
  joined, and Microsoft Entra authentication (SSO, below) has to be on.
- **One identity end to end.** Signing in to Entra ID as one account
  and to Windows as another, a local account included, isn't
  supported. Microsoft's list of what goes wrong: reconnecting to the
  wrong session host, wrong or missing info in the portal, App Attach
  errors, and skipping Entra ID authentication and Conditional Access.

## External identities

**Against the course**: "not supported" is out of date. Invited
guests (B2B) can use AVD, generally available in Windows App on
Windows, macOS, iOS, Android, and the web. What it takes:

- **Session hosts**: Windows 11 Enterprise, single or multi-session,
  24H2 or later with the September 2025 cumulative update, or Windows
  Server 2025 with the January 2026 one.
- **Entra joined** session hosts, with **single sign-on** on for the
  host pool.

The limits worth remembering:

- **No Kerberos or NTLM** to on-prem resources for guests.
- **Intune device configuration** assigned to a guest doesn't apply;
  assign it to the device.
- **Sign-in**: any of the tenant's identity providers except one-time
  passcode. On iOS and Android, the only social account that works is
  a Microsoft account set up in the Authenticator app; no Google or
  Facebook.
- **Not across clouds**, and not in Azure operated by 21Vianet.
- **Licensing**: a guest needs a license in your tenant, the same kind
  as an employee; one in their home tenant doesn't count. Per-user
  access pricing isn't a way to license guests
  ([licensing post](/notes/virtual-desktops/azure/az-140/john-christopher/recommend-avd-licensing-model/#per-user-access-pricing)).

## Three authentication phases

The course has two (service and session host). Microsoft now splits
it into three:

| Phase | Covers |
| --- | --- |
| Cloud service | Windows App to the AVD service |
| Remote session | Signing in to the session host |
| In-session | Apps and sites inside the session |

### Cloud service

Subscribing to the feed, connecting through the gateway, and uploading
diagnostics all authenticate to Entra ID. This is where Conditional
Access applies.

- **MFA** goes through Conditional Access, which needs Entra ID P1 or
  P2 and doesn't work with security defaults on. Microsoft's layout is
  two policies for the same user group, both requiring MFA: one for
  the **Azure Virtual Desktop** app (feed and gateway), one for
  **Windows Cloud Login** (session host sign-in when SSO is on). Keep
  their sign-in frequencies matched, turn off legacy per-user MFA, and
  don't put the **Azure Virtual Desktop Azure Resource Manager
  Provider** app in any policy
  ([MFA for AVD](https://learn.microsoft.com/en-us/azure/virtual-desktop/set-up-mfa)).
- **Don't block the Windows 365 app** either. Windows App signs in to
  it even for users who only have AVD.
- **Passwordless**: anything Entra ID supports, like Windows Hello for
  Business, FIDO2 passkeys, and the Authenticator app.
- **Smart cards**, against the course: AD FS isn't required anymore.
  Entra certificate-based authentication handles them without a
  federation server; AD FS still works.

### Remote session

- **Single sign-on with Microsoft Entra authentication** is what
  Microsoft recommends. The session host takes an Entra ID token, so
  there's no second prompt, and passwordless and third-party IdP
  sign-ins carry through. It needs Entra joined or hybrid joined hosts
  (AD-only isn't supported), a couple of tenant steps (turning on
  Entra authentication for DS and hiding the consent prompt), the host
  pool's **Microsoft Entra single sign-on** property
  ([DS properties](/notes/virtual-desktops/azure/az-140/john-christopher/configure-host-pool-session-host-settings/#rdp-properties)),
  and a Kerberos server object in AD for hybrid joined hosts. With it
  on, locking the session disconnects it by default
  ([SSO](https://learn.microsoft.com/en-us/azure/virtual-desktop/configure-single-sign-on)).
- **The course's hybrid "single sign-on"** is a different thing:
  signing in to the domain and landing in Entra ID too (Seamless SSO,
  or the sign-in token on hybrid joined PCs). It doesn't skip the
  session host prompt.
- **AD FS SSO** is supported too, for the Windows and web clients.
- **Without SSO**, users get a prompt every time or save their
  credentials, which Microsoft says to do only on secure devices.
- **Smart card and Windows Hello for Business** sign-ins to the host
  use Kerberos only, so the client needs line of sight to a domain
  controller: on the network, over VPN, or through a KDC proxy.

The course's list per client is for clients that are gone. In Windows
App, without SSO
([Windows App features](https://learn.microsoft.com/en-us/windows-app/compare-platforms-features?pivots=azure-virtual-desktop#authentication)):

| Credential | Platforms |
| --- | --- |
| Password | All of them |
| Smart card | Windows, macOS |
| WHfB certificate trust | Windows |
| WHfB key trust | Windows, with an RDP cert |
| Passkeys, Authenticator | Only with SSO |

Smart cards need smart card redirection, and on macOS Network Level
Authentication turned off too. With SSO, whatever got the user into
the service gets them into the session host.

### In-session

Signing in to apps and websites inside the session. Passkeys and
Windows Hello for Business work through WebAuthn redirection, on by
default with current Windows versions; the host pool's **WebAuthn
redirection** property (`redirectwebauthn:i:0`) turns it off. Entra ID
needs the FIDO2 security key method enabled for it. Smart cards in the
session need the card's drivers on the host and smart card
redirection.

## Quick reference

- Every AVD user is in Entra ID: hybrid (synced), cloud-only (Entra
  joined hosts), federated third-party, or external (Entra joined, SSO,
  Windows 11 24H2+).
- Hybrid accounts: UPN or SID has to match between AD and Entra ID.
- Same identity for the service and Windows, always.
- Phases: cloud service (Conditional Access, MFA), remote session
  (SSO), in-session (WebAuthn and smart card redirection).
- MFA: Conditional Access with P1/P2; two policies, Azure Virtual
  Desktop and Windows Cloud Login; no per-user MFA.
- Smart cards: Entra certificate-based auth or AD FS.
- SSO: Entra joined or hybrid joined hosts, the Entra SSO property,
  a Kerberos server object for hybrid.
- Guests: licensed in your tenant; no Kerberos to on-prem.
