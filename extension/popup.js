// 設定のデフォルト値
const DEFAULT_CONFIG = {
  enabled: true,
  blockedRepos: [],
  blockedTeams: []
};

// DOM要素
const enableToggle = document.getElementById('enableToggle');
const repoList = document.getElementById('repoList');
const teamList = document.getElementById('teamList');
const repoInput = document.getElementById('repoInput');
const teamInput = document.getElementById('teamInput');
const addRepoBtn = document.getElementById('addRepoBtn');
const addTeamBtn = document.getElementById('addTeamBtn');
const messageDiv = document.getElementById('message');

// 初期化
document.addEventListener('DOMContentLoaded', async () => {
  await loadConfig();
  setupEventListeners();
});

// 設定を読み込んで表示
async function loadConfig() {
  try {
    const config = await chrome.storage.sync.get(DEFAULT_CONFIG);

    // トグルの状態を設定
    enableToggle.checked = config.enabled;

    // リポジトリリストを表示
    renderList(repoList, config.blockedRepos, 'repo');

    // チームリストを表示
    renderList(teamList, config.blockedTeams, 'team');
  } catch (error) {
    console.error('設定の読み込みに失敗:', error);
    showMessage('設定の読み込みに失敗しました', 'error');
  }
}

// リストをレンダリング
function renderList(container, items, type) {
  container.innerHTML = '';

  if (items.length === 0) {
    return;
  }

  items.forEach(item => {
    const itemDiv = document.createElement('div');
    itemDiv.className = 'item';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'item-name';
    nameSpan.textContent = item;

    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-btn';
    removeBtn.textContent = '×';
    removeBtn.title = '削除';
    removeBtn.addEventListener('click', () => removeItem(item, type));

    itemDiv.appendChild(nameSpan);
    itemDiv.appendChild(removeBtn);
    container.appendChild(itemDiv);
  });
}

// イベントリスナーの設定
function setupEventListeners() {
  // トグルの変更
  enableToggle.addEventListener('change', async () => {
    try {
      await chrome.storage.sync.set({ enabled: enableToggle.checked });
      showMessage(
        enableToggle.checked ? '機能を有効にしました' : '機能を無効にしました',
        'success'
      );
      // content scriptに変更を通知
      notifyContentScripts();
    } catch (error) {
      console.error('設定の保存に失敗:', error);
      showMessage('設定の保存に失敗しました', 'error');
    }
  });

  // リポジトリ追加
  addRepoBtn.addEventListener('click', () => addItem('repo'));
  repoInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addItem('repo');
  });

  // チーム追加
  addTeamBtn.addEventListener('click', () => addItem('team'));
  teamInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addItem('team');
  });
}

// アイテムを追加
async function addItem(type) {
  const input = type === 'repo' ? repoInput : teamInput;
  const value = input.value.trim();

  // バリデーション
  if (!value) {
    showMessage('名前を入力してください', 'error');
    return;
  }

  // フォーマットチェック (organization/name 形式)
  if (!value.includes('/')) {
    showMessage('organization/name 形式で入力してください', 'error');
    return;
  }

  try {
    const config = await chrome.storage.sync.get(DEFAULT_CONFIG);
    const key = type === 'repo' ? 'blockedRepos' : 'blockedTeams';
    const items = config[key] || [];

    // 重複チェック
    if (items.includes(value)) {
      showMessage('既に登録されています', 'error');
      return;
    }

    // 追加
    items.push(value);
    await chrome.storage.sync.set({ [key]: items });

    // 表示を更新
    const container = type === 'repo' ? repoList : teamList;
    renderList(container, items, type);

    // 入力欄をクリア
    input.value = '';

    showMessage('追加しました', 'success');

    // content scriptに変更を通知
    notifyContentScripts();
  } catch (error) {
    console.error('追加に失敗:', error);
    showMessage('追加に失敗しました', 'error');
  }
}

// アイテムを削除
async function removeItem(item, type) {
  try {
    const config = await chrome.storage.sync.get(DEFAULT_CONFIG);
    const key = type === 'repo' ? 'blockedRepos' : 'blockedTeams';
    const items = config[key] || [];

    // 削除
    const newItems = items.filter(i => i !== item);
    await chrome.storage.sync.set({ [key]: newItems });

    // 表示を更新
    const container = type === 'repo' ? repoList : teamList;
    renderList(container, newItems, type);

    showMessage('削除しました', 'success');

    // content scriptに変更を通知
    notifyContentScripts();
  } catch (error) {
    console.error('削除に失敗:', error);
    showMessage('削除に失敗しました', 'error');
  }
}

// メッセージを表示
function showMessage(text, type) {
  messageDiv.textContent = text;
  messageDiv.className = `message show ${type}`;

  setTimeout(() => {
    messageDiv.className = 'message';
  }, 3000);
}

// content scriptsに設定変更を通知
async function notifyContentScripts() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url && tab.url.includes('github.com')) {
      chrome.tabs.sendMessage(tab.id, { action: 'configUpdated' }).catch(() => {
        // content scriptがまだ読み込まれていない場合のエラーを無視
      });
    }
  } catch (error) {
    // タブへのメッセージ送信失敗は無視（ページリロードで反映される）
  }
}
