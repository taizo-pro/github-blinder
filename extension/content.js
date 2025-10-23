// 設定のキャッシュ
let config = {
  enabled: true,
  blockedRepos: [],
  blockedTeams: []
};

// 初期化
(async function init() {
  // 設定を読み込む
  await loadConfig();

  // 機能が有効な場合のみ実行
  if (config.enabled) {
    // 初回実行
    hideBlockedItems();

    // DOM変更を監視
    observeDOMChanges();
  }

  // 設定変更を監視
  chrome.storage.onChanged.addListener(handleStorageChange);

  // popup.jsからのメッセージを監視
  chrome.runtime.onMessage.addListener(handleMessage);
})();

// 設定を読み込む
async function loadConfig() {
  try {
    const data = await chrome.storage.sync.get({
      enabled: true,
      blockedRepos: [],
      blockedTeams: []
    });
    config = data;
  } catch (error) {
    console.error('[GitHub Blinder] 設定の読み込みに失敗:', error);
  }
}

// ストレージ変更のハンドラ
function handleStorageChange(changes, namespace) {
  if (namespace !== 'sync') return;

  let needsUpdate = false;

  if (changes.enabled) {
    config.enabled = changes.enabled.newValue;
    needsUpdate = true;
  }

  if (changes.blockedRepos) {
    config.blockedRepos = changes.blockedRepos.newValue;
    needsUpdate = true;
  }

  if (changes.blockedTeams) {
    config.blockedTeams = changes.blockedTeams.newValue;
    needsUpdate = true;
  }

  if (needsUpdate) {
    if (config.enabled) {
      hideBlockedItems();
    } else {
      showAllItems();
    }
  }
}

// メッセージハンドラ
function handleMessage(message, sender, sendResponse) {
  if (message.action === 'configUpdated') {
    loadConfig().then(() => {
      if (config.enabled) {
        hideBlockedItems();
      } else {
        showAllItems();
      }
    });
  }
}

// ブロックされたアイテムを非表示にする
function hideBlockedItems() {
  hideBlockedRepos();
  hideBlockedTeams();
}

// リポジトリを非表示にする
function hideBlockedRepos() {
  if (!config.blockedRepos || config.blockedRepos.length === 0) return;

  config.blockedRepos.forEach(repo => {
    // repo形式: "organization/repository"
    const [org, repoName] = repo.split('/');
    if (!org || !repoName) return;

    // すべてのリンクをチェックして、完全一致するものだけを非表示
    document.querySelectorAll('a[href^="/"]').forEach(link => {
      const href = link.getAttribute('href');
      if (!href) return;

      // 完全一致をチェック（正確なリポジトリのみマッチ）
      const isExactMatch =
        href === `/${repo}` ||                    // /org/repo
        href.startsWith(`/${repo}/`) ||          // /org/repo/xxx
        href.startsWith(`/${repo}?`) ||          // /org/repo?xxx
        href.startsWith(`/${repo}#`);            // /org/repo#xxx

      if (isExactMatch) {
        // リンク自体またはその親のli要素を非表示
        const listItem = link.closest('li');
        if (listItem) {
          hideElement(listItem, 'repo', repo);
        } else {
          // li要素がない場合はリンク自体を非表示
          hideElement(link, 'repo', repo);
        }
      }
    });
  });
}

// チームを非表示にする
function hideBlockedTeams() {
  if (!config.blockedTeams || config.blockedTeams.length === 0) return;

  config.blockedTeams.forEach(team => {
    // team形式: "organization/team"
    const [org, teamName] = team.split('/');
    if (!org || !teamName) return;

    // すべてのリンクをチェックして、完全一致するものだけを非表示
    document.querySelectorAll('a[href^="/"]').forEach(link => {
      const href = link.getAttribute('href');
      if (!href) return;

      // 完全一致をチェック（正確なチームのみマッチ）
      const isExactMatch =
        href === `/orgs/${org}/teams/${teamName}` ||          // /orgs/org/teams/team
        href.startsWith(`/orgs/${org}/teams/${teamName}/`) || // /orgs/org/teams/team/xxx
        href.startsWith(`/orgs/${org}/teams/${teamName}?`) || // /orgs/org/teams/team?xxx
        href.startsWith(`/orgs/${org}/teams/${teamName}#`);   // /orgs/org/teams/team#xxx

      if (isExactMatch) {
        // リンク自体またはその親のli要素を非表示
        const listItem = link.closest('li');
        if (listItem) {
          hideElement(listItem, 'team', team);
        } else {
          // li要素がない場合はリンク自体を非表示
          hideElement(link, 'team', team);
        }
      }
    });
  });
}

// 要素を非表示にする
function hideElement(element, type, name) {
  if (!element) return;

  // 既に非表示マークがついている場合はスキップ
  if (element.dataset.githubBlinderHidden === 'true') return;

  // マーキング
  element.dataset.githubBlinderHidden = 'true';
  element.dataset.githubBlinderType = type;
  element.dataset.githubBlinderName = name;

  // 非表示にする
  element.style.setProperty('display', 'none', 'important');
}

// すべてのアイテムを表示する
function showAllItems() {
  document.querySelectorAll('[data-github-blinder-hidden="true"]').forEach(element => {
    element.style.removeProperty('display');
    delete element.dataset.githubBlinderHidden;
    delete element.dataset.githubBlinderType;
    delete element.dataset.githubBlinderName;
  });
}

// DOM変更を監視
function observeDOMChanges() {
  // MutationObserverで動的に追加される要素に対応
  const observer = new MutationObserver(
    debounce(() => {
      if (config.enabled) {
        hideBlockedItems();
      }
    }, 100) // 100msのデバウンス
  );

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

// デバウンス関数
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// デバッグ用
console.log('[GitHub Blinder] Content script loaded');
