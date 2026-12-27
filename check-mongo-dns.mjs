import dns from "node:dns";
import { resolveSrv } from "node:dns/promises";

dns.setServers(["1.1.1.1"]);

async function testDNS() {
  try {
    const records = await resolveSrv(
      "_mongodb._tcp.cluster0.gsdgbgi.mongodb.net"
    );

    console.log("Node.js DNS lookup successful!");
    console.log(records);
  } catch (error) {
    console.error("Node.js DNS lookup failed:");
    console.error(error);
  }
}

testDNS();