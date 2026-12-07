/* 페이지: 상세(detail.html)   만든 사람: 2651017
   맡은 기능: 필수 4 상세 정보(movie/{id}), 5 찜(final-liked), OST 페이지 이동
   수업 밖 문법: 없음(있으면 그 줄 위에 // 출처: 주석)
   생성형 AI 사용 기록: 없음 / 있으면 README.md의 생성형 AI 사용 내역에 */

let currentDetail = null;

const backLink = document.querySelector(".back a");
if (backLink && getParam("sample") === "1") {
  backLink.href = "index.html?sample=1";
}

// 상세 영화 정보 불러오기
async function loadDetail() {
  const detailEl = document.getElementById("detail");
  if (!detailEl) return;

  const id = getParam("id");
  if (!id) {
    setState(detailEl, "empty", "선택된 영화 번호가 없습니다.");
    return;
  }

  setState(detailEl, "loading", "영화 상세 정보를 불러오는 중입니다.");
  try {
    const data = await fetchJSON(tmdbUrl("movie/" + id));
    setState(detailEl, "done", "");
    currentDetail = data;
    renderDetail(data);
  } catch (err) {
    setState(detailEl, "error", "상세 정보를 불러오지 못했습니다(" + err.message + ")");
  }
}

// 상세 화면 그리기
function renderDetail(movie) {
  const detailEl = document.getElementById("detail");
  if (!detailEl) return;

  const movieId = Number(movie.id);
  const title = movie.title || "제목 없음";
  const originalTitle = movie.original_title || "";
  const year = movie.release_date ? movie.release_date.slice(0, 4) : "개봉일 미정";
  const rating = movie.vote_average > 0 ? Number(movie.vote_average).toFixed(1) : "평점 없음";
  const overview = movie.overview || "줄거리 정보가 없습니다.";

  let poster = `<div class="poster-fallback">${escapeHTML(title[0] || "?")}</div>`;
  if (movie.poster_path) {
    poster = `<img class="poster" src="${posterUrl(movie.poster_path, "w500")}" alt="${escapeHTML(title)} 포스터">`;
  }

  const likedIds = loadLiked().map(Number);
  const isLiked = likedIds.includes(movieId);
  const heart = isLiked ? "♥" : "♡";
  const heartLabel = isLiked ? "찜 취소" : "찜하기";
  const heartClass = isLiked ? "like-btn liked" : "like-btn";
  const sampleParam = isSampleMode("tmdb") ? "&sample=1" : "";
  const ostSearchTitle = originalTitle || title;
  const ostHref = `pages/2651017/index.html?movie=${encodeURIComponent(ostSearchTitle)}&id=${movieId}${sampleParam}`;

  detailEl.innerHTML = `
    <div class="detail-poster">${poster}</div>
    <div class="detail-info">
      <h1>${escapeHTML(title)}</h1>
      ${originalTitle && originalTitle !== title ? `<p class="original-title">${escapeHTML(originalTitle)}</p>` : ""}
      <p class="detail-meta">개봉 ${escapeHTML(year)} · 평점 ${escapeHTML(rating)}</p>
      <p class="detail-overview">${escapeHTML(overview)}</p>
      <div class="detail-actions">
        <button type="button" class="${heartClass}" data-id="${movieId}" aria-label="${heartLabel}" aria-pressed="${isLiked}">${heart}</button>
        <a class="ost-link" href="${escapeHTML(ostHref)}">OST 보기</a>
      </div>
    </div>`;
}

// 상세 페이지 찜 토글(final-liked, 숫자 id 기준)
const detailContainer = document.getElementById("detail");
if (detailContainer) {
  detailContainer.addEventListener("click", function (e) {
    const btn = e.target.closest(".like-btn");
    if (!btn || !currentDetail) return;

    const movieId = Number(btn.dataset.id);
    const liked = loadLiked().map(Number);
    const idx = liked.indexOf(movieId);

    if (idx >= 0) {
      liked.splice(idx, 1);
    } else {
      liked.push(movieId);
    }

    saveLiked(liked);
    renderDetail(currentDetail);
  });
}

loadDetail();
