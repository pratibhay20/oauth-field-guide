/**
 * OAuth apps that do not have a written guide yet. Shown in the library as
 * "No guide yet", linking to /request prefilled.
 *
 * `managed` comes from Composio's managed OAuth directory
 * (https://docs.composio.dev/toolkits/managed-auth), read on 2026-12-06.
 * `toolkit` is the Composio toolkit slug from that directory.
 */
export interface CatalogEntry {
  name: string;
  toolkit: string;
  website: string;
  category: string;
  managed: boolean;
  simpleIcons: string | null;
}

export const COMPOSIO_DIRECTORY_COUNTS = { managed: 139, byo: 548, checked: "2026-12-06" } as const;

export const CATALOG: CatalogEntry[] = [
  // Bring your own OAuth app (no Composio-managed app)
  { name: "Shopify", toolkit: "shopify", website: "https://shopify.dev", category: "Commerce", managed: false, simpleIcons: "shopify" },
  { name: "Xero", toolkit: "xero", website: "https://developer.xero.com", category: "Finance", managed: false, simpleIcons: "xero" },
  { name: "DocuSign", toolkit: "docusign", website: "https://developers.docusign.com", category: "Documents", managed: false, simpleIcons: null },
  { name: "Twitter / X", toolkit: "twitter", website: "https://developer.x.com", category: "Social", managed: false, simpleIcons: "x" },
  { name: "TikTok", toolkit: "tiktok", website: "https://developers.tiktok.com", category: "Social", managed: false, simpleIcons: "tiktok" },
  { name: "Spotify", toolkit: "spotify", website: "https://developer.spotify.com", category: "Media", managed: false, simpleIcons: "spotify" },
  { name: "Pipedrive", toolkit: "pipedrive", website: "https://developers.pipedrive.com", category: "CRM", managed: false, simpleIcons: null },
  { name: "Workday", toolkit: "workday", website: "https://www.workday.com", category: "HR", managed: false, simpleIcons: null },
  { name: "Netsuite", toolkit: "netsuite", website: "https://www.netsuite.com", category: "Finance", managed: false, simpleIcons: null },
  { name: "ServiceNow", toolkit: "servicenow", website: "https://developer.servicenow.com", category: "IT", managed: false, simpleIcons: null },
  { name: "Datadog", toolkit: "datadog", website: "https://docs.datadoghq.com", category: "Developer tools", managed: false, simpleIcons: "datadog" },
  { name: "Vercel", toolkit: "vercel", website: "https://vercel.com/docs", category: "Developer tools", managed: false, simpleIcons: "vercel" },
  { name: "Webflow", toolkit: "webflow", website: "https://developers.webflow.com", category: "Website", managed: false, simpleIcons: "webflow" },
  { name: "Klaviyo", toolkit: "klaviyo", website: "https://developers.klaviyo.com", category: "Marketing", managed: false, simpleIcons: null },
  { name: "Smartsheet", toolkit: "smartsheet", website: "https://developers.smartsheet.com", category: "Productivity", managed: false, simpleIcons: null },
  { name: "Gusto", toolkit: "gusto", website: "https://docs.gusto.com", category: "HR", managed: false, simpleIcons: null },
  { name: "PayPal", toolkit: "paypal", website: "https://developer.paypal.com", category: "Finance", managed: false, simpleIcons: "paypal" },
  { name: "Zoho Projects", toolkit: "zoho_projects", website: "https://www.zoho.com/projects", category: "Productivity", managed: false, simpleIcons: "zoho" },
  { name: "Snowflake", toolkit: "snowflake", website: "https://docs.snowflake.com", category: "Data", managed: false, simpleIcons: "snowflake" },
  { name: "Google Chat", toolkit: "google_chat", website: "https://developers.google.com/workspace/chat", category: "Communication", managed: false, simpleIcons: "googlechat" },

  // Composio-managed OAuth available (own app optional)
  { name: "HubSpot", toolkit: "hubspot", website: "https://developers.hubspot.com", category: "CRM", managed: true, simpleIcons: "hubspot" },
  { name: "Salesforce", toolkit: "salesforce", website: "https://developer.salesforce.com", category: "CRM", managed: true, simpleIcons: null },
  { name: "Google Drive", toolkit: "googledrive", website: "https://developers.google.com/drive", category: "Files", managed: true, simpleIcons: "googledrive" },
  { name: "Google Calendar", toolkit: "googlecalendar", website: "https://developers.google.com/calendar", category: "Productivity", managed: true, simpleIcons: "googlecalendar" },
  { name: "Microsoft Teams", toolkit: "microsoft_teams", website: "https://learn.microsoft.com/graph", category: "Communication", managed: true, simpleIcons: null },
  { name: "Outlook", toolkit: "outlook", website: "https://learn.microsoft.com/graph", category: "Email", managed: true, simpleIcons: null },
  { name: "Linear", toolkit: "linear", website: "https://linear.app/developers", category: "Developer tools", managed: true, simpleIcons: "linear" },
  { name: "Jira", toolkit: "jira", website: "https://developer.atlassian.com", category: "Developer tools", managed: true, simpleIcons: "jira" },
  { name: "Asana", toolkit: "asana", website: "https://developers.asana.com", category: "Productivity", managed: true, simpleIcons: "asana" },
  { name: "Zoom", toolkit: "zoom", website: "https://developers.zoom.us", category: "Communication", managed: true, simpleIcons: "zoom" },
  { name: "Dropbox", toolkit: "dropbox", website: "https://www.dropbox.com/developers", category: "Files", managed: true, simpleIcons: "dropbox" },
  { name: "Figma", toolkit: "figma", website: "https://www.figma.com/developers", category: "Design", managed: true, simpleIcons: "figma" },
  { name: "Stripe", toolkit: "stripe", website: "https://docs.stripe.com", category: "Finance", managed: true, simpleIcons: "stripe" },
  { name: "QuickBooks", toolkit: "quickbooks", website: "https://developer.intuit.com", category: "Finance", managed: true, simpleIcons: "quickbooks" },
  { name: "Zendesk", toolkit: "zendesk", website: "https://developer.zendesk.com", category: "Support", managed: true, simpleIcons: "zendesk" },
  { name: "Intercom", toolkit: "intercom", website: "https://developers.intercom.com", category: "Support", managed: true, simpleIcons: "intercom" },
  { name: "Airtable", toolkit: "airtable", website: "https://airtable.com/developers", category: "Productivity", managed: true, simpleIcons: "airtable" },
  { name: "Calendly", toolkit: "calendly", website: "https://developer.calendly.com", category: "Productivity", managed: true, simpleIcons: "calendly" },
];
