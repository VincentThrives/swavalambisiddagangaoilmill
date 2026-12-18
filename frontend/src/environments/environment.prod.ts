// Production: the API runs as its own Render web service (see render.yaml).
// If Render gives the API a different address, or it moves to a custom domain such as
// api.swavalambisiddagangaoilmill.com, change it here and redeploy the storefront.
export const environment = { apiBase: 'https://siddaganga-oil-mill-api.onrender.com/api' };
