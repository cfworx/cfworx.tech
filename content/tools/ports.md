---
group: protocols
icon: port
title: Ports & Protocols
date: 2026-08-20
description: "53 drills on well-known port numbers, TCP versus UDP, and IP protocol numbers."
scripts: ["quiz-engine.js", "ports.js"]
titletag: "Port numbers quiz: 53 CCNA ports and protocols drills"
---

| Port | Protocol | Transport | For |
|---|---|---|---|
| 20, 21 | FTP | TCP | File transfer: 20 data, 21 control |
| 22 | SSH | TCP | Encrypted remote login |
| 23 | Telnet | TCP | Cleartext remote login |
| 25 | SMTP | TCP | Sending mail |
| 49 | TACACS+ | TCP | Cisco AAA, for device logins |
| 53 | DNS | TCP and UDP | Names to addresses: UDP for queries, TCP for zone transfers |
| 67, 68 | DHCP | UDP | Leasing addresses: 67 server, 68 client |
| 69 | TFTP | UDP | File transfer over UDP: configs, IOS images |
| 80 | HTTP | TCP | Web |
| 110 | POP3 | TCP | Fetching mail |
| 123 | NTP | UDP | Clock sync |
| 143 | IMAP | TCP | Mail kept on the server |
| 161 | SNMP | UDP | Monitoring: polling a device |
| 162 | SNMP traps | UDP | Monitoring: alerts from a device |
| 443 | HTTPS | TCP | Web over TLS |
| 514 | Syslog | UDP | Log messages |
| 1812, 1813 | RADIUS | UDP | AAA for network access: 1812 authentication, 1813 accounting |

| IP protocol number | Protocol |
|---|---|
| 1 | ICMP |
| 6 | TCP |
| 17 | UDP |
| 47 | GRE |
| 88 | EIGRP |
| 89 | OSPF |

Notes: [common ports](/notes/networking/ccna/cisco-u/common-ports-and-protocols/),
[TCP and UDP](/notes/networking/ccna/cisco-u/transport-layer-tcp-udp/),
[how DNS works](/notes/networking/ccna/cisco-u/how-dns-works/), [how DHCP works](/notes/networking/ccna/cisco-u/how-dhcp-works/)
