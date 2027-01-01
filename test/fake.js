/* 체험판: 구글 시트와 구글 계정을 흉내 내는 부분. 실제 프로그램에는 들어가지 않음 */
var FAKE = { user: 'teacher', owner: 'teacher', sheets: {}, props: {}, cache: {}, triggers: [], clock: 0, writes: 0 };
(function (G) {
  var conv = function (v) {
    if (typeof v !== 'string') return v;
    if (v[0] === "'") return v.slice(1);
    if (v[0] === '=') throw new Error('수식이 들어감: ' + v);
    if (/^-?\d+(\.\d+)?(e\d+)?$/i.test(v)) return Number(v);
    if (/^\d{4}-\d\d-\d\d( \d\d:\d\d)?$/.test(v)) return new Date(v.replace(' ', 'T') + (v.length < 11 ? 'T00:00' : '') + ':00+09:00');
    if (/^(true|false)$/i.test(v)) return v.toLowerCase() === 'true';
    return v;
  };
  function Sheet(n) { this.n = n; this.d = []; this.max = 1000; }
  Sheet.prototype = {
    clear: function () { this.d = []; return this; }, setFrozenRows: function () { }, getMaxRows: function () { return this.max; }, insertRowsAfter: function (a, k) { this.max += k; },
    getLastRow: function () { for (var i = this.d.length; i > 0; i--) if (this.d[i - 1] && this.d[i - 1].some(function (x) { return x !== '' && x !== undefined; })) return i; return 0; },
    deleteRow: function (r) { this.d.splice(r - 1, 1); this.max--; FAKE.writes++; },
    getRange: function (r, c, h, w) {
      var s = this; if (!(h >= 1) || r + h - 1 > s.max) throw new Error('범위 오류 ' + s.n + [r, c, h, w]);
      var o = {
        getValues: function () { var out = []; for (var i = 0; i < h; i++) { var row = s.d[r - 1 + i] || [], l = []; for (var j = 0; j < w; j++) l.push(row[c - 1 + j] === undefined ? '' : row[c - 1 + j]); out.push(l); } return out; },
        setValues: function (v) { if (v.length !== h || v[0].length !== w) throw new Error('크기 오류 ' + s.n); FAKE.writes++; for (var i = 0; i < h; i++) { var row = s.d[r - 1 + i] = s.d[r - 1 + i] || []; for (var j = 0; j < w; j++) { while (row.length < c + j) row.push(''); row[c - 1 + j] = conv(v[i][j]); } } return o; },
        clearContent: function () { for (var i = 0; i < h; i++) s.d[r - 1 + i] = []; return o; }, setFontWeight: function () { return o; }, setBackground: function () { return o; }
      }; return o;
    }
  };
  var ss = { getSheetByName: function (n) { return FAKE.sheets[n] || null; }, insertSheet: function (n) { return FAKE.sheets[n] = new Sheet(n); }, setSpreadsheetTimeZone: function () { } };
  G.SpreadsheetApp = { getActiveSpreadsheet: function () { return ss; }, flush: function () { } };
  G.Session = { getActiveUser: function () { return { getEmail: function () { return FAKE.user; } }; }, getEffectiveUser: function () { return { getEmail: function () { return FAKE.owner; } }; } };
  G.LockService = { getScriptLock: function () { return { tryLock: function () { return !FAKE.locked; }, waitLock: function () { }, releaseLock: function () { } }; } };
  G.CacheService = { getScriptCache: function () { return { get: function (k) { return k in FAKE.cache ? FAKE.cache[k] : null; }, getAll: function (a) { var o = {}; a.forEach(function (k) { if (k in FAKE.cache) o[k] = FAKE.cache[k]; }); return o; }, remove: function (k) { delete FAKE.cache[k]; }, put: function (k, v) { FAKE.cache[k] = String(v); } }; } };
  G.PropertiesService = { getScriptProperties: function () { return { getProperty: function (k) { return FAKE.props[k] || null; }, setProperty: function (k, v) { FAKE.props[k] = v; } }; } };
  var uuid = function () { var x = ''; for (var i = 0; i < 32; i++) x += Math.floor(Math.random() * 16).toString(16); return x.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5'); };
  G.Utilities = {
    getUuid: uuid,
    computeHmacSha256Signature: function (t, k) { var out = []; for (var n = 0; n < 32; n++) { var x = 2166136261 ^ n * 7919, s = k + n + t; for (var i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); out.push(((x >>> 9) & 255) - 128); } return out; },
    formatDate: function (d, tz, f) { var k = new Date(d.getTime() + 324e5), i = k.toISOString(); if (f === 'u') return String(k.getUTCDay() || 7); return f === 'yyyy-MM-dd' ? i.slice(0, 10) : i.slice(0, 10) + ' ' + i.slice(11, 16); }
  };
  G.ScriptApp = {
    WeekDay: { MONDAY: 1, TUESDAY: 2, WEDNESDAY: 3, THURSDAY: 4, FRIDAY: 5 }, getService: function () { return { getUrl: function () { return FAKE.url || ''; } }; }, getProjectTriggers: function () { return FAKE.triggers.slice(); }, deleteTrigger: function (t) { FAKE.triggers = FAKE.triggers.filter(function (x) { return x !== t; }); },
    newTrigger: function (fn) { var b = {}; ['timeBased', 'onWeekDay', 'atHour', 'inTimezone', 'everyDays'].forEach(function (m) { b[m] = function (v) { if (m === 'onWeekDay') b.day = v; return b; }; }); b.create = function () { var id = 'trg' + uuid(); FAKE.triggers.push({ fn: fn, day: b.day, getUniqueId: function () { return id; } }); }; return b; }
  };
  G.HtmlService = {};
})(typeof window === 'undefined' ? globalThis : window);
