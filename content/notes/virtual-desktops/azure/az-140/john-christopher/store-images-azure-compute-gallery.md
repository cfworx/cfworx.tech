---
title: "Store images in an Azure Compute Gallery"
date: 2026-12-02T06:00:00-08:00
description: "AZ-140 notes on Azure Compute Gallery: what an image is, generalized vs specialized, galleries, definitions, publisher, offer, and SKU, and versions."
draft: false
---

The theory behind the gallery the last few posts have been using. A
gallery is like the Azure Marketplace, except you decide what goes in
it and who can use it
([Compute Gallery images](https://learn.microsoft.com/en-us/azure/virtual-machines/shared-image-galleries)).

| Resource | What it is |
| --- | --- |
| Image source | What a version is made from |
| Gallery | The repository; you control access |
| Image definition | Metadata that groups versions |
| Image version | What VMs are built from |

## Images

- **An image** is a copy of a whole VM (OS disk plus any data disks)
  or just the OS disk. Building a VM copies the image's disks for it,
  and the image stays put for the next one, as the course says.
- **Generalized**: Sysprep has removed what's unique to the machine,
  and each VM built from it finishes setup on first boot with its own
  name and admin account. Session hosts need this. Microsoft doesn't
  support copying a Windows installation to other machines without
  generalizing it
  ([Sysprep overview](https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/sysprep--system-preparation--overview)).
- **Specialized** just means not generalized. VMs built from it keep
  the original computer name and other machine IDs, which Microsoft
  warns can cause problems
  ([specialized versions](https://learn.microsoft.com/en-us/azure/virtual-machines/vm-specialized-image-version)).
  It's for copies of one VM, like a clone for testing, not a pool of
  hosts.
- **Linux** has its own step: the Azure Linux Agent's deprovision
  instead of Sysprep
  ([generalize](https://learn.microsoft.com/en-us/azure/virtual-machines/generalize)).

## Against the course

- **Specialized isn't "built for a specific use or user."** A
  developer image handed to ten developers is still generalized.
  Specialized is about the machine identity left in it.
- **The publisher, offer, and SKU rule is for definitions, not
  versions.** Within a gallery, no two definitions can have all three
  the same; one or two can match. Versions all live under one
  definition and share its three by design.
- **Separate app sets are separate definitions.** The course suggests
  a version with an app for sales or marketing. But "latest" is just
  the highest number, so a sales build numbered 0.0.3 would land on
  marketing's hosts too. One definition per image, one version per
  build of it.
- **The version number isn't free-form.** It has to be
  major.minor.patch in whole numbers; "latest" depends on it.

## The Sysprep limit

- **1001 runs** on one Windows image (Windows 8.1 and Server 2012 and
  later; it was 3 on Windows 7). After that the image has to be
  rebuilt
  ([Sysprep limits](https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/sysprep--generalize--a-windows-installation#limits-on-how-many-times-you-can-run-sysprep)).
- **The course's snapshot trick** is Microsoft's process: every
  version starts as a new VM from the last snapshot taken before
  Sysprep. Sysprep only ever runs on throwaway copies, so the
  snapshot's count never goes up
  ([snapshots](/notes/virtual-desktops/azure/az-140/john-christopher/create-a-golden-image/#snapshots)).
- **Building image on image** is what uses up the count. Image
  Builder's docs warn about layering customizations for that reason,
  and Microsoft's golden image steps say not to make the next base VM
  from a custom image at all.

## Galleries

- **Holds** images and VM applications. You can have several, to keep
  types of images apart.
- **Sharing**: Azure RBAC (in the tenant or across tenants), direct
  sharing to chosen subscriptions or tenants, or a community gallery
  for everyone.
- **Regional.** Image versions replicate, but the gallery itself lives
  in one region. Microsoft's best practices: two galleries in
  different regions for disaster recovery, and separate galleries for
  production and test
  ([best practices](https://learn.microsoft.com/en-us/azure/virtual-machines/azure-compute-gallery#best-practices)).
- **Limits**, per subscription per region: 100 galleries, 1,000
  definitions, 10,000 versions.

## Image definitions

The course has this right: a definition is metadata and a grouping, and
no VM is ever built from one, only from its versions.

- **Set when it's created**: OS (Windows or Linux), OS state
  (generalized or specialized), and VM generation. Every version in it
  has to match. The security type (Trusted launch support) matters too
  ([create session hosts](/notes/virtual-desktops/azure/az-140/john-christopher/create-session-hosts-from-golden-image/#adding-the-session-host)).
- **Optional**: description, release notes, EULA, recommended vCPUs
  and memory (minimum and maximum), end of life date.
- **Publisher, offer, SKU** find the definition, like Marketplace
  images. Microsoft suggests reusing the Marketplace image's values so
  the OS is obvious. Microsoft's example of three valid definitions:

| Publisher | Offer | SKU |
| --- | --- | --- |
| Contoso | Finance | Backend |
| Contoso | Finance | Frontend |
| Testing | Finance | Frontend |

## Image versions

- **What VMs are built from.** Each VM gets new disks copied from the
  version, and a version can be used any number of times.
- **Number**: major.minor.patch; the highest is latest.
- **Source**: a VM (generalized or specialized), a managed disk or
  snapshot, a managed image, a VHD, or a version in another gallery.
- **Exclude from latest** and **end of life date** (a label only):
  more in the
  [lifecycle post](/notes/virtual-desktops/azure/az-140/john-christopher/image-lifecycle-management/).
- **A version can't be edited**, beyond those settings and its
  replication. The course's "store changes in a snapshot" is about the
  reference VM's disk, not the version: changes become the next
  version.

## Quick reference

- Gallery → definitions → versions. VMs come from versions, never
  definitions.
- Generalized (Sysprep) for session hosts; specialized keeps the
  machine identity, for one-off copies.
- Publisher, offer, SKU: unique per definition in a gallery. One
  definition per image, versions for its builds.
- Versions: major.minor.patch, latest = highest, sources from VMs,
  disks, snapshots, managed images, VHDs, other versions.
- Sysprep: 1001 runs per image. Start each version from the pre-Sysprep
  snapshot.
- Galleries are regional: two for DR, separate ones for production and
  test.
