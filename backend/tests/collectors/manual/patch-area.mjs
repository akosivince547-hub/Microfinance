const COLLECTOR_ID = "38bdabde-4446-49b1-bd34-b8d905ff187e";
const AREA_ID = "684c09ae-d143-4d77-a7a5-dfacde824306";
// TODO: Replace with your actual Manager token from POST /api/auth/login
const TOKEN = "YOUR_MANAGER_TOKEN_HERE";

async function patchArea(areaId, label) {
  const res = await fetch(
    `http://localhost:3000/api/collectors/${COLLECTOR_ID}/area`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${TOKEN}`,
      },
      body: JSON.stringify({ area_id: areaId }),
    },
  );
  console.log(`\n=== ${label} ===`);
  console.log("Status:", res.status);
  console.log("Body:", await res.json());
}

async function test() {
  if (TOKEN === "YOUR_MANAGER_TOKEN_HERE") {
    console.error("❌ Replace TOKEN with your actual Manager access token");
    console.error("   Get it from: POST /api/auth/login with manager credentials");
    process.exit(1);
  }

  await patchArea(AREA_ID, "Assign collector to area");
  await patchArea(null, "Unassign collector (area_id = null)");
}

test().catch(console.error);
