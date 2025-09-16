import rooms from './data/room';
import { flyToRig, makeGuideCube, clearGuide } from './test';
import { camera, controls } from './test';

const appEl     = document.getElementById('app');
const leftBtn   = document.getElementById('btn-left');
const bottomBtn   = document.getElementById('btn-bottom');

let leftOpen = false;
let bottomOpen = false;

// ---- パネル開閉（CSSクラスの付け外しで Grid を再計算） ----
leftBtn.addEventListener('click', () => {
    leftOpen = !leftOpen;
    appEl.classList.toggle('hide-left', !leftOpen);
    bottomOpen = !bottomOpen;
    appEl.classList.toggle('hide-bottom', !bottomOpen);
    // 視覚フィードバック（記号を切替）
    leftBtn.textContent = leftOpen ? '施設を見る' : '詳細を見る';
});
// bottomBtn.addEventListener('click', () => {
//     bottomOpen = !bottomOpen;
//     appEl.classList.toggle('hide-bottom', !bottomOpen);
//     // 視覚フィードバック（記号を切替）
//     bottomBtn.textContent = bottomOpen ? '部屋を選択する' : '施設を見る';
// });

const listEl   = document.getElementById('room-list');
const detailEl = document.getElementById('room-detail');
const catBar   = document.getElementById('category-bar');

// ルームのカテゴリを判定（roomsに category があればそれを使う）
function getCategory(r){
    if (Array.isArray(r.category)) {
        if (r.category.includes('ホール'))   return 'ホール';
        if (r.category.includes('スタジオ')) return 'スタジオ';
        if (r.category.includes('アトリエ')) return 'アトリエ';
        if (r.category.includes('ショップ')) return 'ショップ';
        if (r.category.includes('広場')) return '広場';
        if (r.category.includes('展示室')) return '展示室';
    }
    return 'その他';
}

function buildCard(r){
    const card = document.createElement('div');
    card.className = 'room-card';
    card.innerHTML = `
        <img src="${r.thumb}" alt="${r.name}">
        <div class="name">${r.name}</div>
    `;
    card.addEventListener('click', () => {
        // 左パネルに詳細情報を記述
        makeDetailInfo(r);
        // カメラ移動 → ガイド更新
        flyToRig(
            { position: r.camPos, lookAt: r.camAt },
            { ms: 1500, camera, controls },
        );
        clearGuide(); // ★ 先に既存のガイドを削除
        makeGuideCube(r.boxSize, r.boxPos, r.boxRotate);
    });
    return card;
}

export function makeDetailInfo(r) {
    if (r.area) {
        detailEl.innerHTML = `
            <h3>${r.name}</h3>
            <img src="${r.thumb}" alt="${r.name}">
            <p>${r.desc}</p>
            <p>面積: ${r.area}</p>
        `;
        return detailEl.innerHTML
    } if (r.viewer) {
        detailEl.innerHTML = `
            <h3>${r.name}</h3>
            <img src="${r.thumb}" alt="${r.name}">
            <p>${r.desc}</p>
            <hr style=margin:2rem 0rem>
            <a href=${r.viewer} target="_blank" class="detail-viewer">${r.name}パノラマビュー </a>
        `;
        return detailEl.innerHTML
    } else {
        detailEl.innerHTML = `
            <h3>${r.name}</h3>
            <img src="${r.thumb}" alt="${r.name}">
            <p>${r.desc}</p>
        `;
        return detailEl.innerHTML
    }
}

function renderRoomList(filterCat='ALL'){
    listEl.innerHTML = '';
    const filtered = rooms.filter(r => filterCat==='ALL' ? true : getCategory(r) === filterCat);
    for (const r of filtered) listEl.appendChild(buildCard(r));
}

// カテゴリボタンのイベント委譲
if (catBar){
    catBar.addEventListener('click', (e) => {
        const btn = e.target.closest('.cat-btn');
        if (!btn) return;
        const cat = btn.dataset.cat;
        catBar.querySelectorAll('.cat-btn').forEach(b => b.classList.toggle('active', b===btn));
        renderRoomList(cat);
    });
}

// 初期表示
renderRoomList('ALL');