// ==UserScript==
// @name         D2L Skip Questions Graded Correct in Quizzes
// @namespace    http://github.com/sgzwach
// @version      0.9
// @description  Any question marked correct should be minimized automatically, but can be expanded again
// @author       shawn
// @match        https://d2l.sdbor.edu/d2l/le/activities/iterator/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=sdbor.edu
// @updateURL    https://raw.githubusercontent.com/sgzwach/userscripts/master/d2l-quiz-hide-correct.user.js
// @downloadURL  https://raw.githubusercontent.com/sgzwach/userscripts/master/d2l-quiz-hide-correct.user.js
// @grant        none
// ==/UserScript==

// Polls the quiz evaluation view and idempotently collapses questions graded 100%.
// Polling (instead of one-shot timers/observers) avoids races with D2L's lazy Lit rendering.
(function() {
    'use strict';

    // result element -> signature of the state we last applied, so we only act on real changes
    // and never undo a question the user expanded/collapsed by hand
    const applied = new WeakMap();

    function shadowQ(el, sel) {
        return el && el.shadowRoot ? el.shadowRoot.querySelector(sel) : null;
    }

    function walk(el, sels) {
        for (const sel of sels) {
            el = shadowQ(el, sel);
            if (!el) return null;
        }
        return el;
    }

    function toggleQuestion(e) {
        // currentTarget is always the header, even if the click landed on a child element
        const wrapper = e.currentTarget.nextElementSibling;
        if (wrapper) wrapper.hidden = !wrapper.hidden;
    }

    function scan() {
        if (!document.title.startsWith('Quiz')) return;
        const root = document.querySelector('d2l-consistent-evaluation');
        const page = shadowQ(root, 'd2l-consistent-evaluation-page');

        const userEl = walk(page, ['d2l-consistent-evaluation-learner-context-bar',
                                   'd2l-consistent-evaluation-lcb-user-context',
                                   '.d2l-consistent-evaluation-lcb-user-name']);
        const attempt = walk(page, ['d2l-consistent-evaluation-left-panel',
                                    'd2l-consistent-evaluation-evidence-quizzing',
                                    'd2l-consistent-evaluation-quizzing-attempt']);
        const summary = shadowQ(attempt, 'd2l-consistent-evaluation-quizzing-attempt-summary');
        if (!userEl || !summary) return; // not rendered yet; try again next tick

        const attemptUser = summary.getAttribute('user-display-name');
        if (!attemptUser || attemptUser !== userEl.title) return; // mid student switch

        // re-query every tick so we never hold on to elements from a previous render
        for (const result of attempt.shadowRoot.querySelectorAll('d2l-consistent-evaluation-quizzing-attempt-result')) {
            const score = shadowQ(result, 'd2l-labs-grade-result-presentational');
            const header = shadowQ(result, '.d2l-consistent-eval-quiz-question-header');
            const wrapper = shadowQ(result, '.d2l-consistent-eval-quiz-question-wrapper');
            if (!score || !header || !wrapper) continue; // this question isn't rendered yet

            if (!header.dataset.hideCorrectToggle) {
                header.addEventListener('mouseup', toggleQuestion);
                header.style.cursor = 'pointer';
                header.dataset.hideCorrectToggle = '1';
            }

            if (score.getAttribute('grade-type') !== 'Numeric') continue;
            const num = score.getAttribute('score-numerator') || '';
            const den = score.getAttribute('score-denominator') || '';
            if (den === '') continue; // score not loaded yet

            // includes the student, so a reused element for the next student is re-evaluated,
            // and the numerator, so a late-arriving score is re-evaluated
            const sig = attemptUser + '|' + num + '/' + den;
            if (applied.get(result) === sig) continue;
            applied.set(result, sig);

            wrapper.hidden = num !== '' && parseFloat(num) >= parseFloat(den);
        }
    }

    setInterval(scan, 500);
})();
