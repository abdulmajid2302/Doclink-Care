const BASE_URL = "http://localhost:5000";

export const testBackend = async () => {
  const response = await fetch(`${BASE_URL}/api/test`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error("Failed to connect to backend");
  }

  return response.json();
};
