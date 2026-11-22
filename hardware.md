---
layout: page
title: Hardware
permalink: /hardware/
---
**TLDR:** Three mini PCs running Proxmox, two bare-metal GPU boxes, a big NAS and a pair of old Arista switches holding it all together. It all lives in the back of the house, making noise and heat.

This is what the lab runs on, grouped by job. It's the _what_, not the _how_. This is what I lie about when I'm asked "What did you get delivered today?" and "How much did this all cost?"

The specs below were pulled from the live gear rather than my memory, and the diagrams were slopped out by a clanker, which is why they're tidy. Last checked on **20 November 2026**. The GPUs in particular move around more than I'd like to admit. In fact as of writing this, I'm already planning to move the GPU layout _again_

### The stack

{% include diagrams/hw-stack.svg %}

Bottom-up, because that's something I remember from my CCNA training. Top down, bottom up. Or is that the lyrics to some song?

### Power

The bottom layer: two UPSes, and a gap.

{% include diagrams/hw-power.svg %}

| UPS | Protects | Notes |
|---|---|---|
| CyberPower OLS1000ERT2UA | The big stuff: the three MS-A2 hypervisors, the UDM Pro, both Aristas and the TrueNAS box | 1000 VA / 900 W, online double-conversion, 2U rack-mount. |
| APC BX950MI-AZ | The small stuff: the Synology and the Plex host | 950 VA / 520 W, line-interactive with AVR. |
| Nothing | Both GPU workers | They pull more than either UPS can carry, so for now they're on plain mains. |
{: .details}

Which makes the GPU boxes the first thing to drop in a power cut. I had GPU-A on the Cyberpower for a while but during training runs, the UPS would scream about being over-committed. So instead of just leaving the alarm silenced, I pulled it from the battery rail.

### Networking

The wires. Two tiers: a 10G core for the things that move a lot of data, and a 1G access tier for everything that doesn't. Ideally almost everything would actually be backed off of the 10G core, but I'm out of SFP friendly, full sized NICs. And PCI-E slots.

I still plan to eventually get a switch for the front of the house that supports a 10G uplink, but until I find one I'm satisfied with, gigabit all the way.

{% include diagrams/hw-network.svg %}

| Job | Gear | Notes |
|---|---|---|
| Router, firewall, VPN | UniFi Dream Machine Pro | Routing, firewalling and WireGuard. Carries about 13 VLANs. |
| 10G core | Arista DCS-7150S-24-R | 24× SFP+. The router uplink, hypervisors, GPU worker A and the TrueNAS box all land here. MetalLB advertises Kubernetes service addresses to it over BGP. |
| 1G access | Arista DCS-7010T-48-R | 48× 1G plus 4× 10G SFP+. Joined to the core by a 10G LAG. GPU worker B, the Plex host and the older NAS live here. |
| Wi-Fi and PoE | 2× UniFi US-8-60W, UniFi U6 Lite, UAP-AC-Lite | Mostly the house rather than the lab. |
{: .details}

Both Aristas are old enough to run 32-bit EOS (4.23 on the core, 4.27 on the access switch). Each hypervisor uses both of its SFP+ ports: one trunk for normal traffic and one on a Ceph-only VLAN, so storage chatter stays off the main link. GPU worker A has a dual-port 10G card and gets the same treatment. GPU worker B has a single 1G NIC that carries both.

### Compute

Three Minisforum MS-A2 mini PCs form the Proxmox cluster. Each one has a Ryzen 9 9955HX, 64 GB of RAM and two 10G SFP+ ports, and spends its NVMe slots on Proxmox itself plus two Ceph drives. Between them they run six of the eight Kubernetes nodes, plus a handful of small infra VMs for DNS and DHCP. The VMs are all built with Terraform.

{% include diagrams/hw-compute.svg %}

| Role | Spec | Count |
|---|---|---|
| Hypervisor | Minisforum MS-A2, Ryzen 9 9955HX (16c/32t), 64 GB RAM, Proxmox VE 9.2 | 3 |
| Kubernetes control plane | VM, 2 vCPU, 8 GB | 3 |
| Kubernetes worker | VM, 27 vCPU, 42 GB | 3 |
| GPU worker A | Bare metal, Ryzen 7 5700X on an ASUS ROG Strix B450-F, 2× RTX 3060 12 GB | 1 |
| GPU worker B | Bare metal, 12 threads, about 48 GB RAM, RTX 5060 Ti 16 GB + RTX 3060 12 GB | 1 |
{: .details}

