/**
 * 视频播放器核心逻辑
 * 功能：播放/暂停、进度控制、音量调节、倍速切换、全屏、播放列表、快捷键
 */

// ==================== 数据 ====================
const playlistData = [
    {
        title: "人之初2",
        src: "https://jmyvideo-1428680281.cos.ap-guangzhou.myqcloud.com/%E4%BA%BA%E4%B9%8B%E5%88%9D-%E5%8E%8B%E7%BC%A9480p.mp4",
        thumb: "",
        duration: "--:--",
        meta: "本地视频"
    },
    {
        title: "Elephant Dream",
        src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
        thumb: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ElephantsDream.jpg",
        duration: "10:53",
        meta: "动画短片 · 2006"
    },
    {
        title: "For Bigger Blazes",
        src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        thumb: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerBlazes.jpg",
        duration: "00:15",
        meta: "演示视频 · Chrome"
    },
    {
        title: "For Bigger Escapes",
        src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
        thumb: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerEscapes.jpg",
        duration: "00:15",
        meta: "演示视频 · Chrome"
    },
    {
        title: "Sintel",
        src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
        thumb: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/Sintel.jpg",
        duration: "14:48",
        meta: "动画短片 · 2010"
    }
];

// ==================== DOM 元素 ====================
const video = document.getElementById('video');
const videoWrapper = document.getElementById('videoWrapper');
const playBtn = document.getElementById('playBtn');
const bigPlayBtn = document.getElementById('bigPlayBtn');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const progressArea = document.getElementById('progressArea');
const progressBar = progressArea.querySelector('.progress-bar');
const playBar = document.getElementById('playBar');
const bufferBar = document.getElementById('bufferBar');
const thumb = document.getElementById('thumb');
const timeTooltip = document.getElementById('timeTooltip');
const currentTimeEl = document.getElementById('currentTime');
const durationEl = document.getElementById('duration');
const muteBtn = document.getElementById('muteBtn');
const volumeIcon = document.getElementById('volumeIcon');
const volumeSlider = document.getElementById('volumeSlider');
const volumeFill = document.getElementById('volumeFill');
const speedBtn = document.getElementById('speedBtn');
const speedControl = document.getElementById('speedControl');
const speedMenu = document.getElementById('speedMenu');
const fullscreenBtn = document.getElementById('fullscreenBtn');
const fullscreenIcon = document.getElementById('fullscreenIcon');
const playlistToggle = document.getElementById('playlistToggle');
const playlist = document.getElementById('playlist');
const playlistItems = document.getElementById('playlistItems');
const playlistCount = document.getElementById('playlistCount');
const loadingSpinner = document.getElementById('loadingSpinner');
const toast = document.getElementById('toast');
const centerToastOverlay = document.getElementById('centerToastOverlay');
const startOverlay = document.getElementById('startOverlay');
const perspectiveTooltip = document.getElementById('perspectiveTooltip');
const perspectiveBtn = document.getElementById('perspectiveBtn');
const perspectiveLoadingOverlay = document.getElementById('perspectiveLoadingOverlay');
const perspectiveLoadingFill = document.getElementById('perspectiveLoadingFill');
const monologueOverlay1 = document.getElementById('monologueOverlay1');
const monologueOverlay2 = document.getElementById('monologueOverlay2');
const monologueOverlay3 = document.getElementById('monologueOverlay3');
const monologueOverlay4 = document.getElementById('monologueOverlay4');

// ==================== 状态 ====================
let currentIndex = 0;
let isDraggingProgress = false;
let isDraggingVolume = false;
let wasPlayingBeforeDrag = false;
let controlsTimeout = null;
let perspectiveLoadTimer = null;
let hasClickedPerspectiveCard = false;
let hasClickedPerspectiveCard2 = false;
let monologueTimer1 = null;
let monologueTimer2 = null;
let monologueTimer3 = null;
let monologueTimer4 = null;
let dragTargetPercent = 0;

// ==================== 工具函数 ====================
function formatTime(seconds) {
    if (isNaN(seconds) || seconds < 0) return '00:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    const mm = String(m).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.remove('show'), 1800);
}

