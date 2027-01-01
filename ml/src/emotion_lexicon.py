"""Explainable Plutchik 8-emotion and sentiment lexicon for InfluEmo & brief analysis."""

from __future__ import annotations

EMOTION_DIMENSIONS = [
    "joy",
    "trust",
    "anticipation",
    "surprise",
    "fear",
    "sadness",
    "disgust",
    "anger",
]

# Curated, domain-neutral Plutchik emotion vocabulary (lowercased tokens)
EMOTION_LEXICON: dict[str, set[str]] = {
    "joy": {
        "love", "loved", "loving", "happy", "happiness", "joy", "joyful", "grateful",
        "gratitude", "thank", "thanks", "thankful", "blessed", "smile", "smiling",
        "laugh", "laughing", "fun", "enjoy", "enjoying", "enjoyed", "delight",
        "delighted", "cheerful", "celebrate", "celebrating", "celebration", "excited",
        "exciting", "wonderful", "awesome", "amazing", "fantastic", "great", "good",
        "best", "beautiful", "pretty", "lovely", "bright", "glow", "glowing", "radiant",
        "proud", "pride", "win", "winning", "winner", "success", "successful", "peace",
        "peaceful", "pleasure", "paradise", "sweet", "favorite", "favourite", "bless",
        "glad", "thrilled", "bliss", "harmony", "warm", "kind", "kindness", "sunshine",
    },
    "trust": {
        "trust", "trusted", "trustworthy", "honest", "honesty", "authentic", "real",
        "genuine", "safe", "safety", "secure", "security", "reliable", "reliability",
        "proven", "verified", "official", "expert", "experts", "science", "scientific",
        "research", "evidence", "data", "fact", "facts", "truth", "true", "loyal",
        "loyalty", "respect", "support", "supporting", "community", "together",
        "partner", "partnership", "care", "caring", "protect", "protection",
        "sustainable", "sustainability", "ethical", "transparent", "quality",
        "certified", "doctor", "dermatologist", "clean", "responsible", "promise",
        "integrity", "steady", "confident", "confidence", "help", "helpful", "guide",
        "believe", "faith", "recommend", "recommended",
    },
    "anticipation": {
        "future", "tomorrow", "soon", "upcoming", "launch", "launching", "launched",
        "next", "new", "plan", "planning", "goal", "goals", "hope", "hopeful",
        "hoping", "expect", "expected", "wait", "waiting", "ready", "prepare",
        "preparing", "discover", "exploring", "explore", "learn", "learning",
        "build", "building", "create", "creating", "innovation", "innovative",
        "vision", "progress", "grow", "growing", "growth", "potential", "begin",
        "beginning", "start", "starting", "journey", "ahead", "opportunity",
        "opportunities", "trend", "trending", "watch", "look", "looking", "preview",
        "release", "releasing", "coming", "arrive", "arriving", "dream", "dreams",
        "aspire", "improve", "improving", "upgrade", "transform", "forward",
    },
    "surprise": {
        "wow", "whoa", "omg", "shock", "shocked", "shocking", "surprise", "surprised",
        "surprising", "surprisingly", "unexpected", "unbelievable", "incredible",
        "amazing", "astonishing", "stunning", "mindblowing", "breakthrough",
        "reveal", "revealed", "revealing", "secret", "secrets", "sudden", "suddenly",
        "wild", "crazy", "unreal", "rare", "unique", "extraordinary", "remarkable",
        "twist", "miracle", "magic", "magical", "unprecedented", "historic",
        "bizarre", "strange", "weird", "curious", "curiosity", "wonder", "wondering",
        "spark", "instant", "instantly", "viral", "jaw", "plot",
    },
    "fear": {
        "fear", "fears", "afraid", "scared", "scary", "terrifying", "terror",
        "panic", "anxiety", "anxious", "worry", "worried", "worrying", "risk",
        "risks", "risky", "danger", "dangerous", "threat", "threaten", "threatening",
        "crisis", "emergency", "warning", "warn", "warned", "alarm", "alarming",
        "vulnerable", "unsafe", "harm", "harmful", "hazard", "disaster", "catastrophe",
        "extinction", "collapse", "uncertain", "uncertainty", "nervous", "dread",
        "avoid", "critical", "urgent", "urgency", "severe", "deadly", "fatal",
        "concern", "concerned", "caution", "careful", "afraid", "frightening",
    },
    "sadness": {
        "sad", "sadness", "cry", "crying", "tears", "grief", "grieve", "loss", "lost",
        "lose", "losing", "miss", "missing", "missed", "lonely", "alone", "hurt",
        "hurting", "pain", "painful", "suffer", "suffering", "sorry", "apology",
        "regret", "disappointed", "disappointing", "disappointment", "heartbreak",
        "broken", "tragic", "tragedy", "unfortunate", "unfortunately", "poor",
        "struggle", "struggling", "hardship", "depressed", "depressing", "gloomy",
        "dark", "sorrow", "mourning", "died", "death", "dead", "gone", "goodbye",
        "farewell", "exhausted", "tired", "hopeless", "helpless", "damage", "damaged",
    },
    "disgust": {
        "disgust", "disgusting", "gross", "nasty", "ugly", "toxic", "trash",
        "garbage", "rubbish", "filthy", "dirty", "polluted", "pollution", "waste",
        "wasted", "fake", "scam", "fraud", "corrupt", "corruption", "greedy",
        "greed", "selfish", "pathetic", "horrible", "terrible", "awful", "worst",
        "sick", "sickening", "cringe", "cheap", "junk", "spam", "sham", "lie",
        "lies", "liar", "dishonest", "hypocrisy", "hypocrite", "shame", "shameful",
        "unethical", "contaminated", "rotten", "stink", "vile", "repulsive", "greasy",
        "sticky", "clumpy", "harsh",
    },
    "anger": {
        "angry", "anger", "mad", "furious", "rage", "outrage", "outraged", "hate",
        "hating", "hatred", "fight", "fighting", "attack", "attacked", "protest",
        "protesting", "boycott", "ban", "banned", "blame", "blaming", "criticize",
        "criticism", "destroy", "destroyed", "destroying", "war", "conflict",
        "violence", "violent", "abuse", "abused", "unfair", "injustice", "illegal",
        "crime", "criminal", "stop", "enough", "demand", "demanding", "reject",
        "refuse", "hostile", "frustrated", "frustrating", "annoyed", "annoying",
        "irritated", "fuming", "betrayed", "betrayal", "cheat", "cheated", "threat",
        "clash", "battle", "revolt", "resist", "resistance",
    },
}

