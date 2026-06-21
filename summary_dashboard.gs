// ============================================================
// 月次売上サマリー自動集計スクリプト
// ============================================================

/**
 * メイン処理：売上データを月ごとに集計し、サマリーシートへ書き込む。
 * 棒グラフも同時に更新する。
 */
function updateSummaryDashboard() {
  initLogSheets();

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var dataSheet = ss.getSheetByName('売上データ');
  var summarySheet = ss.getSheetByName('月次サマリー');

  // シートが存在しない場合は処理を中断
  if (!dataSheet) {
    throw new Error('「売上データ」シートが見つかりません。');
  }
  if (!summarySheet) {
    summarySheet = ss.insertSheet('月次サマリー');
  }

  // ── 売上データの読み込み ──────────────────────────────────
  var lastRow = dataSheet.getLastRow();
  if (lastRow < 2) {
    // ヘッダー行のみ、またはデータなし
    summarySheet.clearContents();
    summarySheet.getRange(1, 1, 1, 3).setValues([['月', '合計売上', '件数']]);
    return;
  }

  // 2行目以降（ヘッダーを除く）を一括取得
  var rawData = dataSheet.getRange(2, 1, lastRow - 1, 4).getValues();

  // ── 月ごとに集計 ──────────────────────────────────────────
  // キー：'YYYY-MM'（ソート用）、値：{ label, total, count }
  var monthMap = {};

  rawData.forEach(function(row) {
    var dateVal = row[0]; // A列：日付
    var amount  = row[3]; // D列：金額

    // 日付が空または金額が数値でない行はスキップ
    if (!dateVal || typeof amount !== 'number') return;

    var date = new Date(dateVal);
    if (isNaN(date.getTime())) return;

    var year  = date.getFullYear();
    var month = date.getMonth() + 1; // 0始まりを補正
    var key   = year + '-' + String(month).padStart(2, '0');
    var label = year + '年' + month + '月';

    if (!monthMap[key]) {
      monthMap[key] = { label: label, total: 0, count: 0 };
    }
    monthMap[key].total += amount;
    monthMap[key].count += 1;
  });

  // キーで昇順ソート
  var sortedKeys = Object.keys(monthMap).sort();

  // ── 月次サマリーシートへ書き込み ────────────────────────
  summarySheet.clearContents();

  // 既存のグラフをいったん全削除（後で再生成）
  summarySheet.getCharts().forEach(function(chart) {
    summarySheet.removeChart(chart);
  });

  // ヘッダー行
  summarySheet.getRange(1, 1, 1, 3).setValues([['月', '合計売上', '件数']]);

  // データ行
  if (sortedKeys.length === 0) return;

  var summaryData = sortedKeys.map(function(key) {
    var m = monthMap[key];
    return [m.label, m.total, m.count];
  });
  summarySheet.getRange(2, 1, summaryData.length, 3).setValues(summaryData);

  // 合計売上列を通貨フォーマット
  summarySheet.getRange(2, 2, summaryData.length, 1)
    .setNumberFormat('¥#,##0');

  // ── 棒グラフの作成 ───────────────────────────────────────
  var dataRange = summarySheet.getRange(1, 1, summaryData.length + 1, 2); // 月・合計売上

  var chart = summarySheet.newChart()
    .setChartType(Charts.ChartType.COLUMN)
    .addRange(dataRange)
    .setPosition(2, 5, 0, 0)      // グラフ配置（行2・列E から開始）
    .setOption('title', '月次売上推移')
    .setOption('hAxis.title', '月')
    .setOption('vAxis.title', '売上（円）')
    .setOption('legend.position', 'none')
    .setOption('width', 600)
    .setOption('height', 400)
    .build();

  summarySheet.insertChart(chart);

  SpreadsheetApp.flush();
  Logger.log('月次サマリーを更新しました。対象月数：' + sortedKeys.length);
}

// ============================================================
// ログシート初期化
// ============================================================

/**
 * 「メールログ」「エラーログ」シートが存在しない場合に自動作成し、
 * 1行目に見出し行を設定する。
 */
function initLogSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var mailLogConfig = {
    name: 'メールログ',
    headers: ['日時', '宛先', '件名', 'ステータス', '備考']
  };
  var errorLogConfig = {
    name: 'エラーログ',
    headers: ['日時', '関数名', 'エラーメッセージ', 'スタックトレース']
  };

  [mailLogConfig, errorLogConfig].forEach(function(config) {
    var sheet = ss.getSheetByName(config.name);
    if (!sheet) {
      sheet = ss.insertSheet(config.name);
      sheet.getRange(1, 1, 1, config.headers.length).setValues([config.headers]);
      Logger.log('シートを作成しました：' + config.name);
    }
  });
}

// ============================================================
// トリガー設定
// ============================================================

/**
 * 毎朝9時に updateSummaryDashboard を自動実行するトリガーを登録する。
 * GASエディタでこの関数を一度だけ手動実行してください。
 * 重複登録を防ぐため、既存の同名トリガーは削除してから再登録します。
 */
function setDailyTrigger() {
  var functionName = 'updateSummaryDashboard';

  // 同名の既存トリガーを削除
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === functionName) {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  // 毎朝9時のトリガーを新規登録
  ScriptApp.newTrigger(functionName)
    .timeBased()
    .everyDays(1)
    .atHour(9)
    .create();

  Logger.log('トリガーを登録しました：毎朝9時に ' + functionName + ' を実行します。');
}
