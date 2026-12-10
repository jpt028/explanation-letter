# Explanation Letter - GitHub Pages + Google Sheets

## One admin login for both forms

Both applications share a small portal:

- Portal: https://jpt028.github.io/
- Explanation Letter admin: https://jpt028.github.io/explanation-letter/admin.html
- Return to Work admin: https://jpt028.github.io/return-to-work-form/admin.html

Enter the admin password once on the portal, then open either admin page without
typing it again. The portal stores the password in this browser tab's
`sessionStorage`, so the session ends when the tab is closed or when **Log out**
is clicked.

For this to work, set the **same** `ADMIN_PASSWORD` in both Apps Script projects
(the Explanation Letter backend and the Return to Work backend). The portal is a
convenience layer only; each admin page still authenticates with its own Google
Apps Script backend.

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
- Latest cache-busted staff form: https://jpt028.github.io/explanation-letter/?v=20261201a
- Latest cache-busted admin page: https://jpt028.github.io/explanation-letter/admin.html?v=20261201a

Use the cache-busted links when opening the site after a new update. The admin page also shows its version number near the top.

## New workflow

### 1. Upload the staff roster
1. Open the admin page.
2. Enter the admin password and click **Load roster**.
3. Choose an Excel file (`.xlsx` or `.xls`) with columns:
   - `Staff No.`
   - `Name`
   - `Shift`
   - Optional: `Data Integrity Error Description`

   The first row may be a header. Extra columns are ignored.

4. Click **Upload roster**.
5. If every form needs the same **Subject**, type it in **Subject for all staff forms** and click **Save subject**.
   - Leave it blank if you want each staff member to type their own subject.
   - The saved subject is added automatically to every personal link and to forms opened by Staff No. lookup.
   - If a staff member changes the subject, their change is kept.
6. Fill in **Dropdown choices for the staff form** (one name per line) and click **Save dropdown choices**.
   - **Counter Assignment** choices appear as a dropdown on every staff form. Staff must pick one before submitting.
   - **Area Supervisor** and **DO/DM** names also become dropdowns on the staff form.
   - Until at least one choice is saved, those fields stay as free-text boxes so staff are not blocked.
7. For each staff member, type their own error description in **Data Integrity Error Description**, then click **Save error**.
   - You can also type several descriptions and click **Save all error descriptions**.
   - **Fill from error reports** copies the details from the Error Report Form for each
     staff number. Each report becomes one line in this order:
     `Receipt Date, Location, Ref# 12345, UIN 987654, Error Description, Remarks`.
     The UIN is written as `UIN 987654` and the receipt reference as
     `Ref# 12345`; either is skipped when empty.
     Empty parts are skipped, and a staff member with several reports gets one
     line per report, oldest first.
   - The fill button only changes the boxes on screen. Empty boxes are also
     filled automatically when the roster loads; boxes that already have text
     are left alone. Review the text, then click **Save all error descriptions**
     to store it.
   - If some boxes already have text, you are asked whether to replace it or fill
     only the empty ones.
   - The description box expands as you type, so long text is fully visible.
   - Clicking **Save error** shows a large confirmation popup.
   - Each saved description appears automatically only in that staff member's personal form.
   - The personal link also carries the saved description, so staff see it when they open the link.
   - **Open** and **Copy** also attach the photos from that staff member's Error
     Report Form reports, matched by Staff No. The letter itself is unchanged;
     photos come after the signature, one photo per page. Each report photo gets its own
     page in the letter: page 1 stays the letter, and photos start on page 2
     (page 3, 4, ... when there are several). This works for Print and Save as PDF.
     Staff with no report yet get the usual one-page link.
   - Staff can still edit the description if needed.
   - Re-uploading the roster keeps saved descriptions and personal Link IDs for matching Staff No. values.

The admin page will show each staff member with a **personal link** like:
`https://jpt028.github.io/explanation-letter/index.html?sid=...`

Use **Copy** or **Open** to get that staff member's link.

### 2. Prepare and send the form
- Open a staff member's personal link. Their **Name**, **Shift**, and saved **Data Integrity Error Description** are filled automatically. The saved Subject is still stored for the admin letter, but the form itself no longer shows a Subject field.
- You can also open the normal form and type a **Staff No.**; the **Name**, **Shift**, and saved **Data Integrity Error Description** will be looked up from the uploaded roster.
- **Data Integrity Error Description** stays blank only if nothing was saved for that staff member.
- Send the personal link to that staff member.

### 3. Staff complete the form
- Staff check the prefilled Data Integrity Error Description and fill in the Explanation. The screen shows the same official STAFF EXPLANATION sheet that gets printed.
- The staff page does not ask for a signature; supervisor and manager signatures are added on the admin page after review.
- Staff tap **Submit** once. The button becomes disabled and a large **SUBMITTED** confirmation appears, so repeated taps do not create duplicate submissions.

### 4. Review, sign, and save the PDF
1. On the admin page, click **Load submissions**. The roster is loaded at the same time.
2. After you are logged in, use **Refresh all** to check for new submissions and roster changes without reloading the whole page. A full browser refresh returns you to the login screen because the password is intentionally not saved.
3. Click **Review / Sign** on a submission.
3. Type supervisor comments.
4. Draw the Supervisor's Signature and/or Manager's Signature by touch. The pads are active on phones and tablets.
5. If an old/wrong saved signature is shown, tap **Remove saved signature** for that field before saving.
6. Click either:
   - **Save Review** - saves comments and signatures to the Sheet and shows a large **REVIEW SAVED** confirmation.
   - **Save Review as PDF** - saves, shows the confirmation, then downloads the finished letter.
7. If a staff member submitted more than once, tap **Delete** on the duplicate row you do not want.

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
- Signature pads redraw each stroke once with a fixed 2.4 px line width, round caps, and round joins, so the line thickness stays even throughout the signature.
- Before PDF capture, each signature is redrawn into a canvas that exactly matches the A4 signature box, preserving its aspect ratio, so the line thickness stays even and is never stretched.

## Notes
- The admin password is stored in the Apps Script file, not in the public site.
- Anyone with a form link can submit, but only you can view submissions through the admin page.
- If you redeploy the Apps Script and get a new `/exec` URL, update `config.js` and push again.
- Editing an Apps Script deployment does not update old URLs. Always create a new deployment and use the new URL.
- Roster links, default subject, dropdown choices, per-staff error descriptions, deleting duplicate submissions, clearing saved signatures, "Back up & clear all", and "Restore from backup" all require the latest `apps-script/Code.gs` deployment.
