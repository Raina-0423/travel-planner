type DSMessage = { role: "system" | "user" | "assistant"; content: string };

export async function deepseekJson<T = any>(
  messages: DSMessage[],
  opts?: { temperature?: number; max_tokens?: number; model?: string },
): Promise<T> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error("DEEPSEEK_API_KEY 未配置");
  const base = process.env.DEEPSEEK_API_BASE ?? "https://api.deepseek.com";
  const model = opts?.model ?? "deepseek-chat";

  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: opts?.temperature ?? 0.7,
      max_tokens: opts?.max_tokens ?? 4096,
      response_format: { type: "json_object" },
      stream: false,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`DeepSeek HTTP ${res.status}: ${text}`);
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content ?? "{}";
  try {
    return JSON.parse(content) as T;
  } catch (e) {
    throw new Error(`DeepSeek 返回非 JSON: ${content.slice(0, 200)}`);
  }
}

export const PROMPTS = {
  generateItinerary(
    city: string,
    durationType: string,
    preferences: string[],
  ): { system: string; user: string } {
    const isHalfDay = durationType === "half-day";
    const dayCount = isHalfDay
      ? 1
      : Number(durationType.replace("d", "")) || 1;
    const isPet = preferences.includes("宠物友好");

    return {
      system: `你是一位资深的中国本地旅游规划师，熟悉国内各大城市的景点、地理、交通、文化以及小红书/抖音/微博 2024-2025 年的网红打卡内容。
你必须严格按 JSON Schema 返回，不要返回任何 JSON 以外的字符。
硬性要求：
1. 每天的景点按地理位置就近聚合，避免南北穿城往返
2. 景点名称必须使用高德地图能搜到的官方/常用名称，且要带上消歧前缀避免歧义。
   反例：写"八大处"会被高德匹配到"八大处副食(便利店)"。
   正例：写"八大处公园-宝珠洞观景台"、"西湖风景名胜区-断桥残雪"、"故宫博物院-午门"。
3. 半天行程不超过 3 个景点；1 天 4~6 个；2~5 天每天 4~5 个
4. 每个景点要给 petFriendly 判断（基于景点公开的宠物政策）：yes=允许带宠物入内 / no=禁止 / conditional=有条件允许（如限制犬种或须笼装）/ unknown=未公开。${isPet ? "用户已勾选【宠物友好】，请优先选 yes 或 conditional 的景点，no 的避免选。" : ""}
5. 每个景点输出 3 条 photoTipsRich（结构化拍照打卡建议，参考小红书/抖音 2024-2025 年的热门内容）
6. 每条 photoTipsRich 包含：spot（景点内具体位置）、outfit（穿搭/服装风格建议）、timing（最佳时段如"日落前30分钟"）、text（一句完整描述）
7. instagrammable 字段必填，三档：viral=小红书/抖音上的现象级出片地（如重庆洪崖洞、长沙超级文和友）、high=出片率高且常被博主推荐、normal=普通景点不算特别出片
8. vibeTags 字段输出 1~3 个氛围短词（≤5 字/词），如「日落机位」「文艺青年」「赛博朋克」「古风出片」「治愈系」「松弛感」「氛围感拉满」`,
      user: `城市：${city}
时长：${isHalfDay ? "半天（4 小时左右）" : `${dayCount} 天`}
偏好标签：${preferences.length ? preferences.join("、") : "综合"}

严格按以下 JSON 结构返回：
{
  "title": "10字以内的行程标题",
  "summary": "30字以内的本次行程亮点",
  "days": [
    {
      "title": "第N天主题",
      "spots": [
        {
          "name": "景点的高德可搜官方名称（带消歧前缀，例：八大处公园-灵光寺）",
          "category": "景区/博物馆/餐厅/咖啡馆 等",
          "visitDuration": 90,
          "petFriendly": "yes | no | conditional | unknown",
          "petNote": "宠物政策一句话说明（中性）",
          "instagrammable": "viral | high | normal",
          "vibeTags": ["1~3 个氛围标签，例：日落机位 / 古风出片 / 赛博朋克"],
          "visitTips": ["2条游览方式建议（含交通到达、最佳路线、必吃必看等）"],
          "photoTipsRich": [
            {
              "spot": "拍照位置（如：塔基/三潭印月碑亭 等）",
              "outfit": "穿搭风格（如：中式古风/纯色挑色显白/亮色波点）",
              "timing": "最佳时段（如：日落前 30 分钟）",
              "text": "一句话完整描述这个打卡点"
            }
          ]
        }
      ],
      "notes": "当日交通/吃饭/穿搭整体建议"
    }
  ]
}

days 数组长度必须等于 ${dayCount}。每个 spot 的 photoTipsRich 必须正好 3 个。`,
    };
  },

  connectSpots(
    city: string,
    spotNames: string[],
  ): { system: string; user: string } {
    return {
      system: `你是一位资深的中国本地旅游规划师，擅长基于地理位置和人流时段优化景点访问顺序。
严格返回 JSON，不要包含 JSON 以外的文字。`,
      user: `用户在 ${city} 想游玩以下景点，请：
1. 给出最优访问顺序（考虑地理就近 + 开放时段 + 人流）
2. 为每个景点给 3 条拍照打卡建议、2 条游览方式建议
3. 给出建议停留分钟数（visitDuration）

景点列表：
${spotNames.map((n, i) => `${i + 1}. ${n}`).join("\n")}

严格按下述 JSON 返回：
{
  "rationale": "string，一段话说明排序思路",
  "ordered": [
    { "name": "原名称", "visitDuration": 90, "photoTips": ["..."], "visitTips": ["..."] }
  ]
}
ordered 数组长度必须等于景点数。`,
    };
  },
};
