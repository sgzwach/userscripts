// ==UserScript==
// @name         Hide YuJa Banner on D2L
// @namespace    http://github.com/sgzwach
// @version      2026-08-17
// @description  Hides the system added YuJa Banner
// @author       shawn
// @match        https://d2l.sdbor.edu/d2l/home/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=sdbor.edu
// @grant        none
// @updateURL    https://raw.githubusercontent.com/sgzwach/userscripts/master/d2l-hide-yuja-banner.user.js
// @downloadURL  https://raw.githubusercontent.com/sgzwach/userscripts/master/d2l-hide-yuja-banner.user.js
// ==/UserScript==

(function() {
    'use strict';
    const observer = new MutationObserver((mutations, observer) => {
        const element = document.getElementById('panoramaLMSEmbeddedQuickRemediationBannerContainer');

        if (element) {
            console.log('YuJa banner found! Hiding...', element);
            element.style.display = 'none';
            observer.disconnect();
        }
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
})();
