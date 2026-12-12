import { expect } from "chai";
import { ethers } from "hardhat";
import { ProjectLikes } from "../typechain-types";

describe("ProjectLikes", function () {
    let projectLikes: ProjectLikes;
    let author: any;
    let voter1: any;
    let voter2: any;

    beforeEach(async () => {
        [author, voter1, voter2] = await ethers.getSigners();
        const ProjectLikesFactory = await ethers.getContractFactory("ProjectLikes");
        projectLikes = (await ProjectLikesFactory.deploy()) as ProjectLikes;
        await projectLikes.waitForDeployment();
    });

    it("Должен создавать новый проект и эмитить событие ProjectCreated", async () => {
        await expect(projectLikes.connect(author).createProject("DApp Реестр", "Система учёта проектов"))
        .to.emit(projectLikes, "ProjectCreated")
        .withArgs(1, "DApp Реестр", author.address);

        const project = await projectLikes.getProject(1);
        expect(project.title).to.equal("DApp Реестр");
        expect(project.author).to.equal(author.address);
        expect(project.likesCount).to.equal(0);
    });

    it("Должен позволять другому участнику поставить лайк и эмитить ProjectLiked", async () => {
        await projectLikes.connect(author).createProject("DeFi Кошелёк", "Мультичейн кошелёк");

        await expect(projectLikes.connect(voter1).likeProject(1))
        .to.emit(projectLikes, "ProjectLiked")
        .withArgs(1, voter1.address, 1);

        const project = await projectLikes.getProject(1);
        expect(project.likesCount).to.equal(1);
        expect(await projectLikes.hasLiked(1, voter1.address)).to.equal(true);
    });

    it("Должен отклонять повторный лайк от одного и того же адреса (require)", async () => {
        await projectLikes.connect(author).createProject("NFT Галерея", "Коллекция группы");
        await projectLikes.connect(voter1).likeProject(1);

        await expect(projectLikes.connect(voter1).likeProject(1)).to.be.revertedWith(
        "You have already liked this project",
        );
    });

    it("Должен запрещать автору лайкать собственный проект", async () => {
        await projectLikes.connect(author).createProject("Мой проект", "Описание");

        await expect(projectLikes.connect(author).likeProject(1)).to.be.revertedWith(
        "Author cannot like own project",
        );
    });

    it("Должен отклонять лайк несуществующему проекту", async () => {
        await expect(projectLikes.connect(voter1).likeProject(99)).to.be.revertedWith(
        "Project does not exist",
        );
    });
});