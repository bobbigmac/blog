---
title: "What have I actually learned in 18 months of heavy AI use?"
date: 2026-01-19T05:45:16.000Z
slug: what-have-i-actually-learned-in-18-months-of-heavy
tags:
  - ai
  - generative ai
  - llms
  - chatgpt
  - gpt
  - ai coding
  - ai assisted coding
  - programming
  - software engineering
  - developer tools
  - productivity
  - automation
  - ffmpeg
  - code generation
  - prompt engineering
  - agentic ai
  - ai agents
  - vibe coding
  - creative writing
  - fiction writing
  - tech rant
  - tech criticism
  - internet culture
  - future of work
  - human in the loop
  - toolchains
  - ui design
  - ux design
  - prosumer
  - no code
---

<p class="post-lede">Over the last 18 months or so, I’ve been building “vibe”-based projects with AI, across
  many models and approaches, as discussed on this blog.</p>

<figure class="media-wide">
  <img srcset="../../assets/posts/what-have-i-actually-learned-in-18-months-of-heavy/01-640.webp 640w, ../../assets/posts/what-have-i-actually-learned-in-18-months-of-heavy/01.png 1280w"
       sizes="(max-width: 720px) calc(100vw - 28px), (max-width: 920px) calc(100vw - 40px), 880px"
       width="1280"
       height="338"
       decoding="async"
       loading="lazy"
       aria-describedby="what-have-i-actually-learned-in-18-months-of-heavy-01-longdesc"
       alt="GitHub contribution heatmap showing 3,048 contributions in 2025, with daily activity squares from January to December and 2025 selected."
       src="../../assets/posts/what-have-i-actually-learned-in-18-months-of-heavy/01.png">
  <figcaption>
    <details class="image-description" id="what-have-i-actually-learned-in-18-months-of-heavy-01-longdesc">
      <summary>Image details</summary>
      <p>The calendar-style heatmap shows a year of daily activity as a grid of small squares. Pale grey squares indicate little or no recorded activity, while increasingly dark greens indicate more contributions. Activity appears throughout the year, with denser clusters in spring and again around September to November. The right-hand year selector highlights 2025; 2026, 2024, 2023 and 2022 are also visible.</p>
    </details>
  </figcaption>
</figure>

I’ve used it to write **lots** of code, some fiction, some technical books, and this blog. I’ve also been testing the limits with smut and other fringe content. I’ve generated a load of pictures across various projects, had it help process large data and subjective info (turning complex content into readable reports), written and voiced audiobooks, and used it as part of various toolchains to make videos through automation tools like ffmpeg - because gen AI video just isn’t really “there” yet.

I *have* written several times about finding value in AI. As a consumer tool, it definitely has strengths: as a search/research tool, it’s excellent, with the usual caveats.

And yet I keep wondering if it’s worth it.

So many of my projects went together quickly, but then almost immediately stalled. I’ve been thinking about that during my break, and this is what I’m taking into 2026.

## Why most of those projects went nowhere

Most of those projects ultimately failed on the same few problems.

<h2 data-number="01">The output is usually functional, but rarely usable</h2>

The quality of LLM-generated everything is just *always* pretty poor.

It’s often - perhaps usually - *functional*, but it’s never actually usable for much more than basic practical utility. And almost always, it deeply misunderstands the prompt, no matter how sophisticated your prompts are.

Worse, it tends to misunderstand you in a way that’s hard to parse if you’re reading casually. The shovelling-bullshit problem.

<h2 data-number="02">Doing lots of work with it is SLOWWWWW, because you have to babysit it</h2>

Yes, it can fill out a load of boilerplate. Yes, it can work its way around some pretty deep technical issues.

But every time the context drifts from the core goal, it walks further and further from what you actually want. So if you want to trust the work at all, you constantly have to babysit it.

The platforms do a good job preventing *egregious* wrongness, but they’ve done very little to fix *casual* wrongness and rote outputs. I keep wondering if that’s a fundamental limitation of LLMs.

<h2 data-number="03">Creative text is “sometimes lucky”, but mostly a thick soup</h2>

LLMs generating creative text can sometimes get lucky.

But after listening to a few dozen hours of generated story text, it’s always a thick soup. Anything you want to generate in bulk comes out sounding the same, over and over.

If you focus on ever smaller areas of context to try to fix that, it just means you have to do more and more of the work yourself.

So the day-to-day *feel* of working with AI becomes a bit like a co-worker who always lets you down just a little bit. The first few times it’s fine. After a dozen requests trying to communicate some simple but novel idea, it starts to sting - even burn.

And that’s before you hit the fun failure mode where the codebase gets entirely overhauled twice because it got distracted and you didn’t catch it in the review tools.

<h2 data-number="04">Bigger context helps, but “AI as the primary worker” still doesn’t fit how software works
</h2>

Model context sizes have grown a lot since this became part of my core dev process, and it has slightly improved. (GPT5.2 is *pretty good* atm.)

But projects still stall for the same reason: software is complicated, and modern software tools are built for a distributed team. Cursor is trying to update its UI, but nobody really knows yet how to make software with AI as the primary worker.

We have to figure it out, because updating generated code manually is a real SLOG. It’s usually easier to throw away bad work than it is to fix/improve it.

Smaller updates work better - assist, not agent-mode stuff - but even then I find I usually know what code I want more than I know how to describe that code in enough detail for it to be implemented correctly. My brain knows what assumptions I’m making. The model doesn’t.

## Conclusion: the pint glass problem

I still think AI has huge potential. It’s obviously *doing something* - it can write a lot, it can code a lot, it can summarise and transform and remix and accelerate. It can make a project feel “real” in an afternoon.

But my lived reality of it is the pint glass problem: it’s like always pouring half the remaining volume into a pint glass. You can get *close*, fast, and you can keep getting closer… but it never actually becomes a full pint.

I’ve heard plenty of devs and engineers say it genuinely helps in specific use cases, and I believe them. I can see it in my own work too, in little pockets: research, boilerplate, quick transforms, rough drafts, sanity checks, “get me unstuck” moments.

What I can’t get it to do - not reliably, not without turning the whole thing into a babysitting job - is deliver a finished product that’s actually worth the time. The last mile is still a swamp, and the more ambitious the project is, the more that last mile expands to eat the whole map.

I don’t think the fix is “better prompts”, and I’m not convinced it’s *only* “bigger context” either. It feels like we’re missing a layer: a new UI/UX for building products with an AI assistant, across the entire workflow. A new ecosystem for modules that provide utility, not ‘just’ interfaces, so the model can offload the context that comes with two hundred lines of lib usage code that truncates the code that actually matters.

Not a UI/tool that’s obsessed with code, but one that’s obsessed with intent. What the developer wants, what the user needs, what “done” actually looks like, and how to prove it. Probably closer to the transition from dev to user - a prosumer / pseudocoder mode - like UGC, but baked into the bones of the model instead of bolted on as a chat box next to a diff.

Until that exists, I think AI stays in the same bucket for me: powerful, useful, sometimes impressive… and still weirdly incapable of landing the plane.
