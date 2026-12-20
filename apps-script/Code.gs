/**
 * Star Team business card -> Follow Up Boss
 * Receives the "Share Your Info With Me" form from each agent's card page
 * and sends the person into Follow Up Boss, assigned to that agent.
 *
 * Setup: Project Settings > Script properties > add FUB_API_KEY = your Follow Up Boss API key.
 * Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
 */

// Card folder name -> the agent's email in Follow Up Boss.
// Add one line per agent. Enforced here, so a form can only assign to agents on this list.
var AGENTS = {
  'ok-hogan':     'ok@starteamrealestate.com',
  'lugean-hogan': 'lugean@starteamrealestate.com'
};

var TAG = 'Digital-Business-Card';
var SOURCE = 'Digital Business Card';

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    var agentEmail = AGENTS[d.agent];
    if (!agentEmail) return out_({ok: false, error: 'Unknown agent'});
    var name = String(d.name || '').trim();
    var phone = String(d.phone || '').trim();
    var email = String(d.email || '').trim();
    if (!name || (!phone && !email)) return out_({ok: false, error: 'Name and a phone or email are required'});

    var parts = name.split(/\s+/);
    var person = {
      firstName: parts.shift(),
      lastName: parts.join(' '),
      tags: [TAG]
    };
    if (phone) person.phones = [{value: phone, type: 'mobile'}];
    if (email) person.emails = [{value: email}];
    var userId = userIdFor_(agentEmail);
    if (userId) person.assignedUserId = userId;

    var note = String(d.note || '').trim();
    var body = {
      source: SOURCE,
      system: 'Star Team Business Card',
      type: 'General Inquiry',
      message: 'Shared their info from ' + d.agent + "'s digital business card." + (note ? ' Note: ' + note : ''),
      person: person
    };
    var r = fub_('post', '/v1/events', body);
    var ok = r.code >= 200 && r.code < 300;
    if (!ok) console.error('FUB error ' + r.code + ': ' + r.text);
    return out_({ok: ok, status: r.code});
  } catch (err) {
    console.error(err);
    return out_({ok: false, error: String(err)});
  }
}

function doGet() { return out_({ok: true, service: 'Star Team business card'}); }

// Finds the agent's Follow Up Boss user ID by email (cached for 6 hours).
function userIdFor_(email) {
  var cache = CacheService.getScriptCache();
  var key = 'uid_' + email.toLowerCase();
  var hit = cache.get(key);
  if (hit) return Number(hit);
  var r = fub_('get', '/v1/users?limit=100');
  var users = (JSON.parse(r.text).users) || [];
  for (var i = 0; i < users.length; i++) {
    if (String(users[i].email || '').toLowerCase() === email.toLowerCase()) {
      cache.put(key, String(users[i].id), 21600);
      return users[i].id;
    }
  }
  console.error('No Follow Up Boss user with email ' + email);
  return null;
}

function fub_(method, path, payload) {
  var key = PropertiesService.getScriptProperties().getProperty('FUB_API_KEY');
  var opt = {
    method: method,
    headers: {Authorization: 'Basic ' + Utilities.base64Encode(key + ':')},
    contentType: 'application/json',
    muteHttpExceptions: true
  };
  if (payload) opt.payload = JSON.stringify(payload);
  var res = UrlFetchApp.fetch('https://api.followupboss.com' + path, opt);
  return {code: res.getResponseCode(), text: res.getContentText()};
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
