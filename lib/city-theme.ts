export type CityTheme = {
  name: string;
  primary: string;
  primaryHsl: string;
  accent: string;
  accentHsl: string;
  gradient: string;
  emoji: string;
};

const DEFAULT: CityTheme = {
  name: "default",
  primary: "#10b981",
  primaryHsl: "158 64% 40%",
  accent: "#a7f3d0",
  accentHsl: "158 80% 95%",
  gradient: "from-emerald-500 to-teal-600",
  emoji: "🗺️",
};

const THEMES: Record<string, CityTheme> = {
  北京: {
    name: "北京",
    primary: "#dc2626",
    primaryHsl: "0 72% 51%",
    accent: "#fee2e2",
    accentHsl: "0 80% 95%",
    gradient: "from-red-600 to-amber-500",
    emoji: "🏯",
  },
  上海: {
    name: "上海",
    primary: "#0ea5e9",
    primaryHsl: "199 89% 48%",
    accent: "#e0f2fe",
    accentHsl: "199 80% 95%",
    gradient: "from-sky-500 to-violet-600",
    emoji: "🌃",
  },
  杭州: {
    name: "杭州",
    primary: "#10b981",
    primaryHsl: "158 64% 40%",
    accent: "#d1fae5",
    accentHsl: "158 80% 92%",
    gradient: "from-emerald-500 to-cyan-600",
    emoji: "🍃",
  },
  成都: {
    name: "成都",
    primary: "#f97316",
    primaryHsl: "21 90% 48%",
    accent: "#ffedd5",
    accentHsl: "21 80% 92%",
    gradient: "from-orange-500 to-pink-600",
    emoji: "🐼",
  },
  重庆: {
    name: "重庆",
    primary: "#ef4444",
    primaryHsl: "0 84% 60%",
    accent: "#fee2e2",
    accentHsl: "0 80% 95%",
    gradient: "from-red-500 to-orange-500",
    emoji: "🌶️",
  },
  广州: {
    name: "广州",
    primary: "#eab308",
    primaryHsl: "45 93% 47%",
    accent: "#fef3c7",
    accentHsl: "45 80% 92%",
    gradient: "from-yellow-500 to-rose-500",
    emoji: "🌺",
  },
  深圳: {
    name: "深圳",
    primary: "#3b82f6",
    primaryHsl: "217 91% 60%",
    accent: "#dbeafe",
    accentHsl: "217 80% 92%",
    gradient: "from-blue-500 to-cyan-500",
    emoji: "🌆",
  },
  西安: {
    name: "西安",
    primary: "#b45309",
    primaryHsl: "30 84% 36%",
    accent: "#fef3c7",
    accentHsl: "30 80% 92%",
    gradient: "from-amber-700 to-yellow-600",
    emoji: "🏯",
  },
  苏州: {
    name: "苏州",
    primary: "#0d9488",
    primaryHsl: "173 80% 32%",
    accent: "#ccfbf1",
    accentHsl: "173 80% 92%",
    gradient: "from-teal-600 to-emerald-500",
    emoji: "🏞️",
  },
  南京: {
    name: "南京",
    primary: "#7c3aed",
    primaryHsl: "262 83% 58%",
    accent: "#ede9fe",
    accentHsl: "262 80% 92%",
    gradient: "from-violet-600 to-fuchsia-500",
    emoji: "🌸",
  },
  厦门: {
    name: "厦门",
    primary: "#06b6d4",
    primaryHsl: "189 94% 43%",
    accent: "#cffafe",
    accentHsl: "189 80% 92%",
    gradient: "from-cyan-500 to-blue-500",
    emoji: "🏖️",
  },
  青岛: {
    name: "青岛",
    primary: "#0891b2",
    primaryHsl: "192 91% 36%",
    accent: "#cffafe",
    accentHsl: "192 80% 92%",
    gradient: "from-sky-600 to-cyan-500",
    emoji: "🍺",
  },
  哈尔滨: {
    name: "哈尔滨",
    primary: "#475569",
    primaryHsl: "215 19% 35%",
    accent: "#e0e7ff",
    accentHsl: "215 80% 95%",
    gradient: "from-slate-600 to-indigo-500",
    emoji: "❄️",
  },
  三亚: {
    name: "三亚",
    primary: "#f59e0b",
    primaryHsl: "38 92% 50%",
    accent: "#fef3c7",
    accentHsl: "38 80% 92%",
    gradient: "from-amber-500 to-sky-400",
    emoji: "🌴",
  },
  拉萨: {
    name: "拉萨",
    primary: "#ea580c",
    primaryHsl: "20 91% 48%",
    accent: "#ffedd5",
    accentHsl: "20 80% 92%",
    gradient: "from-orange-600 to-yellow-600",
    emoji: "🏔️",
  },
  丽江: {
    name: "丽江",
    primary: "#9333ea",
    primaryHsl: "272 84% 56%",
    accent: "#f3e8ff",
    accentHsl: "272 80% 95%",
    gradient: "from-purple-600 to-pink-500",
    emoji: "🌸",
  },
};

export function getCityTheme(city: string): CityTheme {
  if (!city) return DEFAULT;
  for (const key in THEMES) {
    if (city.includes(key)) return THEMES[key];
  }
  return DEFAULT;
}
