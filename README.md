# Sudais Amin · Portfolio

A responsive, dependency-free portfolio for Computer Engineering studies, projects, and experience. The site can be hosted with GitHub Pages.

## Preview locally

Install Node.js, then run `node server.cjs` and open `http://127.0.0.1:4173`.

## Manage content

Choose **Manage portfolio** in the footer. Add or edit projects and experience, including project screenshots and links. Drafts are saved in the current browser using IndexedDB. Download or import a backup from the Publish tab.

To publish changes, use the **Publish** tab with a fine-grained GitHub personal access token restricted to this repository with **Contents: Read and write** permission. The token is used for the request and is not saved by the site. Publishing updates `site-data.js` on the selected branch. GitHub Pages then rebuilds the site. Keep tokens private and revoke them when no longer needed.

If someone else has changed the published content since the draft was loaded, the editor stops the publish to avoid overwriting their work. Download a backup, clear this site's browser storage, reload the published site, and import the backup after reviewing the changes.

## GitHub Pages

In repository **Settings → Pages**, select **Deploy from a branch**, choose `main` and `/(root)`, then save. The site will be available at `https://sudaiscodes-git.github.io/sudais-portfolio/` after deployment.

The portrait is included as `portrait.jpg`. Page content and project data can also be edited directly in `index.html` and `site-data.js`.
