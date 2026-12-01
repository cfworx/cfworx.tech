---
title: "Apply a Windows client or Windows Server license to a session host"
date: 2026-12-01T06:10:00-08:00
description: "AZ-140 notes on session host license types: Windows_Client for Windows 11 and 10, when it's set for you, setting and checking it, and Windows Server."
draft: false
---

The user side of licensing is in the
[licensing post](/notes/virtual-desktops/azure/az-140/john-christopher/recommend-avd-licensing-model/#who-needs-what).
This lesson is the VM side: a flag on each session host that tells
Azure the Windows license is already covered
([apply a Windows license](https://learn.microsoft.com/en-us/azure/virtual-desktop/apply-windows-license)).

## What the license type does

- **`Windows_Client`** on a Windows 11 or 10 session host means the
  users' eligible licenses cover Windows, so the VM runs without paying
  for another Windows license.
- **Only for session hosts** that are registered to a host pool and
  take user connections. Not file servers, domain controllers, or
  anything else, as the course says.
- **It's a metadata flag.** Changing it doesn't restart the VM or
  interrupt anyone.

## When it's set for you

| Session hosts built with | License type |
| --- | --- |
| The portal (host pool wizard, add session hosts) | Set for you |
| Microsoft's ARM templates on GitHub | Set for you |
| PowerShell, the CLI, anything else | Set it yourself |

- **The course's takeaway is the exam one**: PowerShell or the CLI
  means applying it by hand. The same goes for Bicep, Terraform, or
  your own templates, unless they include it.
- **Easiest is at creation**: `-LicenseType Windows_Client` on
  `New-AzVM`, `--license-type Windows_Client` on `az vm create`, or
  `licenseType` in a template.
- **The plain VM wizard** has a box confirming an eligible Windows
  10/11 license with multi-tenant hosting rights. Ticking it sets the
  same `Windows_Client` flag, as on the course's golden image VM.

## Setting it by hand

On an existing VM, Microsoft's steps:

```powershell
$vm = Get-AzVM -ResourceGroupName <rg> -Name <vm>
$vm.LicenseType = "Windows_Client"
Update-AzVM -ResourceGroupName <rg> -VM $vm
```

Or with the CLI:

```bash
az vm update --resource-group <rg> --name <vm> --set licenseType=Windows_Client
```

The course says not to memorize it, just to know it's needed. Agreed.

## Checking it

- **One VM**: `Get-AzVM -ResourceGroupName <rg> -Name <vm>` shows
  `LicenseType : Windows_Client`. Blank means it isn't applied.
- **Every VM that has it**:

```powershell
Get-AzVM | Where-Object LicenseType -eq "Windows_Client" |
  Select-Object ResourceGroupName, Name, LicenseType
```

- **In the portal**: add the **OS licensing benefit** column to the
  Virtual machines list. Session hosts show "Windows client with
  multi-tenant hosting".

## Windows Server session hosts

The lesson title includes Windows Server, but the course doesn't get
to it.

- **`Windows_Client` is only for Windows 11 and 10.** Microsoft's
  manual steps say so.
- **The Windows Server license** is either pay-as-you-go, included in
  the VM's hourly price (license type `None`), or **Azure Hybrid
  Benefit** (`Windows_Server`), for Windows Server licenses with
  Software Assurance or a subscription, at least 8 core licenses per
  VM
  ([Azure Hybrid Benefit](https://learn.microsoft.com/en-us/azure/virtual-machines/windows/hybrid-use-benefit-licensing)).
- **Known limitation**: the AVD host pool wizard can set the wrong
  license type on Windows Server session hosts. Fix it with the same
  commands, set to `Windows_Server` or `None`.
- **RDS CALs are separate**: users still need RDS CALs with Software
  Assurance (or RDS SALs), and the hosts need a reachable RDS license
  server, on-prem or in Azure.

## Quick reference

- Windows 11/10 session hosts: license type `Windows_Client`. No extra
  Windows charge; no restart to change it.
- Set for you by the portal and Microsoft's ARM templates. PowerShell,
  CLI, and other tools: set it yourself, ideally at creation.
- Check with `Get-AzVM` (`LicenseType`) or the OS licensing benefit
  column.
- Windows Server hosts: `None` (pay-as-you-go) or `Windows_Server`
  (Azure Hybrid Benefit), plus RDS CALs and a license server.
