---
group: addressing
icon: subnet
title: Subnetting Practice
date: 2026-08-20
description: "210 CCNA-style subnetting drills: first and last valid hosts, broadcast addresses, host ranges, subnet counts, mask conversions, wildcard masks, ACL ranges, subnet design and route summarization."
scripts: ["quiz-engine.js", "subnetting.js"]
titletag: "Subnetting practice: 210 CCNA drills"
---

Block size is 256 minus the interesting mask octet, and subnets start at
its multiples in that octet. The first address is the network, the last
is the broadcast, and the hosts are in between.

| Prefix | Mask | Wildcard | Block size | Hosts |
|---|---|---|---|---|
| /8 | 255.0.0.0 | 0.255.255.255 | 1 (1st) | 16,777,214 |
| /9 | 255.128.0.0 | 0.127.255.255 | 128 (2nd) | 8,388,606 |
| /10 | 255.192.0.0 | 0.63.255.255 | 64 (2nd) | 4,194,302 |
| /11 | 255.224.0.0 | 0.31.255.255 | 32 (2nd) | 2,097,150 |
| /12 | 255.240.0.0 | 0.15.255.255 | 16 (2nd) | 1,048,574 |
| /13 | 255.248.0.0 | 0.7.255.255 | 8 (2nd) | 524,286 |
| /14 | 255.252.0.0 | 0.3.255.255 | 4 (2nd) | 262,142 |
| /15 | 255.254.0.0 | 0.1.255.255 | 2 (2nd) | 131,070 |
| /16 | 255.255.0.0 | 0.0.255.255 | 1 (2nd) | 65,534 |
| /17 | 255.255.128.0 | 0.0.127.255 | 128 (3rd) | 32,766 |
| /18 | 255.255.192.0 | 0.0.63.255 | 64 (3rd) | 16,382 |
| /19 | 255.255.224.0 | 0.0.31.255 | 32 (3rd) | 8,190 |
| /20 | 255.255.240.0 | 0.0.15.255 | 16 (3rd) | 4,094 |
| /21 | 255.255.248.0 | 0.0.7.255 | 8 (3rd) | 2,046 |
| /22 | 255.255.252.0 | 0.0.3.255 | 4 (3rd) | 1,022 |
| /23 | 255.255.254.0 | 0.0.1.255 | 2 (3rd) | 510 |
| /24 | 255.255.255.0 | 0.0.0.255 | 1 (3rd) | 254 |
| /25 | 255.255.255.128 | 0.0.0.127 | 128 (4th) | 126 |
| /26 | 255.255.255.192 | 0.0.0.63 | 64 (4th) | 62 |
| /27 | 255.255.255.224 | 0.0.0.31 | 32 (4th) | 30 |
| /28 | 255.255.255.240 | 0.0.0.15 | 16 (4th) | 14 |
| /29 | 255.255.255.248 | 0.0.0.7 | 8 (4th) | 6 |
| /30 | 255.255.255.252 | 0.0.0.3 | 4 (4th) | 2 |
| /31 | 255.255.255.254 | 0.0.0.1 | 2 (4th) | 2, point-to-point |
| /32 | 255.255.255.255 | 0.0.0.0 | 1 (4th) | 1 |

Borrow *s* bits for 2^s subnets; *h* host bits leave 2^h - 2 hosts.

Notes: [borrowing bits](/notes/networking/ccna/cisco-u/subnetting-and-borrowing-bits/),
[increments and worked examples](/notes/networking/ccna/cisco-u/subnetting-examples/),
[the AND operation](/notes/networking/ccna/cisco-u/subnet-mask-and-operation/),
[VLSM](/notes/networking/ccna/cisco-u/vlsm-variable-length-subnet-masking/)
