(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  var SAMPLE = [
    'name,city,orders,note',
    'Ana,Lisbon,12,first order',
    'Ben,Berlin,7',
    'Cara,Milan,19,repeat customer,asked for a call',
    'Dan,Rome,4,',
    'Eve,Zarqa,3,new'
  ].join('\n');

  var state = { rows: null, output: null, fileName: 'data.csv' };

  function toCSV(rows) {
    return '\uFEFF' + rows.map(function (row) {
      return row.map(function (cell) {
        var s = String(cell == null ? '' : cell);
        return /[",\r\n]/.test(s) || /^[+=@]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(',');
    }).join('\r\n') + '\r\n';
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function load(text, name) {
    var rows = RAGGEDROWS.parseCsv(text);
    if (!rows.length) { alert('That file is empty.'); return; }
    state.rows = rows;
    if (name) state.fileName = name;
    $('workspace').classList.remove('hidden');
    $('result').classList.remove('hidden');
    render();
    $('workspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function render() {
    if (!state.rows) return;
    var out = RAGGEDROWS.fix(state.rows, { mode: $('mode').value });
    var info = out.info;
    if (out.reason) {
      $('summary').innerHTML = '<span class="warn">' + escapeHtml(out.reason) + '</span>';
      $('preview').innerHTML = '';
      $('detail').innerHTML = '';
      $('download').disabled = true;
      state.output = null;
      return;
    }

    var problems = info.short.length + info.long.length;
    var summary = '<span class="count">' + info.total + '</span> ' + (info.total === 1 ? 'row' : 'rows') +
      ' against a header of <span class="count">' + info.width + '</span> columns: <span class="count">' +
      info.ok + '</span> ' + (info.ok === 1 ? 'matches' : 'match') + '.';
    if (problems) {
      summary += ' <span class="warn"><span class="count">' + info.short.length + '</span> ' +
        (info.short.length === 1 ? 'holds' : 'hold') + ' too few values and ' +
        '<span class="count">' + info.long.length + '</span> ' +
        (info.long.length === 1 ? 'holds' : 'hold') + ' too many.</span>';
    } else {
      summary += ' Nothing is out of line.';
    }
    $('summary').innerHTML = summary;

    var detail = '';
    if (info.short.length) {
      detail += '<h3>Too few values</h3><ul class="list">' + info.short.slice(0, 20).map(function (item) {
        return '<li>Row ' + item.row + ': ' + item.cells + ' values, ' + item.missing +
          ' short <span class="muted">(' + escapeHtml(item.values.join(', ')) + ')</span></li>';
      }).join('') + '</ul>' + (info.short.length > 20 ? '<p class="note">and ' + (info.short.length - 20) + ' more.</p>' : '');
    }
    if (info.long.length) {
      detail += '<h3>Too many values</h3><ul class="list">' + info.long.slice(0, 20).map(function (item) {
        return '<li>Row ' + item.row + ': ' + item.cells + ' values, ' + item.extra + ' over. The extra: <span class="mono">' +
          escapeHtml(item.values.join(' | ')) + '</span></li>';
      }).join('') + '</ul>' + (info.long.length > 20 ? '<p class="note">and ' + (info.long.length - 20) + ' more.</p>' : '');
      detail += '<p class="note">An extra value usually means an unquoted separator inside a cell: a comma in a note, a name or an address. Trimming drops it, so check those rows before you trust the file.</p>';
    }
    $('detail').innerHTML = detail;

    var rows = out.rows;
    var html = '<tr>' + (rows[0] || []).map(function (name) { return '<th>' + escapeHtml(name) + '</th>'; }).join('') + '</tr>';
    var limit = Math.min(rows.length, 11);
    var bad = {};
    info.short.concat(info.long).forEach(function (item) { bad[item.row] = true; });
    for (var r = 1; r < limit; r++) {
      var mark = bad[r + 1] ? ' class="badrow"' : '';
      html += '<tr' + mark + '>' + rows[r].map(function (cell) { return '<td class="mono">' + escapeHtml(cell) + '</td>'; }).join('') + '</tr>';
    }
    $('preview').innerHTML = html;
    $('more').textContent = rows.length > limit ? 'Showing the first ' + (limit - 1) + ' rows. The download has all of them.' : '';
    state.output = toCSV(rows);
    $('download').disabled = false;
  }

  // Reads a file as text. UTF-8 first, and only when the bytes are not valid UTF-8 does it
  // fall back: Windows-1256 when the high bytes look Arabic, Windows-1252 otherwise.
  // Reads a file as text. The sniffing lives in core.js so it can be tested: UTF-8
  // first, then the UTF-16 byte order marks Excel writes, then the code-page guess.
  function readFileText(file, done) {
    var reader = new FileReader();
    reader.onload = function () {
      var result = RAGGEDROWS.decodeBytes(new Uint8Array(reader.result));
      done(result.text, result.encoding);
    };
    reader.readAsArrayBuffer(file);
  }

  function showEncoding(encoding) {
    var note = $('encoding-note');
    if (!note) return;
    if (encoding === 'utf-8') {
      note.textContent = '';
      note.classList.add('hidden');
      return;
    }
    note.textContent = 'Read as ' + encoding + '. If the text looks wrong, save the file as CSV UTF-8 and load it again.';
    note.classList.remove('hidden');
  }

  $('drop').addEventListener('click', function () { $('file').click(); });
  $('drop').addEventListener('dragover', function (e) { e.preventDefault(); $('drop').classList.add('hot'); });
  $('drop').addEventListener('dragleave', function () { $('drop').classList.remove('hot'); });
  $('drop').addEventListener('drop', function (e) {
    e.preventDefault();
    $('drop').classList.remove('hot');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      var file = e.dataTransfer.files[0];
      readFileText(file, function (text, encoding) { showEncoding(encoding); load(text, file.name); });
    }
  });
  $('file').addEventListener('change', function () {
    if (!this.files || !this.files[0]) return;
    var file = this.files[0];
    readFileText(file, function (text, encoding) { showEncoding(encoding); load(text, file.name); });
  });
  $('sample').addEventListener('click', function () { load(SAMPLE, 'sample-ragged.csv'); });
  $('paste-toggle').addEventListener('click', function () { $('paste-wrap').classList.toggle('hidden'); });
  $('paste-go').addEventListener('click', function () {
    if (!$('paste').value.trim()) return;
    load($('paste').value, 'pasted.csv');
  });
  $('mode').addEventListener('change', function () { if (state.rows) render(); });

  $('download').addEventListener('click', function () {
    if (!state.output) return;
    var blob = new Blob([state.output], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = state.fileName.replace(/\.(csv|txt)$/i, '') + '-aligned.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  });

  $('reset').addEventListener('click', function () {
    state.rows = null;
    state.output = null;
    $('workspace').classList.add('hidden');
    $('result').classList.add('hidden');
    $('paste').value = '';
    $('file').value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();
