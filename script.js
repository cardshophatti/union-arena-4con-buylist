
const API_URL =
  "https://script.google.com/macros/s/AKfycbw5BIN2A6F74YYOiY50dzKufqF8jiOa051Bpb7woJ9yT7FIHlc2ncwNX2l98W-_l3DD/exec";

const CACHE_KEY = "unionArena4conCache";
const CACHE_TIME_KEY = "unionArena4conCacheTime";

const CACHE_DURATION = 5 * 60 * 1000;
const FETCH_TIMEOUT = 15000;
let lastFetchTime = 0;

let isFetchingCards = false;

let allCards = [];

let currentTitle = "ALL";
let currentView = "card";
let currentPage = 1;
let currentSort = "title";

const CARDS_PER_PAGE = 100;

const params = new URLSearchParams(window.location.search);
const filterCode = params.get("filter");

const tableViewButton =
  document.getElementById("table-view-button");

const cardViewButton =
  document.getElementById("card-view-button");

const tableWrapper =
  document.querySelector(".table-wrapper");

const cardView =
  document.getElementById("card-view");

const searchInput =
  document.getElementById("search-input");

const titleSelect =
  document.getElementById("title-select");

const sortSelect =
  document.getElementById("sort-select");

const loading =
  document.getElementById("loading");

const modal =
  document.getElementById("image-modal");

const modalImage =
  document.getElementById("modal-image");


// ========================================
// データ整形
// ========================================

function normalizeCards(data) {

  return data
    .filter(card =>
      card["タイトル"] &&
      card["商品名"] &&
      String(card["買取価格"] ?? "").trim() !== "" &&
      Number.isFinite(getPrice(card))
    )
    .map(card => ({
      "タイトル": String(card["タイトル"]).trim(),
      "商品名": String(card["商品名"]).trim(),
      "買取価格": getPrice(card),
      "画像URL": String(card["画像URL"] || "").trim()
    }));

}

function getPrice(card) {

  return Number(
    String(card["買取価格"] ?? "")
      .replace(/[,¥￥円\s]/g, "")
  );

}

function escapeHtml(value) {

  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

}


// ========================================
// URLフィルタ
// ========================================

function applyInitialFilter() {

  if (!filterCode) return;

  const matchedTitle = allCards.find(card =>
    card["タイトル"]
      .toLowerCase()
      .includes(filterCode.toLowerCase())
  );

  if (matchedTitle) {

    currentTitle = matchedTitle["タイトル"];

  }

}


// ========================================
// カード表示
// ========================================

function renderCards(cards) {

  const totalPages = Math.max(
    1,
    Math.ceil(cards.length / CARDS_PER_PAGE)
  );

  currentPage = Math.min(currentPage, totalPages);

  const start =
    (currentPage - 1) * CARDS_PER_PAGE;

  const end =
    start + CARDS_PER_PAGE;

  const pagedCards =
    cards.slice(start, end);

  if (currentView === "table") {

    renderTable(pagedCards);

  } else {

    renderCardView(pagedCards);

  }

  renderPagination(cards);

}


// ========================================
// リスト表示
// ========================================

function renderTable(cards) {

  tableWrapper.classList.remove("hidden");

  cardView.classList.add("hidden");

  const cardList =
    document.getElementById("card-list");

  cardList.innerHTML = "";

  if (cards.length === 0) {

    cardList.innerHTML =
      '<tr><td colspan="3">該当する商品がありません。</td></tr>';

    return;

  }

  cards.forEach(card => {

    const row =
      document.createElement("tr");

    const imageUrl =
      escapeHtml(card["画像URL"]);

    const productName =
      escapeHtml(card["商品名"]);

    const nameHtml = imageUrl
      ? `<span class="image-popup-trigger"
          data-image="${imageUrl}">
          ${productName}
        </span>`
      : productName;

    row.innerHTML = `

      <td>${escapeHtml(card["タイトル"])}</td>

      <td class="card-name">
        ${nameHtml}
      </td>

      <td class="price">
        ¥${getPrice(card).toLocaleString()}
      </td>

    `;

    cardList.appendChild(row);

  });

}


// ========================================
// 画像表示
// ========================================

