/* ==========================================================================
   APPRECIATION LIKE INTERACTION (Frontend Fallback Storage)
   NOTE: This project is a static frontend without a backend database.
   Persistence is isolated in LocalLikeStore (browser localStorage only) and
   tracks a per-browser visitor ID so repeated clicks do not inflate the count.
   ========================================================================== */
(function initAppreciationLike() {
    const likeButton = document.getElementById('appreciation-like-btn');
    const countEl = document.getElementById('appreciation-count');
    const labelEl = document.getElementById('appreciation-count-label');

    if (!likeButton || !countEl || !labelEl) return;

    const STORAGE_KEYS = {
        visitorId: 'openbuilds_visitor_id',
        liked: 'openbuilds_site_liked',
        count: 'openbuilds_local_likes'
    };

    // Clearly separated frontend-only store (swap for an API store when a backend is added)
    function createLocalLikeStore() {
        let memoryState = {
            visitorId: '',
            liked: false,
            count: 0
        };

        function readStorage(key) {
            try {
                return window.localStorage.getItem(key);
            } catch (_err) {
                return null;
            }
        }

        function writeStorage(key, value) {
            try {
                window.localStorage.setItem(key, String(value));
                return true;
            } catch (_err) {
                return false;
            }
        }

        function ensureVisitorId() {
            let id = readStorage(STORAGE_KEYS.visitorId) || memoryState.visitorId;
            if (!id) {
                id = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
                    ? crypto.randomUUID()
                    : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
                memoryState.visitorId = id;
                writeStorage(STORAGE_KEYS.visitorId, id);
            }
            return id;
        }

        function getState() {
            const visitorId = ensureVisitorId();
            const storedLiked = readStorage(STORAGE_KEYS.liked);
            const storedCount = readStorage(STORAGE_KEYS.count);

            const liked = storedLiked !== null ? storedLiked === '1' : memoryState.liked;
            const parsedCount = storedCount !== null ? parseInt(storedCount, 10) : memoryState.count;
            const count = Number.isFinite(parsedCount) && parsedCount >= 0 ? parsedCount : 0;

            return { visitorId, liked, count };
        }

        function submitLike() {
            const state = getState();
            if (state.liked) {
                return { ...state, incremented: false };
            }

            const nextCount = state.count + 1;
            memoryState = {
                visitorId: state.visitorId,
                liked: true,
                count: nextCount
            };
            writeStorage(STORAGE_KEYS.liked, '1');
            writeStorage(STORAGE_KEYS.count, nextCount);

            return {
                visitorId: state.visitorId,
                liked: true,
                count: nextCount,
                incremented: true
            };
        }

        return { getState, submitLike };
    }

    const store = createLocalLikeStore();

    function render(state) {
        countEl.textContent = String(state.count);
        labelEl.textContent = state.count === 1 ? 'LIKE' : 'LIKES';
        likeButton.classList.toggle('is-liked', state.liked);
        likeButton.setAttribute('aria-pressed', state.liked ? 'true' : 'false');
        likeButton.setAttribute(
            'aria-label',
            state.liked ? 'You liked this website' : 'Like this website'
        );
    }

    function triggerPop() {
        likeButton.classList.remove('is-popping');
        // Force reflow so rapid clicks re-trigger the subtle heart pulse smoothly
        void likeButton.offsetWidth;
        likeButton.classList.add('is-popping');
    }

    likeButton.addEventListener('animationend', () => {
        likeButton.classList.remove('is-popping');
    });

    likeButton.addEventListener('click', () => {
        const result = store.submitLike();
        render(result);
        triggerPop();
    });

    render(store.getState());
})();
