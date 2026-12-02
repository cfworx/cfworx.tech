---
title: "Create a golden image"
date: 2026-12-01T06:15:00-08:00
description: "AZ-140 notes on building a golden image for session hosts: reference VM, snapshots, Sysprep, capturing to an Azure Compute Gallery, and updating it."
draft: false
---

A golden image is a reference VM with the apps and settings baked in,
generalized and captured, so every session host built from it starts
out identical. For pooled host pools it's also how updates get done:
patch the image, redeploy the hosts
([host pools](/notes/virtual-desktops/azure/az-140/john-christopher/plan-host-pool-architecture/#personal-vs-pooled)).

| Step | What |
| --- | --- |
| Reference VM | Marketplace image, not domain joined |
| Snapshot | Before and while customizing |
| Customize | Apps, updates, settings |
| Final snapshot | Right before Sysprep |
| Sysprep | Generalize, shut down |
| Deallocate | Stop in the portal |
| Capture | Into an Azure Compute Gallery |
| Deploy | Session hosts from the image |

The course skips both snapshot steps. Microsoft's
[golden image steps](https://learn.microsoft.com/en-us/azure/virtual-desktop/set-up-golden-image)
include them, for reasons below.

## The reference VM

The course builds a normal VM in its own resource group: Windows 11
Enterprise multi-session, Gen2, Standard HDD, on the AVD VNet, with
port 3389 open and auto-shutdown at 7 PM.

- **Image**: Microsoft says multi-session (with or without Microsoft
  365 Apps) for pooled host pools, Windows 11 Enterprise for personal.
  Pick a current release; the 21H2 in the recording left servicing in
  2024
  ([OS post](/notes/virtual-desktops/azure/az-140/john-christopher/recommend-an-os-for-avd/#windows-11-versions)).
- **Leave "Login with Microsoft Entra ID" unticked.** Microsoft says
  the image VM has to be deployed without it.
- **Port 3389 from the internet**: the VM wizard gives the VM a public
  IP, and opening 3389 there lets any address try to sign in. For a
  few hours of setup, Azure Bastion, just-in-time access, or a rule
  limited to your own IP is better.
- **The license box** (eligible Windows 10/11 license with
  multi-tenant hosting rights) sets the VM's license type to
  `Windows_Client`
  ([license post](/notes/virtual-desktops/azure/az-140/john-christopher/apply-windows-license-session-host/)).
- **Standard HDD and auto-shutdown** are fine for a lab. The image
  doesn't keep the disk type; session hosts pick their own.

## Domain join

The course: don't join the reference VM to the domain, and that's
Microsoft's advice, not just his. Right. Microsoft's wording: if it
had to be domain joined for customizing, remove it from the domain
before Sysprep. Session hosts join the domain when the host pool
deploys them.

## Customizing

The course installs Foxit Reader, VLC, and 7-Zip with Ninite, a
third-party site that bundles installers, and puts shortcuts in
`C:\Users\Public\Desktop` (hidden) so every user gets them.

What Microsoft adds for AVD images
([image prep](https://learn.microsoft.com/en-us/azure/virtual-desktop/set-up-customize-master-image)):

- **Latest Windows updates**, then cleanup: temp files, defrag,
  leftover user profiles.
- **Turn off automatic updates** in the image. Pooled hosts get
  updates from the next image, not on their own mid-shift.
- **Time zone redirection** on, **Storage Sense** off (small OS disks
  look full to it), and antivirus exclusions for FSLogix's VHD files.
  FSLogix itself is already on the multi-session images.
- **Microsoft 365 Apps** on multi-session needs shared computer
  activation, installed with the Office Deployment Tool, updates off.
  Or start from the Marketplace image that already has it, refreshed
  monthly
  ([Office on an image](https://learn.microsoft.com/en-us/azure/virtual-desktop/install-office-on-wvd-master-image)).
- **Don't install the AVD agent.** Hosts built from that image would
  carry an expired registration token and fail to join. The host pool
  deployment installs the agent itself (the DSC extension in the
  [settings post](/notes/virtual-desktops/azure/az-140/john-christopher/configure-host-pool-session-host-settings/#session-host-vm-blades)).
- **Antivirus off** before Sysprep (it can break it), and no Unified
  Write Filter.

## Snapshots

- **First snapshot** of the OS disk right after deploying, more while
  installing, and a **final snapshot** before Sysprep.
- **Why**: Sysprep and capture are one-way. A generalized VM can't be
  restarted, and Microsoft says to delete it after capture and never
  capture the same VM twice. If Sysprep or the capture fails, a new VM
  from the final snapshot is the way back.
- **Next month's image** starts from that snapshot too, not from the
  captured image. Microsoft says not to build a new base VM from an
  existing custom image.

## Sysprep

The course runs `sysprep` from Run: **Enter System Out-of-Box
Experience (OOBE)**, **Generalize** ticked, **Shutdown**. That's
right, and the course is right about what it does
([Sysprep options](https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/sysprep-command-line-options)):

- **Generalize** removes what's unique to the machine: it resets the
  SID, clears restore points, and deletes event logs. The next boot
  creates a new SID.
- **Since Vista**, as the course says, it's built into Windows
  (`C:\Windows\System32\Sysprep`). It existed long before that as a
  separate tool.

The same from an admin command prompt, per Microsoft's
[Azure steps](https://learn.microsoft.com/en-us/azure/virtual-machines/generalize):

```text
rd /s /q C:\Windows\Panther
C:\Windows\System32\Sysprep\sysprep.exe /oobe /generalize /mode:vm /shutdown
```

- **The Panther folder** holds logs from earlier Sysprep runs that can
  make it fail.
- **`/mode:vm`** skips the driver search on first boot. Fine for an
  image that only runs on Azure VMs.
- **Before running it**: BitLocker off (Sysprep needs decrypted
  drives), the DVD drive left enabled (Azure mounts an ISO at first
  boot; without it the VM hangs at setup), and apps that support
  Sysprep. Store apps are the usual trouble.
- **If it fails**, the reason is in `setupact.log`, in the `Panther`
  folder inside the Sysprep folder.
- **Don't start the VM again** afterwards.

## Deallocating

The course: after Sysprep shuts Windows down, the VM still isn't
fully off until you select **Stop** and it shows **Stopped
(deallocated)**. Right. A shutdown from inside Windows leaves it
**Stopped**, still allocated and still billed for compute.

## Capturing

VM → **Capture**:

| Setting | Course | Notes |
| --- | --- | --- |
| Share to a gallery | Yes | Needed for Trusted launch |
| Delete the VM after | Yes | Microsoft says to |
| OS state | Generalized | Matches Sysprep |
| Image definition | New | Holds the versions |
| Version | 0.0.1 | Major, minor, patch |
| Replication | None extra | Production: 3+ |

- **Gallery, not managed image**: Microsoft recommends Azure Compute
  Gallery for production (versions, replication, sharing). A managed
  image is the legacy option: it can't be made from a Trusted launch
  VM, the portal's default for new Gen2 VMs, and one handles about 20
  deployments at once
  ([managed images](https://learn.microsoft.com/en-us/azure/virtual-machines/capture-image-resource)).
- **The layers**: a gallery holds image definitions (OS, generation,
  security type, publisher/offer/SKU), and each definition holds
  numbered versions. Microsoft suggests reusing the Marketplace
  image's publisher, offer, and SKU values.
- **Latest**: deployments that ask for "latest" get the highest
  version number (major, then minor, then patch). **Exclude from
  latest** keeps a version out of that, say a test build. **End of
  life date** is only a label; VMs can still be built from it after.
- **Replication**: Microsoft's best practices are at least three
  replicas for production, one per 20 VMs created at the same time,
  ZRS where available, separate galleries for
  production and test, and a delete lock on the gallery
  ([gallery best practices](https://learn.microsoft.com/en-us/azure/virtual-machines/azure-compute-gallery#best-practices)).
  The course's one replica is fine for a lab.

## Using the image

- **The course's test**: a plain VM from the image version, or from
  **See all images** → **Shared images** in the VM wizard. It asks for
  a new admin account because the image is generalized, and the first
  sign-in finishes setup before the apps show up.
- **For AVD**: the host pool wizard or **Add session hosts** →
  **Image** → **See all images**, where gallery images are under **My
  items**. The portal
  installs the agent, joins the domain, and sets the license type
  ([portal post](/notes/virtual-desktops/azure/az-140/john-christopher/create-host-pools-session-hosts-portal/#session-hosts)).
- **Updating**: new VM from the final snapshot, patch it, snapshot,
  Sysprep, capture as the next version, then replace the session
  hosts with drain mode and redeploy
  ([modifying the image](/notes/virtual-desktops/azure/az-140/john-christopher/modify-a-session-host-image/)).
- **Automating all of it**: AVD's **custom image templates**, built on
  Azure VM Image Builder, start from a source image, run built-in
  scripts (language packs, time zone redirection, Storage Sense off,
  FSLogix, Teams optimizations, Windows updates) plus your own,
  generalize with Sysprep, and publish to a gallery
  ([custom image templates](https://learn.microsoft.com/en-us/azure/virtual-desktop/custom-image-templates)).

## Quick reference

- Reference VM: current multi-session image, no Entra login option,
  not domain joined (or removed before Sysprep), no AVD agent.
- Snapshot first, while customizing, and before Sysprep.
- Image prep: updates, automatic updates off, time zone redirection,
  Storage Sense off, FSLogix exclusions.
- Sysprep: OOBE, Generalize, Shutdown. Then Stop until "Stopped
  (deallocated)".
- Capture to an Azure Compute Gallery as a generalized version; delete
  the VM; never capture it twice.
- Gallery: definitions hold versions; exclude from latest; 3+ replicas
  in production.
- Next version starts from the snapshot, not the image.
