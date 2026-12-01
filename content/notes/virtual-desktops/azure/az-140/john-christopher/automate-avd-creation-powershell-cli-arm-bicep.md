---
title: "Automate creation of AVD using PowerShell, Azure CLI, ARM templates, and Bicep"
date: 2026-12-01T05:30:00-08:00
description: "AZ-140 notes on scripting AVD: New-AzWvdHostPool, az desktopvirtualization, registration keys, exported ARM templates, and Bicep."
draft: false
---

The same host pool as the
[portal post](/notes/virtual-desktops/azure/az-140/john-christopher/create-host-pools-session-hosts-portal/),
built from code. The course's reason holds: for one host pool the
portal is faster, but the same thing ten times in ten regions is a
script or a template.

| Tool | Language | Good for |
| --- | --- | --- |
| Azure PowerShell | PowerShell | Scripts, Windows admins |
| Azure CLI | Bash or any shell | Scripts, Linux admins |
| ARM template | JSON | Repeatable deployments |
| Bicep | Bicep, compiles to JSON | The same, easier to write |

## Where to run it

The course runs everything on its domain controller, after turning
off IE Enhanced Security Configuration (the transcript's "AI enhanced
security") and setting the execution policy to Unrestricted.

- **Not on a DC.** Browsing and installing tools on a domain
  controller is the thing not to do. Use your own machine or Cloud
  Shell.
- **IE Enhanced Security** is about web browsing on the server.
  `Install-Module` doesn't go through it.
- **RemoteSigned, not Unrestricted.** Microsoft's Az install steps set
  `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`. Gallery
  modules are signed, so Unrestricted isn't needed
  ([Az install post](/notes/virtual-desktops/azure/az-140/john-christopher/az-powershell-module/#install-the-az-module)).
- **`-AllowClobber`** lets Az overwrite commands with the same names
  from other modules. It isn't "override anything necessary".
- **The ISE** gets no new features and doesn't run PowerShell 7, which
  Microsoft recommends for Az. VS Code with the PowerShell extension
  replaces it.
- **Cloud Shell** (the `>_` icon in the portal) has PowerShell and
  Bash with Az and the CLI already installed and signed in. Nothing
  to set up, which makes it the easiest place to try these.

## PowerShell

The module is **Az.DesktopVirtualization**, part of `Az`. Importing
it is optional; PowerShell loads it the first time a cmdlet runs.

The course's command (names tidied):

```powershell
New-AzWvdHostPool -ResourceGroupName demo-org `
  -Name PSDemoAVD `
  -WorkspaceName PSDemoWS `
  -HostPoolType Pooled `
  -LoadBalancerType DepthFirst `
  -Location eastus `
  -DesktopAppGroupName PSDemoDAG `
  -PreferredAppGroupType Desktop
```

- **That creates three things**: the host pool, a desktop application
  group, and a workspace with the group registered. It's one parameter
  set of `New-AzWvdHostPool` (FullScenarioCreate in the reference).
- **No max session limit in that set.** Depth-first without one fills
  the first host with everyone. Set it afterwards:
  `Update-AzWvdHostPool -ResourceGroupName demo-org -Name PSDemoAVD -MaxSessionLimit 2`.
- **Microsoft's current examples** create each piece on its own:
  `New-AzWvdHostPool` with `-MaxSessionLimit`, then
  `New-AzWvdApplicationGroup`, `New-AzWvdWorkspace`, and
  `New-AzRoleAssignment` for the users
  ([Microsoft's steps](https://learn.microsoft.com/en-us/azure/virtual-desktop/deploy-azure-virtual-desktop)).
- **"A few minutes before it shows up"**: the command returns when ARM
  has created the resources. Refresh the portal; there's no five
  minute wait built in.

## Azure CLI

```bash
az desktopvirtualization hostpool create \
  --name PSDemoAVD \
  --resource-group demo-org \
  --location eastus \
  --host-pool-type Pooled \
  --load-balancer-type DepthFirst \
  --max-session-limit 2 \
  --preferred-app-group-type Desktop
```

- **It's an extension**, `desktopvirtualization`, which the CLI offers
  to install the first time. Cloud Shell has it.
- **The backslash** continues the command on the next line, as the
  course says. In PowerShell it's the backtick.
- **The course's other flags**: `--personal-desktop-assignment-type`
  (personal pools only), `--registration-info` (a registration key
  and its expiry), `--sso-context` (a Key Vault secret for AD FS
  single sign-on), `--description`, `--friendly-name`, `--tags`.
- **Workspace and application group** are separate commands here:
  `az desktopvirtualization workspace create` and
  `az desktopvirtualization applicationgroup create`.

## Session hosts from code

The course stops at an empty host pool. Adding VMs from a script is
three steps, which the portal does in one:

1. **Registration key**: `New-AzWvdRegistrationInfo` with an
   expiration time. It has to be at least an hour and at most 27 days
   away; Microsoft suggests 1 to 4 hours for a normal rollout.
2. **VMs**: create them like any VM (`New-AzVM` or `az vm create`),
   join them to the domain or Entra ID.
3. **Agents**: install the AVD agent and boot loader on each VM with
   the key, which registers it to the host pool
   ([add session hosts](https://learn.microsoft.com/en-us/azure/virtual-desktop/add-session-hosts-host-pool)).

Session hosts that sit powered off for 90 days lose their own token
and need re-registering. Turn them on for 20 minutes every 90 days.

## ARM templates

Azure Resource Manager deploys everything in Azure, and a template
is the JSON description of what to deploy.

- **JSON is a data format**, not "JavaScript" the language, though
  its syntax came from JavaScript.
- **Export template**, as in the course: on a resource group (or a
  resource), select it, then **Export template**. It shows ARM JSON or
  Bicep to download, edit, or **Deploy** to another resource group
  and region.
- **Exports need work.** Microsoft says most exported templates need
  changes before they deploy cleanly: hardcoded names, IDs, and
  passwords that aren't exported. Fine as a starting point, not a
  finished template.
- **Deploy from the command line**:
  `New-AzResourceGroupDeployment -ResourceGroupName <rg> -TemplateFile main.json`
  or `az deployment group create --resource-group <rg> --template-file main.json`.
- **Better starting points** than an export: Microsoft's AVD Landing
  Zone Accelerator on GitHub (Azure/avdaccelerator), Bicep and
  Terraform for a whole AVD environment.

## Bicep

The course: install Visual Studio and its Bicep extension to edit ARM
templates with IntelliSense.

- **It's Visual Studio Code**, the free editor, with the Bicep
  extension. (Full Visual Studio has one too, but VS Code is what
  Microsoft recommends.)
- **Bicep is a language**, not an editor for JSON. A `.bicep` file is
  shorter and readable, and gets compiled to an ARM JSON template
  when deployed. Same Resource Manager underneath, same results.
- **From JSON to Bicep**: `az bicep decompile --file main.json`, or
  paste JSON into a Bicep file in VS Code and it converts. Best
  effort; check the warnings.
- **Deploy** the `.bicep` file directly with the same commands as
  JSON (`--template-file main.bicep`), or from VS Code.

## Quick reference

- PowerShell: `New-AzWvdHostPool` (Az.DesktopVirtualization). With
  `-WorkspaceName` and `-DesktopAppGroupName` it creates all three;
  set `-MaxSessionLimit` after for depth-first.
- CLI: `az desktopvirtualization hostpool create`, an extension.
- Session hosts: registration key (1 hour to 27 days), VMs, agent.
- Cloud Shell has everything. RemoteSigned, not Unrestricted. Not on a
  DC.
- ARM templates are JSON; export from a resource group, then fix.
- Bicep: its own language that compiles to ARM JSON. VS Code plus the
  Bicep extension.
