# Explanation Letter - GitHub Pages + Google Sheets

## Files
- `index.html` - the fillable form staff open.
- `admin.html` - password-protected page to view and export submissions.
- `config.js` - contains the Google Apps Script Web App URL.
- `apps-script/Code.gs` - backend that writes submissions to a Google Sheet.

## Setup (one time)

### 1. Google Sheet + Apps Script
1. Create a blank Google Sheet.
2. In the Sheet, open **Extensions > Apps Script**.
3. Replace the default code with `apps-script/Code.gs`.
4. Change `ADMIN_PASSWORD` to a password you will remember.
5. Click **Deploy > New deployment**.
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Authorize the script when prompted.
7. Copy the Web App URL (ends in `/exec`).

### 2. Configure the site
1. Open `config.js`.
2. Replace `PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE` with the `/exec` URL.
3. Commit and push.

### 3. GitHub Pages
1. Create a GitHub repository from this folder.
2. Go to **Settings > Pages**.
3. Source: **Deploy from a branch**, branch `main`, folder `/root`.
4. Save. Your site URL will be shown there.

## Use
- Staff open the site link, fill the form, draw signatures, and tap **Submit to Sheet**.
- **Save Filled Form** and **Save as PDF** still work locally on each device.
- You open `admin.html` on the site, enter the admin password, and load submissions.
- **Export CSV** downloads all submissions for Excel/Google Sheets.

## Notes
- The admin password is stored in the Apps Script file, not in the website.
- Anyone with the site link can submit, but only you can view submissions.
- If you change the admin password, redeploy the Apps Script as a new version.