function showCenterToast(msg) {
    const box = document.getElementById('centerToastBox');
    if (box) box.textContent = msg;
    if (centerToastOverlay) centerToastOverlay.classList.add('active');
    clearTimeout(centerToastOverlay._t);
    centerToastOverlay._t = setTimeout(() => {
        if (centerToastOverlay) centerToastOverlay.classList.remove('active');
    }, 1800);
}

function updatePlayIcon(isPlaying) {
    const path = isPlaying
        ? 'M6 19h4V5H6v14zm8-14v14h4V5h-4z'
        : 'M8 5v14l11-7z';
    playBtn.querySelector('path').setAttribute('d', path);
    bigPlayBtn.querySelector('path').setAttribute('d', isPlaying ? 'M6 19h4V5H6v14zm8-14v14h4V5h-4z' : 'M8 5v14l11-7z');
}

function updateVolumeIcon(vol, muted) {
    let d;
    if (muted || vol === 0) {
        d = 'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73 4.27 3zM12 4L9.91 6.09 12 8.18V4z';
    } else if (vol < 0.5) {
        d = 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z';
    } else {
        d = 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z';
    }
    volumeIcon.querySelector('path').setAttribute('d', d);
}

// ==================== 播放列表 ====================
function renderPlaylist() {
    playlistItems.innerHTML = '';
    playlistData.forEach((item, i) => {
        const el = document.createElement('div');
        el.className = 'playlist-item' + (i === currentIndex ? ' active' : '');
        el.innerHTML = `
            <div class="playlist-item-thumb">
                <img src="${item.thumb}" alt="${item.title}" loading="lazy">
                <span class="item-duration">${item.duration}</span>
            </div>
            <div class="playlist-item-info">
                <div class="playlist-item-title">${item.title}</div>
                <div class="playlist-item-meta">${item.meta}</div>
            </div>
        `;
        el.addEventListener('click', () => switchVideo(i));
        playlistItems.appendChild(el);
    });
    playlistCount.textContent = `${playlistData.length} 个视频`;
}

function switchVideo(index) {
    if (index < 0 || index >= playlistData.length) return;
    currentIndex = index;
    const item = playlistData[index];
    video.src = item.src;
    video.load();
    renderPlaylist();
    showToast(`正在播放: ${item.title}`);
    video.play().then(() => {
        videoWrapper.classList.remove('paused');
        updatePlayIcon(true);
    }).catch(() => {
        videoWrapper.classList.add('paused');
        updatePlayIcon(false);
    });
}

// ==================== 播放/暂停 ====================
function togglePlay() {
    if (video.paused || video.ended) {
        video.play().then(() => {
            videoWrapper.classList.remove('paused');
            updatePlayIcon(true);
        }).catch(() => {});
    } else {
        video.pause();
        videoWrapper.classList.add('paused');
        updatePlayIcon(false);
    }
}

// ==================== 进度条 ====================
function getProgressPercent(e) {
    const rect = progressBar.getBoundingClientRect();
    if (!rect.width) return 0;
    let x = e.clientX - rect.left;
    x = Math.max(0, Math.min(x, rect.width));
    return x / rect.width;
}

function updateProgressUI(percent) {
    playBar.style.width = `${percent * 100}%`;
    thumb.style.left = `${percent * 100}%`;
}

function seekToPercent(pct) {
    if (!isFinite(pct) || pct < 0 || pct > 1) return;
    if (!video.duration || !isFinite(video.duration) || video.duration <= 0) return;
    updateProgressUI(pct);
    video.currentTime = pct * video.duration;
}

progressArea.addEventListener('mousedown', (e) => {
    isDraggingProgress = true;
    wasPlayingBeforeDrag = !video.paused;
    if (wasPlayingBeforeDrag) video.pause();
    progressArea.classList.add('dragging');
    dragTargetPercent = getProgressPercent(e);
    updateProgressUI(dragTargetPercent);
    currentTimeEl.textContent = formatTime((video.duration || 0) * dragTargetPercent);
});

