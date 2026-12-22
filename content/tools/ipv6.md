---
group: addressing
icon: ipv6
title: IPv6 Practice
date: 2026-08-20
description: "120 IPv6 drills: compressing and expanding addresses, identifying address types, EUI-64, solicited-node multicast and prefix extraction."
scripts: ["quiz-engine.js", "ipv6.js"]
titletag: "IPv6 practice: 120 address drills for the CCNA"
---

| Prefix | Type |
|---|---|
| 2000::/3 | Global unicast: starts with 2 or 3 |
| fc00::/7 | Unique local: starts with fd in practice |
| fe80::/10 | Link-local |
| ff00::/8 | Multicast |
| ::1/128 | Loopback |
| ::/128 | Unspecified |
| ::/0 | Default route |

| Multicast group | Who listens |
|---|---|
| ff02::1 | All nodes |
| ff02::2 | All routers |
| ff02::5, ff02::6 | OSPFv3 routers, DR and BDR |
| ff02::a | EIGRP routers |
| ff02::1:ff00:0/104 | Solicited-node |

**Shorten an address:** drop the leading zeros in each group, then
replace the longest run of all-zero groups with `::`, once. On a tie,
the first run. Never for a single group.

**EUI-64:** split the MAC in half, put `fffe` in the middle, flip the
7th bit. `00:1a:2b:3c:4d:5e` becomes `021a:2bff:fe3c:4d5e`.

**Solicited-node:** `ff02::1:ff` plus the last six hex digits of the
address. `2001:db8:0:1:21a:2bff:fe3c:4d5e` listens on
`ff02::1:ff3c:4d5e`.
