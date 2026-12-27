/* =========================================================
   ARCHERY BATTLE - Menu-Only Ad Manager
   Zone ID: 12574529 (nap5k.com/tag.min.js)
   Strictly active ONLY on the Start Menu (Play & Levels).
   Hidden during Loading, Levels sub-menu, and Gameplay.
   ========================================================= */

(function () {
  const AD_ZONE_ID = '12574529';
  const AD_SCRIPT_SRC = 'https://nap5k.com/tag.min.js';

  const AdManager = {
    injected: false,
    isMenuVisible: false,
    trackedNodes: new Set(),
    observer: null,

    init: function () {
      // Ensure ads start hidden during the 0-100% loading screen
      this.setMenuVisibility(false);
    },

    _isGameNode: function (node) {
      if (!node || node.nodeType !== 1) return true;
      if (node.id === 'game-root' || node.closest('#game-root')) return true;
      const tag = node.tagName ? node.tagName.toUpperCase() : '';
      if (tag === 'HEAD' || tag === 'HTML' || tag === 'BODY') return true;
      return false;
    },

    _markAndSyncNode: function (node) {
      if (this._isGameNode(node)) return;
      const tag = node.tagName ? node.tagName.toUpperCase() : '';
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK') return;

      this.trackedNodes.add(node);
      node.classList.add('ab-external-ad-node');

      if (!this.isMenuVisible) {
        node.style.setProperty('display', 'none', 'important');
        node.style.setProperty('visibility', 'hidden', 'important');
        node.style.setProperty('pointer-events', 'none', 'important');
      } else {
        node.style.removeProperty('display');
        node.style.removeProperty('visibility');
        node.style.removeProperty('pointer-events');
      }
    },

    _startObserver: function () {
      if (this.observer || typeof MutationObserver === 'undefined') return;
      const self = this;

      this.observer = new MutationObserver(function (mutations) {
        for (let i = 0; i < mutations.length; i++) {
          const added = mutations[i].addedNodes;
          for (let j = 0; j < added.length; j++) {
            self._markAndSyncNode(added[j]);
          }
        }
      });

      this.observer.observe(document.documentElement, {
        childList: true,
        subtree: false
      });

      if (document.body) {
        this.observer.observe(document.body, {
          childList: true,
          subtree: false
        });
      }
    },

    _injectScriptOnce: function () {
      if (this.injected) return;
      this.injected = true;
      this._startObserver();

      try {
        (function (s) {
          s.dataset.zone = AD_ZONE_ID;
          s.src = AD_SCRIPT_SRC;
        })(
          [document.documentElement, document.body]
            .filter(Boolean)
            .pop()
            .appendChild(document.createElement('script'))
        );
      } catch (err) {
        // Fail gracefully offline or if blocked
      }
    },

    _syncAllTracked: function () {
      const hide = !this.isMenuVisible;
      document.documentElement.classList.toggle('ads-hidden', hide);
      if (document.body) {
        document.body.classList.toggle('ads-hidden', hide);
      }

      // Also catch any non-game direct children of body/html
      const roots = [document.body, document.documentElement].filter(Boolean);
      for (let r = 0; r < roots.length; r++) {
        const children = roots[r].children;
        for (let i = 0; i < children.length; i++) {
          this._markAndSyncNode(children[i]);
        }
      }

      this.trackedNodes.forEach(function (node) {
        if (!node || !node.style) return;
        if (hide) {
          node.style.setProperty('display', 'none', 'important');
          node.style.setProperty('visibility', 'hidden', 'important');
          node.style.setProperty('pointer-events', 'none', 'important');
        } else {
          node.style.removeProperty('display');
          node.style.removeProperty('visibility');
          node.style.removeProperty('pointer-events');
        }
      });
    },

    setMenuVisibility: function (showAds) {
      this.isMenuVisible = Boolean(showAds);
      if (this.isMenuVisible && !this.injected) {
        this._injectScriptOnce();
      }
      this._syncAllTracked();
    }
  };

  window.ArcheryAdManager = AdManager;
})();
