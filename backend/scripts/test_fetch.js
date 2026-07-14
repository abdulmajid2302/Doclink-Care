async function test() {
    try {
        console.log("Fetching local speech endpoint...");
        const res = await fetch("http://localhost:5000/api/patient/ai/speech?text=test");
        console.log("Status:", res.status);
        console.log("Headers:", Object.fromEntries(res.headers.entries()));
        const body = await res.text();
        console.log("Body length:", body.length);
        console.log("Body snippet:", body.substring(0, 500));
    } catch (e) {
        console.error("Fetch failed:", e);
    }
}
test();
