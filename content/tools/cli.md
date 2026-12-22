---
group: ios
icon: cli
title: Cisco CLI Practice
date: 2026-08-20
description: "197 IOS drills across the CCNA blueprint: navigation, VLANs and trunking, EtherChannel, spanning tree, OSPF, static routes, NAT, DHCP, NTP, SSH, ACLs and Layer 2 security. Type the command for the task or name the mode from the prompt; IOS-style abbreviations are accepted."
scripts: ["quiz-engine.js", "cli.js"]
titletag: "Cisco CLI practice: 197 IOS command drills for the CCNA"
---

| Prompt | Mode | Get there with |
|---|---|---|
| `Switch>` | User EXEC | logging in |
| `Switch#` | Privileged EXEC | `enable` |
| `(config)#` | Global configuration | `configure terminal` |
| `(config-if)#` | Interface | `interface g0/1` |
| `(config-if-range)#` | Interface range | `interface range g0/1 - 2` |
| `(config-vlan)#` | VLAN | `vlan 10` |
| `(config-line)#` | Line | `line console 0`, `line vty 0 15` |
| `(config-router)#` | Router | `router ospf 1` |
| `(config-subif)#` | Subinterface | `interface g0/0.10` |

`exit` goes up one level. `end` or Ctrl+Z goes straight back to
privileged EXEC. `do` runs a show command from any config mode.

Every command so far: [Cisco CLI command reference](/notes/networking/ccna/cisco-u/cisco-cli-command-reference/).
Notes: [moving between modes](/notes/networking/ccna/cisco-u/ios-cli-access-mode-navigation/),
[VLANs and access ports](/notes/networking/ccna/cisco-u/vlans-and-access-ports/),
[802.1Q trunking](/notes/networking/ccna/cisco-u/8021q-trunking/),
[STP operation](/notes/networking/ccna/cisco-u/stp-operation/)
