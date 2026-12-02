---
title: "Image lifecycle management"
date: 2026-12-02T05:50:00-08:00
description: "AZ-140 notes on the image lifecycle in an Azure Compute Gallery: new and old versions, deleting safely, replication, end of life, and exclude from latest."
draft: false
---

A gallery definition collects versions: 0.0.1 from the
[golden image post](/notes/virtual-desktops/azure/az-140/john-christopher/create-a-golden-image/),
0.0.2 from the
[modify post](/notes/virtual-desktops/azure/az-140/john-christopher/modify-a-session-host-image/).
Lifecycle is what happens to them after that. The course's list, with
where each one lives in the portal:

| Task | Where |
| --- | --- |
| New version | Definition → Add version |
| VM from an old version | Version → Create VM |
| Delete a version | Version → Delete |
| Replicas, regions | Version → Update replication |
| End of life, exclude from latest | Version → Configuration |

The course gets these right and keeps it short. The rest of this is
what Microsoft adds.

## What can change later

| Version setting | After creation |
| --- | --- |
| Target regions | Can change |
| Replica counts | Can change |
| Exclude from latest | Can change |
| End of life date | Can change |
| Storage type | Fixed |
| Replication mode | Fixed |
| The image itself | Fixed |

A fix to the image is always a new version
([updating gallery resources](https://learn.microsoft.com/en-us/azure/virtual-machines/update-image-resources)).
On the definition, only the description, recommended vCPUs and memory,
and its own end of life date can change.

## Older versions

- **Create VM** on any version builds a VM from exactly that one, to
  test it or compare it with the current version.
- **"Latest"** is the highest version number that isn't excluded
  (below). Anything that deploys "latest" never picks an older one on
  its own.
- **For AVD, going back** means building session hosts from the older
  version and replacing the current ones
  ([rolling it out](/notes/virtual-desktops/azure/az-140/john-christopher/modify-a-session-host-image/#rolling-it-out)).

## Exclude from latest

- **Yes**: anything deploying "latest" skips this version. Asking for
  it by number still works.
- **What Microsoft uses it for**: testing a version and rolling it out
  safely. Publish it excluded, test it by number, then set it back to
  **No** so it becomes latest. It can be changed any time, and set per
  region; the regional setting wins
  ([best practices](https://learn.microsoft.com/en-us/azure/virtual-machines/azure-compute-gallery#best-practices)).

## End of life date

- **Informational**, as the course says: VMs can still be built from a
  version after its date
  ([image versions](https://learn.microsoft.com/en-us/azure/virtual-machines/shared-image-galleries#image-versions)).
  The definition has an end of life date of its own.
- **It can be a guard, too.** A version's safety settings include
  **block deletion before end of life**, which refuses deletes until
  the date passes. Microsoft's best practices show it set through the
  REST API.

## Replication

**Update replication** adds or removes target regions and changes the
replica count per region. Copying to a new region can take hours.

- **How many**: Microsoft's best practices say at least three replicas
  for production, plus one for every 20 VMs created at the same time.
  The limits page allows 100 per version and says 50 covers most
  cases.
- **Saving money**: Microsoft's own example is to replicate the latest
  version to several regions and keep older ones in only one.
- **Storage type** is set when the version is made and can't change:
  Standard LRS by default, ZRS where the region has availability
  zones (Microsoft recommends it), or Premium.
- **Shallow replication**, also fixed at creation, skips the copy so
  the version is ready sooner. It's for test images only and can't
  handle many deployments at once
  ([shallow replication](https://learn.microsoft.com/en-us/azure/virtual-machines/shared-image-galleries#shallow-replication)).
- **Removing regions by accident** can be blocked too: turn off the
  version's allow deletion of replicated locations setting.

## Deleting

- **Order**: versions first, then the definition, then the gallery.
  Azure won't delete a parent that still has children.
- **Session hosts keep running.** A VM built from a version has its
  own disks, so deleting the version doesn't touch it. What breaks is
  anything that needs the version later: new VMs from it, reimaging,
  scale-outs, and templates or scripts that name it
  ([what fails](https://learn.microsoft.com/en-us/azure/virtual-machines/compute-gallery-migrate-china-regions#handle-an-image-version-with-no-detected-use)).
  For AVD that includes rolling back to it.
- **Keep the previous version** until the new one has been running
  for a while, so there's something to roll back to.
- **A delete lock** on the gallery is Microsoft's first best practice
  against accidents. Deleting an old version then means removing the
  lock first, on purpose.

### Soft delete

Off by default; it's a gallery setting
([soft delete](https://learn.microsoft.com/en-us/azure/virtual-machines/soft-delete-gallery)).

- **With it on**, a deleted version goes to a retention period (7 to
  365 days, default 7), then a grace period (7 to 90 days, default 7),
  then it's gone for good. It can be restored until the end of the
  grace period: gallery → **Image definitions** → **Show soft deleted
  versions** → **Undelete**.
- **Turning it on**: the gallery's **Basics** tab when creating it, or
  the REST API for an existing one.
- **Cost**: the feature is free, but the replicas are billed until the
  version is permanently deleted.
- **Regions**: generally available in 24 so far, and East US isn't
  one of them.
- **A definition or gallery** with soft deleted versions in it can't
  be deleted until they're hard deleted or soft delete is turned off.

## Quick reference

- Version → Create VM, Delete, Update replication, Configuration (end
  of life, exclude from latest).
- Changeable later: regions, replica counts, exclude from latest, end
  of life. Fixed: storage type, replication mode, the image.
- Latest = highest number not excluded. Exclude a new version to test
  it, then include it.
- End of life is a label, unless block deletion before end of life is
  on.
- Production: 3+ replicas, 1 per 20 concurrent VMs, ZRS. Older
  versions can live in one region.
- Delete versions, then definition, then gallery. Running VMs keep
  working; new ones from that version don't.
- Delete lock on the gallery; soft delete where the region has it.