function renderCardView(cards) {

  tableWrapper.classList.add("hidden");

  cardView.classList.remove("hidden");

  cardView.innerHTML = "";

  if (cards.length === 0) {

    cardView.innerHTML =
      '<p>該当する商品がありません。</p>';

    return;

  }

  cards.forEach(card => {

    const item =
      document.createElement("div");

    item.className = "card-item";

    const imageUrl =
      escapeHtml(card["画像URL"]);

    const productName =
      escapeHtml(card["商品名"]);

    const imageHtml = imageUrl
      ? `<img
          src="${imageUrl}"
          class="card-item-image image-popup-trigger"
          data-image="${imageUrl}"
          alt="${productName}"
          loading="lazy"
        >`
      : "";

    item.innerHTML = `

      ${imageHtml}

      <div class="card-item-name">
        ${productName}
      </div>

      <div class="card-item-price">

        <span class="buy-label">買取</span>

        ¥${getPrice(card).toLocaleString()}

      </div>

    `;

    cardView.appendChild(item);

  });

}


// ========================================
// ページネーション
// ========================================

function renderPagination(cards) {

  const totalPages =
    Math.ceil(cards.length / CARDS_PER_PAGE);

  const pagination =
    document.getElementById("pagination");

  pagination.innerHTML = "";

  if (totalPages <= 1) return;

  for (let i = 1; i <= totalPages; i++) {

    const button =
      document.createElement("button");

    button.textContent = i;

    button.className = "page-button";

    if (i === currentPage) {

      button.classList.add("active");

    }

    button.addEventListener("click", () => {

      currentPage = i;

      filterCards();

    });

    pagination.appendChild(button);

  }

}


// ========================================
// タイトル選択
// ========================================

function renderTitleSelect(cards) {

  titleSelect.innerHTML = "";

  const titles = [
    "ALL",
    ...new Set(
      cards.map(card => card["タイトル"])
    )
  ];

  titles.forEach(title => {

    const option =
      document.createElement("option");

    option.value = title;

    option.textContent =
      title === "ALL"
        ? "すべてのタイトル"
        : title;

    titleSelect.appendChild(option);

  });

  if (!titles.includes(currentTitle)) {

    currentTitle = "ALL";

  }

  titleSelect.value = currentTitle;

}


// ========================================
// 検索・絞り込み
// ========================================

function filterCards() {

  const keyword =
    searchInput.value.trim().toLowerCase();

  const filteredCards =
    allCards.filter(card => {

      const matchKeyword =

        card["タイトル"]
          .toLowerCase()
          .includes(keyword) ||

        card["商品名"]
          .toLowerCase()
          .includes(keyword);

      const matchTitle =

        currentTitle === "ALL" ||

        card["タイトル"] === currentTitle;

      return matchKeyword && matchTitle;

    });

  const sortedCards =
    sortCards(filteredCards);

  renderCards(sortedCards);

}

searchInput.addEventListener("input", () => {

  currentPage = 1;

  filterCards();

});


// ========================================
// 画像拡大
// ========================================

document.addEventListener("click", event => {

  const trigger =
    event.target.closest(".image-popup-trigger");

  if (trigger && trigger.dataset.image) {

    modalImage.src = trigger.dataset.image;

    modal.classList.remove("hidden");

    return;

  }

  if (event.target === modal) {

    modal.classList.add("hidden");

  }

});

document.addEventListener("keydown", event => {

  if (event.key === "Escape") {

    modal.classList.add("hidden");

  }

});


// ========================================
// 最終更新時刻
// ========================================

function updateFetchTime(timestamp) {

  const date = new Date(timestamp);

  const formatted =

    `${date.getFullYear()}/` +

    `${String(date.getMonth() + 1).padStart(2, "0")}/` +

    `${String(date.getDate()).padStart(2, "0")} ` +

    `${String(date.getHours()).padStart(2, "0")}:` +

    `${String(date.getMinutes()).padStart(2, "0")}`;

  document.getElementById("update-time").textContent =
    `最終更新：${formatted}`;

}


// ========================================
// データ取得
// ========================================

// 不正なデータや空の応答で既存価格を上書きしない
function validateCards(data) {
  const fields = ["タイトル", "商品名", "買取価格", "画像URL"];
  if (!Array.isArray(data) || data.length === 0 ||
      !data.every(row => row && typeof row === "object" &&
        fields.every(key => Object.prototype.hasOwnProperty.call(row, key)))) {
    throw new Error("取得データの形式が不正、または空です");
  }
  const cards = normalizeCards(data);
  if (cards.length === 0 || cards.length !== data.length ||
      cards.some(card => getPrice(card) < 0)) {
    throw new Error("有効な買取データが不足しています");
  }
  return cards;
}

function showPriceWarning(message) {
  loading.textContent = message;
  loading.classList.remove("hidden");
}

