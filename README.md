# Explanation Letter - GitHub Pages + Google Sheets

## Files
- `index.html` - the fillable form staff open.
- `admin.html` - password-protected page for roster, submissions, review, signing, and PDF export.
- `config.js` - contains the Google Apps Script Web App URL.
- `apps-script/Code.gs` - backend that stores the roster and submissions in a Google Sheet.
- `xlsx.full.min.js` - Excel reader used by the admin page.
- `html2canvas.min.js`, `jspdf.umd.min.js` - PDF export libraries.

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
2. Replace the Apps Script URL with your `/exec` URL.
3. Commit and push.

### 3. GitHub Pages
1. The repository is `jpt028/explanation-letter`.
2. Go to **Settings > Pages**.
3. Source: **Deploy from a branch**, branch `main`, folder `/root`.
4. Save. The site URL is shown there.

Live links:
- Staff form: https://jpt028.github.io/explanation-letter/
- Admin page: https://jpt028.github.io/explanation-letter/admin.html

## New workflow

### 1. Upload the staff roster
1. Open the admin page.
2. Enter the admin password and click **Load roster**.
3. Choose an Excel file (`.xlsx` or `.xls`) with columns:
   - `Staff No.`
   - `Name`
   - `Shift`

   The first row may be a header. Extra columns are ignored.

4. Click **Upload roster**.

The admin page will show each staff member with a **personal link** like:
`https://jpt028.github.io/explanation-letter/index.html?sid=...`

Use **Copy** or **Open** to get that staff member's link.

### 2. Prepare and send the form
- Open a staff member's personal link. Their **Name** and **Shift** are filled automatically.
- You can also open the normal form and type a **Staff No.**; the **Name** and **Shift** will be looked up from the uploaded roster.
- **Subject** stays blank on open.
- Send the personal link to that staff member.

### 3. Staff complete the form
- Staff fill in the subject, Data Integrity Error Description, and Explanation.
- Staff draw their signature with touch or mouse.
- Staff tap **Submit**. The completed form and signatures are sent to the administrator's Google Sheet.

### 4. Review, sign, and save the PDF
1. On the admin page, click **Load submissions**.
2. Click **Review / Sign** on a submission.
3. Type supervisor comments.
4. Draw the Supervisor's Signature and/or Manager's Signature by touch.
5. Click either:
   - **Save Review** - saves comments and signatures to the Sheet.
   - **Save Review as PDF** - saves, then downloads the finished letter.

PDF files are named:
`Name_StaffNo._explanation letter.pdf`

Example:
`Juan Carlos_12345_explanation letter.pdf`

The saved HTML file from the staff form uses the same naming pattern:
`Name_StaffNo._explanation letter.html`

### Mobile admin use
`admin.html` works on a phone:
- Large touch-friendly buttons
- Submissions table scrolls sideways
- Comments field expands as you type
- Supervisor and Manager signature pads accept finger input
- **Back to list** returns to the submissions table

## A4 printing
- The Data Integrity Error Description, Explanation, and Supervisor's Comments fields grow while typing.
- Before printing or PDF export, the form switches to fixed A4-sized boxes and automatically reduces the text size so the whole letter fits on one A4 page.

## Notes
- The admin password is stored in the Apps Script file, not in the public site.
- Anyone with a form link can submit, but only you can view submissions through the admin page.
- If you redeploy the Apps Script and get a new `/exec` URL, update `config.js` and push again.
- Editing an Apps Script deployment does not update old URLs. Always create a new deployment and use the new URL.
