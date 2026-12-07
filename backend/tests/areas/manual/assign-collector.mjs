const AREA_ID = "684c09ae-d143-4d77-a7a5-dfacde824306";
const COLLECTOR_ID = "38bdabde-4446-49b1-bd34-b8d905ff187e";
// TODO: Replace with your actual Manager token from POST /api/auth/login
const TOKEN = "YOUR_MANAGER_TOKEN_HERE";

async function test() {
  if (TOKEN === "YOUR_MANAGER_TOKEN_HERE") {
    console.error(
      "❌ Please replace TOKEN with your actual Manager access token",
    );
    console.error(
      "   Get it from: POST /api/auth/login with manager credentials",
    );
    process.exit(1);
  }

  console.log("=== Assign Collector ===");
  let res = await fetch(
    `http://localhost:3000/api/areas/${AREA_ID}/collector`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${TOKEN}`,
      },
      body: JSON.stringify({ collector_id: COLLECTOR_ID }),
    },
  );
  console.log("Status:", res.status);
  console.log("Body:", await res.json());

  console.log("\n=== Unassign Collector (set to null) ===");
  res = await fetch(`http://localhost:3000/api/areas/${AREA_ID}/collector`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${TOKEN}`,
    },
    body: JSON.stringify({ collector_id: null }),
  });
  console.log("Status:", res.status);
  console.log("Body:", await res.json());
}

test().catch(console.error);
