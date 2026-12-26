// Interactive 7-Mode Game Engine (MCQ, True/False, Fill Tile, Match Pairs, Syllable Chopper, Sort Baskets, Poem Builder)
const GameEngine = (() => {
  const ARABIC_LETTERS = ['أ', 'ب', 'ج', 'د'];
  const PRAISE = [
    'رائع يا بطل! 🌟',
    'أحسنت! إجابة عبقرية! 🎉',
    'ممتاز! استمر يا نجم! ⭐',
    'برافو عليك! 10 على 10! 🏆',
    'يا سلام! إجابة صحيحة تمامًا! 🚀'
  ];
  const ENCOURAGE = [
    'لا بأس يا بطل! نتعلم من أخطائنا 💪',
    'قريبة جدًا! تذكَّر القاعدة للمرة القادمة 🌱',
    'كرِّر المحاولة وستصبح أستاذًا فيها! ✨'
  ];

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function renderPassageBox(q) {
    if (!q.passage && !q.audioText) return '';
    let html = '';
    if (q.passage) {
      html += `
        <div class="passage-box">
          <div class="passage-header">
            <span>${q.passageTitle || '📖 اقرأ الفقرة بعناية'}</span>
            <button type="button" class="btn-audio-mini" data-speak="${escapeAttr(q.passage)}">🔊 استمع</button>
          </div>
          <p class="passage-text">${q.passage}</p>
        </div>
      `;
    } else if (q.audioText) {
      html += `
        <div class="audio-prompt-bar">
          <button type="button" class="btn-audio-pill" data-speak="${escapeAttr(q.audioText)}">🔊 استمع إلى الجملة</button>
        </div>
      `;
    }
    return html;
  }

  function escapeAttr(str) {
    return String(str || '').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function bindAudioButtons(container) {
    container.querySelectorAll('[data-speak]').forEach(btn => {
      btn.addEventListener('click', () => {
        SoundFX.playClick();
        const text = btn.getAttribute('data-speak');
        btn.classList.add('speaking');
        SoundFX.speakArabic(text, () => btn.classList.remove('speaking'));
      });
    });
  }

  function renderQuestion(container, q, callbacks) {
    // callbacks: { onAnswer(isCorrect, explanation, customMsg) }
    container.innerHTML = '';
    const typeLabelMap = {
      mcq: '🎯 اختيار البطل',
      truefalse: '✅ صح أم خطأ',
      fill: '🧩 أكمل الفراغ',
      match: '🔗 لعبة التوصيل',
      syllable: '✂️ مقص المقاطع الصوتية',
      sort: '🗂️ سلة التصنيف',
      poem: '🎵 إكمال النشيد'
    };

    const headerHtml = `
      <div class="q-type-chip">${typeLabelMap[q.type] || '🎮 تحدّي'}</div>
      ${renderPassageBox(q)}
      <h3 class="q-prompt">${q.prompt}</h3>
    `;

    const body = document.createElement('div');
    body.className = 'q-body';
    body.innerHTML = headerHtml;
    container.appendChild(body);
    bindAudioButtons(body);

    const interactiveArea = document.createElement('div');
    interactiveArea.className = 'q-interactive';
    body.appendChild(interactiveArea);

    switch (q.type) {
      case 'mcq':
        mountMCQ(interactiveArea, q, callbacks);
        break;
      case 'truefalse':
        mountTrueFalse(interactiveArea, q, callbacks);
        break;
      case 'fill':
        mountFill(interactiveArea, q, callbacks);
        break;
      case 'match':
        mountMatch(interactiveArea, q, callbacks);
        break;
      case 'syllable':
        mountSyllable(interactiveArea, q, callbacks);
        break;
      case 'sort':
        mountSort(interactiveArea, q, callbacks);
        break;
      case 'poem':
        mountPoem(interactiveArea, q, callbacks);
        break;
      default:
        mountMCQ(interactiveArea, q, callbacks);
    }
  }

  // 1. Multiple Choice
  function mountMCQ(area, q, callbacks) {
    const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.answer }));
    const shuffled = shuffle(indexed);
    let answered = false;

    const grid = document.createElement('div');
    grid.className = 'mcq-grid';
    shuffled.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mcq-option';
      btn.innerHTML = `<span class="opt-badge">${ARABIC_LETTERS[i] || i + 1}</span><span class="opt-text">${opt.text}</span>`;
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        grid.querySelectorAll('.mcq-option').forEach(b => b.disabled = true);
        if (opt.isCorrect) {
          btn.classList.add('correct');
          SoundFX.playCorrect();
          callbacks.onAnswer(true, q.explanation, pick(PRAISE));
        } else {
          btn.classList.add('wrong');
          // highlight right answer
          grid.querySelectorAll('.mcq-option').forEach((b, bi) => {
            if (shuffled[bi].isCorrect) b.classList.add('correct');
          });
          SoundFX.playWrong();
          callbacks.onAnswer(false, q.explanation, pick(ENCOURAGE));
        }
      });
      grid.appendChild(btn);
    });
    area.appendChild(grid);
  }

  // 2. True / False
  function mountTrueFalse(area, q, callbacks) {
    let answered = false;
    const wrap = document.createElement('div');
    wrap.className = 'tf-grid';

    const choices = [
      { val: true, label: 'صَحِيح', icon: '✓', cls: 'tf-true' },
      { val: false, label: 'خَطَأ', icon: '✗', cls: 'tf-false' }
    ];

    choices.forEach(c => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tf-btn ${c.cls}`;
      btn.innerHTML = `<span class="tf-icon">${c.icon}</span><span class="tf-label">${c.label}</span>`;
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        wrap.querySelectorAll('.tf-btn').forEach(b => b.disabled = true);
        const ok = c.val === q.answer;
        if (ok) {
          btn.classList.add('correct');
          SoundFX.playCorrect();
          callbacks.onAnswer(true, q.explanation, pick(PRAISE));
        } else {
          btn.classList.add('wrong');
          wrap.querySelectorAll('.tf-btn').forEach((b, bi) => {
            if (choices[bi].val === q.answer) b.classList.add('correct');
          });
          SoundFX.playWrong();
          callbacks.onAnswer(false, q.explanation, pick(ENCOURAGE));
        }
      });
      wrap.appendChild(btn);
    });
    area.appendChild(wrap);
  }

  // 3. Fill-in-the-blank Tiles
  function mountFill(area, q, callbacks) {
    let answered = false;
    const sentenceCard = document.createElement('div');
    sentenceCard.className = 'fill-sentence-card';
    sentenceCard.innerHTML = `
      <span>${q.sentenceBefore || ''}</span>
      <span class="fill-slot" id="fillSlot">؟؟؟</span>
      <span>${q.sentenceAfter || ''}</span>
    `;
    area.appendChild(sentenceCard);

    const slot = sentenceCard.querySelector('#fillSlot');
    const tilesWrap = document.createElement('div');
    tilesWrap.className = 'tiles-wrap';

    shuffle(q.options).forEach(opt => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'word-tile';
      tile.textContent = opt;
      tile.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        slot.textContent = opt;
        tilesWrap.querySelectorAll('.word-tile').forEach(t => t.disabled = true);
        if (opt === q.answer) {
          slot.classList.add('filled-correct');
          tile.classList.add('correct');
          SoundFX.playCorrect();
          callbacks.onAnswer(true, q.explanation, pick(PRAISE));
        } else {
          slot.classList.add('filled-wrong');
          tile.classList.add('wrong');
          tilesWrap.querySelectorAll('.word-tile').forEach(t => {
            if (t.textContent === q.answer) t.classList.add('correct');
          });
          setTimeout(() => {
            slot.textContent = q.answer;
            slot.classList.remove('filled-wrong');
            slot.classList.add('filled-correct');
          }, 700);
          SoundFX.playWrong();
          callbacks.onAnswer(false, q.explanation, pick(ENCOURAGE));
        }
      });
      tilesWrap.appendChild(tile);
    });
    area.appendChild(tilesWrap);
  }

  // 4. Match Pairs
  function mountMatch(area, q, callbacks) {
    const rightItems = shuffle(q.pairs.map((p, idx) => ({ id: idx, text: p.right })));
    const leftItems = shuffle(q.pairs.map((p, idx) => ({ id: idx, text: p.left })));

    let selectedRight = null;
    let selectedLeft = null;
    let matchedCount = 0;
    let wrongAttempts = 0;

    const hint = document.createElement('p');
    hint.className = 'mini-hint';
    hint.textContent = 'اضغط على بطاقة من اليمين ثم اضغط على البطاقة المناسبة من اليسار!';
    area.appendChild(hint);

    const board = document.createElement('div');
    board.className = 'match-board';

    const colR = document.createElement('div');
    colR.className = 'match-col';
    const colL = document.createElement('div');
    colL.className = 'match-col';

    function tryPair() {
      if (!selectedRight || !selectedLeft) return;
      const rBtn = selectedRight;
      const lBtn = selectedLeft;
      const rId = rBtn.dataset.pairId;
      const lId = lBtn.dataset.pairId;

      if (rId === lId) {
        SoundFX.playMatch();
        rBtn.classList.remove('selected');
        lBtn.classList.remove('selected');
        rBtn.classList.add('matched');
        lBtn.classList.add('matched');
        rBtn.disabled = true;
        lBtn.disabled = true;
        selectedRight = null;
        selectedLeft = null;
        matchedCount += 1;

        if (matchedCount === q.pairs.length) {
          const passed = wrongAttempts <= 2;
          setTimeout(() => {
            if (passed) SoundFX.playCorrect();
            callbacks.onAnswer(
              passed,
              q.explanation,
              passed ? pick(PRAISE) : 'أكملت التوصيل! جرِّب مرة أخرى لتوصيلها بدون أخطاء! 💪'
            );
          }, 300);
        }
      } else {
        wrongAttempts += 1;
        SoundFX.playWrong();
        rBtn.classList.add('shake-wrong');
        lBtn.classList.add('shake-wrong');
        setTimeout(() => {
          rBtn.classList.remove('selected', 'shake-wrong');
          lBtn.classList.remove('selected', 'shake-wrong');
        }, 480);
        selectedRight = null;
        selectedLeft = null;
      }
    }

    rightItems.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'match-card match-right';
      btn.dataset.pairId = item.id;
      btn.textContent = item.text;
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        SoundFX.playClick();
        colR.querySelectorAll('.match-card').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedRight = btn;
        tryPair();
      });
      colR.appendChild(btn);
    });

    leftItems.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'match-card match-left';
      btn.dataset.pairId = item.id;
      btn.textContent = item.text;
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        SoundFX.playClick();
        colL.querySelectorAll('.match-card').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedLeft = btn;
        tryPair();
      });
      colL.appendChild(btn);
    });

    board.appendChild(colR);
    board.appendChild(colL);
    area.appendChild(board);
  }

  // 5. Syllable Chopper / Builder
  function mountSyllable(area, q, callbacks) {
    let locked = false;
    const chosen = []; // [{ text, tileBtn }]
    const targetLen = q.syllables.length;

    const wordBanner = document.createElement('div');
    wordBanner.className = 'syllable-target-word';
    wordBanner.innerHTML = `
      <span class="syl-word-big">${q.targetWord}</span>
      <button type="button" class="btn-audio-mini" data-speak="${escapeAttr(q.targetWord)}">🔊 انطق الكلمة</button>
    `;
    area.appendChild(wordBanner);
    bindAudioButtons(wordBanner);

    const slotsRow = document.createElement('div');
    slotsRow.className = 'syllable-slots';
    area.appendChild(slotsRow);

    const pool = shuffle([...q.syllables, ...(q.distractors || [])]);
    const poolWrap = document.createElement('div');
    poolWrap.className = 'tiles-wrap';

    const actionRow = document.createElement('div');
    actionRow.className = 'syllable-actions';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'btn-primary btn-check-syl';
    checkBtn.textContent = '✂️ تأكيد المقاطع';
    checkBtn.disabled = true;

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'btn-ghost';
    clearBtn.textContent = '🔄 مسح';

    actionRow.appendChild(checkBtn);
    actionRow.appendChild(clearBtn);

    function renderSlots() {
      slotsRow.innerHTML = '';
      for (let i = 0; i < targetLen; i++) {
        const slot = document.createElement('button');
        slot.type = 'button';
        slot.className = 'syl-slot' + (chosen[i] ? ' filled' : '');
        slot.textContent = chosen[i] ? chosen[i].text : `مقطع ${i + 1}`;
        if (chosen[i] && !locked) {
          slot.title = 'اضغط لإزالة المقطع';
          slot.addEventListener('click', () => {
            SoundFX.playClick();
            const removed = chosen.splice(i, 1)[0];
            if (removed && removed.tileBtn) removed.tileBtn.disabled = false;
            renderSlots();
          });
        }
        slotsRow.appendChild(slot);
        if (i < targetLen - 1) {
          const sep = document.createElement('span');
          sep.className = 'syl-sep';
          sep.textContent = '/';
          slotsRow.appendChild(sep);
        }
      }
      checkBtn.disabled = chosen.length !== targetLen || locked;
    }

    pool.forEach(syl => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'word-tile syl-tile';
      btn.textContent = syl;
      btn.addEventListener('click', () => {
        if (locked || chosen.length >= targetLen) return;
        SoundFX.playClick();
        btn.disabled = true;
        chosen.push({ text: syl, tileBtn: btn });
        renderSlots();
      });
      poolWrap.appendChild(btn);
    });

    clearBtn.addEventListener('click', () => {
      if (locked) return;
      SoundFX.playClick();
      chosen.forEach(c => { if (c.tileBtn) c.tileBtn.disabled = false; });
      chosen.length = 0;
      renderSlots();
    });

    checkBtn.addEventListener('click', () => {
      if (locked) return;
      locked = true;
      checkBtn.disabled = true;
      clearBtn.disabled = true;
      poolWrap.querySelectorAll('button').forEach(b => b.disabled = true);

      const userArr = chosen.map(c => c.text);
      const isCorrect = userArr.every((val, idx) => val === q.syllables[idx]);

      slotsRow.querySelectorAll('.syl-slot').forEach((el, idx) => {
        if (userArr[idx] === q.syllables[idx]) {
          el.classList.add('correct');
        } else {
          el.classList.add('wrong');
        }
      });

      if (isCorrect) {
        SoundFX.playCorrect();
        callbacks.onAnswer(true, q.explanation, pick(PRAISE));
      } else {
        SoundFX.playWrong();
        const rightStr = q.syllables.join(' / ');
        callbacks.onAnswer(
          false,
          `التحليل الصحيح لكلمة «${q.targetWord}» هو: ( ${rightStr} ). ${q.explanation}`,
          pick(ENCOURAGE)
        );
      }
    });

    area.appendChild(poolWrap);
    area.appendChild(actionRow);
    renderSlots();
  }

  // 6. Sorting Baskets
  function mountSort(area, q, callbacks) {
    const queue = shuffle(q.items);
    let idx = 0;
    let mistakes = 0;
    const bucketContents = {};
    q.buckets.forEach(b => { bucketContents[b.id] = []; });

    const progressLine = document.createElement('div');
    progressLine.className = 'sort-counter';
    area.appendChild(progressLine);

    const activeCardWrap = document.createElement('div');
    activeCardWrap.className = 'sort-active-wrap';
    area.appendChild(activeCardWrap);

    const basketsRow = document.createElement('div');
    basketsRow.className = `baskets-grid baskets-${q.buckets.length}`;
    area.appendChild(basketsRow);

    function renderActive() {
      if (idx >= queue.length) {
        activeCardWrap.innerHTML = `<div class="sort-done-chip">🎉 تم تصنيف كل البطاقات!</div>`;
        progressLine.textContent = `أحسنت! (${queue.length} / ${queue.length})`;
        const passed = mistakes <= 1;
        if (passed) SoundFX.playCorrect();
        callbacks.onAnswer(
          passed,
          q.explanation,
          passed ? pick(PRAISE) : 'أكملت التصنيف بنجاح! حاول المرة القادمة بأخطاء أقل 💪'
        );
        return;
      }
      progressLine.textContent = `بطاقة ${idx + 1} من ${queue.length} — اختر السلة المناسبة:`;
      activeCardWrap.innerHTML = `<div class="sort-card pop-in" id="currentSortCard">${queue[idx].text}</div>`;
    }

    q.buckets.forEach(b => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `basket-btn basket-${b.color || 'teal'}`;
      btn.innerHTML = `
        <div class="basket-title">${b.label}</div>
        <div class="basket-chips" id="chips_${b.id}"></div>
      `;
      btn.addEventListener('click', () => {
        if (idx >= queue.length) return;
        const current = queue[idx];
        const cardEl = activeCardWrap.querySelector('#currentSortCard');
        if (current.bucket === b.id) {
          SoundFX.playMatch();
          bucketContents[b.id].push(current.text);
          const chip = document.createElement('span');
          chip.className = 'basket-chip';
          chip.textContent = current.text;
          btn.querySelector(`#chips_${b.id}`).appendChild(chip);
          idx += 1;
          renderActive();
        } else {
          mistakes += 1;
          SoundFX.playWrong();
          if (cardEl) {
            cardEl.classList.remove('shake-wrong');
            void cardEl.offsetWidth;
            cardEl.classList.add('shake-wrong');
          }
          btn.classList.add('shake-wrong');
          setTimeout(() => btn.classList.remove('shake-wrong'), 450);
        }
      });
      basketsRow.appendChild(btn);
    });

    renderActive();
  }

  // 7. Poem Verse Builder
  function mountPoem(area, q, callbacks) {
    let answered = false;
    const parchment = document.createElement('div');
    parchment.className = 'poem-card';
    parchment.innerHTML = `
      <div class="poem-hemistich">${q.verseRight}</div>
      <div class="poem-divider">✦</div>
      <div class="poem-hemistich">
        ${q.verseLeftBefore || ''}
        <span class="fill-slot poem-slot" id="poemSlot">.........</span>
        ${q.verseLeftAfter || ''}
      </div>
    `;
    area.appendChild(parchment);

    const slot = parchment.querySelector('#poemSlot');
    const tilesWrap = document.createElement('div');
    tilesWrap.className = 'tiles-wrap';

    shuffle(q.options).forEach(opt => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'word-tile poem-tile';
      tile.textContent = opt;
      tile.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        slot.textContent = opt;
        tilesWrap.querySelectorAll('button').forEach(b => b.disabled = true);
        if (opt === q.answer) {
          slot.classList.add('filled-correct');
          tile.classList.add('correct');
          SoundFX.playCorrect();
          callbacks.onAnswer(true, q.explanation, pick(PRAISE));
        } else {
          slot.classList.add('filled-wrong');
          tile.classList.add('wrong');
          tilesWrap.querySelectorAll('button').forEach(b => {
            if (b.textContent === q.answer) b.classList.add('correct');
          });
          setTimeout(() => {
            slot.textContent = q.answer;
            slot.classList.remove('filled-wrong');
            slot.classList.add('filled-correct');
          }, 700);
          SoundFX.playWrong();
          callbacks.onAnswer(false, q.explanation, pick(ENCOURAGE));
        }
      });
      tilesWrap.appendChild(tile);
    });

    area.appendChild(tilesWrap);
  }

  return { renderQuestion };
})();
