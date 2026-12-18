import { API_BASE_URL } from "../models/storeModel.js";

export async function apiRequest(path, options = {}) {
  const response = await fetch(API_BASE_URL + path, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
  return data;
}

export function fetchProducts() {
  return apiRequest("/products");
}

export function fetchPublicStats() {
  return apiRequest("/public/stats");
}

export function submitKamalApplication(application) {
  return apiRequest("/kamal/applications", {
    method: "POST",
    body: JSON.stringify(application)
  });
}