document.addEventListener('mousemove', (e) => {
    if (!isDraggingProgress) {
        // hover tooltip
        if (progressArea.matches(':hover')) {
            const pct = getProgressPercent(e);
            timeTooltip.style.left = `${pct * 100}%`;
            timeTooltip.textContent = formatTime(video.duration ? pct * video.duration : 0);
        }
        return;
    }
    dragTargetPercent = getProgressPercent(e);
    updateProgressUI(dragTargetPercent);
    currentTimeEl.textContent = formatTime((video.duration || 0) * dragTargetPercent);
});

document.addEventListener('mouseup', () => {
    if (isDraggingProgress) {
        isDraggingProgress = false;
        progressArea.classList.remove('dragging');
        seekToPercent(dragTargetPercent);
        if (wasPlayingBeforeDrag) video.play();
    }
    if (isDraggingVolume) {
        isDraggingVolume = false;
    }
});

// touch support for progress
progressArea.addEventListener('touchstart', (e) => {
    isDraggingProgress = true;
    wasPlayingBeforeDrag = !video.paused;
    if (wasPlayingBeforeDrag) video.pause();
    progressArea.classList.add('dragging');
    const touch = e.touches[0];
    const rect = progressBar.getBoundingClientRect();
    if (!rect.width) return;
    let pct = (touch.clientX - rect.left) / rect.width;
    pct = Math.max(0, Math.min(1, pct));
    dragTargetPercent = pct;
    updateProgressUI(dragTargetPercent);
    currentTimeEl.textContent = formatTime((video.duration || 0) * dragTargetPercent);
}, { passive: true });

document.addEventListener('touchmove', (e) => {
    if (!isDraggingProgress) return;
    const touch = e.touches[0];
    const rect = progressBar.getBoundingClientRect();
    if (!rect.width) return;
    let pct = (touch.clientX - rect.left) / rect.width;
    pct = Math.max(0, Math.min(1, pct));
    dragTargetPercent = pct;
    updateProgressUI(dragTargetPercent);
    currentTimeEl.textContent = formatTime((video.duration || 0) * dragTargetPercent);
}, { passive: true });

document.addEventListener('touchend', () => {
    if (isDraggingProgress) {
        isDraggingProgress = false;
        progressArea.classList.remove('dragging');
        seekToPercent(dragTargetPercent);
        if (wasPlayingBeforeDrag) video.play();
    }
});

// ==================== 音量 ====================
function setVolume(pct) {
    pct = Math.max(0, Math.min(1, pct));
    video.volume = pct;
    video.muted = pct === 0;
    volumeFill.style.width = `${pct * 100}%`;
    updateVolumeIcon(pct, video.muted);
}

function getVolumePercent(e) {
    const rect = volumeSlider.getBoundingClientRect();
    let x = e.clientX - rect.left;
    x = Math.max(0, Math.min(x, rect.width));
    return x / rect.width;
}

volumeSlider.addEventListener('mousedown', (e) => {
    isDraggingVolume = true;
    setVolume(getVolumePercent(e));
});

document.addEventListener('mousemove', (e) => {
    if (isDraggingVolume) {
        setVolume(getVolumePercent(e));
    }
});

muteBtn.addEventListener('click', () => {
    video.muted = !video.muted;
    if (video.muted) {
        volumeFill.style.width = '0%';
    } else {
        volumeFill.style.width = `${video.volume * 100}%`;
    }
    updateVolumeIcon(video.volume, video.muted);
    showToast(video.muted ? '已静音' : '已取消静音');
});

// ==================== 倍速 ====================
speedBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    speedControl.classList.toggle('open');
});

document.addEventListener('click', (e) => {
    if (!speedControl.contains(e.target)) {
        speedControl.classList.remove('open');
    }
});

speedMenu.querySelectorAll('.speed-option').forEach(opt => {
    opt.addEventListener('click', () => {
        const speed = parseFloat(opt.dataset.speed);
        video.playbackRate = speed;
        speedBtn.textContent = `${speed}x`;
        speedMenu.querySelectorAll('.speed-option').forEach(o => o.classList.remove('active'));
        opt.classList.add('active');
        speedControl.classList.remove('open');
        showToast(`播放速度: ${speed}x`);
    });
});

