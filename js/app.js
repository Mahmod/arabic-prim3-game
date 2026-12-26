// Main Application Controller — Adventure Map, Robot Buddy, Study Card, Game Runner, Final Exam, Mistakes Review & Parent Dashboard
const App = (() => {
  const BOOK_PDF = 'book/Arabic_Prim3_TR1.pdf';

  const ROBOT_THEMES = {
    amber: { body: '#FFB830', accent: '#2563EB', visor: '#1E293B', glow: '#38BDF8' },
    teal: { body: '#14B8A6', accent: '#F59E0B', visor: '#0F172A', glow: '#5EEAD4' },
    purple: { body: '#8B5CF6', accent: '#FACC15', visor: '#1E1B4B', glow: '#C4B5FD' },
    coral: { body: '#FF6B4A', accent: '#0EA5E9', visor: '#1E293B', glow: '#FDE047' }
  };

  const SKILL_LABELS = {
    listening: { name: 'الاستماع', icon: '🎧' },
    reading: { name: 'القراءة والفهم', icon: '📖' },
    vocab: { name: 'المفردات والمعاني', icon: '📚' },
    grammar: { name: 'الأساليب والتراكيب', icon: '⚡' },
    spelling: { name: 'الإملاء والمقاطع', icon: '✍️' },
    nasheed: { name: 'الأناشيد والشعر', icon: '🎵' }
  };

  let activeUnitFilter = 'all';
  let currentSession = null; // { mode: 'lesson'|'mistakes'|'final', lesson, unitTheme, questions, index, score, combo, xpEarned, mistakeKeys }

  // Custom SVG Robot inspired directly by Page 4 of the 2026 textbook
  function robotSVG(themeKey = 'amber', mood = 'happy', size = 72) {
    const t = ROBOT_THEMES[themeKey] || ROBOT_THEMES.amber;
    const eyeExpr =
      mood === 'cheering'
        ? `<path d="M36 44 Q41 38 46 44" stroke="${t.glow}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
           <path d="M54 44 Q59 38 64 44" stroke="${t.glow}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
        : mood === 'oops'
        ? `<circle cx="41" cy="43" r="4.2" fill="${t.glow}"/>
           <circle cx="59" cy="43" r="4.2" fill="${t.glow}"/>
           <path d="M44 54 Q50 51 56 54" stroke="#FDE047" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
        : `<circle cx="41" cy="43" r="5" fill="${t.glow}"/>
           <circle cx="59" cy="43" r="5" fill="${t.glow}"/>
           <circle cx="42.8" cy="41.5" r="1.8" fill="#FFFFFF"/>
           <circle cx="60.8" cy="41.5" r="1.8" fill="#FFFFFF"/>`;

    const mouth =
      mood === 'oops'
        ? ''
        : mood === 'cheering'
        ? `<path d="M41 51 Q50 60 59 51" stroke="#FDE047" stroke-width="3" fill="none" stroke-linecap="round"/>`
        : `<path d="M43 52 Q50 57 57 52" stroke="#FDE047" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;

    return `
      <svg class="robot-svg mood-${mood}" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
        <line x1="50" y1="10" x2="50" y2="23" stroke="${t.accent}" stroke-width="4" stroke-linecap="round"/>
        <circle cx="50" cy="9" r="5.5" fill="${t.accent}"/>
        <circle cx="50" cy="9" r="2.2" fill="#FFF"/>
        <rect x="20" y="22" width="60" height="44" rx="18" fill="${t.body}" stroke="#1E293B" stroke-width="3"/>
        <rect x="13" y="36" width="8" height="16" rx="4" fill="${t.accent}" stroke="#1E293B" stroke-width="2.5"/>
        <rect x="79" y="36" width="8" height="16" rx="4" fill="${t.accent}" stroke="#1E293B" stroke-width="2.5"/>
        <rect x="28" y="31" width="44" height="28" rx="11" fill="${t.visor}"/>
        ${eyeExpr}
        ${mouth}
        <rect x="31" y="69" width="38" height="22" rx="10" fill="${t.accent}" stroke="#1E293B" stroke-width="3"/>
        <circle cx="50" cy="80" r="5" fill="${t.body}" stroke="#1E293B" stroke-width="2"/>
        <path d="M29 74 Q16 70 14 58" stroke="#1E293B" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M29 74 Q16 70 14 58" stroke="${t.body}" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M71 74 Q84 70 86 58" stroke="#1E293B" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M71 74 Q84 70 86 58" stroke="${t.body}" stroke-width="3" fill="none" stroke-linecap="round"/>
      </svg>
    `;
  }

  function allLessonsFlat() {
    const list = [];
    (window.CURRICULUM_UNITS || []).forEach(u => {
      u.lessons.forEach(l => list.push({ unit: u, lesson: l }));
    });
    return list;
  }

  function findLessonById(lessonId) {
    for (const u of window.CURRICULUM_UNITS || []) {
      const l = u.lessons.find(item => item.id === lessonId);
      if (l) return { unit: u, lesson: l };
    }
    return null;
  }

  function showView(viewId) {
    SoundFX.stopSpeaking();
    document.querySelectorAll('.app-view').forEach(v => v.classList.add('hidden'));
    const target = document.getElementById(viewId);
    if (target) target.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateHUD() {
    const st = StorageEngine.getState();
    const rank = StorageEngine.getRank();
    const totalStars = StorageEngine.getTotalStars();
    const maxStars = (allLessonsFlat().length + 1) * 3; // 15 lessons + 1 final exam

    document.getElementById('hudRobotIcon').innerHTML = robotSVG(st.robotTheme, 'happy', 40);
    document.getElementById('hudPlayerName').textContent = st.playerName;
    document.getElementById('hudRobotName').textContent = `روبوتي: ${st.robotName}`;
    document.getElementById('hudXp').textContent = `${st.xp} XP`;
    document.getElementById('hudStars').innerHTML = `<bdi dir="ltr">${totalStars} / ${maxStars}</bdi>`;
    document.getElementById('hudStreak').textContent = `${st.streakDays}`;
    document.getElementById('hudRankTitle').textContent = `${rank.current.icon} ${rank.current.title}`;

    const soundBtn = document.getElementById('btnSoundToggle');
    soundBtn.textContent = st.soundEnabled ? '🔊' : '🔇';
    soundBtn.title = st.soundEnabled ? 'إيقاف الصوت' : 'تشغيل الصوت';
    SoundFX.setEnabled(st.soundEnabled);

    const mCount = st.mistakes.length;
    const mBadge = document.getElementById('mistakesBadge');
    mBadge.textContent = mCount;
    mBadge.classList.toggle('hidden', mCount === 0);
  }

  function renderMap() {
    updateHUD();
    showView('viewMap');

    const st = StorageEngine.getState();
    const rank = StorageEngine.getRank();
    const flat = allLessonsFlat();
    const completedLessons = flat.filter(x => st.lessonProgress[x.lesson.id]?.completed).length;
    const finalDone = st.lessonProgress['final_exam']?.completed ? 1 : 0;
    const totalStages = flat.length + 1;
    const overallPct = Math.round(((completedLessons + finalDone) / totalStages) * 100);

    // Hero Greeting with Robot Buddy
    document.getElementById('heroRobotSlot').innerHTML = robotSVG(st.robotTheme, 'happy', 92);
    document.getElementById('heroGreeting').textContent = `أهلًا يا ${st.playerName}! أنا ${st.robotName} 🤖`;
    document.getElementById('heroSubtext').textContent =
      overallPct === 100
        ? 'مذهل! أكملت كل دروس الترم الأول وأصبحت بطل اللغة العربية! 👑'
        : overallPct >= 50
        ? `عمل رائع! أنجزت ${overallPct}٪ من المنهج.. هيا نكمل طريق البطولة! 🚀`
        : 'جاهز لمغامرة اليوم في اللغة العربية للصف الثالث الابتدائي؟ اختر درسًا وابدأ اللعب!';

    document.getElementById('overallPctLabel').textContent = `${overallPct}٪`;
    document.getElementById('overallBarFill').style.width = `${overallPct}%`;
    document.getElementById('rankProgressText').textContent = rank.next
      ? `${rank.current.icon} ${rank.current.title} ← القادم: ${rank.next.title} (${rank.next.minXp - st.xp} XP)`
      : `👑 وصلت لأعلى رتبة: ${rank.current.title}!`;

    // Mistakes review card state
    const mistakesBtn = document.getElementById('btnOpenMistakes');
    if (st.mistakes.length > 0) {
      mistakesBtn.classList.remove('muted');
      document.getElementById('mistakesCountText').textContent = `لديك ${st.mistakes.length} سؤال للمراجعة`;
    } else {
      mistakesBtn.classList.add('muted');
      document.getElementById('mistakesCountText').textContent = 'لا توجد أخطاء الآن! رائع 🌟';
    }

    // Final exam card stars
    const finalProg = st.lessonProgress['final_exam'];
    document.getElementById('finalExamStars').innerHTML = renderStarsHTML(finalProg?.stars || 0);

    // Unit filter buttons
    document.querySelectorAll('.unit-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.unit === activeUnitFilter);
    });

    // Render Units
    const unitsContainer = document.getElementById('unitsContainer');
    unitsContainer.innerHTML = '';

    (window.CURRICULUM_UNITS || []).forEach(unit => {
      if (activeUnitFilter !== 'all' && activeUnitFilter !== unit.id) return;

      const uDone = unit.lessons.filter(l => st.lessonProgress[l.id]?.completed).length;
      const uStars = unit.lessons.reduce((s, l) => s + (st.lessonProgress[l.id]?.stars || 0), 0);
      const uMaxStars = unit.lessons.length * 3;
      const uPct = Math.round((uDone / unit.lessons.length) * 100);

      const section = document.createElement('section');
      section.className = `unit-island theme-${unit.theme}`;
      section.innerHTML = `
        <div class="unit-header">
          <div class="unit-title-group">
            <span class="unit-emoji">${unit.emoji}</span>
            <div>
              <div class="unit-num-pill">${unit.number}</div>
              <h2 class="unit-title">${unit.title}</h2>
              <p class="unit-subtitle">${unit.subtitle}</p>
            </div>
          </div>
          <div class="unit-stats-box">
            <div class="unit-star-tally">⭐ <bdi dir="ltr">${uStars} / ${uMaxStars}</bdi></div>
            <div class="unit-mini-bar"><div style="width:${uPct}%"></div></div>
            <div class="unit-done-txt">${uDone} من ${unit.lessons.length} دروس</div>
          </div>
        </div>
        <div class="lessons-grid"></div>
      `;

      const grid = section.querySelector('.lessons-grid');
      unit.lessons.forEach((lesson, idx) => {
        const prog = st.lessonProgress[lesson.id];
        const stars = prog?.stars || 0;
        const isExam = lesson.type === 'exam';

        const card = document.createElement('div');
        card.className = `lesson-card ${isExam ? 'is-exam' : ''} ${prog?.completed ? 'is-done' : ''}`;
        card.innerHTML = `
          <div class="lesson-card-top">
            <span class="lesson-badge">${lesson.typeLabel}</span>
            <span class="lesson-stars">${renderStarsHTML(stars)}</span>
          </div>
          <div class="lesson-main-row">
            <div class="lesson-icon-circle">${lesson.icon}</div>
            <div class="lesson-info">
              <div class="lesson-step-label">${isExam ? 'التحدي الختامي' : `الدرس ${idx + 1}`}</div>
              <h3 class="lesson-title">${lesson.title}</h3>
              <p class="lesson-sub">${lesson.subtitle}</p>
            </div>
          </div>
          <div class="lesson-skills">
            ${(lesson.skills || []).map(sk => `<span class="skill-chip">${sk}</span>`).join('')}
          </div>
          <div class="lesson-card-footer">
            <span class="lesson-q-count">🎮 ${lesson.questions.length} تحديات ${prog ? `• أفضل نتيجة: ${prog.bestPct}٪` : ''}</span>
            <div class="lesson-footer-actions">
              ${lesson.bookPage ? `<a href="${BOOK_PDF}#page=${lesson.bookPage}" target="_blank" rel="noopener" class="btn-book-chip" title="افتح الدرس في الكتاب المدرسي">📖 ${lesson.bookPagesLabel || 'الكتاب'}</a>` : ''}
              <button type="button" class="btn-play-lesson" data-lesson-id="${lesson.id}">
                ${prog?.completed ? 'العب مجددًا ⭐' : 'ابدأ اللعب 🚀'}
              </button>
            </div>
          </div>
        `;

        card.querySelector('.btn-play-lesson').addEventListener('click', () => {
          SoundFX.playClick();
          openStudyCard(unit, lesson);
        });
        grid.appendChild(card);
      });

      unitsContainer.appendChild(section);
    });
  }

  function renderStarsHTML(count) {
    let html = '';
    for (let i = 1; i <= 3; i++) {
      html += `<span class="star-icon ${i <= count ? 'earned' : 'empty'}">★</span>`;
    }
    return html;
  }

  // Pre-Game Study Card ("ملخص البطل")
  function openStudyCard(unit, lesson) {
    showView('viewStudy');
    const sc = lesson.studyCard;
    const st = StorageEngine.getState();

    document.getElementById('studyUnitPill').textContent = `${unit.number} • ${lesson.typeLabel}`;
    document.getElementById('studyTitle').textContent = `${lesson.icon} ${lesson.title}`;
    document.getElementById('studyRobotSlot').innerHTML = robotSVG(st.robotTheme, 'happy', 68);
    document.getElementById('studyRobotTip').textContent = `يا ${st.playerName}، راجع الملخص السريع معي أو اضغط «ابدأ المغامرة» فورًا!`;

    const content = document.getElementById('studyContent');
    let html = '';

    if (lesson.bookPage) {
      html += `
        <div class="study-book-bar">
          <div>
            <strong>📖 افتح الدرس من كتاب الوزارة المدرسي (PDF)</strong>
            <div class="small-muted">صفحات الدرس في الكتاب: ${lesson.bookPagesLabel || `ص ${lesson.bookPage - 1}`}</div>
          </div>
          <div class="study-book-links">
            <a href="${BOOK_PDF}#page=${lesson.bookPage}" target="_blank" rel="noopener" class="btn-book-pill">📖 افتح الدرس (${lesson.bookPagesLabel || 'PDF'})</a>
            ${lesson.listeningPdfPage ? `<a href="${BOOK_PDF}#page=${lesson.listeningPdfPage}" target="_blank" rel="noopener" class="btn-book-pill secondary">🎧 نص الاستماع بالكتاب</a>` : ''}
          </div>
        </div>
      `;
    }

    if (sc.audioText) {
      html += `
        <div class="study-audio-banner">
          <div>
            <strong>🎧 استمع إلى ${lesson.type === 'nasheed' ? 'النشيد' : 'القصة والملخص'} بصوت واضح</strong>
            <div class="small-muted">مفيد جدًا لأسئلة الاستماع والحفظ!</div>
          </div>
          <button type="button" class="btn-audio-pill" id="btnStudySpeak">🔊 استمع الآن</button>
        </div>
      `;
    }

    if (sc.poem) {
      html += `
        <div class="study-block poem-study-block">
          <h4>🎵 نص النشيد</h4>
          <div class="study-poem-lines">
            ${sc.poem.map(line => `<div class="study-poem-row"><span>${line[0]}</span><span class="poem-star">✦</span><span>${line[1]}</span></div>`).join('')}
          </div>
        </div>
      `;
    }

    if (sc.summary && sc.summary.length) {
      html += `
        <div class="study-block">
          <h4>📖 أهم الأفكار</h4>
          <ul class="study-list">
            ${sc.summary.map(s => `<li>${s}</li>`).join('')}
          </ul>
        </div>
      `;
    }

    if (sc.vocab && sc.vocab.length) {
      html += `
        <div class="study-block">
          <h4>📚 مفردات البطل (الكلمة ومعناها)</h4>
          <div class="vocab-cards-grid">
            ${sc.vocab.map(v => `<div class="vocab-card"><span class="v-word">${v.word}</span><span class="v-mean">${v.meaning}</span></div>`).join('')}
          </div>
        </div>
      `;
    }

    if (sc.ruleTitle) {
      html += `
        <div class="study-block rule-block">
          <h4>⚡ ${sc.ruleTitle}</h4>
          <p class="rule-text">${sc.ruleBody.replace(/\n/g, '<br>')}</p>
        </div>
      `;
    }

    content.innerHTML = html;

    const speakBtn = document.getElementById('btnStudySpeak');
    if (speakBtn) {
      speakBtn.addEventListener('click', () => {
        SoundFX.playClick();
        speakBtn.classList.add('speaking');
        speakBtn.textContent = '🔊 جاري القراءة...';
        SoundFX.speakArabic(sc.audioText, () => {
          speakBtn.classList.remove('speaking');
          speakBtn.textContent = '🔊 استمع الآن';
        });
      });
    }

    document.getElementById('btnStartGameFromStudy').onclick = () => {
      SoundFX.playClick();
      SoundFX.stopSpeaking();
      startLessonGame(unit, lesson);
    };

    document.getElementById('btnBackFromStudy').onclick = () => {
      SoundFX.playClick();
      renderMap();
    };
  }

  function startLessonGame(unit, lesson) {
    currentSession = {
      mode: 'lesson',
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      unitId: unit.id,
      unitTheme: unit.theme,
      questions: lesson.questions.slice(),
      index: 0,
      score: 0,
      combo: 0,
      xpEarned: 0
    };
    showView('viewGame');
    renderCurrentQuestion();
  }

  function startMistakesReview() {
    const st = StorageEngine.getState();
    if (!st.mistakes.length) {
      SoundFX.playClick();
      return;
    }
    SoundFX.playClick();
    const batch = st.mistakes.slice(0, 10);
    currentSession = {
      mode: 'mistakes',
      lessonId: 'mistakes_review',
      lessonTitle: 'صندوق مراجعة الأخطاء',
      unitId: 'review',
      unitTheme: 'coral',
      questions: batch.map(m => ({ ...m.question, _mistakeKey: m.key, _originTitle: m.lessonTitle })),
      index: 0,
      score: 0,
      combo: 0,
      xpEarned: 0
    };
    showView('viewGame');
    renderCurrentQuestion();
  }

  function startFinalExam() {
    SoundFX.playClick();
    // Pick a rich, balanced 15-question exam across all 3 units (5 from each unit covering all skills!)
    const pool = [];
    (window.CURRICULUM_UNITS || []).forEach(u => {
      const unitQs = [];
      u.lessons.forEach(l => {
        l.questions.forEach(q => {
          // Prefer diverse question types
          unitQs.push({ ...q, _unitId: u.id, _lessonId: l.id, _lessonTitle: l.title });
        });
      });
      // Shuffle and pick 5 per unit
      const shuffled = unitQs.sort(() => Math.random() - 0.5);
      pool.push(...shuffled.slice(0, 5));
    });

    currentSession = {
      mode: 'final',
      lessonId: 'final_exam',
      lessonTitle: 'الامتحان النهائي الشامل — الترم الأول',
      unitId: 'final',
      unitTheme: 'purple',
      questions: pool,
      index: 0,
      score: 0,
      combo: 0,
      xpEarned: 0
    };
    showView('viewGame');
    renderCurrentQuestion();
  }

  function renderCurrentQuestion() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const s = currentSession;
    const st = StorageEngine.getState();
    const q = s.questions[s.index];

    document.getElementById('gameLessonTitle').textContent = s.lessonTitle;
    document.getElementById('gameStepCounter').textContent = `السؤال ${s.index + 1} من ${s.questions.length}`;
    document.getElementById('gameProgressFill').style.width = `${Math.round((s.index / s.questions.length) * 100)}%`;
    document.getElementById('gameXpLive').textContent = `+${s.xpEarned} XP`;

    const comboEl = document.getElementById('gameComboPill');
    if (s.combo >= 2) {
      comboEl.textContent = `🔥 متتالية ×${s.combo}`;
      comboEl.classList.remove('hidden');
    } else {
      comboEl.classList.add('hidden');
    }

    // Reset feedback bar
    const fbBar = document.getElementById('feedbackBar');
    fbBar.classList.add('hidden');
    fbBar.classList.remove('fb-correct', 'fb-wrong');

    // Robot neutral cheer
    document.getElementById('gameRobotSlot').innerHTML = robotSVG(st.robotTheme, 'happy', 60);
    document.getElementById('gameRobotSpeech').textContent =
      s.mode === 'mistakes' && q._originTitle
        ? `مراجعة من درس «${q._originTitle}» — هيا نصلحها يا ${st.playerName}! 💪`
        : `اقرأ جيدًا يا ${st.playerName}، أنا واثق فيك! ✨`;

    const stage = document.getElementById('questionStage');
    GameEngine.renderQuestion(stage, q, {
      onAnswer: (isCorrect, explanation, headline) => {
        handleAnswer(q, isCorrect, explanation, headline);
      }
    });
  }

  function handleAnswer(q, isCorrect, explanation, headline) {
    const s = currentSession;
    const st = StorageEngine.getState();

    StorageEngine.recordSkill(q.skill || 'reading', isCorrect);

    if (isCorrect) {
      s.score += 1;
      s.combo += 1;
      const bonus = s.combo >= 3 ? 5 : 0;
      s.xpEarned += 15 + bonus;
      if (s.mode === 'mistakes' && q._mistakeKey) {
        StorageEngine.resolveMistake(q._mistakeKey);
      }
      document.getElementById('gameRobotSlot').innerHTML = robotSVG(st.robotTheme, 'cheering', 64);
      document.getElementById('gameRobotSpeech').textContent = `${headline} (+${15 + bonus} XP)`;
    } else {
      s.combo = 0;
      s.xpEarned += 3; // small effort XP for trying!
      if (s.mode !== 'mistakes') {
        StorageEngine.addMistake(
          q._lessonId || s.lessonId,
          q._lessonTitle || s.lessonTitle,
          q._unitId || s.unitId,
          q
        );
      }
      document.getElementById('gameRobotSlot').innerHTML = robotSVG(st.robotTheme, 'oops', 64);
      document.getElementById('gameRobotSpeech').textContent = headline;
    }

    document.getElementById('gameXpLive').textContent = `+${s.xpEarned} XP`;
    document.getElementById('gameProgressFill').style.width = `${Math.round(((s.index + 1) / s.questions.length) * 100)}%`;

    const fbBar = document.getElementById('feedbackBar');
    fbBar.classList.remove('hidden', 'fb-correct', 'fb-wrong');
    fbBar.classList.add(isCorrect ? 'fb-correct' : 'fb-wrong');
    document.getElementById('feedbackHeadline').textContent = isCorrect ? '✅ إجابة صحيحة!' : '💡 تذكَّر الإجابة الصحيحة:';
    document.getElementById('feedbackText').textContent = explanation || '';

    const nextBtn = document.getElementById('btnNextQuestion');
    nextBtn.textContent = s.index + 1 < s.questions.length ? 'السؤال التالي ⬅️' : 'اعرض النتيجة 🏆';
    nextBtn.onclick = () => {
      SoundFX.playClick();
      SoundFX.stopSpeaking();
      s.index += 1;
      if (s.index < s.questions.length) {
        renderCurrentQuestion();
      } else {
        finishSession();
      }
    };
  }

  function finishSession() {
    const s = currentSession;
    const st = StorageEngine.getState();
    const total = s.questions.length;
    let res;

    if (s.mode === 'mistakes') {
      const pct = total > 0 ? Math.round((s.score / total) * 100) : 100;
      const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : 1;
      // Add XP directly without recording a lesson card
      const stateRef = StorageEngine.getState();
      stateRef.xp += s.xpEarned;
      StorageEngine.setProfile(stateRef.playerName, stateRef.robotName, stateRef.robotTheme);
      res = { pct, stars, newlyUnlocked: [] };
    } else {
      res = StorageEngine.completeLesson(s.lessonId, s.score, total, s.xpEarned);
    }

    updateHUD();
    showView('viewVictory');
    SoundFX.playVictory();
    if (res.stars >= 2) launchConfetti();

    document.getElementById('victoryRobotSlot').innerHTML = robotSVG(st.robotTheme, res.stars >= 2 ? 'cheering' : 'happy', 110);
    document.getElementById('victoryTitle').textContent =
      res.stars === 3
        ? `مُذهِل يا ${st.playerName}! علامة ممتازة! 🏆`
        : res.stars === 2
        ? `أحسنت يا ${st.playerName}! أداء رائع! 🌟`
        : res.stars === 1
        ? `بداية جيدة يا ${st.playerName}! كرِّر المحاولة لتصل للـ ٣ نجوم! 💪`
        : `لا تستسلم يا ${st.playerName}! كرِّر المحاولة وستنجح! 🌱`;

    document.getElementById('victoryLessonName').textContent = s.lessonTitle;
    document.getElementById('victoryScoreBig').innerHTML = `<bdi dir="ltr">${s.score} / ${total}</bdi> (${res.pct}٪)`;
    document.getElementById('victoryXpEarned').textContent = `+${s.xpEarned} XP`;

    const starsBox = document.getElementById('victoryStarsRow');
    starsBox.innerHTML = '';
    for (let i = 1; i <= 3; i++) {
      const span = document.createElement('span');
      span.className = `vic-star ${i <= res.stars ? 'earned' : 'empty'}`;
      span.textContent = '★';
      span.style.animationDelay = `${i * 0.18}s`;
      starsBox.appendChild(span);
    }

    const badgesWrap = document.getElementById('victoryNewBadges');
    if (res.newlyUnlocked && res.newlyUnlocked.length) {
      badgesWrap.classList.remove('hidden');
      badgesWrap.innerHTML = `
        <div class="new-badge-title">🏅 أوسمة جديدة حصلت عليها!</div>
        <div class="new-badges-list">
          ${res.newlyUnlocked.map(b => `<div class="badge-pill"><span>${b.icon}</span><strong>${b.title}</strong></div>`).join('')}
        </div>
      `;
    } else {
      badgesWrap.classList.add('hidden');
      badgesWrap.innerHTML = '';
    }

    // Next lesson button
    const nextLessonBtn = document.getElementById('btnVictoryNext');
    const flat = allLessonsFlat();
    const curIdx = flat.findIndex(item => item.lesson.id === s.lessonId);
    if (s.mode === 'lesson' && curIdx >= 0 && curIdx + 1 < flat.length) {
      const nextItem = flat[curIdx + 1];
      nextLessonBtn.classList.remove('hidden');
      nextLessonBtn.textContent = `الدرس التالي: ${nextItem.lesson.title} ⬅️`;
      nextLessonBtn.onclick = () => {
        SoundFX.playClick();
        openStudyCard(nextItem.unit, nextItem.lesson);
      };
    } else {
      nextLessonBtn.classList.add('hidden');
    }

    document.getElementById('btnVictoryReplay').onclick = () => {
      SoundFX.playClick();
      if (s.mode === 'final') startFinalExam();
      else if (s.mode === 'mistakes') startMistakesReview();
      else {
        const found = findLessonById(s.lessonId);
        if (found) startLessonGame(found.unit, found.lesson);
      }
    };

    document.getElementById('btnVictoryMap').onclick = () => {
      SoundFX.playClick();
      renderMap();
    };
  }

  // Parent Progress Dashboard Modal
  function openParentDashboard() {
    SoundFX.playClick();
    const st = StorageEngine.getState();
    const modal = document.getElementById('modalParent');
    modal.classList.remove('hidden');

    const flat = allLessonsFlat();
    const doneCount = flat.filter(x => st.lessonProgress[x.lesson.id]?.completed).length;
    const totalStars = StorageEngine.getTotalStars();
    const maxStars = (flat.length + 1) * 3;
    const readiness = Math.round((totalStars / maxStars) * 100);

    document.getElementById('dashStudentName').textContent = st.playerName;
    document.getElementById('dashReadiness').textContent = `${readiness}٪`;
    document.getElementById('dashLessonsDone').innerHTML = `<bdi dir="ltr">${doneCount} / ${flat.length}</bdi>`;
    document.getElementById('dashStarsTotal').innerHTML = `<bdi dir="ltr">${totalStars} / ${maxStars}</bdi> ⭐`;
    document.getElementById('dashMistakesCount').textContent = `${st.mistakes.length}`;

    // Skills Breakdown
    const skillsList = document.getElementById('dashSkillsList');
    skillsList.innerHTML = '';
    Object.keys(SKILL_LABELS).forEach(key => {
      const info = SKILL_LABELS[key];
      const stat = st.skillStats[key] || { correct: 0, total: 0 };
      const pct = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
      const barColor = pct >= 80 ? 'bar-emerald' : pct >= 55 ? 'bar-amber' : stat.total === 0 ? 'bar-slate' : 'bar-coral';
      const row = document.createElement('div');
      row.className = 'dash-skill-row';
      row.innerHTML = `
        <div class="dash-skill-top">
          <span>${info.icon} ${info.name}</span>
          <span>${stat.total > 0 ? `${pct}٪ (<bdi dir="ltr">${stat.correct}/${stat.total}</bdi>)` : 'لم يُختبر بعد'}</span>
        </div>
        <div class="dash-bar-bg"><div class="dash-bar-fill ${barColor}" style="width:${pct}%"></div></div>
      `;
      skillsList.appendChild(row);
    });

    // Badges Showcase
    const badgesGrid = document.getElementById('dashBadgesGrid');
    badgesGrid.innerHTML = StorageEngine.BADGE_DEFS.map(b => {
      const unlocked = st.badges.includes(b.id);
      return `
        <div class="dash-badge ${unlocked ? 'unlocked' : 'locked'}">
          <div class="dash-badge-icon">${b.icon}</div>
          <div class="dash-badge-name">${b.title}</div>
          <div class="dash-badge-desc">${b.desc}</div>
        </div>
      `;
    }).join('');
  }

  // Onboarding / Robot Customizer Modal (Inspired by Page 4 of the book!)
  function openProfileModal(isFirstTime = false) {
    const st = StorageEngine.getState();
    const modal = document.getElementById('modalProfile');
    modal.classList.remove('hidden');

    const playerInput = document.getElementById('inputPlayerName');
    const robotInput = document.getElementById('inputRobotName');
    playerInput.value = st.onboarded ? st.playerName : '';
    robotInput.value = st.robotName || 'فَصيح';

    let chosenTheme = st.robotTheme || 'amber';

    function refreshPreview() {
      document.getElementById('profileRobotPreview').innerHTML = robotSVG(chosenTheme, 'cheering', 110);
      document.querySelectorAll('.theme-dot').forEach(dot => {
        dot.classList.toggle('active', dot.dataset.theme === chosenTheme);
      });
    }

    document.querySelectorAll('.theme-dot').forEach(dot => {
      dot.onclick = () => {
        SoundFX.playClick();
        chosenTheme = dot.dataset.theme;
        refreshPreview();
      };
    });

    document.querySelectorAll('.robot-preset-btn').forEach(btn => {
      btn.onclick = () => {
        SoundFX.playClick();
        robotInput.value = btn.textContent;
      };
    });

    document.getElementById('btnCloseProfile').classList.toggle('hidden', isFirstTime);
    document.getElementById('btnSaveProfile').onclick = () => {
      SoundFX.playCorrect();
      StorageEngine.setProfile(
        playerInput.value.trim() || 'البطل',
        robotInput.value.trim() || 'فَصيح',
        chosenTheme
      );
      modal.classList.add('hidden');
      renderMap();
    };

    refreshPreview();
  }

  // Simple lightweight Canvas Confetti
  function launchConfetti() {
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.classList.remove('hidden');

    const colors = ['#FF6B4A', '#13B5C8', '#FFB830', '#10B981', '#8B5CF6', '#F43F5E'];
    const pieces = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 140,
      r: 5 + Math.random() * 6,
      dx: (Math.random() - 0.5) * 4,
      dy: 3 + Math.random() * 4.5,
      rot: Math.random() * 360,
      drot: (Math.random() - 0.5) * 10,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frame = 0;
    function step() {
      frame += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach(p => {
        p.x += p.dx;
        p.y += p.dy;
        p.rot += p.drot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 1.5);
        ctx.restore();
      });
      if (frame < 120) {
        requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.classList.add('hidden');
      }
    }
    requestAnimationFrame(step);
  }

  function init() {
    // Bind top bar controls
    document.getElementById('btnProfileOpen').addEventListener('click', () => {
      SoundFX.playClick();
      openProfileModal(false);
    });

    document.getElementById('btnSoundToggle').addEventListener('click', () => {
      const next = !StorageEngine.getState().soundEnabled;
      StorageEngine.setSound(next);
      SoundFX.setEnabled(next);
      if (next) SoundFX.playClick();
      updateHUD();
    });

    document.getElementById('btnParentDash').addEventListener('click', openParentDashboard);
    document.getElementById('btnCloseParent').addEventListener('click', () => {
      SoundFX.playClick();
      document.getElementById('modalParent').classList.add('hidden');
    });

    document.getElementById('btnCloseProfile').addEventListener('click', () => {
      SoundFX.playClick();
      document.getElementById('modalProfile').classList.add('hidden');
    });

    document.getElementById('btnResetProgress').addEventListener('click', () => {
      if (confirm('هل أنت متأكد من مسح كل النجوم والتقدم والبدء من جديد؟')) {
        StorageEngine.resetAll();
        document.getElementById('modalParent').classList.add('hidden');
        renderMap();
        openProfileModal(true);
      }
    });

    document.getElementById('btnOpenMistakes').addEventListener('click', startMistakesReview);
    document.getElementById('btnStartFinalExam').addEventListener('click', startFinalExam);

    document.getElementById('btnExitGame').addEventListener('click', () => {
      SoundFX.playClick();
      renderMap();
    });

    document.querySelectorAll('.unit-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        SoundFX.playClick();
        activeUnitFilter = btn.dataset.unit;
        renderMap();
      });
    });

    // Warm up speech synthesis voices
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
    }

    renderMap();
    if (!StorageEngine.getState().onboarded) {
      openProfileModal(true);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
  return { renderMap };
})();