POSITIVE_WORDS: set[str] = (
    EMOTION_LEXICON["joy"]
    | EMOTION_LEXICON["trust"]
    | {
        "positive", "benefit", "benefits", "effective", "efficient", "fresh",
        "smooth", "lightweight", "healthy", "glow", "hydrate", "hydration",
        "brighten", "clear", "natural", "gentle", "soft", "rich", "premium",
        "smart", "easy", "simple", "fast", "value", "save", "savings",
        "free", "bonus", "solution", "solutions", "helpful", "creative",
        "inspire", "inspired", "inspiring", "brilliant", "excellent", "perfect",
        "super", "cool", "nice", "fine", "better", "strong", "stronger",
        "freedom", "clarity", "comfort", "comfortable", "refreshing", "calm",
    }
)

NEGATIVE_WORDS: set[str] = (
    EMOTION_LEXICON["fear"]
    | EMOTION_LEXICON["sadness"]
    | EMOTION_LEXICON["disgust"]
    | EMOTION_LEXICON["anger"]
    | {
        "negative", "bad", "worse", "problem", "problems", "issue", "issues",
        "fail", "failed", "failing", "failure", "error", "errors", "bug",
        "broken", "weak", "slow", "hard", "difficult", "expensive", "overpriced",
        "boring", "confused", "confusing", "doubt", "doubts", "wrong", "never",
        "missing", "lack", "lacking", "delay", "delayed", "burn", "burnout",
        "stress", "stressed", "stressful", "mess", "messy", "chaos", "chaotic",
    }
)

# Precompute reverse lookup map for O(1) token scoring
TOKEN_TO_EMOTIONS: dict[str, list[str]] = {}
for _emotion, _words in EMOTION_LEXICON.items():
    for _w in _words:
        TOKEN_TO_EMOTIONS.setdefault(_w, []).append(_emotion)