// ==================== 全屏 ====================
function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
}

function toggleFullscreen() {
    if (!isFullscreen()) {
        const el = videoWrapper;
        if (el.requestFullscreen) el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
        else if (el.mozRequestFullScreen) el.mozRequestFullScreen();
        else if (el.msRequestFullscreen) el.msRequestFullscreen();
    } else {
        if (document.exitFullscreen) document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        else if (document.mozCancelFullScreen) document.mozCancelFullScreen();
        else if (document.msExitFullscreen) document.msExitFullscreen();
    }
}

function updateFullscreenIcon() {
    const fs = isFullscreen();
    const path = fs
        ? 'M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z'
        : 'M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z';
    fullscreenIcon.querySelector('path').setAttribute('d', path);
}

document.addEventListener('fullscreenchange', updateFullscreenIcon);
document.addEventListener('webkitfullscreenchange', updateFullscreenIcon);
document.addEventListener('mozfullscreenchange', updateFullscreenIcon);
document.addEventListener('MSFullscreenChange', updateFullscreenIcon);

// ==================== 播放列表切换 ====================
playlistToggle.addEventListener('click', () => {
    playlist.classList.toggle('open');
    playlistToggle.classList.toggle('active');
});

// ==================== 视频事件 ====================
video.addEventListener('loadedmetadata', () => {
    durationEl.textContent = formatTime(video.duration);
    currentTimeEl.textContent = formatTime(video.currentTime);
});

video.addEventListener('timeupdate', () => {
    if (!isDraggingProgress) {
        const pct = video.duration ? video.currentTime / video.duration : 0;
        updateProgressUI(pct);
    }
    currentTimeEl.textContent = formatTime(video.currentTime);

    // 独白逻辑：点击视角卡片后，12s/35s 时显示独白图标 2s
    const t = video.currentTime;
    if (t < 12) {
        monologueOverlay1.classList.remove('active');
        clearTimeout(monologueTimer1);
    } else if (t >= 12 && t < 14 && hasClickedPerspectiveCard && !monologueOverlay1.classList.contains('active')) {
        monologueOverlay1.classList.add('active');
        monologueTimer1 = setTimeout(() => {
            monologueOverlay1.classList.remove('active');
        }, 3000);
    }

    if (t < 35) {
        monologueOverlay2.classList.remove('active');
        clearTimeout(monologueTimer2);
    } else if (t >= 35 && t < 37 && hasClickedPerspectiveCard && !monologueOverlay2.classList.contains('active')) {
        monologueOverlay2.classList.add('active');
        monologueTimer2 = setTimeout(() => {
            monologueOverlay2.classList.remove('active');
        }, 3000);
    }

    // 独白逻辑：点击视角二后，80s(1分20秒)显示独白3，148s(2分28秒)显示独白4
    if (t < 80) {
        monologueOverlay3.classList.remove('active');
        clearTimeout(monologueTimer3);
    } else if (t >= 80 && t < 82 && hasClickedPerspectiveCard2 && !monologueOverlay3.classList.contains('active')) {
        monologueOverlay3.classList.add('active');
        monologueTimer3 = setTimeout(() => {
            monologueOverlay3.classList.remove('active');
        }, 3000);
    }

    if (t < 148) {
        monologueOverlay4.classList.remove('active');
        clearTimeout(monologueTimer4);
    } else if (t >= 148 && t < 150 && hasClickedPerspectiveCard2 && !monologueOverlay4.classList.contains('active')) {
        monologueOverlay4.classList.add('active');
        monologueTimer4 = setTimeout(() => {
            monologueOverlay4.classList.remove('active');
        }, 3000);
    }
});

video.addEventListener('progress', () => {
    if (video.buffered.length > 0 && video.duration) {
        const end = video.buffered.end(video.buffered.length - 1);
        bufferBar.style.width = `${(end / video.duration) * 100}%`;
    }
});

