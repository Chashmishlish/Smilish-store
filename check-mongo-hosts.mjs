import dns from "node:dns/promises";

const hosts = [
  "ac-xv0blla-shard-00-00.gsdgbgi.mongodb.net",
  "ac-xv0blla-shard-00-01.gsdgbgi.mongodb.net",
  "ac-xv0blla-shard-00-02.gsdgbgi.mongodb.net"
];

for (const host of hosts) {
  try {
    const result = await dns.lookup(host);
    console.log(`${host}: SUCCESS`, result);
  } catch (error) {
    console.log(`${host}: FAILED`, error.code);
  }
}