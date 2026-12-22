---
group: addressing
icon: binary
title: Binary & Hex Trainer
date: 2026-08-20
description: "100 conversion drills: 8-bit binary, decimal and hex, whole addresses octet by octet, and the powers of two behind subnetting."
scripts: ["quiz-engine.js", "binary.js"]
titletag: "Binary and hex conversion practice: 100 drills"
---

Each bit's value, left to right. Add up the ones that are on:

| 2^7 | 2^6 | 2^5 | 2^4 | 2^3 | 2^2 | 2^1 | 2^0 |
|---|---|---|---|---|---|---|---|
| 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |

Mask octets fill from the left:

| Bits on | Binary | Decimal | Hex |
|---|---|---|---|
| 1 | 10000000 | 128 | 80 |
| 2 | 11000000 | 192 | C0 |
| 3 | 11100000 | 224 | E0 |
| 4 | 11110000 | 240 | F0 |
| 5 | 11111000 | 248 | F8 |
| 6 | 11111100 | 252 | FC |
| 7 | 11111110 | 254 | FE |
| 8 | 11111111 | 255 | FF |

One hex digit is four bits:

| Hex | Decimal | Binary | Hex | Decimal | Binary |
|---|---|---|---|---|---|
| 0 | 0 | 0000 | 8 | 8 | 1000 |
| 1 | 1 | 0001 | 9 | 9 | 1001 |
| 2 | 2 | 0010 | A | 10 | 1010 |
| 3 | 3 | 0011 | B | 11 | 1011 |
| 4 | 4 | 0100 | C | 12 | 1100 |
| 5 | 5 | 0101 | D | 13 | 1101 |
| 6 | 6 | 0110 | E | 14 | 1110 |
| 7 | 7 | 0111 | F | 15 | 1111 |

Powers of two:

| Power | Value | Power | Value |
|---|---|---|---|
| 2^1 | 2 | 2^9 | 512 |
| 2^2 | 4 | 2^10 | 1,024 |
| 2^3 | 8 | 2^11 | 2,048 |
| 2^4 | 16 | 2^12 | 4,096 |
| 2^5 | 32 | 2^13 | 8,192 |
| 2^6 | 64 | 2^14 | 16,384 |
| 2^7 | 128 | 2^15 | 32,768 |
| 2^8 | 256 | 2^16 | 65,536 |

Notes: [binary conversion](/notes/networking/ccna/cisco-u/ip-characteristics-binary-conversion/),
[the AND operation](/notes/networking/ccna/cisco-u/subnet-mask-and-operation/)
