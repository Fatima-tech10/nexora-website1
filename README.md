# Nexora Technologies website

A responsive website for the Nexora concept. The page content is static, with interactive division filters and a chatbot that generates replies through a server-side function.

## Publish the site and enable the chatbot

1. In Netlify, choose **Add new site → Import an existing project**.
2. Connect GitHub and select `Fatima-tech10/nexora-website1`.
3. Use `.` as the publish directory and leave the build command empty, then deploy. The included `netlify.toml` sets the functions directory.
4. In Netlify, open **Site configuration → Environment variables** and add `OPENAI_API_KEY` with an API key from your OpenAI developer account. Keep the key in Netlify only; never put it in website files, GitHub, or a chat message.
5. Redeploy the site so the function can read the new environment variable.

The chatbot uses a Netlify Function and the OpenAI Responses API. It will only reply when the site is deployed on Netlify and the environment variable is set. The GitHub Pages version can show the website and chatbot interface, but GitHub Pages cannot run this server function, so chat replies will not work there. Opening `index.html` directly has the same limitation.

OpenAI API usage may require billing on the API account. The chatbot is designed to answer questions about Nexora and its planned divisions. It tells visitors not to share private information. Messages sent to the chatbot are processed by OpenAI to generate replies.

## Publish the site and receive contact messages

1. After the first successful Netlify deploy, open **Forms** in the Netlify site dashboard and confirm the `contact` form appears.
2. In the site's form settings, add an email notification for new submissions and choose the inbox that should receive them.
3. Submit a test message from the deployed site and check that inbox.

The deployed site must be hosted on Netlify for this form setup to work. GitHub Pages and opening `index.html` directly will not process submissions. The form redirects to `success.html` after Netlify accepts a message.

The form includes required name, email and message fields plus a hidden honeypot field for basic bot filtering. Netlify stores submissions in the site's dashboard; configure notifications in Netlify if you want email alerts. Never put an email-service API key in browser code.

## Website features

- Responsive mobile navigation
- Filterable division cards and detail panels
- AI chat assistant backed by a server-side function
- Contact form and confirmation page
- Scroll reveal effects and current-year footer
