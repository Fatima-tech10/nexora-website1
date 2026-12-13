# Nexora Technologies website

A responsive, static website for the Nexora Technologies concept. The site preserves its three planned divisions, agriculture-first research focus, contact options and Nexora chatbot interface.

## Website architecture

- Static HTML with local CSS, JavaScript and SVG illustrations.
- No build step or front-end framework is required.
- GitHub Pages serves the static website from the repository root.
- Netlify can host the same files and run the included chat function and contact form.

## Chatbot deployment

1. In Netlify, choose **Add new site → Import an existing project**.
2. Connect GitHub and select \`Fatima-tech10/nexora-website1\`.
3. Use \`.\` as the publish directory and leave the build command empty. The included \`netlify.toml\` sets the functions directory.
4. In Netlify, open **Site configuration → Environment variables** and add \`OPENAI_API_KEY\` with an API key from your OpenAI developer account. Keep the key in Netlify only; never put it in website files, GitHub or a chat message.
5. Redeploy so the function can read the new environment variable.

The chatbot uses a Netlify Function and the OpenAI Responses API. It replies only when the site is deployed on Netlify and the environment variable is set. GitHub Pages can display the assistant interface but cannot run the server function; the interface explains this and does not send chat messages to a missing endpoint. Opening \`index.html\` directly has the same limitation.

The assistant answers using the Nexora company guide in \`netlify/functions/chat.mjs\). Messages sent to it are processed by OpenAI. The interface advises visitors not to share private information. Chat history is held in the current browser page only and is capped at ten messages.

## Contact options

The public email address is available as a direct link. On GitHub Pages, the contact form opens the visitor's email app with a draft; the visitor reviews and sends it. On Netlify, the form is processed by Netlify Forms and redirects to \`success.html\`.

For Netlify form notifications, open **Forms** in the site dashboard and confirm the \`contact\` form appears. Add an email notification if you want submissions forwarded to an inbox. Netlify stores form submissions in the site's dashboard.

## Existing interactions

- Responsive navigation and accessible mobile menu.
- Interactive CSS globe with drag and keyboard rotation, pause and reset controls.
- Filterable division cards with expandable details and inquiry links.
- Reduced-motion styling and scroll-triggered reveals.
- Nexora chatbot interface with bounded in-page conversation context.
- Contact form with a GitHub Pages email-draft fallback and Netlify Forms support.
- Confirmation page and current-year footer.

All three divisions are planned areas of development. The visual model is illustrative and does not present live operational data or a built product.
