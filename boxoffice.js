/* 페이지: 박스오피스(boxoffice.html)   만든 사람: 2651017
   맡은 기능: 필수 6 KOBIS 박스오피스 + TMDB 영화 포스터 매칭
   수업 밖 문법: 없음(있으면 그 줄 위에 // 출처: 주석)
   생성형 AI 사용 기록: 없음 / 있으면 README.md의 생성형 AI 사용 내역에 */

async function loadBoxOffice() {
  const list = document.getElementById("boxoffice");
  setState(list, "loading", "어제 박스오피스를 불러오는 중입니다.");
  try {
    const data = await fetchJSON(kobisUrl("boxoffice/searchDailyBoxOfficeList", { targetDt: yesterday() }));
    setState(list, "done", "");
    const movies = (data && data.boxOfficeResult && data.boxOfficeResult.dailyBoxOfficeList) || [];
    renderBoxOffice(movies);
    await matchBoxOfficePosters(movies);
  } catch (err) {
    setState(list, "error", "박스오피스를 불러오지 못했습니다(" + err.message + ")");
  }
}
loadBoxOffice();
function renderBoxOffice(movies) {
  const list = document.getElementById("boxoffice");
  let html = "";
  for (const m of movies) {
    html += `
      <li class="bo-item">
        <span class="bo-rank">${escapeHTML(m.rank)}</span>
        <div class="bo-poster"><div class="poster-fallback">${escapeHTML(m.movieNm[0])}</div></div>
        <div class="bo-info">
          <h2>${escapeHTML(m.movieNm)}</h2>
          <p>개봉 ${escapeHTML(m.openDt.trim() || "정보 없음")}</p>
          <p>누적 관객 ${formatNumber(m.audiAcc)}명(어제 ${formatNumber(m.audiCnt)}명)</p>
          <p class="bo-change">순위 변동 ${changeText(m)}</p>
        </div>
      </li>`;
  }
  list.innerHTML = html;
  if (movies.length === 0) {
    setState(list, "empty", "어제 박스오피스 자료가 없습니다.");
  }
}

// 필수 6: 영화명 + 개봉 연도 대조로 TMDB 포스터 매칭
async function matchBoxOfficePosters(movies) {
  if (isSampleMode("tmdb")) return;

  const list = document.getElementById("boxoffice");
  if (!list) return;
  const posterBoxes = list.querySelectorAll(".bo-poster");

  for (let i = 0; i < movies.length; i++) {
    const m = movies[i];
    const box = posterBoxes[i];
    if (!box) continue;

    try {
      const res = await fetchJSON(tmdbUrl("search/movie", { query: m.movieNm }));
      const candidates = Array.isArray(res.results) ? res.results : [];
      const targetYear = (m.openDt || "").trim().slice(0, 4);

      let picked = null;
      for (const item of candidates) {
        if (!item.poster_path) continue;
        const releaseYear = (item.release_date || "").slice(0, 4);
        if (!targetYear || releaseYear === targetYear) {
          picked = item;
          break;
        }
      }

      if (picked && picked.poster_path) {
        box.innerHTML = `<img class="poster" src="${posterUrl(picked.poster_path, "w342")}" alt="${escapeHTML(m.movieNm)} 포스터">`;
      }
    } catch (err) {
      // 개별 영화 매칭 실패 시 대체 표지 유지
    }
  }
}

function formatNumber(n) {
  return Number(n).toLocaleString("ko-KR");
}

function changeText(m) {
  if (m.rankOldAndNew === "NEW") {
    return "NEW";
  }
  const n = Number(m.rankInten);
  if (n > 0) {
    return "▲ " + n;
  }
  if (n < 0) {
    return "▼ " + (-n);
  }
  return "-";
}



/* TMDB 영화 포스터 매칭(필수 6, 여러분이 만듭니다): 영화마다 4단계
   1. 찾기: 영화명으로 TMDB를 검색합니다. fetchJSON(tmdbUrl("search/movie", { query: m.movieNm }))
   2. 고르기: 응답 data.results의 첫 결과에서 poster_path를 꺼냅니다.
   3. 확인: 개봉 연도가 같은지 봅니다(m.openDt.slice(0, 4)와 release_date.slice(0, 4)). 다르면 다음 결과를 보거나 포기합니다.
   4. 넣기: 찾으면 그 영화의 .bo-poster 안을 <img class="poster" src="posterUrl(poster_path, "w342")">로 바꾸고,
      못 찾으면(0건, poster_path가 null, 오류) 대체 표지를 그대로 둡니다.
   주의: 영화가 10편이라 TMDB 요청도 10번입니다. for...of 안에서 한 편씩 await해도 됩니다
   (Promise.all로 한꺼번에 하는 방법은 수업 밖 문법이라 쓰면 출처 주석).
   샘플 모드에서는 가상 영화라 포스터가 없어 모두 대체 표지로 남습니다(키를 넣으면 실제 포스터). */
