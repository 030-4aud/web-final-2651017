/* 페이지: 보드(index.html)   만든 사람: 2651017
   맡은 기능: 필수 1 실시간 목록, 2 요청을 바꾸는 검색, 3 정렬 2가지, 5 찜과 찜 모두 지우기
   수업 밖 문법: 없음(있으면 그 줄 위에 // 출처: 주석)
   생성형 AI 사용 기록: 없음 / 있으면 README.md의 생성형 AI 사용 내역에 */

let movies = [];

// board.js : 상영 중 목록 불러오기(기본형)
async function loadNowPlaying() {
  const board = document.getElementById("board");
  setState(board, "loading", "영화 목록을 불러오는 중입니다.");
  try {
    const data = await fetchJSON(tmdbUrl("movie/now_playing", { region: "KR" }));
    setState(board, "done", "");
    movies = (data.results || []).map(toMovie);
    refresh();
  } catch (err) {
    setState(board, "error", "목록을 불러오지 못했습니다(" + err.message + ")");
  }
}
loadNowPlaying();

async function loadSearch(keyword) {
  const board = document.getElementById("board");
  setState(board, "loading", "검색 결과를 불러오는 중입니다.");
  try {
    const data = await fetchJSON(tmdbUrl("search/movie", { query: keyword }));
    setState(board, "done", "");
    movies = (data.results || []).map(toMovie);
    refresh();
  } catch (err) {
    setState(board, "error", "검색 결과를 불러오지 못했습니다(" + err.message + ")");
  }
}

function sortBy(list, key, desc) {
  const sign = desc ? -1 : 1;
  return [...list].sort((a, b) => {
    if (typeof a[key] === "string") {
      return a[key].localeCompare(b[key], "ko") * sign;
    }
    return (a[key] - b[key]) * sign;
  });
}

function renderCards(list) {
  const board = document.getElementById("board");
  const liked = loadLiked().map(Number);
  board.innerHTML = "";
  for (const m of list) {
    const card = document.createElement("article");
    card.className = "card";

    if (m.rating >= 8) {
      card.classList.add("hot");
    }

    card.setAttribute("data-type", m.type);
    card.setAttribute("data-id", m.id);

    let posterimg;
    if (m.poster === null) {
      card.classList.add("no-poster");
      posterimg = `<div class="poster-fallback">${escapeHTML(m.title[0] || "?")}</div>`;
    } else {
      posterimg = `<img class="poster" src="${posterUrl(m.poster, "w342")}" alt="${escapeHTML(m.title)} 포스터">`;
    }

    const isLiked = liked.includes(Number(m.id));
    const heart = isLiked ? "♥" : "♡";
    const heartClass = isLiked ? "like-btn liked" : "like-btn";
    const heartLabel = isLiked ? "찜 취소" : "찜하기";

    let rating = "평점 없음";
    if (m.rating > 0) {
      rating = m.rating.toFixed(1);
    }

    card.innerHTML = `
      ${posterimg}
      <span class="badge">${rating}</span>
      <div class="info">
        <h2>${escapeHTML(m.title)}</h2>
        <p class="year">${m.year || "개봉일 미정"}</p>
        <button class="${heartClass}" type="button" aria-label="${heartLabel}" aria-pressed="${isLiked}">${heart}</button>
      </div>`;
    board.appendChild(card);
  }

  const likeCountEl = document.getElementById("like-count");
  if (likeCountEl) {
    likeCountEl.textContent = liked.length;
  }

  const countEl = document.getElementById("count");
  if (countEl) {
    countEl.textContent = list.length + "편";
  }

  if (list.length === 0) {
    setState(board, "empty", "조건에 맞는 영화가 없습니다.");
  }
}

function getView() {
  const select = document.getElementById("sort-select");
  const mode = select ? select.value : "rating";
  if (mode === "date") {
    return sortBy(movies, "date", true);
  }
  if (mode === "title") {
    return sortBy(movies, "title", false);
  }
  return sortBy(movies, "rating", true);
}

function refresh() {
  renderCards(getView());
}

// 리스너 영역
const sortSelect = document.getElementById("sort-select");
if (sortSelect) {
  sortSelect.addEventListener("change", refresh);
}

const boardEl = document.getElementById("board");
if (boardEl) {
  boardEl.addEventListener("click", (e) => {
    const card = e.target.closest(".card");
    if (!card) return;
    const id = Number(card.getAttribute("data-id"));
    if (e.target.closest(".like-btn")) {
      const liked = loadLiked().map(Number);
      const i = liked.indexOf(id);
      if (i === -1) {
        liked.push(id);
      } else {
        liked.splice(i, 1);
      }
      saveLiked(liked);
      refresh();
      return;
    }
    const sampleParam = getParam("sample") === "1" ? "&sample=1" : "";
    location.href = "detail.html?id=" + id + sampleParam;
  });
}

const clearBtn = document.getElementById("clear-likes-btn");
if (clearBtn) {
  clearBtn.addEventListener("click", () => {
    saveLiked([]);
    refresh();
  });
}

function refreshLikedState() {
  if (!boardEl || boardEl.dataset.state === "loading") return;
  refresh();
}

window.addEventListener("pageshow", refreshLikedState);
window.addEventListener("storage", (e) => {
  if (e.key === "final-liked" || e.key === null) {
    refreshLikedState();
  }
});

const searchInput = document.getElementById("search-input");
if (searchInput) {
  searchInput.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const keyword = e.target.value.trim();
    if (keyword === "") {
      loadNowPlaying();
    } else {
      loadSearch(keyword);
    }
  });
}

// TODO 필수 2: 검색창에서 Enter를 치면 tmdbUrl("search/movie", { query: 검색어 })로 다시 불러와 그리기
// TODO 필수 3: #2의 sortBy와 #3의 getView로 정렬 2가지 이상(검색 결과에도 적용)
// TODO 필수 5: #3의 찜(보드 클릭 리스너 하나)을 loadLiked, saveLiked와 영화 id로 옮기고 찜 모두 지우기 버튼

/* 과제 #3 코드를 재사용할 때, 바꿔야 하는 4 곳(STARTER.md 7절과 같음)
   1. 데이터: movies 대신 data.results.map(toMovie)로 만든 배열 => O
   2. 찜 키: "liked" 대신 loadLiked, saveLiked(키 final-liked, web-hw3의 찜과 섞이지 않게)
   3. 찜 기준: 제목 대신 id(data-title ⇒ data-id). 속성값은 문자열이라 Number()로 바꿔 m.id와 비교합니다.
   4. 상세: <dialog> 대신 detail.html?id=영화번호로 이동(카드 안의 링크나 location.href).
      openDetail의 그리기 코드는 detail.js로 가져와 movie/{id} 응답으로 채웁니다.
   #3 renderCards의 평점 배지를 그대로 쓰면 평점 0이 "0"으로 보이니 위 카드처럼 "평점 없음"으로 바꿉니다. */