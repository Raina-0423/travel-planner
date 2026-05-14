export type DurationType = "half-day" | "1d" | "2d" | "3d" | "4d" | "5d";

export const DURATION_LABEL: Record<DurationType, string> = {
  "half-day": "半天",
  "1d": "1 天",
  "2d": "2 天",
  "3d": "3 天",
  "4d": "4 天",
  "5d": "5 天",
};

export const DURATION_TO_DAYS: Record<DurationType, number> = {
  "half-day": 1,
  "1d": 1,
  "2d": 2,
  "3d": 3,
  "4d": 4,
  "5d": 5,
};

export type PreferenceTag =
  | "nature"
  | "culture"
  | "food"
  | "family"
  | "pet"
  | "niche"
  | "shopping"
  | "nightlife";

export const PREFERENCE_LABEL: Record<PreferenceTag, string> = {
  nature: "自然风光",
  culture: "人文历史",
  food: "本地美食",
  family: "亲子友好",
  pet: "宠物友好",
  niche: "小众探索",
  shopping: "购物逛街",
  nightlife: "夜生活",
};

export const PREFERENCE_EMOJI: Record<PreferenceTag, string> = {
  nature: "🌿",
  culture: "🏛️",
  food: "🍜",
  family: "👶",
  pet: "🐾",
  niche: "🔍",
  shopping: "🛍️",
  nightlife: "🌃",
};

export type PhotoTip = {
  text: string;
  outfit?: string;
  timing?: string;
  spot?: string;
};

export type InstagrammableLevel = "viral" | "high" | "normal";

export type Spot = {
  id: string;
  name: string;
  address: string;
  location: { lng: number; lat: number };
  amapId?: string;
  visitDuration: number;
  photoTips: string[];
  photoTipsRich?: PhotoTip[];
  visitTips: string[];
  photos?: string[];
  notes?: string;
  category?: string;
  petFriendly?: "yes" | "no" | "conditional" | "unknown";
  petNote?: string;
  instagrammable?: InstagrammableLevel;
  vibeTags?: string[];
};

export type DaySchedule = {
  date?: string;
  title?: string;
  spots: Spot[];
  notes?: string;
};

export type Itinerary = {
  id: string;
  title: string;
  city: string;
  cityCode?: string;
  durationType: DurationType;
  preferences: PreferenceTag[];
  days: DaySchedule[];
  summary?: string;
  createdAt: number;
  updatedAt: number;
};

export type RoutePreference = "time" | "cost" | "metro";

export const ROUTE_PREFERENCE_LABEL: Record<RoutePreference, string> = {
  time: "省时间",
  cost: "省路费",
  metro: "地铁优先",
};

export type TransportMode = "driving" | "transit" | "walking" | "taxi";

export type RouteSegment = {
  from: Spot;
  to: Spot;
  modes: {
    mode: TransportMode;
    duration: number;
    distance: number;
    cost: number;
    summary: string;
    polyline?: string;
    steps?: string[];
  }[];
};

export type ConnectPlan = {
  orderedSpotIds: string[];
  spotEnrichment: Record<
    string,
    {
      photoTips: string[];
      visitTips: string[];
      visitDuration: number;
    }
  >;
  segments: RouteSegment[];
  rationale?: string;
};
