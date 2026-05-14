"use client";

declare global {
  interface Window {
    AMap: any;
    _AMapSecurityConfig: any;
  }
}

let loadingPromise: Promise<any> | null = null;

export function loadAMap(
  plugins: string[] = [
    "AMap.PlaceSearch",
    "AMap.AutoComplete",
    "AMap.Driving",
    "AMap.Transfer",
    "AMap.Walking",
    "AMap.Geocoder",
    "AMap.Geolocation",
    "AMap.CircleMarker",
  ],
): Promise<any> {
  if (typeof window === "undefined") return Promise.reject("ssr");
  if (window.AMap) return Promise.resolve(window.AMap);
  if (loadingPromise) return loadingPromise;

  const key = process.env.NEXT_PUBLIC_AMAP_JS_KEY;
  const securityCode = process.env.NEXT_PUBLIC_AMAP_JS_SECURITY;
  if (!key) {
    return Promise.reject(
      new Error("NEXT_PUBLIC_AMAP_JS_KEY 未配置，请在 .env.local 设置"),
    );
  }

  window._AMapSecurityConfig = {
    securityJsCode: securityCode ?? "",
  };

  loadingPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const pluginParam = plugins.length
      ? `&plugin=${plugins.join(",")}`
      : "";
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${key}${pluginParam}`;
    script.async = true;
    script.onload = () => {
      if (window.AMap) resolve(window.AMap);
      else reject(new Error("AMap load failed"));
    };
    script.onerror = () => reject(new Error("AMap script error"));
    document.head.appendChild(script);
  });

  return loadingPromise;
}