video.addEventListener('play', () => {
    videoWrapper.classList.remove('paused');
    updatePlayIcon(true);
});

video.addEventListener('pause', () => {
    videoWrapper.classList.add('paused');
    updatePlayIcon(false);
});

video.addEventListener('waiting', () => loadingSpinner.classList.add('active'));
video.addEventListener('playing', () => loadingSpinner.classList.remove('active'));
video.addEventListener('canplay', () => loadingSpinner.classList.remove('active'));

video.addEventListener('ended', () => {
    if (currentIndex < playlistData.length - 1) {
        switchVideo(currentIndex + 1);
    } else {
        videoWrapper.classList.add('paused');
        updatePlayIcon(false);
        showToast('播放完毕');
    }
});

// 单击/双击
let clickTimer = null;
videoWrapper.addEventListener('click', (e) => {
    if (e.target.closest('.controls') || e.target.closest('.overlay') && e.target !== bigPlayBtn && !bigPlayBtn.contains(e.target)) return;
    if (e.target === bigPlayBtn || bigPlayBtn.contains(e.target)) {
        togglePlay();
        return;
    }
    if (clickTimer) {
        clearTimeout(clickTimer);
        clickTimer = null;
        toggleFullscreen();
        return;
    }
    clickTimer = setTimeout(() => {
        clickTimer = null;
        togglePlay();
    }, 250);
});

// ==================== 按钮事件 ====================
playBtn.addEventListener('click', togglePlay);
prevBtn.addEventListener('click', () => switchVideo(currentIndex - 1));
nextBtn.addEventListener('click', () => switchVideo(currentIndex + 1));
fullscreenBtn.addEventListener('click', toggleFullscreen);

// 视角切换按钮（预留功能）
perspectiveBtn.addEventListener('click', () => {
    showToast('视角切换功能开发中');
});

// 悬浮板显示/隐藏控制
const perspectiveWrapper = document.getElementById('perspectiveWrapper');
const perspectivePanel = perspectiveWrapper.querySelector('.perspective-panel');
let perspectiveTimer = null;

perspectiveWrapper.addEventListener('mouseenter', () => {
    clearTimeout(perspectiveTimer);
    perspectivePanel.classList.add('active');
});

perspectiveWrapper.addEventListener('mouseleave', () => {
    perspectiveTimer = setTimeout(() => {
        perspectivePanel.classList.remove('active');
    }, 150);
});

// 悬停视角按钮时隐藏提示浮窗
perspectiveWrapper.addEventListener('mouseenter', () => {
    hidePerspectiveTooltip();
});

// ==================== 快捷键 ====================
document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    switch (e.key.toLowerCase()) {
        case ' ':
        case 'k':
            e.preventDefault();
            togglePlay();
            break;
        case 'arrowleft':
            e.preventDefault();
            video.currentTime = Math.max(0, video.currentTime - 5);
            showToast(`后退 5 秒`);
            break;
        case 'arrowright':
            e.preventDefault();
            video.currentTime = Math.min(video.duration || 0, video.currentTime + 5);
            showToast(`前进 5 秒`);
            break;
        case 'arrowup':
            e.preventDefault();
            setVolume(video.volume + 0.05);
            showToast(`音量 ${Math.round(video.volume * 100)}%`);
            break;
        case 'arrowdown':
            e.preventDefault();
            setVolume(video.volume - 0.05);
            showToast(`音量 ${Math.round(video.volume * 100)}%`);
            break;
        case 'f':
            e.preventDefault();
            toggleFullscreen();
            break;
        case 'm':
            e.preventDefault();
            muteBtn.click();
            break;
    }
});

// ==================== 控制栏自动隐藏 ====================
function showControls() {
    videoWrapper.classList.add('show-controls');
    clearTimeout(controlsTimeout);
    controlsTimeout = setTimeout(() => {
        if (!video.paused && !isDraggingProgress) {
            videoWrapper.classList.remove('show-controls');
        }
    }, 3000);
}

videoWrapper.addEventListener('mousemove', showControls);
videoWrapper.addEventListener('click', showControls);
video.addEventListener('play', showControls);

