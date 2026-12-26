// Progress, XP, Stars, Badges, Streak, and Mistakes Review Storage Engine
const StorageEngine = (() => {
  const STORAGE_KEY = 'arabic_prim3_tr1_game_v1';

  const RANKS = [
    { minXp: 0, title: 'مُستكشِف صغير', icon: '🌱' },
    { minXp: 150, title: 'قارِئ نَشيط', icon: '📖' },
    { minXp: 350, title: 'مُغامِر ذَكي', icon: '🚀' },
    { minXp: 650, title: 'نَجم اللُّغة', icon: '⭐' },
    { minXp: 1000, title: 'عَبقري القَواعد', icon: '🧠' },
    { minXp: 1450, title: 'بَطل العَربية', icon: '👑' }
  ];

  const BADGE_DEFS = [
    { id: 'first_win', title: 'أول خُطوة', desc: 'أنهيت أول درس بنجاح!', icon: '🌟' },
    { id: 'perfect_score', title: 'علامة كاملة', desc: 'حصلت على ٣ نجوم (١٠٠٪) في درس!', icon: '💯' },
    { id: 'unit1_hero', title: 'بطل العمل والأمل', desc: 'أكملت تحدي الوحدة الأولى!', icon: '🏆' },
    { id: 'unit2_hero', title: 'صاحب الأخلاق الجميلة', desc: 'أكملت تحدي الوحدة الثانية!', icon: '💚' },
    { id: 'unit3_hero', title: 'عاشق الوطن', desc: 'أكملت تحدي الوحدة الثالثة!', icon: '🇪🇬' },
    { id: 'poet', title: 'الشاعر الصغير', desc: 'أكملت الأناشيد الثلاثة!', icon: '🎵' },
    { id: 'grammar_master', title: 'خبير الأساليب', desc: 'أجبت عن ١٥ سؤال أساليب وتراكيب صح!', icon: '⚡' },
    { id: 'spelling_master', title: 'بطل الإملاء', desc: 'أجبت عن ١٢ سؤال إملاء ومقاطع صح!', icon: '✍️' },
    { id: 'exam_champion', title: 'بطل الترم الأول', desc: 'نجحت في الامتحان النهائي الشامل!', icon: '👑' }
  ];

  function defaultState() {
    return {
      onboarded: false,
      playerName: 'البطل',
      robotName: 'فَصيح',
      robotTheme: 'amber', // amber, teal, purple, coral
      xp: 0,
      streakDays: 1,
      lastPlayedDate: null,
      soundEnabled: true,
      lessonProgress: {}, // { [lessonId]: { stars, bestPct, bestScore, bestTotal, attempts, completed } }
      skillStats: {
        listening: { correct: 0, total: 0 },
        reading: { correct: 0, total: 0 },
        vocab: { correct: 0, total: 0 },
        grammar: { correct: 0, total: 0 },
        spelling: { correct: 0, total: 0 },
        nasheed: { correct: 0, total: 0 }
      },
      mistakes: [], // [{ key, lessonId, lessonTitle, unitId, question }]
      badges: []
    };
  }

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        ...defaultState(),
        ...parsed,
        skillStats: {
          ...defaultState().skillStats,
          ...(parsed.skillStats || {})
        }
      };
    } catch {
      return defaultState();
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Storage save failed:', e);
    }
  }

  function updateStreak() {
    const today = new Date().toISOString().slice(0, 10);
    if (!state.lastPlayedDate) {
      state.streakDays = 1;
      state.lastPlayedDate = today;
    } else if (state.lastPlayedDate !== today) {
      const prev = new Date(state.lastPlayedDate);
      const curr = new Date(today);
      const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        state.streakDays += 1;
      } else if (diffDays > 1) {
        state.streakDays = 1;
      }
      state.lastPlayedDate = today;
    }
    save();
  }

  function getState() {
    return state;
  }

  function setProfile(playerName, robotName, robotTheme) {
    state.playerName = (playerName || 'البطل').trim();
    state.robotName = (robotName || 'فَصيح').trim();
    state.robotTheme = robotTheme || state.robotTheme || 'amber';
    state.onboarded = true;
    updateStreak();
    save();
  }

  function setSound(enabled) {
    state.soundEnabled = !!enabled;
    save();
  }

  function recordSkill(skill, isCorrect) {
    const key = skill && state.skillStats[skill] ? skill : 'reading';
    state.skillStats[key].total += 1;
    if (isCorrect) state.skillStats[key].correct += 1;
    save();
  }

  function addMistake(lessonId, lessonTitle, unitId, question) {
    const key = `${lessonId}__${question.id || question.prompt}`;
    if (!state.mistakes.some(m => m.key === key)) {
      state.mistakes.push({ key, lessonId, lessonTitle, unitId, question });
      // Cap mistakes queue to 40 most recent
      if (state.mistakes.length > 40) state.mistakes.shift();
      save();
    }
  }

  function resolveMistake(key) {
    state.mistakes = state.mistakes.filter(m => m.key !== key);
    save();
  }

  function completeLesson(lessonId, score, total, xpEarned) {
    updateStreak();
    const pct = total > 0 ? Math.round((score / total) * 100) : 0;
    const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 50 ? 1 : 0;
    const prev = state.lessonProgress[lessonId] || {
      stars: 0,
      bestPct: 0,
      bestScore: 0,
      bestTotal: total,
      attempts: 0,
      completed: false
    };

    state.lessonProgress[lessonId] = {
      stars: Math.max(prev.stars, stars),
      bestPct: Math.max(prev.bestPct, pct),
      bestScore: Math.max(prev.bestScore, score),
      bestTotal: total,
      attempts: prev.attempts + 1,
      completed: prev.completed || stars >= 1
    };

    state.xp += xpEarned;
    const newlyUnlocked = checkBadges(lessonId, pct, stars);
    save();
    return { pct, stars, newlyUnlocked };
  }

  function checkBadges(lessonId, pct, stars) {
    const unlockedNow = [];
    const grant = (id) => {
      if (!state.badges.includes(id)) {
        state.badges.push(id);
        const def = BADGE_DEFS.find(b => b.id === id);
        if (def) unlockedNow.push(def);
      }
    };

    const completedIds = Object.keys(state.lessonProgress).filter(
      k => state.lessonProgress[k].completed
    );

    if (completedIds.length >= 1) grant('first_win');
    if (pct === 100 && stars === 3) grant('perfect_score');
    if (state.lessonProgress['u1_exam']?.completed) grant('unit1_hero');
    if (state.lessonProgress['u2_exam']?.completed) grant('unit2_hero');
    if (state.lessonProgress['u3_exam']?.completed) grant('unit3_hero');
    if (
      state.lessonProgress['u1_l4']?.completed &&
      state.lessonProgress['u2_l4']?.completed &&
      state.lessonProgress['u3_l4']?.completed
    ) {
      grant('poet');
    }
    if (state.skillStats.grammar.correct >= 15) grant('grammar_master');
    if (state.skillStats.spelling.correct >= 12) grant('spelling_master');
    if (lessonId === 'final_exam' && stars >= 1) grant('exam_champion');

    return unlockedNow;
  }

  function getRank() {
    let current = RANKS[0];
    let next = RANKS[1] || null;
    for (let i = 0; i < RANKS.length; i++) {
      if (state.xp >= RANKS[i].minXp) {
        current = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    const progressPct = next
      ? Math.min(100, Math.round(((state.xp - current.minXp) / (next.minXp - current.minXp)) * 100))
      : 100;
    return { current, next, progressPct };
  }

  function getTotalStars() {
    return Object.values(state.lessonProgress).reduce((sum, p) => sum + (p.stars || 0), 0);
  }

  function resetAll() {
    state = defaultState();
    save();
  }

  return {
    BADGE_DEFS,
    getState,
    setProfile,
    setSound,
    recordSkill,
    addMistake,
    resolveMistake,
    completeLesson,
    getRank,
    getTotalStars,
    resetAll
  };
})();
