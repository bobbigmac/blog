---
title: "How the YouTube Algorithm Actually Works"
date: 2025-07-11T00:14:26.000Z
slug: how-the-youtube-algorithm-actually-works
tags:
  - youtube
  - the algorithm
  - algorithms
  - dead internet
---

‘The algorithm’ is a nonsense, it’s really not that complicated. This is a general description of how the youtube algorithm and many others like it work. This is reverse-engineered from behaviour and misses some nuance and edge-cases, but is pretty close for a general understanding.

<h2 data-number="01">How It Picks Videos</h2>

YouTube doesn’t “understand” videos or people. It recommends stuff based on what *other users like you* watched. That’s it. You get shown videos that people with similar habits clicked on.

It groups these into loose clusters—not always by genre or topic—and slaps on a label. These labels are often weird or wrong, but they’re just for organizing.

- **“Recommended”** blends those clusters.
- **“New to You”** filters out stuff from channels you’ve watched recently (short time/count window).

It tries not to show repeats, but fails a lot. If you stop a video early, it may think you didn’t watch it and offer it again. If you close it too fast (~10s), it may think you *did* watch it and never show it again.

<h2 data-number="02">Interacting Doesn’t Change Much</h2>

You can:

- Mark videos as “watched”
- Click “Not interested”
- Ignore channels (max ~128)

…but none of it matters much:

- Ignored channels still affect the pool—they’re just removed *after* selection.
- “Not interested” only removes that one video.
- Watching one video from a subscribed channel floods your feed—but fades with time if you stop watching.

Most people don’t use the Subscriptions tab, so watching = interest, unless ignored.

<h2 data-number="03">Resetting? Kinda Works</h2>

Clearing watch history resets *some* things, but not all. If you keep playlists, YouTube leans on those. There may even be ghost data stuck in your profile. Some stuff just seems undeletable, possibly due to backend bugs.

You’ll notice this on other platforms too, nobody really has infrastructure that is good enough to avoid broken links in their data stores, especially because minor changes to how systems work day to day create small holes that data tends to get lost through.

<h2 data-number="04">Categories Come <i>After</i>
</h2>

YouTube builds a pool based on co-watches, *then* adds a label based on similarity *between* videos—not similarity to you.

Think of it like a graph:

- Videos are nodes connected by viewing/tags/metadata
- YT finds the “center” of a cluster
- It picks the nearest known label—even if it doesn’t fit

So a mix of Star Trek remixes + Final Fantasy music might get labeled “New Age.” It’s not; it just fits the cluster math.

<h2 data-number="05">What You’ll Watch Next</h2>

YT recommends what most people watch *after* the last video you saw. That’s why random things jump to your homepage later—they’re part of a co-watch loop.

This drives virality: if a video gets enough momentum, it rides the wave. If not, it dies fast.

Full watches, likes, comments = micro-boosts. Shorts seem to discourage repetition on purpose, possibly by pulling from wider pools to avoid you bingeing 5 hours of Warhammer builds in 60s chunks.

<h2 data-number="06">Why It Feels So Broken</h2>

- Ignore list overflows
- Same video appears in multiple rows
- Playlists revive old junk
- Labels are wild guesses
- Decay kills videos unless they spike again
- Fixing it is risky + expensive, so… they don’t
- It’s just barely good enough to avoid collapse

The whole thing runs on momentum and inertia. Precision isn’t the goal—volume is. There’s SO MUCH data for youtube to sift through, and while the queries are relatively simple, the edges (connections between nodes) becomes unmanageable quickly.

<h2 data-number="07">You Can’t Fix It, Just Work Around It</h2>

You can get better recs through AI (ChatGPT is already better at it, but gen ai is being added here). But for now:

- Delete playlists you don’t care about
- Clear history (it’s not perfect, but helps)
- Watch more of what you *actually* like

If you keep clicking trashy drama clips, you’re gonna get more trash. That’s the business model. But at least you can try to steer the ship.