async function fetchCards(forceRefresh = false, initialLoad = false) {
  if (isFetchingCards) return;
  isFetchingCards = true;
  refreshPriceButton.disabled = true;
  refreshPriceButton.textContent = "🔄 更新中...";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

  try {
    const response = await fetch(API_URL, {
      cache: "no-store",
      signal: controller.signal
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const cards = validateCards(await response.json());
    allCards = cards;
    if (initialLoad) applyInitialFilter();
    lastFetchTime = Date.now();
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(allCards));
      localStorage.setItem(CACHE_TIME_KEY, String(lastFetchTime));
    } catch (error) {
      console.warn("キャッシュ保存失敗:", error);
    }
    loading.classList.add("hidden");
    renderTitleSelect(allCards);
    filterCards();
    updateFetchTime(lastFetchTime);
    refreshPriceButton.textContent = "✅ 更新完了";
  } catch (error) {
    console.error("価格取得エラー:", error);
    if (allCards.length > 0) {
      showPriceWarning("⚠️ 最新価格の取得に失敗しました。保存済みの価格を表示しています。現在の買取価格は店舗にご確認ください。");
    } else {
      showPriceWarning("⚠️ 買取価格の取得に失敗しました。再度更新してください。");
    }
    refreshPriceButton.textContent = "⚠️ 更新失敗";
  } finally {
    clearTimeout(timer);
    isFetchingCards = false;
    refreshPriceButton.disabled = false;
    setTimeout(() => {
      if (!isFetchingCards) refreshPriceButton.textContent = "🔄 最新の買取価格に更新";
    }, 2000);
  }
}


// ========================================
// 注意事項の開閉
// ========================================

const noticeToggle =
  document.getElementById("notice-toggle");

const noticeMore =
  document.getElementById("notice-more");

let noticeOpen = false;

noticeToggle.addEventListener("click", () => {

  noticeOpen = !noticeOpen;

  noticeMore.classList.toggle(
    "hidden",
    !noticeOpen
  );

  noticeToggle.textContent =
    noticeOpen
      ? "▲ 閉じる"
      : "▼ 続きを見る";

});


// ========================================
// 表示切替
// ========================================

tableViewButton.addEventListener("click", () => {

  currentView = "table";

  tableViewButton.classList.add("active");

  cardViewButton.classList.remove("active");

  filterCards();

});

cardViewButton.addEventListener("click", () => {

  currentView = "card";

  cardViewButton.classList.add("active");

  tableViewButton.classList.remove("active");

  filterCards();

});

titleSelect.addEventListener("change", () => {

  currentTitle = titleSelect.value;

  currentPage = 1;

  filterCards();

});


// ========================================
// 並べ替え
// ========================================

function sortCards(cards) {

  const sorted = [...cards];

  switch (currentSort) {

    case "price-desc":

      sorted.sort((a, b) =>
        getPrice(b) - getPrice(a)
      );

      break;

    case "price-asc":

      sorted.sort((a, b) =>
        getPrice(a) - getPrice(b)
      );

      break;

    case "default":

      return cards;

  }

  return sorted;

}

sortSelect.addEventListener("change", () => {

  currentSort = sortSelect.value;

  currentPage = 1;

  filterCards();

});


// ========================================
// 最新価格に更新ボタン
// ========================================

const refreshPriceButton =
  document.createElement("button");

refreshPriceButton.id =
  "refresh-price-button";

refreshPriceButton.type = "button";

refreshPriceButton.textContent =
  "🔄 最新の買取価格に更新";

refreshPriceButton.style.cssText = `

  display: block;
  margin: 6px 0;
  padding: 6px 10px;
  background: #f5f5f5;
  color: #666666;
  border: 1px solid #cccccc;
  border-radius: 4px;
  font-size: 12px;
  font-weight: normal;
  cursor: pointer;
  width: fit-content;
  max-width: 100%;

`;

refreshPriceButton.addEventListener(
  "click",
  () => fetchCards(true)
);

document
  .getElementById("update-time")
  .insertAdjacentElement(
    "afterend",
    refreshPriceButton
  );


// ========================================
// 初期読み込み
// ========================================

function initialize() {
  try {
    const cachedData = localStorage.getItem(CACHE_KEY);
    const cachedTime = Number(localStorage.getItem(CACHE_TIME_KEY));
    if (cachedData && Number.isFinite(cachedTime) && cachedTime > 0 && cachedTime <= Date.now()) {
      allCards = validateCards(JSON.parse(cachedData));
      lastFetchTime = cachedTime;
      applyInitialFilter();
      renderTitleSelect(allCards);
      filterCards();
      updateFetchTime(lastFetchTime);
      if (Date.now() - cachedTime < CACHE_DURATION) {
        loading.classList.add("hidden");
        return;
      }
      showPriceWarning("最新価格を取得中です。現在は保存済みの価格を表示しています。");
    }
  } catch (error) {
    console.warn("キャッシュ読み込み失敗:", error);
  }
  fetchCards(false, true);
}

initialize();
