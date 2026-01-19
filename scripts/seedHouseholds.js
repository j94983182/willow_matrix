
import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, getDocs, query, deleteDoc } from "firebase/firestore";
import dotenv from "dotenv";
dotenv.config({ path: '.env.local' });
dotenv.config(); // fallback to .env if needed

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
};

if (!firebaseConfig.projectId) {
  console.error("Firebase project ID is not configured. Check your .env file.");
  process.exit(1);
}
console.log(`Using Firebase Project ID: ${firebaseConfig.projectId}`);

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

import { faker } from '@faker-js/faker';

function generateHouseholds(count = 50) {
  const households = [];
  for (let i = 0; i < count; i++) {
    const advisorName = faker.person.fullName();
    const firmName = faker.company.name();

    households.push({
      "advisor": {
        "name": advisorName,
        "email": faker.internet.email({ firstName: advisorName.split(' ')[0], lastName: advisorName.split(' ')[1] }),
        "phone": faker.phone.number(),
        "crd_personal": faker.string.numeric(7),
        "crd_firm": faker.string.numeric(5),
        "address": `${faker.location.streetAddress()}, ${faker.location.city()}, ${faker.location.state({ abbreviated: true })}`
      },
      "client_associates": Array.from({ length: faker.number.int({ min: 0, max: 2 }) }).map(() => ({
        "name": faker.person.fullName(),
        "email": faker.internet.email(),
        "phone": faker.phone.number()
      })),
      "custodians": Array.from({ length: faker.number.int({ min: 1, max: 2 }) }).map(() => ({
        "name": faker.helpers.arrayElement(["Pershing", "Fidelity", "Schwab", "LPL"]),
        "g_numbers": [faker.string.alphanumeric(7).toUpperCase()],
        "ip_codes": [`IP${faker.string.numeric(2)}`],
        "masters": [faker.string.numeric(4)]
      })),
      "tags": [
        "advisors",
        faker.helpers.arrayElement(["pershing", "fidelity", "schwab"]),
        "crd",
        faker.helpers.arrayElement(["active", "pending", "prospect"])
      ],
      "searchable": [
        advisorName.toLowerCase(),
        firmName.toLowerCase(),
        "advisor"
      ]
    });
  }
  return households;
}

const households = generateHouseholds(50);

async function seed() {
  console.log("Checking for existing data...");
  const householdsCollection = collection(db, "households");
  const snapshot = await getDocs(query(householdsCollection));

  if (!snapshot.empty) {
    console.log(`Found ${snapshot.size} existing documents. Deleting...`);
    for (const doc of snapshot.docs) {
      await deleteDoc(doc.ref);
    }
    console.log("Existing data cleared.");
  }

  console.log("Seeding new data...");
  for (const h of households) {
    try {
      await addDoc(householdsCollection, h);
    } catch (error) {
      console.error("Error adding document: ", error);
    }
  }

  console.log(`${households.length} dummy CRM households created.`);
  console.log("Seeding complete. You can now close this process (Ctrl+C).");
}

seed().catch(console.error);