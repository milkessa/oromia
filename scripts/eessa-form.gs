/**
 * Sets up instant publishing for "Eessa haa deemnu?" (oromiyaa.et/eessa).
 *
 * Run once, from the Google account that should own the events:
 *   1. Go to https://script.google.com → New project. Delete what's there and paste this whole file.
 *   2. Press Run (function: setup). Approve the access Google asks for (it creates a form and a sheet in your Drive).
 *   3. Open "Execution log": it prints two things to send to Claude, or to paste in oromiyaa.et/admin →
 *      Contribute settings: the "Events form link" and the address of the sheet.
 *   4. In the sheet: File → Share → Publish to web → choose the tab "Public" and "Comma-separated values (.csv)"
 *      → Publish. Copy that link into "Events sheet (published CSV link)".
 *
 * What it makes:
 *   - A Google Form, "Eessa haa deemnu? events", whose questions match the form on the page, in the same order.
 *   - Its answers sheet. The tab "Form responses 1" is PRIVATE: it holds the organiser's private phone or Telegram.
 *     Column U, "Hide", is for the team: type yes there and the event disappears from the site within about 5 minutes.
 *   - A tab "Public": the same rows without the private contact and without hidden rows. Only this tab is published.
 */
var QUESTIONS = [
  'Title', 'Kind', 'Date', 'Repeat', 'Start', 'End', 'Online', 'City', 'Venue', 'Map link', 'Free', 'Price',
  'About', 'Languages', 'Audience', 'Group chat link', 'Organiser', 'Public contact', 'Private contact (team only)'
];

function setup() {
  var form = FormApp.create('Eessa haa deemnu? events');
  form.setDescription('Events sent from oromiyaa.et/eessa. They appear on the site straight away. To take one down, type yes in the Hide column of the answers sheet.');
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);
  try { form.setRequireLogin(false); } catch (e) { /* only Workspace accounts have this setting */ }
  QUESTIONS.forEach(function (q) {
    var item = q === 'About' ? form.addParagraphTextItem() : form.addTextItem();
    item.setTitle(q);
  });

  var ss = SpreadsheetApp.create('Eessa haa deemnu? events (answers)');
  ss.setSpreadsheetLocale('en_US');
  ss.setSpreadsheetTimeZone('Africa/Addis_Ababa');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  SpreadsheetApp.flush();
  Utilities.sleep(3000);

  var resp = ss.getSheets().filter(function (s) { return s.getFormUrl(); })[0] || ss.getSheets()[0];
  var respName = resp.getName();
  resp.getRange('U1').setValue('Hide (type yes)').setFontWeight('bold').setBackground('#fde68a');
  // Keep what people typed as text, so dates and times are published exactly as sent (YYYY-MM-DD, HH:MM).
  resp.getRange('B2:T').setNumberFormat('@');

  var pub = ss.getSheetByName('Public') || ss.insertSheet('Public');
  var q = "'" + respName + "'";
  pub.getRange('A1:S1').setValues([['Sent'].concat(QUESTIONS.slice(0, 18))]);
  pub.getRange('A2').setFormula('=IFERROR(FILTER(ARRAYFORMULA(TO_TEXT(' + q + '!A2:S)), ' + q + '!B2:B<>"", LOWER(TRIM(' + q + '!U2:U))<>"yes"), "")');
  pub.setFrozenRows(1);
  ss.getSheets().forEach(function (s) { if (s.getName() === 'Sheet1' && s.getLastRow() === 0) ss.deleteSheet(s); });

  // A pre-filled link fills every question in order, which tells the site the order of the boxes.
  var r = form.createResponse();
  form.getItems().forEach(function (it) { r = r.withItemResponse(textOrParagraph(it).createResponse('x')); });
  var link = r.toPrefilledUrl();

  Logger.log('1. Events form link (send to Claude or paste in /admin):\n' + link);
  Logger.log('2. Answers sheet (keep private, share only with the team):\n' + ss.getUrl());
  Logger.log('3. Now open the sheet: File → Share → Publish to web → tab "Public" → Comma-separated values (.csv) → Publish, and send that link too.');
}

function textOrParagraph(it) {
  return it.getType() === FormApp.ItemType.PARAGRAPH_TEXT ? it.asParagraphTextItem() : it.asTextItem();
}
