# Nexora Technologies website

A responsive, static website for the Nexora concept. The contact form uses Netlify Forms when the site is deployed on Netlify.

## Publish the site and receive contact messages

1. Sign in to Netlify and choose **Add new site → Import an existing project**.
2. Connect GitHub and select `Fatima-tech10/nexora-website1`.
3. Leave the build command and publish directory empty (or use `.` as the publish directory), then deploy.
4. After the first successful deploy, open **Forms** in the Netlify site dashboard and confirm the `contact` form appears. Netlify discovers the form from the deployed HTML.
5. In the site's form settings, add an email notification for new submissions and choose the inbox that should receive them. Submit a test message from the deployed site and check that inbox.

The deployed site must be hosted on Netlify for this form setup to work. GitHub Pages and opening `index.html` directly will not process submissions. The form redirects to `success.html` after Netlify accepts a message.

The form includes required name, email and message fields plus a hidden honeypot field for basic bot filtering. Netlify stores submissions in the site's dashboard; configure notifications in Netlify if you want email alerts. Never put an email-service API key in browser code.

## Website features

- Responsive mobile navigation
- Filterable division cards and detail panels
- Contact form and confirmation page
- Scroll reveal effects and current-year footer
