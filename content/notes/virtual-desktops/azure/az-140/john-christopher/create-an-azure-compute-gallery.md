---
title: "Create an Azure Compute Gallery"
date: 2026-12-02T06:05:00-08:00
description: "AZ-140 notes on creating an Azure Compute Gallery: naming, sharing options, capturing a VM into it, specialized vs generalized, and VMs from versions."
draft: false
---

The course makes a second gallery, this one for Windows 11 client
images, captures a VM into it as a specialized "developer" image, and
builds a VM from the version. The concepts are in the
[gallery post](/notes/virtual-desktops/azure/az-140/john-christopher/store-images-azure-compute-gallery/).

## Creating the gallery

Azure compute galleries → **Create**
([create a gallery](https://learn.microsoft.com/en-us/azure/virtual-machines/create-gallery)):

| Setting | Course | Notes |
| --- | --- | --- |
| Resource group | demo-org | |
| Name | Win 11 client gallery | No spaces or dashes |
| Sharing | RBAC | The default |

- **Name**: letters, digits, dots, and underscores only, unique in the
  subscription. The course's name ends up as something like
  `Win11ClientGallery`.
- **Fast**, as the course says. An empty gallery is just a container.
- **Soft delete** is a newer option on the **Basics** tab, for getting
  deleted versions back
  ([soft delete](/notes/virtual-desktops/azure/az-140/john-christopher/image-lifecycle-management/#soft-delete)).

## Sharing

The **Sharing** tab's options, the "newer capabilities" the course
skips:

| Option | Also shares with |
| --- | --- |
| RBAC | People, groups, apps |
| RBAC + share directly | Whole subscriptions or tenants |
| RBAC + community | Every Azure user |

- **RBAC** is enough for most uses. **Reader** on the gallery is
  enough to deploy from it, and Microsoft recommends sharing the whole
  gallery rather than single versions
  ([sharing with RBAC](https://learn.microsoft.com/en-us/azure/virtual-machines/share-gallery)).
- **Share directly** is still preview and by request, and has to be
  chosen when the gallery is created.
- **Community** makes the gallery public, including the publisher,
  offer, and SKU and the contact details you enter. Microsoft doesn't
  support community images; their publishers do.

## Capturing a VM into it

The course's route: instead of **Add** on the empty gallery and typing
every field, capture a VM. VM → **Capture** → share to a gallery → OS
state **Specialized** → the new gallery → new definition (a "Win 11
developer" one) → version 0.0.1 → no replication → **Create**.

- **Easiest route, agreed.** In the course, the capture form fills in
  the publisher, offer, and SKU from the VM's Marketplace image, which
  is what Microsoft suggests using anyway. A gallery can't hold two
  definitions with all three the same, so a second capture from the
  same image needs one of them changed, usually the SKU.
- **The definition's OS state is fixed.** One made from this capture
  only takes specialized versions.
- **Capturing stops the VM** for a moment to get a consistent
  snapshot, so Microsoft suggests a maintenance window
  ([capture](https://learn.microsoft.com/en-us/azure/virtual-machines/capture-image-portal)).
- **Version 0.0.1** works; Microsoft's own example starts at 1.0.0.
  **Exclude from latest** and **End of life** can change later on the
  version's **Configuration**, as the course shows
  ([lifecycle](/notes/virtual-desktops/azure/az-140/john-christopher/image-lifecycle-management/)).
- **Replication**: skipped, fine for a lab. More regions put the
  version near deployments elsewhere; more replicas in a region handle
  more VMs being built at once. Production wants three or more
  ([replication](/notes/virtual-desktops/azure/az-140/john-christopher/image-lifecycle-management/#replication)).

## Against the course

- **It captures a session host.** The VM is one of the course's AVD
  session hosts. Microsoft says not to capture a VM that's already in a
  host pool: the image conflicts with that VM, and VMs built from it
  won't work
  ([golden image steps](https://learn.microsoft.com/en-us/azure/virtual-desktop/set-up-golden-image)).
- **Specialized isn't "for a specific user."** It means not
  generalized. A VM built from it keeps the original's computer name
  and other machine IDs, so a copy of a domain-joined session host
  comes up with the same name as the original
  ([specialized versions](https://learn.microsoft.com/en-us/azure/virtual-machines/vm-specialized-image-version)).
- **A developer image** for several developers is a reference VM that
  isn't in any host pool, Sysprep, and a generalized definition
  ([golden image post](/notes/virtual-desktops/azure/az-140/john-christopher/create-a-golden-image/)).

## Creating a VM from it

- **Version → Create VM** builds from that version. **Definition →
  Create VM** fills in "latest".
- **From a specialized version**, the admin username is grayed out:
  the VM keeps the source's accounts and computer name.
- **In scripts**, Microsoft recommends the definition's ID (latest)
  unless a specific version is needed. A pinned version fails once
  it's deleted or removed from the region.
- **For AVD**, the image comes from **Add session hosts** instead
  ([session hosts from a golden image](/notes/virtual-desktops/azure/az-140/john-christopher/create-session-hosts-from-golden-image/)).

## Quick reference

- Gallery names: letters, digits, dots, underscores. No dashes.
- Sharing: RBAC (Reader to deploy, share the whole gallery), direct
  (preview, set at creation), community (public).
- Capturing fills the definition from the VM; publisher, offer, SKU
  can't all repeat in one gallery.
- Capture stops the VM briefly. Never capture a session host.
- Specialized keeps the computer name and accounts: one-off copies
  only. Images for many VMs are generalized.
- Version → Create VM for that version; definition → Create VM for
  latest. Scripts: definition ID unless pinned on purpose.
