---
title: "Configure host pool and session host settings"
date: 2026-12-01T05:50:00-08:00
description: "AZ-140 notes on host pool settings (scaling plans, RDP properties, properties, networking, agent updates) and the session host VM's blades."
draft: false
---

A tour of the blades: first the host pool from the
[portal post](/notes/virtual-desktops/azure/az-140/john-christopher/create-host-pools-session-hosts-portal/),
then one of its session host VMs.

| Host pool blade | What it sets |
| --- | --- |
| Scaling plan | Autoscale schedule |
| RDP properties | What each connection allows |
| Properties | Load balancing, limits, Start VM on Connect |
| Networking | Public access, Private Link |
| Scheduled agent updates | When the AVD agent updates |

## Scaling plans

The course creates one under Azure Virtual Desktop → **Scaling
plans** → **Create**, then can't assign it because the session hosts
are running.

- **What autoscale does**: starts and deallocates the session hosts
  you already have, by schedule and by load. That's **power
  management autoscaling**. **Dynamic autoscaling** (preview) also
  creates and deletes hosts, but only for pooled host pools built with
  a session host configuration.
- **First, a role the course skips**: give the AVD service principal
  (or the host pool's managed identity) **Desktop Virtualization Power
  On Off Contributor**, with the subscription as the scope. Without it
  autoscale can't start or stop anything
  ([scaling plan steps](https://learn.microsoft.com/en-us/azure/virtual-desktop/autoscale-create-assign-scaling-plan)).
- **Also required**: the plan in the same region as the host pool,
  and a real max session limit on a pooled host pool, not the default
  999999.
- **Basics**: name, friendly name, description, time zone, host pool
  type (it must match the pools it's assigned to), and an **exclusion
  tag**: hosts tagged with it (say `excludeFromScaling`, for
  maintenance) are left alone, though they still count toward the
  minimum.

Each schedule has four phases, with Microsoft's suggested load
balancing for each
([autoscale FAQ](https://learn.microsoft.com/en-us/azure/virtual-desktop/autoscale-faq)):

| Phase | Load balancing | Settings |
| --- | --- | --- |
| Ramp-up | Breadth-first | Min % of hosts, capacity threshold |
| Peak | Breadth-first | Threshold from ramp-up |
| Ramp-down | Depth-first | Min %, threshold, sign-out rules |
| Off-peak | Depth-first | Threshold from ramp-down |

- **The course's examples are Microsoft's**: 10% minimum of 10 hosts
  keeps one running; a 60% threshold of 100 sessions turns on another
  host past 60.
- **Ramp-down sign-outs**: with **force logoff**, autoscale drains the
  host with the fewest sessions, sends the message, waits the delay,
  signs everyone out, then deallocates it. Without it, a host stops
  only when it has no active sessions, or no active or disconnected
  ones (your pick).
- **Down to zero at night**: a 0% minimum for off-peak, plus a Group
  Policy time limit that signs out disconnected sessions after 15 to
  30 minutes. Otherwise disconnected sessions keep hosts running.
- **Days left out** of every schedule keep the last off-peak settings
  until the next ramp-up. A Monday to Friday plan already covers the
  weekend as Friday night, so Saturday and Sunday only need adding if
  they're different.
- **One plan, many host pools**, but each host pool gets one plan.
  Don't run another scaling script on the same pool.
- **The course's error**: nothing in Microsoft's docs says the hosts
  must be off to assign a plan. The usual causes are the missing role,
  a different region, or the default max session limit. The real
  caution is that a plan works as soon as it's enabled: assign one
  during off-peak and it starts shutting hosts down.
- **Personal host pools** get their own schedule: Start VM on Connect
  in the morning, and deallocate or hibernate after users sign out or
  disconnect. Hibernate doesn't work with FSLogix or App Attach.

## RDP properties

Since Ignite 2026, Microsoft's docs call AVD's protocol **Direct
Stream** and these **DS properties**. The portal still says RDP
Properties
([custom properties](https://learn.microsoft.com/en-us/azure/virtual-desktop/customize-rdp-properties)).

They're the settings in the `.rdp` file every client downloads, set
per host pool, in tabs: connection information, session behavior,
device redirection, display settings, and **Advanced**, which is the
raw list (`property:type:value`, separated by semicolons). Users get
changes when their client refreshes its resources.

- **"Azure AD authentication"** is now **Microsoft Entra single
  sign-on** (`enablerdsaadauth:i:1`). It needs session hosts that are
  Entra joined or hybrid joined; AD-only hosts like the course's
  aren't supported, so they keep the second password prompt
  ([SSO](https://learn.microsoft.com/en-us/azure/virtual-desktop/configure-single-sign-on)).
- **CredSSP** (`enablecredsspsupport:i:1`, on by default) is how the
  client hands your credentials to the session host for the Windows
  sign-in.
- **Session behavior**: reconnection, bandwidth and network
  autodetect, compression, video playback, as the course lists.
- **Redirection is on by default** for drives, clipboard, printers,
  COM ports, smart cards, USB devices, cameras and phones (MTP/PTP),
  and WebAuthn. Microsoft's security recommendations say to decide
  which of those to turn off: drives and the clipboard are the easy
  way to copy data out. OneDrive can replace drive redirection, and
  the clipboard can be limited by direction and data type
  ([security](https://learn.microsoft.com/en-us/azure/virtual-desktop/security-recommendations#session-host-security-best-practices)).
- **Two places control redirection**: the session host (Intune or
  Group Policy) and the host pool property. Either can block it.

## Properties

The course says the machines have to be off to change these. They
don't: load balancing, max session limit, Start VM on Connect,
friendly name, and preferred app group type can change any time.
Lowering the max session limit doesn't touch existing sessions
([load balancing](https://learn.microsoft.com/en-us/azure/virtual-desktop/configure-host-pool-load-balancing)).
What can't change: host pool type, location, and deployment scope.

**Start VM on Connect** starts a deallocated session host when a user
connects:

- **Needs the Desktop Virtualization Power On Contributor** role for
  the AVD service principal (or host pool managed identity), on a
  scope that contains the VMs.
- **Pooled**: it starts a host only when none are on, and another when
  that one is full, at most one every five minutes. Anyone else in
  that window gets "No resources available".
- **Personal**: starts the VM assigned to the user, or one that can
  be assigned.
- **Only on existing host pools**, not while creating one
  ([Start VM on Connect](https://learn.microsoft.com/en-us/azure/virtual-desktop/start-virtual-machine-connect)).

## Networking

The host pool's Networking blade isn't the VMs' network or a firewall.
It's two tabs:

- **Public access**: enabled from all networks (the default), public
  for users but private for session hosts, or private only.
- **Private endpoint connections**: Private Link, so clients and
  session hosts reach AVD through private IPs in a VNet. One endpoint
  per host pool, plus workspace endpoints for the feed, and the
  `privatelink.wvd.microsoft.com` private DNS zone
  ([Private Link](https://learn.microsoft.com/en-us/azure/virtual-desktop/private-link-setup)).
- **A firewall** is a separate thing: Azure Firewall in the VNet,
  filtering the session hosts' outbound traffic to the
  [required URLs](/notes/virtual-desktops/azure/az-140/john-christopher/avd-internet-and-on-premises-connectivity/#required-urls).
- **No shutdown needed** for any of it.

## Scheduled agent updates

The course: schedule a day and time for updates. It's narrower than
that:

- **Only AVD's own components**: the agent, the side-by-side stack,
  and the Geneva Monitoring agent. Not Windows updates.
- **Off by default**, so the agent updates whenever Microsoft's
  rollout reaches the host pool.
- **Up to two maintenance windows**, two hours each, in a time zone
  you pick or each host's local time.
- **Hosts have to be on** during the window, or the update fails. The
  broker tries up to four times, then forces it; critical updates are
  forced anyway. With autoscale, pick a window when hosts run
  ([agent updates](https://learn.microsoft.com/en-us/azure/virtual-desktop/scheduled-agent-updates)).

## Session host VM blades

- **Networking**: the NIC, private IP, and NSG rules. No public IP,
  as the course points out: users reach hosts through the AVD gateway.
  Microsoft recommends no public IP and no inbound 3389. There's no
  load balancer either; AVD's broker does the load balancing.
- **Connect**: direct RDP to the VM needs a network path (VPN) or
  Azure Bastion. That's for admins, not AVD users.
- **Disks**: the OS disk, and data disks if needed. Pooled hosts
  shouldn't hold user data; that's FSLogix.
- **Size**: resizing restarts the VM, and if the new size isn't on
  the current hardware it has to be deallocated first. Drain it before.
  The course's D2s_v3 (2 vCPUs, 8 GB) is below Microsoft's
  multi-session minimum of more than two cores
  ([users per vCPU](/notes/virtual-desktops/azure/az-140/john-christopher/calculate-recommend-vm-capacity/#users-per-vcpu)).
- **Microsoft Defender for Cloud**: the free tier gives
  recommendations and a secure score. Vulnerability scanning, threat
  detection, and just-in-time access come with the paid Defender for
  Servers plans.
- **Advisor recommendations**: cost, security, reliability, and
  performance suggestions, AVD ones included.
- **Extensions**: the course's two are the domain join extension and
  **PowerShell DSC**, which is what installed the AVD agent and
  registered the VM to the host pool during deployment. Leave both.
  **VM applications** deploy packages from an Azure Compute Gallery.
- **Availability + scale**: availability zones and sets spread VMs
  out; they don't scale anything. Scale sets aren't supported for
  session hosts
  ([OS post](/notes/virtual-desktops/azure/az-140/john-christopher/recommend-an-os-for-avd/#the-supported-list));
  AVD scales with autoscale.
- **Just-in-time access** isn't admin rights, as the course says. It's
  network access: Defender for Servers Plan 2 keeps management ports
  like 3389 closed in the NSG and opens them for one requester's IP
  for a set time. Microsoft's advice for AVD: if 3389 has to open for
  troubleshooting, use JIT. (Admin rights only when needed is Entra
  Privileged Identity Management.)
- **Identity** is the other way round from the course: a managed
  identity lets the VM get tokens to reach other Azure resources, like
  Key Vault or storage, with no stored password. It doesn't let other
  services into the VM. System-assigned lives and dies with the VM;
  user-assigned can be shared.
- **Locks**: Delete or Read-only. A read-only lock blocks starting
  and restarting the VM, which breaks autoscale and Start VM on
  Connect, and a delete lock gets in the way of replacing hosts from a
  new image. They fit the host pool, workspace, and profile storage
  better
  ([locks](https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/lock-resources#considerations-before-applying-your-locks)).

## Quick reference

- Autoscale: Power On Off Contributor for the AVD service principal at
  the subscription, same region, a real max session limit.
- Phases: ramp-up, peak, ramp-down, off-peak. Breadth-first by day,
  depth-first from ramp-down on.
- RDP properties are now DS properties in the docs. Entra SSO needs
  Entra joined or hybrid joined hosts. Redirection is on by default.
- Host pool properties change without shutting anything down. Start
  VM on Connect needs Power On Contributor.
- Networking blade: public access and Private Link, not a firewall.
- Scheduled agent updates: AVD agent components only, hosts must be
  on.
- On the VM: no public IP, resize restarts, JIT is network access,
  managed identity is the VM reaching out, no read-only locks.
