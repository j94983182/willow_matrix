
const { execSync } = require('child_process');

console.log("🌱 Starting Full Database Seed...");

try {
    // 1. Seed Households (Firestore)
    console.log("\n--- Seeding Households (Firestore) ---");
    try {
        execSync('node scripts/seedHouseholds.js', { stdio: 'inherit' });
    } catch (e) {
        console.error("⚠️ Households Seeding Failed (likely Firestore config issue). Skipping...");
    }

    // 2. Seed Procedures (Firestore)
    console.log("\n--- Seeding Procedures (Firestore) ---");
    try {
        execSync('node scripts/seedProcedures.js', { stdio: 'inherit' });
    } catch (e) {
        console.error("⚠️ Procedures Seeding Failed. Skipping...");
    }

    // 3. Seed Tickets (SQLite)
    console.log("\n--- Seeding Tickets (SQLite) ---");
    try {
        execSync('node scripts/seedTickets.js', { stdio: 'inherit' });
    } catch (e) {
        console.error("⚠️ Tickets Seeding Failed.");
    }

    console.log("\n✅ Database Seeding Process Finished.");

} catch (error) {
    console.error("\n❌ Seeding Script Fatal Error:", error.message);
}
