// import bcrypt from "bcryptjs";

// const plain = "husban";

// bcrypt.hash(plain, 10).then(newHash => {
//   console.log("New Hash:", newHash);
//   bcrypt.compare(plain, newHash).then(res => console.log("Match with new hash?", res));
// });

import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

const client = new MongoClient(uri);

async function testConnection() {
  try {
    await client.connect();

    console.log("MongoDB connected successfully!");

    const db = client.db();
    const collections = await db.listCollections().toArray();

    console.log(
      "Collections:",
      collections.map((collection) => collection.name)
    );
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
  } finally {
    await client.close();
  }
}

testConnection();