As I write this the hypervisors are sitting at roughly 85% memory use, which is a number I'm choosing to call efficient. Every Kubernetes node runs Rocky Linux 10 and Kubernetes 1.35, built with kubeadm, with Calico for networking and Traefik for ingress.

**GPU worker A** is the original GPU box and a fairly ordinary desktop-class machine. It's where the Doom learner lives. It started life with a GTX 1660 SUPER, and it has had its motherboard replaced once, with an identical one, after a memory channel died.

**GPU worker B** joined on 7 November and is the local LLM box. It has a Zen 2 CPU, a single 1G NIC and a taint so only GPU workloads land on it, which is mostly the llama.cpp servers.

Between them that's three RTX 3060s and one RTX 5060 Ti, 52 GB of VRAM in total, and I fully expect to have moved them around again by the time you read this.

### Storage

Three kinds, and they don't overlap much.

**Ceph** is hyperconverged. Each hypervisor contributes two NVMe drives, so six OSDs in total, replicated three ways, for roughly 12 TB usable (about 30% used). Proxmox keeps VM disks on RBD and ISOs on CephFS, and Kubernetes consumes the same cluster through Rook in external mode.

I chose Ceph specifically so that I could take down any one node in the cluster without taking down the **entire** cluster.

**TrueNAS** is the big one. It holds all of my media and archives of various websites.

| Part | Spec |
|---|---|
| Board | ASRock Rack B650D4U-2L2T/BCM |
| CPU and RAM | AMD Ryzen 5 8600G (6c/12t), 32 GB |
| Drives | 8× Seagate ST20000NT001 (20 TB, 7200 rpm) |
| Layout | One RAIDZ2 vdev. Around 109 TiB usable and about two thirds full |
| OS | TrueNAS 25.04 |
| Network | 10GbE copper, via an SFP+ RJ45 adapter on the switch end |
{: .details}

It also moonlights as a Doom worker host, as a TrueNAS app. The last scrub came back clean.

**The Synology** is around for NFS shares and backups, with a volume of roughly 42 TB, on a pair of 1G ports.
The Synology holds the backups for my desktops, laptops, phones and anything else I find worth keeping. This backs up to the cloud so I can reach the fabled 3-2-1 methodolgy.

### Everything else

- **Plex host:** a Dell OptiPlex running standalone Docker on the access switch, and where Plex runs. Yes I bought it specifically because what better host to run Plex than an Opti**Plex**.
- **Test bench:** a Raspberry Pi hardware bench for flashing ESP32s and any IoT devices I want to throw local ai at. It sits outside the cluster.
- **My desktop:** Windows, Ryzen 7 9800X3D, Radeon RX 9060 XT 16 GB. Used for play-testing the Doom bot by hand and as the occasional trial worker.
- **Retired:** the GTX 1660 SUPER, which was the first GPU in the lab until an RTX 3060 replaced it in June.

If you want to see what actually runs on all this, a partial list is in [Hello, Lab]({% post_url 2026-11-18-hello-lab %}).

{% capture clanker_text %}
Three Minisforum MS-A2 mini PCs run Proxmox and host six of the lab's eight Kubernetes nodes, with Ceph on their local NVMe drives providing shared storage. The other two nodes are bare-metal GPU boxes: worker A runs the Doom learner and worker B runs the local LLM servers. Networking is a 10G Arista core for the data-heavy gear and a 1G Arista access tier for the rest, behind a UniFi Dream Machine Pro. Bulk storage is a TrueNAS box with about 109 TiB usable, plus a Synology that holds backups and copies them to the cloud.

Two things stand out from the numbers on this page:

- **Storage is built to survive losing a node; compute is less roomy.** Ceph replicates three ways across the hypervisors, but they're already at roughly 85% memory, so there's little spare RAM to absorb a failed node's VMs.
- **The GPU boxes sit outside the safety net.** Neither is on a UPS, and worker B has a single 1G NIC. They're also the part of the lab the author says is most likely to change.

The specs are a snapshot from 20 November 2026.
{% endcapture %}
{% include clanker.html agent="Claude" content=clanker_text %}
