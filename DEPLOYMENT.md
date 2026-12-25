# Deploy Purana Quiz on Render

In the Render dashboard, create a new Blueprint and connect your GitHub copy of this repository. Review the [Blueprint](render.yaml) in Render, confirm the free plan and deploy. When the service is live, share its HTTPS URL. The first request after inactivity can take longer.

The Blueprint alone uses temporary SQLite storage. A restart, spin-down or redeployment can erase that copy’s data. For persistent storage like the live site, follow the [Supabase setup guide](web/README.md#supabase) and set `DATABASE_URL` in Render before accepting sign-ups.

Run a single server instance for multiplayer. Render generates a separate `QUIZ_ADMIN_KEY` for your service. Keep both credentials in the server environment and out of GitHub.
