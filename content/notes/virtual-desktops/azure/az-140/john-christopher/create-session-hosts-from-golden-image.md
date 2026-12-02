---
title: "Create session hosts from a golden image"
date: 2026-12-02T05:55:00-08:00
description: "AZ-140 notes on adding session hosts from a gallery image: the registration key, picking the image, settings that matter, assigning users, and cleanup."
draft: false
---

What the golden image is for. The course takes the empty host pool
from the
[PowerShell lesson](/notes/virtual-desktops/azure/az-140/john-christopher/automate-avd-creation-powershell-cli-arm-bicep/),
adds one session host built from the gallery image, assigns a user,
and then deletes it all. Most of the wizard is the same as the
[portal lesson](/notes/virtual-desktops/azure/az-140/john-christopher/create-host-pools-session-hosts-portal/#session-hosts),
with the same corrections.

## Registration key

Host pool → **Registration key** → **Generate new key**, with an
expiry date and time.

- **At least an hour, at most 27 days.** The course sets it a minute
  past the current time and gets "expiration value must be between one
  hour and 30 days", then thinks it typoed. It didn't; a minute away
  never works. Microsoft suggests 1 to 4 hours for an interactive
  rollout. The recording's 30 days is now 27
  ([add session hosts](https://learn.microsoft.com/en-us/azure/virtual-desktop/add-session-hosts-host-pool)).
- **It's what lets a VM join the pool**, so treat it like a password
  while it's valid. The portal's **Add** uses it without any copying.
- **From a script**, it's the first of three steps
  ([session hosts from code](/notes/virtual-desktops/azure/az-140/john-christopher/automate-avd-creation-powershell-cli-arm-bicep/#session-hosts-from-code)).

## Adding the session host

Host pool → **Session hosts** → **Add**. **Basics** is locked to the
existing pool; the settings are on **Virtual machines**.

| Setting | Course | Notes |
| --- | --- | --- |
| Name prefix | pshost | Up to 11 characters |
| Availability | None | Lab only |
| Security type | Standard | Has to suit the image |
| Image | The golden image | From the gallery |
| Number of VMs | 1 | |
| OS disk | Standard HDD | Premium SSD for production |
| Boot diagnostics | Off | |
| Inbound ports | RDP, HTTP, HTTPS | No |
| Domain | Active Directory | OU: No |

- **Image**: **See all images** → **My items** → **Shared images**
  for gallery images (**My images** lists managed images). Pick a VM
  size that matches the image's generation; Windows 11 is Gen2
  ([custom images in AVD](https://learn.microsoft.com/en-us/azure/virtual-desktop/create-custom-image-templates)).
- **Security type**: the course keeps **Standard**, which fits an
  image captured from a Standard VM. Trusted launch, Microsoft's
  recommendation, needs an image definition whose security type is
  Trusted launch or Trusted launch supported. A definition captured
  from a Trusted launch VM is Trusted launch only, so its session
  hosts have to be too
  ([Trusted launch images](https://learn.microsoft.com/en-us/azure/virtual-machines/trusted-launch-portal)).
- **One image per pool.** Microsoft says every session host in a host
  pool should match: size, image, name prefix, and identity (all AD or
  all Entra ID). Moving a pool to a new version is a replacement, not
  a mix
  ([rolling it out](/notes/virtual-desktops/azure/az-140/john-christopher/modify-a-session-host-image/#rolling-it-out)).
- **Inbound ports: No.** AVD doesn't need them, and Microsoft's own
  table for this wizard says so. It also suggests an NSG on the subnet
  instead of one per VM.
- **Specify domain or unit = No** still joins, using the domain join
  account's UPN suffix, and puts the computer in the default Computers
  container, where GPOs can't be linked. An OU for session hosts is
  where their own GPOs go, and those override the image's local
  policy, like automatic updates off
  ([automatic updates](/notes/virtual-desktops/azure/az-140/john-christopher/modify-a-session-host-image/#automatic-updates-off)).
- **What the portal adds**: the AVD agent through the DSC extension,
  the domain join, and the Windows license type
  ([license post](/notes/virtual-desktops/azure/az-140/john-christopher/apply-windows-license-session-host/)).
  That's why the image has no agent of its own
  ([customizing](/notes/virtual-desktops/azure/az-140/john-christopher/create-a-golden-image/#customizing)).
- **Leave WinRM on** in the image. Microsoft lists it as a
  prerequisite because the DSC step needs it.

## Assigning users and connecting

The course opens the PowerShell pool's desktop application group →
**Assignments** → **Add** and picks its test user, as in the
[portal lesson](/notes/virtual-desktops/azure/az-140/john-christopher/create-host-pools-session-hosts-portal/#assigning-users).
Groups beat single users. The course stops at "open up RDP"; the
client for that is Windows App now
([connecting](/notes/virtual-desktops/azure/az-140/john-christopher/create-host-pools-session-hosts-portal/#connecting)).

## Cleaning up

The course selects everything starting with its PS prefix in the
resource group and deletes it.

- **Microsoft's order** for a host pool: remove its application
  groups, then the host pool. Removing the host pool unregisters its
  session hosts but leaves the VMs, which get deleted separately
  ([delete a host pool](https://learn.microsoft.com/en-us/azure/virtual-desktop/delete-host-pool)).
- **Sign users out first.** Deleting a session host with sessions on
  it loses their work.
- **Leftovers** outside Azure: the session host's computer object in
  AD, created by the domain join.
- **The gallery stays.** The course keeps the golden image for the
  next lessons.

## Quick reference

- Registration key: 1 hour to 27 days; 1 to 4 hours for a normal
  rollout. Treat it as a secret.
- Image: See all images → My items → Shared images. VM size matches
  the image's generation.
- Security type has to fit the image definition. Trusted launch needs
  a Trusted launch or Trusted launch supported definition.
- Same image, size, prefix, and identity for every host in a pool.
- No public inbound ports; an OU for session hosts; WinRM left on in
  the image.
- Cleanup: app groups, then host pool, then the VMs and AD computer
  objects.
