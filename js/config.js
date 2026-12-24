/* =========================================================
   生輔組公布欄：設定檔
   要新增工具或課程，只要改這個檔案。
   ========================================================= */

window.BOARD_CONFIG = {
  title: '生輔組公布欄',

  // 學期設定：用來顯示「第幾週」。和南寧咖啡館手帳相同（115-1）。
  semester: { start: '2026-08-31', end: '2027-01-20' },

  // 工具分類：出現在上方下拉選單。color 是圖示底色。
  groups: [
    { id: 'admin', label: '行政工具', color: '#a9c8ff', ink: '#13254a' },
    { id: 'teach', label: '教學工具', color: '#ffc08a', ink: '#4a2300' },
    { id: 'life',  label: '生活小工具', color: '#ffe27a', ink: '#4a3b00' }
  ],

  // 工具清單
  //   group：放在哪個選單
  //   dock：true 會出現在底部懸浮工具列
  //   icon：doc / check / folder / box / coin / cup / book / calc / seats / link
  //   url 留空字串 = 還沒有網址；soon: true = 網址先寫好、但還沒上線
  //     這兩種都會顯示「還沒上線」，點下去只跳出提示。上線後填好網址、拿掉 soon: true 就能用
  //   embed: false = 一律用新分頁開啟（預設在頁內工作區開啟）
  tools: [
    { group: 'admin', name: '霸凌事件表件產生器', desc: '會議紀錄、通知函、期限計算', url: 'https://ardrum2014.github.io/nobully/', icon: 'doc', dock: true, short: '霸凌表件' },
    { group: 'admin', name: '公假單系統', desc: '學生公假申請與列印', url: 'https://nnjhstu.github.io/officialleave/', icon: 'check', dock: true, short: '公假單' },
    { group: 'admin', name: '檔案命名小幫手', desc: '統一公文與檔案名稱', url: 'https://ardrum2014.github.io/filenest/', icon: 'folder', dock: true, short: '檔案命名' },
    { group: 'admin', name: '設備管理系統', desc: '設備清單、借還紀錄、存放地點', url: 'https://ardrum2014.github.io/equipmentmanager/', icon: 'box', dock: true, short: '設備管理' },
    // 經費請購控管：原本是 Claude 頁面，要建立 ardrum2014/ledger 並上傳 網站原始碼/行政工具/經費請購控管 後才會生效；上線後把這行的 soon: true 拿掉
    { group: 'admin', name: '經費請購控管', desc: '計畫預算、請購案件、執行進度', url: 'https://ardrum2014.github.io/ledger/', soon: true, icon: 'coin', dock: true, short: '經費請購' },
    { group: 'teach', name: '南寧咖啡館手帳', desc: '課表、點名、計分、計時', url: 'https://ardrum2014.github.io/TAV7/', icon: 'cup', dock: true, short: '咖啡館手帳' },
    { group: 'life',  name: '老師香蕉計算機', desc: '算算這個月的香蕉', url: 'https://ardrum2014.github.io/salary/', icon: 'calc', dock: true, short: '香蕉計算機' },
    { group: 'life',  name: '活動座位安排', desc: '典禮、講座、考場座位', url: '', icon: 'seats', dock: true, short: '座位安排' }
  ],

  // 自動提醒：直接讀工具存在瀏覽器裡的資料，貼到指定的排（只讀，不會修改工具的資料）
  //   需要公布欄和工具放在同一個網域（ardrum2014.github.io）
  autoSources: [
    { from: 'bully', lane: 'admin', tag: '霸凌表件', name: '霸凌事件表件產生器', tool: 'https://ardrum2014.github.io/nobully/' },
    { from: 'ta', lane: 'remind', tag: '咖啡館', name: '南寧咖啡館手帳', tool: 'https://ardrum2014.github.io/TAV7/' }
  ],

  // 我的課程：整理好後照格式加進來，會出現在「我的課程」選單。
  //   { name: '高一公民 第 1 課', desc: '影片＋講義', url: 'https://...' },
  courses: []
};
