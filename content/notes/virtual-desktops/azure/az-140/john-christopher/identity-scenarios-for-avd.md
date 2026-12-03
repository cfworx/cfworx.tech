---
title: "Identity scenarios for AVD"
date: 2026-12-03T05:45:00-08:00
description: "AZ-140 notes on AVD identity scenarios: AD DS with Entra Connect, Entra ID only, Entra Domain Services, DCs in Azure, and the network each one needs."
draft: false
---

The course's whiteboard of where users and session hosts can live.
One rule runs through all of it: users always sign in through
Microsoft Entra ID, and the scenario decides what the session hosts
join
([identity post](/notes/virtual-desktops/azure/az-140/john-christopher/identity-and-authentication-for-avd/#identities)).
The course's Azure AD Connect is Microsoft Entra Connect now, and its
"Azure AD DS" is Microsoft Entra Domain Services.

Microsoft's list of supported scenarios
([prerequisites](https://learn.microsoft.com/en-us/azure/virtual-desktop/prerequisites#identity)):

| Scenario | Session hosts join | Users |
| --- | --- | --- |
| Entra ID + AD DS | AD DS or Entra ID | Synced from AD |
| Entra ID + Entra DS | Entra DS or Entra ID | Synced to Entra DS |
| All three | Entra DS | Synced from AD |
| Entra ID only | Entra ID | Cloud-only, guests |

One join type per host pool: Entra joined hosts only with other Entra
joined hosts.

## AD DS with Entra Connect

The most common setup, as the course says. Entra Connect syncs the AD
users up to Entra ID
([Entra Connect post](/notes/virtual-desktops/azure/az-140/john-christopher/entra-connect-sync-setup/)),
and the session hosts join the domain (or Entra ID).

- **Line of sight to the DCs.** AD-joined session hosts need the
  VNet's DNS pointed at the DCs and, with the DCs on-prem, a VPN or
  ExpressRoute to reach them
  ([session host VNet](/notes/virtual-desktops/azure/az-140/john-christopher/avd-internet-and-on-premises-connectivity/#the-session-host-vnet)).
- **The domain join account** can't have MFA on it.
- **Intune** on AD-joined session hosts needs Entra hybrid join, set up
  through Entra Connect.
- **The course's "seamless single sign-on"** signs domain users in to
  Entra ID too. For Windows 10 and 11, Microsoft recommends hybrid join
  instead, which does the same with a sign-in token
  ([sign-in methods](/notes/virtual-desktops/azure/az-140/john-christopher/entra-connect-sync-setup/#sign-in-methods)).
  Neither one skips the session host's password prompt; AVD's own
  single sign-on does that
  ([remote session](/notes/virtual-desktops/azure/az-140/john-christopher/identity-and-authentication-for-avd/#remote-session)).

## Entra ID only

No domain at all. The course's workgroup PCs and Macs fit here: the
device doesn't join anything, the user signs in to Windows App with an
Entra ID account, and the session hosts are Entra joined.

- **SSO matters more here.** Without it, Entra joined hosts only take
  connections from Windows PCs joined or registered to the same
  tenant. Anything else (a workgroup PC, a Mac, a browser) needs the
  `targetisaadjoined:i:1` property and can only use a password
  ([Entra joined session hosts](https://learn.microsoft.com/en-us/azure/virtual-desktop/azure-ad-joined-session-hosts)).
- **Sign-in roles.** In a standard host pool, users need **Virtual
  Machine User Login** on the VMs, and admins **Virtual Machine
  Administrator Login**. Host pools with a session host configuration
  skip this.
- **The course's "Linux shop with a federated server"** is a
  third-party identity provider federated with Entra ID. The
  certificates are how the federation trust signs its tokens. The
  session hosts have to be Entra joined or hybrid joined, with Entra
  single sign-on on.

## Microsoft Entra Domain Services

A managed domain, as the course says: Microsoft runs two domain
controllers in your chosen region, and there are no VMs to patch or
back up
([Entra Domain Services](https://learn.microsoft.com/en-us/entra/identity/domain-services/overview)).
It does domain join, Group Policy, LDAP, and Kerberos and NTLM. What
the course skips:

- **Its own domain.** It gets its own namespace, separate from any
  on-prem AD.
- **One-way sync** from Entra ID: users, groups, and password hashes
  come down, nothing goes back up. Users, passwords, and group
  memberships can't be changed in it; custom OUs can.
- **Password hashes.** Entra ID doesn't keep the NTLM and Kerberos
  hashes until Domain Services is turned on. Cloud-only users have to
  change their password before they can sign in to the managed domain,
  and synced users need Entra Connect's password hash sync
  ([how sync works](https://learn.microsoft.com/en-us/entra/identity/domain-services/synchronization)).
- **Joining session hosts** takes a member of the **AAD DC
  Administrators** group.
- **Gives up**: AVD's Entra single sign-on and Intune, neither of
  which works on hosts joined to it.

## Domain controllers in Azure

What the course runs: AD DS on a VM in the VNet
([DC post](/notes/virtual-desktops/azure/az-140/john-christopher/ad-ds-domain-controller-in-azure/)),
the VNet's DNS pointed at it
([VNet DNS](/notes/virtual-desktops/azure/az-140/john-christopher/public-dns-zone-and-vnet-dns/#pointing-the-vnets-dns-at-the-dc)),
and session hosts joined to it.

- **With an on-prem domain too**, DCs in Azure are extra DCs for it,
  and they need a VPN gateway or ExpressRoute back to replicate.
- **The course's "up to 100 Gbps"** is ExpressRoute Direct, with
  10, 100, or 400 Gbps ports. Regular provider circuits run from
  50 Mbps to 10 Gbps
  ([connecting on-prem](/notes/virtual-desktops/azure/az-140/john-christopher/vnets-and-subnets-concepts/#connecting-on-prem)).
- **Microsoft pitches Entra Domain Services** as the way to avoid
  running DCs on Azure VMs, for apps that still need a domain.

## Where it's heading

The course says Microsoft wants everything in Entra ID eventually.
Microsoft's own version is its road to the cloud: five states from
"cloud attached" to "100% cloud", moved through at each organization's
pace, with AD shrinking along the way and no date for retiring it
([road to the cloud](https://learn.microsoft.com/en-us/entra/architecture/road-to-the-cloud-posture)).
New devices should be Entra joined, not hybrid joined
([Microsoft's guidance](https://learn.microsoft.com/en-us/entra/architecture/road-to-the-cloud-establish#optional-tasks)).
More in the
[cloud foundations post](/notes/virtual-desktops/azure/az-140/john-christopher/microsoft-cloud-foundations/#where-its-heading).

## Quick reference

- Users are always in Entra ID. The scenario is what the session hosts
  join: AD DS, Entra Domain Services, or Entra ID.
- AD DS: Entra Connect, DNS and a path to the DCs, no MFA on the join
  account, hybrid join for Intune.
- Entra ID only: SSO, or `targetisaadjoined:i:1` and passwords;
  Virtual Machine User Login in standard host pools.
- Entra Domain Services: its own namespace, one-way sync, password
  hashes needed, AAD DC Administrators to join, no AVD SSO or Intune.
- DCs in Azure: VPN or ExpressRoute to on-prem. ExpressRoute Direct is
  10, 100, or 400 Gbps.
- Microsoft's direction: AD minimization at your own pace, Entra join
  for new devices.
