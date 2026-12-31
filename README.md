# Butterfly Labs

The website at https://deveshu.butterflylabs.workers.dev/.

- `index.html`: the landing page
- `privacy.html`: the privacy policy for this site and Butterfly Speak

Plain HTML with no build step. This `main` branch is served by the Cloudflare Worker `deveshu`; publish it with `npx wrangler deploy`.

The `portfolio` branch is Deveshu Pathak's portfolio, which GitHub Pages publishes at https://deveshu04.github.io/. It keeps a copy of `privacy.html` and `media/`, because released apps link to them there. When the policy changes, update both branches.