// ==================== 悬浮板内联SVG加载与交互 ====================
async function loadPerspectiveSVG() {
    const container = document.getElementById('perspectiveSvgContainer');
    if (!container) return;

    try {
        const response = await fetch('图标/悬浮板.svg');
        const svgText = await response.text();
        container.innerHTML = svgText;

        const svg = container.querySelector('svg');
        if (!svg) return;

        // 确保SVG响应式
        svg.style.width = '100%';
        svg.style.height = 'auto';
        svg.style.display = 'block';

        // 卡片配置（根据SVG中的坐标）
        const cards = [
            { x: 36, index: 1, name: '视角一' },
            { x: 183, index: 2, name: '视角二' },
            { x: 330, index: 3, name: '视角三' }
        ];

        // 为每个视角卡片添加透明点击覆盖层
        cards.forEach(card => {
            // 给原卡片背景rect添加标识class
            const bgRects = svg.querySelectorAll(`rect[x="${card.x}"]`);
            bgRects.forEach(rect => rect.classList.add('perspective-card-bg'));

            const overlay = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            overlay.setAttribute('x', card.x);
            overlay.setAttribute('y', '138');
            overlay.setAttribute('width', '136');
            overlay.setAttribute('height', '195');
            overlay.setAttribute('rx', '12');
            overlay.setAttribute('fill', 'transparent');
            overlay.setAttribute('pointer-events', 'all');
            overlay.classList.add('perspective-card');
            overlay.dataset.index = card.index;
            overlay.dataset.name = card.name;
            svg.appendChild(overlay);
        });

        // 开关元素添加class
        const toggleRect = svg.querySelector('rect[x="420"][y="47"]');
        const toggleEllipse = svg.querySelector('ellipse[cx="453"]');
        if (toggleRect) toggleRect.classList.add('perspective-toggle-bg');
        if (toggleEllipse) toggleEllipse.classList.add('perspective-toggle-knob');

        // 创建开关点击覆盖层
        const toggleOverlay = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        toggleOverlay.setAttribute('x', '420');
        toggleOverlay.setAttribute('y', '47');
        toggleOverlay.setAttribute('width', '46');
        toggleOverlay.setAttribute('height', '24');
        toggleOverlay.setAttribute('rx', '12');
        toggleOverlay.setAttribute('fill', 'transparent');
        toggleOverlay.setAttribute('pointer-events', 'all');
        toggleOverlay.classList.add('perspective-toggle');
        svg.appendChild(toggleOverlay);

        // 将标题path替换为可编辑文字
        replaceTitlePath(svg);

        // 为"角色历程"文字添加点击覆盖层
        addJourneyTabClickArea(svg);

        // 绑定点击事件
        svg.addEventListener('click', handlePerspectiveClick);
    } catch (err) {
        console.error('加载悬浮板SVG失败:', err);
    }
}

function addJourneyTabClickArea(svg) {
    // 找到"角色历程"path（以 M152.787 开头）
    const paths = svg.querySelectorAll('path');
    let journeyPath = null;
    for (const p of paths) {
        const d = p.getAttribute('d') || '';
        if (d.startsWith('M152.787')) {
            journeyPath = p;
            break;
        }
    }
    if (!journeyPath) return;

    // 创建透明点击覆盖层，覆盖"角色历程"文字区域
    const overlay = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    overlay.setAttribute('x', '148');
    overlay.setAttribute('y', '88');
    overlay.setAttribute('width', '82');
    overlay.setAttribute('height', '28');
    overlay.setAttribute('rx', '6');
    overlay.setAttribute('fill', 'transparent');
    overlay.setAttribute('pointer-events', 'all');
    overlay.classList.add('journey-tab-click');
    overlay.style.cursor = 'pointer';
    svg.appendChild(overlay);

    // 同时给"选择角色"也添加点击区域，用于返回
    const selectOverlay = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    selectOverlay.setAttribute('x', '38');
    selectOverlay.setAttribute('y', '88');
    selectOverlay.setAttribute('width', '82');
    selectOverlay.setAttribute('height', '28');
    selectOverlay.setAttribute('rx', '6');
    selectOverlay.setAttribute('fill', 'transparent');
    selectOverlay.setAttribute('pointer-events', 'all');
    selectOverlay.classList.add('select-tab-click');
    selectOverlay.style.cursor = 'pointer';
    svg.appendChild(selectOverlay);
}

