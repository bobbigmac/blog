---
title: "AI doesn’t suck because the tech is bad"
date: 2025-08-30T10:26:49.000Z
slug: ai-doesnt-suck-because-the-tech-is-bad
tags:
  - ai
  - llms
  - grok
  - chatgpt
  - privacy
  - dead internet
  - data
  - safety
  - tech rant
  - generative ai
  - communication
  - genai
  - politics
  - personal data
---

AI doesn’t suck because it’s bad technology. On a good day, with low load, it’s barely distinguishable from magic. It sucks because its incredible power is so easy for people to use against you. All the stuff you’ve left online — the posts, the scraps, the off-hand comments — that’s ammo. And nobody else is going to clean it up. You have to.

If you’ve got any kind of digital footprint, try it. Open any LLM in a private chat, switch memory/history off, and just ask it about you. That’s the surface-level stuff it already knows. But if you really want to see what it can do, gather your posts like a scammer would, feed them in, and ask it to make assumptions. What do I like? What am I insecure about? What would I fall for? It doesn’t take much.

ChatGPT used to try and block this. It would stall or redirect. But since Grok launched, the guardrails have thinned out, and you can do it on either one now. The system message technically says *“no personal data about anyone unless it’s public and relevant.”* But that’s not an **and**, it’s an **or.** Make it public, or argue it’s relevant, and the model plays along. Strip out names, call it fiction, drop in a fake world — it still works. Those rules don’t protect you. They protect the platform’s lawyers.

This isn’t new either. The same advice applied back in 2011. I built a system for a major media org that scraped and connected data about their users and their families the old-fashioned way. We called it “the Facebook you don’t know you’re part of,” and eventually convinced management to kill it. For scope: the whole point was to sell cars to the wealthiest identifiable member of any household, based on their share history and a handful of behavioural assumptions. Off six or seven data points, it got the hierarchy right about ninety percent of the time. You are leaky.

And here’s the thing: our system didn’t even need social media, and it only took a few devs a few months to build. Then one day we added a small feature that suddenly made it so invasive we all just looked at each other and realised we couldn’t ship it. Because the org wasn’t evil, management agreed. It was disturbingly easy to build, and could have been a secret nightmare. I still remember the look on one manager’s face when we explained it — we made it sound difficult and expensive, but he was *excited* anyway. Most of the rest were horrified. Luckily there were too many layers of management to ship it then, but plenty of others in companies all over the world picked up the baton and sprinted full pelt until they couldn’t sprint any faster… then they needed more, and now we have LLMs.

I haven’t tried (yet), but I reckon with the right phrasing to avoid the weak guardrails (pretend you only want to build it about yourself maybe), you could ask Grok to recreate the whole thing today. And it’d probably do a decent job on the very first try — especially if you had a specific target in mind.

So yeah. The tech works. It’s almost magic when it isn’t under load. That’s the problem though, if you don’t clean up your trail, the techbros are going to ingest it (if they haven’t already) and it’s going to follow you, because your info is being worked into the models beneath the models (GPT-5 already layering on top of old models, and as above, so below, you’re stuffed in the catacombs). It’s not like google search where you can just file a request to have your database row deleted, there’s no getting it out, what you have online today is what you’ll be known for, forever.

[GPT-5 system messages, ish](https://gist.github.com/bobbigmac/0e53ededc709fd505417c13f68b6d57b)
