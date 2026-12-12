

import { ethers } from "hardhat";

async function main() {
  const ProjectLikes = await ethers.getContractFactory("ProjectLikes");
  const contract = await ProjectLikes.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log("ProjectLikes deployed to:", address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
