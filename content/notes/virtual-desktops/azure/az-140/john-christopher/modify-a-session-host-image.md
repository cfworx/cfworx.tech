---
title: "Modify a session host image"
date: 2026-12-02T05:45:00-08:00
description: "AZ-140 notes on updating a golden image: a new VM from the last snapshot, automatic updates off, the next gallery version, and replacing session hosts."
draft: false
---

Version 0.0.1 came out of the
[golden image post](/notes/virtual-desktops/azure/az-140/john-christopher/create-a-golden-image/).
This lesson makes 0.0.2: change the image, capture it again, add the
new version to the gallery. The course reuses the same VM; Microsoft's
steps start from the last snapshot instead. Either way, a new version
changes nothing until session hosts are rebuilt from it.

| Step | Course | Microsoft |
| --- | --- | --- |
| Start from | The old reference VM | A new VM from the final snapshot |
| Changes | Local policy, apps | Same, then a new snapshot |
| Sysprep | Same VM, again | The new VM |
| Capture | Managed image | Into the gallery |
| Version | Add version, 0.0.2 | Set during the capture |
| VM after | Kept | Deleted |

## Against the course

- **Don't start the old reference VM again.** The last lesson's
  capture had **Automatically delete this virtual machine** ticked, so
  it's gone, and that's what Microsoft wants: delete the base VM after
  capturing, never capture the same VM twice, and build the next
  version on a new VM from the last snapshot
  ([golden image steps](https://learn.microsoft.com/en-us/azure/virtual-desktop/set-up-golden-image)).
  A VM that's been generalized can't be restarted anyway
  ([generalize](https://learn.microsoft.com/en-us/azure/virtual-machines/generalize)).
- **Don't patch a session host and capture it either.** Microsoft: an
  image of a VM that's already in a host pool conflicts with that VM,
  and VMs built from it won't work.
- **Managed image, then Add version** works, but it's two steps where
  one will do, and the first is the legacy image type, which can't be
  made from Trusted launch VMs. Capturing straight into the gallery's
  existing definition creates the version. A managed image you already
  have goes in with **Add version** (source **Managed image**, same
  region; the course found a new one can take a minute to show up in
  the list) or **Clone to a VM image** on the image itself
  ([image versions](https://learn.microsoft.com/en-us/azure/virtual-machines/image-version),
  [migrating](https://learn.microsoft.com/en-us/azure/virtual-machines/migration/migration-managed-image-to-compute-gallery)).
- **Version numbers aren't "whatever you want".** They're
  major.minor.patch in whole numbers, and "latest" is the highest one,
  so 0.0.2 after 0.0.1 is right. A date works too (2026.12.2), as long
  as the numbers only go up.
- **Replication**: the course skips it, fine for a lab. Production
  wants three or more replicas
  ([capturing](/notes/virtual-desktops/azure/az-140/john-christopher/create-a-golden-image/#capturing)).

## The next version, Microsoft's way

1. **New VM from the final snapshot**: snapshot → **Create disk**,
   then the disk → **Create VM**. It boots as the reference VM was
   before Sysprep, apps and all
   ([VM from a disk](https://learn.microsoft.com/en-us/azure/virtual-machines/attach-os-disk)).
2. **Make the changes**: Windows updates, app upgrades, new apps, and
   settings like the one below. Same rules as the first build: not
   domain joined (or removed before Sysprep), no AVD agent
   ([customizing](/notes/virtual-desktops/azure/az-140/john-christopher/create-a-golden-image/#customizing)).
3. **Snapshot again.** That one is next time's starting point.
4. **Sysprep, then Stop** until it shows Stopped (deallocated), same
   as before
   ([Sysprep](/notes/virtual-desktops/azure/az-140/john-christopher/create-a-golden-image/#sysprep)).
5. **Capture** into the gallery: same definition, next version number,
   delete the VM after.
6. **Replace the session hosts** (below).

Doing that by hand every month is the part Image Builder and AVD's
custom image templates replace. They rebuild the image from a
template, Windows updates included
([Image Builder post](/notes/virtual-desktops/azure/az-140/john-christopher/azure-vm-image-builder/)).

## Automatic updates off

The course's example change, in `gpedit.msc`: **Computer
Configuration** → **Administrative Templates** → **Windows
Components** → **Windows Update** → **Manage end user experience** →
**Configure Automatic Updates** → **Disabled**.

- **Why**: Microsoft's AVD image prep says to turn it off. Pooled
  hosts get updates from the next image, not on their own in the
  middle of a shift
  ([image prep](https://learn.microsoft.com/en-us/azure/virtual-desktop/set-up-customize-master-image)).
- **The same as a command**, from an elevated prompt. `reg add`
  creates the key if it isn't there yet:

```text
reg add HKLM\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate\AU /v NoAutoUpdate /t REG_DWORD /d 1 /f
```

- **Domain GPOs win**, as the course says. Local policy is applied
  first, then GPOs linked to the site, domain, and OUs, and those
  override it. The image's setting holds until a domain GPO sets the
  same policy
  ([GPO processing](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/group-policy/group-policy-processing)).
- **Pooled multi-session only.** Microsoft's update guidance
  recommends image-based updates for Windows multi-session, where
  Windows Update is "not recommended". For personal desktops on
  Windows 11 Enterprise it's the other way round: Windows Update or
  Autopatch in place, so don't bake **Disabled** into an image for
  those
  ([update methods](https://learn.microsoft.com/en-us/azure/virtual-desktop/windows-update-management-methodologies-session-hosts)).
- **Other local policy** the course points at, like auditing or user
  rights (who can sign in locally, who can change the system time),
  rides along in the image the same way. Anything likely to change is
  easier in a GPO or Intune; in the image, every change means a new
  version.

## Rolling it out

A new version doesn't touch hosts that are already running. They were
copied from the old one, so getting it onto them means replacing them.

**Standard host pools**, like the course's:

1. **Add session hosts** from the new version: **Image** → **See all
   images** → **My items**
   ([portal post](/notes/virtual-desktops/azure/az-140/john-christopher/create-host-pools-session-hosts-portal/#session-hosts)).
2. **Drain mode** on the old hosts. No new sessions; users already on
   one stay until they sign out or you sign them out, and disconnected
   users still go back to it
   ([user sessions](/notes/virtual-desktops/azure/az-140/john-christopher/plan-host-pool-architecture/#user-sessions)).
3. **Remove** the old hosts from the host pool, **then** delete the
   VMs. Microsoft's troubleshooting lists deleting the VM first as the
   reason a session host can't be removed
   ([troubleshooting](https://learn.microsoft.com/en-us/troubleshoot/azure/virtual-desktop/troubleshoot-set-up-issues)).
4. **Clean up** their old computer objects in AD (or devices in Entra
   ID).

That's the loop Microsoft's update guidance describes for image-based
updates: new version, new hosts, drain and remove the old ones.

**Host pools with a session host configuration** (pooled only, chosen
when the pool is created, can't be added later): put the new version
in the configuration and schedule a **session host update**. It runs
the loop itself, one host first and then in batches. Users get a
message and are signed out after a delay, the replacements keep the
host names (and the AD computer objects), and the old VMs are deleted.
Turn autoscale off on the pool until it's done
([session host update](https://learn.microsoft.com/en-us/azure/virtual-desktop/session-host-update),
[management approaches](https://learn.microsoft.com/en-us/azure/virtual-desktop/host-pool-management-approaches)).

- **Test first.** Microsoft recommends running it on a test host pool
  that matches production before touching production.
- **Keep the old version.** If the new one is bad, redeploy from the
  old one. Easier rollback is one of the reasons Microsoft gives for
  image-based updates.
- **Changes made by hand on a host are lost** when it's replaced. They
  belong in the image, a GPO or Intune, or (with a session host
  configuration) its custom PowerShell script.
- **Personal host pools** mostly skip this. A user's desktop has their
  stuff on it, and image-based updates don't keep local data, so those
  get patched in place
  ([host pools](/notes/virtual-desktops/azure/az-140/john-christopher/plan-host-pool-architecture/#personal-vs-pooled)).

## Quick reference

- Next version: new VM from the last pre-Sysprep snapshot, change it,
  snapshot, Sysprep, capture into the gallery, delete the VM.
- Never reuse the captured VM or capture a VM that's in a host pool.
- Automatic updates off in pooled images: **Configure Automatic
  Updates** = Disabled, or `NoAutoUpdate` = 1. Domain GPOs override
  it. Not for personal desktops.
- Managed image then **Add version** works (same region), but managed
  images are legacy and can't come from Trusted launch VMs.
- Versions: major.minor.patch; the highest is latest.
- A new version changes no running hosts. Standard pools: add new
  hosts, drain, remove, delete. Session host configuration: session
  host update.
- Test on a test host pool first; keep the old version for rollback.
