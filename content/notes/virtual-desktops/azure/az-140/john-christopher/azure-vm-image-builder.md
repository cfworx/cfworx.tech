---
title: "Build images with Azure VM Image Builder"
date: 2026-12-02T05:30:00-08:00
description: "AZ-140 notes on Azure VM Image Builder: what it automates, the identity it needs, templates, builds, troubleshooting, and AVD custom image templates."
draft: false
---

The [golden image post](/notes/virtual-desktops/azure/az-140/john-christopher/create-a-golden-image/)
did it by hand. Image Builder does the same job as a service: describe
the image in a template (source, customizations, where the result
goes), submit it, run it. Azure builds a temporary VM, customizes it,
runs Sysprep, captures and distributes the image, and cleans up. It's
built on HashiCorp Packer
([overview](https://learn.microsoft.com/en-us/azure/virtual-machines/image-builder-overview)).

| | By hand | Image Builder |
| --- | --- | --- |
| Build VM | You create and delete it | Done for you |
| Customizing | RDP in and install | Scripts in the template |
| Sysprep | You run it | Done for you |
| Next month | Rebuild from a snapshot | Run the template again |

The course agrees it's a pain to set up and easy to reuse once it
works.

## Against the course

- **It's not in preview.** The course registers a preview feature
  first. That's gone; only the resource providers need registering
  (below). The course says to ignore the error if it's out of preview,
  which is right.
- **"No graphical way" is out of date.** The portal has had Image
  Builder since March 2023, and AVD has its own **custom image
  templates** with AVD scripts built in (end of this post).
- **Regions**: builds run in about 40 regions, East US included, and
  the image can be distributed to any region.
- **Where to run it**: the course uses its domain controller and the
  PowerShell ISE again. Cloud Shell or your own machine
  ([automate post](/notes/virtual-desktops/azure/az-140/john-christopher/automate-avd-creation-powershell-cli-arm-bicep/#where-to-run-it)).
- **The scripts** come from the course's GitHub. Microsoft has its own
  samples in the azvmimagebuilder repo, linked from the docs.

## What it needs

The course's first two scripts.

**Resource providers**, registered once per subscription:

```powershell
'Microsoft.VirtualMachineImages', 'Microsoft.Compute',
'Microsoft.Network', 'Microsoft.Storage', 'Microsoft.KeyVault',
'Microsoft.ContainerInstance' |
  ForEach-Object { Register-AzResourceProvider -ProviderNamespace $_ }
```

**Modules**: Az.ImageBuilder and Az.ManagedServiceIdentity.

```powershell
Install-Module -Name Az.ImageBuilder, Az.ManagedServiceIdentity
```

**A user-assigned managed identity** with rights to write images into
the resource group. The course's enable-identity script does what
Microsoft's samples do
([permissions](https://learn.microsoft.com/en-us/azure/virtual-machines/linux/image-builder-permissions-powershell)):

- **Create the identity** (`New-AzUserAssignedIdentity`).
- **Create a custom role** from a downloaded JSON role definition,
  with the subscription and resource group filled in:
  images read, write, and delete, plus gallery read and image version
  write for a gallery.
- **Assign the role** to the identity on the resource group
  (`New-AzRoleAssignment`). It doesn't need Contributor.
- **More rights** only if the template reads a custom source image or
  builds inside your own VNet.

## The template

The course's third script downloads a JSON template and fills it in.
The parts
([template reference](https://learn.microsoft.com/en-us/azure/virtual-machines/linux/image-builder-json)):

| Part | What goes in it |
| --- | --- |
| Source | Marketplace image, managed image, or gallery version |
| Customize | Scripts, inline PowerShell, restarts, files, Windows Update |
| Distribute | Azure Compute Gallery, managed image, or VHD |
| VM profile | Build VM size, OS disk size, optional VNet |
| Identity | The managed identity |
| Build timeout | 240 minutes by default, up to 960 |

- **Finding the source**: the course lists offers and SKUs with
  `Get-AzVMImageOffer` and `Get-AzVMImageSku`. For Windows 11
  multi-session:

```powershell
Get-AzVMImageSku -Location eastus -PublisherName MicrosoftWindowsDesktop -Offer windows-11
```

- **The course's source is Windows 10 Enterprise 20H2** on a
  Standard_D2_v2 build VM. 20H2 is long gone and Windows 10 is out of
  support. Today's pick is Windows 11 multi-session (`win11-25h2-avd`,
  or the `office-365` offer for the Microsoft 365 Apps version).
- **Gen1 vs Gen2**, the problem the course troubleshot: the build VM
  size has to match the source image's generation. D2_v2 is Gen1 only;
  Windows 11 is Gen2. Image Builder's defaults are Standard_D1_v2 for
  Gen1 and Standard_D2ds_v4 for Gen2, and Microsoft says to use at
  least a D2_v2 equivalent for Windows builds.
- **Templates can't be edited.** The course found it the hard way:
  after an error, delete the template and submit it again.

## Running a build

Submitting the template creates the image template resource and a
staging resource group named `IT_<rg>_<template>_<GUID>` for its
scripts and logs. Then:

```powershell
Start-AzImageBuilderTemplate -ResourceGroupName <rg> -Name <template> -NoWait
Get-AzImageBuilderTemplate -ResourceGroupName <rg> -Name <template> |
  Select-Object LastRunStatusRunState, LastRunStatusMessage
```

- **What it does**: deploys a build VM in the staging group, connects
  over WinRM, runs the customizations, generalizes, captures,
  distributes, then deletes the VM and its network. Without your own
  VNet it uses a temporary public IP; with one, Private Link and no
  public IP.
- **Time**: about 20 minutes in the course. Windows updates and big
  installs add a lot; for Windows, Microsoft says not to set the
  timeout under 60 minutes.
- **Cost**: the service is free. You pay for the build VM, storage,
  and network while it runs, plus the stored image.
- **Next version**: run the same template again to rebuild from the
  newest Marketplace image. Triggers (preview) can do that
  automatically when a new source image comes out.
- **Using the image**: the course makes a test VM with `New-AzVM`. For
  AVD, pick it from the gallery in the host pool wizard, as in the
  [golden image post](/notes/virtual-desktops/azure/az-140/john-christopher/create-a-golden-image/#using-the-image).

## Troubleshooting

The course goes to Monitor → Activity log, where its example was
`New-AzVM` refusing a Windows admin username over 20 characters. That
catches Azure-side errors. A build that fails inside the VM is in the
logs instead
([troubleshooting](https://learn.microsoft.com/en-us/azure/virtual-machines/linux/image-builder-troubleshoot)):

- **First**: `LastRunStatusMessage` from the status command above.
- **Then the customization log**: staging resource group → storage
  account → `packerlogs` container → a folder per run →
  `customization.log`.
- **During a build**: the staging group's build container instance
  (vmimagebuilder-build-container and a suffix) → **Containers** →
  **Logs** shows it live.
- **Common causes**: a script that changes the firewall or WinRM and
  cuts the connection, a timeout that's too short, or a build VM too
  small for Windows Update.

## Cleaning up

The course deletes the whole resource group. Microsoft's order is
different:

```powershell
Remove-AzImageBuilderTemplate -ResourceGroupName <rg> -Name <template>
```

- **Template first.** Deleting it removes the staging group too.
  Deleting only the resource group leaves the `IT_` group behind.
- **Never delete the staging group directly**, or the template can end
  up in a failed state.
- **Then** the role assignment, the custom role definition, and the
  identity, if nothing else uses them.

## Custom image templates in AVD

The portal version for AVD, built on Image Builder: Azure Virtual
Desktop → **Custom image templates** → **Add custom image template**
([custom image templates](https://learn.microsoft.com/en-us/azure/virtual-desktop/create-custom-image-templates)).

- **Basics**: name, resource group, location, and the same managed
  identity with the same role.
- **Source**: a Marketplace image, managed image, or gallery image.
- **Distribution**: Azure Compute Gallery, managed image, or both.
- **Build properties**: timeout, build VM size, staging group, VNet.
- **Customizations**: built-in AVD scripts (language packs, time zone
  redirection, Storage Sense off, FSLogix, Teams optimizations,
  Windows updates, and more) plus your own scripts from a public URL.
- **Then Start build**, and the image shows up under **My items** when
  creating session hosts. Pick a VM size that matches the image's
  generation. Same staging group and customization log for
  troubleshooting.

## Quick reference

- Image Builder: template in, generalized image out, build VM handled
  for you. GA, in the portal, about 40 regions.
- Needs: six resource providers, Az.ImageBuilder and
  Az.ManagedServiceIdentity, a user-assigned identity with a custom
  role on the resource group.
- Template: source, customize, distribute, VM profile, identity,
  timeout. Can't be edited; delete and resubmit.
- Build VM size must match the image generation. Windows 11 is Gen2.
- Logs: `LastRunStatusMessage`, then customization.log in the `IT_`
  group's storage account.
- Clean up with the template first, not the resource group.
- AVD custom image templates: the same thing in the portal, with AVD
  scripts built in.
