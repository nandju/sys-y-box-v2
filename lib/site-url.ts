/** Adresse publique du site. Vercel la fournit, y compris après l'ajout du nom de domaine. */
export const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000"
