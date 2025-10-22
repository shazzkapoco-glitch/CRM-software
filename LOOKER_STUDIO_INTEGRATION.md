# Looker Studio Integration Guide

This guide explains how to embed Looker Studio reports for each client in your CRM system.

## Features Added

- **Client-specific Looker Studio reports**: Each client can have their own embedded analytics dashboard
- **Easy management**: Admins can add/edit/remove Looker Studio URLs through the Manage Clients interface
- **Automatic display**: Reports appear automatically on the Reports page when a client is selected
- **Responsive design**: Embedded reports adapt to different screen sizes

## Setup Instructions

### 1. Database Setup

First, run the SQL script to add the `looker_studio_url` field to your clients table:

```sql
-- Run this in your Supabase SQL Editor
-- File: ADD_LOOKER_STUDIO_URL.sql
```

Navigate to your Supabase project → SQL Editor → Paste and run the `ADD_LOOKER_STUDIO_URL.sql` script.

### 2. Get Your Looker Studio Embed URL

1. Open your Looker Studio report
2. Click the **Share** button (top right)
3. Click **Embed report**
4. Copy the URL from the `src="..."` attribute in the iframe code

Example:
```html
<iframe src="https://lookerstudio.google.com/embed/reporting/xxxxx-xxxxx-xxxxx" ...></iframe>
```

Copy only the URL part: `https://lookerstudio.google.com/embed/reporting/xxxxx-xxxxx-xxxxx`

### 3. Add Looker Studio URL to Client

1. Log in to your CRM as an Admin
2. Click your profile picture → **Manage Clients**
3. Switch to the **Looker Studio** tab
4. Select a client from the list
5. Paste the Looker Studio embed URL
6. Click **Save URL**

### 4. View the Report

1. Navigate to the **Reports** page
2. Select the client with the configured Looker Studio URL
3. The embedded report will appear at the top of the Reports page

## Features

### For Admins

- **Configure reports**: Set up unique Looker Studio dashboards for each client
- **Update anytime**: Change or update the report URL as needed
- **Remove reports**: Delete the embedded report if no longer needed
- **Visual indicator**: See which clients have configured reports (green "Configured" badge)

### For All Users

- **Real-time analytics**: View live data from Looker Studio without leaving the CRM
- **Responsive viewing**: Reports adapt to desktop, tablet, and mobile screens
- **Client-specific data**: Each client sees only their relevant analytics

## Troubleshooting

### Report not displaying?

1. **Check URL format**: Make sure you copied the embed URL, not the regular sharing URL
2. **Verify permissions**: Ensure the Looker Studio report is set to "Anyone with the link can view"
3. **Check browser console**: Look for any iframe-related errors
4. **Try a different browser**: Some browsers have stricter iframe policies

### Security Settings

The iframe uses these security settings:
- `allowFullScreen`: Enables fullscreen viewing
- `sandbox`: Allows scripts, same-origin, popups for interactive features

### Common URL Formats

✅ **Correct embed URL:**
```
https://lookerstudio.google.com/embed/reporting/xxxxx-xxxxx-xxxxx
```

❌ **Wrong (regular sharing URL):**
```
https://lookerstudio.google.com/reporting/xxxxx-xxxxx-xxxxx/page/xxxxx
```

## Files Modified

- `src/components/ManageLookerStudio.tsx` - Component for managing Looker Studio URLs
- `src/components/ManageClients.tsx` - Updated with Looker Studio tab
- `src/pages/Reports.tsx` - Added embedded iframe section
- `src/data/clients.ts` - Added `looker_studio_url` field to Client interface
- `src/pages/Index.tsx` - Added refresh callback to ManageClients
- `ADD_LOOKER_STUDIO_URL.sql` - Database migration script

## Best Practices

1. **Use embed URLs only**: Always use the embed-specific URL from Looker Studio
2. **Set proper permissions**: Make reports viewable by anyone with the link
3. **Test on mobile**: Check that reports are readable on mobile devices
4. **Keep URLs updated**: Update the URL if you make significant changes to the report structure
5. **Document reports**: Add notes about what each report shows for future reference

## Additional Features

### Viewing Options

The embedded report supports:
- **Fullscreen mode**: Click the fullscreen button in the iframe
- **Interactive filters**: Looker Studio's native filters work within the embed
- **Date range selection**: Users can adjust date ranges if enabled in the report
- **Export options**: Users can export data if the report allows it

### Performance

- Reports load independently from the rest of the page
- Loading indicators show while the report initializes
- Reports cache data according to Looker Studio's settings

## Support

If you encounter issues:
1. Check the browser console for errors
2. Verify the Looker Studio report is accessible
3. Ensure your Supabase database includes the `looker_studio_url` column
4. Contact your system administrator if problems persist
