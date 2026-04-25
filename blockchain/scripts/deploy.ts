import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying CertiChain contract with account:", deployer.address);
  console.log("Account balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH");

  const CertiChain = await ethers.getContractFactory("CertiChain");
  console.log("\n⏳ Deploying CertiChain...");
  
  const certiChain = await CertiChain.deploy();
  await certiChain.waitForDeployment();

  const address = await certiChain.getAddress();
  console.log("✅ CertiChain deployed to:", address);

  // Save deployment info
  const deploymentInfo = {
    contractAddress: address,
    deployerAddress: deployer.address,
    network: (await ethers.provider.getNetwork()).name,
    chainId: (await ethers.provider.getNetwork()).chainId.toString(),
    deployedAt: new Date().toISOString(),
    abi: JSON.parse(
      fs.readFileSync(
        path.join(__dirname, "../artifacts/contracts/CertiChain.sol/CertiChain.json"),
        "utf8"
      )
    ).abi,
  };

  const outputPath = path.join(__dirname, "../deployed.json");
  fs.writeFileSync(outputPath, JSON.stringify(deploymentInfo, null, 2));
  console.log("📄 Deployment info saved to:", outputPath);

  // Also copy ABI to backend
  const backendAbiPath = path.join(__dirname, "../../backend/src/abi/CertiChain.json");
  fs.mkdirSync(path.dirname(backendAbiPath), { recursive: true });
  fs.writeFileSync(backendAbiPath, JSON.stringify({ 
    abi: deploymentInfo.abi,
    address: address 
  }, null, 2));
  console.log("📤 ABI copied to backend:", backendAbiPath);

  console.log("\n🎉 Deployment complete!");
  console.log("Contract address:", address);
  console.log("Add this to your .env:\n");
  console.log(`CONTRACT_ADDRESS=${address}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