function showCharacterJourney() {
    const svgContainer = document.getElementById('perspectiveSvgContainer');
    const journeyContainer = document.getElementById('characterJourney');
    if (!svgContainer || !journeyContainer) return;

    svgContainer.style.display = 'none';
    journeyContainer.style.display = 'block';
}

function showPerspectiveSvg() {
    const svgContainer = document.getElementById('perspectiveSvgContainer');
    const journeyContainer = document.getElementById('characterJourney');
    if (!svgContainer || !journeyContainer) return;

    journeyContainer.style.display = 'none';
    svgContainer.style.display = 'block';
}

function replaceTitlePath(svg) {
    // 找到以 M57.576 开头的path（标题文字轮廓）
    const paths = svg.querySelectorAll('path');
    let titlePath = null;
    for (const p of paths) {
        const d = p.getAttribute('d') || '';
        if (d.startsWith('M57.576')) {
            titlePath = p;
            break;
        }
    }
    if (!titlePath) return;

    const parent = titlePath.parentNode;

    // 隐藏同组中所有白色path（标题文字通常由多个path组成）
    const siblingPaths = parent.querySelectorAll('path');
    siblingPaths.forEach(p => {
        const fill = p.getAttribute('fill');
        if (fill === '#FFFFFF' || fill === '#FFFFFF' || p.getAttribute('fill-opacity') === '1') {
            p.style.display = 'none';
        }
    });

    // 创建text元素替换
    const textEl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    textEl.textContent = '开启我的沉浸视角';
    textEl.setAttribute('x', '57');
    textEl.setAttribute('y', '68');
    textEl.setAttribute('fill', '#FFFFFF');
    textEl.setAttribute('font-family', "'Noto Sans SC', 'Source Han Sans CN', sans-serif");
    textEl.setAttribute('font-size', '24');
    textEl.setAttribute('font-weight', '500');
    textEl.setAttribute('dominant-baseline', 'middle');
    textEl.setAttribute('text-anchor', 'start');

    parent.appendChild(textEl);
}

function updateActiveIndicator(svg, cardX) {
    // 清除所有已存在的选中图标
    svg.querySelectorAll('.perspective-active-icon').forEach(el => el.remove());

    // 创建新图标（放在卡片顶部居中）
    const iconW = 58;
    const iconH = 18;
    const cardW = 136;
    const cardY = 138;
    const iconX = cardX + (cardW - iconW) / 2; // 水平居中
    const iconY = cardY + 6; // 卡片内部顶部留边距

    const img = document.createElementNS('http://www.w3.org/2000/svg', 'image');
    img.setAttribute('x', iconX);
    img.setAttribute('y', iconY);
    img.setAttribute('width', iconW);
    img.setAttribute('height', iconH);
    img.setAttribute('href', '图标/当前视角.svg');
    img.setAttribute('xlink:href', '图标/当前视角.svg');
    img.classList.add('perspective-active-icon');
    svg.appendChild(img);
}

function showPerspectiveLoading() {
    clearTimeout(perspectiveLoadTimer);
    perspectiveLoadingFill.classList.remove('animate');
    perspectiveLoadingFill.style.width = '0%';
    perspectiveLoadingFill.style.transition = 'none';
    perspectiveLoadingOverlay.classList.add('active');

    // 强制重绘后触发 3s 进度条动画
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            perspectiveLoadingFill.style.transition = 'width 3s linear';
            perspectiveLoadingFill.style.width = '100%';
        });
    });

    perspectiveLoadTimer = setTimeout(() => {
        perspectiveLoadingOverlay.classList.remove('active');
        perspectiveLoadingFill.style.transition = 'none';
        perspectiveLoadingFill.style.width = '0%';
    }, 3000);
}

