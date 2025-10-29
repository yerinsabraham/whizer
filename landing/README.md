# Whizer Landing Page Deployment (Vercel)

This directory contains the static assets for the Whizer waitlist landing page. The site is 100% static (HTML, CSS, JS), so it can be deployed to Vercel without any build step.

## Quick Deploy with Vercel CLI

1. **Install the Vercel CLI** (only once):

   ```bash
   npm install -g vercel
   ```

2. **Log in**:

   ```bash
   vercel login
   ```

3. **From the repository root**, deploy the `landing` directory:

   ```bash
   vercel deploy ./landing --prod
   ```

   The CLI will prompt for a project name (e.g., `whizer-landing`) and create the production deployment. You can redeploy any time with the same command.

## Vercel Dashboard Setup

If you prefer the dashboard flow:

1. Create a new Vercel project and connect this GitHub repository.
2. In **Project Settings → General → Root Directory**, set the value to `landing`.
3. Set **Framework Preset** to **Other** (no framework).
4. Leave **Build Command** empty and set **Output Directory** to `.` (the `landing` folder already contains the final assets).
5. Save the settings and trigger a deploy (automatically on push or manually via the Deploy button).

That’s it — your waitlist site will be live on the generated Vercel domain (you can add a custom domain in the Domains tab).\*\*\*
