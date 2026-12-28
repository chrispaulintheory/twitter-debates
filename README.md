# Twitter Debates

[Browse the archive](https://chrispaulintheory.github.io/twitter-debates/) · [Correlation & Causation](https://chrispaulintheory.github.io/twitter-debates/correlation-and-causation/)

An archive of Chris Paul’s conversations on X. Each debate has a searchable timeline, a thread view, links to original posts, and a downloadable offline copy.

The first conversation includes 94 posts by @chrisp_intheory and @WanjiruNjoya. Thread titles are editorial guides. Deleted or unavailable posts may be missing.

## Adding a conversation

1. Create a folder under `debates/` using a short lowercase slug, such as `another-debate`. The folder name becomes its permanent URL.
2. Use [the first debate](debates/correlation-and-causation/) as a reference for `debate.json`, `posts.json`, and `images/`. Include only material intended for public release.
3. List posts oldest first. Keep X IDs as strings and times in UTC to the second. Each post needs an ID, author handle, timestamp, text and original URL. Use `replyTo` and `quote` for links to earlier posts in that conversation. Use the chronological post number of each thread’s first entry as its key in `threads`.
4. Place avatars and attachments in `images/` as PNG or JPEG files. Refer to them by filename without the extension. Supply alternative text for each attachment.
5. Run `node build.mjs` from the repository root with Node.js 20 or later. No dependency installation is needed. The build checks post order, authors, timestamps, thread labels, reply links, and image references.
6. Preview with `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs`. Commit the new source folder and regenerated `docs/` files together, then push to `main`.

GitHub Pages serves `/docs` from `main`. The homepage lists conversations by most recent start date. Shared reader and homepage templates live in `src/`.