function handlePerspectiveClick(e) {
    const card = e.target.closest('.perspective-card');
    const toggle = e.target.closest('.perspective-toggle');
    const journeyTab = e.target.closest('.journey-tab-click');
    const selectTab = e.target.closest('.select-tab-click');

    if (journeyTab) {
        e.stopPropagation();
        if (!hasClickedPerspectiveCard2) {
            showCenterToast('请先选择角色');
            return;
        }
        showCharacterJourney();
        return;
    }

    if (selectTab) {
        e.stopPropagation();
        showPerspectiveSvg();
        return;
    }

    if (card) {
        e.stopPropagation();
        const index = card.dataset.index;
        const name = card.dataset.name;
        const svg = card.closest('svg');

        // 切换active状态
        document.querySelectorAll('.perspective-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');

        // 更新顶部选中图标
        updateActiveIndicator(svg, parseFloat(card.getAttribute('x')));

        // 触发加载蒙版动画
        showPerspectiveLoading();

        // 标记已点击视角卡片，激活 12s/35s 独白
        hasClickedPerspectiveCard = true;

        // 只有点击视角二才激活 80s/148s 独白
        if (index === '2') {
            hasClickedPerspectiveCard2 = true;
        }

        showToast(`已切换到${name}`);

        // 关闭悬浮面板
        perspectivePanel.classList.remove('active');
        return;
    }

    if (toggle) {
        e.stopPropagation();
        toggle.classList.toggle('active');
        const isOn = toggle.classList.contains('active');
        showToast(isOn ? '自动切换视角：开启' : '自动切换视角：关闭');

        // 移动开关圆点动画
        const knob = document.querySelector('.perspective-toggle-knob');
        const bg = document.querySelector('.perspective-toggle-bg');
        if (knob) {
            knob.setAttribute('cx', isOn ? '433' : '453');
        }
        if (bg) {
            bg.setAttribute('fill', isOn ? '#4a4a4a' : '#6A5CFF');
        }
        return;
    }
}

// ==================== 开始画面 ====================
function initStartScreen() {
    if (!startOverlay) return;
    const playBtn = startOverlay.querySelector('.start-play-btn');
    if (playBtn) {
        playBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            startOverlay.classList.add('hidden');
            video.play().then(() => {
                videoWrapper.classList.remove('paused');
                updatePlayIcon(true);
                showPerspectiveTooltip();
            }).catch(() => {});
        });
    }
}

function showPerspectiveTooltip() {
    if (!perspectiveTooltip) return;
    perspectiveTooltip.classList.add('show');
}

function hidePerspectiveTooltip() {
    if (!perspectiveTooltip) return;
    perspectiveTooltip.classList.remove('show');
}

function initCharacterJourney() {
    const journey = document.getElementById('characterJourney');
    if (!journey) return;

    // Tab 切换
    const tabs = journey.querySelectorAll('.cj-tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabName = tab.dataset.tab;
            if (tabName === 'select') {
                showPerspectiveSvg();
            }
            // 更新 tab 高亮
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
        });
    });

    journey.addEventListener('click', (e) => {
        const timeEl = e.target.closest('.cj-time');
        if (!timeEl) return;

        const text = timeEl.textContent.trim();
        const parts = text.split(':');
        if (parts.length !== 2) return;

        const minutes = parseInt(parts[0], 10);
        const seconds = parseInt(parts[1], 10);
        const totalSeconds = minutes * 60 + seconds;

        video.currentTime = totalSeconds;
        video.play().then(() => {
            videoWrapper.classList.remove('paused');
            updatePlayIcon(true);
        }).catch(() => {});
    });
}

// ==================== 初始化 ====================
function init() {
    video.volume = 0.8;
    volumeFill.style.width = '80%';
    updateVolumeIcon(0.8, false);
    renderPlaylist();
    videoWrapper.classList.add('paused');
    updatePlayIcon(false);
    loadPerspectiveSVG();
    initStartScreen();
    initCharacterJourney();
}

init();
